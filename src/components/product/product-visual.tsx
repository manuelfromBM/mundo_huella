import Image from "next/image";
import type { Product } from "@/data/catalog";

const tones: Record<Product["tone"], string> = {
  orange: "from-brand-soft to-[#fff0e8]",
  mint: "from-mint-soft to-[#eefbf7]",
  sun: "from-sun-soft to-[#fffaf0]",
  sky: "from-sky-soft to-[#f0f5ff]",
  rose: "from-rose-soft to-[#fff3f6]",
};

/** Foto del producto (subida desde el panel) o, si no hay, un placeholder con emoji. */
export function ProductVisual({
  product,
  size = "md",
  priority = false,
}: {
  product: Pick<Product, "name" | "brand" | "emoji" | "tone" | "image">;
  size?: "md" | "lg";
  priority?: boolean;
}) {
  return (
    <div className={`relative grid aspect-square place-items-center overflow-hidden rounded-[1.25rem] bg-gradient-to-br ${tones[product.tone]}`}>
      {product.image ? (
        <Image
          src={product.image}
          alt={`${product.brand} ${product.name}`}
          fill
          priority={priority}
          sizes={size === "lg" ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"}
          className="object-contain p-4"
        />
      ) : (
        <>
          <div className="absolute -right-6 -bottom-6 size-32 rounded-full bg-white/50" />
          <div className="absolute -top-4 -left-4 size-20 rounded-full bg-white/40" />
          <span className={`relative drop-shadow-sm ${size === "lg" ? "text-[9rem]" : "text-7xl"}`} aria-hidden>
            {product.emoji}
          </span>
        </>
      )}
      <span className="absolute bottom-3 left-3 rounded-full bg-white/80 px-3 py-1 text-[11px] font-bold tracking-wide text-ink-soft uppercase">
        {product.brand}
      </span>
    </div>
  );
}
