/**
 * DTOs y tipos del módulo de analíticas (isp-customer-service-api).
 * Contrato especificado en docs/spec/03_API_CONTRACT.md.
 */

export type AnalyticsOverviewDto = {
  totalCases: number;
  activeCases: number;
  completedCases: number;
  botContainmentRate: number;
  avgResolutionTimeMinutes: number | null;
  avgQueueWaitTimeSeconds: number | null;
  escalationRate: number;
  escalatedCases?: number;
  unassignedCases?: number;
  unattendedCases?: number;
};

export type DepartmentDistributionItem = {
  departmentId: string;
  departmentName: string;
  count: number;
  percentage: number;
};

export type HourlyDemandItem = {
  hour: number;
  label: string;
  count: number;
};

export type DailyTrendItem = {
  date: string;
  incoming: number;
  resolved: number;
};

export type CasesDistributionDto = {
  totalCases: number;
  byWorkflow: Array<{ workflowType: string; count: number; percentage: number }>;
  byFinalStatus: Array<{ status: string; count: number; percentage: number }>;
  topEscalationReasons: Array<{
    reason: string;
    workflowType?: string;
    count: number;
    percentage: number;
  }>;
  byDepartment?: DepartmentDistributionItem[];
  hourlyDemand?: HourlyDemandItem[];
  dailyTrend?: DailyTrendItem[];
};

export type AIEfficiencyDto = {
  overallContainmentRate: number;
  botCompletedCases: number;
  humanEscalatedCases: number;
  funnelDropOff: Array<{
    workflowType: string;
    state: string;
    dropOffCount: number;
    percentage: number;
  }>;
  unclearTriageCount: number;
};

export type AgentPerformanceDto = {
  agentId: string;
  agentName: string;
  primaryDepartmentId: string | null;
  primaryDepartmentName: string | null;
  role: "agent" | "manager" | "admin";
  autoAssignEnabled: boolean;
  activeCasesNow: number;
  maxCapacityThreshold: number;
  casesAssigned: number;
  casesTouched?: number;
  casesCompleted: number;
  casesResolved?: number;
  casesTransferred: number;
  uniqueCustomersCount?: number;
  lastCaseAt?: string | null;
  avgFirstResponseTimeMs: number | null;
  avgHandlingTimeMinutes: number | null;
  fcrRatePercentage: number | null;
  avgCordialityScore: number | null;
  criticalAlertsCount: number;
  openCoachingNotesCount: number;
  unattendedActiveCases?: number;
  maxPendingWaitMinutes?: number | null;
};

export type InfrastructureAlertDto = {
  sector: string;
  oltName: string | null;
  activeCasesCount: number;
  isHighVolumeAlert: boolean;
};

export type DepartmentSummaryItemDto = {
  departmentId: string;
  departmentName: string;
  totalCases: number;
  activeCases: number;
  completedCases: number;
  botContainmentRate: number;
  escalationRate: number;
  unassignedCases: number;
  uniqueCustomersCount: number;
  totalAgentsCount: number;
  onShiftAgentsCount: number;
  maxCapacity: number;
  saturationPct: number;
};

export type AnalyticsCaseAttentionMode = "AI_ONLY" | "AI_AND_HUMAN" | "HUMAN_DIRECT";

export type AnalyticsParticipatingAgent = {
  agentId: string;
  agentName: string;
};

export type AnalyticsCaseItemDto = {
  caseId: string;
  conversationId: string;
  createdAt: string;
  updatedAt: string;
  closedAt: string | null;
  status: string;
  workflowType: string;
  reason: string | null;
  departmentId: string | null;
  departmentName: string;
  customerKey: string;
  customerId: string | null;
  customerName: string;
  waPhone: string;
  nationalId: string | null;
  attentionMode: AnalyticsCaseAttentionMode;
  ownerAgentId: string | null;
  ownerAgentName: string | null;
  closedByAgentId: string | null;
  closedByAgentName: string | null;
  participatingAgents: AnalyticsParticipatingAgent[];
  handoffCount: number;
};

export type PaginatedAnalyticsCasesDto = {
  items: AnalyticsCaseItemDto[];
  total: number;
  page: number;
  pageSize: number;
};

export type AnalyticsCustomerAgentSummary = {
  agentId: string;
  agentName: string;
  casesCount: number;
};

export type AnalyticsCustomerCaseBrief = {
  caseId: string;
  conversationId: string;
  createdAt: string;
  status: string;
  workflowType: string;
  reason: string | null;
  departmentName: string;
  ownerAgentName: string | null;
  participatingAgents: string[];
};

export type AnalyticsCustomerItemDto = {
  customerKey: string;
  customerId: string | null;
  customerName: string;
  waPhone: string;
  nationalId: string | null;
  departmentNames: string[];
  totalCases: number;
  completedCases: number;
  activeCases: number;
  lastCaseAt: string;
  lastCaseStatus: string;
  lastCaseWorkflowType: string;
  lastCaseReason: string | null;
  lastConversationId: string;
  lastAgentId: string | null;
  lastAgentName: string | null;
  participatingAgents: AnalyticsCustomerAgentSummary[];
  distinctAgentsCount: number;
  recentCases: AnalyticsCustomerCaseBrief[];
};

export type PaginatedAnalyticsCustomersDto = {
  items: AnalyticsCustomerItemDto[];
  total: number;
  page: number;
  pageSize: number;
};

export type AnalyticsExportSection = "summary" | "agents" | "cases" | "customers" | "sessions";

export type AnalyticsExportEstimateDto = {
  totalCases: number;
  uniqueCustomers: number;
  agentsCount: number;
  departmentsCount: number;
  sessionsCount?: number;
  maxRowsPerSheet: number;
  exceedsLimit: boolean;
};

export type AgentSessionMetricItemDto = {
  sessionId: string;
  agentId: string;
  agentName: string;
  agentEmail: string;
  role: "agent" | "manager" | "admin";
  primaryDepartmentId: string | null;
  primaryDepartmentName: string | null;
  loggedInAt: string;
  lastActivityAt: string;
  loggedOutAt: string | null;
  durationSeconds: number;
  isConnected: boolean;
  availabilityStatus: "available" | "paused" | "offline";
  autoAssignEnabledNow: boolean;
  activatedAutoAssignInSession: boolean;
  logoutReason: string | null;
  closedByInactivity: boolean;
};

export type AgentSessionAgentSummaryDto = {
  agentId: string;
  agentName: string;
  agentEmail: string;
  role: "agent" | "manager" | "admin";
  primaryDepartmentId: string | null;
  primaryDepartmentName: string | null;
  sessionsCount: number;
  firstLoginAt: string;
  lastActivityAt: string;
  totalDurationSeconds: number;
  isConnectedNow: boolean;
  availabilityStatus: "available" | "paused" | "offline";
  autoAssignEnabledNow: boolean;
  autoAssignActivationsCount: number;
  inactivityClosuresCount: number;
};

export type AgentSessionsAnalyticsDto = {
  summary: {
    totalSessions: number;
    uniqueAgents: number;
    connectedNow: number;
    autoAssignActiveNow: number;
    inactivityClosures: number;
    totalDurationSeconds: number;
  };
  byAgent: AgentSessionAgentSummaryDto[];
  sessions: AgentSessionMetricItemDto[];
};

export type AnalyticsFilterParams = {
  from?: string;
  to?: string;
  departmentId?: string;
};

export type AnalyticsCasesFilterParams = AnalyticsFilterParams & {
  agentId?: string;
  status?: string;
  attentionMode?: AnalyticsCaseAttentionMode;
  search?: string;
  page?: number;
  pageSize?: number;
};

export type AnalyticsCustomersFilterParams = AnalyticsFilterParams & {
  agentId?: string;
  search?: string;
  page?: number;
  pageSize?: number;
};

export type DateRangePreset = "today" | "7d" | "30d" | "custom";

/**
 * Calcula fechas de inicio y fin para los presets rápidos
 */
export function calculatePresetDates(preset: DateRangePreset): { from?: string; to?: string } {
  const now = new Date();
  const to = now.toISOString();

  if (preset === "today") {
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    return { from: startOfToday.toISOString(), to };
  }

  if (preset === "7d") {
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    return { from: sevenDaysAgo.toISOString(), to };
  }

  if (preset === "30d") {
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    return { from: thirtyDaysAgo.toISOString(), to };
  }

  return {};
}
