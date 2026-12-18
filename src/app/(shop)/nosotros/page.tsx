import type { Metadata } from "next";
import Link from "next/link";
import { FinalCta } from "@/components/sections/final-cta";
import { getSettings } from "@/server/queries";

export const metadata: Metadata = {
  title: "Nosotros",
  description: "Somos Mundo Huella, una tienda familiar de Melipilla dedicada a la alimentación y el bienestar de tus mascotas.",
};

export default async function NosotrosPage() {
  const { delivery } = await getSettings();
  const values = [
    { icon: "🧡", title: "Cercanía", text: "Te conocemos a ti y a tu mascota por su nombre." },
    { icon: "🥇", title: "Calidad", text: "Solo trabajamos con marcas que daríamos a nuestros propios regalones." },
    {
      icon: "⚡",
      title: "Rapidez",
      text: delivery ? "Despacho el mismo día en Melipilla, sin vueltas." : "Nos escribes y tu pedido queda listo para retirar, sin vueltas.",
    },
  ];
  return (
    <>
      <section className="container-page grid items-center gap-12 py-16 md:grid-cols-2">
        <div className="space-y-5">
          <p className="eyebrow">Nuestra historia</p>
          <h1 className="h-section">Nacimos por amor a las huellas que dejan en nuestra vida</h1>
          <p className="text-ink-soft">
            {/* TODO: reemplazar con la historia real de Valentina y el equipo. */}
            Mundo Huella es un emprendimiento familiar de Melipilla. Empezamos porque sabemos lo que es quedarse sin
            alimento un domingo y tener que salir corriendo. Por eso creamos una tienda simple: eliges, nos escribes y
            {delivery ? "te lo llevamos." : "lo tenemos listo para ti."}
          </p>
          <p className="text-ink-soft">
            Te asesoramos para elegir el alimento correcto según la edad, tamaño y necesidades de tu mascota.
          </p>
          <Link href="/catalogo" className="btn-primary">Conoce nuestros productos</Link>
        </div>
        <div className="grid aspect-[4/3] place-items-center rounded-[2.5rem] bg-gradient-to-br from-mint-soft to-sun-soft text-[8rem]" aria-hidden>
          🐕🐈
        </div>
      </section>

      <section className="container-page grid gap-6 pb-16 md:grid-cols-3">
        {values.map((v) => (
          <div key={v.title} className="card p-8">
            <span className="text-4xl">{v.icon}</span>
            <h2 className="mt-4 font-display text-2xl font-semibold">{v.title}</h2>
            <p className="mt-2 text-ink-soft">{v.text}</p>
          </div>
        ))}
      </section>

      <FinalCta />
    </>
  );
}
