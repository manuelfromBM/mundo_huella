import { site } from "@/data/settings";
import { formatCLP } from "@/lib/format";
import type { CartLine } from "@/lib/cart";

export function waLink(phone: string, text: string) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export type CheckoutData = {
  name: string;
  phone?: string;
  delivery: { name: string; price: number };
  address?: string;
  payment: string;
  notes?: string;
};

/** Arma el mensaje del pedido que llega al WhatsApp del negocio. */
export function buildOrderMessage(lines: CartLine[], data: CheckoutData) {
  const subtotal = lines.reduce((acc, l) => acc + l.subtotal, 0);
  const total = subtotal + data.delivery.price;

  const rows = lines.map(
    (l) => `• ${l.qty} x ${l.product.brand} ${l.product.name} (${l.variant.label}) — ${formatCLP(l.subtotal)}`,
  );

  return [
    `¡Hola ${site.name}! 🐾 Quiero hacer este pedido:`,
    "",
    ...rows,
    "",
    `Subtotal: ${formatCLP(subtotal)}`,
    `Entrega: ${data.delivery.name} (${data.delivery.price ? formatCLP(data.delivery.price) : "gratis"})`,
    `*Total: ${formatCLP(total)}*`,
    "",
    `Nombre: ${data.name}`,
    data.phone ? `Teléfono: ${data.phone}` : null,
    data.address ? `Dirección: ${data.address}` : null,
    `Pago: ${data.payment}`,
    data.notes ? `Notas: ${data.notes}` : null,
  ]
    .filter((l): l is string => l !== null)
    .join("\n");
}
