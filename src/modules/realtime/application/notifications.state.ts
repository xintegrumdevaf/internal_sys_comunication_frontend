import { subscribeRealtimeEvents } from "@/modules/realtime/infrastructure/realtime-bus";
import type { UiNotification } from "@/modules/realtime/domain/notification";

const MAX_NOTIFICATIONS = 30;
let notifications: UiNotification[] = [];
const listeners = new Set<() => void>();
let wiredForUserId: string | null = null;
let unwireEvents: (() => void) | null = null;

function notify() {
  listeners.forEach((l) => l());
}

const DEDUP_WINDOW_MS = 60_000;

function mergeNotification(existing: UiNotification, incoming: UiNotification): UiNotification {
  return {
    ...existing,
    ...incoming,
    conversationId: incoming.conversationId ?? existing.conversationId,
    departmentId: incoming.departmentId ?? existing.departmentId,
    departmentName: incoming.departmentName ?? existing.departmentName,
    customerName: incoming.customerName ?? existing.customerName,
    customerPhone: incoming.customerPhone ?? existing.customerPhone,
    reason: incoming.reason ?? existing.reason,
    scheduleTag: incoming.scheduleTag ?? existing.scheduleTag,
    reminderReason: incoming.reminderReason ?? existing.reminderReason,
    waitMinutes: incoming.waitMinutes ?? existing.waitMinutes,
    isMine: incoming.isMine ?? existing.isMine,
    read: false,
  };
}

function push(n: UiNotification) {
  const incomingTime = Date.parse(n.createdAt) || Date.now();
  const duplicateIndex = notifications.findIndex((existing) => {
    if (existing.kind !== n.kind || existing.caseId !== n.caseId) return false;
    const existingTime = Date.parse(existing.createdAt) || 0;
    return Math.abs(incomingTime - existingTime) <= DEDUP_WINDOW_MS;
  });

  if (duplicateIndex >= 0) {
    const merged = mergeNotification(notifications[duplicateIndex], n);
    const remaining = notifications.filter((_, idx) => idx !== duplicateIndex);
    notifications = [merged, ...remaining].slice(0, MAX_NOTIFICATIONS);
  } else {
    notifications = [n, ...notifications].slice(0, MAX_NOTIFICATIONS);
  }
  notify();
}

/** Reconecta el listener de eventos cada vez que cambia el agente en sesión. */
export function wireNotifications(userId: string | null): void {
  if (userId === wiredForUserId) return;
  unwireEvents?.();
  unwireEvents = null;
  wiredForUserId = userId;
  notifications = [];
  notify();

  if (!userId) return;

  unwireEvents = subscribeRealtimeEvents((event) => {
    if (event.type === "CASE_ESCALATED") {
      push({
        id: `esc-${event.caseId}-${event.at}`,
        kind: "CASE_ESCALATED",
        caseId: event.caseId,
        conversationId: event.conversationId,
        departmentId: event.departmentId,
        customerName: event.customerName,
        customerPhone: event.customerPhone,
        reason: event.reason,
        createdAt: event.at,
        read: false,
      });
    } else if (event.type === "HUMAN_ASSIGNED") {
      const isMine = event.agentUserId === userId;
      const hasCustomerContext = Boolean(
        event.customerName || event.customerPhone || event.conversationId,
      );
      if (!isMine && !hasCustomerContext) {
        return;
      }
      push({
        id: `asg-${event.caseId}-${Date.now()}`,
        kind: "HUMAN_ASSIGNED",
        caseId: event.caseId,
        conversationId: event.conversationId,
        customerName: event.customerName,
        customerPhone: event.customerPhone,
        isMine,
        createdAt: new Date().toISOString(),
        read: false,
      });
    } else if (event.type === "CASE_SCHEDULED_REMINDER") {
      push({
        id: `rem-${event.caseId}-${Date.now()}`,
        kind: "CASE_SCHEDULED_REMINDER",
        caseId: event.caseId,
        conversationId: event.conversationId,
        departmentId: event.departmentId,
        scheduleTag: event.scheduleTag,
        reminderReason: event.reminderReason,
        scheduledAt: event.scheduledAt,
        isMine: Boolean(event.assignedAgentId && event.assignedAgentId === userId),
        createdAt: new Date().toISOString(),
        read: false,
      });
    } else if (event.type === "UNASSIGNED_SLA_BREACH") {
      push({
        id: `sla-${event.caseId}-${Date.now()}`,
        kind: "UNASSIGNED_SLA_BREACH",
        caseId: event.caseId,
        conversationId: event.conversationId,
        departmentId: event.departmentId,
        departmentName: event.departmentName,
        customerName: event.customerName,
        customerPhone: event.customerPhone,
        waitMinutes: event.waitMinutes,
        createdAt: new Date().toISOString(),
        read: false,
      });
    }
  });
}

export function getNotificationsSnapshot(): UiNotification[] {
  return notifications;
}

export function subscribeNotifications(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function markAllNotificationsRead(): void {
  notifications = notifications.map((n) => ({ ...n, read: true }));
  notify();
}
