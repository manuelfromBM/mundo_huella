"use client";

import { useState, useTransition } from "react";
import { updateStockAction } from "@/app/admin/actions";

/** Edición rápida de stock en línea. */
export function StockEditor({ variantId, stock }: { variantId: string; stock: number }) {
  const [value, setValue] = useState(String(stock));
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [pending, startTransition] = useTransition();
  const dirty = value !== String(stock);

  const save = () => {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 0) return setStatus("error");
    startTransition(async () => {
      const res = await updateStockAction(variantId, n, stock);
      if (res.ok) setValue(String(res.stock));
      setStatus(res.ok ? "saved" : "error");
    });
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="flex items-center gap-2"
    >
      <input
        type="number"
        min={0}
        inputMode="numeric"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setStatus("idle");
        }}
        className={`input w-24 !py-2 text-center ${Number(value) === 0 ? "text-rose" : ""}`}
        aria-label="Stock"
      />
      <button type="submit" disabled={pending || !dirty} className="rounded-full bg-ink px-3 py-2 text-xs font-bold text-white disabled:opacity-30">
        {pending ? "…" : "Guardar"}
      </button>
      <span className="w-4 text-sm" aria-live="polite">
        {status === "saved" ? "✓" : status === "error" ? "⚠️" : ""}
      </span>
    </form>
  );
}
