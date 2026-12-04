import { useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "@tanstack/react-router";
import { X, ArrowRightLeft, ExternalLink, ChevronLeft, ChevronRight } from "lucide-react";
import type { AgentPerformanceDto, AnalyticsFilterParams } from "../domain/analytics.types";
import { useAnalyticsCases } from "../application/use-analytics";
import {
  formatCaseStatus,
  formatWorkflow,
  formatEscalationReason,
} from "../domain/analytics-translations";

interface AgentRecentCasesDrawerProps {
  agent: AgentPerformanceDto | null;
  filters: AnalyticsFilterParams;
  onClose: () => void;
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

export function AgentRecentCasesDrawer({ agent, filters, onClose }: AgentRecentCasesDrawerProps) {
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const { data, isLoading } = useAnalyticsCases(
    {
      ...filters,
      agentId: agent?.agentId,
      page,
      pageSize,
    },
    Boolean(agent),
  );

  if (!agent) return null;

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const casesTouched = agent.casesTouched ?? agent.casesAssigned;
  const casesResolved = agent.casesResolved ?? agent.casesCompleted;

  const content = (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="fixed inset-0" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Últimos casos de ${agent.agentName}`}
        className="relative z-10 w-full max-w-xl bg-card border-l border-border h-full flex flex-col shadow-2xl"
      >
        <div className="p-4 border-b border-border flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Detalle de Productividad e Historial
            </p>
            <h3 className="text-base font-extrabold text-foreground">{agent.agentName}</h3>
            <p className="text-xs text-muted-foreground">
              {agent.primaryDepartmentName ?? "Sin departamento"} · Último caso:{" "}
              {formatDateTime(agent.lastCaseAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
            aria-label="Cerrar panel de agente"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="p-4 border-b border-border grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="p-2.5 rounded-xl bg-background border border-border">
            <p className="text-[10px] font-bold uppercase text-muted-foreground">Intervenidos</p>
            <p className="text-base font-extrabold font-mono text-foreground">{casesTouched}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-background border border-border">
            <p className="text-[10px] font-bold uppercase text-muted-foreground">Resueltos</p>
            <p className="text-base font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
              {casesResolved}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-background border border-border">
            <p className="text-[10px] font-bold uppercase text-muted-foreground">Transferidos</p>
            <p className="text-base font-extrabold font-mono text-foreground">
              {agent.casesTransferred}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-background border border-border">
            <p className="text-[10px] font-bold uppercase text-muted-foreground">Clientes Únicos</p>
            <p className="text-base font-extrabold font-mono text-foreground">
              {agent.uniqueCustomersCount ?? "—"}
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
              Últimos casos atendidos ({total.toLocaleString("es-EC")})
            </h4>
            <Link
              to="/bandeja"
              search={{ agentId: agent.agentId, tab: "open" }}
              onClick={onClose}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <span>Ver activos en bandeja</span>
              <ExternalLink className="size-3" />
            </Link>
          </div>

          {isLoading && (
            <p className="py-8 text-center text-xs text-muted-foreground">
              Cargando historial del agente...
            </p>
          )}

          {!isLoading && items.length === 0 && (
            <p className="py-8 text-center text-xs text-muted-foreground">
              Sin casos registrados para este agente en el rango seleccionado.
            </p>
          )}

          {!isLoading &&
            items.map((item) => (
              <div
                key={item.caseId}
                className="p-3 rounded-xl border border-border bg-background/80 space-y-1.5 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-foreground">{item.customerName}</p>
                    <p className="text-[11px] font-mono text-muted-foreground">{item.waPhone}</p>
                  </div>
                  <div className="text-right">
                    <span className="px-2 py-0.5 rounded-full border border-border bg-muted text-[10px] font-bold">
                      {formatCaseStatus(item.status)}
                    </span>
                    <p className="text-[10px] font-mono text-muted-foreground mt-0.5">
                      {formatDateTime(item.createdAt)}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  <span className="font-semibold text-foreground">{item.departmentName}</span> ·{" "}
                  {item.reason
                    ? formatEscalationReason(item.reason)
                    : formatWorkflow(item.workflowType)}
                </p>
                {item.participatingAgents.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1 text-[11px]">
                    <span className="text-muted-foreground">Participantes:</span>
                    <span className="font-semibold text-foreground">
                      {item.participatingAgents.map((p) => p.agentName).join(" → ")}
                    </span>
                    {item.handoffCount > 0 && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                        <ArrowRightLeft className="size-2.5" /> {item.handoffCount}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}
        </div>

        {totalPages > 1 && (
          <div className="p-3 border-t border-border flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-background disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="size-3.5" /> Anterior
            </button>
            <span className="font-mono font-bold">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-background disabled:opacity-40 cursor-pointer"
            >
              Siguiente <ChevronRight className="size-3.5" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(content, document.body) : content;
}
