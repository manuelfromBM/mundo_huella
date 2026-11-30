import type { MetadataRoute } from "next";
import { site } from "@/data/settings";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/carrito"] },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
