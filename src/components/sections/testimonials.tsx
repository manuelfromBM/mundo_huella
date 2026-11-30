/** Testimonios de ejemplo: reemplazar por reseñas reales (Google / Instagram) antes de publicar. */
const reviews = [
  { name: "Camila R.", pet: "Mamá de Toby 🐶", text: "Pedí a las 12 y a las 5 ya tenía el saco en mi casa. Súper buena atención por WhatsApp." },
  { name: "Javier M.", pet: "Papá de Luna y Sol 🐱", text: "Me encanta que me avisen cuando se me va a acabar la comida. Ya no ando corriendo." },
  { name: "Francisca P.", pet: "Mamá de Rocky 🐕", text: "Me recomendaron un alimento senior y Rocky está mucho mejor. Se nota que saben." },
];

export function Testimonials() {
  return (
    <section className="bg-white py-20">
      <div className="container-page">
        <div className="mb-12 text-center">
          <p className="eyebrow">Lo que dicen</p>
          <h2 className="h-section mt-2">Familias felices, colas felices</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {reviews.map((r) => (
            <figure key={r.name} className="rounded-[var(--radius-card)] bg-cream p-8">
              <p className="text-sun">★★★★★</p>
              <blockquote className="mt-4 text-ink">“{r.text}”</blockquote>
              <figcaption className="mt-6">
                <p className="font-bold">{r.name}</p>
                <p className="text-sm text-ink-soft">{r.pet}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
