import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DepartmentsTable } from "./DepartmentsTable";
import type { Department } from "@/modules/identity/domain/department";

describe("DepartmentsTable", () => {
  afterEach(() => {
    cleanup();
  });

  it("muestra la cantidad real de casos de Facturación desde d.cases sin pisarla con mocks", () => {
    const fakeCases = Array.from({ length: 282 }, (_, i) => ({
      id: `case-${i}`,
      label: `Motivo ${i}`,
      description: "Desc",
      handlingMode: "ai_assisted" as const,
      workflowType: "GENERAL_INQUIRY",
      active: true,
    }));

    const billingDept: Department = {
      id: "dept-billing",
      name: "Facturación",
      slug: "Cartera",
      description: "Cobros y pagos",
      active: true,
      visibility: "shared",
      maxConcurrentCases: 10,
      aiWaitingRescueMinutes: 15,
      cases: fakeCases,
    };

    render(
      <DepartmentsTable
        departments={[billingDept]}
        casesCache={{}}
        busy={false}
        selectedDeptId={null}
        onViewCases={vi.fn()}
        onEdit={vi.fn()}
        onToggleActive={vi.fn()}
      />,
    );

    expect(screen.getByText("282 casos")).toBeInTheDocument();
  });
});
