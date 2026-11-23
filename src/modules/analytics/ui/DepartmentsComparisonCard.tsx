import { Building2 } from "lucide-react";
import type { DepartmentSummaryItemDto } from "../domain/analytics.types";

interface DepartmentsComparisonCardProps {
  departments: DepartmentSummaryItemDto[];
  selectedDepartmentId?: string;
  onSelectDepartment: (departmentId?: string) => void;
  isLoading?: boolean;
}

export function DepartmentsComparisonCard({
  departments,
  selectedDepartmentId,
  onSelectDepartment,
  isLoading,
}: DepartmentsComparisonCardProps) {
  if (isLoading) {
    return (
      <div className="bg-card border border-border rounded-2xl p-5 shadow-xs animate-pulse space-y-3">
        <div className="h-5 w-56 bg-muted rounded-md" />
        <div className="h-24 bg-muted/60 rounded-xl" />
      </div>
    );
  }

  if (departments.length === 0) return null;

  return (
    <div className="bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-widest text-foreground flex items-center gap-2">
            <Building2 className="size-4 text-primary" /> Comparativa Operativa por Departamento
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Haz clic en cualquier área para enfocar todas las métricas, casos y clientes en ese
            departamento.
          </p>
        </div>
        {selectedDepartmentId && (
          <button
            type="button"
            onClick={() => onSelectDepartment(undefined)}
            className="px-2.5 py-1 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground cursor-pointer"
          >
            Ver todos los departamentos
          </button>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-border bg-background/80 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <th className="py-2.5 px-3">Departamento</th>
              <th className="py-2.5 px-3 text-right">Casos Totales</th>
              <th className="py-2.5 px-3 text-right">Resueltos</th>
              <th className="py-2.5 px-3 text-right">Activos Ahora</th>
              <th className="py-2.5 px-3 text-right">Clientes Únicos</th>
              <th className="py-2.5 px-3 text-right">Contención IA</th>
              <th className="py-2.5 px-3 text-right">Sin Asignar</th>
              <th className="py-2.5 px-3 text-right">Saturación</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {departments.map((d) => {
              const isSelected = selectedDepartmentId === d.departmentId;
              const satBadge =
                d.saturationPct >= 85
                  ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30"
                  : d.saturationPct >= 60
                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30"
                    : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30";

              return (
                <tr
                  key={d.departmentId}
                  onClick={() => onSelectDepartment(isSelected ? undefined : d.departmentId)}
                  className={`transition-colors cursor-pointer ${
                    isSelected ? "bg-primary/10 font-semibold" : "hover:bg-foreground/5"
                  }`}
                >
                  <td className="py-2.5 px-3 font-bold text-foreground">
                    <div className="flex items-center gap-2">
                      <span>{d.departmentName}</span>
                      {isSelected && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-primary text-primary-foreground">
                          Filtrado
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-foreground">
                    {d.totalCases.toLocaleString("es-EC")}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                    {d.completedCases.toLocaleString("es-EC")}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-foreground">
                    {d.activeCases.toLocaleString("es-EC")}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-foreground">
                    {d.uniqueCustomersCount.toLocaleString("es-EC")}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-sky-600 dark:text-sky-400 font-semibold">
                    {d.botContainmentRate.toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono">
                    {d.unassignedCases > 0 ? (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                        {d.unassignedCases}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">0</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-mono font-bold ${satBadge}`}
                      title={`${d.onShiftAgentsCount} asesores en turno / capacidad ${d.maxCapacity}`}
                    >
                      {d.saturationPct}%
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
