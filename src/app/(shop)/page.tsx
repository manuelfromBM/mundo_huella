import { Hero } from "@/components/sections/hero";
import { TrustBar } from "@/components/sections/trust-bar";
import { ShopBy } from "@/components/sections/shop-by";
import { Featured } from "@/components/sections/featured";
import { ClubBanner } from "@/components/sections/club-banner";
import { HowToBuy } from "@/components/sections/how-to-buy";
import { CustomerShowcase } from "@/components/sections/customer-showcase";
import { Testimonials } from "@/components/sections/testimonials";
import { Faq } from "@/components/sections/faq";
import { FinalCta } from "@/components/sections/final-cta";

/**
 * Embudo de la home:
 * Atención (Hero) → Confianza (TrustBar) → Exploración (ShopBy, Featured)
 * → Fidelización (Club) → Fricción cero (HowToBuy) → Prueba social (Pasarela de clientes, testimonios)
 * → Objeciones (FAQ) → Cierre (CTA).
 */
export default function Home() {
  return (
    <>
      <Hero />
      <TrustBar />
      <ShopBy />
      <Featured />
      <ClubBanner />
      <HowToBuy />
      <CustomerShowcase />
      <Testimonials />
      <Faq />
      <FinalCta />
    </>
  );
}
