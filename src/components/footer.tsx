import Link from "next/link";
import { Logo } from "@/components/logo";
import { site, type Settings } from "@/data/settings";
import { categories } from "@/data/catalog";

export function Footer({ settings }: { settings: Settings }) {
  return (
    <footer className="mt-24 bg-ink text-white/80">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Logo light />
          <p className="text-sm leading-relaxed">{site.tagline}.</p>
          <div className="flex gap-3 text-sm font-semibold">
            <a href={settings.social.instagram} className="hover:text-white">Instagram</a>
            <a href={settings.social.facebook} className="hover:text-white">Facebook</a>
            <a href={settings.social.tiktok} className="hover:text-white">TikTok</a>
          </div>
        </div>

        <div>
          <h3 className="mb-4 font-display text-lg text-white">Productos</h3>
          <ul className="space-y-2 text-sm">
            {categories.map((c) => (
              <li key={c.id}>
                <Link href={`/catalogo?categoria=${c.id}`} className="hover:text-white">{c.name}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-display text-lg text-white">Ayuda</h3>
          <ul className="space-y-2 text-sm">
            <li><Link href="/despacho" className="hover:text-white">{settings.delivery ? "Despacho y retiro" : "Retiro en tienda"}</Link></li>
            <li><Link href="/despacho#pagos" className="hover:text-white">Medios de pago</Link></li>
            <li><Link href="/#preguntas" className="hover:text-white">Preguntas frecuentes</Link></li>
            <li><Link href="/contacto" className="hover:text-white">Contacto</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-display text-lg text-white">Visítanos</h3>
          <p className="text-sm">{settings.address}</p>
          <ul className="mt-3 space-y-1 text-sm">
            {settings.hours.map((h) => (
              <li key={h.days}><span className="text-white">{h.days}:</span> {h.time}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-6 text-xs sm:flex-row sm:justify-between">
          <p>© <CurrentYear /> {site.name}. Todos los derechos reservados.</p>
          <p>Hecho con 🧡 en Melipilla</p>
        </div>
      </div>
    </footer>
  );
}

/** Cacheado: con Cache Components, `new Date()` no puede ir directo en un componente prerenderizado. */
async function CurrentYear() {
  "use cache";
  return new Date().getFullYear();
}
