import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";
import { SettingsPage } from "@/modules/settings/pages/SettingsPage";
import type { SettingsTab } from "@/modules/settings/ui/SettingsView";

const VALID_SETTINGS_TABS: readonly SettingsTab[] = [
  "channels",
  "ai",
  "network",
  "coverage",
  "telegram",
  "session",
] as const;

export const Route = createFileRoute("/configuracion")({
  validateSearch: (search: Record<string, unknown>): { tab?: SettingsTab } => {
    const rawTab = typeof search.tab === "string" ? search.tab : undefined;
    const tab =
      rawTab && (VALID_SETTINGS_TABS as readonly string[]).includes(rawTab)
        ? (rawTab as SettingsTab)
        : undefined;
    return { tab };
  },
  component: ConfiguracionRoute,
});

function ConfiguracionRoute() {
  const navigate = Route.useNavigate();
  const { tab } = Route.useSearch();

  const handleTabChange = useCallback(
    (nextTab: SettingsTab) => {
      void navigate({
        search: { tab: nextTab },
        replace: true,
      });
    },
    [navigate],
  );

  return <SettingsPage activeTab={tab} onTabChange={handleTabChange} />;
}
