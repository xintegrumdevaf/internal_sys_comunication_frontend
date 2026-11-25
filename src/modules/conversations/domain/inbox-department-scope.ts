export type InboxScopeTab =
  "open" | "unassigned" | "unattended" | "pending" | "resolved" | "closed";

export type InboxDepartmentScopeParams = {
  selectedDepartmentId: string | undefined;
  hasExplicitSelection: boolean;
  activeTab: InboxScopeTab;
  isSupervisorOrAdmin: boolean;
};

/**
 * Resolves the effective department filter for inbox listings and PostgreSQL deep search.
 * Standard agents stay focused on their primary department in active queue tabs by default,
 * while consultation tabs (`resolved`, `closed`) and text search open across all areas
 * unless the user explicitly chooses a specific department in the filter.
 */
export function resolveInboxDepartmentScope(params: InboxDepartmentScopeParams): {
  inboxDepartmentId: string | undefined;
  searchDepartmentId: string | undefined;
} {
  const isConsultationTab = params.activeTab === "resolved" || params.activeTab === "closed";

  if (!params.isSupervisorOrAdmin && !params.hasExplicitSelection) {
    return {
      inboxDepartmentId: isConsultationTab ? undefined : params.selectedDepartmentId,
      searchDepartmentId: undefined,
    };
  }

  return {
    inboxDepartmentId: params.selectedDepartmentId,
    searchDepartmentId: params.selectedDepartmentId,
  };
}
