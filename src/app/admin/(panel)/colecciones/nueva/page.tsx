import Link from "next/link";
import { listProducts } from "@/server/store";
import { CollectionForm } from "@/components/admin/collection-form";

export const metadata = { title: "Nueva colección" };

export default async function NewCollectionPage() {
  const products = await listProducts();
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <Link href="/admin/colecciones" className="text-sm font-semibold text-ink-soft hover:text-ink">← Colecciones</Link>
        <h1 className="h-section mt-1">Nueva colección</h1>
      </header>
      <CollectionForm products={products} />
    </div>
  );
}
