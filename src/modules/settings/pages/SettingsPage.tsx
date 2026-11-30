import { Settings } from "lucide-react";
import { AppShell } from "@/app/shell/AppShell";
import { SettingsView, type SettingsTab } from "../ui/SettingsView";

type SettingsPageProps = {
  activeTab?: SettingsTab;
  onTabChange?: (tab: SettingsTab) => void;
};

export function SettingsPage({ activeTab, onTabChange }: SettingsPageProps = {}) {
  return (
    <AppShell title="Configuración del Sistema" icon={Settings}>
      <div className="w-full">
        <SettingsView activeTab={activeTab} onTabChange={onTabChange} />
      </div>
    </AppShell>
  );
}
