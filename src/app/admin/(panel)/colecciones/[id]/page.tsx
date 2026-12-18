import Link from "next/link";
import { notFound } from "next/navigation";
import { getCollectionById, listProducts } from "@/server/store";
import { CollectionForm } from "@/components/admin/collection-form";

export const metadata = { title: "Editar colección" };

export default async function EditCollectionPage(props: PageProps<"/admin/colecciones/[id]">) {
  const { id } = await props.params;
  const [collection, products] = await Promise.all([getCollectionById(id), listProducts()]);
  if (!collection) notFound();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <Link href="/admin/colecciones" className="text-sm font-semibold text-ink-soft hover:text-ink">← Colecciones</Link>
        <h1 className="h-section mt-1">{collection.emoji} {collection.name}</h1>
      </header>
      {/* key: si se guarda y se vuelve a abrir, el formulario parte con los datos nuevos. */}
      <CollectionForm key={JSON.stringify(collection)} collection={collection} products={products} />
    </div>
  );
}
