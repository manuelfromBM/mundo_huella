"use server";

import { randomUUID } from "node:crypto";
import { revalidateTag, updateTag } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { slugify, type Product } from "@/data/catalog";
import { PICKUP_ID, type ShippingZone } from "@/data/settings";
import { checkPassword, endSession, requireAdmin, startSession } from "@/server/auth";
import { CATALOG_TAG, SETTINGS_TAG } from "@/server/queries";
import { productInput, settingsInput, toFormErrors, type FormState } from "@/server/schemas";
import {
  createProduct,
  deleteProduct,
  getProductById,
  saveSettings,
  setVariantStock,
  toggleProductActive,
  updateProduct,
} from "@/server/store";
import { deleteImage, saveImage } from "@/server/uploads";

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

  const existing = id ? getProductById(id) : undefined;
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
      // Se conservan los ids existentes: los carritos guardados los referencian.
      id: v.id && existing?.variants.some((ev) => ev.id === v.id) ? v.id : `${productId}-${randomUUID().slice(0, 6)}`,
      label: v.label,
      price: v.price,
      compareAt: v.compareAt ?? undefined,
      stock: v.stock,
    })),
  };

  try {
    if (existing) {
      // El slug se fija al crear: cambiarlo rompería links ya compartidos y el SEO.
      updateProduct({ ...data, slug: existing.slug });
    } else {
      createProduct(data, slugify(`${input.brand} ${input.name}`));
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
  await deleteImage(deleteProduct(id));
  publish(CATALOG_TAG);
}

export async function toggleProductAction(id: string) {
  await requireAdmin();
  toggleProductActive(id);
  publish(CATALOG_TAG);
}

export async function updateStockAction(variantId: string, stock: number) {
  await requireAdmin();
  if (!Number.isInteger(stock) || stock < 0 || stock > 100_000) return { ok: false };
  const ok = setVariantStock(variantId, stock);
  if (ok) publish(CATALOG_TAG);
  return { ok };
}

/* ───────────── Ajustes ───────────── */

export async function saveSettingsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = settingsInput.safeParse(parseJson(formData, "payload"));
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
  saveSettings({ ...input, shippingZones });

  publish(SETTINGS_TAG);
  return { ok: true, message: "Cambios guardados y publicados." };
}
