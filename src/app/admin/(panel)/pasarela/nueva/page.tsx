import Link from "next/link";
import { listProducts } from "@/server/store";
import { CustomerPhotoForm } from "@/components/admin/customer-photo-form";

export const metadata = { title: "Nueva foto" };

export default async function NewCustomerPhotoPage() {
  const products = await listProducts();
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <Link href="/admin/pasarela" className="text-sm font-semibold text-ink-soft hover:text-ink">← Pasarela de clientes</Link>
        <h1 className="h-section mt-1">Nueva foto</h1>
      </header>
      <CustomerPhotoForm products={products} />
    </div>
  );
}
