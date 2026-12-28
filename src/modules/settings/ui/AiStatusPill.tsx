import { useQuery } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { settingsApi } from "@/modules/settings/infrastructure/settings.api";
import { canAccessPath } from "@/modules/identity/application/access-control";
import { useSession } from "@/modules/identity/application/use-session";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

/**
 * Indicador global de conectividad del motor de IA en la barra superior,
 * visible para todos los roles (admin, manager, agent).
 */
export function AiStatusPill() {
  const session = useSession();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ["public-ai-status"],
    queryFn: settingsApi.getPublicAiStatus,
    enabled: Boolean(session),
    refetchInterval: 60_000,
    staleTime: 30_000,
    retry: false,
  });

  if (!session) return null;

  const canConfigure = canAccessPath(session, "/configuracion");
  const connected = Boolean(data?.connected);
  const configured = Boolean(data?.configured);

  const dotClass = isLoading
    ? "bg-muted-foreground/50 animate-pulse"
    : connected
      ? "bg-emerald-500 animate-pulse"
      : configured
        ? "bg-rose-500"
        : "bg-amber-500";

  const pillClass = connected
    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400"
    : configured
      ? "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-400"
      : "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400";

  const label = isLoading
    ? "IA…"
    : connected
      ? "IA conectada"
      : configured
        ? "IA sin conexión"
        : "IA sin configurar";

  const providerText = data?.provider ? data.provider.toUpperCase() : "Sin proveedor";
  const modelText = data?.model ? data.model : "Sin modelo";
  const tooltipTitle = isLoading
    ? "Verificando conexión con el motor de IA…"
    : connected
      ? `Motor de IA activo: ${providerText} · ${modelText}${data?.latencyMs != null ? ` (${data.latencyMs} ms)` : ""}`
      : `${data?.message || "Motor de IA desconectado"} (${providerText} · ${modelText})`;

  const content = (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold transition-colors ${
        isLoading ? "bg-background border-border text-muted-foreground" : pillClass
      } ${canConfigure ? "cursor-pointer hover:opacity-85" : "cursor-default"}`}
    >
      <span className={`size-2 rounded-full shrink-0 ${dotClass}`} />
      <Sparkles className="size-3 shrink-0" />
      <span className="hidden sm:inline">{label}</span>
    </span>
  );

  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          {canConfigure ? (
            <button
              type="button"
              onClick={() => void navigate({ to: "/configuracion", search: { tab: "ai" } })}
              aria-label={tooltipTitle}
            >
              {content}
            </button>
          ) : (
            <div aria-label={tooltipTitle}>{content}</div>
          )}
        </TooltipTrigger>
        <TooltipContent
          side="bottom"
          className="bg-popover text-popover-foreground border border-border shadow-md text-xs max-w-xs"
        >
          <p className="font-semibold">{label}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">{tooltipTitle}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
