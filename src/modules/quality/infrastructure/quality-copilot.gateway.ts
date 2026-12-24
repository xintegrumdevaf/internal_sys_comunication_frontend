import { apiGet, apiPost } from "@/shared/http/http-client";

export type QualityCopilotFinding = {
  conversationId: string;
  customerName: string;
  waPhone: string;
  departmentName: string | null;
  evidence: string;
  reason: string;
};

export type QualityCopilotSession = {
  id: string;
  agentId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
};

export type QualityCopilotMessage = {
  id: string;
  sessionId: string;
  role: "user" | "assistant";
  content: string;
  findings: QualityCopilotFinding[] | null;
  createdAt: string;
};

export type QualityCopilotQueryResult = {
  sessionId: string;
  answer: string;
  findings: QualityCopilotFinding[];
};

export const qualityCopilotGateway = {
  listSessions: async (): Promise<QualityCopilotSession[]> => {
    const res = await apiGet<{ data: QualityCopilotSession[] }>("/api/quality/copilot/sessions", {
      raw: true,
    });
    return res.data ?? [];
  },

  getSession: async (
    id: string,
  ): Promise<{ session: QualityCopilotSession; messages: QualityCopilotMessage[] }> => {
    const res = await apiGet<{
      data: { session: QualityCopilotSession; messages: QualityCopilotMessage[] };
    }>(`/api/quality/copilot/sessions/${id}`, { raw: true });
    return res.data;
  },

  query: async (payload: {
    sessionId?: string;
    question: string;
    from?: string;
    to?: string;
    departmentId?: string;
  }): Promise<QualityCopilotQueryResult> => {
    const res = await apiPost<{ data: QualityCopilotQueryResult }>(
      "/api/quality/copilot/query",
      payload,
      { raw: true, timeoutMs: 120000 },
    );
    return res.data;
  },

  queryStream: async (
    payload: {
      sessionId?: string;
      question: string;
      from?: string;
      to?: string;
      departmentId?: string;
    },
    onProgress: (step: string) => void,
    options?: { signal?: AbortSignal },
  ): Promise<QualityCopilotQueryResult> => {
    const token =
      typeof window !== "undefined"
        ? (sessionStorage.getItem("auth_token") ?? sessionStorage.getItem("isp_auth_token"))
        : null;
    const baseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000";
    const response = await fetch(`${baseUrl}/api/quality/copilot/query/stream`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
      signal: options?.signal,
    });

    if (!response.ok || !response.body) {
      throw new Error(`Error HTTP ${response.status} al consultar al asistente`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let finalResult: QualityCopilotQueryResult | null = null;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split("\n\n");
      buffer = blocks.pop() ?? "";

      for (const block of blocks) {
        const lines = block.split("\n");
        let eventName = "message";
        let dataLine = "";
        for (const line of lines) {
          if (line.startsWith("event:")) eventName = line.slice(6).trim();
          if (line.startsWith("data:")) dataLine = line.slice(5).trim();
        }
        if (!dataLine) continue;
        const parsed = JSON.parse(dataLine) as {
          step?: string;
          data?: QualityCopilotQueryResult;
          error?: string;
        };
        if (eventName === "progress" && parsed.step) {
          onProgress(parsed.step);
        } else if (eventName === "result" && parsed.data) {
          finalResult = parsed.data;
        } else if (eventName === "error") {
          throw new Error(parsed.error || "Error al procesar la consulta");
        }
      }
    }

    if (!finalResult) {
      throw new Error("El servidor cerró la conexión sin enviar resultado");
    }
    return finalResult;
  },
};
