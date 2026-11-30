import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";
import {
  KnowledgeBasePage,
  type KnowledgeBaseTab,
  type KnowledgeUrlSearchParams,
} from "@/modules/knowledge-base/pages/KnowledgeBasePage";
import { readEnumParam, readStringParam } from "@/shared/router/search-params";

const VALID_KB_TABS: readonly KnowledgeBaseTab[] = [
  "sources",
  "faqs",
  "playground",
  "metrics",
] as const;

export const Route = createFileRoute("/conocimiento")({
  validateSearch: (search: Record<string, unknown>): KnowledgeUrlSearchParams => ({
    tab: readEnumParam(search.tab, VALID_KB_TABS),
    departmentId: readStringParam(search.departmentId),
  }),
  component: ConocimientoRoute,
});

function ConocimientoRoute() {
  const navigate = Route.useNavigate();
  const searchParams = Route.useSearch();

  const handleSearchChange = useCallback(
    (patch: Partial<KnowledgeUrlSearchParams>) => {
      void navigate({
        search: (prev) => {
          const merged: KnowledgeUrlSearchParams = { ...prev, ...patch };
          return {
            tab: merged.tab && merged.tab !== "sources" ? merged.tab : undefined,
            departmentId:
              merged.departmentId && merged.departmentId !== "all"
                ? merged.departmentId
                : undefined,
          };
        },
        replace: true,
      });
    },
    [navigate],
  );

  return <KnowledgeBasePage searchParams={searchParams} onSearchChange={handleSearchChange} />;
}
