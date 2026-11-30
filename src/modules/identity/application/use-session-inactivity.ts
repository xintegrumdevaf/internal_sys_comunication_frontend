import { useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { SessionUser } from "@/modules/identity/domain/session";
import {
  getSessionPolicy,
  logout,
  sendSessionHeartbeat,
} from "@/modules/identity/infrastructure/auth.gateway";
import { ApiError, clearStoredAuthToken } from "@/shared/http/http-client";

const ACTIVITY_EVENTS: Array<keyof WindowEventMap> = [
  "mousemove",
  "mousedown",
  "keydown",
  "scroll",
  "touchstart",
  "pointerdown",
];

const CHECK_INTERVAL_MS = 30_000;
const HEARTBEAT_INTERVAL_MS = 120_000;
const WARNING_BEFORE_MS = 2 * 60_000;
const ACTIVITY_THROTTLE_MS = 1_000;

/**
 * Monitoriza la actividad real del usuario autenticado y aplica la política
 * configurable de cierre por inactividad (`inactivityTimeoutMinutes`).
 *
 * - Ignora refetches en segundo plano (solo cuentan interacciones reales de DOM).
 * - Envía `POST /api/auth/heartbeat` cada 2 min únicamente si hubo actividad real.
 * - Muestra aviso previo 2 min antes de expirar.
 * - Al vencer el tiempo, revoca la sesión en servidor (`inactivity_timeout`) y redirige a `/login`.
 */
export function useSessionInactivity(session: SessionUser | null) {
  const queryClient = useQueryClient();
  const lastActivityRef = useRef<number>(Date.now());
  const lastHeartbeatRef = useRef<number>(Date.now());
  const warningShownRef = useRef<boolean>(false);
  const expiringRef = useRef<boolean>(false);

  const { data: policy } = useQuery({
    queryKey: ["settings", "session-policy"],
    queryFn: getSessionPolicy,
    enabled: Boolean(session),
    staleTime: 5 * 60_000,
    retry: false,
  });

  const timeoutMinutes = policy?.inactivityTimeoutMinutes ?? 120;

  useEffect(() => {
    if (!session || typeof window === "undefined") return;

    lastActivityRef.current = Date.now();
    lastHeartbeatRef.current = Date.now();
    warningShownRef.current = false;
    expiringRef.current = false;

    let lastThrottle = 0;
    const handleUserActivity = () => {
      const now = Date.now();
      if (now - lastThrottle < ACTIVITY_THROTTLE_MS) return;
      lastThrottle = now;
      lastActivityRef.current = now;
      warningShownRef.current = false;
    };

    for (const evt of ACTIVITY_EVENTS) {
      window.addEventListener(evt, handleUserActivity, { passive: true });
    }

    const triggerTimeoutLogout = async () => {
      if (expiringRef.current) return;
      expiringRef.current = true;
      try {
        await logout("inactivity_timeout");
      } catch {
        clearStoredAuthToken();
      } finally {
        queryClient.clear();
        toast.warning("Tu sesión se cerró automáticamente por inactividad.");
        window.location.assign("/login?reason=inactivity");
      }
    };

    const intervalId = window.setInterval(() => {
      if (expiringRef.current) return;
      const now = Date.now();
      const timeoutMs = Math.max(5, timeoutMinutes) * 60_000;
      const idleMs = now - lastActivityRef.current;

      if (idleMs >= timeoutMs) {
        void triggerTimeoutLogout();
        return;
      }

      if (
        timeoutMs > WARNING_BEFORE_MS + 60_000 &&
        idleMs >= timeoutMs - WARNING_BEFORE_MS &&
        !warningShownRef.current
      ) {
        warningShownRef.current = true;
        toast.warning(
          "Tu sesión se cerrará en 2 minutos por inactividad. Interactúa con la pantalla para mantenerla activa.",
          { duration: 10_000 },
        );
      }

      const hadActivitySinceHeartbeat = lastActivityRef.current > lastHeartbeatRef.current;
      if (hadActivitySinceHeartbeat && now - lastHeartbeatRef.current >= HEARTBEAT_INTERVAL_MS) {
        lastHeartbeatRef.current = now;
        void sendSessionHeartbeat().catch((err) => {
          if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
            void triggerTimeoutLogout();
          }
        });
      }
    }, CHECK_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
      for (const evt of ACTIVITY_EVENTS) {
        window.removeEventListener(evt, handleUserActivity);
      }
    };
  }, [session, timeoutMinutes, queryClient]);
}
