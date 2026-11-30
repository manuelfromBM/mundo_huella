import type { Metadata } from "next";
import { Checkout } from "@/components/cart/checkout";

export const metadata: Metadata = {
  title: "Tu pedido",
  robots: { index: false },
};

export default function CarritoPage() {
  return (
    <div className="container-page py-12">
      <header className="mb-10">
        <p className="eyebrow">Último paso</p>
        <h1 className="h-section mt-2">Revisa y envía tu pedido</h1>
      </header>
      <Checkout />
    </div>
  );
}
