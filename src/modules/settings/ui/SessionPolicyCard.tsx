import { useEffect, useState } from "react";
import { Clock, ShieldCheck, Save, RefreshCw, Info } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  getAdminSessionPolicy,
  updateAdminSessionPolicy,
  type SessionPolicyDto,
} from "@/modules/identity/infrastructure/auth.gateway";

const PRESET_MINUTES = [
  { label: "1 hora", minutes: 60 },
  { label: "2 horas", minutes: 120 },
  { label: "3 horas", minutes: 180 },
  { label: "4 horas", minutes: 240 },
];

function formatMinutesLabel(minutes: number): string {
  const safe = Math.max(1, Math.round(minutes));
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs === 0) return `${mins} min`;
  if (mins === 0) return `${hrs} ${hrs === 1 ? "hora" : "horas"}`;
  return `${hrs} h ${mins} min`;
}

export function SessionPolicyCard() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<SessionPolicyDto>({
    inactivityTimeoutMinutes: 120,
    tabCloseGraceSeconds: 25,
  });
  const [draft, setDraft] = useState<SessionPolicyDto>({
    inactivityTimeoutMinutes: 120,
    tabCloseGraceSeconds: 25,
  });

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    void getAdminSessionPolicy()
      .then((policy) => {
        if (!mounted) return;
        setSaved(policy);
        setDraft(policy);
      })
      .catch(() => {
        if (mounted) toast.error("No se pudo cargar la política de sesiones");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const isDirty =
    draft.inactivityTimeoutMinutes !== saved.inactivityTimeoutMinutes ||
    draft.tabCloseGraceSeconds !== saved.tabCloseGraceSeconds;

  const handleSave = async () => {
    const minutes = Math.min(720, Math.max(5, Number(draft.inactivityTimeoutMinutes) || 120));
    const grace = Math.min(120, Math.max(10, Number(draft.tabCloseGraceSeconds) || 25));

    setSaving(true);
    try {
      const updated = await updateAdminSessionPolicy({
        inactivityTimeoutMinutes: minutes,
        tabCloseGraceSeconds: grace,
      });
      setSaved(updated);
      setDraft(updated);
      toast.success("Política de sesiones y seguridad guardada");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo guardar la configuración");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="border-border bg-card">
      <CardHeader className="border-b border-border/60 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0">
              <ShieldCheck className="size-5" />
            </div>
            <div>
              <CardTitle className="text-base">Política de Sesiones y Seguridad</CardTitle>
              <CardDescription>
                Controla el cierre automático por inactividad y al cerrar la pestaña del navegador.
              </CardDescription>
            </div>
          </div>
          {isDirty && (
            <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 animate-pulse">
              Cambios sin guardar
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-6 space-y-6">
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground py-6">
            <RefreshCw className="size-4 animate-spin" />
            Cargando configuración de sesiones…
          </div>
        ) : (
          <>
            {/* Temporizador de inactividad */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label
                  htmlFor="session-inactivity-minutes"
                  className="text-sm font-semibold flex items-center gap-1.5"
                >
                  <Clock className="size-4 text-primary" />
                  Tiempo máximo sin actividad (minutos)
                </Label>
                <Badge variant="outline" className="font-mono text-xs">
                  Equivale a {formatMinutesLabel(draft.inactivityTimeoutMinutes)}
                </Badge>
              </div>

              <div className="flex flex-wrap gap-2">
                {PRESET_MINUTES.map((preset) => {
                  const active = draft.inactivityTimeoutMinutes === preset.minutes;
                  return (
                    <Button
                      key={preset.minutes}
                      type="button"
                      size="sm"
                      variant={active ? "default" : "outline"}
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, inactivityTimeoutMinutes: preset.minutes }))
                      }
                    >
                      {preset.label}
                    </Button>
                  );
                })}
              </div>

              <div className="max-w-xs">
                <Input
                  id="session-inactivity-minutes"
                  type="number"
                  min={5}
                  max={720}
                  value={draft.inactivityTimeoutMinutes}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      inactivityTimeoutMinutes: Number(e.target.value),
                    }))
                  }
                />
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">
                Si un agente no realiza interacciones reales (teclado, mouse o acciones en la app)
                durante este tiempo, su sesión se revoca automáticamente, su presencia pasa a{" "}
                <strong>Desconectado</strong>, se apaga su asignación automática y no podrá atender
                ni recibir nuevos casos hasta volver a iniciar sesión.
              </p>
            </div>

            {/* Ventana de gracia por cierre de pestaña */}
            <div className="space-y-2.5 pt-4 border-t border-border/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="session-tab-grace-seconds" className="text-sm font-semibold">
                  Ventana de gracia al cerrar pestaña (segundos)
                </Label>
                <Badge variant="outline" className="font-mono text-xs">
                  {draft.tabCloseGraceSeconds} seg
                </Badge>
              </div>

              <div className="max-w-xs">
                <Input
                  id="session-tab-grace-seconds"
                  type="number"
                  min={10}
                  max={120}
                  value={draft.tabCloseGraceSeconds}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      tabCloseGraceSeconds: Number(e.target.value),
                    }))
                  }
                />
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">
                Permite recargar la página (F5) o reconectarse brevemente sin perder la sesión. Si
                la pestaña permanece cerrada pasado este tiempo, la sesión se cierra con motivo{" "}
                <strong>Pestaña cerrada</strong>.
              </p>
            </div>

            <div className="flex items-start gap-2.5 rounded-lg border border-sky-500/20 bg-sky-500/5 p-3 text-xs text-muted-foreground">
              <Info className="size-4 text-sky-500 shrink-0 mt-0.5" />
              <span>
                El historial completo de inicios de sesión, salidas, motivos de cierre y duración
                conectada se registra automáticamente en{" "}
                <strong>Auditoría → Sesiones y Conexiones</strong>.
              </span>
            </div>
          </>
        )}
      </CardContent>

      <CardFooter className="border-t border-border/60 pt-4 flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">
          Rango permitido: 5 a 720 minutos (inactividad) · 10 a 120 segundos (cierre de pestaña).
        </span>
        <Button
          type="button"
          onClick={() => void handleSave()}
          disabled={loading || saving || !isDirty}
          className={isDirty ? "ring-2 ring-amber-500/40" : ""}
        >
          {saving ? (
            <RefreshCw className="size-4 mr-2 animate-spin" />
          ) : (
            <Save className="size-4 mr-2" />
          )}
          Guardar política
        </Button>
      </CardFooter>
    </Card>
  );
}
