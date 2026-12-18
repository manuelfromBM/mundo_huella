"use client";

import Link from "next/link";
import { startTransition, useActionState, useMemo, useState } from "react";
import { speciesList, type Collection, type Product, type Species } from "@/data/catalog";
import { saveCollectionAction } from "@/app/admin/actions";
import { Field, FormMessage, SectionCard } from "@/components/admin/form-ui";
import { ProductThumb } from "@/components/admin/product-thumb";

const EMOJIS = ["", "🐱", "🐶", "🐰", "🦴", "🥣", "🥫", "🧼", "🎾", "⭐", "🔥", "🎁", "💸", "🆕"];
const MAX = 40;

export function CollectionForm({ collection, products }: { collection?: Collection; products: Product[] }) {
  const [state, action, pending] = useActionState(saveCollectionAction, {});
  const err = state.errors ?? {};

  const [name, setName] = useState(collection?.name ?? "");
  const [emoji, setEmoji] = useState(collection?.emoji ?? "");
  const [active, setActive] = useState(collection?.active ?? true);
  const [selected, setSelected] = useState<string[]>(collection?.productIds ?? []);
  const [q, setQ] = useState("");
  const [species, setSpecies] = useState<Species | undefined>();

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const chosen = selected.flatMap((id) => byId.get(id) ?? []);
  const selectedSet = new Set(selected);

  const available = useMemo(() => {
    const query = q.trim().toLowerCase();
    return products.filter(
      (p) => (!species || p.species === species) && (!query || `${p.brand} ${p.name}`.toLowerCase().includes(query)),
    );
  }, [products, q, species]);

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= MAX ? s : [...s, id]));
  const move = (index: number, dir: -1 | 1) =>
    setSelected((s) => {
      const next = [...s];
      const to = index + dir;
      if (to < 0 || to >= next.length) return s;
      [next[index], next[to]] = [next[to], next[index]];
      return next;
    });
  const addAllVisible = () =>
    setSelected((s) => [...s, ...available.map((p) => p.id).filter((id) => !s.includes(id))].slice(0, MAX));

  const submit = () => {
    const fd = new FormData();
    if (collection) fd.set("id", collection.id);
    fd.set("payload", JSON.stringify({ name, emoji, active, productIds: selected.filter((id) => byId.has(id)) }));
    startTransition(() => action(fd));
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="space-y-6"
    >
      <FormMessage state={state} />

      <SectionCard title="Datos de la colección" description="El nombre es el título de la fila en el catálogo.">
        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <Field label="Nombre *" error={err.name}>
            <input className="input" maxLength={60} placeholder="Gatos" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <label className="flex items-center gap-2 self-end pb-3 text-sm font-semibold">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="accent-brand" />
            Publicada en el catálogo
          </label>
        </div>
        <div>
          <p className="mb-1.5 text-xs font-bold">Emoji (opcional)</p>
          <div className="flex flex-wrap gap-2">
            {EMOJIS.map((e) => (
              <button
                key={e || "none"}
                type="button"
                onClick={() => setEmoji(e)}
                aria-pressed={emoji === e}
                className={`grid h-10 w-10 place-items-center rounded-xl border text-xl ${emoji === e ? "border-brand bg-brand-soft" : "border-line bg-white"}`}
              >
                {e || <span className="text-xs text-ink-soft">—</span>}
              </button>
            ))}
          </div>
        </div>
      </SectionCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title={`En la colección (${chosen.length})`} description="Este es el orden en el carrusel. Usa las flechas para reordenar.">
          {err.productIds && <p className="text-xs font-semibold text-rose">{err.productIds}</p>}
          {chosen.length === 0 ? (
            <p className="rounded-2xl bg-cream p-8 text-center text-sm text-ink-soft">Elige productos de la lista →</p>
          ) : (
            <ol className="max-h-[32rem] space-y-2 overflow-y-auto">
              {chosen.map((p, i) => (
                <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-cream p-2 pr-3">
                  <ProductThumb product={p} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{p.name}</span>
                    <span className="text-xs text-ink-soft">
                      {p.brand}
                      {!p.active && " · oculto (no se muestra)"}
                    </span>
                  </span>
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Subir ${p.name}`} className="px-1 text-ink-soft hover:text-ink disabled:opacity-30">▲</button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === chosen.length - 1} aria-label={`Bajar ${p.name}`} className="px-1 text-ink-soft hover:text-ink disabled:opacity-30">▼</button>
                  <button type="button" onClick={() => toggle(p.id)} aria-label={`Quitar ${p.name}`} className="px-1 text-ink-soft hover:text-rose">✕</button>
                </li>
              ))}
            </ol>
          )}
        </SectionCard>

        <SectionCard title="Agregar productos" description={`Haz clic para agregar o quitar. Máximo ${MAX}.`}>
          <input type="search" className="input" placeholder="Buscar por nombre o marca…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar productos" />
          <div className="flex flex-wrap items-center gap-2">
            {speciesList.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSpecies(species === s.id ? undefined : s.id)}
                aria-pressed={species === s.id}
                className={`chip !px-3 !py-1.5 !text-xs ${species === s.id ? "chip-active" : ""}`}
              >
                {s.emoji} {s.name}
              </button>
            ))}
            <button type="button" onClick={addAllVisible} disabled={available.length === 0} className="ml-auto text-xs font-bold text-brand hover:underline disabled:opacity-40">
              + Agregar los {available.length}
            </button>
          </div>
          <ul className="max-h-[28rem] space-y-1 overflow-y-auto">
            {available.map((p) => {
              const on = selectedSet.has(p.id);
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => toggle(p.id)}
                    aria-pressed={on}
                    disabled={!on && selected.length >= MAX}
                    className={`flex w-full items-center gap-3 rounded-2xl p-2 text-left transition disabled:opacity-40 ${on ? "bg-mint-soft" : "hover:bg-cream"}`}
                  >
                    <ProductThumb product={p} size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{p.name}</span>
                      <span className="text-xs text-ink-soft">{p.brand}{!p.active && " · oculto"}</span>
                    </span>
                    <span className={`text-sm font-bold ${on ? "text-mint" : "text-ink-soft"}`}>{on ? "✓" : "+"}</span>
                  </button>
                </li>
              );
            })}
            {available.length === 0 && <li className="p-6 text-center text-sm text-ink-soft">No hay productos que coincidan.</li>}
          </ul>
        </SectionCard>
      </div>

      <div className="sticky bottom-4 flex justify-end gap-3">
        <Link href="/admin/colecciones" className="btn-ghost shadow-xl">Cancelar</Link>
        <button type="submit" disabled={pending} className="btn-primary shadow-xl">
          {pending ? "Guardando…" : "Guardar y publicar"}
        </button>
      </div>
    </form>
  );
}
