import Link from "next/link";
import { getShopProducts } from "@/server/queries";
import { ProductCard } from "@/components/product/product-card";

export async function Featured() {
  const featured = (await getShopProducts()).filter((p) => p.featured).slice(0, 8);
  return (
    <section className="container-page py-12">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Favoritos de la casa</p>
          <h2 className="h-section mt-2">Los más vendidos</h2>
        </div>
        <Link href="/catalogo" className="hidden text-sm font-bold text-brand hover:underline sm:block">Ver todo el catálogo →</Link>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {featured.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
