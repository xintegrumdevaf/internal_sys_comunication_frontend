import { useMemo } from "react";
import { Users } from "lucide-react";
import type { ConversationDto } from "@/modules/conversations/domain/conversation";
import type { DepartmentDto } from "@/modules/identity/domain/department";
import type { SessionUser } from "@/modules/identity/domain/session";

type TeamCapacityStripProps = {
  conversations: ConversationDto[];
  departments: DepartmentDto[];
  agents: SessionUser[];
  selectedDepartmentId?: string;
  onSelectAgent?: (agentId: string) => void;
};

/**
 * Vista compacta para Admin / Supervisor cuando observa "Todos los agentes":
 * muestra en vivo cuántos casos HUMAN_ACTIVE tiene asignado cada agente conectado o con carga,
 * contra el tope de su departamento. Al hacer clic en un asesor, filtra la bandeja por ese asesor.
 */
export function TeamCapacityStrip({
  conversations,
  departments,
  agents,
  selectedDepartmentId,
  onSelectAgent,
}: TeamCapacityStripProps) {
  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);

  const rows = useMemo(() => {
    const activeByAgent = new Map<string, number>();

    for (const conv of conversations) {
      if (conv.status !== "open") continue;
      const ac = conv.activeCase;
      if (!ac || ac.status !== "HUMAN_ACTIVE" || !ac.assignedAgentId || ac.scheduledAt) continue;
      if (selectedDepartmentId && ac.departmentId !== selectedDepartmentId) continue;
      activeByAgent.set(ac.assignedAgentId, (activeByAgent.get(ac.assignedAgentId) ?? 0) + 1);
    }

    const eligible = agents
      .filter((a) => {
        if (!a.active || a.role === "admin") return false;
        if (selectedDepartmentId) {
          const belongs =
            a.primaryDepartmentId === selectedDepartmentId ||
            a.departmentIds.includes(selectedDepartmentId);
          if (!belongs) return false;
        }
        const load = activeByAgent.get(a.id) ?? 0;
        return load > 0 || a.availabilityStatus === "available" || a.autoAssignEnabled;
      })
      .map((a) => {
        const load = activeByAgent.get(a.id) ?? 0;
        const targetDeptId = selectedDepartmentId ?? a.primaryDepartmentId;
        const maxCap =
          (targetDeptId ? deptMap.get(targetDeptId)?.maxConcurrentCases : undefined) ?? 6;
        return {
          agentId: a.id,
          name: a.name,
          load,
          maxCap,
          online: a.availabilityStatus === "available",
          autoAssign: a.autoAssignEnabled,
        };
      })
      .sort((a, b) => b.load - a.load || a.name.localeCompare(b.name, "es"));

    return eligible;
  }, [conversations, agents, selectedDepartmentId, deptMap]);

  if (rows.length === 0) {
    return (
      <div className="mt-2 pt-2 border-t border-border/60 flex items-center gap-2 text-[11px] text-muted-foreground">
        <Users className="size-3.5 text-primary shrink-0" />
        <span>Sin asesores con carga activa o en línea en este momento.</span>
      </div>
    );
  }

  return (
    <div className="mt-2 pt-2 border-t border-border/60 flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground shrink-0 mr-1">
        <Users className="size-3.5 text-primary" />
        <span>Cupos activos:</span>
      </div>

      {rows.map((r) => {
        const isFull = r.load >= r.maxCap;
        const isHigh = !isFull && r.maxCap > 0 && r.load / r.maxCap >= 0.7;
        const badgeStyle = isFull
          ? "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          : isHigh
            ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
            : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";

        return (
          <button
            key={r.agentId}
            type="button"
            onClick={() => onSelectAgent?.(r.agentId)}
            title={`${r.name}: ${r.load} de ${r.maxCap} cupos ocupados (clic para filtrar sus chats)`}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold transition-all hover:shadow-xs cursor-pointer ${badgeStyle}`}
          >
            <span
              className={`size-1.5 rounded-full ${
                r.online
                  ? r.autoAssign
                    ? "bg-emerald-500 animate-pulse"
                    : "bg-sky-500"
                  : "bg-muted-foreground/50"
              }`}
            />
            <span className="max-w-[130px] truncate">{r.name}</span>
            <span className="font-mono font-extrabold">
              {r.load}/{r.maxCap}
            </span>
          </button>
        );
      })}
    </div>
  );
}
