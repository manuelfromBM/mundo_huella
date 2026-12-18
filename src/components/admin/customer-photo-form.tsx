"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useState } from "react";
import type { Product } from "@/data/catalog";
import type { CustomerPhoto } from "@/data/showcase";
import { saveCustomerPhotoAction } from "@/app/admin/actions";
import { Field, FormMessage, SectionCard } from "@/components/admin/form-ui";
import { ShowcaseCard } from "@/components/sections/showcase-card";

export function CustomerPhotoForm({ photo, products }: { photo?: CustomerPhoto; products: Product[] }) {
  const [state, action, pending] = useActionState(saveCustomerPhotoAction, {});
  const err = state.errors ?? {};

  const [petName, setPetName] = useState(photo?.petName ?? "");
  const [ownerName, setOwnerName] = useState(photo?.ownerName ?? "");
  const [caption, setCaption] = useState(photo?.caption ?? "");
  const [productId, setProductId] = useState(photo?.productId ?? "");
  const [active, setActive] = useState(photo?.active ?? true);
  const [preview, setPreview] = useState<string | undefined>(photo?.image);

  // Libera la URL temporal de la vista previa al cambiar de foto o salir.
  useEffect(() => () => {
    if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
  }, [preview]);

  const product = products.find((p) => p.id === productId);

  return (
    <form
      // Envío manual: React 19 resetea los campos tras un action, y si hay errores queremos conservarlos.
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        fd.set("payload", JSON.stringify({ petName, ownerName, caption, productId: productId || null, active }));
        startTransition(() => action(fd));
      }}
      className="grid gap-6 lg:grid-cols-[1fr_20rem]"
    >
      <input type="hidden" name="id" value={photo?.id ?? ""} />

      <div className="min-w-0 space-y-6">
        <FormMessage state={state} />

        <SectionCard title="Foto">
          <Field
            label={photo ? "Cambiar foto" : "Foto de la mascota *"}
            error={err.image}
            hint="JPG, PNG o WebP, hasta 4 MB. Mejor vertical, con la mascota usando o comiendo el producto."
          >
            <input
              type="file"
              name="image"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="input file:mr-4 file:rounded-full file:border-0 file:bg-ink file:px-4 file:py-1.5 file:text-xs file:font-bold file:text-white"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) setPreview(URL.createObjectURL(file));
              }}
            />
          </Field>
        </SectionCard>

        <SectionCard title="Datos">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre de la mascota *" error={err.petName}>
              <input className="input" value={petName} onChange={(e) => setPetName(e.target.value)} placeholder="Toby" maxLength={40} />
            </Field>
            <Field label="Nombre del dueño" error={err.ownerName} hint="Opcional. Ej.: Camila R. (pide permiso antes)">
              <input className="input" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} maxLength={40} />
            </Field>
          </div>
          <Field label="Comentario" error={err.caption} hint={`Opcional. ${caption.length}/160`}>
            <textarea className="input" rows={2} value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={160} placeholder="¡Le encantó su nuevo alimento!" />
          </Field>
          <Field label="Producto que aparece" error={err.productId} hint="Opcional. La tarjeta enlaza a la ficha del producto (si está publicado).">
            <select className="input" value={productId} onChange={(e) => setProductId(e.target.value)}>
              <option value="">Sin producto</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.brand} {p.name}{!p.active ? " (oculto)" : ""}
                </option>
              ))}
            </select>
          </Field>
        </SectionCard>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-8 lg:self-start">
        <SectionCard title="Vista previa">
          {preview ? (
            <ShowcaseCard
              photo={{
                id: "preview",
                image: preview,
                petName: petName || "Nombre",
                ownerName,
                caption,
                product: product && { name: product.name, brand: product.brand, slug: product.slug },
              }}
              preview
            />
          ) : (
            <div className="grid aspect-[4/5] place-items-center rounded-2xl bg-cream text-sm text-ink-soft">Sube una foto</div>
          )}
        </SectionCard>

        <SectionCard title="Publicación">
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="mt-0.5 accent-brand" />
            <span><strong>Publicada</strong><br /><span className="text-ink-soft">Visible en el carrusel de la portada</span></span>
          </label>
        </SectionCard>

        <div className="flex gap-3">
          <Link href="/admin/pasarela" className="btn-ghost flex-1">Cancelar</Link>
          <button type="submit" disabled={pending} className="btn-primary flex-1">
            {pending ? "Guardando…" : "Guardar"}
          </button>
        </div>
      </aside>
    </form>
  );
}

