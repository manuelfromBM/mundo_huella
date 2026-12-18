import Link from "next/link";
import { listCollections, listProducts } from "@/server/store";
import { CollectionsList } from "@/components/admin/collections-list";

export const metadata = { title: "Colecciones" };

export default async function AdminCollectionsPage() {
  const [collections, products] = await Promise.all([listCollections(), listProducts()]);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Catálogo</p>
          <h1 className="h-section mt-1">Colecciones</h1>
          <p className="mt-2 max-w-xl text-sm text-ink-soft">
            Cada colección es una fila con carrusel en el catálogo (ej. “Todo para gatos”). Tú eliges qué productos van y en qué orden aparecen las filas.
          </p>
        </div>
        <Link href="/admin/colecciones/nueva" className="btn-primary">+ Nueva colección</Link>
      </header>
      <CollectionsList collections={collections} products={products} />
    </div>
  );
}
