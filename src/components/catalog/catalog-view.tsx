"use client";

import { useMemo, useState } from "react";
import { brandsOf, categories, minPrice, speciesList, stages, type CategoryId, type Product, type Species, type Stage } from "@/data/catalog";
import { ProductCard } from "@/components/product/product-card";
import { ProductCarousel } from "@/components/catalog/product-carousel";

export type CatalogCollection = { id: string; name: string; emoji: string; products: Product[] };

type Sort = "relevancia" | "precio-asc" | "precio-desc";

export type CatalogFilters = {
  especie?: Species;
  categoria?: CategoryId;
  etapa?: Stage;
  marca?: string;
  q?: string;
};

export function CatalogView({
  initial,
  products,
  collections = [],
}: {
  initial: CatalogFilters;
  products: Product[];
  collections?: CatalogCollection[];
}) {
  const brands = useMemo(() => brandsOf(products), [products]);
  const [f, setF] = useState<CatalogFilters>(initial);
  const [sort, setSort] = useState<Sort>("relevancia");

  /** Actualiza filtros y refleja el estado en la URL (compartible, sin recargar). */
  const update = (patch: Partial<CatalogFilters>) => {
    const next = { ...f, ...patch };
    setF(next);
    const params = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => v && params.set(k, String(v)));
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  };

  const results = useMemo(() => {
    const q = f.q?.trim().toLowerCase();
    const list = products.filter(
      (p) =>
        (!f.especie || p.species === f.especie) &&
        (!f.categoria || p.category === f.categoria) &&
        (!f.etapa || p.stage === f.etapa || p.stage === "todas") &&
        (!f.marca || p.brand === f.marca) &&
        (!q || `${p.name} ${p.brand} ${p.description}`.toLowerCase().includes(q)),
    );
    if (sort === "precio-asc") return [...list].sort((a, b) => minPrice(a) - minPrice(b));
    if (sort === "precio-desc") return [...list].sort((a, b) => minPrice(b) - minPrice(a));
    return [...list].sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
  }, [f, sort, products]);

  const activeCount = [f.especie, f.categoria, f.etapa, f.marca, f.q].filter(Boolean).length;

  return (
    <div className="grid gap-8 lg:grid-cols-[16rem_1fr]">
      <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
        <input
          type="search"
          placeholder="Buscar producto o marca…"
          className="input"
          value={f.q ?? ""}
          onChange={(e) => update({ q: e.target.value || undefined })}
          aria-label="Buscar"
        />

        <FilterGroup title="Mascota">
          {speciesList.map((s) => (
            <Chip key={s.id} active={f.especie === s.id} onClick={() => update({ especie: f.especie === s.id ? undefined : s.id })}>
              {s.emoji} {s.name}
            </Chip>
          ))}
        </FilterGroup>

        <FilterGroup title="Categoría">
          {categories.map((c) => (
            <Chip key={c.id} active={f.categoria === c.id} onClick={() => update({ categoria: f.categoria === c.id ? undefined : c.id })}>
              {c.name}
            </Chip>
          ))}
        </FilterGroup>

        <FilterGroup title="Edad">
          {stages.filter((s) => s.id !== "todas").map((s) => (
            <Chip key={s.id} active={f.etapa === s.id} onClick={() => update({ etapa: f.etapa === s.id ? undefined : s.id })}>
              {s.name}
            </Chip>
          ))}
        </FilterGroup>

        <FilterGroup title="Marca">
          {brands.map((b) => (
            <Chip key={b} active={f.marca === b} onClick={() => update({ marca: f.marca === b ? undefined : b })}>
              {b}
            </Chip>
          ))}
        </FilterGroup>

        {activeCount > 0 && (
          <button
            type="button"
            className="text-sm font-bold text-brand hover:underline"
            onClick={() => update({ especie: undefined, categoria: undefined, etapa: undefined, marca: undefined, q: undefined })}
          >
            Limpiar filtros ({activeCount})
          </button>
        )}
      </aside>

      <div className="min-w-0">
        {/* Sin filtros ni búsqueda: las colecciones del panel como carruseles, y después todo el catálogo. */}
        {activeCount === 0 && collections.length > 0 && (
          <div className="mb-12 space-y-10">
            {collections.map((c) => (
              <ProductCarousel key={c.id} title={c.name} emoji={c.emoji} products={c.products} />
            ))}
            <h2 className="border-t border-line pt-10 font-display text-2xl font-semibold">Todos los productos</h2>
          </div>
        )}

        <div className="mb-6 flex items-center justify-between gap-4">
          <p className="text-sm text-ink-soft">
            <strong className="text-ink">{results.length}</strong> productos
          </p>
          <select className="input w-auto" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Ordenar">
            <option value="relevancia">Más vendidos</option>
            <option value="precio-asc">Menor precio</option>
            <option value="precio-desc">Mayor precio</option>
          </select>
        </div>

        {results.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
            {results.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="card grid place-items-center gap-3 p-16 text-center">
            <span className="text-5xl">🔍</span>
            <p className="font-display text-xl">No encontramos productos con esos filtros</p>
            <p className="text-sm text-ink-soft">Prueba quitando algún filtro o pregúntanos por WhatsApp: ¡lo conseguimos!</p>
          </div>
        )}
      </div>
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-3 text-xs font-bold tracking-widest text-ink-soft uppercase">{title}</h3>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={`chip !px-3 !py-1.5 !text-xs ${active ? "chip-active" : ""}`}>
      {children}
    </button>
  );
}
