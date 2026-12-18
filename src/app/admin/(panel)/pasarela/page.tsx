import Link from "next/link";
import { listCustomerPhotos, listProducts, readSettings } from "@/server/store";
import { CustomerPhotosList } from "@/components/admin/customer-photos-list";

export const metadata = { title: "Pasarela de clientes" };

export default async function AdminShowcasePage() {
  const [photos, products, settings] = await Promise.all([listCustomerPhotos(), listProducts(), readSettings()]);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Portada</p>
          <h1 className="h-section mt-1">Pasarela de clientes</h1>
          <p className="mt-2 max-w-xl text-sm text-ink-soft">
            Fotos de las mascotas de tus clientes usando tus productos. Se muestran en un carrusel en la portada, en el orden de esta lista.
          </p>
        </div>
        <Link href="/admin/pasarela/nueva" className="btn-primary">+ Agregar foto</Link>
      </header>
      <CustomerPhotosList photos={photos} products={products} enabled={settings.showcaseEnabled} />
    </div>
  );
}
