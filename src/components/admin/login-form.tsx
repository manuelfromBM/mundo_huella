"use client";

import { useActionState } from "react";
import { loginAction } from "@/app/admin/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, {});
  return (
    <form action={action} className="space-y-4">
      <label className="block space-y-2">
        <span className="text-sm font-bold">Contraseña</span>
        <input name="password" type="password" required autoFocus autoComplete="current-password" className="input" />
      </label>
      {state.message && <p className="rounded-xl bg-rose-soft px-4 py-3 text-sm font-semibold text-rose">{state.message}</p>}
      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? "Ingresando…" : "Ingresar"}
      </button>
    </form>
  );
}
