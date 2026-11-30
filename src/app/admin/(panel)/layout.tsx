import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/server/auth";
import { logoutAction } from "@/app/admin/actions";
import { Logo } from "@/components/logo";
import { AdminNav } from "@/components/admin/admin-nav";

export const metadata: Metadata = {
  title: { default: "Panel", template: "%s · Panel Mundo Huella" },
  robots: { index: false, follow: false },
};

// El panel siempre depende de la sesión: se renderiza por request.
export const instant = false;

export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();

  return (
    <div className="min-h-screen bg-cream lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="border-b border-line bg-white lg:sticky lg:top-0 lg:h-screen lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between gap-4 p-4 lg:flex-col lg:items-stretch lg:p-6">
          <Logo />
          <span className="hidden rounded-full bg-cream px-3 py-1 text-center text-xs font-bold text-ink-soft lg:block">Panel de administración</span>
        </div>
        <div className="flex flex-col gap-1 px-4 pb-4 lg:px-4">
          <AdminNav />
          <div className="mt-2 flex gap-2 border-t border-line pt-3 lg:flex-col">
            <Link href="/" target="_blank" className="rounded-xl px-4 py-2.5 text-sm font-semibold text-ink-soft hover:bg-cream hover:text-ink">
              Ver tienda ↗
            </Link>
            <form action={logoutAction}>
              <button type="submit" className="w-full rounded-xl px-4 py-2.5 text-left text-sm font-semibold text-ink-soft hover:bg-rose-soft hover:text-rose">
                Cerrar sesión
              </button>
            </form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 p-4 sm:p-8">{children}</main>
    </div>
  );
}
