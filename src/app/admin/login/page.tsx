import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isAdmin } from "@/server/auth";
import { Logo } from "@/components/logo";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = {
  title: "Ingresar al panel",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <div className="grid min-h-screen place-items-center bg-cream px-4">
      <div className="w-full max-w-sm space-y-8">
        <div className="flex justify-center">
          <Logo />
        </div>
        <div className="card space-y-6 p-8">
          <div>
            <h1 className="font-display text-2xl font-semibold">Panel de administración</h1>
            <p className="mt-1 text-sm text-ink-soft">Ingresa la contraseña para editar la tienda.</p>
          </div>
          <LoginForm />
        </div>
        {/* Si ya hay sesión, salta directo al panel. Lee cookies, así que va en su propio boundary. */}
        <Suspense>
          <RedirectIfLoggedIn />
        </Suspense>
      </div>
    </div>
  );
}

async function RedirectIfLoggedIn() {
  if (await isAdmin()) redirect("/admin");
  return null;
}
