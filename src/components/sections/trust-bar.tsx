const items = [
  { icon: "🚚", title: "Despacho mismo día", text: "En Melipilla urbano" },
  { icon: "🏪", title: "Retiro en tienda", text: "Listo en 1 hora" },
  { icon: "💳", title: "Paga fácil", text: "Transferencia o Webpay" },
  { icon: "💬", title: "Atención por WhatsApp", text: "Personas reales" },
];

export function TrustBar() {
  return (
    <section className="container-page">
      <div className="grid grid-cols-2 gap-3 rounded-3xl bg-white p-4 ring-1 ring-line md:grid-cols-4 md:p-6">
        {items.map((i) => (
          <div key={i.title} className="flex items-center gap-3 p-2">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-cream text-2xl">{i.icon}</span>
            <div>
              <p className="text-sm font-bold text-ink">{i.title}</p>
              <p className="text-xs text-ink-soft">{i.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
