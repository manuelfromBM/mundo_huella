import type { Metadata } from "next";
import { PICKUP_ID, site } from "@/data/settings";
import { getSettings } from "@/server/queries";
import { formatCLP } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  const { delivery } = await getSettings();
  return delivery
    ? {
        title: "Despacho, retiro y pagos",
        description: `Despacho de alimento para mascotas en ${site.city} y alrededores. Retiro en tienda gratis. Pago por transferencia.`,
      }
    : {
        title: "Retiro en tienda y pagos",
        description: `Retira gratis tu pedido de alimento para mascotas en nuestra tienda de ${site.city}. Pago por transferencia o efectivo.`,
      };
}

export default async function DespachoPage() {
  const settings = await getSettings();
  const options = [{ id: PICKUP_ID, ...settings.pickup, price: 0 }, ...(settings.delivery ? settings.shippingZones : [])];
  return (
    <div className="container-page space-y-16 py-12">
      <header>
        <p className="eyebrow">Entregas</p>
        <h1 className="h-section mt-2">{settings.delivery ? "Despacho y retiro" : "Retiro en tienda"}</h1>
        {settings.delivery ? (
          <p className="mt-4 max-w-2xl text-ink-soft">
            Despacho gratis por compras sobre <strong className="text-ink">{formatCLP(settings.freeShippingFrom)}</strong> en zonas seleccionadas.
            Pedidos confirmados antes de las 14:00 se entregan el mismo día.
          </p>
        ) : (
          <p className="mt-4 max-w-2xl text-ink-soft">
            Por ahora todos los pedidos se retiran en nuestra tienda, <strong className="text-ink">sin costo</strong>, en {settings.address}.
            Muy pronto tendremos despacho a domicilio.
          </p>
        )}
      </header>

      <section className="grid gap-4 md:grid-cols-2">
        {options.map((z) => (
          <div key={z.id} className="card flex items-center justify-between gap-4 p-6">
            <div>
              <h2 className="font-display text-xl font-semibold">{z.id === PICKUP_ID ? "🏪 " : "🚚 "}{z.name}</h2>
              <p className="text-sm text-ink-soft">{z.eta}</p>
            </div>
            <p className="text-xl font-extrabold">{z.price ? formatCLP(z.price) : "Gratis"}</p>
          </div>
        ))}
      </section>

      <section id="pagos" className="scroll-mt-24">
        <h2 className="h-section mb-6 !text-3xl">Medios de pago</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="card p-6">
            <p className="text-3xl">🏦</p>
            <h3 className="mt-3 font-display text-xl font-semibold">Transferencia</h3>
            <p className="mt-2 text-sm text-ink-soft">Te enviamos los datos por WhatsApp al confirmar tu pedido.</p>
          </div>
          <div className="card p-6">
            <p className="text-3xl">💵</p>
            <h3 className="mt-3 font-display text-xl font-semibold">Efectivo</h3>
            <p className="mt-2 text-sm text-ink-soft">{settings.delivery ? "Al retirar en tienda o al recibir tu despacho." : "Al retirar en tienda."}</p>
          </div>
          <div className="card relative p-6">
            <span className="absolute top-4 right-4 rounded-full bg-sun px-3 py-1 text-[11px] font-bold">Próximamente</span>
            <p className="text-3xl">💳</p>
            <h3 className="mt-3 font-display text-xl font-semibold">Webpay</h3>
            <p className="mt-2 text-sm text-ink-soft">Débito y crédito con Transbank.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
