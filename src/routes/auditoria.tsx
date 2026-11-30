import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";
import { ShieldCheck } from "lucide-react";
import { AppShell } from "@/app/shell/AppShell";
import { AuditLogView } from "@/modules/audit/ui/AuditLogView";
import type { AuditCategory, AuditUrlSearchParams, AuditViewTab } from "@/types/audit";

const VALID_CATEGORIES: readonly AuditCategory[] = [
  "security",
  "operational",
  "data_change",
  "system",
] as const;

const DATE_YMD_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function cleanString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined;
}

function cleanDate(value: unknown): string | undefined {
  return typeof value === "string" && DATE_YMD_REGEX.test(value.trim()) ? value.trim() : undefined;
}

export const Route = createFileRoute("/auditoria")({
  validateSearch: (search: Record<string, unknown>): AuditUrlSearchParams => {
    const rawTab = typeof search.tab === "string" ? search.tab : undefined;
    const tab: AuditViewTab | undefined =
      rawTab === "events" || rawTab === "sessions" ? rawTab : undefined;

    const rawCategory = typeof search.category === "string" ? search.category : undefined;
    const category: AuditCategory | undefined =
      rawCategory && (VALID_CATEGORIES as readonly string[]).includes(rawCategory)
        ? (rawCategory as AuditCategory)
        : undefined;

    const rawStatus = typeof search.sessionStatus === "string" ? search.sessionStatus : undefined;
    const sessionStatus: "active" | "closed" | undefined =
      rawStatus === "active" || rawStatus === "closed" ? rawStatus : undefined;

    return {
      tab,
      search: cleanString(search.search),
      category,
      sessionStatus,
      departmentId: cleanString(search.departmentId),
      from: cleanDate(search.from),
      to: cleanDate(search.to),
    };
  },
  component: AuditoriaPage,
});

function AuditoriaPage() {
  const navigate = Route.useNavigate();
  const searchParams = Route.useSearch();

  const handleSearchChange = useCallback(
    (patch: Partial<AuditUrlSearchParams>) => {
      void navigate({
        search: (prev) => {
          const merged: AuditUrlSearchParams = { ...prev, ...patch };
          return {
            tab: merged.tab,
            search: merged.search || undefined,
            category: merged.category || undefined,
            sessionStatus: merged.sessionStatus || undefined,
            departmentId: merged.departmentId || undefined,
            from: merged.from || undefined,
            to: merged.to || undefined,
          };
        },
        replace: true,
      });
    },
    [navigate],
  );

  return (
    <AppShell title="Auditoría & Logs" icon={ShieldCheck}>
      <AuditLogView searchParams={searchParams} onSearchChange={handleSearchChange} />
    </AppShell>
  );
}
