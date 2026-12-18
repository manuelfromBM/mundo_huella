"use client";

import Image from "next/image";
import Link from "next/link";
import { startTransition, useActionState, useEffect, useState } from "react";
import { BADGES, TONES, categories, speciesList, stages, toneNames, type Badge, type Product, type Tone } from "@/data/catalog";
import { saveProductAction } from "@/app/admin/actions";
import { discountPercent, formatCLP } from "@/lib/format";
import { Field, FormMessage, SectionCard } from "@/components/admin/form-ui";

type Row = { key: string; id?: string; label: string; price: string; compareAt: string; stock: string; baseStock?: number };

const EMOJIS = ["🐶", "🐕", "🦮", "🐱", "🐈", "😺", "🐰", "🐟", "🦴", "🥫", "🍪", "🧼", "🪣", "🎾", "🍽️", "🐭"];
const toneSwatch: Record<Tone, string> = { orange: "bg-brand", mint: "bg-mint", sun: "bg-sun", sky: "bg-sky", rose: "bg-rose" };
const toneSoft: Record<Tone, string> = { orange: "bg-brand-soft", mint: "bg-mint-soft", sun: "bg-sun-soft", sky: "bg-sky-soft", rose: "bg-rose-soft" };

let keySeq = 0;
const newKey = () => `row-${++keySeq}`;

export function ProductForm({ product }: { product?: Product }) {
  const [state, action, pending] = useActionState(saveProductAction, {});
  const err = state.errors ?? {};

  const [name, setName] = useState(product?.name ?? "");
  const [brand, setBrand] = useState(product?.brand ?? "");
  const [emoji, setEmoji] = useState(product?.emoji ?? "🐶");
  const [tone, setTone] = useState<Tone>(product?.tone ?? "orange");
  const [badge, setBadge] = useState<Badge | "">(product?.badge ?? "");
  const [rows, setRows] = useState<Row[]>(
    product?.variants.map((v) => ({ key: newKey(), id: v.id, label: v.label, price: String(v.price), compareAt: v.compareAt ? String(v.compareAt) : "", stock: String(v.stock), baseStock: v.stock })) ?? [
      { key: newKey(), label: "", price: "", compareAt: "", stock: "0" },
    ],
  );
  const [preview, setPreview] = useState<string | undefined>(product?.image);
  const [removeImage, setRemoveImage] = useState(false);

  // Libera la URL temporal de la vista previa al cambiar de foto o salir.
  useEffect(() => () => {
    if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
  }, [preview]);

  const updateRow = (key: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const num = (v: string) => (v.trim() === "" ? NaN : Number(v));

  /** Todo menos la foto viaja como JSON; la foto va como archivo en el mismo FormData. */
  const buildPayload = (form: HTMLFormElement) => {
    const fd = new FormData(form);
    return JSON.stringify({
      name,
      brand,
      species: fd.get("species"),
      stage: fd.get("stage"),
      category: fd.get("category"),
      description: String(fd.get("description") ?? ""),
      highlights: String(fd.get("highlights") ?? "").split("\n").map((s) => s.trim()).filter(Boolean),
      badge: badge || null,
      featured: fd.get("featured") === "on",
      active: fd.get("active") === "on",
      emoji,
      tone,
      removeImage,
      variants: rows.map((r) => ({
        id: r.id,
        label: r.label,
        price: num(r.price),
        compareAt: r.compareAt.trim() === "" ? null : num(r.compareAt),
        stock: num(r.stock),
        baseStock: r.baseStock,
      })),
    });
  };

  const firstPrice = num(rows[0]?.price ?? "");
  const firstCompare = num(rows[0]?.compareAt ?? "");
  const shownImage = removeImage ? undefined : preview;

  return (
    <form
      // Envío manual (no `action={...}`): React 19 resetea los campos tras un action,
      // y si hay errores de validación queremos conservar lo que se escribió.
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        fd.set("payload", buildPayload(e.currentTarget));
        startTransition(() => action(fd));
      }}
      className="grid gap-6 lg:grid-cols-[1fr_20rem]"
    >
      <input type="hidden" name="id" value={product?.id ?? ""} />

      <div className="min-w-0 space-y-6">
        <FormMessage state={state} />

        <SectionCard title="Información básica">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre del producto *" error={err.name}>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Adulto Raza Mediana" />
            </Field>
            <Field label="Marca *" error={err.brand}>
              <input className="input" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="NutriCan" />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Mascota">
              <select name="species" defaultValue={product?.species ?? "perro"} className="input">
                {speciesList.map((s) => <option key={s.id} value={s.id}>{s.emoji} {s.name}</option>)}
              </select>
            </Field>
            <Field label="Edad">
              <select name="stage" defaultValue={product?.stage ?? "adulto"} className="input">
                {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
            <Field label="Categoría">
              <select name="category" defaultValue={product?.category ?? "alimento-seco"} className="input">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Descripción" error={err.description} hint="Qué es, para quién es y por qué elegirlo.">
            <textarea name="description" defaultValue={product?.description} rows={4} className="input" />
          </Field>
          <Field label="Destacados" error={err.highlights} hint="Uno por línea, máximo 6. Ej: Sin colorantes">
            <textarea name="highlights" defaultValue={product?.highlights.join("\n")} rows={3} className="input" />
          </Field>
        </SectionCard>

        <SectionCard title="Formatos, precios y stock" description="Cada formato (1 kg, 3 kg, 15 kg…) tiene su propio precio y stock.">
          {err.variants && <p className="text-sm font-semibold text-rose">{err.variants}</p>}
          <div className="space-y-3">
            {rows.map((r, i) => (
              <div key={r.key} className="grid grid-cols-2 gap-3 rounded-2xl bg-cream p-4 sm:grid-cols-[1.3fr_1fr_1fr_0.8fr_auto] sm:items-start">
                <Field label="Formato" error={err[`variants.${i}.label`]}>
                  <input className="input" value={r.label} onChange={(e) => updateRow(r.key, { label: e.target.value })} placeholder="3 kg" />
                </Field>
                <Field label="Precio $" error={err[`variants.${i}.price`]}>
                  <input className="input" type="number" min={0} inputMode="numeric" value={r.price} onChange={(e) => updateRow(r.key, { price: e.target.value })} />
                </Field>
                <Field label="Precio antes $" error={err[`variants.${i}.compareAt`]} hint="Opcional">
                  <input className="input" type="number" min={0} inputMode="numeric" value={r.compareAt} onChange={(e) => updateRow(r.key, { compareAt: e.target.value })} />
                </Field>
                <Field label="Stock" error={err[`variants.${i}.stock`]}>
                  <input className="input" type="number" min={0} inputMode="numeric" value={r.stock} onChange={(e) => updateRow(r.key, { stock: e.target.value })} />
                </Field>
                <button
                  type="button"
                  onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
                  disabled={rows.length === 1}
                  className="self-end rounded-xl px-3 py-3 text-sm font-semibold text-ink-soft hover:text-rose disabled:opacity-30 sm:mt-7"
                  aria-label={`Quitar formato ${r.label || i + 1}`}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setRows((rs) => [...rs, { key: newKey(), label: "", price: "", compareAt: "", stock: "0" }])}
            disabled={rows.length >= 12}
            className="btn-ghost !py-2"
          >
            + Agregar formato
          </button>
        </SectionCard>

        <SectionCard title="Foto">
          <Field label="Foto del producto" error={err.image} hint="JPG, PNG o WebP, hasta 4 MB. Idealmente fondo blanco y cuadrada.">
            <input
              type="file"
              name="image"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="input file:mr-4 file:rounded-full file:border-0 file:bg-ink file:px-4 file:py-1.5 file:text-xs file:font-bold file:text-white"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setPreview(URL.createObjectURL(file));
                  setRemoveImage(false);
                }
              }}
            />
          </Field>
          {product?.image && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={removeImage} onChange={(e) => setRemoveImage(e.target.checked)} className="accent-brand" />
              Quitar la foto actual (se mostrará el emoji)
            </label>
          )}
        </SectionCard>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-8 lg:self-start">
        <SectionCard title="Vista previa">
          <div className="relative grid aspect-square place-items-center overflow-hidden rounded-2xl bg-cream">
            {shownImage ? (
              <Image src={shownImage} alt="Vista previa" fill unoptimized className="object-contain p-3" />
            ) : (
              <span className={`grid size-full place-items-center text-8xl ${toneSoft[tone]}`}>{emoji}</span>
            )}
            {badge && <span className="absolute top-3 left-3 rounded-full bg-sun px-3 py-1 text-[11px] font-bold">{badge}</span>}
          </div>
          <div>
            <p className="text-xs font-bold tracking-widest text-ink-soft uppercase">{brand || "Marca"}</p>
            <p className="font-display text-xl">{name || "Nombre del producto"}</p>
            <p className="mt-1 text-lg font-extrabold">
              {Number.isFinite(firstPrice) ? formatCLP(firstPrice) : "$—"}
              {Number.isFinite(firstCompare) && firstCompare > firstPrice && (
                <span className="ml-2 text-sm font-semibold text-rose">-{discountPercent(firstPrice, firstCompare)}%</span>
              )}
            </p>
          </div>
        </SectionCard>

        <SectionCard title="Publicación">
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="active" defaultChecked={product?.active ?? true} className="mt-0.5 accent-brand" />
            <span><strong>Publicado</strong><br /><span className="text-ink-soft">Visible en la tienda</span></span>
          </label>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="featured" defaultChecked={product?.featured ?? false} className="mt-0.5 accent-brand" />
            <span><strong>Destacado</strong><br /><span className="text-ink-soft">Aparece en “Los más vendidos” de la home</span></span>
          </label>
          <Field label="Etiqueta">
            <select value={badge} onChange={(e) => setBadge(e.target.value as Badge | "")} className="input">
              <option value="">Sin etiqueta</option>
              {BADGES.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </Field>
        </SectionCard>

        <SectionCard title="Sin foto: emoji y color">
          <div className="flex flex-wrap gap-1.5">
            {EMOJIS.map((e) => (
              <button key={e} type="button" onClick={() => setEmoji(e)} className={`grid size-9 place-items-center rounded-lg text-xl ${emoji === e ? "bg-ink/10 ring-2 ring-ink" : "hover:bg-cream"}`}>
                {e}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            {TONES.map((t) => (
              <button key={t} type="button" onClick={() => setTone(t)} title={toneNames[t]} aria-label={toneNames[t]} className={`size-8 rounded-full ${toneSwatch[t]} ${tone === t ? "ring-2 ring-ink ring-offset-2" : ""}`} />
            ))}
          </div>
        </SectionCard>

        <div className="flex gap-3">
          <button type="submit" disabled={pending} className="btn-primary flex-1">
            {pending ? "Guardando…" : product ? "Guardar cambios" : "Crear producto"}
          </button>
          <Link href="/admin/productos" className="btn-ghost">Cancelar</Link>
        </div>
        {product && (
          <Link href={`/producto/${product.slug}`} target="_blank" className="block text-center text-sm font-semibold text-ink-soft hover:text-ink">
            Ver en la tienda ↗
          </Link>
        )}
      </aside>
    </form>
  );
}
