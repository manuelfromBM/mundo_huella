import { applyOffers } from "@/data/offers";
import { formatCLP } from "@/lib/format";
import { listCollections, listOffers, listProducts, listSales, salesSummary } from "@/server/store";
import { SaleForm } from "@/components/admin/sale-form";
import { SalesList } from "@/components/admin/sales-list";

export const metadata = { title: "Ventas" };

export default async function AdminSalesPage(props: PageProps<"/admin/ventas">) {
  const { producto } = await props.searchParams;
  const [products, offers, collections, sales, summary] = await Promise.all([
    listProducts(),
    listOffers(),
    listCollections(),
    listSales(),
    salesSummary(),
  ]);
  // Precio sugerido = precio que ve el cliente hoy (con ofertas vigentes).
  const priced = applyOffers(products, offers, collections);

  const stats = [
    { label: "Vendido hoy", value: formatCLP(summary.today.total), hint: `${summary.today.units} unidades · ${summary.today.count} ventas` },
    { label: "Vendido este mes", value: formatCLP(summary.month.total), hint: `${summary.month.units} unidades · ${summary.month.count} ventas` },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <header>
        <p className="eyebrow">Inventario</p>
        <h1 className="h-section mt-1">Ventas</h1>
        <p className="mt-2 max-w-xl text-sm text-ink-soft">
          Registra lo que vendes (en el local, por WhatsApp, donde sea) y el stock se descuenta solo. Si te equivocas, anula la venta y las unidades vuelven al stock.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="card p-5">
            <p className="text-xs font-semibold text-ink-soft">{s.label}</p>
            <p className="mt-1 font-display text-3xl font-semibold">{s.value}</p>
            <p className="text-xs text-ink-soft">{s.hint}</p>
          </div>
        ))}
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold">Registrar venta</h2>
        <SaleForm products={priced} initialProductId={typeof producto === "string" ? producto : undefined} />
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold">Últimas ventas</h2>
        <SalesList sales={sales} />
      </section>
    </div>
  );
}
