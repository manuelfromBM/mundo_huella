import Link from "next/link";
import { minPrice, type Product } from "@/data/catalog";
import { discountPercent, formatCLP } from "@/lib/format";
import { ProductVisual } from "@/components/product/product-visual";

const badgeStyles: Record<NonNullable<Product["badge"]>, string> = {
  "Más vendido": "bg-sun text-ink",
  Oferta: "bg-rose text-white",
  Nuevo: "bg-mint text-white",
  Premium: "bg-ink text-white",
};

export function ProductCard({ product }: { product: Product }) {
  const from = minPrice(product);
  const discounted = product.variants.find((v) => v.compareAt);
  const pct = discounted ? discountPercent(discounted.price, discounted.compareAt) : 0;

  return (
    <article className="group card relative flex flex-col p-3 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-ink/5">
      {product.badge && (
        <span className={`absolute top-5 left-5 z-10 rounded-full px-3 py-1 text-[11px] font-bold ${badgeStyles[product.badge]}`}>
          {product.badge}
          {product.badge === "Oferta" && pct > 0 ? ` -${pct}%` : ""}
        </span>
      )}
      <Link href={`/producto/${product.slug}`} className="block">
        <ProductVisual product={product} />
      </Link>
      <div className="flex flex-1 flex-col gap-1 px-2 pt-4 pb-2">
        <Link href={`/producto/${product.slug}`} className="font-display text-lg leading-tight font-medium text-ink hover:text-brand">
          {product.name}
        </Link>
        <p className="text-xs text-ink-soft">{product.variants.map((v) => v.label).join(" · ")}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div>
            {product.variants.length > 1 && <span className="block text-[11px] text-ink-soft">Desde</span>}
            <span className="text-lg font-extrabold text-ink">{formatCLP(from)}</span>
          </div>
          <Link
            href={`/producto/${product.slug}`}
            className="rounded-full bg-ink/5 px-4 py-2 text-xs font-bold text-ink transition hover:bg-ink hover:text-white"
          >
            Ver producto
          </Link>
        </div>
      </div>
    </article>
  );
}
