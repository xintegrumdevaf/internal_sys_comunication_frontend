import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AnalyticsExportModal } from "./AnalyticsExportModal";
import { analyticsApi } from "../infrastructure/analytics.api";

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe("AnalyticsExportModal", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("permite seleccionar presets y llama a downloadExcel con las secciones elegidas", async () => {
    const estimateSpy = vi.spyOn(analyticsApi, "getExportEstimate").mockResolvedValue({
      totalCases: 1840,
      uniqueCustomers: 1290,
      agentsCount: 3,
      departmentsCount: 1,
      maxRowsPerSheet: 25000,
      exceedsLimit: false,
    });

    const downloadSpy = vi.spyOn(analyticsApi, "downloadExcel").mockResolvedValue({
      blob: new Blob(["mock"]),
      filename: "reporte_analitica_facturacion_2026-11-23.xlsx",
    });

    const createObjectURLSpy = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:http://localhost/test");
    const revokeSpy = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

    const onClose = vi.fn();
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <AnalyticsExportModal
          isOpen={true}
          onClose={onClose}
          filters={{
            from: "2026-10-24T00:00:00.000Z",
            to: "2026-11-23T23:59:59.000Z",
          }}
          departments={[
            {
              id: "dept-facturacion",
              name: "Facturación",
              slug: "cartera",
              visibility: "shared",
              active: true,
            },
            {
              id: "dept-soporte",
              name: "Soporte Técnico",
              slug: "support",
              visibility: "shared",
              active: true,
            },
          ]}
          agents={[]}
        />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(estimateSpy).toHaveBeenCalled();
    });

    // Cambiar departamento directamente desde el selector del modal
    fireEvent.change(screen.getByLabelText("Departamento"), {
      target: { value: "dept-facturacion" },
    });

    // Cambiar al preset completo (las 5 hojas)
    fireEvent.click(screen.getByText("Reporte Completo"));
    expect(screen.getByText(/5 hojas seleccionadas/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Descargar Excel/i }));

    await waitFor(() => {
      expect(downloadSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          departmentId: "dept-facturacion",
          sections: ["summary", "agents", "cases", "customers", "sessions"],
        }),
      );
    });

    expect(createObjectURLSpy).toHaveBeenCalled();
    expect(revokeSpy).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it("abre la vista previa en vivo por hojas con los filtros seleccionados", async () => {
    vi.spyOn(analyticsApi, "getExportEstimate").mockResolvedValue({
      totalCases: 28,
      uniqueCustomers: 21,
      agentsCount: 2,
      departmentsCount: 1,
      maxRowsPerSheet: 25000,
      exceedsLimit: false,
    });

    const overviewSpy = vi.spyOn(analyticsApi, "getOverview").mockResolvedValue({
      totalCases: 28,
      activeCases: 4,
      completedCases: 24,
      botContainmentRate: 35.7,
      avgResolutionTimeMinutes: 18.4,
      avgQueueWaitTimeSeconds: 42,
      escalationRate: 64.3,
      escalatedCases: 2,
      unassignedCases: 1,
      unattendedCases: 1,
    });

    const deptsSpy = vi.spyOn(analyticsApi, "getDepartmentsSummary").mockResolvedValue([
      {
        departmentId: "dept-facturacion",
        departmentName: "Facturación",
        totalCases: 28,
        activeCases: 4,
        completedCases: 24,
        botContainmentRate: 35.7,
        escalationRate: 64.3,
        unassignedCases: 1,
        uniqueCustomersCount: 21,
        totalAgentsCount: 2,
        onShiftAgentsCount: 1,
        maxCapacity: 10,
        saturationPct: 40,
      },
    ]);

    const distSpy = vi.spyOn(analyticsApi, "getCasesDistribution").mockResolvedValue({
      totalCases: 28,
      byWorkflow: [{ workflowType: "BILLING_INQUIRY", count: 28, percentage: 100 }],
      byFinalStatus: [{ status: "COMPLETED", count: 24, percentage: 85.7 }],
      topEscalationReasons: [],
    });

    const aiSpy = vi.spyOn(analyticsApi, "getAIEfficiency").mockResolvedValue({
      overallContainmentRate: 35.7,
      botCompletedCases: 10,
      humanEscalatedCases: 18,
      funnelDropOff: [],
      unclearTriageCount: 0,
    });

    const mockAgent = {
      agentId: "agent-1",
      agentName: "Lucía Herrera",
      primaryDepartmentId: "dept-facturacion",
      primaryDepartmentName: "Facturación",
      role: "agent" as const,
      autoAssignEnabled: true,
      activeCasesNow: 2,
      maxCapacityThreshold: 5,
      casesAssigned: 12,
      casesTouched: 14,
      casesCompleted: 11,
      casesResolved: 11,
      casesTransferred: 1,
      uniqueCustomersCount: 10,
      lastCaseAt: "2026-11-23T14:00:00.000Z",
      avgFirstResponseTimeMs: 45000,
      avgHandlingTimeMinutes: 15.2,
      fcrRatePercentage: 91.7,
      avgCordialityScore: 4.8,
      criticalAlertsCount: 0,
      openCoachingNotesCount: 0,
      unattendedActiveCases: 0,
    };

    const agentsSpy = vi.spyOn(analyticsApi, "getAgentsPerformance").mockResolvedValue([mockAgent]);

    const casesSpy = vi.spyOn(analyticsApi, "listCases").mockResolvedValue({
      items: [
        {
          caseId: "case-1",
          conversationId: "conv-1",
          createdAt: "2026-11-23T13:15:00.000Z",
          updatedAt: "2026-11-23T13:30:00.000Z",
          closedAt: "2026-11-23T13:30:00.000Z",
          status: "COMPLETED",
          workflowType: "BILLING_INQUIRY",
          reason: null,
          departmentId: "dept-facturacion",
          departmentName: "Facturación",
          customerKey: "+593999000111",
          customerId: "cust-1",
          customerName: "Carlos Mendoza",
          waPhone: "+593999000111",
          nationalId: "1718192021",
          attentionMode: "AI_AND_HUMAN",
          ownerAgentId: "agent-1",
          ownerAgentName: "Lucía Herrera",
          closedByAgentId: "agent-1",
          closedByAgentName: "Lucía Herrera",
          participatingAgents: [{ agentId: "agent-1", agentName: "Lucía Herrera" }],
          handoffCount: 0,
        },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    });

    vi.spyOn(analyticsApi, "listCustomers").mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 20,
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <AnalyticsExportModal
          isOpen={true}
          onClose={vi.fn()}
          filters={{
            from: "2026-10-24T00:00:00.000Z",
            to: "2026-11-23T23:59:59.000Z",
          }}
          departments={[
            {
              id: "dept-facturacion",
              name: "Facturación",
              slug: "cartera",
              visibility: "shared",
              active: true,
            },
          ]}
          agents={[mockAgent]}
        />
      </QueryClientProvider>,
    );

    // El panel lateral derecho aparece abierto desde el inicio
    expect(screen.getByRole("button", { name: "1. Resumen Ejecutivo" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "2. Rendimiento Asesores" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Departamento"), {
      target: { value: "dept-facturacion" },
    });

    await waitFor(() => {
      expect(overviewSpy).toHaveBeenCalledWith(
        expect.objectContaining({ departmentId: "dept-facturacion" }),
      );
      expect(deptsSpy).toHaveBeenCalledWith(
        expect.objectContaining({ departmentId: "dept-facturacion" }),
      );
      expect(distSpy).toHaveBeenCalled();
      expect(aiSpy).toHaveBeenCalled();
      expect(agentsSpy).toHaveBeenCalledWith(
        expect.objectContaining({ departmentId: "dept-facturacion" }),
      );
    });

    // Tildar la hoja 3 agrega su pestaña dinámicamente y muestra sus filas reales
    fireEvent.click(screen.getByRole("checkbox", { name: /3\. Detalle de Casos Atendidos/i }));

    await waitFor(() => {
      expect(casesSpy).toHaveBeenCalledWith(
        expect.objectContaining({ departmentId: "dept-facturacion", page: 1, pageSize: 20 }),
      );
    });

    expect(screen.getByRole("button", { name: "3. Detalle de Casos" })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole("cell", { name: "Carlos Mendoza" })).toBeInTheDocument();
    });

    // Cambiar rápidamente con el botón "Ver" desde el panel izquierdo
    fireEvent.click(
      screen.getByRole("button", { name: /Ver vista previa de 2\. Rendimiento de Agentes/i }),
    );

    await waitFor(() => {
      expect(screen.getByRole("cell", { name: "Lucía Herrera" })).toBeInTheDocument();
    });
  });

  it("mantiene el departamento seleccionado aunque el padre re-renderice con una nueva referencia de departments", async () => {
    vi.spyOn(analyticsApi, "getExportEstimate").mockResolvedValue({
      totalCases: 28,
      uniqueCustomers: 21,
      agentsCount: 2,
      departmentsCount: 2,
      maxRowsPerSheet: 50000,
      exceedsLimit: false,
    });
    vi.spyOn(analyticsApi, "getOverview").mockResolvedValue({
      totalCases: 28,
      activeCases: 2,
      completedCases: 26,
      botContainmentRate: 50,
      avgResolutionTimeMinutes: 10,
      avgQueueWaitTimeSeconds: 20,
      escalationRate: 50,
    });
    vi.spyOn(analyticsApi, "getDepartmentsSummary").mockResolvedValue([]);
    vi.spyOn(analyticsApi, "getCasesDistribution").mockResolvedValue({
      totalCases: 28,
      byWorkflow: [],
      byFinalStatus: [],
      topEscalationReasons: [],
    });
    vi.spyOn(analyticsApi, "getAIEfficiency").mockResolvedValue({
      overallContainmentRate: 50,
      botCompletedCases: 14,
      humanEscalatedCases: 14,
      funnelDropOff: [],
      unclearTriageCount: 0,
    });
    vi.spyOn(analyticsApi, "getAgentsPerformance").mockResolvedValue([]);

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const initialDepts = [
      {
        id: "dept-facturacion",
        name: "Facturación",
        slug: "billing",
        visibility: "shared" as const,
        active: true,
      },
      {
        id: "dept-soporte",
        name: "Soporte",
        slug: "support",
        visibility: "shared" as const,
        active: true,
      },
    ];

    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <AnalyticsExportModal
          isOpen
          onClose={vi.fn()}
          filters={{ from: "2026-04-01T00:00:00Z", to: "2026-04-07T23:59:59Z" }}
          departments={initialDepts}
          allowGlobalScope
          agents={[]}
        />
      </QueryClientProvider>,
    );

    const select = screen.getByLabelText("Departamento") as HTMLSelectElement;
    fireEvent.change(select, { target: { value: "dept-facturacion" } });
    expect(select.value).toBe("dept-facturacion");

    // Simular re-render del padre con un nuevo arreglo departments (p.ej. tras refetch en background)
    rerender(
      <QueryClientProvider client={queryClient}>
        <AnalyticsExportModal
          isOpen
          onClose={vi.fn()}
          filters={{ from: "2026-04-01T00:00:00Z", to: "2026-04-07T23:59:59Z" }}
          departments={[...initialDepts]}
          allowGlobalScope
          agents={[]}
        />
      </QueryClientProvider>,
    );

    expect((screen.getByLabelText("Departamento") as HTMLSelectElement).value).toBe(
      "dept-facturacion",
    );
  });
});
