import { useQuery } from "@tanstack/react-query";
import { analyticsApi } from "../infrastructure/analytics.api";
import type {
  AnalyticsCasesFilterParams,
  AnalyticsCustomersFilterParams,
  AnalyticsFilterParams,
} from "../domain/analytics.types";

export const ANALYTICS_QUERY_KEYS = {
  all: ["analytics"] as const,
  overview: (params: AnalyticsFilterParams) => ["analytics", "overview", params] as const,
  distribution: (params: AnalyticsFilterParams) =>
    ["analytics", "cases-distribution", params] as const,
  aiEfficiency: (params: AnalyticsFilterParams) => ["analytics", "ai-efficiency", params] as const,
  agentsPerformance: (params: AnalyticsFilterParams) =>
    ["analytics", "agents-performance", params] as const,
  infrastructureAlerts: (params: AnalyticsFilterParams) =>
    ["analytics", "infrastructure-alerts", params] as const,
  departmentsSummary: (params: AnalyticsFilterParams) =>
    ["analytics", "departments-summary", params] as const,
  cases: (params: AnalyticsCasesFilterParams) => ["analytics", "cases", params] as const,
  customers: (params: AnalyticsCustomersFilterParams) =>
    ["analytics", "customers", params] as const,
  exportEstimate: (params: AnalyticsFilterParams & { agentId?: string }) =>
    ["analytics", "export-estimate", params] as const,
  agentSessions: (params: AnalyticsFilterParams & { agentId?: string }) =>
    ["analytics", "sessions", params] as const,
};

export function useAnalyticsOverview(params: AnalyticsFilterParams) {
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.overview(params),
    queryFn: () => analyticsApi.getOverview(params),
    staleTime: 30_000,
    refetchInterval: 45_000,
  });
}

export function useCasesDistribution(params: AnalyticsFilterParams) {
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.distribution(params),
    queryFn: () => analyticsApi.getCasesDistribution(params),
    staleTime: 30_000,
    refetchInterval: 45_000,
  });
}

export function useAIEfficiency(params: AnalyticsFilterParams) {
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.aiEfficiency(params),
    queryFn: () => analyticsApi.getAIEfficiency(params),
    staleTime: 30_000,
    refetchInterval: 45_000,
  });
}

export function useAgentsPerformance(params: AnalyticsFilterParams) {
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.agentsPerformance(params),
    queryFn: () => analyticsApi.getAgentsPerformance(params),
    staleTime: 20_000,
    refetchInterval: 30_000,
  });
}

export function useInfrastructureAlerts(params: AnalyticsFilterParams) {
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.infrastructureAlerts(params),
    queryFn: () => analyticsApi.getInfrastructureAlerts(params),
    staleTime: 15_000,
    refetchInterval: 20_000,
  });
}

export function useDepartmentsSummary(params: AnalyticsFilterParams) {
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.departmentsSummary(params),
    queryFn: () => analyticsApi.getDepartmentsSummary(params),
    staleTime: 30_000,
    refetchInterval: 45_000,
  });
}

export function useAnalyticsCases(params: AnalyticsCasesFilterParams, enabled = true) {
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.cases(params),
    queryFn: () => analyticsApi.listCases(params),
    staleTime: 15_000,
    enabled,
  });
}

export function useAnalyticsCustomers(params: AnalyticsCustomersFilterParams, enabled = true) {
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.customers(params),
    queryFn: () => analyticsApi.listCustomers(params),
    staleTime: 15_000,
    enabled,
  });
}

export function useAnalyticsExportEstimate(
  params: AnalyticsFilterParams & { agentId?: string },
  enabled = true,
) {
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.exportEstimate(params),
    queryFn: () => analyticsApi.getExportEstimate(params),
    staleTime: 15_000,
    enabled,
  });
}

export function useAgentSessions(
  params: AnalyticsFilterParams & { agentId?: string },
  enabled = true,
) {
  return useQuery({
    queryKey: ANALYTICS_QUERY_KEYS.agentSessions(params),
    queryFn: () => analyticsApi.getAgentSessions(params),
    staleTime: 15_000,
    refetchInterval: 30_000,
    enabled,
  });
}

export function useAnalyticsDashboard(params: AnalyticsFilterParams) {
  const overviewQuery = useAnalyticsOverview(params);
  const distributionQuery = useCasesDistribution(params);
  const aiEfficiencyQuery = useAIEfficiency(params);
  const agentsPerformanceQuery = useAgentsPerformance(params);
  const alertsQuery = useInfrastructureAlerts(params);
  const departmentsSummaryQuery = useDepartmentsSummary(params);

  const isLoading =
    overviewQuery.isLoading ||
    distributionQuery.isLoading ||
    aiEfficiencyQuery.isLoading ||
    agentsPerformanceQuery.isLoading ||
    alertsQuery.isLoading ||
    departmentsSummaryQuery.isLoading;

  const isError =
    overviewQuery.isError ||
    distributionQuery.isError ||
    aiEfficiencyQuery.isError ||
    agentsPerformanceQuery.isError ||
    alertsQuery.isError;

  const refetchAll = async () => {
    await Promise.all([
      overviewQuery.refetch(),
      distributionQuery.refetch(),
      aiEfficiencyQuery.refetch(),
      agentsPerformanceQuery.refetch(),
      alertsQuery.refetch(),
      departmentsSummaryQuery.refetch(),
    ]);
  };

  return {
    overviewQuery,
    distributionQuery,
    aiEfficiencyQuery,
    agentsPerformanceQuery,
    alertsQuery,
    departmentsSummaryQuery,
    isLoading,
    isError,
    refetchAll,
  };
}
