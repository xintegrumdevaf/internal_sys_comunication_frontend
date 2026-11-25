import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RealtimeEvent } from "@/modules/realtime/domain/realtime-event";

let listener: ((event: RealtimeEvent) => void) | null = null;

vi.mock("@/modules/realtime/infrastructure/realtime-bus", () => ({
  subscribeRealtimeEvents: (cb: (event: RealtimeEvent) => void) => {
    listener = cb;
    return () => {
      listener = null;
    };
  },
}));

describe("notifications.state", () => {
  beforeEach(() => {
    vi.resetModules();
    listener = null;
  });

  afterEach(() => {
    listener = null;
  });

  it("deduplicates repeated HUMAN_ASSIGNED events for the same case and keeps customer info", async () => {
    const state = await import("./notifications.state");
    state.wireNotifications("agent-1");

    listener?.({
      type: "HUMAN_ASSIGNED",
      caseId: "case-1",
      agentUserId: "agent-1",
      conversationId: "conv-1",
      customerName: "Mercedes",
      customerPhone: "593983946140",
    });

    // Simulate a follow-up event for the same case missing customer fields
    listener?.({
      type: "HUMAN_ASSIGNED",
      caseId: "case-1",
      agentUserId: "agent-1",
    });

    const items = state.getNotificationsSnapshot();
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      kind: "HUMAN_ASSIGNED",
      caseId: "case-1",
      conversationId: "conv-1",
      customerName: "Mercedes",
      customerPhone: "593983946140",
      isMine: true,
    });
  });

  it("ignores empty foreign HUMAN_ASSIGNED events without customer or conversation context", async () => {
    const state = await import("./notifications.state");
    state.wireNotifications("admin-1");

    listener?.({
      type: "HUMAN_ASSIGNED",
      caseId: "case-2",
      agentUserId: "other-agent",
    });

    expect(state.getNotificationsSnapshot()).toHaveLength(0);
  });
});
