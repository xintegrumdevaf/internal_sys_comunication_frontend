import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { DEFAULT_SLA_CONFIG } from "@/modules/sla/domain/sla-config";
import type { ConversationDto } from "@/modules/conversations/domain/conversation";
import { ConversationListItem } from "./ConversationListItem";

describe("ConversationListItem", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("en conversación resuelta sin activeCaseId muestra 'Cerró: ...' y no 'HUMANO:' aunque exista activeCase huérfano", () => {
    const conv: ConversationDto = {
      id: "conv-resolved-1",
      waPhone: "593997922633",
      customerId: null,
      waProfileName: "MALLA SARANGO VIRGILIO OLEGARIO",
      activeCaseId: null,
      status: "resolved",
      lastActivityAt: "2026-11-21T18:18:00.000Z",
      createdAt: "2026-11-21T16:00:00.000Z",
      updatedAt: "2026-11-21T18:18:00.000Z",
      unreadCount: 0,
      activeCase: {
        id: "orphan-case-1",
        status: "HUMAN_ACTIVE",
        departmentId: "dept-soporte",
        assignedAgentId: "agent-erick",
        assignedAgentName: "Erick Collaguazo",
        automationEnabled: false,
      },
      lastAttendedBy: {
        agentId: "agent-erick",
        agentName: "Erick Collaguazo",
      },
      lastMessagePreview: {
        body: "🔒 Caso completado por Erick Collaguazo • Motivo: Resuelto",
        author: "system",
        direction: "outbound",
        createdAt: "2026-11-21T18:18:00.000Z",
      },
    };

    render(
      <ConversationListItem
        conversation={conv}
        active={false}
        onSelect={vi.fn()}
        slaConfig={DEFAULT_SLA_CONFIG}
        session={null}
        directory={[]}
        departments={[
          {
            id: "dept-soporte",
            name: "Soporte Técnico",
            slug: "soporte",
            visibility: "shared",
            active: true,
          },
        ]}
      />,
    );

    expect(screen.getByText(/Cerró: Erick Collaguazo/i)).toBeInTheDocument();
    expect(screen.queryByText(/Humano: Erick Collaguazo/i)).not.toBeInTheDocument();
  });
});
