import { RefreshCw, Zap, ZapOff } from "lucide-react";
import type { AgentAvailabilityStatus, AgentRole } from "@/modules/identity/domain/agent";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

type AutoAssignOffBannerProps = {
  role: AgentRole;
  availabilityStatus: AgentAvailabilityStatus;
  autoAssignEnabled: boolean;
  updating: boolean;
  onActivate: () => Promise<unknown>;
};

/**
 * Indicador compacto inline en la barra superior para roles operativos
 * (`agent` / `manager`) que están "En línea" pero tienen apagada la
 * asignación automática de casos. Ocupa cero altura extra y permite activar en 1 clic.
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
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            role="status"
            aria-live="polite"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 pl-2.5 pr-1 py-0.5 shadow-2xs animate-fade-in"
          >
            <span className="relative flex size-2 shrink-0" aria-hidden="true">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex rounded-full size-2 bg-amber-500" />
            </span>
            <ZapOff className="size-3 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300 whitespace-nowrap">
              Auto-asignación apagada
            </span>
            <button
              type="button"
              disabled={updating}
              onClick={() => void onActivate()}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-600 hover:bg-amber-500 active:scale-[0.97] text-white text-[10px] font-bold transition-all cursor-pointer disabled:opacity-50 shrink-0"
            >
              {updating ? (
                <RefreshCw className="size-2.5 animate-spin" />
              ) : (
                <Zap className="size-2.5 fill-current" />
              )}
              <span>{updating ? "Activando…" : "Activar"}</span>
            </button>
          </div>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-xs text-xs">
          Estás en línea, pero no recibirás nuevos casos automáticamente hasta activar este
          parámetro.
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
