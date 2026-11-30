import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";
import { BarChart3 } from "lucide-react";
import { AppShell } from "@/app/shell/AppShell";
import {
  AnalyticsDashboard,
  type AnalyticsUrlSearchParams,
  type AnalyticsViewTab,
} from "@/modules/analytics/ui/AnalyticsDashboard";
import { AgentAnalyticsView } from "@/modules/analytics/ui/AgentAnalyticsView";
import type { AnalyticsCaseAttentionMode } from "@/modules/analytics/domain/analytics.types";
import { useSession } from "@/modules/identity/application/use-session";
import {
  readEnumParam,
  readPositiveIntParam,
  readStringParam,
} from "@/shared/router/search-params";

const VALID_TABS: readonly AnalyticsViewTab[] = ["summary", "cases", "customers"] as const;
const VALID_MODES: readonly AnalyticsCaseAttentionMode[] = [
  "AI_ONLY",
  "AI_AND_HUMAN",
  "HUMAN_DIRECT",
] as const;

export const Route = createFileRoute("/analytics")({
  validateSearch: (search: Record<string, unknown>): AnalyticsUrlSearchParams => ({
    tab: readEnumParam(search.tab, VALID_TABS),
    from: readStringParam(search.from),
    to: readStringParam(search.to),
    departmentId: readStringParam(search.departmentId),
    search: readStringParam(search.search),
    agentId: readStringParam(search.agentId),
    caseStatus: readStringParam(search.caseStatus),
    attentionMode: readEnumParam(search.attentionMode, VALID_MODES),
    page: readPositiveIntParam(search.page),
    pageSize: readPositiveIntParam(search.pageSize),
  }),
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const navigate = Route.useNavigate();
  const searchParams = Route.useSearch();
  const session = useSession();
  const isManagerOrAdmin = session?.role === "admin" || session?.role === "manager";

  const handleSearchChange = useCallback(
    (patch: Partial<AnalyticsUrlSearchParams>) => {
      void navigate({
        search: (prev) => {
          const merged: AnalyticsUrlSearchParams = { ...prev, ...patch };
          return {
            tab: merged.tab && merged.tab !== "summary" ? merged.tab : undefined,
            from: merged.from || undefined,
            to: merged.to || undefined,
            departmentId: merged.departmentId || undefined,
            search: merged.search || undefined,
            agentId: merged.agentId || undefined,
            caseStatus: merged.caseStatus || undefined,
            attentionMode: merged.attentionMode || undefined,
            page: merged.page && merged.page > 1 ? merged.page : undefined,
            pageSize: merged.pageSize && merged.pageSize !== 25 ? merged.pageSize : undefined,
          };
        },
        replace: true,
      });
    },
    [navigate],
  );

  const title = isManagerOrAdmin
    ? "Analíticas Operativas y Gerenciales"
    : "Mi Rendimiento · Analítica Personal";

  return (
    <AppShell title={title} icon={BarChart3}>
      {isManagerOrAdmin ? (
        <AnalyticsDashboard searchParams={searchParams} onSearchChange={handleSearchChange} />
      ) : (
        <AgentAnalyticsView />
      )}
    </AppShell>
  );
}
