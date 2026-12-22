import { useState } from "react";
import { Loader2, FileSpreadsheet, AlertCircle } from "lucide-react";
import { useQueries } from "@tanstack/react-query";
import type {
  AgentPerformanceDto,
  AnalyticsCaseAttentionMode,
  AnalyticsExportSection,
  AnalyticsFilterParams,
} from "../domain/analytics.types";
import { analyticsApi } from "../infrastructure/analytics.api";
import {
  formatCaseStatus,
  formatEscalationReason,
  formatWorkflow,
} from "../domain/analytics-translations";

interface AnalyticsExcelPreviewPanelProps {
  sections: AnalyticsExportSection[];
  filters: AnalyticsFilterParams;
  agentId?: string;
  areaLabel: string;
  activeSheet?: AnalyticsExportSection;
  onActiveSheetChange?: (sheet: AnalyticsExportSection) => void;
}

const SHEET_LABELS: Record<AnalyticsExportSection, string> = {
  summary: "1. Resumen Ejecutivo",
  agents: "2. Rendimiento Asesores",
  cases: "3. Detalle de Casos",
  customers: "4. Clientes Atendidos",
  sessions: "5. Asistencia y Sesiones",
};

function formatDateEc24(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d
    .toLocaleString("es-EC", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
    .replace(",", "");
}

function formatModeLabel(mode: AnalyticsCaseAttentionMode): string {
  if (mode === "AI_ONLY") return "Atención Automática IA";
  if (mode === "AI_AND_HUMAN") return "IA + Asesor Humano";
  return "Asesor Directo";
}

function formatRoleLabel(role: string): string {
  if (role === "admin") return "Administrador";
  if (role === "manager") return "Supervisor / Jefe";
  return "Asesor";
}

function formatFirstReply(ms: number | null): string {
  if (ms === null || ms === undefined) return "—";
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec}s`;
  const min = sec / 60;
  return min < 60 ? `${min.toFixed(1)} min` : `${(min / 60).toFixed(1)} h`;
}

export function AnalyticsExcelPreviewPanel({
  sections,
  filters,
  agentId,
  areaLabel,
  activeSheet: controlledSheet,
  onActiveSheetChange,
}: AnalyticsExcelPreviewPanelProps) {
  const [internalSheet, setInternalSheet] = useState<AnalyticsExportSection>(
    sections[0] ?? "summary",
  );

  const requestedSheet = controlledSheet ?? internalSheet;
  const currentSheet = sections.includes(requestedSheet)
    ? requestedSheet
    : (sections[0] ?? "summary");

  const setActiveSheet = (sheet: AnalyticsExportSection) => {
    setInternalSheet(sheet);
    onActiveSheetChange?.(sheet);
  };

  const hasSummary = sections.includes("summary");
  const hasAgents = sections.includes("agents");
  const hasCases = sections.includes("cases");
  const hasCustomers = sections.includes("customers");
  const hasSessions = sections.includes("sessions");

  const [
    overviewQuery,
    departmentsQuery,
    distributionQuery,
    aiQuery,
    agentsQuery,
    casesQuery,
    customersQuery,
    sessionsQuery,
  ] = useQueries({
    queries: [
      {
        queryKey: ["analytics-preview", "overview", filters],
        queryFn: () => analyticsApi.getOverview(filters),
        enabled: hasSummary,
      },
      {
        queryKey: ["analytics-preview", "departments-summary", filters],
        queryFn: () => analyticsApi.getDepartmentsSummary(filters),
        enabled: hasSummary,
      },
      {
        queryKey: ["analytics-preview", "distribution", filters],
        queryFn: () => analyticsApi.getCasesDistribution(filters),
        enabled: hasSummary,
      },
      {
        queryKey: ["analytics-preview", "ai", filters],
        queryFn: () => analyticsApi.getAIEfficiency(filters),
        enabled: hasSummary,
      },
      {
        queryKey: ["analytics-preview", "agents", filters],
        queryFn: () => analyticsApi.getAgentsPerformance(filters),
        enabled: hasAgents,
      },
      {
        queryKey: ["analytics-preview", "cases", filters, agentId],
        queryFn: () => analyticsApi.listCases({ ...filters, agentId, page: 1, pageSize: 20 }),
        enabled: hasCases,
      },
      {
        queryKey: ["analytics-preview", "customers", filters, agentId],
        queryFn: () => analyticsApi.listCustomers({ ...filters, agentId, page: 1, pageSize: 20 }),
        enabled: hasCustomers,
      },
      {
        queryKey: ["analytics-preview", "sessions", filters, agentId],
        queryFn: () => analyticsApi.getAgentSessions({ ...filters, agentId }),
        enabled: hasSessions,
      },
    ],
  });

  const isLoading =
    (currentSheet === "summary" &&
      (overviewQuery.isLoading ||
        departmentsQuery.isLoading ||
        distributionQuery.isLoading ||
        aiQuery.isLoading)) ||
    (currentSheet === "agents" && agentsQuery.isLoading) ||
    (currentSheet === "cases" && casesQuery.isLoading) ||
    (currentSheet === "customers" && customersQuery.isLoading) ||
    (currentSheet === "sessions" && sessionsQuery.isLoading);

  const isError =
    (currentSheet === "summary" && overviewQuery.isError) ||
    (currentSheet === "agents" && agentsQuery.isError) ||
    (currentSheet === "cases" && casesQuery.isError) ||
    (currentSheet === "customers" && customersQuery.isError) ||
    (currentSheet === "sessions" && sessionsQuery.isError);

  const filteredAgents: AgentPerformanceDto[] = (agentsQuery.data ?? [])
    .filter((a) => !agentId || a.agentId === agentId)
    .sort(
      (a, b) =>
        (b.casesResolved ?? b.casesCompleted) - (a.casesResolved ?? a.casesCompleted) ||
        (b.casesTouched ?? b.casesAssigned) - (a.casesTouched ?? a.casesAssigned),
    );

  const isFetching =
    (currentSheet === "summary" &&
      (overviewQuery.isFetching ||
        departmentsQuery.isFetching ||
        distributionQuery.isFetching ||
        aiQuery.isFetching)) ||
    (currentSheet === "agents" && agentsQuery.isFetching) ||
    (currentSheet === "cases" && casesQuery.isFetching) ||
    (currentSheet === "customers" && customersQuery.isFetching);

  if (sections.length === 0) {
    return (
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center p-8 text-center gap-2 bg-background">
        <FileSpreadsheet className="size-8 text-muted-foreground/50" />
        <p className="text-xs font-semibold text-foreground">Ninguna hoja seleccionada</p>
        <p className="text-[11px] text-muted-foreground max-w-xs">
          Marca al menos una hoja en el panel izquierdo para ver su vista previa dinámica.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="px-4 py-2.5 bg-muted/40 border-b border-border flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="size-4 text-emerald-600 dark:text-emerald-400" />
          <span className="font-bold text-foreground">
            {SHEET_LABELS[currentSheet]} — {areaLabel}
          </span>
          {isFetching && !isLoading && (
            <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
          )}
        </div>
        <span className="text-[11px] text-muted-foreground">
          {currentSheet === "cases" || currentSheet === "customers"
            ? "Primeras 20 filas reales; al descargar se exportan todas."
            : "Datos reales actualizados en vivo."}
        </span>
      </div>

      <div className="flex-1 min-h-0 overflow-auto p-4 bg-background">
        {isLoading && (
          <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="size-5 animate-spin text-primary" />
            <span>Cargando datos reales para la vista previa...</span>
          </div>
        )}

        {!isLoading && isError && (
          <div className="p-4 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-600 text-xs flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            <span>No se pudo cargar esta hoja de vista previa.</span>
          </div>
        )}

        {!isLoading && !isError && currentSheet === "summary" && overviewQuery.data && (
          <div className="space-y-4 text-xs">
            <table className="w-full border-collapse border border-border text-left">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th className="p-2 border border-slate-700">Indicador</th>
                  <th className="p-2 border border-slate-700 text-right">Valor</th>
                  <th className="p-2 border border-slate-700">Explicación</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-2 border border-border font-medium">Total de Casos Recibidos</td>
                  <td className="p-2 border border-border text-right font-mono font-bold">
                    {overviewQuery.data.totalCases.toLocaleString("es-EC")}
                  </td>
                  <td className="p-2 border border-border text-muted-foreground">
                    Conversaciones/casos abiertos en el período
                  </td>
                </tr>
                <tr>
                  <td className="p-2 border border-border font-medium">
                    Casos Resueltos / Cerrados
                  </td>
                  <td className="p-2 border border-border text-right font-mono font-bold">
                    {overviewQuery.data.completedCases.toLocaleString("es-EC")}
                  </td>
                  <td className="p-2 border border-border text-muted-foreground">
                    Casos finalizados (IA o asesor humano)
                  </td>
                </tr>
                <tr>
                  <td className="p-2 border border-border font-medium">Resolución Automática IA</td>
                  <td className="p-2 border border-border text-right font-mono font-bold">
                    {overviewQuery.data.botContainmentRate.toFixed(1)}%
                  </td>
                  <td className="p-2 border border-border text-muted-foreground">
                    Resueltos automáticamente sin intervención humana (
                    {aiQuery.data?.botCompletedCases ?? 0})
                  </td>
                </tr>
                <tr>
                  <td className="p-2 border border-border font-medium">
                    Tasa de Derivación a Asesor
                  </td>
                  <td className="p-2 border border-border text-right font-mono font-bold">
                    {overviewQuery.data.escalationRate.toFixed(1)}%
                  </td>
                  <td className="p-2 border border-border text-muted-foreground">
                    Casos derivados al equipo humano (
                    {overviewQuery.data.escalatedCases ?? aiQuery.data?.humanEscalatedCases ?? 0})
                  </td>
                </tr>
                <tr>
                  <td className="p-2 border border-border font-medium">En Cola Sin Asignar</td>
                  <td className="p-2 border border-border text-right font-mono font-bold">
                    {overviewQuery.data.unassignedCases ?? 0}
                  </td>
                  <td className="p-2 border border-border text-muted-foreground">
                    Esperando un asesor en este momento
                  </td>
                </tr>
              </tbody>
            </table>

            {(departmentsQuery.data ?? []).length > 0 && (
              <div className="space-y-1.5">
                <p className="font-bold text-foreground">Comparativa por Departamento</p>
                <table className="w-full border-collapse border border-border text-left">
                  <thead>
                    <tr className="bg-slate-900 text-white">
                      <th className="p-2 border border-slate-700">Departamento</th>
                      <th className="p-2 border border-slate-700 text-right">Casos</th>
                      <th className="p-2 border border-slate-700 text-right">Resueltos</th>
                      <th className="p-2 border border-slate-700 text-right">Clientes Únicos</th>
                      <th className="p-2 border border-slate-700 text-right">Resolución IA</th>
                      <th className="p-2 border border-slate-700 text-right">Ocupación</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(departmentsQuery.data ?? []).map((d) => (
                      <tr key={d.departmentId}>
                        <td className="p-2 border border-border font-semibold">
                          {d.departmentName}
                        </td>
                        <td className="p-2 border border-border text-right font-mono">
                          {d.totalCases}
                        </td>
                        <td className="p-2 border border-border text-right font-mono">
                          {d.completedCases}
                        </td>
                        <td className="p-2 border border-border text-right font-mono">
                          {d.uniqueCustomersCount}
                        </td>
                        <td className="p-2 border border-border text-right font-mono">
                          {d.botContainmentRate.toFixed(1)}%
                        </td>
                        <td className="p-2 border border-border text-right font-mono">
                          {d.saturationPct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {!isLoading && !isError && currentSheet === "agents" && (
          <table className="w-full border-collapse border border-border text-left text-xs">
            <thead>
              <tr className="bg-slate-900 text-white">
                <th className="p-2 border border-slate-700">Asesor</th>
                <th className="p-2 border border-slate-700">Departamento</th>
                <th className="p-2 border border-slate-700">Rol</th>
                <th className="p-2 border border-slate-700 text-right">Intervenidos</th>
                <th className="p-2 border border-slate-700 text-right">Resueltos</th>
                <th className="p-2 border border-slate-700 text-right">Transferidos</th>
                <th className="p-2 border border-slate-700 text-right">Clientes Únicos</th>
                <th className="p-2 border border-slate-700">Último Caso</th>
                <th className="p-2 border border-slate-700 text-right">1ª Resp.</th>
                <th className="p-2 border border-slate-700 text-right">FCR 48h</th>
              </tr>
            </thead>
            <tbody>
              {filteredAgents.map((a) => (
                <tr key={a.agentId} className="hover:bg-muted/30">
                  <td className="p-2 border border-border font-semibold">{a.agentName}</td>
                  <td className="p-2 border border-border">
                    {a.primaryDepartmentName ?? "Multidepartamento"}
                  </td>
                  <td className="p-2 border border-border">{formatRoleLabel(a.role)}</td>
                  <td className="p-2 border border-border text-right font-mono">
                    {a.casesTouched ?? a.casesAssigned}
                  </td>
                  <td className="p-2 border border-border text-right font-mono font-bold">
                    {a.casesResolved ?? a.casesCompleted}
                  </td>
                  <td className="p-2 border border-border text-right font-mono">
                    {a.casesTransferred}
                  </td>
                  <td className="p-2 border border-border text-right font-mono">
                    {a.uniqueCustomersCount ?? "—"}
                  </td>
                  <td className="p-2 border border-border font-mono whitespace-nowrap">
                    {formatDateEc24(a.lastCaseAt)}
                  </td>
                  <td className="p-2 border border-border text-right font-mono">
                    {formatFirstReply(a.avgFirstResponseTimeMs)}
                  </td>
                  <td className="p-2 border border-border text-right font-mono">
                    {a.fcrRatePercentage !== null ? `${a.fcrRatePercentage.toFixed(1)}%` : "—"}
                  </td>
                </tr>
              ))}
              {filteredAgents.length === 0 && (
                <tr>
                  <td colSpan={10} className="p-6 text-center text-muted-foreground">
                    Sin asesores con actividad en el alcance seleccionado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}

        {!isLoading && !isError && currentSheet === "cases" && (
          <table className="w-full border-collapse border border-border text-left text-xs">
            <thead>
              <tr className="bg-slate-900 text-white">
                <th className="p-2 border border-slate-700">Fecha Ingreso</th>
                <th className="p-2 border border-slate-700">Cliente</th>
                <th className="p-2 border border-slate-700">Teléfono</th>
                <th className="p-2 border border-slate-700">Departamento</th>
                <th className="p-2 border border-slate-700">Tipo Gestión</th>
                <th className="p-2 border border-slate-700">Motivo / Consulta</th>
                <th className="p-2 border border-slate-700">Modo</th>
                <th className="p-2 border border-slate-700">Asesores Participantes</th>
                <th className="p-2 border border-slate-700">Estado Actual</th>
              </tr>
            </thead>
            <tbody>
              {(casesQuery.data?.items ?? []).map((item) => {
                const chain =
                  item.participatingAgents.length > 0
                    ? item.participatingAgents.map((p) => p.agentName).join(" → ")
                    : item.status === "ESCALATED"
                      ? "En cola de espera (Sin asesor)"
                      : "Asistente Virtual IA (Automático)";

                return (
                  <tr key={item.caseId} className="hover:bg-muted/30">
                    <td className="p-2 border border-border font-mono whitespace-nowrap">
                      {formatDateEc24(item.createdAt)}
                    </td>
                    <td className="p-2 border border-border font-semibold">{item.customerName}</td>
                    <td className="p-2 border border-border font-mono">{item.waPhone}</td>
                    <td className="p-2 border border-border">{item.departmentName}</td>
                    <td className="p-2 border border-border">
                      {formatWorkflow(item.workflowType)}
                    </td>
                    <td className="p-2 border border-border">
                      {item.reason
                        ? formatEscalationReason(item.reason)
                        : formatWorkflow(item.workflowType)}
                    </td>
                    <td className="p-2 border border-border whitespace-nowrap">
                      {formatModeLabel(item.attentionMode)}
                    </td>
                    <td className="p-2 border border-border">{chain}</td>
                    <td className="p-2 border border-border whitespace-nowrap">
                      {formatCaseStatus(item.status)}
                    </td>
                  </tr>
                );
              })}
              {(casesQuery.data?.items ?? []).length === 0 && (
                <tr>
                  <td colSpan={9} className="p-6 text-center text-muted-foreground">
                    Sin casos registrados para los filtros seleccionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}

        {!isLoading && !isError && currentSheet === "customers" && (
          <table className="w-full border-collapse border border-border text-left text-xs">
            <thead>
              <tr className="bg-slate-900 text-white">
                <th className="p-2 border border-slate-700">Cliente</th>
                <th className="p-2 border border-slate-700">Teléfono</th>
                <th className="p-2 border border-slate-700">Departamento(s)</th>
                <th className="p-2 border border-slate-700 text-right">Casos</th>
                <th className="p-2 border border-slate-700 text-right">Resueltos</th>
                <th className="p-2 border border-slate-700">Última Atención</th>
                <th className="p-2 border border-slate-700">Estado Últ. Caso</th>
                <th className="p-2 border border-slate-700">Motivo Últ. Caso</th>
                <th className="p-2 border border-slate-700">Último Responsable</th>
                <th className="p-2 border border-slate-700">Todos los Asesores</th>
              </tr>
            </thead>
            <tbody>
              {(customersQuery.data?.items ?? []).map((c) => {
                const isPending = c.lastCaseStatus.toUpperCase() === "ESCALATED";
                const lastResponsible =
                  c.lastAgentName ?? (isPending ? "Pendiente de asignar" : "Asistente Virtual IA");
                const allAgents =
                  c.participatingAgents.length > 0
                    ? c.participatingAgents
                        .map((a) => `${a.agentName} (${a.casesCount})`)
                        .join(", ")
                    : isPending
                      ? "En cola de espera (Sin asesor)"
                      : "Asistente Virtual IA (Automático)";

                return (
                  <tr key={c.customerKey} className="hover:bg-muted/30">
                    <td className="p-2 border border-border font-semibold">{c.customerName}</td>
                    <td className="p-2 border border-border font-mono">{c.waPhone}</td>
                    <td className="p-2 border border-border">
                      {c.departmentNames.join(", ") || "General"}
                    </td>
                    <td className="p-2 border border-border text-right font-mono">
                      {c.totalCases}
                    </td>
                    <td className="p-2 border border-border text-right font-mono">
                      {c.completedCases}
                    </td>
                    <td className="p-2 border border-border font-mono whitespace-nowrap">
                      {formatDateEc24(c.lastCaseAt)}
                    </td>
                    <td className="p-2 border border-border whitespace-nowrap">
                      {formatCaseStatus(c.lastCaseStatus)}
                    </td>
                    <td className="p-2 border border-border">
                      {c.lastCaseReason
                        ? formatEscalationReason(c.lastCaseReason)
                        : formatWorkflow(c.lastCaseWorkflowType)}
                    </td>
                    <td className="p-2 border border-border">{lastResponsible}</td>
                    <td className="p-2 border border-border">{allAgents}</td>
                  </tr>
                );
              })}
              {(customersQuery.data?.items ?? []).length === 0 && (
                <tr>
                  <td colSpan={10} className="p-6 text-center text-muted-foreground">
                    Sin clientes registrados para los filtros seleccionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}

        {!isLoading && !isError && currentSheet === "sessions" && (
          <table className="w-full text-[11px] border-collapse">
            <thead>
              <tr className="bg-muted/70 text-foreground">
                <th className="p-2 border border-border text-left">Persona</th>
                <th className="p-2 border border-border text-left">Área</th>
                <th className="p-2 border border-border text-left">Hora Ingreso</th>
                <th className="p-2 border border-border text-left">Hora Salida</th>
                <th className="p-2 border border-border text-right">Tiempo</th>
                <th className="p-2 border border-border text-left">Conexión</th>
                <th className="p-2 border border-border text-left">Auto-Asignación</th>
                <th className="p-2 border border-border text-left">Cerrado por Inactividad</th>
              </tr>
            </thead>
            <tbody>
              {(sessionsQuery.data?.sessions ?? []).slice(0, 20).map((s) => {
                const mins = Math.floor(s.durationSeconds / 60);
                const hrs = Math.floor(mins / 60);
                const durLabel = hrs > 0 ? `${hrs}h ${mins % 60}m` : `${mins}m`;
                return (
                  <tr key={s.sessionId} className="hover:bg-muted/20">
                    <td className="p-2 border border-border font-medium">{s.agentName}</td>
                    <td className="p-2 border border-border">
                      {s.primaryDepartmentName ?? "Sin área"}
                    </td>
                    <td className="p-2 border border-border font-mono whitespace-nowrap">
                      {formatDateEc24(s.loggedInAt)}
                    </td>
                    <td className="p-2 border border-border font-mono whitespace-nowrap">
                      {s.loggedOutAt ? formatDateEc24(s.loggedOutAt) : "En línea"}
                    </td>
                    <td className="p-2 border border-border text-right font-semibold">
                      {durLabel}
                    </td>
                    <td className="p-2 border border-border">
                      {s.isConnected ? "Conectado" : "Desconectado"}
                    </td>
                    <td className="p-2 border border-border">
                      {s.activatedAutoAssignInSession ? "Sí" : "No"}
                    </td>
                    <td className="p-2 border border-border">
                      {s.closedByInactivity ? "Sí (Inactividad)" : "No"}
                    </td>
                  </tr>
                );
              })}
              {(sessionsQuery.data?.sessions ?? []).length === 0 && (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-muted-foreground">
                    Sin sesiones registradas para los filtros seleccionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Pestañas inferiores estilo libro Excel */}
      <div className="px-4 py-2 bg-muted/40 border-t border-border flex items-center gap-1.5 overflow-x-auto">
        {sections.map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => setActiveSheet(sec)}
            className={`px-3 py-1.5 rounded-t-lg text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
              currentSheet === sec
                ? "bg-card text-foreground border-border font-bold shadow-xs"
                : "bg-transparent text-muted-foreground border-transparent hover:text-foreground"
            }`}
          >
            {SHEET_LABELS[sec]}
          </button>
        ))}
      </div>
    </div>
  );
}
