import { site } from "@/data/settings";
import { getSettings, getShopProducts } from "@/server/queries";
import { CatalogProvider } from "@/components/catalog-provider";
import { UIProvider } from "@/components/ui-state";
import { AnnouncementBar } from "@/components/announcement-bar";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { FloatingActions } from "@/components/floating-actions";

export default async function ShopLayout({ children }: LayoutProps<"/">) {
  const [products, settings] = await Promise.all([getShopProducts(), getSettings()]);

  /** Datos estructurados para Google (negocio local). */
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "PetStore",
    name: site.name,
    description: site.description,
    url: site.url,
    telephone: `+${settings.whatsapp}`,
    address: { "@type": "PostalAddress", streetAddress: settings.address, addressLocality: site.city, addressRegion: site.region, addressCountry: "CL" },
    areaServed: site.city,
    sameAs: Object.values(settings.social).filter(Boolean),
  };

  return (
    <CatalogProvider products={products} settings={settings}>
      <UIProvider>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <AnnouncementBar messages={settings.announcements} />
        <Header />
        <main className="flex-1">{children}</main>
        <Footer settings={settings} />
        <CartDrawer />
        <FloatingActions />
      </UIProvider>
    </CatalogProvider>
  );
}
