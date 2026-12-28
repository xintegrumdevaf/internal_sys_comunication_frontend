import { apiGet, apiPut, apiPost, apiDelete } from "@/shared/http/http-client";
import type {
  SystemSettingsData,
  WhatsAppChannelSettings,
  AiProviderSettings,
  SystemSetupStatus,
  TestConnectionResult,
  AiProvider,
  ListAiModelsResult,
  NetworkRouterConfig,
  NetworkOltConfig,
  TestNetworkConnectionResult,
  TelegramSettings,
  TestTelegramResult,
  SetTelegramWebhookResult,
  DetectTelegramChatsResult,
  TestTelegramAlertInput,
  TestTelegramTopicInput,
  TestTelegramMessageResult,
  DriveFileSyncStatusResponse,
} from "../domain/settings.types";

function unwrap<T>(response: unknown): T {
  if (response && typeof response === "object" && "data" in response) {
    return (response as { data: T }).data;
  }
  return response as T;
}

export const settingsApi = {
  /**
   * Consulta las configuraciones activas del sistema (con secretos enmascarados).
   */
  getSettings: async (): Promise<SystemSettingsData> => {
    const res = await apiGet<SystemSettingsData | { data: SystemSettingsData }>(
      "/api/admin/settings",
    );
    return unwrap<SystemSettingsData>(res);
  },

  /**
   * Actualiza la configuración de canales (Meta / Zernio).
   */
  updateChannels: async (
    payload: Partial<WhatsAppChannelSettings>,
  ): Promise<WhatsAppChannelSettings> => {
    const res = await apiPut<WhatsAppChannelSettings | { data: WhatsAppChannelSettings }>(
      "/api/admin/settings/channels",
      payload,
    );
    return unwrap<WhatsAppChannelSettings>(res);
  },

  /**
   * Actualiza la configuración del proveedor de IA y modelos.
   */
  updateAi: async (payload: Partial<AiProviderSettings>): Promise<AiProviderSettings> => {
    const res = await apiPut<AiProviderSettings | { data: AiProviderSettings }>(
      "/api/admin/settings/ai",
      payload,
    );
    return unwrap<AiProviderSettings>(res);
  },

  /**
   * Consulta el estado general del setup/onboarding.
   */
  getSetupStatus: async (): Promise<SystemSetupStatus> => {
    const res = await apiGet<SystemSetupStatus | { data: SystemSetupStatus }>(
      "/api/admin/settings/setup-status",
    );
    return unwrap<SystemSetupStatus>(res);
  },

  /**
   * Prueba en vivo la conexión con el proveedor de IA.
   */
  testAi: async (payload: Partial<AiProviderSettings>): Promise<TestConnectionResult> => {
    const res = await apiPost<TestConnectionResult | { data: TestConnectionResult }>(
      "/api/admin/settings/test-ai",
      payload,
    );
    return unwrap<TestConnectionResult>(res);
  },

  /**
   * Prueba en vivo las credenciales del canal de mensajería.
   */
  testChannels: async (
    payload: Partial<WhatsAppChannelSettings>,
  ): Promise<TestConnectionResult> => {
    const res = await apiPost<TestConnectionResult | { data: TestConnectionResult }>(
      "/api/admin/settings/test-channels",
      payload,
    );
    return unwrap<TestConnectionResult>(res);
  },
  /**
   * Consulta dinámicamente los modelos compatibles directamente de Gemini u Ollama.
   */
  listAiModels: async (payload: {
    provider?: AiProvider;
    apiKey?: string;
    baseUrl?: string;
  }): Promise<ListAiModelsResult> => {
    const res = await apiPost<ListAiModelsResult | { data: ListAiModelsResult }>(
      "/api/admin/settings/ai/models",
      payload,
    );
    return unwrap<ListAiModelsResult>(res);
  },
  /**
   * Obtiene la lista de routers MikroTik y sus OLTs configuradas.
   */
  listNetworkRouters: async (): Promise<NetworkRouterConfig[]> => {
    const res = await apiGet<NetworkRouterConfig[] | { data: NetworkRouterConfig[] }>(
      "/api/admin/settings/network/routers",
    );
    return unwrap<NetworkRouterConfig[]>(res);
  },

  /**
   * Registra un nuevo router MikroTik.
   */
  createNetworkRouter: async (payload: {
    name: string;
    displayName: string;
    host: string;
    port: number;
    username: string;
    password?: string;
  }): Promise<NetworkRouterConfig> => {
    const res = await apiPost<NetworkRouterConfig | { data: NetworkRouterConfig }>(
      "/api/admin/settings/network/routers",
      payload,
    );
    return unwrap<NetworkRouterConfig>(res);
  },

  /**
   * Actualiza un router MikroTik.
   */
  updateNetworkRouter: async (
    id: string,
    payload: Partial<{
      displayName: string;
      host: string;
      port: number;
      username: string;
      password?: string;
      isActive: boolean;
    }>,
  ): Promise<NetworkRouterConfig> => {
    const res = await apiPut<NetworkRouterConfig | { data: NetworkRouterConfig }>(
      `/api/admin/settings/network/routers/${id}`,
      payload,
    );
    return unwrap<NetworkRouterConfig>(res);
  },

  /**
   * Elimina un router MikroTik.
   */
  deleteNetworkRouter: async (id: string): Promise<void> => {
    await apiDelete(`/api/admin/settings/network/routers/${id}`);
  },

  /**
   * Registra una OLT bajo un router MikroTik.
   */
  createNetworkOlt: async (
    routerId: string,
    payload: {
      name: string;
      displayName?: string;
      ip: string;
      brand: string;
      username?: string;
      password?: string;
      slot?: string;
    },
  ): Promise<NetworkOltConfig> => {
    const res = await apiPost<NetworkOltConfig | { data: NetworkOltConfig }>(
      `/api/admin/settings/network/routers/${routerId}/olts`,
      payload,
    );
    return unwrap<NetworkOltConfig>(res);
  },

  /**
   * Actualiza una OLT.
   */
  updateNetworkOlt: async (
    routerId: string,
    oltId: string,
    payload: Partial<{
      displayName: string;
      ip: string;
      brand: string;
      username?: string;
      password?: string;
      slot?: string;
      isActive: boolean;
    }>,
  ): Promise<NetworkOltConfig> => {
    const res = await apiPut<NetworkOltConfig | { data: NetworkOltConfig }>(
      `/api/admin/settings/network/routers/${routerId}/olts/${oltId}`,
      payload,
    );
    return unwrap<NetworkOltConfig>(res);
  },

  /**
   * Elimina una OLT.
   */
  deleteNetworkOlt: async (routerId: string, oltId: string): Promise<void> => {
    await apiDelete(`/api/admin/settings/network/routers/${routerId}/olts/${oltId}`);
  },

  /**
   * Obtiene la contraseña descifrada de un router MikroTik.
   */
  getRouterPassword: async (routerId: string): Promise<string> => {
    const res = await apiGet<{ success: boolean; password: string }>(
      `/api/admin/settings/network/routers/${routerId}/password`,
    );
    return res.password;
  },

  /**
   * Obtiene la contraseña descifrada de una OLT.
   */
  getOltPassword: async (routerId: string, oltId: string): Promise<string> => {
    const res = await apiGet<{ success: boolean; password: string }>(
      `/api/admin/settings/network/routers/${routerId}/olts/${oltId}/password`,
    );
    return res.password;
  },

  /**
   * Prueba conectividad SSH en vivo con un router MikroTik.
   */
  testNetworkConnection: async (payload: {
    type?: "router" | "olt";
    host?: string;
    ip?: string;
    port?: number;
    username?: string;
    password?: string;
    routerId?: string;
    routerName?: string;
    oltId?: string;
    oltName?: string;
    validateOlts?: boolean;
  }): Promise<TestNetworkConnectionResult> => {
    const res = await apiPost<TestNetworkConnectionResult | { data: TestNetworkConnectionResult }>(
      "/api/admin/settings/network/test-connection",
      payload,
    );
    return unwrap<TestNetworkConnectionResult>(res);
  },

  /**
   * Importa en lote routers y OLTs desde una topología JSON.
   */
  importNetworkTopology: async (
    payload: unknown,
  ): Promise<{ success: boolean; message: string; data?: unknown }> => {
    const res = await apiPost<{ success: boolean; message: string; data?: unknown }>(
      "/api/admin/settings/network/import",
      payload,
    );
    return unwrap<{ success: boolean; message: string; data?: unknown }>(res);
  },

  /**
   * Exporta la topología de red completa en formato JSON.
   */
  exportNetworkTopology: async (): Promise<{
    success: boolean;
    data: { exportedAt: string; routers: NetworkRouterConfig[] };
  }> => {
    const res = await apiGet<{
      success: boolean;
      data: { exportedAt: string; routers: NetworkRouterConfig[] };
    }>("/api/admin/settings/network/export");
    return unwrap<{
      success: boolean;
      data: { exportedAt: string; routers: NetworkRouterConfig[] };
    }>(res);
  },

  /**
   * Consulta la configuración de Telegram (token enmascarado).
   */
  getTelegramSettings: async (): Promise<TelegramSettings> => {
    const res = await apiGet<TelegramSettings | { data: TelegramSettings }>(
      "/api/admin/settings/telegram",
    );
    return unwrap<TelegramSettings>(res);
  },

  /**
   * Actualiza la configuración de Telegram.
   */
  updateTelegramSettings: async (payload: Partial<TelegramSettings>): Promise<TelegramSettings> => {
    const res = await apiPut<TelegramSettings | { data: TelegramSettings }>(
      "/api/admin/settings/telegram",
      payload,
    );
    return unwrap<TelegramSettings>(res);
  },

  /**
   * Prueba la conexión del bot y opcionalmente envía un mensaje de prueba al chat/topic.
   */
  testTelegram: async (payload: {
    botToken?: string;
    chatId?: string;
    messageThreadId?: number | null;
    sendSampleMessage?: boolean;
  }): Promise<TestTelegramResult> => {
    const res = await apiPost<TestTelegramResult | { data: TestTelegramResult }>(
      "/api/admin/settings/telegram/test",
      payload,
    );
    return unwrap<TestTelegramResult>(res);
  },

  /**
   * Dispara una evaluación manual inmediata de brechas de SLA y fallas OLT.
   */
  checkTelegramAlerts: async (): Promise<{ dispatchedCount: number }> => {
    const res = await apiPost<{ dispatchedCount: number } | { data: { dispatchedCount: number } }>(
      "/api/admin/settings/telegram/check-alerts",
      {},
    );
    return unwrap<{ dispatchedCount: number }>(res);
  },

  /**
   * Dispara un envío manual inmediato del pulso operativo ejecutivo.
   */
  sendTelegramDigest: async (payload?: {
    chatId?: string;
    botToken?: string;
  }): Promise<{ ok: boolean; messageId?: number; migratedToChatId?: string }> => {
    const res = await apiPost<
      | { ok: boolean; messageId?: number; migratedToChatId?: string }
      | { data: { ok: boolean; messageId?: number; migratedToChatId?: string } }
    >("/api/admin/settings/telegram/send-digest", payload ?? {});
    return unwrap<{ ok: boolean; messageId?: number; migratedToChatId?: string }>(res);
  },

  /**
   * Envía una alerta reactiva simulada de prueba (SLA, Infraestructura o Cola).
   */
  testTelegramAlert: async (
    payload: TestTelegramAlertInput,
  ): Promise<TestTelegramMessageResult> => {
    const res = await apiPost<TestTelegramMessageResult | { data: TestTelegramMessageResult }>(
      "/api/admin/settings/telegram/test-alert",
      payload,
    );
    return unwrap<TestTelegramMessageResult>(res);
  },

  /**
   * Envía un mensaje de prueba a un hilo/tema específico de un supergrupo.
   */
  testTelegramTopic: async (
    payload: TestTelegramTopicInput,
  ): Promise<TestTelegramMessageResult> => {
    const res = await apiPost<TestTelegramMessageResult | { data: TestTelegramMessageResult }>(
      "/api/admin/settings/telegram/test-topic",
      payload,
    );
    return unwrap<TestTelegramMessageResult>(res);
  },

  /**
   * Registra o sincroniza la URL del webhook en api.telegram.org.
   */
  setTelegramWebhook: async (payload?: {
    webhookUrl?: string;
    dropPendingUpdates?: boolean;
  }): Promise<SetTelegramWebhookResult> => {
    const res = await apiPost<SetTelegramWebhookResult | { data: SetTelegramWebhookResult }>(
      "/api/admin/settings/telegram/set-webhook",
      payload ?? {},
    );
    return unwrap<SetTelegramWebhookResult>(res);
  },

  /**
   * Consulta las actualizaciones recientes del bot para detectar automáticamente grupos donde fue agregado.
   */
  detectTelegramChats: async (payload?: {
    botToken?: string;
  }): Promise<DetectTelegramChatsResult> => {
    const res = await apiPost<DetectTelegramChatsResult | { data: DetectTelegramChatsResult }>(
      "/api/admin/settings/telegram/detect-chat",
      payload ?? {},
    );
    return unwrap<DetectTelegramChatsResult>(res);
  },

  /**
   * Consulta el estado en vivo de modificación de archivos en Google Drive reportados por n8n.
   */
  getTelegramDriveFilesStatus: async (): Promise<DriveFileSyncStatusResponse> => {
    const res = await apiGet<DriveFileSyncStatusResponse | { data: DriveFileSyncStatusResponse }>(
      "/api/admin/settings/telegram/drive-files",
    );
    return unwrap<DriveFileSyncStatusResponse>(res);
  },

  getPublicAiStatus: async (): Promise<{
    connected: boolean;
    configured: boolean;
    provider: string | null;
    model: string | null;
    latencyMs?: number;
    message: string;
  }> => {
    const res = await apiGet<{
      data: {
        connected: boolean;
        configured: boolean;
        provider: string | null;
        model: string | null;
        latencyMs?: number;
        message: string;
      };
    }>("/api/settings/ai-status");
    return unwrap(res);
  },

  getAccessPolicy: async (): Promise<{
    allowedTabs: Array<"channels" | "ai" | "network" | "coverage">;
    tabDepartments?: Record<"channels" | "ai" | "network" | "coverage", string[]>;
  }> => {
    const res = await apiGet<{
      data: {
        allowedTabs: Array<"channels" | "ai" | "network" | "coverage">;
        tabDepartments?: Record<"channels" | "ai" | "network" | "coverage", string[]>;
      };
    }>("/api/settings/access-policy");
    return unwrap(res);
  },

  listDepartments: async (): Promise<Array<{ id: string; name: string }>> => {
    const res = await apiGet<{ data: Array<{ id: string; name: string }> }>("/api/departments");
    return unwrap(res);
  },

  updateAccessPolicy: async (
    tabDepartments: Record<"channels" | "ai" | "network" | "coverage", string[]>,
  ): Promise<{
    tabDepartments: Record<"channels" | "ai" | "network" | "coverage", string[]>;
  }> => {
    const res = await apiPut<{
      data: {
        tabDepartments: Record<"channels" | "ai" | "network" | "coverage", string[]>;
      };
    }>("/api/admin/settings/access-policy", { tabDepartments });
    return unwrap(res);
  },
};
