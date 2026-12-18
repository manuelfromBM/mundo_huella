import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { categories, minPrice, speciesList, stages } from "@/data/catalog";
import { site } from "@/data/settings";
import { getSettings, getShopProduct, getShopProducts } from "@/server/queries";
import { ProductVisual } from "@/components/product/product-visual";
import { ProductBuyBox } from "@/components/product/product-buy-box";
import { ProductCard } from "@/components/product/product-card";

export async function generateStaticParams() {
  const products = await getShopProducts();
  // Con Cache Components debe devolver al menos un param. Los productos creados
  // después del build se renderizan a pedido.
  return products.length ? products.map((p) => ({ slug: p.slug })) : [{ slug: "_" }];
}

export async function generateMetadata(props: PageProps<"/producto/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const product = await getShopProduct(slug);
  if (!product) return {};
  return {
    title: `${product.brand} ${product.name}`,
    description: product.description,
    openGraph: { title: `${product.brand} ${product.name} · ${site.name}`, description: product.description },
  };
}

/**
 * Con Partial Prefetching, los params se esperan dentro de <Suspense>: así un producto
 * creado desde el panel después del build se sirve al instante con el esqueleto
 * y luego queda guardado en caché.
 */
export default function ProductPage(props: PageProps<"/producto/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductDetails params={props.params} />
    </Suspense>
  );
}

function ProductSkeleton() {
  return (
    <div className="container-page grid gap-10 py-10 md:grid-cols-2">
      <div className="aspect-square animate-pulse rounded-[1.25rem] bg-white" />
      <div className="space-y-4">
        <div className="h-10 w-3/4 animate-pulse rounded-xl bg-white" />
        <div className="h-24 animate-pulse rounded-xl bg-white" />
        <div className="h-14 animate-pulse rounded-full bg-white" />
      </div>
    </div>
  );
}

async function ProductDetails({ params }: { params: PageProps<"/producto/[slug]">["params"] }) {
  const { slug } = await params;
  const [product, products, settings] = await Promise.all([getShopProduct(slug), getShopProducts(), getSettings()]);
  if (!product) notFound();

  const category = categories.find((c) => c.id === product.category);
  const species = speciesList.find((s) => s.id === product.species);
  const stage = stages.find((s) => s.id === product.stage);
  const related = products.filter((p) => p.id !== product.id && p.species === product.species).slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${product.brand} ${product.name}`,
    brand: { "@type": "Brand", name: product.brand },
    description: product.description,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "CLP",
      lowPrice: minPrice(product),
      highPrice: Math.max(...product.variants.map((v) => v.price)),
      availability: "https://schema.org/InStock",
    },
  };

  return (
    <div className="container-page py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav className="mb-8 text-sm text-ink-soft" aria-label="Migas de pan">
        <Link href="/" className="hover:text-ink">Inicio</Link> /{" "}
        <Link href="/catalogo" className="hover:text-ink">Productos</Link> /{" "}
        <Link href={`/catalogo?categoria=${product.category}`} className="hover:text-ink">{category?.name}</Link>
      </nav>

      <div className="grid gap-10 md:grid-cols-2">
        <ProductVisual product={product} size="lg" priority />

        <div className="space-y-6">
          <div className="flex flex-wrap gap-2 text-xs font-bold">
            <span className="rounded-full bg-white px-3 py-1 ring-1 ring-line">{species?.emoji} {species?.name}</span>
            <span className="rounded-full bg-white px-3 py-1 ring-1 ring-line">{stage?.name}</span>
            {product.offer ? (
              <span className="rounded-full bg-rose px-3 py-1 text-white">🏷️ {product.offer.name} {product.offer.label}</span>
            ) : (
              product.badge && <span className="rounded-full bg-sun px-3 py-1">{product.badge}</span>
            )}
          </div>
          <div>
            <p className="text-sm font-bold tracking-widest text-ink-soft uppercase">{product.brand}</p>
            <h1 className="font-display text-4xl leading-tight font-semibold">{product.name}</h1>
          </div>
          <p className="text-ink-soft">{product.description}</p>
          <ul className="grid gap-2">
            {product.highlights.map((h) => (
              <li key={h} className="flex items-center gap-2 text-sm font-semibold">
                <span className="grid size-6 place-items-center rounded-full bg-mint-soft text-xs text-mint">✓</span> {h}
              </li>
            ))}
          </ul>

          <ProductBuyBox product={product} />

          <div className="grid grid-cols-2 gap-3 text-sm">
            {settings.delivery ? (
              <div className="rounded-2xl bg-white p-4 ring-1 ring-line">🚚 <strong>Despacho hoy</strong><br /><span className="text-ink-soft">pidiendo antes de 14:00</span></div>
            ) : (
              <div className="rounded-2xl bg-white p-4 ring-1 ring-line">💬 <strong>Pide por WhatsApp</strong><br /><span className="text-ink-soft">te confirmamos al tiro</span></div>
            )}
            <div className="rounded-2xl bg-white p-4 ring-1 ring-line">🏪 <strong>Retiro gratis</strong><br /><span className="text-ink-soft">{settings.pickup.eta}</span></div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="h-section mb-8 !text-3xl">También te puede gustar</h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
