import type { Metadata } from "next";
import { site } from "@/data/settings";
import { getSettings } from "@/server/queries";
import { waLink } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Contacto y ubicación",
  description: `Visítanos en ${site.city} o escríbenos por WhatsApp. Horarios, dirección y mapa.`,
};

export default async function ContactoPage() {
  const settings = await getSettings();
  const w = settings.whatsapp;
  const phone = w.length === 11 ? `+${w.slice(0, 2)} ${w.slice(2, 3)} ${w.slice(3, 7)} ${w.slice(7)}` : `+${w}`;

  return (
    <div className="container-page py-12">
      <header className="mb-10">
        <p className="eyebrow">Contacto</p>
        <h1 className="h-section mt-2">Conversemos 🐾</h1>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-4">
          <a href={waLink(w, "¡Hola Mundo Huella! 🐾")} target="_blank" rel="noopener noreferrer" className="card flex items-center gap-4 p-6 transition hover:border-[#25d366]">
            <span className="grid size-12 place-items-center rounded-2xl bg-[#25d366] text-2xl text-white">💬</span>
            <span>
              <span className="block font-bold">WhatsApp</span>
              <span className="text-sm text-ink-soft">{phone} · respuesta en minutos</span>
            </span>
          </a>
          <div className="card flex items-center gap-4 p-6">
            <span className="grid size-12 place-items-center rounded-2xl bg-brand-soft text-2xl">📍</span>
            <span>
              <span className="block font-bold">Dirección</span>
              <span className="text-sm text-ink-soft">{settings.address}</span>
            </span>
          </div>
          <div className="card p-6">
            <p className="mb-3 font-bold">🕐 Horario de atención</p>
            <ul className="space-y-1 text-sm text-ink-soft">
              {settings.hours.map((h) => (
                <li key={h.days} className="flex justify-between"><span>{h.days}</span><span className="font-semibold text-ink">{h.time}</span></li>
              ))}
            </ul>
          </div>
          <div className="card flex flex-wrap gap-3 p-6 text-sm font-semibold">
            <a href={settings.social.instagram} className="chip">Instagram</a>
            <a href={settings.social.facebook} className="chip">Facebook</a>
            <a href={settings.social.tiktok} className="chip">TikTok</a>
          </div>
        </div>

        <div className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-white">
          <iframe
            title={`Mapa de ${site.name}`}
            src={`https://www.google.com/maps?q=${encodeURIComponent(settings.mapQuery)}&output=embed`}
            className="h-full min-h-[26rem] w-full"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </div>
  );
}
