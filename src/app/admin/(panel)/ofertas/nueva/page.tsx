import Link from "next/link";
import { listCollections, listProducts } from "@/server/store";
import { OfferForm } from "@/components/admin/offer-form";

export const metadata = { title: "Nueva oferta" };

export default async function NewOfferPage() {
  const [products, collections] = await Promise.all([listProducts(), listCollections()]);
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <Link href="/admin/ofertas" className="text-sm font-semibold text-ink-soft hover:text-ink">← Ofertas</Link>
        <h1 className="h-section mt-1">Nueva oferta</h1>
      </header>
      <OfferForm products={products} collections={collections} />
    </div>
  );
}
