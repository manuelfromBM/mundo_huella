import Link from "next/link";
import { listProducts } from "@/server/store";
import { ProductsTable } from "@/components/admin/products-table";

export const metadata = { title: "Productos" };

export default async function AdminProductsPage() {
  const products = await listProducts();
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Catálogo</p>
          <h1 className="h-section mt-1">Productos</h1>
        </div>
        <Link href="/admin/productos/nuevo" className="btn-primary">+ Nuevo producto</Link>
      </header>
      <ProductsTable products={products} />
    </div>
  );
}
