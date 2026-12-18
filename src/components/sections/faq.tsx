import type { Settings } from "@/data/settings";
import { getSettings } from "@/server/queries";
import { formatCLP } from "@/lib/format";

const buildFaqs = (settings: Settings) => [
  {
    q: "¿Cómo hago un pedido?",
    a: `Elige el producto y su formato, y presiona “Pedir por WhatsApp”. Nos llega tu mensaje, te confirmamos stock y coordinamos ${settings.delivery ? "despacho o retiro" : "el retiro"} al tiro.`,
  },
  {
    q: "¿Hacen despacho a domicilio?",
    a: settings.delivery
      ? `Sí, en Melipilla y comunas cercanas. Pedidos antes de las 14:00 en Melipilla urbano llegan el mismo día. Despacho gratis sobre ${formatCLP(settings.freeShippingFrom)}.`
      : `Por ahora no: los pedidos se retiran en nuestra tienda en ${settings.address}. ¡Muy pronto tendremos despacho!`,
  },
  {
    q: "¿Qué medios de pago aceptan?",
    a: "Transferencia bancaria y efectivo al retirar. Muy pronto también podrás pagar con tarjeta vía Webpay.",
  },
  {
    q: "¿Puedo retirar en tienda?",
    a: `¡Claro! Avísanos por WhatsApp que lo retiras y tu pedido estará listo en aproximadamente 1 hora hábil en ${settings.address}. Es gratis.`,
  },
  {
    q: "No sé qué alimento elegir, ¿me ayudan?",
    a: "Sí. Escríbenos por WhatsApp contándonos la edad, tamaño y raza de tu mascota y te recomendamos la mejor opción.",
  },
];

/** FAQ con datos estructurados: ayuda a aparecer con respuestas en Google. */
export async function Faq() {
  const faqs = buildFaqs(await getSettings());
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <section id="preguntas" className="container-page scroll-mt-24 py-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="grid gap-10 md:grid-cols-[1fr_1.6fr]">
        <div>
          <p className="eyebrow">Preguntas frecuentes</p>
          <h2 className="h-section mt-2">¿Tienes dudas?</h2>
          <p className="mt-4 text-ink-soft">Si no encuentras tu respuesta, escríbenos y te respondemos en minutos.</p>
        </div>
        <div className="space-y-3">
          {faqs.map((f) => (
            <details key={f.q} className="group card p-6 open:shadow-lg">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-ink">
                {f.q}
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-cream transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-4 text-ink-soft">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
