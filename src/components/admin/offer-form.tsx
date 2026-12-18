"use client";

import Link from "next/link";
import { startTransition, useActionState, useMemo, useState } from "react";
import { brandsOf, categories, minPrice, speciesList, type Collection, type Product } from "@/data/catalog";
import { OFFER_SCOPES, applyOffers, offerLabel, offerStatus, scopeLabels, todayInChile, type Offer, type OfferKind, type OfferScope } from "@/data/offers";
import { saveOfferAction } from "@/app/admin/actions";
import { formatCLP } from "@/lib/format";
import { Field, FormMessage, SectionCard } from "@/components/admin/form-ui";
import { ProductThumb } from "@/components/admin/product-thumb";
import { statusStyles } from "@/components/admin/offers-list";

export function OfferForm({ offer, products, collections }: { offer?: Offer; products: Product[]; collections: Collection[] }) {
  const [state, action, pending] = useActionState(saveOfferAction, {});
  const err = state.errors ?? {};

  const [name, setName] = useState(offer?.name ?? "");
  const [kind, setKind] = useState<OfferKind>(offer?.kind ?? "percent");
  const [value, setValue] = useState(offer ? String(offer.value) : "");
  const [scope, setScope] = useState<OfferScope>(offer?.scope ?? "all");
  const [targets, setTargets] = useState<string[]>(offer?.targets ?? []);
  const [active, setActive] = useState(offer?.active ?? true);
  const [startsOn, setStartsOn] = useState(offer?.startsOn ?? "");
  const [endsOn, setEndsOn] = useState(offer?.endsOn ?? "");
  const [q, setQ] = useState("");

  const brands = useMemo(() => brandsOf(products), [products]);
  const numValue = value.trim() === "" ? NaN : Number(value);

  const changeScope = (next: OfferScope) => {
    setScope(next);
    setTargets([]);
  };
  const toggleTarget = (id: string) => setTargets((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));

  const draft: Offer = {
    id: offer?.id ?? "draft",
    name,
    kind,
    value: Number.isFinite(numValue) ? numValue : 0,
    scope,
    targets,
    active,
    startsOn: startsOn || undefined,
    endsOn: endsOn || undefined,
  };
  const status = offerStatus(draft, todayInChile());

  // Vista previa: cómo quedan los precios si la oferta estuviera vigente.
  const shop = products.filter((p) => p.active);
  const original = new Map(shop.map((p) => [p.id, p]));
  const preview =
    draft.value > 0
      ? applyOffers(shop, [{ ...draft, active: true, startsOn: undefined, endsOn: undefined }], collections)
          .filter((p) => p.offer)
          .map((p) => ({ product: p, before: minPrice(original.get(p.id)!), after: minPrice(p) }))
      : [];

  const submit = () => {
    const fd = new FormData();
    if (offer) fd.set("id", offer.id);
    fd.set(
      "payload",
      JSON.stringify({ name, kind, value: numValue, scope, targets, active, startsOn: startsOn || null, endsOn: endsOn || null }),
    );
    startTransition(() => action(fd));
  };

  const options: { id: string; label: string; sub?: string; product?: Product }[] =
    scope === "categories"
      ? categories.map((c) => ({ id: c.id, label: `${c.emoji} ${c.name}` }))
      : scope === "species"
        ? speciesList.map((s) => ({ id: s.id, label: `${s.emoji} ${s.name}` }))
        : scope === "brands"
          ? brands.map((b) => ({ id: b, label: b }))
          : scope === "collections"
            ? collections.map((c) => ({ id: c.id, label: `${c.emoji} ${c.name}`.trim(), sub: `${c.productIds.length} productos${c.active ? "" : " · oculta en el catálogo"}` }))
            : scope === "products"
              ? products
                  .filter((p) => !q.trim() || `${p.brand} ${p.name}`.toLowerCase().includes(q.trim().toLowerCase()))
                  .map((p) => ({ id: p.id, label: p.name, sub: `${p.brand}${p.active ? "" : " · oculto"}`, product: p }))
              : [];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="space-y-6"
    >
      <FormMessage state={state} />

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <SectionCard title="Descuento">
            <Field label="Nombre de la oferta *" error={err.name} hint="Se muestra en la página del producto, ej. “Cyber Gatos”">
              <input className="input" maxLength={60} placeholder="Semana del gato" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-xs font-bold">Tipo de descuento</p>
                <div className="flex gap-2">
                  {(
                    [
                      ["percent", "% Porcentaje"],
                      ["amount", "$ Monto fijo"],
                    ] as const
                  ).map(([k, label]) => (
                    <button key={k} type="button" onClick={() => setKind(k)} aria-pressed={kind === k} className={`chip flex-1 ${kind === k ? "chip-active" : ""}`}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <Field
                label={kind === "percent" ? "Porcentaje de descuento *" : "Pesos de descuento por unidad *"}
                error={err.value}
                hint={kind === "percent" ? "Entre 1 y 90" : "Se descuenta a cada formato"}
              >
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm font-bold text-ink-soft">{kind === "percent" ? "%" : "$"}</span>
                  <input className="input !pl-9" type="number" min={1} max={kind === "percent" ? 90 : undefined} inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} />
                </div>
              </Field>
            </div>
          </SectionCard>

          <SectionCard title="¿A qué se aplica?">
            <div className="flex flex-wrap gap-2">
              {OFFER_SCOPES.map((s) => (
                <button key={s} type="button" onClick={() => changeScope(s)} aria-pressed={scope === s} className={`chip !px-4 !py-1.5 ${scope === s ? "chip-active" : ""}`}>
                  {scopeLabels[s]}
                </button>
              ))}
            </div>
            {err.targets && <p className="text-xs font-semibold text-rose">{err.targets}</p>}

            {scope === "all" ? (
              <p className="rounded-2xl bg-cream p-4 text-sm text-ink-soft">Se aplica a todos los productos publicados.</p>
            ) : (
              <>
                {scope === "products" && (
                  <input type="search" className="input" placeholder="Buscar por nombre o marca…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar productos" />
                )}
                {scope === "collections" && collections.length === 0 && (
                  <p className="rounded-2xl bg-cream p-4 text-sm text-ink-soft">
                    No tienes colecciones. <Link href="/admin/colecciones/nueva" className="font-bold text-brand underline">Crea una</Link> primero.
                  </p>
                )}
                <ul className={`grid max-h-[26rem] gap-1 overflow-y-auto ${scope === "products" ? "" : "sm:grid-cols-2"}`}>
                  {options.map((o) => {
                    const on = targets.includes(o.id);
                    return (
                      <li key={o.id}>
                        <button
                          type="button"
                          onClick={() => toggleTarget(o.id)}
                          aria-pressed={on}
                          className={`flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition ${on ? "bg-mint-soft" : "hover:bg-cream"}`}
                        >
                          {o.product && <ProductThumb product={o.product} size={36} />}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold">{o.label}</span>
                            {o.sub && <span className="text-xs text-ink-soft">{o.sub}</span>}
                          </span>
                          <span className={`text-sm font-bold ${on ? "text-mint" : "text-ink-soft"}`}>{on ? "✓" : "+"}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <p className="text-xs text-ink-soft">{targets.length} seleccionado{targets.length === 1 ? "" : "s"}</p>
              </>
            )}
          </SectionCard>

          <SectionCard title="Cuándo" description="Actívala o páusala cuando quieras. Las fechas son opcionales: úsalas para programarla.">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="accent-brand" />
              Oferta activa
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Empieza el (opcional)" error={err.startsOn} hint="Vacío = desde ya">
                <input className="input" type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} />
              </Field>
              <Field label="Termina el (opcional)" error={err.endsOn} hint="Incluye ese día completo. Vacío = hasta que la pauses">
                <input className="input" type="date" min={startsOn || undefined} value={endsOn} onChange={(e) => setEndsOn(e.target.value)} />
              </Field>
            </div>
          </SectionCard>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-8 lg:self-start">
          <section className="card space-y-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold">Vista previa</h2>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusStyles[status].className}`}>{statusStyles[status].label}</span>
            </div>
            {draft.value > 0 ? (
              <p className="text-sm text-ink-soft">
                <strong className="text-rose">{offerLabel(draft)}</strong> en <strong className="text-ink">{preview.length}</strong> producto{preview.length === 1 ? "" : "s"} publicados.
              </p>
            ) : (
              <p className="text-sm text-ink-soft">Ingresa el descuento para ver cómo quedan los precios.</p>
            )}
            {preview.length > 0 && (
              <ul className="max-h-[24rem] space-y-2 overflow-y-auto">
                {preview.map(({ product, before, after }) => (
                  <li key={product.id} className="flex items-center gap-3 text-sm">
                    <ProductThumb product={product} size={32} />
                    <span className="min-w-0 flex-1 truncate">{product.name}</span>
                    <span className="text-right whitespace-nowrap">
                      <span className="block text-xs text-ink-soft line-through">{formatCLP(before)}</span>
                      <span className="font-bold">{formatCLP(after)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-xs text-ink-soft">Si un producto tiene otra oferta vigente con más descuento, se queda con esa.</p>
          </section>
        </aside>
      </div>

      <div className="sticky bottom-4 flex justify-end gap-3">
        <Link href="/admin/ofertas" className="btn-ghost shadow-xl">Cancelar</Link>
        <button type="submit" disabled={pending} className="btn-primary shadow-xl">
          {pending ? "Guardando…" : "Guardar y publicar"}
        </button>
      </div>
    </form>
  );
}
