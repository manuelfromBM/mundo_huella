import Link from "next/link";
import { categories, speciesList } from "@/data/catalog";

const speciesStyles = ["bg-brand text-white", "bg-ink text-white", "bg-mint text-white"];

/** Navegación por especie y categoría: el atajo más rápido al producto. */
export function ShopBy() {
  return (
    <section className="container-page space-y-12 py-20">
      <div className="text-center">
        <p className="eyebrow">Compra fácil</p>
        <h2 className="h-section mt-2">¿Para quién compras hoy?</h2>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {speciesList.map((s, i) => (
          <Link
            key={s.id}
            href={`/catalogo?especie=${s.id}`}
            className={`group relative flex h-44 items-end overflow-hidden rounded-[2rem] p-6 transition hover:-translate-y-1 ${speciesStyles[i]}`}
          >
            <span className="absolute -top-2 -right-2 text-[8rem] leading-none transition group-hover:scale-110" aria-hidden>{s.emoji}</span>
            <span className="relative font-display text-3xl font-semibold">{s.name} →</span>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {categories.map((c) => (
          <Link key={c.id} href={`/catalogo?categoria=${c.id}`} className="card flex flex-col items-center gap-2 p-5 text-center transition hover:border-brand hover:shadow-lg">
            <span className="text-4xl">{c.emoji}</span>
            <span className="font-bold text-ink">{c.name}</span>
            <span className="text-xs text-ink-soft">{c.blurb}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
