import Link from "next/link";
import { waLink } from "@/lib/whatsapp";
import { getSettings } from "@/server/queries";

export async function FinalCta() {
  const { whatsapp } = await getSettings();
  return (
    <section className="container-page">
      <div className="relative overflow-hidden rounded-[2.5rem] bg-brand px-8 py-14 text-center text-white md:py-20">
        <span className="absolute top-6 left-8 text-6xl opacity-30" aria-hidden>🐾</span>
        <span className="absolute right-10 bottom-6 text-7xl opacity-30" aria-hidden>🐾</span>
        <h2 className="font-display text-4xl font-semibold sm:text-5xl">Tu mascota te lo va a agradecer</h2>
        <p className="mx-auto mt-4 max-w-xl text-white/90">Haz tu primer pedido hoy y obtén 10% de descuento usando el código <strong>HUELLA10</strong>.</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/catalogo" className="btn bg-white text-ink hover:bg-cream">Comprar ahora</Link>
          <a href={waLink(whatsapp, "¡Hola! Quiero usar mi código HUELLA10 🐾")} target="_blank" rel="noopener noreferrer" className="btn border-2 border-white/60 text-white hover:bg-white/10">
            Escribir por WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}
