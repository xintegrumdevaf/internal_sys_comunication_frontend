import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuditLogView } from "./AuditLogView";
import { auditApi } from "@/services/auditApi";
import { toast } from "sonner";

vi.mock("@/modules/identity/application/use-session", () => ({
  useDepartmentsQuery: () => ({
    data: [
      { id: "dept-1", name: "Ventas", active: true },
      { id: "dept-2", name: "Soporte", active: true },
    ],
  }),
}));

vi.mock("@/services/auditApi", () => ({
  auditApi: {
    listEvents: vi.fn(),
    getStats: vi.fn(),
  },
}));

vi.mock("sonner", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
  },
}));

describe("AuditLogView Date Filtering", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auditApi.listEvents).mockResolvedValue({
      data: [],
      nextCursor: null,
    });
    vi.mocked(auditApi.getStats).mockResolvedValue({
      totalEvents: 10,
      byCategory: { security: 5, operational: 3, data_change: 2, system: 0 },
      topActions: [],
      topActors: [],
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("renderiza campos de fecha Desde y Hasta y botón de filtrado", async () => {
    render(<AuditLogView />);

    expect(screen.getByText("Desde:")).toBeInTheDocument();
    expect(screen.getByText("Hasta:")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /filtrar/i })).toBeInTheDocument();

    await waitFor(() => {
      expect(auditApi.listEvents).toHaveBeenCalledTimes(1);
    });
  });

  it("no dispara fetchEvents automáticamente al cambiar Desde antes de filtrar", async () => {
    render(<AuditLogView />);

    await waitFor(() => {
      expect(auditApi.listEvents).toHaveBeenCalledTimes(1);
    });

    const inputs = screen.getAllByDisplayValue("");
    const fromInput = inputs.find((el) => el.getAttribute("type") === "date");
    expect(fromInput).toBeDefined();

    fireEvent.change(fromInput!, { target: { value: "2026-11-11" } });

    // No debe haber disparado una segunda llamada solo por cambiar el input de fecha
    expect(auditApi.listEvents).toHaveBeenCalledTimes(1);
  });

  it("resuelve fechas en ISO y permite filtrar al enviar el formulario", async () => {
    render(<AuditLogView />);

    await waitFor(() => {
      expect(auditApi.listEvents).toHaveBeenCalledTimes(1);
    });

    const fromInput = screen.getByText("Desde:").parentElement?.querySelector("input[type='date']");
    const toInput = screen.getByText("Hasta:").parentElement?.querySelector("input[type='date']");

    expect(fromInput).toBeTruthy();
    expect(toInput).toBeTruthy();

    fireEvent.change(fromInput!, { target: { value: "2026-11-11" } });
    fireEvent.change(toInput!, { target: { value: "2026-11-16" } });

    const filterButton = screen.getByRole("button", { name: /filtrar/i });
    fireEvent.click(filterButton);

    await waitFor(() => {
      expect(auditApi.listEvents).toHaveBeenCalledTimes(2);
      const lastCall = vi.mocked(auditApi.listEvents).mock.calls[1]?.[0];
      expect(lastCall?.from).toBeDefined();
      expect(lastCall?.to).toBeDefined();
      expect(new Date(lastCall!.from!).getTime()).toBeLessThan(new Date(lastCall!.to!).getTime());
    });
  });

  it("muestra error si la fecha Desde es posterior a Hasta y no llama al backend", async () => {
    render(<AuditLogView />);

    await waitFor(() => {
      expect(auditApi.listEvents).toHaveBeenCalledTimes(1);
    });

    const fromInput = screen.getByText("Desde:").parentElement?.querySelector("input[type='date']");
    const toInput = screen.getByText("Hasta:").parentElement?.querySelector("input[type='date']");

    fireEvent.change(fromInput!, { target: { value: "2026-11-20" } });
    fireEvent.change(toInput!, { target: { value: "2026-11-10" } });

    const filterButton = screen.getByRole("button", { name: /filtrar/i });
    fireEvent.click(filterButton);

    expect(toast.error).toHaveBeenCalledWith("La fecha 'Desde' no puede ser posterior a 'Hasta'");
    // No debe haber hecho la segunda llamada
    expect(auditApi.listEvents).toHaveBeenCalledTimes(1);
  });

  it("muestra botón Limpiar cuando hay fechas y limpia el filtro al hacer click", async () => {
    render(<AuditLogView />);

    await waitFor(() => {
      expect(auditApi.listEvents).toHaveBeenCalledTimes(1);
    });

    const fromInput = screen
      .getByText("Desde:")
      .parentElement?.querySelector("input[type='date']") as HTMLInputElement;

    fireEvent.change(fromInput, { target: { value: "2026-11-11" } });

    const clearButton = screen.getByTitle("Limpiar fechas");
    expect(clearButton).toBeInTheDocument();

    fireEvent.click(clearButton);

    expect(fromInput.value).toBe("");
    await waitFor(() => {
      expect(auditApi.listEvents).toHaveBeenCalledTimes(2);
      const lastCall = vi.mocked(auditApi.listEvents).mock.calls[1]?.[0];
      expect(lastCall?.from).toBeUndefined();
      expect(lastCall?.to).toBeUndefined();
    });
  });

  it("muestra explicación legible y detalles resueltos al expandir un evento de auditoría", async () => {
    vi.mocked(auditApi.listEvents).mockResolvedValueOnce({
      data: [
        {
          id: "ev-1",
          action: "CASE_ASSIGNED",
          category: "operational",
          resourceType: "case",
          resourceId: "27d8b1b2-da52-4162-b628-734b7c648281",
          resourceLabel: "Caso de Soporte Técnico · Juan Pérez (+593991234567)",
          summary:
            "Admin Global asignó el caso de Juan Pérez (+593991234567) a Jessica Chicaiza en el área Facturación por transferencia manual.",
          details: [
            {
              label: "Departamento",
              value: "Facturación",
              technicalId: "8a4d15ed-884a-477f-9e64-804a2998ddc9",
            },
            {
              label: "Agente asignado",
              value: "Jessica Chicaiza",
              technicalId: "9f843674-1a74-4080-a027-d5488ae56850",
            },
            {
              label: "Motivo",
              value: "Transferencia manual",
            },
          ],
          actor: {
            id: "1a1e989b-86d6-488a-a7a6-86162422c651",
            name: "Admin Global",
            email: "admin@isp.local",
            role: "admin",
            type: "agent",
          },
          department: { id: "8a4d15ed-884a-477f-9e64-804a2998ddc9", name: "Facturación" },
          metadata: {
            reason: "manual_transfer",
            departmentId: "8a4d15ed-884a-477f-9e64-804a2998ddc9",
            assignedAgentId: "9f843674-1a74-4080-a027-d5488ae56850",
          },
          beforeState: null,
          afterState: null,
          ipAddress: null,
          userAgent: null,
          correlationId: null,
          occurredAt: "2026-11-30T13:52:34.000Z",
        },
      ],
      nextCursor: null,
    });

    render(<AuditLogView />);

    await waitFor(() => {
      expect(screen.getByText("Caso asignado a un agente")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Caso asignado a un agente"));

    expect(screen.getByText("¿Qué ocurrió y por qué?")).toBeInTheDocument();
    expect(screen.getByText("Jessica Chicaiza")).toBeInTheDocument();
    expect(screen.getByText("Transferencia manual")).toBeInTheDocument();
    expect(screen.getByText("Ver metadatos técnicos (JSON)")).toBeInTheDocument();
  });
});
