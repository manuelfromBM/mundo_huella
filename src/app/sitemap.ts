import type { MetadataRoute } from "next";
import { site } from "@/data/settings";
import { getShopProducts } from "@/server/queries";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getShopProducts();
  const pages = ["", "/catalogo", "/despacho", "/nosotros", "/contacto"].map((path) => ({
    url: `${site.url}${path}`,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));
  const items = products.map((p) => ({
    url: `${site.url}/producto/${p.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));
  return [...pages, ...items];
}
