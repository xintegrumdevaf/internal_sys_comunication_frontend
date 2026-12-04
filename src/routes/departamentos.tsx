import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";
import { Building2 } from "lucide-react";
import { AppShell } from "@/app/shell/AppShell";
import { DepartmentsDirectoryPanel } from "@/modules/identity/ui/DepartmentsDirectoryPanel";
import { readStringParam } from "@/shared/router/search-params";

export const Route = createFileRoute("/departamentos")({
  validateSearch: (search: Record<string, unknown>): { search?: string } => ({
    search: readStringParam(search.search),
  }),
  component: DepartamentosPage,
});

function DepartamentosPage() {
  const navigate = Route.useNavigate();
  const { search } = Route.useSearch();

  const handleSearchChange = useCallback(
    (nextSearch: string) => {
      void navigate({
        search: { search: nextSearch.trim() || undefined },
        replace: true,
      });
    },
    [navigate],
  );

  return (
    <AppShell title="Departamentos · Áreas" icon={Building2}>
      <div className="mb-4 p-3 rounded-lg border border-border bg-card text-[11px] text-muted-foreground animate-fade-up">
        Administración exclusiva de <span className="font-bold text-foreground">Admin</span>. Lista
        real de departamentos desde <code className="font-mono">isp-customer-service-api</code>. La
        modificación requiere que los endpoints de escritura estén implementados en el backend.
      </div>
      <DepartmentsDirectoryPanel initialSearch={search} onSearchChange={handleSearchChange} />
    </AppShell>
  );
}
