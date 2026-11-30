"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/lib/cart";
import { formatCLP } from "@/lib/format";
import { PICKUP_ID } from "@/data/settings";
import { buildOrderMessage, waLink } from "@/lib/whatsapp";
import { track } from "@/lib/track";
import { useCatalog } from "@/components/catalog-provider";
import { CartLines, FreeShippingProgress } from "@/components/cart/cart-lines";

const paymentOptions = [
  { id: "transferencia", label: "Transferencia bancaria", enabled: true },
  { id: "efectivo", label: "Efectivo al retirar / recibir", enabled: true },
  { id: "webpay", label: "Tarjeta (Webpay) · Próximamente", enabled: false },
];

export function Checkout() {
  const { lines, total } = useCart();
  const { settings } = useCatalog();
  const [deliveryId, setDeliveryId] = useState(PICKUP_ID);
  const [payment, setPayment] = useState(paymentOptions[0].id);
  const [form, setForm] = useState({ name: "", phone: "", address: "", notes: "" });

  const pickupOption = { id: PICKUP_ID, ...settings.pickup, price: 0, freeShipping: false };
  const deliveryOptions = [pickupOption, ...settings.shippingZones];
  const delivery = deliveryOptions.find((d) => d.id === deliveryId) ?? pickupOption;
  const isPickup = delivery.id === PICKUP_ID;
  // El despacho gratis aplica solo a las zonas marcadas en el panel.
  const qualifiesFree = delivery.freeShipping && total >= settings.freeShippingFrom;
  const shipping = qualifiesFree ? 0 : delivery.price;
  const grandTotal = total + shipping;
  const valid = form.name.trim().length > 1 && (isPickup || form.address.trim().length > 4);

  if (lines.length === 0) {
    return (
      <div className="card grid place-items-center gap-4 p-16 text-center">
        <span className="text-6xl">🐾</span>
        <p className="font-display text-2xl">Tu carrito está vacío</p>
        <Link href="/catalogo" className="btn-primary">Ver productos</Link>
      </div>
    );
  }

  const send = () => {
    const paymentLabel = paymentOptions.find((p) => p.id === payment)?.label ?? payment;
    const message = buildOrderMessage(lines, {
      name: form.name,
      phone: form.phone,
      delivery: { name: delivery.name, price: shipping },
      address: isPickup ? undefined : form.address,
      payment: paymentLabel,
      notes: form.notes,
    });
    track("whatsapp_checkout", { currency: "CLP", value: grandTotal, delivery: delivery.id, payment });
    window.open(waLink(settings.whatsapp, message), "_blank", "noopener,noreferrer");
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
      <div className="space-y-8">
        <section className="card p-6">
          <h2 className="mb-2 font-display text-xl font-semibold">1. Productos</h2>
          <CartLines lines={lines} />
        </section>

        <section className="card space-y-4 p-6">
          <h2 className="font-display text-xl font-semibold">2. ¿Cómo lo quieres recibir?</h2>
          <div className="grid gap-3">
            {deliveryOptions.map((d) => (
              <label
                key={d.id}
                className={`flex cursor-pointer items-center justify-between gap-4 rounded-2xl border-2 p-4 transition ${
                  deliveryId === d.id ? "border-brand bg-brand-soft/40" : "border-line hover:border-ink/20"
                }`}
              >
                <span className="flex items-center gap-3">
                  <input type="radio" name="delivery" checked={deliveryId === d.id} onChange={() => setDeliveryId(d.id)} className="accent-brand" />
                  <span>
                    <span className="block font-semibold">{d.name}</span>
                    <span className="text-xs text-ink-soft">{d.eta}</span>
                  </span>
                </span>
                <span className="font-bold">{d.price ? formatCLP(d.price) : "Gratis"}</span>
              </label>
            ))}
          </div>
          {delivery.freeShipping && <FreeShippingProgress total={total} threshold={settings.freeShippingFrom} />}
        </section>

        <section className="card space-y-4 p-6">
          <h2 className="font-display text-xl font-semibold">3. Tus datos</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input className="input" placeholder="Nombre *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" />
            <input className="input" placeholder="Teléfono (opcional)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} autoComplete="tel" inputMode="tel" />
          </div>
          {!isPickup && (
            <input className="input" placeholder="Dirección de despacho *" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} autoComplete="street-address" />
          )}
          <textarea className="input min-h-24" placeholder="Notas (ej: tocar timbre, horario preferido, código HUELLA10)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        </section>

        <section className="card space-y-3 p-6">
          <h2 className="font-display text-xl font-semibold">4. Medio de pago</h2>
          {paymentOptions.map((p) => (
            <label key={p.id} className={`flex items-center gap-3 rounded-2xl border-2 p-4 ${!p.enabled ? "opacity-50" : "cursor-pointer"} ${payment === p.id ? "border-brand" : "border-line"}`}>
              <input type="radio" name="payment" disabled={!p.enabled} checked={payment === p.id} onChange={() => setPayment(p.id)} className="accent-brand" />
              <span className="font-semibold">{p.label}</span>
            </label>
          ))}
          {payment === "transferencia" && (
            <p className="rounded-2xl bg-cream p-4 text-sm text-ink-soft">
              Te enviaremos los datos de transferencia por WhatsApp al confirmar el stock de tu pedido.
            </p>
          )}
        </section>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="card space-y-4 p-6">
          <h2 className="font-display text-xl font-semibold">Resumen</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-ink-soft">Subtotal</dt><dd className="font-semibold">{formatCLP(total)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-soft">{delivery.name}</dt><dd className="font-semibold">{shipping ? formatCLP(shipping) : "Gratis"}</dd></div>
          </dl>
          <div className="flex justify-between border-t border-line pt-4 text-xl font-extrabold">
            <span>Total</span>
            <span>{formatCLP(grandTotal)}</span>
          </div>
          <button type="button" onClick={send} disabled={!valid} className="btn-whatsapp w-full text-base">
            Enviar pedido por WhatsApp
          </button>
          {!valid && <p className="text-center text-xs text-ink-soft">Completa tu nombre{!isPickup && " y dirección"} para continuar.</p>}
          <p className="text-center text-xs text-ink-soft">Se abrirá WhatsApp con tu pedido listo. Solo debes presionar enviar. 🐾</p>
        </div>
      </aside>
    </div>
  );
}
