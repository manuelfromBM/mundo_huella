import type { Metadata, Viewport } from "next";
import { Fredoka, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { site } from "@/data/settings";

const fredoka = Fredoka({ variable: "--font-fredoka", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} · Alimento para mascotas en Melipilla`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  keywords: ["alimento para perros Melipilla", "alimento para gatos Melipilla", "tienda de mascotas Melipilla", "despacho alimento mascotas"],
  openGraph: {
    type: "website",
    locale: "es_CL",
    siteName: site.name,
    title: `${site.name} · Alimento para mascotas en Melipilla`,
    description: site.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#f26b3a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-CL" className={`${fredoka.variable} ${jakarta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
