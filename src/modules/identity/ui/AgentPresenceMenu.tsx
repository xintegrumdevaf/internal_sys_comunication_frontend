import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Coffee, Radio, Zap } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import type { AgentAvailabilityStatus } from "@/modules/identity/domain/agent";
import type { DepartmentDto } from "@/modules/identity/domain/department";

type AgentPresenceMenuProps = {
  availabilityStatus: AgentAvailabilityStatus;
  autoAssignEnabled: boolean;
  activeDepartmentIds: string[];
  primaryDepartmentId: string | null;
  userDepartments: DepartmentDto[];
  updating: boolean;
  onChangePresence: (status: "available" | "paused") => Promise<unknown>;
  onChangeAutoAssign: (enabled: boolean) => Promise<unknown>;
  onToggleDepartmentQueue: (deptId: string) => Promise<unknown>;
};

export function AgentPresenceMenu({
  availabilityStatus,
  autoAssignEnabled,
  activeDepartmentIds,
  primaryDepartmentId,
  userDepartments,
  updating,
  onChangePresence,
  onChangeAutoAssign,
  onToggleDepartmentQueue,
}: AgentPresenceMenuProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const isOnline = availabilityStatus === "available";
  const activeQueuesCount = useMemo(
    () => userDepartments.filter((d) => activeDepartmentIds.includes(d.id)).length,
    [userDepartments, activeDepartmentIds],
  );

  const summaryLabel = useMemo(() => {
    if (!isOnline) return "En pausa";
    if (!autoAssignEnabled) return "En línea · Manual";
    if (userDepartments.length > 1) {
      return activeQueuesCount === 1
        ? `En línea · ${userDepartments.find((d) => activeDepartmentIds.includes(d.id))?.name ?? "1 cola"}`
        : `En línea · ${activeQueuesCount} colas`;
    }
    return "En línea · Auto";
  }, [isOnline, autoAssignEnabled, userDepartments, activeQueuesCount, activeDepartmentIds]);

  const pillClasses = !isOnline
    ? "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300 hover:bg-amber-500/15"
    : autoAssignEnabled
      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20"
      : "bg-sky-500/10 border-sky-500/30 text-sky-700 dark:text-sky-300 hover:bg-sky-500/15";

  const dotClasses = !isOnline
    ? "bg-amber-500"
    : autoAssignEnabled
      ? "bg-emerald-500 animate-pulse ring-2 ring-emerald-500/20"
      : "bg-sky-500";

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        disabled={updating}
        onClick={() => setOpen((v) => !v)}
        title="Gestionar presencia (disponibilidad) y asignación automática de casos"
        className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-semibold transition-all shadow-xs cursor-pointer ${pillClasses}`}
      >
        <span className={`size-2 rounded-full ${dotClasses}`} />
        <span className="hidden sm:inline font-bold">{summaryLabel}</span>
        <ChevronDown
          className="size-3 ml-0.5 opacity-75 transition-transform duration-200"
          style={{ transform: open ? "rotate(180deg)" : "none" }}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 bg-card border border-border rounded-xl shadow-xl overflow-hidden z-50 animate-fade-up p-3.5 space-y-3.5">
          {/* Bloque 1: Presencia / Disponibilidad */}
          <div className="space-y-2 pb-3 border-b border-border">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Presencia (Disponibilidad)
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  isOnline
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                }`}
              >
                {isOnline ? "En línea" : "En pausa"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={updating}
                onClick={() => void onChangePresence("available")}
                className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                  isOnline
                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 shadow-xs"
                    : "bg-muted/30 border-border text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                }`}
              >
                <Radio className="size-3.5" />
                En línea
              </button>
              <button
                type="button"
                disabled={updating}
                onClick={() => void onChangePresence("paused")}
                className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                  !isOnline
                    ? "bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300 shadow-xs"
                    : "bg-muted/30 border-border text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                }`}
              >
                <Coffee className="size-3.5" />
                En pausa
              </button>
            </div>

            <p className="text-[10px] text-muted-foreground leading-relaxed">
              Define si estás activo en turno. Al pasar a <strong>En pausa</strong> se apaga la
              asignación automática para que no ingresen nuevos casos.
            </p>
          </div>

          {/* Bloque 2: Asignación Automática */}
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Zap className="size-3.5 text-primary shrink-0" />
                  <span>Asignación automática</span>
                </div>
                <p className="text-[10px] text-muted-foreground mt-0.5 leading-relaxed">
                  {!isOnline
                    ? "Disponible cuando vuelvas a En línea."
                    : autoAssignEnabled
                      ? "Recibiendo casos nuevos automáticamente según tus cupos."
                      : "Apagada: sigues en línea pero solo atiendes casos manuales o ya asignados."}
                </p>
              </div>
              <Switch
                checked={autoAssignEnabled}
                disabled={updating || !isOnline}
                onCheckedChange={(checked) => void onChangeAutoAssign(checked)}
                aria-label="Asignación automática de casos"
              />
            </div>

            {userDepartments.length > 0 && (
              <div className="pt-2 border-t border-border/70">
                <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center justify-between">
                  <span>Colas de atención</span>
                  <span className="text-[9px] font-normal lowercase">
                    {activeQueuesCount} activas
                  </span>
                </div>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                  {userDepartments.map((dept) => {
                    const isPrimary = dept.id === primaryDepartmentId;
                    const isQueueActive = activeDepartmentIds.includes(dept.id);
                    return (
                      <div
                        key={dept.id}
                        className="flex items-center justify-between p-2 rounded-lg bg-muted/30 hover:bg-muted/50 border border-border/60 transition-colors"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="text-xs font-semibold text-foreground truncate flex items-center gap-1.5">
                            <span className="truncate">{dept.name}</span>
                            <span
                              className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase shrink-0 ${
                                isPrimary
                                  ? "bg-primary/10 text-primary border border-primary/20"
                                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                              }`}
                            >
                              {isPrimary ? "Principal" : "Suplente"}
                            </span>
                          </div>
                          <div className="text-[10px] text-muted-foreground">
                            {isQueueActive ? "Cola habilitada" : "Cola desactivada"}
                          </div>
                        </div>
                        <Switch
                          checked={isQueueActive}
                          disabled={updating || !isOnline}
                          onCheckedChange={() => void onToggleDepartmentQueue(dept.id)}
                          aria-label={`Activar cola ${dept.name}`}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
