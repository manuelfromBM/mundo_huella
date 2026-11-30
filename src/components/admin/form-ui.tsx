import type { ReactNode } from "react";
import type { FormState } from "@/server/schemas";

export function SectionCard({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="card space-y-4 p-5 sm:p-6">
      <div>
        <h2 className="font-display text-lg font-semibold">{title}</h2>
        {description && <p className="text-sm text-ink-soft">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block min-w-0 space-y-1.5">
      <span className="text-xs font-bold text-ink">{label}</span>
      {children}
      {error ? <span className="block text-xs font-semibold text-rose">{error}</span> : hint ? <span className="block text-xs text-ink-soft">{hint}</span> : null}
    </label>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  if (!state.message) return null;
  return (
    <p role="status" className={`rounded-2xl px-5 py-3 text-sm font-semibold ${state.ok ? "bg-mint-soft text-mint" : "bg-rose-soft text-rose"}`}>
      {state.ok ? "✓ " : "⚠️ "}
      {state.message}
    </p>
  );
}
