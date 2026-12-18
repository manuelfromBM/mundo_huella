import Link from "next/link";
import { listProducts } from "@/server/store";
import { formatCLP } from "@/lib/format";
import { StockEditor } from "@/components/admin/stock-editor";

export const metadata = { title: "Resumen" };

const LOW_STOCK = 5;

export default async function AdminHome() {
  const products = await listProducts();
  const active = products.filter((p) => p.active);
  const variants = active.flatMap((p) => p.variants.map((v) => ({ product: p, variant: v })));
  const outOfStock = variants.filter((v) => v.variant.stock === 0);
  const lowStock = variants.filter((v) => v.variant.stock <= LOW_STOCK).sort((a, b) => a.variant.stock - b.variant.stock);
  const inventoryValue = variants.reduce((acc, v) => acc + v.variant.price * v.variant.stock, 0);
  const withoutPhoto = active.filter((p) => !p.image).length;

  const stats = [
    { label: "Productos publicados", value: String(active.length), hint: `${products.length - active.length} ocultos` },
    { label: "Formatos sin stock", value: String(outOfStock.length), hint: "no se pueden comprar", alert: outOfStock.length > 0 },
    { label: `Stock bajo (≤ ${LOW_STOCK})`, value: String(lowStock.length), hint: "conviene reponer", alert: lowStock.length > 0 },
    { label: "Valor del inventario", value: formatCLP(inventoryValue), hint: "a precio de venta" },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Resumen</p>
          <h1 className="h-section mt-1">¡Hola! 👋</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/ventas" className="btn-ghost">🧾 Registrar venta</Link>
          <Link href="/admin/productos/nuevo" className="btn-primary">+ Nuevo producto</Link>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className={`card p-5 ${s.alert ? "border-brand/40" : ""}`}>
            <p className="text-xs font-semibold text-ink-soft">{s.label}</p>
            <p className={`mt-1 font-display text-3xl font-semibold ${s.alert ? "text-brand" : ""}`}>{s.value}</p>
            <p className="text-xs text-ink-soft">{s.hint}</p>
          </div>
        ))}
      </div>

      {withoutPhoto > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sun-soft px-5 py-4 text-sm">
          <p>📸 <strong>{withoutPhoto} productos</strong> no tienen foto. Con foto real se venden mucho más.</p>
          <Link href="/admin/productos" className="font-bold text-ink underline">Agregar fotos</Link>
        </div>
      )}

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-display text-xl font-semibold">Stock por reponer</h2>
          <span className="text-xs text-ink-soft">Edita el número y presiona Enter</span>
        </div>
        {lowStock.length === 0 ? (
          <p className="p-8 text-center text-sm text-ink-soft">Todo en orden: ningún formato con stock bajo. ✅</p>
        ) : (
          <ul className="divide-y divide-line">
            {lowStock.map(({ product, variant }) => (
              <li key={variant.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <Link href={`/admin/productos/${product.id}`} className="min-w-0 flex-1 hover:text-brand">
                  <span className="font-semibold">{product.emoji} {product.brand} {product.name}</span>
                  <span className="ml-2 text-sm text-ink-soft">{variant.label}</span>
                </Link>
                <StockEditor key={`${variant.id}-${variant.stock}`} variantId={variant.id} stock={variant.stock} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
