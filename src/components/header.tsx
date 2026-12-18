"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { Logo } from "@/components/logo";
import { useCatalog } from "@/components/catalog-provider";

const navItems = (delivery: boolean) => [
  { href: "/", label: "Inicio" },
  { href: "/catalogo", label: "Productos" },
  { href: "/despacho", label: delivery ? "Despacho y retiro" : "Retiro en tienda" },
  { href: "/nosotros", label: "Nosotros" },
  { href: "/contacto", label: "Contacto" },
];

export function Header() {
  const { settings } = useCatalog();
  const nav = navItems(settings.delivery);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-cream/90 backdrop-blur">
      <div className="container-page flex h-18 items-center justify-between gap-4 py-3">
        <Logo />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Principal">
          {/* usePathname es dato de la URL: va en Suspense para no bloquear páginas renderizadas a pedido. */}
          <Suspense fallback={<NavLinks nav={nav} pathname={null} />}>
            <ActiveNavLinks nav={nav} />
          </Suspense>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="grid size-11 place-items-center rounded-full bg-white ring-1 ring-line md:hidden"
            aria-label="Menú"
            aria-expanded={menuOpen}
          >
            <span className="text-lg">{menuOpen ? "✕" : "☰"}</span>
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="container-page flex flex-col gap-1 pb-4 md:hidden" aria-label="Móvil">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className="rounded-xl px-4 py-3 font-semibold text-ink hover:bg-white"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

type NavItem = { href: string; label: string };

function ActiveNavLinks({ nav }: { nav: NavItem[] }) {
  return <NavLinks nav={nav} pathname={usePathname()} />;
}

function NavLinks({ nav, pathname }: { nav: NavItem[]; pathname: string | null }) {
  return nav.map((item) => {
    const active = pathname !== null && (item.href === "/" ? pathname === "/" : pathname.startsWith(item.href));
    return (
      <Link
        key={item.href}
        href={item.href}
        className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
          active ? "bg-ink text-white" : "text-ink-soft hover:bg-white hover:text-ink"
        }`}
      >
        {item.label}
      </Link>
    );
  });
}
