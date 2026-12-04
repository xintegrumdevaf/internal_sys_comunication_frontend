import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AttendedCustomersTable } from "./AttendedCustomersTable";
import { analyticsApi } from "../infrastructure/analytics.api";

describe("AttendedCustomersTable", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("muestra 1 fila por cliente único con badge multi-agente y despliega el historial al hacer clic", async () => {
    vi.spyOn(analyticsApi, "listCustomers").mockResolvedValue({
      total: 1,
      page: 1,
      pageSize: 25,
      items: [
        {
          customerKey: "cust-1",
          customerId: "cust-1",
          customerName: "Tamay Jacho Byron",
          waPhone: "+593998933690",
          nationalId: "1720941120",
          departmentNames: ["Facturación"],
          totalCases: 2,
          completedCases: 2,
          activeCases: 0,
          lastCaseAt: "2026-11-23T15:00:00.000Z",
          lastCaseStatus: "COMPLETED",
          lastCaseWorkflowType: "BILLING_BALANCE",
          lastCaseReason: "Acuerdo de pago",
          lastConversationId: "conv-1",
          lastAgentId: "ag-2",
          lastAgentName: "Carlos Andrés Mena",
          participatingAgents: [
            { agentId: "ag-1", agentName: "María Fernanda Torres", casesCount: 1 },
            { agentId: "ag-2", agentName: "Carlos Andrés Mena", casesCount: 1 },
          ],
          distinctAgentsCount: 2,
          recentCases: [
            {
              caseId: "case-1",
              conversationId: "conv-1",
              createdAt: "2026-11-23T15:00:00.000Z",
              status: "COMPLETED",
              workflowType: "BILLING_BALANCE",
              reason: "Acuerdo de pago",
              departmentName: "Facturación",
              ownerAgentName: "Carlos Andrés Mena",
              participatingAgents: ["María Fernanda Torres", "Carlos Andrés Mena"],
            },
          ],
        },
      ],
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <AttendedCustomersTable
          filters={{
            from: "2026-10-24T00:00:00.000Z",
            to: "2026-11-23T23:59:59.000Z",
          }}
          agents={[]}
        />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Tamay Jacho Byron")).toBeInTheDocument();
    });

    expect(screen.getByText(/Multi-agente \(2\)/i)).toBeInTheDocument();
    expect(
      screen.getByText(/María Fernanda Torres \(1\), Carlos Andrés Mena \(1\)/i),
    ).toBeInTheDocument();

    // Expandir historial consolidado
    fireEvent.click(screen.getByText("Tamay Jacho Byron"));
    expect(
      screen.getByText(/Últimos casos de Tamay Jacho Byron en el período/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/María Fernanda Torres → Carlos Andrés Mena/i)).toBeInTheDocument();
  });
});
