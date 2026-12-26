import { useEffect, useMemo, useState } from "react";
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
  inboxConversations: ConversationDto[];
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
        shell: "border-rose-500/35 bg-rose-500/10",
        bar: "bg-rose-500",
        count: "text-rose-600 dark:text-rose-400",
        badge: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
        statusText: "Cupo lleno",
      }
    : isWarning
      ? {
          shell: "border-amber-500/30 bg-amber-500/10",
          bar: "bg-amber-500",
          count: "text-amber-600 dark:text-amber-400",
          badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
          statusText: `${freeSlots} ${freeSlots === 1 ? "libre" : "libres"}`,
        }
      : {
          shell: "border-emerald-500/25 bg-emerald-500/8",
          bar: "bg-emerald-500",
          count: "text-emerald-600 dark:text-emerald-400",
          badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
          statusText: `${freeSlots} ${freeSlots === 1 ? "libre" : "libres"}`,
        };

  const singleDept = byDepartment.length === 1 ? byDepartment[0] : null;
  const fullLabel = agentLabel ? `Cupo de ${agentLabel}` : "Mi cupo activo";

  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 transition-colors duration-300 cursor-default max-w-full ${tone.shell}`}
            aria-label={`${fullLabel}${singleDept ? ` · ${singleDept.departmentName}` : ""}: ${totalActive} de ${totalCapacity} (${tone.statusText})`}
          >
            <span className="text-[10px] font-semibold text-muted-foreground whitespace-nowrap truncate max-w-[96px]">
              {agentLabel ?? "Mi cupo"}
            </span>
            <div
              className="w-14 sm:w-16 h-1.5 rounded-full bg-muted overflow-hidden shrink-0"
              role="progressbar"
              aria-valuenow={totalActive}
              aria-valuemin={0}
              aria-valuemax={totalCapacity}
            >
              <div
                className={`h-full rounded-full transition-all duration-500 ${tone.bar}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span
              className={`font-mono text-[11px] font-extrabold tabular-nums shrink-0 ${tone.count}`}
            >
              {totalActive}/{totalCapacity}
            </span>
          </div>
        </TooltipTrigger>
        <TooltipContent
          side="bottom"
          align="end"
          className="max-w-xs p-3 text-xs space-y-1.5 bg-popover text-popover-foreground border border-border shadow-lg"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-foreground">
              {fullLabel}
              {singleDept ? ` · ${singleDept.departmentName}` : ""}
            </span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${tone.badge}`}>
              {tone.statusText}
            </span>
          </div>
          {byDepartment.length > 1 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {byDepartment.map((item) => (
                <span
                  key={item.departmentId}
                  className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-muted text-muted-foreground"
                >
                  {item.departmentName}{" "}
                  <strong className="font-mono text-foreground">
                    {item.activeCount}/{item.maxCapacity}
                  </strong>
                </span>
              ))}
            </div>
          )}
          <p className="text-[11px] text-muted-foreground leading-snug">
            Casos en atención humana activa ({totalActive} de {totalCapacity}). Al resolver, cerrar
            o poner en espera un caso, tu cupo se libera al instante.
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
