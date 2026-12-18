import Link from "next/link";
import { notFound } from "next/navigation";
import { getCustomerPhotoById, listProducts } from "@/server/store";
import { CustomerPhotoForm } from "@/components/admin/customer-photo-form";

export const metadata = { title: "Editar foto" };

export default async function EditCustomerPhotoPage(props: PageProps<"/admin/pasarela/[id]">) {
  const { id } = await props.params;
  const [photo, products] = await Promise.all([getCustomerPhotoById(id), listProducts()]);
  if (!photo) notFound();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <Link href="/admin/pasarela" className="text-sm font-semibold text-ink-soft hover:text-ink">← Pasarela de clientes</Link>
        <h1 className="h-section mt-1">Foto de {photo.petName}</h1>
      </header>
      {/* key: si se guarda y se vuelve a abrir, el formulario parte con los datos nuevos. */}
      <CustomerPhotoForm key={JSON.stringify(photo)} photo={photo} products={products} />
    </div>
  );
}
