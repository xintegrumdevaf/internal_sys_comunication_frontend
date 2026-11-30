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
        shell: "border-rose-500/35 bg-rose-500/8",
        stroke: "stroke-rose-500",
        bar: "bg-rose-500",
        badge: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
        statusText: "Cupo lleno",
      }
    : isWarning
      ? {
          shell: "border-amber-500/35 bg-amber-500/8",
          stroke: "stroke-amber-500",
          bar: "bg-amber-500",
          badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
          statusText: `${freeSlots} ${freeSlots === 1 ? "libre" : "libres"}`,
        }
      : {
          shell: "border-emerald-500/30 bg-emerald-500/6",
          stroke: "stroke-emerald-500",
          bar: "bg-emerald-500",
          badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
          statusText: `${freeSlots} ${freeSlots === 1 ? "libre" : "libres"}`,
        };

  const singleDept = byDepartment.length === 1 ? byDepartment[0] : null;
  const radius = 10;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            className={`w-full flex flex-wrap items-center justify-between gap-2.5 rounded-xl border px-3 py-2 shadow-2xs transition-colors duration-300 ${tone.shell}`}
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              {/* Anillo SVG compacto de ocupación */}
              <div className="relative size-7 shrink-0 grid place-items-center" aria-hidden="true">
                <svg className="size-7 -rotate-90" viewBox="0 0 24 24">
                  <circle
                    cx="12"
                    cy="12"
                    r={radius}
                    fill="none"
                    strokeWidth="2.5"
                    className="stroke-muted-foreground/20"
                  />
                  <circle
                    cx="12"
                    cy="12"
                    r={radius}
                    fill="none"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className={`${tone.stroke} transition-all duration-500`}
                  />
                </svg>
                <span className="absolute text-[9px] font-mono font-extrabold text-foreground">
                  {totalActive}
                </span>
              </div>

              <div className="min-w-0 flex-1 leading-tight">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[11px] font-bold text-foreground truncate">
                    {agentLabel ? `Cupo de ${agentLabel}` : "Mi cupo activo"}
                  </span>
                  {singleDept && (
                    <span className="text-[10px] font-medium text-muted-foreground truncate">
                      · {singleDept.departmentName}
                    </span>
                  )}
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <div className="flex-1 max-w-[110px] h-1.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${tone.bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] font-extrabold text-foreground shrink-0">
                    {totalActive} / {totalCapacity}
                  </span>
                </div>
              </div>
            </div>

            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${tone.badge}`}
            >
              {tone.statusText}
            </span>

            {byDepartment.length > 1 && (
              <div className="w-full flex items-center gap-1.5 pt-1.5 border-t border-border/50 flex-wrap">
                {byDepartment.map((item) => (
                  <span
                    key={item.departmentId}
                    className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-background/80 border border-border/70 text-muted-foreground"
                  >
                    {item.departmentName}{" "}
                    <strong className="font-mono text-foreground">
                      {item.activeCount}/{item.maxCapacity}
                    </strong>
                  </span>
                ))}
              </div>
            )}
          </div>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-xs text-xs">
          Casos en atención humana activa ({totalActive} de {totalCapacity}). Al resolver, cerrar o
          poner en espera un caso, tu cupo se libera al instante.
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
