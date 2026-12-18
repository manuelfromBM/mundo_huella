import Link from "next/link";
import { site } from "@/data/settings";
import { getSettings } from "@/server/queries";
import { formatCLP } from "@/lib/format";

/** Hero: propuesta de valor + 2 CTA (explorar / WhatsApp) + prueba social. */
export async function Hero() {
  const settings = await getSettings();
  return (
    <section className="relative overflow-hidden">
      <div className="absolute -top-32 -right-32 size-[32rem] rounded-full bg-brand-soft blur-3xl" aria-hidden />
      <div className="absolute -bottom-40 -left-24 size-[24rem] rounded-full bg-sun-soft blur-3xl" aria-hidden />

      <div className="container-page relative grid items-center gap-12 py-16 md:grid-cols-2 md:py-24">
        <div className="space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-ink shadow-sm ring-1 ring-line">
            <span className="size-2 animate-pulse rounded-full bg-mint" /> Nuevo en {site.city} · {settings.delivery ? "Despacho el mismo día" : "Retiro en tienda"}
          </span>
          <h1 className="font-display text-5xl leading-[1.05] font-semibold text-ink sm:text-6xl">
            Todo lo que tu <span className="text-brand">regalón</span> necesita, a un mensaje de distancia
          </h1>
          <p className="max-w-lg text-lg text-ink-soft">
            Alimento, snacks y accesorios para perros y gatos. Pídelo por WhatsApp y{" "}
            {settings.delivery ? "recíbelo en casa o retíralo en tienda." : "retíralo en nuestra tienda."}
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/catalogo" className="btn-primary text-base">Ver productos →</Link>
            <Link href="/#como-comprar" className="btn-ghost text-base">¿Cómo comprar?</Link>
          </div>
          <div className="flex items-center gap-4 pt-2">
            <div className="flex -space-x-3">
              {["🐶", "🐱", "🐕", "🐈"].map((e) => (
                <span key={e} className="grid size-10 place-items-center rounded-full bg-white text-lg ring-2 ring-cream">{e}</span>
              ))}
            </div>
            <p className="text-sm text-ink-soft">
              <strong className="text-ink">★★★★★</strong> Familias de Melipilla ya confían en nosotros
            </p>
          </div>
        </div>

        <div className="relative mx-auto aspect-square w-full max-w-md">
          <div className="absolute inset-0 rotate-6 rounded-[3rem] bg-brand" />
          <div className="absolute inset-0 grid place-items-center rounded-[3rem] bg-gradient-to-br from-sun-soft to-white shadow-2xl">
            <span className="text-[11rem] leading-none" aria-hidden>🐕‍🦺</span>
          </div>
          <div className="absolute -bottom-6 -left-6 rounded-2xl bg-white px-5 py-4 shadow-xl ring-1 ring-line">
            {settings.delivery ? (
              <>
                <p className="text-xs text-ink-soft">Despacho gratis sobre</p>
                <p className="font-display text-2xl font-semibold text-mint">{formatCLP(settings.freeShippingFrom)}</p>
              </>
            ) : (
              <>
                <p className="text-xs text-ink-soft">Retiro en tienda</p>
                <p className="font-display text-2xl font-semibold text-mint">Gratis</p>
              </>
            )}
          </div>
          <div className="absolute -top-4 -right-2 rotate-6 rounded-2xl bg-ink px-4 py-3 text-white shadow-xl">
            <p className="font-display text-lg">-10% 🎉</p>
            <p className="text-[11px] text-white/70">en tu primera compra</p>
          </div>
        </div>
      </div>
    </section>
  );
}
