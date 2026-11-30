import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuditSessionsTab } from "./AuditSessionsTab";
import { formatSessionDuration } from "@/modules/audit/domain/session-format";
import { auditApi } from "@/services/auditApi";

vi.mock("@/modules/identity/application/use-session", () => ({
  useDepartmentsQuery: () => ({
    data: [{ id: "dept-1", name: "Soporte Técnico", active: true }],
  }),
}));

vi.mock("@/services/auditApi", () => ({
  auditApi: {
    listEvents: vi.fn(),
    getStats: vi.fn(),
    listSessions: vi.fn(),
  },
}));

describe("AuditSessionsTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auditApi.listSessions).mockResolvedValue({
      data: [
        {
          id: "sess-active",
          agent: { id: "a1", name: "Carlos Técnico", email: "carlos@isp.local", role: "agent" },
          department: { id: "dept-1", name: "Soporte Técnico" },
          status: "active",
          loggedInAt: "2026-11-30T12:00:00.000Z",
          lastActivityAt: "2026-11-30T13:30:00.000Z",
          loggedOutAt: null,
          logoutReason: null,
          durationSeconds: 5400,
          ipAddress: "10.0.0.15",
          userAgent: "Chrome",
        },
        {
          id: "sess-closed",
          agent: { id: "a2", name: "Ana Ventas", email: "ana@isp.local", role: "agent" },
          department: null,
          status: "closed",
          loggedInAt: "2026-11-30T08:00:00.000Z",
          lastActivityAt: "2026-11-30T10:00:00.000Z",
          loggedOutAt: "2026-11-30T10:00:00.000Z",
          logoutReason: "inactivity_timeout",
          durationSeconds: 7200,
          ipAddress: "10.0.0.22",
          userAgent: "Firefox",
        },
      ],
      stats: {
        activeCount: 1,
        closedCount: 1,
        inactivityExpiredCount: 1,
        avgDurationSeconds: 6300,
      },
      nextCursor: null,
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("formatea duraciones de sesión correctamente", () => {
    expect(formatSessionDuration(30)).toBe("< 1 min");
    expect(formatSessionDuration(2700)).toBe("45 min");
    expect(formatSessionDuration(5400)).toBe("1h 30m");
    expect(formatSessionDuration(7200)).toBe("2h");
  });

  it("muestra KPIs, sesiones activas/cerradas y motivo de cierre traducido", async () => {
    render(<AuditSessionsTab />);

    await waitFor(() => {
      expect(screen.getByText("Carlos Técnico")).toBeInTheDocument();
    });

    expect(screen.getByText("Ana Ventas")).toBeInTheDocument();
    expect(screen.getByText("En línea")).toBeInTheDocument();
    expect(screen.getByText("Cerrada")).toBeInTheDocument();
    expect(screen.getByText("En curso")).toBeInTheDocument();
    expect(screen.getByText("1h 30m")).toBeInTheDocument();
    expect(screen.getByText("2h")).toBeInTheDocument();
    expect(screen.getByText("Inactividad (timeout)")).toBeInTheDocument();
    expect(screen.getByText("1h 45m")).toBeInTheDocument(); // avgDurationSeconds: 6300
  });

  it("hidrata filtros desde query params de URL al recargar", async () => {
    render(
      <AuditSessionsTab
        searchParams={{
          tab: "sessions",
          sessionStatus: "closed",
          departmentId: "dept-1",
          search: "ana",
          from: "2026-11-01",
          to: "2026-11-30",
        }}
      />,
    );

    await waitFor(() => {
      expect(auditApi.listSessions).toHaveBeenCalledWith(
        expect.objectContaining({
          status: "closed",
          departmentId: "dept-1",
          search: "ana",
          from: expect.any(String),
          to: expect.any(String),
        }),
      );
    });
  });
});
