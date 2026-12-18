import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductById } from "@/server/store";
import { ProductForm } from "@/components/admin/product-form";

export const metadata = { title: "Editar producto" };

export default async function EditProductPage(props: PageProps<"/admin/productos/[id]">) {
  const { id } = await props.params;
  const product = await getProductById(id);
  if (!product) notFound();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <Link href="/admin/productos" className="text-sm font-semibold text-ink-soft hover:text-ink">← Productos</Link>
        <h1 className="h-section mt-1">{product.brand} {product.name}</h1>
      </header>
      {/* key: si se guarda y se vuelve a abrir, el formulario parte con los datos nuevos. */}
      <ProductForm key={JSON.stringify(product)} product={product} />
    </div>
  );
}
