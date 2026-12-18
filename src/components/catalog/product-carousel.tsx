import type { Product } from "@/data/catalog";
import { Carousel } from "@/components/carousel";
import { ProductCard } from "@/components/product/product-card";

/** Fila de productos con carrusel (colecciones del catálogo). */
export function ProductCarousel({ title, emoji, products }: { title: string; emoji?: string; products: Product[] }) {
  return (
    <Carousel
      title={title}
      heading={
        <h2 className="font-display text-2xl font-semibold">
          {emoji && <span aria-hidden>{emoji} </span>}
          {title}
        </h2>
      }
      items={products.map((p) => ({ key: p.id, node: <ProductCard product={p} /> }))}
      itemClassName="w-[46%] sm:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-3rem)/4)]"
    />
  );
}
