import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";
import { Zap } from "lucide-react";
import { AppShell } from "@/app/shell/AppShell";
import {
  QuickRepliesManagementView,
  type QuickRepliesUrlSearchParams,
} from "@/modules/quick-replies/ui/QuickRepliesManagementView";
import { readStringParam } from "@/shared/router/search-params";

export const Route = createFileRoute("/respuestas-rapidas")({
  validateSearch: (search: Record<string, unknown>): QuickRepliesUrlSearchParams => ({
    search: readStringParam(search.search),
    departmentId: readStringParam(search.departmentId),
  }),
  component: RespuestasRapidasPage,
});

function RespuestasRapidasPage() {
  const navigate = Route.useNavigate();
  const searchParams = Route.useSearch();

  const handleSearchChange = useCallback(
    (patch: Partial<QuickRepliesUrlSearchParams>) => {
      void navigate({
        search: (prev) => {
          const merged: QuickRepliesUrlSearchParams = { ...prev, ...patch };
          return {
            search: merged.search || undefined,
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

  return (
    <AppShell title="Respuestas Rápidas (Atajos /)" icon={Zap}>
      <div className="mb-4 p-3 rounded-xl border border-border bg-card text-xs text-muted-foreground animate-fade-up flex items-center justify-between">
        <div>
          <span className="font-bold text-foreground">Respuestas Rápidas estilo Whaticket:</span>{" "}
          Atajos que los operadores activan escribiendo{" "}
          <code className="font-mono bg-muted px-1 py-0.5 rounded text-primary">/</code> en el chat.
          Los administradores pueden crear respuestas Globales y los managers para sus
          departamentos.
        </div>
      </div>
      <QuickRepliesManagementView searchParams={searchParams} onSearchChange={handleSearchChange} />
    </AppShell>
  );
}
