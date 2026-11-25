import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { NotificationBell } from "./NotificationBell";

const mockNavigate = vi.fn();
const mockMarkAllRead = vi.fn();

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock("@/modules/realtime/application/use-realtime", () => ({
  useRealtimeConnected: () => true,
  useNotifications: () => ({
    unreadCount: 1,
    markAllRead: mockMarkAllRead,
    notifications: [
      {
        id: "esc-1",
        kind: "CASE_ESCALATED",
        caseId: "case-1",
        conversationId: "conv-1",
        customerName: "Mariela Mejia",
        customerPhone: "593995638613",
        reason: "support.service_cancellation",
        createdAt: new Date().toISOString(),
        read: false,
      },
    ],
  }),
  requestDesktopNotificationPermission: vi.fn(),
  sendTestDesktopNotification: vi.fn(),
}));

describe("NotificationBell", () => {
  it("opens notification center, displays translated reason, and closes on Escape or close button", () => {
    render(<NotificationBell />);

    fireEvent.click(screen.getByRole("button", { name: "Notificaciones" }));
    expect(mockMarkAllRead).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("dialog", { name: "Centro de notificaciones" })).toBeInTheDocument();
    expect(screen.getByText("Mariela Mejia")).toBeInTheDocument();
    expect(screen.getByText("Solicitud de cancelación del servicio")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cerrar notificaciones" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Notificaciones" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Notificaciones" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
