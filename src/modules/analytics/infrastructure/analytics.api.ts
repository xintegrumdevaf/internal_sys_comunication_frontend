import { ApiError, apiGet } from "@/shared/http/http-client";
import { resolveApiUrl } from "@/shared/http/api-base";
import type {
  AgentPerformanceDto,
  AgentSessionsAnalyticsDto,
  AIEfficiencyDto,
  AnalyticsCasesFilterParams,
  AnalyticsCustomersFilterParams,
  AnalyticsExportEstimateDto,
  AnalyticsExportSection,
  AnalyticsFilterParams,
  AnalyticsOverviewDto,
  CasesDistributionDto,
  DepartmentSummaryItemDto,
  InfrastructureAlertDto,
  PaginatedAnalyticsCasesDto,
  PaginatedAnalyticsCustomersDto,
} from "../domain/analytics.types";

/**
 * Cliente de API tipado para el módulo de analíticas operativas y gerenciales.
 */
export const analyticsApi = {
  getOverview: (params?: AnalyticsFilterParams) =>
    apiGet<AnalyticsOverviewDto>("/api/analytics/overview", {
      query: params as Record<string, string | undefined>,
    }),

  getCasesDistribution: (params?: AnalyticsFilterParams) =>
    apiGet<CasesDistributionDto>("/api/analytics/cases-distribution", {
      query: params as Record<string, string | undefined>,
    }),

  getAIEfficiency: (params?: AnalyticsFilterParams) =>
    apiGet<AIEfficiencyDto>("/api/analytics/ai-efficiency", {
      query: params as Record<string, string | undefined>,
    }),

  getAgentsPerformance: (params?: AnalyticsFilterParams) =>
    apiGet<AgentPerformanceDto[]>("/api/analytics/agents-performance", {
      query: params as Record<string, string | undefined>,
    }),

  getInfrastructureAlerts: (params?: AnalyticsFilterParams) =>
    apiGet<InfrastructureAlertDto[]>("/api/analytics/infrastructure-alerts", {
      query: params as Record<string, string | undefined>,
    }),

  getDepartmentsSummary: (params?: AnalyticsFilterParams) =>
    apiGet<DepartmentSummaryItemDto[]>("/api/analytics/departments-summary", {
      query: params as Record<string, string | undefined>,
    }),

  listCases: (params?: AnalyticsCasesFilterParams) =>
    apiGet<PaginatedAnalyticsCasesDto>("/api/analytics/cases", {
      query: params as Record<string, string | number | undefined>,
    }),

  listCustomers: (params?: AnalyticsCustomersFilterParams) =>
    apiGet<PaginatedAnalyticsCustomersDto>("/api/analytics/customers", {
      query: params as Record<string, string | number | undefined>,
    }),

  getExportEstimate: (params?: AnalyticsFilterParams & { agentId?: string }) =>
    apiGet<AnalyticsExportEstimateDto>("/api/analytics/export/estimate", {
      query: params as Record<string, string | undefined>,
    }),

  getAgentSessions: (params?: AnalyticsFilterParams & { agentId?: string }) =>
    apiGet<AgentSessionsAnalyticsDto>("/api/analytics/sessions", {
      query: params as Record<string, string | undefined>,
    }),

  downloadExcel: async (params: {
    from?: string;
    to?: string;
    departmentId?: string;
    agentId?: string;
    sections: AnalyticsExportSection[];
  }): Promise<{ blob: Blob; filename: string }> => {
    const url = new URL(resolveApiUrl("/api/analytics/export/excel"));
    if (params.from) url.searchParams.set("from", params.from);
    if (params.to) url.searchParams.set("to", params.to);
    if (params.departmentId) url.searchParams.set("departmentId", params.departmentId);
    if (params.agentId) url.searchParams.set("agentId", params.agentId);
    url.searchParams.set("sections", params.sections.join(","));

    const headers: Record<string, string> = {};
    if (typeof window !== "undefined") {
      const token = sessionStorage.getItem("auth_token");
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
    }

    const res = await fetch(url.toString(), {
      method: "GET",
      headers,
      credentials: "include",
    });

    if (!res.ok) {
      let message = `Error al generar Excel (HTTP ${res.status})`;
      try {
        const errBody = (await res.json()) as { error?: { message?: string }; message?: string };
        if (errBody.error?.message) message = errBody.error.message;
        else if (errBody.message) message = errBody.message;
      } catch {
        // fallback message
      }
      throw new ApiError(message, res.status);
    }

    const disposition = res.headers.get("Content-Disposition") ?? "";
    const match = /filename="?([^"]+)"?/i.exec(disposition);
    const filename =
      match?.[1] ?? `reporte_analitica_${new Date().toISOString().slice(0, 10)}.xlsx`;
    const blob = await res.blob();
    return { blob, filename };
  },
};
