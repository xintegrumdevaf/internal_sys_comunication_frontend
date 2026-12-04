import React from "react";
import { Bot, Building2, UserCheck } from "lucide-react";
import { AutoResizeTextarea } from "@/components/ui/auto-resize-textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Department, DepartmentVisibility } from "@/modules/identity/domain/department";
import type { CaseItemForm } from "./DepartmentCaseFormCard";

export const DEFAULT_AI_WAITING_RESCUE_MINUTES = 15;

export interface DepartmentFormState {
  name: string;
  slug: string;
  description: string;
  visibility: DepartmentVisibility;
  maxConcurrentCases: number;
  fallbackDepartmentId: string | null;
  aiWaitingRescueMinutes: number | null;
  cases: CaseItemForm[];
}

interface DepartmentParamsCardProps {
  form: DepartmentFormState;
  autoSlugEnabled: boolean;
  aiCount: number;
  humanCount: number;
  departments?: Department[];
  currentDepartmentId?: string | null;
  onFormChange: (updater: (prev: DepartmentFormState) => DepartmentFormState) => void;
  onToggleAutoSlug: (enabled: boolean) => void;
}

export function DepartmentParamsCard({
  form,
  autoSlugEnabled,
  aiCount,
  humanCount,
  departments = [],
  currentDepartmentId,
  onFormChange,
  onToggleAutoSlug,
}: DepartmentParamsCardProps) {
  const fallbackCandidates = departments.filter((d) => d.active && d.id !== currentDepartmentId);
  return (
    <div className="space-y-4">
      <div className="p-4 sm:p-5 rounded-2xl border border-border/80 bg-card/70 backdrop-blur-xs space-y-4 shadow-xs">
        <div className="flex items-center gap-2 pb-3 border-b border-border/60">
          <Building2 className="size-4 text-primary" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
            Parámetros del Área
          </h3>
        </div>

        <div className="space-y-3.5">
          <label className="text-xs space-y-1 block">
            <span className="font-bold uppercase tracking-wider text-muted-foreground block text-[10px]">
              Nombre del Área
            </span>
            <input
              value={form.name}
              onChange={(e) => onFormChange((f) => ({ ...f, name: e.target.value }))}
              placeholder="Ej: Soporte Técnico"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs outline-none focus:ring-2 focus:ring-primary/20"
            />
          </label>

          <label className="text-xs space-y-1 block">
            <span className="font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between text-[10px]">
              <span>Slug Técnico</span>
              {autoSlugEnabled ? (
                <span className="text-[10px] text-primary/80 font-normal">auto</span>
              ) : (
                <button
                  type="button"
                  onClick={() => onToggleAutoSlug(true)}
                  className="text-[10px] text-muted-foreground hover:text-primary underline cursor-pointer"
                >
                  auto
                </button>
              )}
            </span>
            <input
              value={form.slug}
              onChange={(e) => {
                onToggleAutoSlug(false);
                onFormChange((f) => ({ ...f, slug: e.target.value }));
              }}
              placeholder="soporte-tecnico"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs font-mono outline-none focus:ring-2 focus:ring-primary/20"
            />
          </label>

          <div className="text-xs space-y-1 block">
            <span className="font-bold uppercase tracking-wider text-muted-foreground block text-[10px]">
              Visibilidad de Casos
            </span>
            <Select
              value={form.visibility}
              onValueChange={(val) =>
                onFormChange((f) => ({ ...f, visibility: val as DepartmentVisibility }))
              }
            >
              <SelectTrigger className="w-full rounded-xl text-xs">
                <SelectValue placeholder="Selecciona visibilidad" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="shared">Compartida (Visible para todos)</SelectItem>
                <SelectItem value="restricted">Restringida (Solo agentes del área)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <label className="text-xs space-y-1 block">
            <span className="font-bold uppercase tracking-wider text-muted-foreground block text-[10px]">
              Límite Casos / Asesor
            </span>
            <input
              type="number"
              min={1}
              max={50}
              value={form.maxConcurrentCases}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                onFormChange((f) => ({
                  ...f,
                  maxConcurrentCases: isNaN(val) ? 1 : Math.max(1, Math.min(50, val)),
                }));
              }}
              placeholder="6"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs outline-none focus:ring-2 focus:ring-primary/20"
            />
          </label>

          <div className="text-xs space-y-1 block">
            <span className="font-bold uppercase tracking-wider text-muted-foreground block text-[10px]">
              Departamento de Respaldo (Desborde)
            </span>
            <Select
              value={form.fallbackDepartmentId ?? "__none__"}
              onValueChange={(val) =>
                onFormChange((f) => ({
                  ...f,
                  fallbackDepartmentId: val === "__none__" ? null : val,
                }))
              }
            >
              <SelectTrigger className="w-full rounded-xl text-xs">
                <SelectValue placeholder="Sin respaldo (escalar a supervisión)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">Sin respaldo (escalar a supervisión)</SelectItem>
                {fallbackCandidates.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-[10px] text-muted-foreground block leading-snug pt-0.5">
              Si pasan 15 min sin asesores conectados en esta área, los casos en cola pasan a este
              respaldo (o a un supervisor en turno).
            </span>
          </div>

          <label className="text-xs space-y-1 block">
            <span className="font-bold uppercase tracking-wider text-muted-foreground block text-[10px]">
              Espera Máxima con IA (minutos)
            </span>
            <input
              type="number"
              min={1}
              max={1440}
              value={form.aiWaitingRescueMinutes ?? DEFAULT_AI_WAITING_RESCUE_MINUTES}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                onFormChange((f) => ({
                  ...f,
                  aiWaitingRescueMinutes: isNaN(val) ? 1 : Math.max(1, Math.min(1440, val)),
                }));
              }}
              placeholder={String(DEFAULT_AI_WAITING_RESCUE_MINUTES)}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs outline-none focus:ring-2 focus:ring-primary/20"
            />
            <span className="text-[10px] text-muted-foreground block leading-snug pt-0.5">
              Tiempo máximo esperando respuesta del cliente con IA antes de derivar automáticamente
              a este departamento (por defecto: {DEFAULT_AI_WAITING_RESCUE_MINUTES} min).
            </span>
          </label>

          <label className="text-xs space-y-1 block">
            <span className="font-bold uppercase tracking-wider text-muted-foreground block text-[10px]">
              Descripción o Rol Operativo
            </span>
            <AutoResizeTextarea
              minRows={3}
              value={form.description}
              onChange={(e) => onFormChange((f) => ({ ...f, description: e.target.value }))}
              placeholder="Ej: Área técnica encargada de atender caídas de enlace, lentitud o incidencias de fibra óptica."
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs outline-none focus:ring-2 focus:ring-primary/20 leading-relaxed"
            />
          </label>
        </div>
      </div>

      <div className="p-4 rounded-2xl border border-border/80 bg-card/60 backdrop-blur-xs space-y-2 text-xs shadow-xs">
        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
          Distribución de Casos
        </span>
        <div className="flex items-center justify-between text-muted-foreground pt-1">
          <span>Total Motivos:</span>
          <span className="font-bold text-foreground font-mono">{form.cases.length}</span>
        </div>
        <div className="flex items-center justify-between text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Bot className="size-3 text-primary" /> Asistido por IA:
          </span>
          <span className="font-bold text-primary font-mono">{aiCount}</span>
        </div>
        <div className="flex items-center justify-between text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <UserCheck className="size-3 text-amber-500" /> Directo a Humano:
          </span>
          <span className="font-bold text-amber-600 dark:text-amber-400 font-mono">
            {humanCount}
          </span>
        </div>
      </div>
    </div>
  );
}
