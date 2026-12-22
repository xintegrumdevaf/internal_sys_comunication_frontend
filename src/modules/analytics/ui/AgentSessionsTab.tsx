import { useMemo, useState } from "react";
import { Activity, AlertTriangle, Clock, LogIn, Search, UserCheck, Users, Zap } from "lucide-react";
import { useAgentSessions } from "../application/use-analytics";
import type { AnalyticsFilterParams } from "../domain/analytics.types";

interface AgentSessionsTabProps {
  filters: AnalyticsFilterParams;
}

function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return `${s}s`;
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d
    .toLocaleString("es-EC", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
    .replace(",", "");
}

function formatLogoutReason(reason: string | null, isConnected: boolean): string {
  if (isConnected) return "En línea";
  switch (reason) {
    case "inactivity_timeout":
      return "Cerrada por inactividad";
    case "manual":
      return "Cierre manual";
    case "tab_closed":
      return "Pestaña cerrada";
    case "superseded":
      return "Nueva sesión";
    case "forced":
      return "Cierre forzado";
    default:
      return "Desconectada";
  }
}

function formatRole(role: string): string {
  if (role === "admin") return "Administrador";
  if (role === "manager") return "Supervisor";
  return "Asesor";
}

export function AgentSessionsTab({ filters }: AgentSessionsTabProps) {
  const [viewMode, setViewMode] = useState<"by_agent" | "sessions">("by_agent");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "connected" | "auto_assign" | "inactivity"
  >("all");

  const { data, isLoading, isError } = useAgentSessions(filters, true);

  const normalizedSearch = search.trim().toLowerCase();

  const filteredAgents = useMemo(() => {
    const list = data?.byAgent ?? [];
    return list.filter((a) => {
      if (
        normalizedSearch &&
        !a.agentName.toLowerCase().includes(normalizedSearch) &&
        !a.agentEmail.toLowerCase().includes(normalizedSearch) &&
        !(a.primaryDepartmentName ?? "").toLowerCase().includes(normalizedSearch)
      ) {
        return false;
      }
      if (statusFilter === "connected" && !a.isConnectedNow) return false;
      if (statusFilter === "auto_assign" && !a.autoAssignEnabledNow) return false;
      if (statusFilter === "inactivity" && a.inactivityClosuresCount === 0) return false;
      return true;
    });
  }, [data?.byAgent, normalizedSearch, statusFilter]);

  const filteredSessions = useMemo(() => {
    const list = data?.sessions ?? [];
    return list.filter((s) => {
      if (
        normalizedSearch &&
        !s.agentName.toLowerCase().includes(normalizedSearch) &&
        !s.agentEmail.toLowerCase().includes(normalizedSearch) &&
        !(s.primaryDepartmentName ?? "").toLowerCase().includes(normalizedSearch)
      ) {
        return false;
      }
      if (statusFilter === "connected" && !s.isConnected) return false;
      if (statusFilter === "auto_assign" && !s.activatedAutoAssignInSession) return false;
      if (statusFilter === "inactivity" && !s.closedByInactivity) return false;
      return true;
    });
  }, [data?.sessions, normalizedSearch, statusFilter]);

  if (isLoading) {
    return (
      <div className="bg-card border border-border rounded-2xl p-8 text-center text-sm text-muted-foreground">
        Cargando control de asistencia y sesiones...
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="bg-destructive/10 border border-destructive/20 rounded-2xl p-6 text-sm text-destructive">
        No se pudo cargar el control de asistencia y sesiones.
      </div>
    );
  }

  const { summary } = data;

  return (
    <div className="space-y-4">
      {/* KPIs de Asistencia y Conectividad */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-card border border-border rounded-2xl p-3.5 shadow-xs">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
            <Users className="size-3.5 text-primary" />
            <span>Personas</span>
          </div>
          <p className="text-2xl font-bold mt-1">{summary.uniqueAgents}</p>
          <p className="text-[11px] text-muted-foreground">Ingresaron en período</p>
        </div>

        <div className="bg-card border border-border rounded-2xl p-3.5 shadow-xs">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
            <LogIn className="size-3.5 text-sky-500" />
            <span>Total Ingresos</span>
          </div>
          <p className="text-2xl font-bold mt-1">{summary.totalSessions}</p>
          <p className="text-[11px] text-muted-foreground">Sesiones registradas</p>
        </div>

        <div className="bg-card border border-border rounded-2xl p-3.5 shadow-xs">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
            <Activity className="size-3.5 text-emerald-500" />
            <span>Conectados Ahora</span>
          </div>
          <p className="text-2xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">
            {summary.connectedNow}
          </p>
          <p className="text-[11px] text-muted-foreground">Sesión activa en línea</p>
        </div>

        <div className="bg-card border border-border rounded-2xl p-3.5 shadow-xs">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
            <Zap className="size-3.5 text-indigo-500" />
            <span>Auto-asignación</span>
          </div>
          <p className="text-2xl font-bold mt-1 text-indigo-600 dark:text-indigo-400">
            {summary.autoAssignActiveNow}
          </p>
          <p className="text-[11px] text-muted-foreground">Activos en turno ahora</p>
        </div>

        <div className="bg-card border border-border rounded-2xl p-3.5 shadow-xs">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
            <AlertTriangle className="size-3.5 text-amber-500" />
            <span>Por Inactividad</span>
          </div>
          <p className="text-2xl font-bold mt-1 text-amber-600 dark:text-amber-400">
            {summary.inactivityClosures}
          </p>
          <p className="text-[11px] text-muted-foreground">Sesiones expiradas</p>
        </div>

        <div className="bg-card border border-border rounded-2xl p-3.5 shadow-xs">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
            <Clock className="size-3.5 text-violet-500" />
            <span>Tiempo Total</span>
          </div>
          <p className="text-2xl font-bold mt-1">{formatDuration(summary.totalDurationSeconds)}</p>
          <p className="text-[11px] text-muted-foreground">Acumulado en sistema</p>
        </div>
      </div>

      {/* Controles de vista y filtros */}
      <div className="bg-card border border-border rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewMode("by_agent")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              viewMode === "by_agent"
                ? "bg-primary text-primary-foreground"
                : "bg-muted/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            Resumen por Persona ({filteredAgents.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode("sessions")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              viewMode === "sessions"
                ? "bg-primary text-primary-foreground"
                : "bg-muted/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            Detalle de Ingresos ({filteredSessions.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar persona o área..."
              className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/30 w-48 sm:w-56"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "all" | "connected" | "auto_assign" | "inactivity")
            }
            className="px-2.5 py-1.5 text-xs rounded-xl border border-border bg-background font-medium"
          >
            <option value="all">Todos los estados</option>
            <option value="connected">Conectados ahora</option>
            <option value="auto_assign">Auto-asignación activada</option>
            <option value="inactivity">Cerrados por inactividad</option>
          </select>
        </div>
      </div>

      {/* Tabla */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          {viewMode === "by_agent" ? (
            <table className="w-full text-xs text-left">
              <thead className="bg-muted/50 text-[11px] uppercase tracking-wider text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-4 py-3">Persona</th>
                  <th className="px-4 py-3">Área</th>
                  <th className="px-4 py-3">Primer Ingreso</th>
                  <th className="px-4 py-3">Última Actividad</th>
                  <th className="px-4 py-3 text-center">Ingresos</th>
                  <th className="px-4 py-3">Tiempo Total</th>
                  <th className="px-4 py-3">Conexión</th>
                  <th className="px-4 py-3">Auto-Asignación</th>
                  <th className="px-4 py-3 text-center">Cierres Inactividad</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {filteredAgents.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-muted-foreground">
                      No hay registros de sesiones para el rango seleccionado.
                    </td>
                  </tr>
                ) : (
                  filteredAgents.map((a) => (
                    <tr key={a.agentId} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-foreground">{a.agentName}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {formatRole(a.role)} · {a.agentEmail}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {a.primaryDepartmentName ?? "Sin área"}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px]">
                        {formatDateTime(a.firstLoginAt)}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px]">
                        {formatDateTime(a.lastActivityAt)}
                      </td>
                      <td className="px-4 py-3 text-center font-semibold">{a.sessionsCount}</td>
                      <td className="px-4 py-3 font-semibold">
                        {formatDuration(a.totalDurationSeconds)}
                      </td>
                      <td className="px-4 py-3">
                        {a.isConnectedNow ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                            <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Conectado
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-muted text-muted-foreground">
                            Desconectado
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {a.autoAssignEnabledNow ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                            <UserCheck className="size-3" />
                            Activada ahora
                          </span>
                        ) : a.autoAssignActivationsCount > 0 ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-sky-500/15 text-sky-700 dark:text-sky-300">
                            Activada {a.autoAssignActivationsCount}x en período
                          </span>
                        ) : (
                          <span className="text-muted-foreground">No activada</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {a.inactivityClosuresCount > 0 ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                            {a.inactivityClosuresCount}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">0</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-xs text-left">
              <thead className="bg-muted/50 text-[11px] uppercase tracking-wider text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-4 py-3">Persona</th>
                  <th className="px-4 py-3">Área</th>
                  <th className="px-4 py-3">Hora de Ingreso</th>
                  <th className="px-4 py-3">Hora de Salida</th>
                  <th className="px-4 py-3">Tiempo en Sistema</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Auto-Asignación</th>
                  <th className="px-4 py-3">Cierre / Motivo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {filteredSessions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">
                      No hay sesiones registradas con los filtros actuales.
                    </td>
                  </tr>
                ) : (
                  filteredSessions.map((s) => (
                    <tr key={s.sessionId} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-foreground">{s.agentName}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {formatRole(s.role)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {s.primaryDepartmentName ?? "Sin área"}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px]">
                        {formatDateTime(s.loggedInAt)}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px]">
                        {s.loggedOutAt ? formatDateTime(s.loggedOutAt) : "En línea"}
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        {formatDuration(s.durationSeconds)}
                      </td>
                      <td className="px-4 py-3">
                        {s.isConnected ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                            <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Conectado
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-muted text-muted-foreground">
                            Desconectado
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {s.activatedAutoAssignInSession ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                            Sí
                          </span>
                        ) : (
                          <span className="text-muted-foreground">No</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {s.closedByInactivity ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                            <AlertTriangle className="size-3" />
                            Cerrada por inactividad
                          </span>
                        ) : (
                          <span className="text-muted-foreground">
                            {formatLogoutReason(s.logoutReason, s.isConnected)}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
