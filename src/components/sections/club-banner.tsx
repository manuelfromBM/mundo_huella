import { waLink } from "@/lib/whatsapp";
import { getSettings } from "@/server/queries";

/**
 * Club Huella: estrategia de recompra. El alimento se acaba cada ~30 días,
 * así que se ofrece un recordatorio por WhatsApp + beneficio por fidelidad.
 */
export async function ClubBanner() {
  const { whatsapp } = await getSettings();
  return (
    <section className="container-page py-12">
      <div className="relative grid gap-8 overflow-hidden rounded-[2.5rem] bg-ink p-8 text-white md:grid-cols-[1.4fr_1fr] md:p-14">
        <div className="absolute -right-16 -bottom-24 size-80 rounded-full bg-brand/30 blur-2xl" aria-hidden />
        <div className="relative space-y-5">
          <p className="eyebrow text-sun">Club Huella</p>
          <h2 className="font-display text-4xl leading-tight font-semibold">
            Nunca más te quedes sin alimento a medianoche 🌙
          </h2>
          <p className="max-w-lg text-white/80">
            Únete gratis y te avisamos por WhatsApp cuando se esté acabando el saco de tu mascota. Además, acumula
            huellas: cada 5 compras, la sexta tiene <strong className="text-sun">10% de descuento</strong>.
          </p>
          <a href={waLink(whatsapp, "¡Hola! Quiero unirme al Club Huella 🐾")} target="_blank" rel="noopener noreferrer" className="btn-whatsapp">
            Unirme al Club por WhatsApp
          </a>
        </div>
        <ul className="relative grid content-center gap-3">
          {["Recordatorio de recompra", "Descuentos exclusivos", "Prioridad en tus pedidos", "Ofertas antes que nadie"].map((b) => (
            <li key={b} className="flex items-center gap-3 rounded-2xl bg-white/10 px-5 py-4 font-semibold backdrop-blur">
              <span className="grid size-7 place-items-center rounded-full bg-mint text-sm">✓</span> {b}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
