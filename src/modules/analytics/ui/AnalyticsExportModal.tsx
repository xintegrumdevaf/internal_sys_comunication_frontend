import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FileSpreadsheet,
  X,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Eye,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import type { DepartmentDto } from "@/modules/identity/domain/department";
import type {
  AgentPerformanceDto,
  AnalyticsExportSection,
  AnalyticsFilterParams,
} from "../domain/analytics.types";
import { analyticsApi } from "../infrastructure/analytics.api";
import { useAnalyticsExportEstimate } from "../application/use-analytics";
import { AnalyticsExcelPreviewPanel } from "./AnalyticsExcelPreviewPanel";

interface AnalyticsExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  filters: AnalyticsFilterParams;
  departmentName?: string;
  departments?: DepartmentDto[];
  allowGlobalScope?: boolean;
  agents?: AgentPerformanceDto[];
}

export function AnalyticsExportModal({
  isOpen,
  onClose,
  filters,
  departmentName,
  departments = [],
  allowGlobalScope = true,
  agents = [],
}: AnalyticsExportModalProps) {
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string>(
    filters.departmentId ?? "",
  );
  const [selectedAgentId, setSelectedAgentId] = useState<string>("");
  const [sections, setSections] = useState<Record<AnalyticsExportSection, boolean>>({
    summary: true,
    agents: true,
    cases: false,
    customers: false,
    sessions: false,
  });
  const [focusedSheet, setFocusedSheet] = useState<AnalyticsExportSection>("summary");
  const [mobileView, setMobileView] = useState<"config" | "preview">("config");
  const [isDownloading, setIsDownloading] = useState(false);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    const justOpened = isOpen && !wasOpenRef.current;
    wasOpenRef.current = isOpen;
    if (!isOpen) return;

    if (justOpened) {
      const defaultDept =
        filters.departmentId ?? (!allowGlobalScope && departments[0] ? departments[0].id : "");
      setSelectedDepartmentId(defaultDept);
      setSelectedAgentId("");
      setFocusedSheet("summary");
      setMobileView("config");
      return;
    }

    if (!allowGlobalScope && !selectedDepartmentId && departments[0]) {
      setSelectedDepartmentId(departments[0].id);
    }
  }, [isOpen, filters.departmentId, allowGlobalScope, departments, selectedDepartmentId]);

  const { data: estimate, isLoading: loadingEstimate } = useAnalyticsExportEstimate(
    {
      ...filters,
      departmentId: selectedDepartmentId || undefined,
      agentId: selectedAgentId || undefined,
    },
    isOpen,
  );

  if (!isOpen) return null;

  const activeSections = (Object.keys(sections) as AnalyticsExportSection[]).filter(
    (k) => sections[k],
  );
  const includesHeavy = sections.cases || sections.customers;
  const activeDepartments = departments.filter((d) => d.active !== false);
  const selectedDeptObj = activeDepartments.find((d) => d.id === selectedDepartmentId);
  const areaLabel =
    selectedDeptObj?.name ??
    (selectedDepartmentId ? departmentName : undefined) ??
    "Toda la empresa (Global)";

  const filteredAgents = selectedDepartmentId
    ? agents.filter((a) => a.primaryDepartmentId === selectedDepartmentId)
    : agents;
  const selectableAgents = filteredAgents.length > 0 ? filteredAgents : agents;

  const applyPreset = (preset: "executive" | "full") => {
    setSections({
      summary: true,
      agents: true,
      cases: preset === "full",
      customers: preset === "full",
      sessions: preset === "full",
    });
  };

  const toggleSection = (key: AnalyticsExportSection) => {
    setSections((prev) => {
      const nextValue = !prev[key];
      if (nextValue) {
        setFocusedSheet(key);
      }
      return { ...prev, [key]: nextValue };
    });
  };

  const focusSheet = (key: AnalyticsExportSection) => {
    setFocusedSheet(key);
    setMobileView("preview");
  };

  const handleDownload = async () => {
    if (activeSections.length === 0) {
      toast.error("Selecciona al menos una hoja para exportar.");
      return;
    }

    setIsDownloading(true);
    try {
      const { blob, filename } = await analyticsApi.downloadExcel({
        from: filters.from,
        to: filters.to,
        departmentId: selectedDepartmentId || undefined,
        agentId: selectedAgentId || undefined,
        sections: activeSections,
      });

      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);

      toast.success(`Excel generado: ${filename}`);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "No se pudo descargar el reporte Excel.";
      toast.error(msg);
    } finally {
      setIsDownloading(false);
    }
  };

  const sectionCards: Array<{
    key: AnalyticsExportSection;
    title: string;
    description: string;
  }> = [
    {
      key: "summary",
      title: "1. Resumen Ejecutivo y Departamentos",
      description: "KPIs macro, comparativa de áreas y distribución por proceso.",
    },
    {
      key: "agents",
      title: "2. Rendimiento de Agentes",
      description: `Intervenidos, resueltos, transferidos, clientes únicos y último caso (${
        loadingEstimate ? "..." : `${estimate?.agentsCount ?? agents.length} agentes`
      }).`,
    },
    {
      key: "cases",
      title: "3. Detalle de Casos Atendidos",
      description: `1 fila por caso con agente de cierre y cadena multi-agente (${
        loadingEstimate
          ? "calculando..."
          : `${(estimate?.totalCases ?? 0).toLocaleString("es-EC")} casos estimados`
      }).`,
    },
    {
      key: "customers",
      title: "4. Listado de Clientes Atendidos",
      description: `1 fila por cliente único consolidando todos los agentes (${
        loadingEstimate
          ? "calculando..."
          : `${(estimate?.uniqueCustomers ?? 0).toLocaleString("es-EC")} clientes únicos`
      }).`,
    },
    {
      key: "sessions",
      title: "5. Asistencia y Sesiones",
      description: `Ingresos, tiempo en el sistema, conexión, auto-asignación y cierres por inactividad (${
        loadingEstimate
          ? "calculando..."
          : `${(estimate?.sessionsCount ?? 0).toLocaleString("es-EC")} sesiones`
      }).`,
    },
  ];

  const content = (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="analytics-export-modal-title"
        className="w-full max-w-6xl rounded-2xl bg-card border border-border shadow-2xl overflow-hidden flex flex-col h-[88vh] max-h-[92vh]"
      >
        <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 grid place-items-center shrink-0">
              <FileSpreadsheet className="size-4.5" />
            </div>
            <div>
              <h2 id="analytics-export-modal-title" className="text-sm font-bold text-foreground">
                Exportar Analíticas a Excel (.xlsx)
              </h2>
              <p className="text-xs text-muted-foreground">
                Área: <span className="font-semibold text-foreground">{areaLabel}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex lg:hidden items-center rounded-xl border border-border bg-muted/40 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setMobileView("config")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                  mobileView === "config"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground"
                }`}
              >
                <SlidersHorizontal className="size-3" />
                <span>Configurar</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileView("preview")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                  mobileView === "preview"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground"
                }`}
              >
                <Eye className="size-3" />
                <span>Vista previa</span>
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
              aria-label="Cerrar selector de exportación"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          <div
            className={`${
              mobileView === "config" ? "flex" : "hidden"
            } lg:flex flex-col lg:w-[370px] shrink-0 min-h-0 overflow-y-auto p-4 space-y-4 text-xs lg:border-r border-border`}
          >
            {/* Presets rápidos */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => applyPreset("executive")}
                className={`px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                  !includesHeavy
                    ? "border-primary bg-primary/10 text-foreground font-bold"
                    : "border-border bg-background hover:bg-muted text-muted-foreground font-semibold"
                }`}
              >
                <div>Solo Ejecutivo</div>
                <div className="text-[11px] font-normal opacity-80">Resumen + Agentes</div>
              </button>
              <button
                type="button"
                onClick={() => applyPreset("full")}
                className={`px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                  sections.summary &&
                  sections.agents &&
                  sections.cases &&
                  sections.customers &&
                  sections.sessions
                    ? "border-primary bg-primary/10 text-foreground font-bold"
                    : "border-border bg-background hover:bg-muted text-muted-foreground font-semibold"
                }`}
              >
                <div>Reporte Completo</div>
                <div className="text-[11px] font-normal opacity-80">Las 5 hojas (streaming)</div>
              </button>
            </div>

            {/* Filtros de Departamento y Agente */}
            {(activeDepartments.length > 0 || agents.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                {activeDepartments.length > 0 && (
                  <div className="space-y-1">
                    <label
                      htmlFor="export-department-select"
                      className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
                    >
                      Departamento
                    </label>
                    <select
                      id="export-department-select"
                      value={selectedDepartmentId}
                      onChange={(e) => {
                        const nextDeptId = e.target.value;
                        setSelectedDepartmentId(nextDeptId);
                        if (
                          selectedAgentId &&
                          nextDeptId &&
                          agents.some(
                            (a) =>
                              a.agentId === selectedAgentId && a.primaryDepartmentId !== nextDeptId,
                          )
                        ) {
                          setSelectedAgentId("");
                        }
                      }}
                      className="w-full px-3 py-1.5 rounded-xl border border-border bg-background text-foreground text-xs font-medium cursor-pointer"
                    >
                      {allowGlobalScope && <option value="">Toda la empresa (Global)</option>}
                      {activeDepartments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {agents.length > 0 && (
                  <div className="space-y-1">
                    <label
                      htmlFor="export-agent-select"
                      className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
                    >
                      Agente (opcional)
                    </label>
                    <select
                      id="export-agent-select"
                      value={selectedAgentId}
                      onChange={(e) => setSelectedAgentId(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-border bg-background text-foreground text-xs font-medium cursor-pointer"
                    >
                      <option value="">Todos los agentes</option>
                      {selectableAgents.map((a) => (
                        <option key={a.agentId} value={a.agentId}>
                          {a.agentName} ({a.primaryDepartmentName ?? "Sin área"})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* Checkboxes de hojas */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Hojas a incluir en el libro
              </p>

              {sectionCards.map((card) => {
                const isChecked = sections[card.key];
                const isViewing = isChecked && focusedSheet === card.key;
                return (
                  <div
                    key={card.key}
                    className={`flex items-start gap-2.5 p-2.5 rounded-xl border transition-colors ${
                      isViewing
                        ? "border-primary/60 bg-primary/5"
                        : "border-border bg-background/70 hover:bg-muted/40"
                    }`}
                  >
                    <label className="flex items-start gap-2.5 flex-1 min-w-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSection(card.key)}
                        className="mt-0.5 accent-primary"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground">{card.title}</p>
                        <p className="text-[11px] text-muted-foreground">{card.description}</p>
                      </div>
                    </label>
                    {isChecked && (
                      <button
                        type="button"
                        onClick={() => focusSheet(card.key)}
                        aria-label={`Ver vista previa de ${card.title}`}
                        className={`shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                          isViewing
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <Eye className="size-3" />
                        <span>{isViewing ? "Viendo" : "Ver"}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Alerta si supera tope */}
            {includesHeavy && estimate?.exceedsLimit && (
              <div className="p-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 flex items-start gap-2">
                <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                <p className="text-[11px]">
                  El rango supera el tope de {estimate.maxRowsPerSheet.toLocaleString("es-EC")}{" "}
                  filas por hoja. Se exportarán las más recientes; reduce el rango de fechas para
                  descargar el resto.
                </p>
              </div>
            )}

            {/* Barra resumen */}
            <div className="p-2.5 rounded-xl bg-muted/50 border border-border flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-emerald-500" />
                {activeSections.length} {activeSections.length === 1 ? "hoja" : "hojas"}{" "}
                seleccionadas
              </span>
              <span className="font-semibold text-foreground">
                {includesHeavy ? "Streaming servidor" : "Descarga rápida"}
              </span>
            </div>
          </div>

          <div
            className={`${
              mobileView === "preview" ? "flex" : "hidden"
            } lg:flex flex-1 min-w-0 min-h-0 flex-col bg-muted/10`}
          >
            <AnalyticsExcelPreviewPanel
              sections={activeSections}
              filters={{
                ...filters,
                departmentId: selectedDepartmentId || undefined,
              }}
              agentId={selectedAgentId || undefined}
              areaLabel={areaLabel}
              activeSheet={focusedSheet}
              onActiveSheetChange={setFocusedSheet}
            />
          </div>
        </div>

        <div className="px-4 py-3 border-t border-border flex flex-wrap items-center justify-between gap-2 bg-muted/20 shrink-0">
          <span className="text-[11px] text-muted-foreground hidden sm:inline">
            La vista previa derecha se actualiza automáticamente al cambiar filtros u hojas.
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={isDownloading}
              className="px-3.5 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground cursor-pointer disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => void handleDownload()}
              disabled={isDownloading || activeSections.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {isDownloading ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Generando Excel...</span>
                </>
              ) : (
                <>
                  <FileSpreadsheet className="size-3.5" />
                  <span>Descargar Excel</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(content, document.body) : content;
}
