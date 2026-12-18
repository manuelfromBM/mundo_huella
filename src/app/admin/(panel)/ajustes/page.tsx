import { readSettings } from "@/server/store";
import { SettingsForm } from "@/components/admin/settings-form";

export const metadata = { title: "Ajustes de la tienda" };

export default async function SettingsPage() {
  const settings = await readSettings();
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="eyebrow">Configuración</p>
        <h1 className="h-section mt-1">Ajustes de la tienda</h1>
        <p className="mt-2 text-sm text-ink-soft">Los cambios se publican en el sitio apenas guardas.</p>
      </header>
      <SettingsForm settings={settings} />
    </div>
  );
}
