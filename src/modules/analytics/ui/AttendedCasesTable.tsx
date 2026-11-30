import { useEffect, useState } from "react";
import { Briefcase, ChevronLeft, ChevronRight, Search, X, ArrowRightLeft } from "lucide-react";
import type {
  AgentPerformanceDto,
  AnalyticsCaseAttentionMode,
  AnalyticsFilterParams,
} from "../domain/analytics.types";
import type { AnalyticsUrlSearchParams } from "./AnalyticsDashboard";
import { useAnalyticsCases } from "../application/use-analytics";
import { formatWorkflow, formatEscalationReason } from "../domain/analytics-translations";

interface AttendedCasesTableProps {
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

function formatModeLabel(mode: AnalyticsCaseAttentionMode): { label: string; cls: string } {
  switch (mode) {
    case "AI_ONLY":
      return {
        label: "Solo IA",
        cls: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
      };
    case "AI_AND_HUMAN":
      return {
        label: "IA + Humano",
        cls: "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30",
      };
    case "HUMAN_DIRECT":
      return {
        label: "Directo Humano",
        cls: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
      };
  }
}

function formatStatusBadge(status: string): { label: string; cls: string } {
  switch (status) {
    case "COMPLETED":
      return {
        label: "Resuelto",
        cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
      };
    case "HUMAN_ACTIVE":
      return {
        label: "En atención",
        cls: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
      };
    case "ESCALATED":
      return {
        label: "En cola",
        cls: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
      };
    case "CANCELLED":
    case "EXPIRED":
      return {
        label: status === "CANCELLED" ? "Cancelado" : "Expirado",
        cls: "bg-muted text-muted-foreground border-border",
      };
    default:
      return {
        label: status,
        cls: "bg-muted text-foreground border-border",
      };
  }
}

export function AttendedCasesTable({
  filters,
  agents,
  searchParams,
  onSearchChange,
}: AttendedCasesTableProps) {
  const [search, setSearch] = useState(searchParams?.search ?? "");
  const [agentId, setAgentId] = useState(searchParams?.agentId ?? "");
  const [status, setStatus] = useState(searchParams?.caseStatus ?? "");
  const [attentionMode, setAttentionMode] = useState<"" | AnalyticsCaseAttentionMode>(
    searchParams?.attentionMode ?? "",
  );
  const [page, setPage] = useState(searchParams?.page ?? 1);
  const [pageSize, setPageSize] = useState(searchParams?.pageSize ?? 25);

  useEffect(() => {
    const timer = setTimeout(() => {
      onSearchChange?.({
        search: search.trim() || undefined,
        agentId: agentId || undefined,
        caseStatus: status || undefined,
        attentionMode: attentionMode || undefined,
        page,
        pageSize,
      });
    }, 250);
    return () => clearTimeout(timer);
  }, [search, agentId, status, attentionMode, page, pageSize, onSearchChange]);

  const { data, isLoading, isFetching } = useAnalyticsCases({
    ...filters,
    agentId: agentId || undefined,
    status: status || undefined,
    attentionMode: attentionMode || undefined,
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
            <Briefcase className="size-4 text-primary" /> Casos Atendidos (
            {total.toLocaleString("es-EC")})
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            1 fila por caso. Muestra el agente resolutor y la cadena completa cuando hubo traspasos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cliente, teléfono, cédula o motivo..."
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
                aria-label="Limpiar búsqueda de casos"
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
            aria-label="Filtrar casos por agente"
          >
            <option value="">Todos los agentes</option>
            {agents.map((a) => (
              <option key={a.agentId} value={a.agentId}>
                {a.agentName}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 text-xs font-semibold rounded-xl border border-border bg-background text-foreground cursor-pointer"
            aria-label="Filtrar casos por estado"
          >
            <option value="">Todos los estados</option>
            <option value="COMPLETED">Resueltos</option>
            <option value="HUMAN_ACTIVE">En atención humana</option>
            <option value="ESCALATED">En cola</option>
            <option value="WAITING_USER">Esperando cliente</option>
            <option value="CANCELLED">Cancelados</option>
          </select>

          <select
            value={attentionMode}
            onChange={(e) => {
              setAttentionMode(e.target.value as "" | AnalyticsCaseAttentionMode);
              setPage(1);
            }}
            className="px-2.5 py-1.5 text-xs font-semibold rounded-xl border border-border bg-background text-foreground cursor-pointer"
            aria-label="Filtrar por modo de atención"
          >
            <option value="">Todos los modos</option>
            <option value="AI_ONLY">Solo IA</option>
            <option value="AI_AND_HUMAN">IA + Humano</option>
            <option value="HUMAN_DIRECT">Directo Humano</option>
          </select>

          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="px-2 py-1.5 text-xs font-semibold rounded-xl border border-border bg-background text-foreground cursor-pointer"
            aria-label="Casos por página"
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
              <th className="py-2.5 px-3">Fecha</th>
              <th className="py-2.5 px-3">Cliente</th>
              <th className="py-2.5 px-3">Área y Motivo</th>
              <th className="py-2.5 px-3">Modo</th>
              <th className="py-2.5 px-3">Resolutor / Dueño</th>
              <th className="py-2.5 px-3">Participantes</th>
              <th className="py-2.5 px-3">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading && (
              <tr>
                <td colSpan={7} className="py-8 text-center text-muted-foreground">
                  Cargando casos atendidos...
                </td>
              </tr>
            )}
            {!isLoading && items.length === 0 && (
              <tr>
                <td colSpan={7} className="py-8 text-center text-muted-foreground">
                  No se encontraron casos con los filtros seleccionados.
                </td>
              </tr>
            )}
            {!isLoading &&
              items.map((item) => {
                const modeBadge = formatModeLabel(item.attentionMode);
                const statusBadge = formatStatusBadge(item.status);
                const resolverLabel =
                  item.closedByAgentName ??
                  item.ownerAgentName ??
                  (item.attentionMode === "AI_ONLY" ? "Bot IA" : "Sin asignar");
                const participantsText =
                  item.participatingAgents.length > 0
                    ? item.participatingAgents.map((p) => p.agentName).join(" → ")
                    : item.attentionMode === "AI_ONLY"
                      ? "Bot IA"
                      : "—";

                return (
                  <tr key={item.caseId} className="hover:bg-foreground/5 transition-colors">
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="font-mono font-semibold text-foreground">
                        {formatDateTime(item.createdAt)}
                      </div>
                      {item.closedAt && (
                        <div className="text-[10px] text-muted-foreground font-mono">
                          Cierre: {formatDateTime(item.closedAt)}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-foreground">{item.customerName}</div>
                      <div className="text-[11px] font-mono text-muted-foreground">
                        {item.waPhone}
                        {item.nationalId ? ` · ${item.nationalId}` : ""}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-foreground">{item.departmentName}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {item.reason
                          ? formatEscalationReason(item.reason)
                          : formatWorkflow(item.workflowType)}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-bold ${modeBadge.cls}`}
                      >
                        {modeBadge.label}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-foreground">{resolverLabel}</td>
                    <td className="py-2.5 px-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-foreground">{participantsText}</span>
                        {item.handoffCount > 0 && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                            <ArrowRightLeft className="size-2.5" />
                            {item.handoffCount}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-bold ${statusBadge.cls}`}
                      >
                        {statusBadge.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs">
        <p className="text-muted-foreground">
          Mostrando <span className="font-bold text-foreground">{startEntry}</span> a{" "}
          <span className="font-bold text-foreground">{endEntry}</span> de{" "}
          <span className="font-bold text-foreground">{total.toLocaleString("es-EC")}</span> casos
          {isFetching ? " (actualizando...)" : ""}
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
