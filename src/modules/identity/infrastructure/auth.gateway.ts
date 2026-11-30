import {
  apiGet,
  apiPatch,
  apiPost,
  apiPut,
  ApiError,
  clearStoredAuthToken,
} from "@/shared/http/http-client";
import type { AgentAvailabilityStatus, AgentDto } from "@/modules/identity/domain/agent";
import { normalizeAgent } from "@/modules/identity/infrastructure/normalize-agent";

export type SessionLogoutReason = "manual" | "inactivity_timeout" | "tab_closed";

export type SessionPolicyDto = {
  inactivityTimeoutMinutes: number;
  tabCloseGraceSeconds: number;
};

/**
 * Puerto de infraestructura para el login real (docs/spec/06_BACKEND_GAPS.md
 * §1.b) — `POST /api/auth/login` deja una cookie de sesión httpOnly y token de pestaña.
 */
export async function login(email: string, password: string): Promise<AgentDto> {
  const agent = await apiPost<AgentDto>("/api/auth/login", { email, password });
  return normalizeAgent(agent);
}

export async function logout(reason: SessionLogoutReason = "manual"): Promise<void> {
  try {
    await apiPost<void>("/api/auth/logout", { reason });
  } finally {
    clearStoredAuthToken();
  }
}

export function sendSessionHeartbeat(): Promise<{ ok: boolean; at: string }> {
  return apiPost<{ ok: boolean; at: string }>("/api/auth/heartbeat");
}

export function getSessionPolicy(): Promise<SessionPolicyDto> {
  return apiGet<SessionPolicyDto>("/api/settings/session-policy", { background: true });
}

export function getAdminSessionPolicy(): Promise<SessionPolicyDto> {
  return apiGet<SessionPolicyDto>("/api/admin/settings/session");
}

export function updateAdminSessionPolicy(
  payload: Partial<SessionPolicyDto>,
): Promise<SessionPolicyDto> {
  return apiPut<SessionPolicyDto>("/api/admin/settings/session", payload);
}

/** Sesion actual segun la cookie real — null si no hay sesion (401/403). */
export async function fetchCurrentAgent(): Promise<AgentDto | null> {
  try {
    const agent = await apiGet<AgentDto>("/api/auth/me", { background: true });
    return normalizeAgent(agent);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      clearStoredAuthToken();
      return null;
    }
    // Si fue un error de red o error de servidor (500), relanzamos el error
    // para que React Query conserve la sesión activa en caché y no desconecte al usuario.
    throw error;
  }
}

export function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  return apiPost<void>("/api/auth/change-password", { currentPassword, newPassword });
}

/**
 * Actualiza presencia (`availabilityStatus`) y/o asignación automática (`autoAssignEnabled` + colas).
 * `PATCH /api/auth/me/availability`
 */
export type UpdateAvailabilityPayload = {
  availabilityStatus?: AgentAvailabilityStatus;
  autoAssignEnabled?: boolean;
  activeDepartmentIds?: string[];
};

export async function updateMyAvailability(
  payload: boolean | UpdateAvailabilityPayload,
): Promise<AgentDto> {
  const body = typeof payload === "boolean" ? { autoAssignEnabled: payload } : payload;
  const agent = await apiPatch<AgentDto>("/api/auth/me/availability", body);
  return normalizeAgent(agent);
}
