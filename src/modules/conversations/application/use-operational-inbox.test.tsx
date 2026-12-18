import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useOperationalInbox } from "./use-operational-inbox";
import * as conversationGateway from "@/modules/conversations/infrastructure/conversation.gateway";
import type { ConversationDto } from "@/modules/conversations/domain/conversation";

vi.mock("sonner", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
  },
}));

vi.mock("@/modules/identity/application/use-session", () => ({
  useSession: () => ({
    id: "agent-1",
    name: "Agente Test",
    role: "agent",
    departmentIds: ["dept-1"],
  }),
}));

vi.mock("@/modules/realtime/infrastructure/realtime-bus", () => ({
  subscribeRealtimeEvents: () => () => {},
}));

vi.mock("@/modules/realtime/application/unread.state", () => ({
  setActiveChatId: vi.fn(),
  setUnreadConversations: vi.fn(),
  markConversationRead: vi.fn(),
}));

vi.mock("@/modules/cases/application/use-case-actions", () => ({
  useCaseActions: () => ({
    busy: false,
    claim: vi.fn(),
    assign: vi.fn(),
    reassign: vi.fn(),
    complete: vi.fn(),
    schedule: vi.fn(),
    cancel: vi.fn(),
    transfer: vi.fn(),
    disableAutomation: vi.fn(),
    reactivateAutomation: vi.fn(),
    advance: vi.fn(),
    syncData: vi.fn(),
    syncBalance: vi.fn(),
    diagnose: vi.fn(),
  }),
}));

function makeConversation(
  index: number,
  status: ConversationDto["status"] = "resolved",
): ConversationDto {
  const ts = new Date(Date.UTC(2026, 0, 1, 0, 0, 0) - index * 60_000).toISOString();
  return {
    id: `${status}-${index}`,
    waPhone: `+59399900${String(index).padStart(4, "0")}`,
    customerId: `contact-${index}`,
    activeCaseId: null,
    lastMessagePreview: null,
    waProfileName: `Contacto ${index}`,
    status,
    unreadCount: 0,
    lastActivityAt: ts,
    createdAt: ts,
    updatedAt: ts,
  };
}

describe("useOperationalInbox pagination past 500", () => {
  beforeEach(() => {
    vi.spyOn(conversationGateway, "listMessages").mockResolvedValue([]);
    vi.spyOn(conversationGateway, "listCasesForConversation").mockResolvedValue([]);
    vi.spyOn(conversationGateway, "getConversationAutomation").mockResolvedValue(null);
    vi.spyOn(conversationGateway, "markAsRead").mockResolvedValue();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it("conserva más de 500 conversaciones resueltas tras recargas silenciosas y selección de chat", async () => {
    const allResolved = Array.from({ length: 620 }, (_, i) => makeConversation(i, "resolved"));

    const listSpy = vi
      .spyOn(conversationGateway, "listConversations")
      .mockImplementation(async (filter) => {
        if (filter?.status !== "resolved") return [];
        const offset = filter.offset ?? 0;
        const limit = filter.limit ?? 40;
        return allResolved.slice(offset, offset + limit);
      });

    const { result } = renderHook(() => useOperationalInbox({ status: "all" }));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
    expect(result.current.conversations).toHaveLength(40);

    // Simular scroll paginando hasta 560 conversaciones resueltas (> 500)
    for (let page = 0; page < 13; page++) {
      await act(async () => {
        await result.current.loadMore("resolved");
      });
    }
    expect(result.current.conversations).toHaveLength(560);

    // Seleccionar un chat después de los 500
    act(() => {
      result.current.setSelectedId("resolved-540");
    });

    // Ejecutar recarga silenciosa (como el intervalo de 20s o evento SSE)
    await act(async () => {
      await result.current.reload({ silent: true });
    });

    // Debe solicitar el nuevo límite (560) sin truncar a 500 ni mover el chat seleccionado al inicio
    expect(listSpy).toHaveBeenCalledWith(
      expect.objectContaining({ status: "resolved", limit: 560, offset: 0 }),
      expect.anything(),
    );
    expect(result.current.conversations).toHaveLength(560);
    expect(result.current.conversations[540]?.id).toBe("resolved-540");
  });

  it("preserva la cola paginada >500 en recarga silenciosa aunque el backend tope limit en 500", async () => {
    const allResolved = Array.from({ length: 620 }, (_, i) => makeConversation(i, "resolved"));

    vi.spyOn(conversationGateway, "listConversations").mockImplementation(async (filter) => {
      if (filter?.status !== "resolved") return [];
      const offset = filter.offset ?? 0;
      const limit = Math.min(filter.limit ?? 40, 500);
      return allResolved.slice(offset, offset + limit);
    });

    const { result } = renderHook(() => useOperationalInbox({ status: "all" }));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    for (let page = 0; page < 13; page++) {
      await act(async () => {
        await result.current.loadMore("resolved");
      });
    }
    expect(result.current.conversations).toHaveLength(560);

    act(() => {
      result.current.setSelectedId("resolved-550");
    });

    await act(async () => {
      await result.current.reload({ silent: true });
    });

    expect(result.current.conversations).toHaveLength(560);
    expect(result.current.conversations[550]?.id).toBe("resolved-550");
    expect(result.current.hasMore).toBe(true);
  });

  it("conserva más de 500 conversaciones cerradas tras recargas silenciosas y selección de chat", async () => {
    const allClosed = Array.from({ length: 600 }, (_, i) => makeConversation(i, "closed"));

    const listSpy = vi
      .spyOn(conversationGateway, "listConversations")
      .mockImplementation(async (filter) => {
        if (filter?.status !== "closed") return [];
        const offset = filter.offset ?? 0;
        const limit = filter.limit ?? 20;
        return allClosed.slice(offset, offset + limit);
      });

    const { result } = renderHook(() => useOperationalInbox({ status: "all" }));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
    expect(result.current.conversations).toHaveLength(20);

    // Simular scroll paginando hasta 540 conversaciones cerradas (> 500)
    for (let page = 0; page < 13; page++) {
      await act(async () => {
        await result.current.loadMore("closed");
      });
    }
    expect(result.current.conversations).toHaveLength(540);

    act(() => {
      result.current.setSelectedId("closed-520");
    });

    await act(async () => {
      await result.current.reload({ silent: true });
    });

    expect(listSpy).toHaveBeenCalledWith(
      expect.objectContaining({ status: "closed", limit: 540, offset: 0 }),
      expect.anything(),
    );
    expect(result.current.conversations).toHaveLength(540);
    expect(result.current.conversations[520]?.id).toBe("closed-520");
  });
});
