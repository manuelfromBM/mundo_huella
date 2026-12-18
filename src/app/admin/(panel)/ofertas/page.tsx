import Link from "next/link";
import { listCollections, listOffers, listProducts } from "@/server/store";
import { OffersList } from "@/components/admin/offers-list";

export const metadata = { title: "Ofertas" };

export default async function AdminOffersPage() {
  const [offers, products, collections] = await Promise.all([listOffers(), listProducts(), listCollections()]);
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Precios</p>
          <h1 className="h-section mt-1">Ofertas</h1>
          <p className="mt-2 max-w-xl text-sm text-ink-soft">
            Descuentos que tú activas o pausas cuando quieras. El precio rebajado se ve en la tienda y en el mensaje de pedido por WhatsApp.
            Si a un producto le tocan varias ofertas, se aplica la que más descuenta (no se suman).
          </p>
        </div>
        <Link href="/admin/ofertas/nueva" className="btn-primary">+ Nueva oferta</Link>
      </header>
      <OffersList offers={offers} products={products} collections={collections} />
    </div>
  );
}
