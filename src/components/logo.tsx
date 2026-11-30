import Link from "next/link";

/** Logo provisional: huella + nombre. Reemplazar por el logo definitivo cuando esté la marca. */
export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="Mundo Huella, inicio">
      <span className="grid size-10 place-items-center rounded-2xl bg-brand text-white shadow-md shadow-brand/30">
        <PawIcon className="size-6" />
      </span>
      <span className={`font-display text-xl leading-none font-semibold ${light ? "text-white" : "text-ink"}`}>
        Mundo<span className="text-brand">Huella</span>
      </span>
    </Link>
  );
}

export function PawIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <ellipse cx="6" cy="9" rx="2.2" ry="2.8" />
      <ellipse cx="10" cy="5.5" rx="2.2" ry="2.8" />
      <ellipse cx="14" cy="5.5" rx="2.2" ry="2.8" />
      <ellipse cx="18" cy="9" rx="2.2" ry="2.8" />
      <path d="M12 11c-3 0-6.5 3.6-6.5 6.4 0 1.9 1.5 2.9 3.3 2.9 1.3 0 2.1-.6 3.2-.6s1.9.6 3.2.6c1.8 0 3.3-1 3.3-2.9C18.5 14.6 15 11 12 11Z" />
    </svg>
  );
}
