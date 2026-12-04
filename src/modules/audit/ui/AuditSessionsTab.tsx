import { useEffect, useState } from "react";
import { Clock, Globe, RefreshCcw, Search, User, Users, X } from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/app/shell/AppShell";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { resolveAuditDateRange } from "@/modules/audit/domain/audit-event";
import {
  LOGOUT_REASON_META,
  formatSessionDateTime,
  formatSessionDuration,
} from "@/modules/audit/domain/session-format";
import { useDepartmentsQuery } from "@/modules/identity/application/use-session";
import { auditApi } from "@/services/auditApi";
import { relativeTime } from "@/shared/datetime";
import type { AgentSessionItem, AgentSessionStats, AuditUrlSearchParams } from "@/types/audit";

type AuditSessionsTabProps = {
  searchParams?: AuditUrlSearchParams;
  onSearchChange?: (patch: Partial<AuditUrlSearchParams>) => void;
};

export function AuditSessionsTab({ searchParams, onSearchChange }: AuditSessionsTabProps = {}) {
  const { data: departments = [] } = useDepartmentsQuery();

  const [sessions, setSessions] = useState<AgentSessionItem[]>([]);
  const [stats, setStats] = useState<AgentSessionStats>({
    activeCount: 0,
    closedCount: 0,
    inactivityExpiredCount: 0,
    avgDurationSeconds: 0,
  });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  const [search, setSearch] = useState(searchParams?.search ?? "");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "closed">(
    searchParams?.sessionStatus ?? "all",
  );
  const [departmentFilter, setDepartmentFilter] = useState<string>(
    searchParams?.departmentId ?? "ALL",
  );
  const [fromDate, setFromDate] = useState(searchParams?.from ?? "");
  const [toDate, setToDate] = useState(searchParams?.to ?? "");

  const handleStatusChange = (value: "all" | "active" | "closed") => {
    setStatusFilter(value);
    onSearchChange?.({ sessionStatus: value === "all" ? undefined : value });
  };

  const handleDepartmentChange = (value: string) => {
    setDepartmentFilter(value);
    onSearchChange?.({ departmentId: value === "ALL" ? undefined : value });
  };

  const fetchSessions = async (
    cursor?: string,
    append = false,
    dateOverrides?: { from?: string; to?: string },
  ) => {
    try {
      if (append) setLoadingMore(true);
      else setLoading(true);

      const activeFrom = dateOverrides?.from !== undefined ? dateOverrides.from : fromDate;
      const activeTo = dateOverrides?.to !== undefined ? dateOverrides.to : toDate;

      if (activeFrom && activeTo && activeFrom > activeTo) {
        toast.error("La fecha 'Desde' no puede ser posterior a 'Hasta'");
        setLoading(false);
        setLoadingMore(false);
        return;
      }

      const { from: resolvedFrom, to: resolvedTo } = resolveAuditDateRange(activeFrom, activeTo);

      const res = await auditApi.listSessions({
        status: statusFilter === "all" ? undefined : statusFilter,
        departmentId: departmentFilter === "ALL" ? undefined : departmentFilter,
        from: resolvedFrom,
        to: resolvedTo,
        search: search.trim() || undefined,
        limit: 30,
        cursor: cursor || undefined,
      });

      if (append) {
        setSessions((prev) => [...prev, ...res.data]);
      } else {
        setSessions(res.data);
        setStats(res.stats);
      }
      setNextCursor(res.nextCursor);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al cargar sesiones");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    void fetchSessions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, departmentFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (fromDate && toDate && fromDate > toDate) {
      toast.error("La fecha 'Desde' no puede ser posterior a 'Hasta'");
      return;
    }
    onSearchChange?.({
      search: search.trim() || undefined,
      from: fromDate || undefined,
      to: toDate || undefined,
    });
    void fetchSessions();
  };

  const handleClearDates = () => {
    setFromDate("");
    setToDate("");
    onSearchChange?.({ from: undefined, to: undefined });
    void fetchSessions(undefined, false, { from: "", to: "" });
  };

  return (
    <div className="space-y-6">
      {/* KPIs de Sesiones */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="En línea ahora"
          value={String(stats.activeCount)}
          tone="success"
          hint="Sesiones activas en curso"
        />
        <StatCard
          label="Sesiones cerradas"
          value={String(stats.closedCount)}
          hint="Jornadas finalizadas en el rango"
        />
        <StatCard
          label="Tiempo promedio"
          value={formatSessionDuration(stats.avgDurationSeconds)}
          hint="Duración media conectada"
        />
        <StatCard
          label="Cerradas por inactividad"
          value={String(stats.inactivityExpiredCount)}
          tone="warning"
          hint="Expiradas por temporizador sin uso"
        />
      </section>

      {/* Filtros */}
      <section className="p-3.5 sm:p-4 rounded-xl border border-border bg-card shadow-xs">
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre o correo de agente..."
              className="w-full pl-10 pr-4 py-2 text-xs rounded-lg border border-border bg-background outline-none focus:ring-2 focus:ring-primary/20 font-medium"
            />
          </div>

          <Select
            value={statusFilter}
            onValueChange={(v) => handleStatusChange(v as "all" | "active" | "closed")}
          >
            <SelectTrigger className="w-[165px] h-9 text-xs">
              <SelectValue placeholder="Estado de sesión" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las sesiones</SelectItem>
              <SelectItem value="active">En línea ahora</SelectItem>
              <SelectItem value="closed">Sesiones cerradas</SelectItem>
            </SelectContent>
          </Select>

          <Select value={departmentFilter} onValueChange={handleDepartmentChange}>
            <SelectTrigger className="w-[190px] h-9 text-xs">
              <SelectValue placeholder="Todas las áreas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todas las áreas</SelectItem>
              {departments.map((d) => (
                <SelectItem key={d.id} value={d.id}>
                  {d.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase text-muted-foreground">Desde:</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="text-xs px-2.5 py-1.5 border border-border rounded-lg bg-background outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase text-muted-foreground">Hasta:</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="text-xs px-2.5 py-1.5 border border-border rounded-lg bg-background outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {(fromDate || toDate) && (
            <button
              type="button"
              onClick={handleClearDates}
              className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border border-border bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              title="Limpiar fechas"
            >
              <X className="size-3.5" />
              <span>Limpiar</span>
            </button>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 text-xs px-4 py-2 rounded-lg bg-primary text-primary-foreground font-bold uppercase hover:bg-primary/90 transition-colors shadow-xs cursor-pointer"
          >
            <RefreshCcw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Actualizar</span>
          </button>
        </form>
      </section>

      {/* Tabla de Sesiones */}
      <section className="bg-card border border-border rounded-xl overflow-hidden shadow-xs flex flex-col">
        <div className="p-4 sm:p-5 border-b border-border bg-background/60 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="size-4 text-primary" />
            <h3 className="text-xs font-extrabold uppercase tracking-widest">
              Historial de Sesiones y Conexiones ({sessions.length})
            </h3>
          </div>
          {nextCursor && (
            <span className="text-[10px] font-semibold text-muted-foreground bg-foreground/5 px-2.5 py-1 rounded-full">
              Paginación activa
            </span>
          )}
        </div>

        <div className="overflow-x-auto flex-1">
          <table className="w-full text-xs text-left min-w-[960px] border-collapse">
            <thead className="bg-background/80 border-b border-border text-[10px] uppercase tracking-widest text-muted-foreground font-bold">
              <tr>
                <th className="px-4 sm:px-5 py-3">Agente</th>
                <th className="px-4 py-3 whitespace-nowrap">Departamento</th>
                <th className="px-4 py-3 whitespace-nowrap">Estado</th>
                <th className="px-4 py-3 whitespace-nowrap">Ingreso</th>
                <th className="px-4 py-3 whitespace-nowrap">Salida / Últ. Actividad</th>
                <th className="px-4 py-3 whitespace-nowrap">Tiempo Conectado</th>
                <th className="px-4 py-3 whitespace-nowrap">Motivo de Cierre</th>
                <th className="px-4 py-3 whitespace-nowrap">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sessions.map((s) => {
                const isActive = s.status === "active";
                const loginDt = formatSessionDateTime(s.loggedInAt);
                const logoutDt = formatSessionDateTime(s.loggedOutAt);
                const reasonMeta = s.logoutReason ? LOGOUT_REASON_META[s.logoutReason] : null;

                return (
                  <tr key={s.id} className="hover:bg-foreground/5 transition-colors">
                    <td className="px-4 sm:px-5 py-3.5 align-middle">
                      <div className="flex items-center gap-2.5">
                        <div className="size-7 rounded-full bg-primary/10 text-primary grid place-items-center text-[10px] font-bold shrink-0">
                          {s.agent.name ? (
                            s.agent.name.charAt(0).toUpperCase()
                          ) : (
                            <User className="size-3.5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-xs text-foreground truncate">
                            {s.agent.name}
                          </p>
                          <p className="text-[10px] text-muted-foreground truncate">
                            {s.agent.email || s.agent.role || "agente"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap align-middle text-muted-foreground">
                      {s.department?.name ?? "Global / Sin área"}
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                      {isActive ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 ring-1 ring-emerald-500/30">
                          <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          En línea
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase bg-muted text-muted-foreground ring-1 ring-border">
                          <span className="size-1.5 rounded-full bg-muted-foreground/60" />
                          Cerrada
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                      {loginDt ? (
                        <>
                          <p className="font-mono text-xs font-bold text-foreground">
                            {loginDt.date}
                          </p>
                          <p className="font-mono text-[11px] text-muted-foreground">
                            {loginDt.time}
                          </p>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                      {isActive ? (
                        <div>
                          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            En curso
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            Últ. actividad {relativeTime(s.lastActivityAt)}
                          </p>
                        </div>
                      ) : logoutDt ? (
                        <>
                          <p className="font-mono text-xs font-bold text-foreground">
                            {logoutDt.date}
                          </p>
                          <p className="font-mono text-[11px] text-muted-foreground">
                            {logoutDt.time}
                          </p>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                      <span className="inline-flex items-center gap-1.5 font-mono font-bold text-xs text-foreground bg-muted/40 px-2.5 py-1 rounded-md border border-border/60">
                        <Clock className="size-3 text-primary" />
                        {formatSessionDuration(s.durationSeconds)}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                      {isActive ? (
                        <span className="text-[11px] text-muted-foreground italic">
                          Sesión activa
                        </span>
                      ) : reasonMeta ? (
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${reasonMeta.badgeClass}`}
                        >
                          {reasonMeta.label}
                        </span>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">—</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                      <div className="flex items-center gap-1 text-[11px] font-mono text-muted-foreground">
                        <Globe className="size-3 shrink-0" />
                        <span>{s.ipAddress || "Interna / Local"}</span>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {!loading && sessions.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-sm text-muted-foreground">
                    No se registran sesiones con los filtros seleccionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {nextCursor && (
          <div className="p-4 border-t border-border bg-background/60 flex justify-center">
            <button
              type="button"
              disabled={loadingMore}
              onClick={() => void fetchSessions(nextCursor, true)}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-card border border-border hover:bg-foreground/5 text-xs font-bold uppercase transition-colors disabled:opacity-50 shadow-xs cursor-pointer"
            >
              {loadingMore && <RefreshCcw className="size-3.5 animate-spin text-primary" />}
              <span>Cargar más sesiones</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
