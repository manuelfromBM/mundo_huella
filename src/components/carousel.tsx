"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Fila horizontal con scroll táctil (snap) y flechas en escritorio.
 * `itemClassName` define el ancho de cada tarjeta según el tamaño de pantalla.
 */
export function Carousel({
  title,
  heading,
  items,
  itemClassName,
}: {
  /** Nombre accesible de la fila (y texto de las flechas). */
  title: string;
  /** Encabezado visible a la izquierda de las flechas. */
  heading?: ReactNode;
  items: { key: string; node: ReactNode }[];
  itemClassName: string;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () =>
      setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, []);

  const scroll = (dir: -1 | 1) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: "smooth" });
  };

  const arrows = !(edges.start && edges.end) && (
    <div className="hidden gap-2 sm:flex">
      <ArrowButton label={`Anteriores en ${title}`} disabled={edges.start} onClick={() => scroll(-1)}>←</ArrowButton>
      <ArrowButton label={`Siguientes en ${title}`} disabled={edges.end} onClick={() => scroll(1)}>→</ArrowButton>
    </div>
  );

  return (
    <section aria-label={title}>
      {(heading || arrows) && (
        <div className="mb-4 flex items-end justify-between gap-4">
          <div className="min-w-0">{heading}</div>
          {arrows}
        </div>
      )}
      <div
        ref={track}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pt-1 pb-4 [scrollbar-width:none] sm:mx-0 sm:scroll-px-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item) => (
          <div key={item.key} className={`grid shrink-0 snap-start ${itemClassName}`}>
            {item.node}
          </div>
        ))}
      </div>
    </section>
  );
}

function ArrowButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white font-bold text-ink transition hover:border-ink/30 disabled:opacity-30"
    >
      {children}
    </button>
  );
}
