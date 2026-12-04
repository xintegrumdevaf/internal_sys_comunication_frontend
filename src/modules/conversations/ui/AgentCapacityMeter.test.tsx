import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentCapacityMeter } from "./AgentCapacityMeter";
import { computeAgentCapacityBreakdown } from "@/modules/conversations/domain/agent-capacity";
import type { ConversationDto } from "@/modules/conversations/domain/conversation";
import type { DepartmentDto } from "@/modules/identity/domain/department";

vi.mock("@/modules/conversations/infrastructure/conversation.gateway", () => ({
  listConversations: vi.fn().mockResolvedValue([]),
}));

vi.mock("@/modules/realtime/infrastructure/realtime-bus", () => ({
  subscribeRealtimeEvents: vi.fn(() => () => {}),
}));

const depts: DepartmentDto[] = [
  {
    id: "dept-1",
    name: "Facturación",
    slug: "billing",
    active: true,
    visibility: "shared",
    maxConcurrentCases: 10,
  },
  {
    id: "dept-2",
    name: "Soporte",
    slug: "support",
    active: true,
    visibility: "shared",
    maxConcurrentCases: 6,
  },
];

function makeConv(
  overrides: Partial<ConversationDto> & {
    caseOverrides?: Partial<NonNullable<ConversationDto["activeCase"]>>;
  },
): ConversationDto {
  const { caseOverrides, ...rest } = overrides;
  return {
    id: `conv-${Math.random()}`,
    waPhone: "+593990000001",
    customerId: null,
    customerName: "Cliente",
    waProfileName: null,
    status: "open",
    activeCaseId: "case-1",
    activeCase: {
      id: "case-1",
      status: "HUMAN_ACTIVE",
      departmentId: "dept-1",
      assignedAgentId: "agent-1",
      automationEnabled: false,
      ...caseOverrides,
    },
    unreadCount: 0,
    lastMessagePreview: null,
    lastActivityAt: "2026-11-30T15:00:00Z",
    createdAt: "2026-11-30T14:00:00Z",
    updatedAt: "2026-11-30T15:00:00Z",
    ...rest,
  };
}

describe("computeAgentCapacityBreakdown & AgentCapacityMeter", () => {
  afterEach(() => {
    cleanup();
  });

  it("cuenta solo HUMAN_ACTIVE abiertos sin scheduledAt y libera el cupo al resolver/cerrar/espera", () => {
    const convs: ConversationDto[] = [
      makeConv({ id: "c1" }),
      makeConv({ id: "c2" }),
      makeConv({ id: "c3", status: "resolved" }),
      makeConv({ id: "c4", status: "closed" }),
      makeConv({
        id: "c5",
        caseOverrides: {
          scheduledAt: "2026-12-01T10:00:00Z",
        },
      }),
      makeConv({ id: "c6", caseOverrides: { assignedAgentId: "agent-2" } }),
    ];

    const res = computeAgentCapacityBreakdown({
      agentId: "agent-1",
      conversations: convs,
      departments: depts,
      primaryDepartmentId: "dept-1",
      activeDepartmentIds: ["dept-1"],
    });

    expect(res.totalActive).toBe(2);
    expect(res.totalCapacity).toBe(10);
    expect(res.freeSlots).toBe(8);
  });

  it("renderiza el medidor visual con cupos ocupados y libres en tiempo real", () => {
    const convs = [makeConv({ id: "c1" }), makeConv({ id: "c2" }), makeConv({ id: "c3" })];

    render(
      <AgentCapacityMeter
        agentId="agent-1"
        primaryDepartmentId="dept-1"
        activeDepartmentIds={["dept-1"]}
        departments={depts}
        inboxConversations={convs}
        isFilteredOrNonOpenTab={false}
      />,
    );

    expect(screen.getByText("Mi cupo")).toBeInTheDocument();
    expect(screen.getByText("3/10")).toBeInTheDocument();
    const progress = screen.getByRole("progressbar");
    expect(progress).toHaveAttribute("aria-valuenow", "3");
    expect(progress).toHaveAttribute("aria-valuemax", "10");
    expect(
      screen.getByLabelText(/Mi cupo activo · Facturación: 3 de 10 \(7 libres\)/),
    ).toBeInTheDocument();
  });
});
