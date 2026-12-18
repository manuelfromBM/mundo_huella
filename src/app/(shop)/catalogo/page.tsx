import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogView, type CatalogFilters } from "@/components/catalog/catalog-view";
import { brandsOf, categories, speciesList, stages } from "@/data/catalog";
import { getShopCollections, getShopProducts } from "@/server/queries";

export const metadata: Metadata = {
  title: "Productos",
  description: "Alimento seco y húmedo, snacks, higiene y accesorios para perros y gatos en Melipilla.",
};

const pick = <T extends string>(value: unknown, allowed: readonly T[]) =>
  typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;

export default function CatalogoPage(props: PageProps<"/catalogo">) {
  return (
    <div className="container-page py-12">
      <header className="mb-10">
        <p className="eyebrow">Catálogo</p>
        <h1 className="h-section mt-2">Encuentra lo favorito de tu mascota</h1>
      </header>
      {/* Los filtros dependen de la URL: se resuelven en request y el resto de la página queda prerenderizado. */}
      <Suspense fallback={<CatalogSkeleton />}>
        <Catalog searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function Catalog({ searchParams }: { searchParams: PageProps<"/catalogo">["searchParams"] }) {
  const [sp, products, collections] = await Promise.all([searchParams, getShopProducts(), getShopCollections()]);
  const brands = brandsOf(products);
  const initial: CatalogFilters = {
    especie: pick(sp.especie, speciesList.map((s) => s.id)),
    categoria: pick(sp.categoria, categories.map((c) => c.id)),
    etapa: pick(sp.etapa, stages.map((s) => s.id)),
    marca: pick(sp.marca, brands),
    q: typeof sp.q === "string" ? sp.q : undefined,
  };
  // key: si cambian los parámetros por navegación (ej. desde el footer), se reinicia el estado.
  return <CatalogView key={JSON.stringify(initial)} initial={initial} products={products} collections={collections} />;
}

function CatalogSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="card aspect-[3/4] animate-pulse bg-white/60" />
      ))}
    </div>
  );
}
