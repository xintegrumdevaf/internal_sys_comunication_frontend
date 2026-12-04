import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/modules/settings/pages/SettingsPage";

const VALID_TABS = new Set(["channels", "ai", "network", "coverage"] as const);
export type SettingsTab = "channels" | "ai" | "network" | "coverage";

export const Route = createFileRoute("/configuracion")({
  validateSearch: (search: Record<string, unknown>): { tab?: SettingsTab } => {
    const raw = typeof search.tab === "string" ? search.tab : undefined;
    return raw && VALID_TABS.has(raw as SettingsTab) ? { tab: raw as SettingsTab } : {};
  },
  component: ConfiguracionRoute,
});

function ConfiguracionRoute() {
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <SettingsPage
      tab={tab}
      onTabChange={(nextTab) => {
        void navigate({
          search: (prev) => ({ ...prev, tab: nextTab }),
          replace: true,
        });
      }}
    />
  );
}
