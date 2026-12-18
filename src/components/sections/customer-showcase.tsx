import { getSettings, getShowcasePhotos } from "@/server/queries";
import { Carousel } from "@/components/carousel";
import { ShowcaseCard } from "@/components/sections/showcase-card";

/**
 * Pasarela de clientes: fotos de mascotas de clientes usando productos de la tienda (prueba social).
 * Se maneja en /admin/pasarela. No se muestra si está desactivada o no hay fotos publicadas.
 */
export async function CustomerShowcase() {
  const [settings, photos] = await Promise.all([getSettings(), getShowcasePhotos()]);
  if (!settings.showcaseEnabled || photos.length === 0) return null;

  return (
    <section id="clientes" className="container-page scroll-mt-24 py-20">
      <Carousel
        title="Pasarela de clientes"
        heading={
          <>
            <p className="eyebrow">Pasarela de clientes</p>
            <h2 className="h-section mt-2">Nuestros regalones felices</h2>
            <p className="mt-2 max-w-xl text-ink-soft">Las mascotas de nuestros clientes disfrutando lo que les llevamos. ¿Nos mandas la foto del tuyo?</p>
          </>
        }
        items={photos.map((photo) => ({ key: photo.id, node: <ShowcaseCard photo={photo} /> }))}
        itemClassName="w-[75%] sm:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-3rem)/4)]"
      />
    </section>
  );
}
