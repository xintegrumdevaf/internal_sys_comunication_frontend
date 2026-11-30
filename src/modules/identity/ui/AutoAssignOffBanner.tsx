import { RefreshCw, Zap, ZapOff } from "lucide-react";
import type { AgentAvailabilityStatus, AgentRole } from "@/modules/identity/domain/agent";

type AutoAssignOffBannerProps = {
  role: AgentRole;
  availabilityStatus: AgentAvailabilityStatus;
  autoAssignEnabled: boolean;
  updating: boolean;
  onActivate: () => Promise<unknown>;
};

/**
 * Indicador dinámico elegante bajo la barra superior para roles operativos
 * (`agent` / `manager`) que iniciaron sesión y están "En línea", pero tienen
 * desactivada la asignación automática de casos.
 */
export function AutoAssignOffBanner({
  role,
  availabilityStatus,
  autoAssignEnabled,
  updating,
  onActivate,
}: AutoAssignOffBannerProps) {
  const isOperational = role === "agent" || role === "manager";
  if (!isOperational || availabilityStatus !== "available" || autoAssignEnabled) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="shrink-0 border-b border-amber-500/30 bg-gradient-to-r from-amber-500/12 via-amber-500/6 to-orange-500/12 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2.5 animate-fade-in"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="relative flex size-2.5 shrink-0" aria-hidden="true">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
          <span className="relative inline-flex rounded-full size-2.5 bg-amber-500" />
        </span>

        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold uppercase tracking-wider shrink-0">
          <ZapOff className="size-3" />
          Auto-asignación apagada
        </span>

        <p className="text-xs text-foreground/90 font-medium truncate sm:whitespace-normal">
          Estás <strong>en línea</strong>, pero no recibirás nuevos casos automáticamente hasta
          activar este parámetro.
        </p>
      </div>

      <button
        type="button"
        disabled={updating}
        onClick={() => void onActivate()}
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-600 hover:bg-amber-500 active:scale-[0.98] text-white text-[11px] font-bold shadow-xs transition-all cursor-pointer disabled:opacity-50 shrink-0"
      >
        {updating ? (
          <RefreshCw className="size-3.5 animate-spin" />
        ) : (
          <Zap className="size-3.5 fill-current" />
        )}
        <span>{updating ? "Activando…" : "Activar asignación"}</span>
      </button>
    </div>
  );
}
