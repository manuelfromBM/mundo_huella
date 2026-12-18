"use server";

import { randomUUID } from "node:crypto";
import { revalidateTag, updateTag } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { slugify, type Product } from "@/data/catalog";
import { PICKUP_ID, type ShippingZone } from "@/data/settings";
import { checkPassword, endSession, requireAdmin, startSession } from "@/server/auth";
import { CATALOG_TAG, SETTINGS_TAG, SHOWCASE_TAG } from "@/server/queries";
import { collectionInput, customerPhotoInput, offerInput, productInput, saleInput, settingsInput, toFormErrors, type FormState } from "@/server/schemas";
import {
  createCollection,
  createOffer,
  createProduct,
  deleteCollection,
  deleteOffer,
  deleteProduct,
  getCollectionById,
  getOfferById,
  getProductById,
  moveCollection,
  toggleCollectionActive,
  toggleOfferActive,
  updateCollection,
  updateOffer,
  saveSettings,
  readSettings,
  adjustVariantStock,
  toggleProductActive,
  updateProduct,
  registerSale,
  voidSale,
  SaleError,
  createCustomerPhoto,
  deleteCustomerPhoto,
  getCustomerPhotoById,
  moveCustomerPhoto,
  setShowcaseEnabled,
  toggleCustomerPhotoActive,
  updateCustomerPhoto,
} from "@/server/store";
import { SHOWCASE_SUBFOLDER, deleteImage, saveImage } from "@/server/uploads";

/* ───────────── Publicación ───────────── */

/**
 * Publica un cambio en la tienda.
 * updateTag() invalida al instante, pero una regeneración en segundo plano que empezó
 * ANTES del guardado (por cacheLife) puede terminar DESPUÉS y reescribir datos viejos.
 * Por eso se invalida otra vez cuando esas regeneraciones ya terminaron.
 */
const REPUBLISH_DELAY_MS = 3000;

function publish(tag: string) {
  updateTag(tag);
  after(async () => {
    await new Promise((r) => setTimeout(r, REPUBLISH_DELAY_MS));
    revalidateTag(tag, { expire: 0 });
  });
}

/* ───────────── Sesión ───────────── */

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const password = String(formData.get("password") ?? "");
  if (!password || !checkPassword(password)) {
    // Pequeña pausa para frenar intentos por fuerza bruta.
    await new Promise((r) => setTimeout(r, 800));
    return { ok: false, message: "Contraseña incorrecta." };
  }
  await startSession();
  redirect("/admin");
}

export async function logoutAction() {
  await endSession();
  redirect("/admin/login");
}

/* ───────────── Productos ───────────── */

function parseJson(formData: FormData, key: string): unknown {
  try {
    return JSON.parse(String(formData.get(key) ?? "null"));
  } catch {
    return null;
  }
}

export async function saveProductAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "") || undefined;
  const parsed = productInput.safeParse(parseJson(formData, "payload"));
  if (!parsed.success) return toFormErrors(parsed.error);
  const input = parsed.data;

  const existing = id ? await getProductById(id) : undefined;
  if (id && !existing) return { ok: false, message: "El producto ya no existe." };

  // La foto se guarda antes de tocar la base: si falla, no queda nada a medias.
  const file = formData.get("image");
  let newImage: string | undefined;
  if (file instanceof File && file.size > 0) {
    try {
      newImage = await saveImage(file);
    } catch (e) {
      return { ok: false, message: (e as Error).message, errors: { image: (e as Error).message } };
    }
  }

  const productId = existing?.id ?? `p_${randomUUID().slice(0, 8)}`;
  const previousImage = existing?.image;
  const image = newImage ?? (input.removeImage ? undefined : previousImage);

  const data: Omit<Product, "slug"> = {
    id: productId,
    name: input.name,
    brand: input.brand,
    species: input.species,
    stage: input.stage,
    category: input.category,
    description: input.description,
    highlights: input.highlights,
    badge: input.badge ?? undefined,
    featured: input.featured,
    active: input.active,
    emoji: input.emoji,
    tone: input.tone,
    image,
    variants: input.variants.map((v) => ({
      // Se conservan los ids existentes de los formatos.
      id: v.id && existing?.variants.some((ev) => ev.id === v.id) ? v.id : `${productId}-${randomUUID().slice(0, 6)}`,
      label: v.label,
      price: v.price,
      stock: v.stock,
    })),
  };

  try {
    if (existing) {
      // El slug se fija al crear: cambiarlo rompería links ya compartidos y el SEO.
      // Stock con que se abrió el formulario, por formato: se guarda la diferencia para no pisar ventas hechas mientras tanto.
      const baseStocks = new Map<string, number>();
      input.variants.forEach((v, i) => {
        if (v.baseStock !== undefined) baseStocks.set(data.variants[i].id, v.baseStock);
      });
      await updateProduct({ ...data, slug: existing.slug }, baseStocks);
    } else {
      await createProduct(data, slugify(`${input.brand} ${input.name}`));
    }
  } catch (e) {
    await deleteImage(newImage);
    if ((e as Error).message === "PRODUCT_NOT_FOUND") return { ok: false, message: "El producto ya no existe." };
    console.error("[saveProduct]", e);
    return { ok: false, message: "No se pudo guardar. Intenta de nuevo." };
  }

  if (previousImage !== image) await deleteImage(previousImage);
  publish(CATALOG_TAG);
  redirect("/admin/productos");
}

export async function deleteProductAction(id: string) {
  await requireAdmin();
  await deleteImage(await deleteProduct(id));
  publish(CATALOG_TAG);
}

export async function toggleProductAction(id: string) {
  await requireAdmin();
  await toggleProductActive(id);
  publish(CATALOG_TAG);
}

/** `baseStock`: el stock que mostraba el editor. Se aplica la diferencia, así no se pisa una venta registrada mientras tanto. */
export async function updateStockAction(variantId: string, stock: number, baseStock: number) {
  await requireAdmin();
  const valid = (n: number) => Number.isInteger(n) && n >= 0 && n <= 100_000;
  if (!valid(stock) || !valid(baseStock)) return { ok: false as const };
  const result = await adjustVariantStock(variantId, stock - baseStock);
  if (result === undefined) return { ok: false as const };
  publish(CATALOG_TAG);
  return { ok: true as const, stock: result };
}

/* ───────────── Ventas ───────────── */

export async function registerSaleAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const num = (key: string) => {
    const raw = String(formData.get(key) ?? "").trim();
    return raw === "" ? NaN : Number(raw);
  };
  const parsed = saleInput.safeParse({
    variantId: String(formData.get("variantId") ?? ""),
    qty: num("qty"),
    unitPrice: num("unitPrice"),
    note: String(formData.get("note") ?? ""),
  });
  if (!parsed.success) return toFormErrors(parsed.error);

  try {
    const { remaining } = await registerSale({ id: randomUUID(), ...parsed.data });
    publish(CATALOG_TAG);
    return { ok: true, message: `Venta registrada. Quedan ${remaining} en stock.` };
  } catch (e) {
    if (e instanceof SaleError) {
      if (e.code === "VARIANT_NOT_FOUND") return { ok: false, message: "Ese formato ya no existe. Recarga la página." };
      return {
        ok: false,
        message: e.stock === 0 ? "Ese formato no tiene stock." : `Solo quedan ${e.stock} en stock.`,
        errors: { qty: `Máximo ${e.stock}` },
      };
    }
    console.error("[registerSale]", e);
    return { ok: false, message: "No se pudo registrar la venta. Intenta de nuevo." };
  }
}

export async function voidSaleAction(id: string) {
  await requireAdmin();
  const { restocked } = await voidSale(id);
  if (restocked) publish(CATALOG_TAG);
}

/* ───────────── Pasarela de clientes ───────────── */

export async function saveCustomerPhotoAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "") || undefined;
  const parsed = customerPhotoInput.safeParse(parseJson(formData, "payload"));
  if (!parsed.success) return toFormErrors(parsed.error);
  const input = parsed.data;

  const existing = id ? await getCustomerPhotoById(id) : undefined;
  if (id && !existing) return { ok: false, message: "La foto ya no existe." };

  const file = formData.get("image");
  const hasFile = file instanceof File && file.size > 0;
  if (!existing && !hasFile) return { ok: false, message: "Sube la foto.", errors: { image: "Sube la foto" } };

  // La foto se sube antes de tocar la base: si falla, no queda nada a medias.
  let newImage: string | undefined;
  if (hasFile) {
    try {
      newImage = await saveImage(file, SHOWCASE_SUBFOLDER);
    } catch (e) {
      return { ok: false, message: (e as Error).message, errors: { image: (e as Error).message } };
    }
  }

  const photo = {
    id: existing?.id ?? `f_${randomUUID().slice(0, 8)}`,
    image: newImage ?? existing!.image,
    petName: input.petName,
    ownerName: input.ownerName,
    caption: input.caption,
    productId: input.productId ?? undefined,
    active: input.active,
  };

  try {
    if (existing) await updateCustomerPhoto(photo);
    else await createCustomerPhoto(photo);
  } catch (e) {
    await deleteImage(newImage);
    if ((e as Error).message === "PHOTO_NOT_FOUND") return { ok: false, message: "La foto ya no existe." };
    console.error("[saveCustomerPhoto]", e);
    return { ok: false, message: "No se pudo guardar. Intenta de nuevo." };
  }

  if (existing && newImage) await deleteImage(existing.image);
  publish(SHOWCASE_TAG);
  redirect("/admin/pasarela");
}

export async function deleteCustomerPhotoAction(id: string) {
  await requireAdmin();
  await deleteImage(await deleteCustomerPhoto(id));
  publish(SHOWCASE_TAG);
}

export async function toggleCustomerPhotoAction(id: string) {
  await requireAdmin();
  await toggleCustomerPhotoActive(id);
  publish(SHOWCASE_TAG);
}

export async function moveCustomerPhotoAction(id: string, direction: -1 | 1) {
  await requireAdmin();
  if (direction !== -1 && direction !== 1) return;
  await moveCustomerPhoto(id, direction);
  publish(SHOWCASE_TAG);
}

export async function setShowcaseEnabledAction(enabled: boolean) {
  await requireAdmin();
  await setShowcaseEnabled(enabled === true);
  publish(SETTINGS_TAG);
}

/* ───────────── Colecciones ───────────── */

export async function saveCollectionAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "") || undefined;
  const parsed = collectionInput.safeParse(parseJson(formData, "payload"));
  if (!parsed.success) return toFormErrors(parsed.error);
  const input = parsed.data;

  if (id && !(await getCollectionById(id))) return { ok: false, message: "La colección ya no existe." };

  try {
    if (id) await updateCollection({ id, ...input });
    else await createCollection({ id: `c_${randomUUID().slice(0, 8)}`, ...input });
  } catch (e) {
    if ((e as Error).message === "COLLECTION_NOT_FOUND") return { ok: false, message: "La colección ya no existe." };
    console.error("[saveCollection]", e);
    return { ok: false, message: "No se pudo guardar. Intenta de nuevo." };
  }

  publish(CATALOG_TAG);
  redirect("/admin/colecciones");
}

export async function deleteCollectionAction(id: string) {
  await requireAdmin();
  await deleteCollection(id);
  publish(CATALOG_TAG);
}

export async function toggleCollectionAction(id: string) {
  await requireAdmin();
  await toggleCollectionActive(id);
  publish(CATALOG_TAG);
}

export async function moveCollectionAction(id: string, direction: -1 | 1) {
  await requireAdmin();
  if (direction !== -1 && direction !== 1) return;
  await moveCollection(id, direction);
  publish(CATALOG_TAG);
}

/* ───────────── Ofertas ───────────── */

export async function saveOfferAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "") || undefined;
  const parsed = offerInput.safeParse(parseJson(formData, "payload"));
  if (!parsed.success) return toFormErrors(parsed.error);
  const input = parsed.data;

  if (id && !(await getOfferById(id))) return { ok: false, message: "La oferta ya no existe." };

  const offer = {
    id: id ?? `o_${randomUUID().slice(0, 8)}`,
    name: input.name,
    kind: input.kind,
    value: input.value,
    scope: input.scope,
    targets: input.scope === "all" ? [] : Array.from(new Set(input.targets)),
    active: input.active,
    startsOn: input.startsOn ?? undefined,
    endsOn: input.endsOn ?? undefined,
  };

  try {
    if (id) await updateOffer(offer);
    else await createOffer(offer);
  } catch (e) {
    if ((e as Error).message === "OFFER_NOT_FOUND") return { ok: false, message: "La oferta ya no existe." };
    console.error("[saveOffer]", e);
    return { ok: false, message: "No se pudo guardar. Intenta de nuevo." };
  }

  publish(CATALOG_TAG);
  redirect("/admin/ofertas");
}

export async function deleteOfferAction(id: string) {
  await requireAdmin();
  await deleteOffer(id);
  publish(CATALOG_TAG);
}

export async function toggleOfferAction(id: string) {
  await requireAdmin();
  await toggleOfferActive(id);
  publish(CATALOG_TAG);
}

/* ───────────── Ajustes ───────────── */

export async function saveSettingsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const payload = parseJson(formData, "payload");
  // Sin despacho, las zonas y el monto de despacho gratis no se piden: se conserva lo guardado
  // tal cual, para que al activarlo más adelante esté todo como lo dejaste.
  if (payload && typeof payload === "object" && (payload as { delivery?: unknown }).delivery === false) {
    const stored = await readSettings();
    Object.assign(payload, { freeShippingFrom: stored.freeShippingFrom, shippingZones: stored.shippingZones });
  }
  const parsed = settingsInput.safeParse(payload);
  if (!parsed.success) return toFormErrors(parsed.error);
  const input = parsed.data;

  const used = new Set<string>();
  const shippingZones: ShippingZone[] = input.shippingZones.map((z) => {
    const base = slugify(z.name) || "zona";
    let zoneId = z.id || base;
    // Ids estables y únicos (el checkout los usa para la opción elegida).
    for (let i = 2; used.has(zoneId) || zoneId === PICKUP_ID; i++) zoneId = `${base}-${i}`;
    used.add(zoneId);
    return { ...z, id: zoneId };
  });
  await saveSettings({ ...input, shippingZones });

  publish(SETTINGS_TAG);
  return { ok: true, message: "Cambios guardados y publicados." };
}
