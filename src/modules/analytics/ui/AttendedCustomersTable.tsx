import { Fragment, useEffect, useState } from "react";
import { Users, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Search, X } from "lucide-react";
import type { AgentPerformanceDto, AnalyticsFilterParams } from "../domain/analytics.types";
import type { AnalyticsUrlSearchParams } from "./AnalyticsDashboard";
import { useAnalyticsCustomers } from "../application/use-analytics";
import {
  formatCaseStatus,
  formatWorkflow,
  formatEscalationReason,
} from "../domain/analytics-translations";

interface AttendedCustomersTableProps {
  filters: AnalyticsFilterParams;
  agents: AgentPerformanceDto[];
  searchParams?: AnalyticsUrlSearchParams;
  onSearchChange?: (patch: Partial<AnalyticsUrlSearchParams>) => void;
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("es-EC", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AttendedCustomersTable({
  filters,
  agents,
  searchParams,
  onSearchChange,
}: AttendedCustomersTableProps) {
  const [search, setSearch] = useState(searchParams?.search ?? "");
  const [agentId, setAgentId] = useState(searchParams?.agentId ?? "");
  const [page, setPage] = useState(searchParams?.page ?? 1);
  const [pageSize, setPageSize] = useState(searchParams?.pageSize ?? 25);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      onSearchChange?.({
        search: search.trim() || undefined,
        agentId: agentId || undefined,
        page,
        pageSize,
      });
    }, 250);
    return () => clearTimeout(timer);
  }, [search, agentId, page, pageSize, onSearchChange]);

  const { data, isLoading, isFetching } = useAnalyticsCustomers({
    ...filters,
    agentId: agentId || undefined,
    search: search.trim() || undefined,
    page,
    pageSize,
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const startEntry = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endEntry = Math.min(page * pageSize, total);

  return (
    <div className="bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-widest text-foreground flex items-center gap-2">
            <Users className="size-4 text-primary" /> Clientes Atendidos Únicos (
            {total.toLocaleString("es-EC")})
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            1 fila por cliente sin duplicados. Si habló con varios asesores, haz clic en la fila
            para ver el historial consolidado.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar por nombre, cédula o teléfono..."
              className="w-full pl-8 pr-7 py-1.5 text-xs rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                aria-label="Limpiar búsqueda de clientes"
              >
                <X className="size-3" />
              </button>
            )}
          </div>

          <select
            value={agentId}
            onChange={(e) => {
              setAgentId(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 text-xs font-semibold rounded-xl border border-border bg-background text-foreground cursor-pointer"
            aria-label="Filtrar clientes por agente"
          >
            <option value="">Todos los agentes</option>
            {agents.map((a) => (
              <option key={a.agentId} value={a.agentId}>
                {a.agentName}
              </option>
            ))}
          </select>

          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="px-2 py-1.5 text-xs font-semibold rounded-xl border border-border bg-background text-foreground cursor-pointer"
            aria-label="Clientes por página"
          >
            <option value={15}>15 / pág</option>
            <option value={25}>25 / pág</option>
            <option value={50}>50 / pág</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-border bg-background/80 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <th className="py-2.5 px-3">Cliente / Teléfono</th>
              <th className="py-2.5 px-3">Cédula</th>
              <th className="py-2.5 px-3">Área(s)</th>
              <th className="py-2.5 px-3 text-right">Casos (Res./Tot.)</th>
              <th className="py-2.5 px-3">Última Atención</th>
              <th className="py-2.5 px-3">Último Agente</th>
              <th className="py-2.5 px-3">Agentes Participantes</th>
              <th className="py-2.5 px-3 text-right">Historial</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading && (
              <tr>
                <td colSpan={8} className="py-8 text-center text-muted-foreground">
                  Cargando clientes atendidos...
                </td>
              </tr>
            )}
            {!isLoading && items.length === 0 && (
              <tr>
                <td colSpan={8} className="py-8 text-center text-muted-foreground">
                  No se encontraron clientes para los filtros seleccionados.
                </td>
              </tr>
            )}
            {!isLoading &&
              items.map((c) => {
                const isExpanded = expandedKey === c.customerKey;
                const agentsSummary =
                  c.participatingAgents.length > 0
                    ? c.participatingAgents
                        .map((a) => `${a.agentName} (${a.casesCount})`)
                        .join(", ")
                    : "Bot IA";

                return (
                  <Fragment key={c.customerKey}>
                    <tr
                      onClick={() => setExpandedKey(isExpanded ? null : c.customerKey)}
                      className="hover:bg-foreground/5 transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-foreground">{c.customerName}</div>
                        <div className="text-[11px] font-mono text-muted-foreground">
                          {c.waPhone}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-muted-foreground">
                        {c.nationalId ?? "—"}
                      </td>
                      <td className="py-2.5 px-3 text-foreground">
                        {c.departmentNames.join(", ") || "General"}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-foreground">
                        <span className="text-emerald-600 dark:text-emerald-400">
                          {c.completedCases}
                        </span>{" "}
                        / {c.totalCases}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-mono text-foreground">
                          {formatDateTime(c.lastCaseAt)}
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate max-w-[200px]">
                          {c.lastCaseReason
                            ? formatEscalationReason(c.lastCaseReason)
                            : formatWorkflow(c.lastCaseWorkflowType)}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-foreground">
                        {c.lastAgentName ??
                          (c.lastCaseStatus === "ESCALATED"
                            ? "Pendiente de asignar"
                            : "Asistente Virtual IA")}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {c.distinctAgentsCount > 1 && (
                            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-primary/15 text-primary border border-primary/30">
                              Multi-agente ({c.distinctAgentsCount})
                            </span>
                          )}
                          <span className="text-foreground">{agentsSummary}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-border bg-background text-[11px] font-semibold text-muted-foreground">
                          {isExpanded ? (
                            <>
                              Ocultar <ChevronUp className="size-3" />
                            </>
                          ) : (
                            <>
                              Ver ({c.recentCases.length}) <ChevronDown className="size-3" />
                            </>
                          )}
                        </span>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-muted/30">
                        <td colSpan={8} className="p-3.5">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
                            Últimos casos de {c.customerName} en el período
                          </p>
                          <div className="space-y-1.5">
                            {c.recentCases.map((rc) => (
                              <div
                                key={rc.caseId}
                                className="p-2.5 rounded-xl bg-card border border-border flex flex-wrap items-center justify-between gap-2 text-xs"
                              >
                                <div className="space-y-0.5">
                                  <div className="font-semibold text-foreground">
                                    {rc.departmentName} ·{" "}
                                    {rc.reason
                                      ? formatEscalationReason(rc.reason)
                                      : formatWorkflow(rc.workflowType)}
                                  </div>
                                  <div className="text-[11px] text-muted-foreground">
                                    {formatDateTime(rc.createdAt)} · Participantes:{" "}
                                    <span className="font-semibold text-foreground">
                                      {rc.participatingAgents.length > 0
                                        ? rc.participatingAgents.join(" → ")
                                        : (rc.ownerAgentName ?? "Bot IA")}
                                    </span>
                                  </div>
                                </div>
                                <span className="px-2 py-0.5 rounded-full border border-border bg-muted text-[10px] font-bold text-foreground">
                                  {formatCaseStatus(rc.status)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
          </tbody>
        </table>
      </div>

      <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs">
        <p className="text-muted-foreground">
          Mostrando <span className="font-bold text-foreground">{startEntry}</span> a{" "}
          <span className="font-bold text-foreground">{endEntry}</span> de{" "}
          <span className="font-bold text-foreground">{total.toLocaleString("es-EC")}</span>{" "}
          clientes únicos{isFetching ? " (actualizando...)" : ""}
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-background hover:bg-muted text-muted-foreground hover:text-foreground font-semibold disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="size-3.5" /> Anterior
          </button>
          <span className="px-2 py-1 font-mono font-bold text-foreground">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-background hover:bg-muted text-muted-foreground hover:text-foreground font-semibold disabled:opacity-40 cursor-pointer"
          >
            Siguiente <ChevronRight className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
