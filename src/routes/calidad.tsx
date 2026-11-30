import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";
import { ShieldCheck } from "lucide-react";
import { AppShell } from "@/app/shell/AppShell";
import { QualityBoard, type QualityUrlSearchParams } from "@/modules/quality/ui/QualityBoard";
import type { QualityReviewStatus } from "@/modules/quality/domain/quality-review";
import { readDateParam, readEnumParam, readStringParam } from "@/shared/router/search-params";

const VALID_QUALITY_STATUSES: readonly QualityReviewStatus[] = [
  "pending",
  "ready",
  "failed",
  "reviewed",
] as const;

export const Route = createFileRoute("/calidad")({
  validateSearch: (search: Record<string, unknown>): QualityUrlSearchParams => ({
    reviewId: readStringParam(search.reviewId),
    from: readDateParam(search.from),
    to: readDateParam(search.to),
    departmentId: readStringParam(search.departmentId),
    agentId: readStringParam(search.agentId),
    qualityStatus: readEnumParam(search.qualityStatus, VALID_QUALITY_STATUSES),
    minScore: readStringParam(search.minScore),
    maxScore: readStringParam(search.maxScore),
  }),
  component: CalidadPage,
});

function CalidadPage() {
  const navigate = Route.useNavigate();
  const searchParams = Route.useSearch();

  const handleSearchChange = useCallback(
    (patch: Partial<QualityUrlSearchParams>) => {
      void navigate({
        search: (prev) => {
          const merged: QualityUrlSearchParams = { ...prev, ...patch };
          return {
            reviewId: merged.reviewId || undefined,
            from: merged.from || undefined,
            to: merged.to || undefined,
            departmentId: merged.departmentId || undefined,
            agentId: merged.agentId || undefined,
            qualityStatus: merged.qualityStatus || undefined,
            minScore: merged.minScore || undefined,
            maxScore: merged.maxScore || undefined,
          };
        },
        replace: true,
      });
    },
    [navigate],
  );

  return (
    <AppShell title="Supervisión de calidad" icon={ShieldCheck}>
      <QualityBoard
        reviewId={searchParams.reviewId}
        searchParams={searchParams}
        onSearchChange={handleSearchChange}
        onSelectReview={(id) => {
          void navigate({ search: (prev) => ({ ...prev, reviewId: id }) });
        }}
        onClearReview={() => {
          void navigate({ search: (prev) => ({ ...prev, reviewId: undefined }) });
        }}
      />
    </AppShell>
  );
}
