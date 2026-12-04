import { Database, Info, ListChecks, Terminal } from "lucide-react";
import { StateDiffViewer } from "@/modules/audit/ui/StateDiffViewer";
import { auditActionLabel } from "@/modules/audit/domain/audit-event";
import type { AuditEvent } from "@/types/audit";

interface AuditEventDetailPanelProps {
  event: AuditEvent;
}

const RESOURCE_TYPE_LABELS: Record<string, string> = {
  case: "Caso",
  conversation: "Conversación",
  department: "Departamento",
  agent: "Agente",
  n8n_workflow: "Flujo n8n",
  settings: "Configuración",
  campaign: "Campaña",
};

export function AuditEventDetailPanel({ event }: AuditEventDetailPanelProps) {
  const timestamp = event.occurredAt || event.createdAt;
  const hasDiff = Boolean(event.beforeState || event.afterState);
  const hasMeta = event.metadata && Object.keys(event.metadata).length > 0;
  const details = event.details ?? [];
  const resourceTypeLabel = RESOURCE_TYPE_LABELS[event.resourceType] ?? event.resourceType;

  const fallbackSummary = `${event.actor?.name || "El sistema"} ejecutó "${auditActionLabel(event.action, event.metadata)}" sobre ${event.resourceLabel || `${resourceTypeLabel} (${event.resourceId})`}.`;
  const explanation = event.summary?.trim() || fallbackSummary;

  return (
    <div className="space-y-4">
      {/* Explicación en lenguaje claro para el usuario final */}
      <div className="p-3.5 rounded-xl border border-primary/25 bg-primary/5 flex items-start gap-3">
        <Info className="size-4 text-primary shrink-0 mt-0.5" />
        <div className="min-w-0 space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-primary block">
            ¿Qué ocurrió y por qué?
          </span>
          <p className="text-xs sm:text-sm text-foreground font-medium leading-relaxed">
            {explanation}
          </p>
        </div>
      </div>

      {/* Datos resueltos y legibles del evento */}
      {details.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <ListChecks className="size-3.5 text-primary" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Detalle del Evento
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {details.map((item, idx) => (
              <div
                key={`${item.label}-${idx}`}
                className="p-3 rounded-lg border border-border bg-card space-y-0.5"
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                  {item.label}
                </span>
                <p className="text-xs font-semibold text-foreground break-words">{item.value}</p>
                {item.technicalId && (
                  <p className="text-[10px] font-mono text-muted-foreground/80 truncate">
                    ID: {item.technicalId}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Trazabilidad técnica compacta */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="p-3 rounded-lg border border-border bg-card">
          <span className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">
            Recurso & Fecha
          </span>
          <p className="text-foreground text-xs font-semibold break-words">
            {event.resourceLabel || resourceTypeLabel}
          </p>
          <p className="text-muted-foreground text-[10px] font-mono mt-0.5 truncate">
            {event.resourceType} / {event.resourceId}
          </p>
          <p className="text-muted-foreground text-[10px] mt-1">
            Fecha:{" "}
            <span className="text-foreground font-semibold font-mono">
              {timestamp ? new Date(timestamp).toLocaleString("es-CO") : "N/A"}
            </span>
          </p>
          {event.correlationId && (
            <p className="text-muted-foreground text-[10px] font-mono mt-0.5 truncate">
              Correlation: {event.correlationId}
            </p>
          )}
        </div>

        <div className="p-3 rounded-lg border border-border bg-card">
          <span className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">
            Trazabilidad de Actor
          </span>
          <p className="text-foreground text-xs font-semibold">{event.actor?.name || "Sistema"}</p>
          <p className="text-muted-foreground text-[10px] mt-0.5">
            Rol: <span className="font-semibold text-foreground">{event.actor?.role || "N/A"}</span>{" "}
            ({event.actor?.type})
          </p>
          <p className="text-muted-foreground text-[10px] font-mono mt-0.5 truncate">
            ID: {event.actor?.id || "N/A"}
          </p>
        </div>

        <div className="p-3 rounded-lg border border-border bg-card">
          <span className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">
            Entorno de Red
          </span>
          <p className="text-foreground text-[11px] font-mono truncate">
            IP: {event.ipAddress || "Local / System"}
          </p>
          <p
            className="text-muted-foreground text-[10px] font-mono mt-1 truncate"
            title={event.userAgent || ""}
          >
            UA: {event.userAgent || "N/A"}
          </p>
        </div>
      </div>

      {/* Comparación de Estados (Diffs) */}
      {hasDiff && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Database className="size-3.5 text-primary" />
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Cambios de Estado (State Diff)
            </span>
          </div>
          <StateDiffViewer before={event.beforeState} after={event.afterState} />
        </div>
      )}

      {/* Metadatos técnicos JSON (colapsable para no saturar al usuario final) */}
      {hasMeta && (
        <details className="rounded-xl border border-border bg-card/60">
          <summary className="px-3.5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground cursor-pointer flex items-center gap-2 select-none">
            <Terminal className="size-3.5 text-primary" />
            <span>Ver metadatos técnicos (JSON)</span>
          </summary>
          <div className="px-3.5 pb-3.5">
            <pre className="p-3 rounded-lg border border-border bg-slate-950 text-slate-200 text-[11px] font-mono overflow-x-auto max-h-48">
              {JSON.stringify(event.metadata, null, 2)}
            </pre>
          </div>
        </details>
      )}
    </div>
  );
}
