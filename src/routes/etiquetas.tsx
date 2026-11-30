import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";
import { Tag } from "lucide-react";
import { AppShell } from "@/app/shell/AppShell";
import { TagsManagementView, type TagsUrlSearchParams } from "@/modules/tags/ui/TagsManagementView";
import { readEnumParam, readStringParam } from "@/shared/router/search-params";

const VIEW_MODES = ["list", "grid"] as const;

export const Route = createFileRoute("/etiquetas")({
  validateSearch: (search: Record<string, unknown>): TagsUrlSearchParams => ({
    search: readStringParam(search.search),
    view: readEnumParam(search.view, VIEW_MODES),
  }),
  component: EtiquetasPage,
});

function EtiquetasPage() {
  const navigate = Route.useNavigate();
  const searchParams = Route.useSearch();

  const handleSearchChange = useCallback(
    (patch: Partial<TagsUrlSearchParams>) => {
      void navigate({
        search: (prev) => {
          const merged: TagsUrlSearchParams = { ...prev, ...patch };
          return {
            search: merged.search || undefined,
            view: merged.view && merged.view !== "list" ? merged.view : undefined,
          };
        },
        replace: true,
      });
    },
    [navigate],
  );

  return (
    <AppShell title="Etiquetas" icon={Tag}>
      <TagsManagementView searchParams={searchParams} onSearchChange={handleSearchChange} />
    </AppShell>
  );
}
