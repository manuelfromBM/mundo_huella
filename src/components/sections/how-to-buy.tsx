const steps = [
  { n: "1", icon: "🔎", title: "Explora y elige", text: "Filtra por mascota, edad y marca. Elige el formato que necesitas." },
  { n: "2", icon: "🛒", title: "Arma tu carrito", text: "Agrega todo lo que quieras y elige despacho o retiro en tienda." },
  { n: "3", icon: "💬", title: "Envíalo por WhatsApp", text: "Te llega el pedido listo. Confirmamos stock, pagas y ¡listo!" },
];

export function HowToBuy() {
  return (
    <section id="como-comprar" className="container-page scroll-mt-24 py-20">
      <div className="mb-12 text-center">
        <p className="eyebrow">Así de simple</p>
        <h2 className="h-section mt-2">Compra en 3 pasos</h2>
      </div>
      <ol className="grid gap-6 md:grid-cols-3">
        {steps.map((s) => (
          <li key={s.n} className="card relative p-8">
            <span className="absolute top-6 right-6 font-display text-6xl font-bold text-brand-soft">{s.n}</span>
            <span className="text-5xl">{s.icon}</span>
            <h3 className="mt-6 font-display text-2xl font-semibold">{s.title}</h3>
            <p className="mt-2 text-ink-soft">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
