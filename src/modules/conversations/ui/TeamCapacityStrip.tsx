import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Users } from "lucide-react";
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

  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  if (rows.length === 0) {
    return null;
  }

  const MAX_VISIBLE = 6;
  const visibleRows = rows.slice(0, MAX_VISIBLE);
  const hiddenCount = Math.max(0, rows.length - MAX_VISIBLE);

  const formatCompactName = (fullName: string) => {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length <= 1) return fullName;
    return `${parts[0]} ${parts[1][0]}.`;
  };

  return (
    <div
      className="mt-2 pt-2 border-t border-border/60 flex items-center gap-1.5 min-w-0 relative"
      ref={popoverRef}
    >
      <div className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground shrink-0 mr-0.5">
        <Users className="size-3.5 text-primary" />
        <span>Equipo ({rows.length}):</span>
      </div>

      <div className="flex items-center gap-1.5 min-w-0 overflow-hidden flex-1">
        {visibleRows.map((r) => {
          const isFull = r.load >= r.maxCap;
          const isHigh = !isFull && r.maxCap > 0 && r.load / r.maxCap >= 0.7;
          const pct = r.maxCap > 0 ? Math.min(100, Math.round((r.load / r.maxCap) * 100)) : 0;
          const badgeStyle = isFull
            ? "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
            : isHigh
              ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
          const barColor = isFull ? "bg-rose-500" : isHigh ? "bg-amber-500" : "bg-emerald-500";

          return (
            <button
              key={r.agentId}
              type="button"
              onClick={() => onSelectAgent?.(r.agentId)}
              title={`${r.name}: ${r.load} de ${r.maxCap} cupos ocupados (clic para filtrar sus chats)`}
              className={`relative overflow-hidden inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold transition-all hover:shadow-xs cursor-pointer shrink-0 ${badgeStyle}`}
            >
              <span
                className={`size-1.5 rounded-full shrink-0 ${
                  r.online
                    ? r.autoAssign
                      ? "bg-emerald-500 animate-pulse"
                      : "bg-sky-500"
                    : "bg-muted-foreground/50"
                }`}
              />
              <span className="truncate max-w-[100px]">{formatCompactName(r.name)}</span>
              <span className="font-mono font-extrabold">
                {r.load}/{r.maxCap}
              </span>
              <span
                className={`absolute bottom-0 left-0 h-[2px] ${barColor} opacity-70 transition-all`}
                style={{ width: `${pct}%` }}
              />
            </button>
          );
        })}
      </div>

      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-border bg-muted/60 hover:bg-muted text-[11px] font-semibold text-foreground transition-colors cursor-pointer shrink-0"
          title="Ver todos los asesores del equipo"
        >
          <span>+{hiddenCount} más</span>
          <ChevronDown className={`size-3 transition-transform ${isOpen ? "rotate-180" : ""}`} />
        </button>
      )}

      {isOpen && (
        <div className="absolute right-0 top-full mt-1.5 z-50 w-[340px] sm:w-[440px] max-h-[320px] overflow-y-auto rounded-xl border border-border bg-popover p-3 shadow-xl">
          <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-border/60">
            <span className="text-xs font-bold text-foreground">
              Carga del equipo ({rows.length} asesores)
            </span>
            <span className="text-[10px] text-muted-foreground">Clic para filtrar</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {rows.map((r) => {
              const isFull = r.load >= r.maxCap;
              const isHigh = !isFull && r.maxCap > 0 && r.load / r.maxCap >= 0.7;
              const pct = r.maxCap > 0 ? Math.min(100, Math.round((r.load / r.maxCap) * 100)) : 0;
              const barColor = isFull ? "bg-rose-500" : isHigh ? "bg-amber-500" : "bg-emerald-500";

              return (
                <button
                  key={r.agentId}
                  type="button"
                  onClick={() => {
                    onSelectAgent?.(r.agentId);
                    setIsOpen(false);
                  }}
                  className="flex flex-col gap-1 p-2 rounded-lg border border-border/60 bg-card/60 hover:bg-accent/50 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`size-1.5 rounded-full shrink-0 ${
                          r.online
                            ? r.autoAssign
                              ? "bg-emerald-500 animate-pulse"
                              : "bg-sky-500"
                            : "bg-muted-foreground/50"
                        }`}
                      />
                      <span className="text-[11px] font-semibold truncate text-foreground">
                        {r.name}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono font-bold text-muted-foreground shrink-0">
                      {r.load}/{r.maxCap}
                    </span>
                  </div>
                  <div className="w-full h-1 rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColor} transition-all`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
