import Link from "next/link";
import { ProductForm } from "@/components/admin/product-form";

export const metadata = { title: "Nuevo producto" };

export default function NewProductPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <Link href="/admin/productos" className="text-sm font-semibold text-ink-soft hover:text-ink">← Productos</Link>
        <h1 className="h-section mt-1">Nuevo producto</h1>
      </header>
      <ProductForm />
    </div>
  );
}
