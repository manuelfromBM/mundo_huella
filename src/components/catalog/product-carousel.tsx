"use client";

import { useEffect, useRef, useState } from "react";
import type { Product } from "@/data/catalog";
import { ProductCard } from "@/components/product/product-card";

/** Fila horizontal de tarjetas con scroll táctil (snap) y flechas en escritorio. */
export function ProductCarousel({ title, emoji, products }: { title: string; emoji?: string; products: Product[] }) {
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

  return (
    <section aria-label={title}>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="font-display text-2xl font-semibold">
          {emoji && <span aria-hidden>{emoji} </span>}
          {title}
        </h2>
        {!(edges.start && edges.end) && (
          <div className="hidden gap-2 sm:flex">
            <ArrowButton label={`Anteriores en ${title}`} disabled={edges.start} onClick={() => scroll(-1)}>←</ArrowButton>
            <ArrowButton label={`Siguientes en ${title}`} disabled={edges.end} onClick={() => scroll(1)}>→</ArrowButton>
          </div>
        )}
      </div>
      <div
        ref={track}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pt-1 pb-4 [scrollbar-width:none] sm:mx-0 sm:scroll-px-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {products.map((p) => (
          <div key={p.id} className="grid w-[46%] shrink-0 snap-start sm:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-3rem)/4)]">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
    </section>
  );
}

function ArrowButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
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
