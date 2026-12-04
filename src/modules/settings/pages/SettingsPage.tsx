import { Settings } from "lucide-react";
import { AppShell } from "@/app/shell/AppShell";
import type { SettingsTab } from "@/routes/configuracion";
import { SettingsView } from "../ui/SettingsView";

export function SettingsPage(props: {
  tab?: SettingsTab;
  onTabChange?: (tab: SettingsTab) => void;
}) {
  return (
    <AppShell title="Configuración del Sistema" icon={Settings}>
      <div className="w-full">
        <SettingsView tab={props.tab} onTabChange={props.onTabChange} />
      </div>
    </AppShell>
  );
}
