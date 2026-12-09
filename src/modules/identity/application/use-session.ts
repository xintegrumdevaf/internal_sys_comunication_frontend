import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { AgentDto } from "@/modules/identity/domain/agent";
import * as authGateway from "@/modules/identity/infrastructure/auth.gateway";
import {
  listAgents,
  listDepartments,
} from "@/modules/identity/infrastructure/agent-directory.gateway";
import { toSessionUser, type SessionUser } from "@/modules/identity/domain/session";
import { ApiError } from "@/shared/http/http-client";

/**
 * Sesion real sobre isp-customer-service-api (docs/spec/06_BACKEND_GAPS.md
 * §1.b). La identidad vive en una cookie httpOnly que pone el backend al
 * loguear con `POST /api/auth/login` — este modulo nunca la lee ni la
 * escribe directamente, solo sabe "hay sesion o no" preguntando
 * `GET /api/auth/me` (que el navegador manda automaticamente con la cookie).
 */

export function useAgentsQuery() {
  return useQuery({
    queryKey: ["agents"],
    queryFn: () => listAgents({ background: true }),
    staleTime: 30_000,
    refetchInterval: 60_000,
    retry: false, // sin sesion, esto falla (403) a proposito — no tiene sentido reintentar
  });
}

export function useDepartmentsQuery() {
  return useQuery({
    queryKey: ["departments"],
    queryFn: listDepartments,
    staleTime: 5 * 60_000,
    retry: 1,
  });
}

function useCurrentAgentQuery() {
  return useQuery({
    queryKey: ["session", "me"],
    queryFn: authGateway.fetchCurrentAgent,
    staleTime: 5 * 60_000,
    retry: (failureCount, error) => {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        return false;
      }
      return failureCount < 2;
    },
  });
}

/** Directorio completo de agentes reales (activos e inactivos) como SessionUser. */
export function useDirectoryUsers(): SessionUser[] {
  const { data: agents } = useAgentsQuery();
  const { data: departments } = useDepartmentsQuery();
  return useMemo(() => {
    if (!agents) return [];
    return agents
      .map((a) => toSessionUser(a, departments ?? []))
      .sort((a, b) => a.name.localeCompare(b.name, "es"));
  }, [agents, departments]);
}

/** Sesion activa segun la cookie real — null mientras carga o si no hay sesion valida. */
export function useSession(): SessionUser | null {
  const { data: agent } = useCurrentAgentQuery();
  const { data: departments } = useDepartmentsQuery();
  return useMemo(() => {
    if (!agent) return null;
    return toSessionUser(agent, departments ?? []);
  }, [agent, departments]);
}

/**
 * true mientras todavia no sabemos si hay sesion o no (primera consulta a
 * `GET /api/auth/me` en curso). Sin esto, `AppShell`/`login.tsx` verian
 * `useSession() === null` un instante en CADA recarga de pagina y
 * redirigirian a /login aunque la persona si tenga sesion — un "flash" de
 * logout falso muy molesto para trabajo de alta frecuencia.
 */
export function useSessionLoading(): boolean {
  const { isLoading } = useCurrentAgentQuery();
  return isLoading;
}

/** Alta/baja de sesion: login real con credenciales, logout revoca la sesion en el servidor. */
export function useAuth() {
  const queryClient = useQueryClient();

  const loginMutation = useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      authGateway.login(email, password),
    onSuccess: async () => {
      // Tras loguear, todo lo que dependia de "no hay sesion" (agents,
      // departments, me) debe re-consultarse — ya no van a fallar con 403.
      await queryClient.invalidateQueries();
    },
  });

  const logoutMutation = useMutation({
    mutationFn: (reason?: authGateway.SessionLogoutReason) => authGateway.logout(reason),
    onSuccess: () => {
      // Limpiar TODA la cache: nadie debe seguir viendo datos de la sesion
      // anterior (conversaciones, casos, etc.) tras cerrar sesion.
      queryClient.clear();
    },
  });

  return {
    login: (email: string, password: string) => loginMutation.mutateAsync({ email, password }),
    logout: (reason?: authGateway.SessionLogoutReason) => logoutMutation.mutateAsync(reason),
    loggingIn: loginMutation.isPending,
    loginError: loginMutation.error instanceof Error ? loginMutation.error.message : null,
  };
}

/**
 * Hook para gestionar presencia (`availabilityStatus`) y asignación automática
 * (`autoAssignEnabled` + colas) de forma separada pero sincronizada con el backend.
 */
export function useMyAvailability() {
  const queryClient = useQueryClient();
  const session = useSession();

  const mutation = useMutation({
    mutationFn: (payload: boolean | authGateway.UpdateAvailabilityPayload) =>
      authGateway.updateMyAvailability(payload),
    onSuccess: (updatedAgent, variables) => {
      queryClient.setQueryData<AgentDto | null>(["session", "me"], updatedAgent);
      void queryClient.invalidateQueries({ queryKey: ["agents"] });
      void queryClient.invalidateQueries({ queryKey: ["session", "me"] });

      if (typeof variables === "object" && variables.activeDepartmentIds !== undefined) {
        toast.success("Colas de atención actualizadas");
        return;
      }
      if (typeof variables === "object" && variables.availabilityStatus !== undefined) {
        toast.success(
          updatedAgent.availabilityStatus === "available"
            ? "Estado actualizado: En línea"
            : "Estado actualizado: En pausa (asignación automática desactivada)",
        );
        return;
      }
      toast.success(
        updatedAgent.autoAssignEnabled
          ? "Asignación automática activada"
          : "Asignación automática desactivada",
      );
    },
    onError: (err) => {
      const msg =
        err instanceof Error && err.message !== "Failed to fetch"
          ? err.message
          : "No se pudo actualizar la disponibilidad (verifica la conexión con el backend).";
      toast.error(msg);
    },
  });

  const toggleDepartmentQueue = async (deptId: string) => {
    if (!session) return;
    const allowed = new Set<string>([
      ...(session.primaryDepartmentId ? [session.primaryDepartmentId] : []),
      ...(session.departmentIds ?? []),
    ]);
    if (!allowed.has(deptId)) return;
    const currentActive = new Set(
      (session.activeDepartmentIds ?? []).filter((id) => allowed.has(id)),
    );
    if (currentActive.has(deptId)) {
      currentActive.delete(deptId);
    } else {
      currentActive.add(deptId);
    }
    const nextList = [...currentActive];
    const shouldEnableAutoAssign =
      nextList.length > 0 && !session.autoAssignEnabled && session.availabilityStatus !== "paused"
        ? true
        : undefined;

    await mutation.mutateAsync({
      activeDepartmentIds: nextList,
      ...(shouldEnableAutoAssign !== undefined
        ? { autoAssignEnabled: shouldEnableAutoAssign }
        : {}),
    });
  };

  const availabilityStatus =
    session?.availabilityStatus ?? (session?.autoAssignEnabled ? "available" : "paused");

  return {
    availabilityStatus,
    autoAssignEnabled: session?.autoAssignEnabled ?? false,
    activeDepartmentIds: session?.activeDepartmentIds ?? [],
    setPresenceStatus: (status: "available" | "paused") =>
      mutation.mutateAsync({ availabilityStatus: status }),
    setAvailability: (enabled: boolean) => mutation.mutateAsync({ autoAssignEnabled: enabled }),
    toggleAvailability: () =>
      mutation.mutateAsync({ autoAssignEnabled: !session?.autoAssignEnabled }),
    toggleDepartmentQueue,
    updating: mutation.isPending,
  };
}

/**
 * Hook para cambio de contraseña (tanto voluntario como obligatorio por primer login).
 * Al completarse exitosamente, desactiva la bandera `mustChangePassword` en la sesión local.
 */
export function useChangePassword() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({ current, next }: { current: string; next: string }) =>
      authGateway.changePassword(current, next),
    onSuccess: () => {
      queryClient.setQueryData<AgentDto | null>(["session", "me"], (old) => {
        if (!old) return old;
        return { ...old, mustChangePassword: false };
      });
      void queryClient.invalidateQueries({ queryKey: ["session", "me"] });
    },
  });

  return {
    changePassword: (current: string, next: string) => mutation.mutateAsync({ current, next }),
    changing: mutation.isPending,
  };
}
