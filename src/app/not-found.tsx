import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-page grid place-items-center gap-4 py-24 text-center">
      <span className="text-7xl">🐾</span>
      <h1 className="h-section">Esta huella no lleva a ningún lado</h1>
      <p className="text-ink-soft">La página que buscas no existe o cambió de lugar.</p>
      <Link href="/catalogo" className="btn-primary">Ir al catálogo</Link>
    </div>
  );
}
