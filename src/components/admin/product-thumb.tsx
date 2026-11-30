import Image from "next/image";
import type { Product } from "@/data/catalog";

export function ProductThumb({ product, size = 48 }: { product: Pick<Product, "image" | "emoji" | "name">; size?: number }) {
  return (
    <span className="relative grid shrink-0 place-items-center overflow-hidden rounded-xl bg-cream text-2xl" style={{ width: size, height: size }}>
      {product.image ? <Image src={product.image} alt={product.name} fill sizes={`${size}px`} className="object-cover" /> : <span aria-hidden>{product.emoji}</span>}
    </span>
  );
}
