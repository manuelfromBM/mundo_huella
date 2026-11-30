"use client";

import { startTransition, useActionState, useState } from "react";
import type { Settings, ShippingZone } from "@/data/settings";
import { saveSettingsAction } from "@/app/admin/actions";
import { Field, FormMessage, SectionCard } from "@/components/admin/form-ui";

type Keyed<T> = T & { key: string };
let seq = 0;
const k = () => `k${++seq}`;
const withKeys = <T extends object>(items: T[]): Keyed<T>[] => items.map((i) => ({ ...i, key: k() }));
const stripKeys = <T extends object>(items: Keyed<T>[]): T[] =>
  items.map((item) => {
    const copy: Partial<Keyed<T>> = { ...item };
    delete copy.key;
    return copy as T;
  });

type ZoneRow = Omit<ShippingZone, "price" | "id"> & { id?: string; price: string };

export function SettingsForm({ settings }: { settings: Settings }) {
  const [state, action, pending] = useActionState(saveSettingsAction, {});
  const err = state.errors ?? {};

  const [s, setS] = useState({
    whatsapp: settings.whatsapp,
    email: settings.email,
    address: settings.address,
    mapQuery: settings.mapQuery,
    social: settings.social,
    freeShippingFrom: String(settings.freeShippingFrom),
    pickup: settings.pickup,
    bank: settings.bank,
  });
  const [hours, setHours] = useState(withKeys(settings.hours));
  const [announcements, setAnnouncements] = useState(withKeys(settings.announcements.map((text) => ({ text }))));
  const [zones, setZones] = useState<Keyed<ZoneRow>[]>(withKeys(settings.shippingZones.map((z) => ({ ...z, price: String(z.price) }))));

  const set = <K extends keyof typeof s>(key: K, value: (typeof s)[K]) => setS((prev) => ({ ...prev, [key]: value }));
  const toNum = (v: string) => (v.trim() === "" ? NaN : Number(v));

  const submit = () => {
    const payload = {
      ...s,
      freeShippingFrom: toNum(s.freeShippingFrom),
      hours: stripKeys(hours),
      announcements: announcements.map((a) => a.text).filter((t) => t.trim()),
      shippingZones: stripKeys(zones).map((z) => ({ ...z, price: toNum(z.price) })),
    };
    const fd = new FormData();
    fd.set("payload", JSON.stringify(payload));
    startTransition(() => action(fd));
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="space-y-6"
    >
      <FormMessage state={state} />

      <SectionCard title="Contacto" description="El WhatsApp es donde llegan los pedidos del carrito.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="WhatsApp de pedidos *" error={err.whatsapp} hint="Con código de país, ej. 56912345678">
            <input className="input" inputMode="tel" value={s.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} />
          </Field>
          <Field label="Correo" error={err.email}>
            <input className="input" type="email" value={s.email} onChange={(e) => set("email", e.target.value)} />
          </Field>
          <Field label="Dirección de la tienda *" error={err.address}>
            <input className="input" value={s.address} onChange={(e) => set("address", e.target.value)} />
          </Field>
          <Field label="Búsqueda para el mapa" error={err.mapQuery} hint="Como la escribirías en Google Maps">
            <input className="input" value={s.mapQuery} onChange={(e) => set("mapQuery", e.target.value)} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {(["instagram", "facebook", "tiktok"] as const).map((net) => (
            <Field key={net} label={net[0].toUpperCase() + net.slice(1)} error={err[`social.${net}`]}>
              <input className="input" type="url" placeholder="https://" value={s.social[net]} onChange={(e) => set("social", { ...s.social, [net]: e.target.value })} />
            </Field>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Horario de atención">
        <div className="space-y-3">
          {hours.map((h, i) => (
            <div key={h.key} className="grid grid-cols-[1fr_1fr_auto] gap-3">
              <input className="input" aria-label="Días" placeholder="Lunes a viernes" value={h.days} onChange={(e) => setHours((hs) => hs.map((x) => (x.key === h.key ? { ...x, days: e.target.value } : x)))} />
              <input className="input" aria-label="Horario" placeholder="10:00 – 19:00" value={h.time} onChange={(e) => setHours((hs) => hs.map((x) => (x.key === h.key ? { ...x, time: e.target.value } : x)))} />
              <RemoveButton onClick={() => setHours((hs) => hs.filter((x) => x.key !== h.key))} label={`Quitar horario ${i + 1}`} />
            </div>
          ))}
        </div>
        {err.hours && <p className="text-xs font-semibold text-rose">{err.hours}</p>}
        <AddButton disabled={hours.length >= 7} onClick={() => setHours((hs) => [...hs, { key: k(), days: "", time: "" }])}>+ Agregar horario</AddButton>
      </SectionCard>

      <SectionCard title="Barra de anuncios" description="Los mensajes de la franja superior del sitio (máximo 3). Úsala para promociones.">
        <div className="space-y-3">
          {announcements.map((a, i) => (
            <div key={a.key} className="grid grid-cols-[1fr_auto] gap-3">
              <input className="input" maxLength={90} placeholder="🎉 -15% en snacks esta semana" value={a.text} onChange={(e) => setAnnouncements((as) => as.map((x) => (x.key === a.key ? { ...x, text: e.target.value } : x)))} />
              <RemoveButton onClick={() => setAnnouncements((as) => as.filter((x) => x.key !== a.key))} label={`Quitar mensaje ${i + 1}`} />
            </div>
          ))}
        </div>
        {err.announcements && <p className="text-xs font-semibold text-rose">{err.announcements}</p>}
        <AddButton disabled={announcements.length >= 3} onClick={() => setAnnouncements((as) => [...as, { key: k(), text: "" }])}>+ Agregar mensaje</AddButton>
      </SectionCard>

      <SectionCard title="Despacho y retiro">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Despacho gratis desde $" error={err.freeShippingFrom} hint="Aplica a las zonas marcadas">
            <input className="input" type="number" min={0} inputMode="numeric" value={s.freeShippingFrom} onChange={(e) => set("freeShippingFrom", e.target.value)} />
          </Field>
          <Field label="Nombre del retiro" error={err["pickup.name"]}>
            <input className="input" value={s.pickup.name} onChange={(e) => set("pickup", { ...s.pickup, name: e.target.value })} />
          </Field>
          <Field label="Tiempo de retiro" error={err["pickup.eta"]}>
            <input className="input" value={s.pickup.eta} onChange={(e) => set("pickup", { ...s.pickup, eta: e.target.value })} />
          </Field>
        </div>

        <p className="pt-2 text-xs font-bold">Zonas de despacho</p>
        <div className="space-y-3">
          {zones.map((z, i) => {
            const update = (patch: Partial<ZoneRow>) => setZones((zs) => zs.map((x) => (x.key === z.key ? { ...x, ...patch } : x)));
            return (
              <div key={z.key} className="grid gap-3 rounded-2xl bg-cream p-4 sm:grid-cols-[1.4fr_0.7fr_1.2fr_auto_auto] sm:items-end">
                <Field label="Zona" error={err[`shippingZones.${i}.name`]}>
                  <input className="input" value={z.name} onChange={(e) => update({ name: e.target.value })} />
                </Field>
                <Field label="Costo $" error={err[`shippingZones.${i}.price`]}>
                  <input className="input" type="number" min={0} inputMode="numeric" value={z.price} onChange={(e) => update({ price: e.target.value })} />
                </Field>
                <Field label="Tiempo de entrega" error={err[`shippingZones.${i}.eta`]}>
                  <input className="input" value={z.eta} onChange={(e) => update({ eta: e.target.value })} />
                </Field>
                <label className="flex items-center gap-2 pb-3 text-xs font-semibold">
                  <input type="checkbox" checked={z.freeShipping} onChange={(e) => update({ freeShipping: e.target.checked })} className="accent-brand" />
                  Despacho gratis
                </label>
                <RemoveButton onClick={() => setZones((zs) => zs.filter((x) => x.key !== z.key))} label={`Quitar zona ${z.name}`} />
              </div>
            );
          })}
        </div>
        <AddButton disabled={zones.length >= 10} onClick={() => setZones((zs) => [...zs, { key: k(), name: "", price: "", eta: "", freeShipping: false }])}>+ Agregar zona</AddButton>
      </SectionCard>

      <SectionCard title="Datos para transferencia" description="Para enviarlos a tus clientes al confirmar un pedido.">
        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              ["holder", "Titular"],
              ["rut", "RUT"],
              ["bank", "Banco"],
              ["accountType", "Tipo de cuenta"],
              ["accountNumber", "Número de cuenta"],
              ["email", "Correo para comprobantes"],
            ] as const
          ).map(([key, label]) => (
            <Field key={key} label={label} error={err[`bank.${key}`]}>
              <input className="input" value={s.bank[key]} onChange={(e) => set("bank", { ...s.bank, [key]: e.target.value })} />
            </Field>
          ))}
        </div>
      </SectionCard>

      <div className="sticky bottom-4 flex justify-end">
        <button type="submit" disabled={pending} className="btn-primary shadow-xl">
          {pending ? "Guardando…" : "Guardar y publicar"}
        </button>
      </div>
    </form>
  );
}

function RemoveButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="rounded-xl px-3 py-3 text-sm font-semibold text-ink-soft hover:text-rose">
      ✕
    </button>
  );
}

function AddButton({ onClick, disabled, children }: { onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="btn-ghost !py-2">
      {children}
    </button>
  );
}
