import Link from "next/link";
import { notFound } from "next/navigation";
import { getOfferById, listCollections, listProducts } from "@/server/store";
import { OfferForm } from "@/components/admin/offer-form";

export const metadata = { title: "Editar oferta" };

export default async function EditOfferPage(props: PageProps<"/admin/ofertas/[id]">) {
  const { id } = await props.params;
  const [offer, products, collections] = await Promise.all([getOfferById(id), listProducts(), listCollections()]);
  if (!offer) notFound();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <Link href="/admin/ofertas" className="text-sm font-semibold text-ink-soft hover:text-ink">← Ofertas</Link>
        <h1 className="h-section mt-1">{offer.name}</h1>
      </header>
      {/* key: si se guarda y se vuelve a abrir, el formulario parte con los datos nuevos. */}
      <OfferForm key={JSON.stringify(offer)} offer={offer} products={products} collections={collections} />
    </div>
  );
}
