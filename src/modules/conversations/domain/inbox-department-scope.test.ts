import { describe, expect, it } from "vitest";
import { resolveInboxDepartmentScope } from "./inbox-department-scope";

describe("resolveInboxDepartmentScope", () => {
  it("keeps standard agents scoped to their default area in active tabs, while opening resolved/closed and search", () => {
    expect(
      resolveInboxDepartmentScope({
        selectedDepartmentId: "dept-support",
        hasExplicitSelection: false,
        activeTab: "open",
        isSupervisorOrAdmin: false,
      }),
    ).toEqual({
      inboxDepartmentId: "dept-support",
      searchDepartmentId: undefined,
    });

    expect(
      resolveInboxDepartmentScope({
        selectedDepartmentId: "dept-support",
        hasExplicitSelection: false,
        activeTab: "resolved",
        isSupervisorOrAdmin: false,
      }),
    ).toEqual({
      inboxDepartmentId: undefined,
      searchDepartmentId: undefined,
    });

    expect(
      resolveInboxDepartmentScope({
        selectedDepartmentId: "dept-support",
        hasExplicitSelection: false,
        activeTab: "closed",
        isSupervisorOrAdmin: false,
      }),
    ).toEqual({
      inboxDepartmentId: undefined,
      searchDepartmentId: undefined,
    });
  });

  it("respects explicit selection of All Areas or a specific department for agents", () => {
    expect(
      resolveInboxDepartmentScope({
        selectedDepartmentId: undefined,
        hasExplicitSelection: true,
        activeTab: "open",
        isSupervisorOrAdmin: false,
      }),
    ).toEqual({
      inboxDepartmentId: undefined,
      searchDepartmentId: undefined,
    });

    expect(
      resolveInboxDepartmentScope({
        selectedDepartmentId: "dept-billing",
        hasExplicitSelection: true,
        activeTab: "closed",
        isSupervisorOrAdmin: false,
      }),
    ).toEqual({
      inboxDepartmentId: "dept-billing",
      searchDepartmentId: "dept-billing",
    });
  });

  it("preserves supervisor/admin selected department across all tabs and search", () => {
    expect(
      resolveInboxDepartmentScope({
        selectedDepartmentId: undefined,
        hasExplicitSelection: false,
        activeTab: "open",
        isSupervisorOrAdmin: true,
      }),
    ).toEqual({
      inboxDepartmentId: undefined,
      searchDepartmentId: undefined,
    });

    expect(
      resolveInboxDepartmentScope({
        selectedDepartmentId: "dept-sales",
        hasExplicitSelection: true,
        activeTab: "resolved",
        isSupervisorOrAdmin: true,
      }),
    ).toEqual({
      inboxDepartmentId: "dept-sales",
      searchDepartmentId: "dept-sales",
    });
  });
});
