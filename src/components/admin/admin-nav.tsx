"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

const items = [
  { href: "/admin", label: "Resumen", icon: "📊" },
  { href: "/admin/ventas", label: "Ventas", icon: "🧾" },
  { href: "/admin/productos", label: "Productos", icon: "📦" },
  { href: "/admin/colecciones", label: "Colecciones", icon: "🗂️" },
  { href: "/admin/ofertas", label: "Ofertas", icon: "🏷️" },
  { href: "/admin/pasarela", label: "Pasarela de clientes", icon: "📸" },
  { href: "/admin/ajustes", label: "Ajustes de la tienda", icon: "⚙️" },
];

export function AdminNav() {
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col" aria-label="Panel">
      <Suspense fallback={<Links pathname={null} />}>
        <ActiveLinks />
      </Suspense>
    </nav>
  );
}

function ActiveLinks() {
  return <Links pathname={usePathname()} />;
}

function Links({ pathname }: { pathname: string | null }) {
  return (
    <>
      {items.map((item) => {
        const active = pathname !== null && (item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              active ? "bg-ink text-white" : "text-ink-soft hover:bg-cream hover:text-ink"
            }`}
          >
            <span aria-hidden>{item.icon}</span> {item.label}
          </Link>
        );
      })}
    </>
  );
}
