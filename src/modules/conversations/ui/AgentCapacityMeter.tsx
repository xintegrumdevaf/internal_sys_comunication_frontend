import { useEffect, useMemo, useState } from "react";
import { Gauge, CheckCircle2, AlertTriangle } from "lucide-react";
import type { ConversationDto } from "@/modules/conversations/domain/conversation";
import { computeAgentCapacityBreakdown } from "@/modules/conversations/domain/agent-capacity";
import { listConversations } from "@/modules/conversations/infrastructure/conversation.gateway";
import type { DepartmentDto } from "@/modules/identity/domain/department";
import { subscribeRealtimeEvents } from "@/modules/realtime/infrastructure/realtime-bus";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

type AgentCapacityMeterProps = {
  agentId: string;
  agentLabel?: string;
  primaryDepartmentId?: string | null;
  activeDepartmentIds?: string[];
  departments: DepartmentDto[];
  /** Conversaciones actualmente cargadas en la bandeja (para reacción inmediata). */
  inboxConversations: ConversationDto[];
  /** Si la bandeja está filtrada por área o en otra pestaña (resueltas/cerradas/espera), consulta global en vivo. */
  isFilteredOrNonOpenTab: boolean;
};

export function AgentCapacityMeter({
  agentId,
  agentLabel,
  primaryDepartmentId,
  activeDepartmentIds,
  departments,
  inboxConversations,
  isFilteredOrNonOpenTab,
}: AgentCapacityMeterProps) {
  const [globalOpenConvs, setGlobalOpenConvs] = useState<ConversationDto[] | null>(null);

  useEffect(() => {
    let active = true;
    const fetchAgentOpen = () => {
      void listConversations({ status: "open", userId: agentId }, { background: true })
        .then((res) => {
          if (active) setGlobalOpenConvs(res);
        })
        .catch(() => {
          /* mantener último valor conocido */
        });
    };

    fetchAgentOpen();
    const unsubscribe = subscribeRealtimeEvents((ev) => {
      if (
        ev.type === "HUMAN_ASSIGNED" ||
        ev.type === "CASE_CLAIMED" ||
        ev.type === "CASE_ESCALATED" ||
        ev.type === "AUTOMATION_ENABLED" ||
        ev.type === "AUTOMATION_DISABLED"
      ) {
        fetchAgentOpen();
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [agentId, inboxConversations]);

  const sourceConversations = useMemo(() => {
    if (!isFilteredOrNonOpenTab) {
      return inboxConversations;
    }
    return globalOpenConvs ?? inboxConversations;
  }, [isFilteredOrNonOpenTab, globalOpenConvs, inboxConversations]);

  const { totalActive, totalCapacity, freeSlots, byDepartment } = useMemo(
    () =>
      computeAgentCapacityBreakdown({
        agentId,
        conversations: sourceConversations,
        departments,
        primaryDepartmentId,
        activeDepartmentIds,
      }),
    [agentId, sourceConversations, departments, primaryDepartmentId, activeDepartmentIds],
  );

  const ratio = totalCapacity > 0 ? Math.min(1, totalActive / totalCapacity) : 0;
  const pct = Math.round(ratio * 100);
  const isFull = freeSlots === 0 && totalCapacity > 0;
  const isWarning = !isFull && pct >= 70;

  const tone = isFull
    ? {
        border: "border-rose-500/35 bg-rose-500/5",
        bar: "bg-rose-500",
        slotFilled: "bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.45)]",
        badge: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
        icon: <AlertTriangle className="size-3.5 text-rose-500 shrink-0" />,
        statusText: "Cupo lleno",
      }
    : isWarning
      ? {
          border: "border-amber-500/35 bg-amber-500/5",
          bar: "bg-amber-500",
          slotFilled: "bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.4)]",
          badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
          icon: <Gauge className="size-3.5 text-amber-500 shrink-0" />,
          statusText: `${freeSlots} ${freeSlots === 1 ? "libre" : "libres"}`,
        }
      : {
          border: "border-emerald-500/25 bg-emerald-500/5",
          bar: "bg-emerald-500",
          slotFilled: "bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.4)]",
          badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
          icon: <CheckCircle2 className="size-3.5 text-emerald-500 shrink-0" />,
          statusText: `${freeSlots} ${freeSlots === 1 ? "libre" : "libres"}`,
        };

  const singleDept = byDepartment.length === 1 ? byDepartment[0] : null;
  const renderSlotDots = totalCapacity > 0 && totalCapacity <= 12;

  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            className={`mt-2 pt-2 border-t border-border/60 flex flex-wrap items-center justify-between gap-2.5 rounded-lg px-2.5 py-1.5 border transition-colors duration-300 ${tone.border}`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {tone.icon}
              <span className="text-[11px] font-bold text-foreground whitespace-nowrap">
                {agentLabel ? `Cupo de ${agentLabel}:` : "Mi cupo activo:"}
              </span>
              {singleDept && (
                <span className="text-[11px] text-muted-foreground font-medium truncate">
                  {singleDept.departmentName}
                </span>
              )}
              <span className="font-mono text-xs font-extrabold text-foreground">
                {totalActive} / {totalCapacity}
              </span>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${tone.badge}`}
              >
                {tone.statusText}
              </span>
            </div>

            <div className="flex items-center gap-2.5 flex-1 min-w-[160px] max-w-md justify-end">
              {renderSlotDots ? (
                <div
                  className="flex items-center gap-1"
                  aria-label={`${totalActive} de ${totalCapacity} cupos ocupados`}
                >
                  {Array.from({ length: totalCapacity }).map((_, idx) => {
                    const filled = idx < totalActive;
                    return (
                      <span
                        key={idx}
                        className={`h-2.5 w-3.5 rounded-xs transition-all duration-300 ${
                          filled ? tone.slotFilled : "bg-muted-foreground/20"
                        }`}
                      />
                    );
                  })}
                </div>
              ) : (
                <div className="flex-1 max-w-[180px] h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${tone.bar}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              )}

              {byDepartment.length > 1 && (
                <div className="hidden xl:flex items-center gap-1.5 flex-wrap">
                  {byDepartment.map((item) => (
                    <span
                      key={item.departmentId}
                      className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-background/80 border border-border/70 text-muted-foreground"
                    >
                      {item.departmentName}:{" "}
                      <strong className="font-mono text-foreground">
                        {item.activeCount}/{item.maxCapacity}
                      </strong>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-xs text-xs">
          Cuenta únicamente casos en atención humana activa ({totalActive} de {totalCapacity}). Al
          resolver, cerrar o poner en espera un caso, tu cupo se libera automáticamente para seguir
          gestionando.
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
