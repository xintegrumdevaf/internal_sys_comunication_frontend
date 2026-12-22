import { useEffect, useState } from "react";
import { AlertCircle, BarChart3, Briefcase, Clock, Users } from "lucide-react";
import { useAnalyticsCustomers, useAnalyticsDashboard } from "../application/use-analytics";
import {
  type AgentPerformanceDto,
  type AnalyticsCaseAttentionMode,
  type AnalyticsFilterParams,
  calculatePresetDates,
} from "../domain/analytics.types";
import { useDepartmentsQuery, useSession } from "@/modules/identity/application/use-session";
import { AnalyticsFilterBar } from "./AnalyticsFilterBar";
import { AnalyticsPrintReportModal } from "./AnalyticsPrintReportModal";
import { AnalyticsExportModal } from "./AnalyticsExportModal";
import { MacroKpiCards } from "./MacroKpiCards";
import { DepartmentsComparisonCard } from "./DepartmentsComparisonCard";
import { AgentPerformanceTable } from "./AgentPerformanceTable";
import { AgentRecentCasesDrawer } from "./AgentRecentCasesDrawer";
import { AttendedCasesTable } from "./AttendedCasesTable";
import { AttendedCustomersTable } from "./AttendedCustomersTable";
import { AgentSessionsTab } from "./AgentSessionsTab";
import { HourlyDemandChart } from "./HourlyDemandChart";
import { BurnRateTrendChart } from "./BurnRateTrendChart";
import { ResolutionFunnelChart } from "./ResolutionFunnelChart";
import { RootCausesChart } from "./RootCausesChart";
import { FcrQualityCard } from "./FcrQualityCard";

export type AnalyticsViewTab = "summary" | "cases" | "customers" | "sessions";

export type AnalyticsUrlSearchParams = {
  tab?: AnalyticsViewTab;
  from?: string;
  to?: string;
  departmentId?: string;
  search?: string;
  agentId?: string;
  caseStatus?: string;
  attentionMode?: AnalyticsCaseAttentionMode;
  page?: number;
  pageSize?: number;
};

type AnalyticsDashboardProps = {
  searchParams?: AnalyticsUrlSearchParams;
  onSearchChange?: (patch: Partial<AnalyticsUrlSearchParams>) => void;
};

export function AnalyticsDashboard({ searchParams, onSearchChange }: AnalyticsDashboardProps = {}) {
  // Inicializamos desde query params (o rango de 30 días por defecto)
  const [filters, setFilters] = useState<AnalyticsFilterParams>(() => {
    const defaults = calculatePresetDates("30d");
    return {
      from: searchParams?.from ?? defaults.from,
      to: searchParams?.to ?? defaults.to,
      departmentId: searchParams?.departmentId,
    };
  });

  const [activeTab, setActiveTab] = useState<AnalyticsViewTab>(searchParams?.tab ?? "summary");

  useEffect(() => {
    onSearchChange?.({
      tab: activeTab,
      from: filters.from,
      to: filters.to,
      departmentId: filters.departmentId,
    });
  }, [activeTab, filters.from, filters.to, filters.departmentId, onSearchChange]);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<AgentPerformanceDto | null>(null);

  const session = useSession();
  const { data: departments = [] } = useDepartmentsQuery();

  const availableDepartments = departments.filter((d) => {
    if (!d.active) return false;
    if (session?.role === "admin") return true;
    if (session?.role === "manager") {
      const allowedIds = session.departmentIds?.length
        ? session.departmentIds
        : session.primaryDepartmentId
          ? [session.primaryDepartmentId]
          : [];
      return allowedIds.includes(d.id);
    }
    return false;
  });

  const {
    overviewQuery,
    distributionQuery,
    aiEfficiencyQuery,
    agentsPerformanceQuery,
    departmentsSummaryQuery,
    isLoading,
    isError,
    refetchAll,
  } = useAnalyticsDashboard(filters);

  // Muestra ejecutiva de clientes recientes solo cuando el modal PDF está abierto
  const topCustomersQuery = useAnalyticsCustomers(
    { ...filters, page: 1, pageSize: 15 },
    isPrintModalOpen,
  );

  const currentDepartment = departments.find((d) => d.id === filters.departmentId);
  const departmentName = currentDepartment?.name;
  const agents = agentsPerformanceQuery.data ?? [];

  return (
    <div className="space-y-6 animate-fade-up">
      {/* 1. Header y Filtros Globales de Fecha y Área */}
      <AnalyticsFilterBar
        filters={filters}
        onFilterChange={setFilters}
        onRefresh={() => void refetchAll()}
        isRefreshing={isLoading}
        onExportExcel={() => setIsExportModalOpen(true)}
        onOpenPrintModal={() => setIsPrintModalOpen(true)}
      />

      {/* Navegación por pestañas internas (3 granos de datos) */}
      <div className="flex items-center gap-2 flex-wrap border-b border-border pb-2.5">
        <button
          type="button"
          onClick={() => setActiveTab("summary")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === "summary"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60"
          }`}
        >
          <BarChart3 className="size-3.5" />
          <span>Resumen y Equipo</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("cases")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === "cases"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60"
          }`}
        >
          <Briefcase className="size-3.5" />
          <span>Casos Atendidos</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("customers")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === "customers"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60"
          }`}
        >
          <Users className="size-3.5" />
          <span>Clientes Atendidos</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("sessions")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === "sessions"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60"
          }`}
        >
          <Clock className="size-3.5" />
          <span>Asistencia y Sesiones</span>
        </button>
      </div>

      {/* Mensaje de Error si falla la API */}
      {isError && (
        <div className="p-4 rounded-2xl border border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="size-5 shrink-0" />
            <p className="text-xs font-semibold">
              Ocurrió un problema al cargar algunas métricas analíticas. Verifica tu conexión con el
              servidor.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refetchAll()}
            className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold uppercase tracking-wider hover:bg-rose-700 transition-colors shadow-xs shrink-0 cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Tarjetas Macro KPIs siempre visibles como contexto del filtro activo */}
      <section className="space-y-2.5">
        <h3 className="text-xs font-extrabold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
          <BarChart3 className="size-3.5 text-primary" /> Indicadores Clave de Desempeño (KPIs)
        </h3>
        <MacroKpiCards overview={overviewQuery.data} isLoading={overviewQuery.isLoading} />
      </section>

      {activeTab === "summary" && (
        <>
          {/* Comparativa por Departamento */}
          <section>
            <DepartmentsComparisonCard
              departments={departmentsSummaryQuery.data ?? []}
              selectedDepartmentId={filters.departmentId}
              onSelectDepartment={(departmentId) =>
                setFilters((prev) => ({ ...prev, departmentId }))
              }
              isLoading={departmentsSummaryQuery.isLoading}
            />
          </section>

          {/* Embudo de Atención y Eficiencia Operativa */}
          <section className="space-y-2.5">
            <ResolutionFunnelChart
              overview={overviewQuery.data}
              aiEfficiency={aiEfficiencyQuery.data}
              isLoading={overviewQuery.isLoading || aiEfficiencyQuery.isLoading}
            />
          </section>

          {/* Gráficas de Tráfico y Ritmo de Atención: Curva Horaria + Quemado de Casos */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <HourlyDemandChart
              hourlyDemand={distributionQuery.data?.hourlyDemand}
              isLoading={distributionQuery.isLoading}
            />
            <BurnRateTrendChart
              dailyTrend={distributionQuery.data?.dailyTrend}
              isLoading={distributionQuery.isLoading}
            />
          </section>

          {/* Gráficas de Calidad y Causa Raíz */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <RootCausesChart
              distribution={distributionQuery.data}
              isLoading={distributionQuery.isLoading}
            />
            <FcrQualityCard
              agentsPerformance={agents}
              overview={overviewQuery.data}
              isLoading={agentsPerformanceQuery.isLoading || overviewQuery.isLoading}
            />
          </section>

          {/* Tabla Paginada de Rendimiento de Asesores */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <Users className="size-3.5 text-primary" /> Rendimiento y Productividad Individual
                del Equipo
              </h3>
              <span className="text-[11px] text-muted-foreground">
                Intervenidos incluye casos compartidos multi-agente; Resueltos suma exacto al área.
              </span>
            </div>
            <AgentPerformanceTable
              agents={agents}
              isLoading={agentsPerformanceQuery.isLoading}
              onSelectAgent={setSelectedAgent}
            />
          </section>
        </>
      )}

      {activeTab === "cases" && (
        <AttendedCasesTable
          filters={filters}
          agents={agents}
          searchParams={searchParams}
          onSearchChange={onSearchChange}
        />
      )}

      {activeTab === "customers" && (
        <AttendedCustomersTable
          filters={filters}
          agents={agents}
          searchParams={searchParams}
          onSearchChange={onSearchChange}
        />
      )}

      {activeTab === "sessions" && <AgentSessionsTab filters={filters} />}

      {/* Drawer Lateral: Últimos Casos de un Agente */}
      <AgentRecentCasesDrawer
        agent={selectedAgent}
        filters={filters}
        onClose={() => setSelectedAgent(null)}
      />

      {/* Modal Selector de Exportación Excel (Streaming desde backend) */}
      <AnalyticsExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        filters={filters}
        departmentName={departmentName}
        departments={availableDepartments}
        allowGlobalScope={session?.role === "admin"}
        agents={agents}
      />

      {/* Modal de Impresión / Guardado PDF y Reporte Ejecutivo */}
      <AnalyticsPrintReportModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        overview={overviewQuery.data}
        distribution={distributionQuery.data}
        aiEfficiency={aiEfficiencyQuery.data}
        agentsPerformance={agents}
        departments={departments}
        departmentsSummary={departmentsSummaryQuery.data}
        topCustomers={topCustomersQuery.data?.items}
        filters={filters}
        departmentName={departmentName}
        onOpenExcelSelector={() => {
          setIsPrintModalOpen(false);
          setIsExportModalOpen(true);
        }}
      />
    </div>
  );
}
