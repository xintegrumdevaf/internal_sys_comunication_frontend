import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";
import { LifeBuoy } from "lucide-react";
import { AppShell } from "@/app/shell/AppShell";
import {
  EscalationsBoard,
  type EscalationsUrlSearchParams,
} from "@/modules/escalations/ui/EscalationsBoard";
import type { EscalationStatus } from "@/modules/escalations/domain/escalation";
import {
  readBooleanParam,
  readEnumParam,
  readPositiveIntParam,
  readStringParam,
} from "@/shared/router/search-params";

const VALID_ESCALATION_STATUSES: readonly EscalationStatus[] = [
  "PENDING",
  "ASSIGNED",
  "RESOLVED",
] as const;

export const Route = createFileRoute("/escalaciones")({
  validateSearch: (search: Record<string, unknown>): EscalationsUrlSearchParams => ({
    departmentId: readStringParam(search.departmentId),
    escalationStatus: readEnumParam(search.escalationStatus, VALID_ESCALATION_STATUSES),
    triage: readBooleanParam(search.triage),
    search: readStringParam(search.search),
    page: readPositiveIntParam(search.page),
    pageSize: readPositiveIntParam(search.pageSize),
  }),
  component: EscalacionesPage,
});

function EscalacionesPage() {
  const navigate = Route.useNavigate();
  const searchParams = Route.useSearch();

  const handleSearchChange = useCallback(
    (patch: Partial<EscalationsUrlSearchParams>) => {
      void navigate({
        search: (prev) => {
          const merged: EscalationsUrlSearchParams = { ...prev, ...patch };
          return {
            departmentId: merged.departmentId || undefined,
            escalationStatus: merged.escalationStatus || undefined,
            triage: merged.triage ? true : undefined,
            search: merged.search || undefined,
            page: merged.page && merged.page > 1 ? merged.page : undefined,
            pageSize: merged.pageSize && merged.pageSize !== 10 ? merged.pageSize : undefined,
          };
        },
        replace: true,
      });
    },
    [navigate],
  );

  return (
    <AppShell title="Mesa de Triaje y Rescate SLA" icon={LifeBuoy}>
      <EscalationsBoard
        initialDepartmentId={searchParams.departmentId}
        searchParams={searchParams}
        onSearchChange={handleSearchChange}
      />
    </AppShell>
  );
}
