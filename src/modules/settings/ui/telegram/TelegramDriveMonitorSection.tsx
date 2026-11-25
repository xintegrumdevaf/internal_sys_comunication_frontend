import {
  BellRing,
  Clock,
  ExternalLink,
  FileSpreadsheet,
  FolderSync,
  RefreshCw,
  UserCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type {
  DriveFileSyncStatusResponse,
  DriveMonitoredFileConfig,
  TelegramDriveMonitorSettings,
} from "../../domain/settings.types";
import { DEFAULT_TELEGRAM_DRIVE_MONITOR } from "../../domain/telegram-settings.defaults";

interface TelegramDriveMonitorSectionProps {
  driveMonitor?: TelegramDriveMonitorSettings;
  driveStatus: DriveFileSyncStatusResponse | null;
  loadingDriveStatus: boolean;
  defaultChatId: string;
  testingAlertCategory: string | null;
  onUpdateDriveMonitor: (updates: Partial<TelegramDriveMonitorSettings>) => void;
  onUpdateDriveFile: (key: string, updates: Partial<DriveMonitoredFileConfig>) => void;
  onRefreshStatus: () => void;
  onTestDriveAlert: () => void;
}

export function TelegramDriveMonitorSection({
  driveMonitor = DEFAULT_TELEGRAM_DRIVE_MONITOR,
  driveStatus,
  loadingDriveStatus,
  defaultChatId,
  testingAlertCategory,
  onUpdateDriveMonitor,
  onUpdateDriveFile,
  onRefreshStatus,
  onTestDriveAlert,
}: TelegramDriveMonitorSectionProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b pb-2">
        <div className="flex items-center gap-2">
          <FolderSync className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <h3 className="text-sm font-semibold tracking-wide uppercase text-foreground">
            Monitor de Archivos en Google Drive (n8n)
          </h3>
          <Badge variant={driveMonitor.enabled ? "default" : "secondary"} className="text-xs">
            {driveMonitor.enabled ? "Activo" : "Pausado"}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRefreshStatus}
            disabled={loadingDriveStatus}
            className="gap-1.5 h-8 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingDriveStatus ? "animate-spin" : ""}`} />
            Actualizar Estado
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onTestDriveAlert}
            disabled={testingAlertCategory === "DRIVE_SYNC" || !defaultChatId}
            className="gap-1.5 h-8 text-xs"
          >
            {testingAlertCategory === "DRIVE_SYNC" ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <BellRing className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            )}
            Simular Alerta
          </Button>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Supervisa automáticamente las hojas de Google Drive que alimentan a n8n (
        <code>CONTRATOS</code> / pestaña <code>ReporteContratos</code> y <code>CARTERA</code>).
        Notifica al grupo quién realizó una edición y a qué hora, o avisa si supera el límite de
        horas sin cambios.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="flex items-center justify-between p-3.5 rounded-lg border bg-muted/20 gap-3">
          <div className="space-y-0.5">
            <Label htmlFor="drive-monitor-enabled" className="text-xs font-semibold cursor-pointer">
              Activar Supervisión Drive
            </Label>
            <p className="text-[11px] text-muted-foreground">
              Registra cambios reportados por el flujo n8n.
            </p>
          </div>
          <Switch
            id="drive-monitor-enabled"
            checked={driveMonitor.enabled}
            onCheckedChange={(checked) => onUpdateDriveMonitor({ enabled: checked })}
          />
        </div>

        <div className="flex items-center justify-between p-3.5 rounded-lg border bg-muted/20 gap-3">
          <div className="space-y-0.5">
            <Label htmlFor="drive-notify-mod" className="text-xs font-semibold cursor-pointer">
              Avisar al Modificar
            </Label>
            <p className="text-[11px] text-muted-foreground">
              Envía alerta inmediata con fecha, hora y editor.
            </p>
          </div>
          <Switch
            id="drive-notify-mod"
            checked={driveMonitor.notifyOnModification}
            onCheckedChange={(checked) => onUpdateDriveMonitor({ notifyOnModification: checked })}
          />
        </div>

        <div className="flex items-center justify-between p-3.5 rounded-lg border bg-muted/20 gap-3">
          <div className="space-y-1 flex-1">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="drive-notify-stale" className="text-xs font-semibold cursor-pointer">
                Alerta sin Cambios (Horas)
              </Label>
              <Switch
                id="drive-notify-stale"
                checked={driveMonitor.notifyOnStale}
                onCheckedChange={(checked) => onUpdateDriveMonitor({ notifyOnStale: checked })}
              />
            </div>
            <div className="flex items-center gap-2 pt-1">
              <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <Input
                id="drive-stale-hours"
                type="number"
                min={1}
                max={720}
                value={driveMonitor.staleThresholdHours}
                onChange={(e) =>
                  onUpdateDriveMonitor({
                    staleThresholdHours: Math.max(1, Math.min(720, Number(e.target.value) || 1)),
                  })
                }
                className="h-7 w-20 text-xs font-mono"
              />
              <span className="text-[11px] text-muted-foreground">horas límite</span>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {driveMonitor.files.map((fileCfg) => {
          const live = driveStatus?.files.find((item) => item.fileKey === fileCfg.key);
          const effectiveThreshold =
            fileCfg.staleThresholdHours ?? driveMonitor.staleThresholdHours;

          return (
            <div
              key={fileCfg.key}
              className="flex flex-col gap-3 p-3.5 rounded-lg border bg-card hover:bg-muted/10 transition-colors"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Switch
                    id={`drive-file-switch-${fileCfg.key}`}
                    checked={fileCfg.enabled}
                    onCheckedChange={(checked) =>
                      onUpdateDriveFile(fileCfg.key, { enabled: checked })
                    }
                  />
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-foreground">{fileCfg.label}</span>
                      <Badge variant="outline" className="text-[10px] font-mono">
                        {fileCfg.key}
                      </Badge>
                      {live?.lastModifiedTime ? (
                        live.isStale ? (
                          <Badge variant="destructive" className="text-[10px]">
                            Desactualizado ({live.elapsedLabel || `${live.elapsedHours ?? "?"}h`} /{" "}
                            lím. {effectiveThreshold}h)
                          </Badge>
                        ) : (
                          <Badge className="bg-emerald-600 text-white text-[10px]">
                            Al día (hace {live.elapsedLabel || `${live.elapsedHours ?? 0}h`})
                          </Badge>
                        )
                      ) : (
                        <Badge variant="secondary" className="text-[10px]">
                          Sin reporte de n8n aún
                        </Badge>
                      )}
                    </div>
                    {fileCfg.expectedSheetName && (
                      <p className="text-[11px] text-muted-foreground">
                        Pestaña esperada: <code>{fileCfg.expectedSheetName}</code>
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 lg:w-[430px]">
                  <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground font-medium">
                      Nombre Archivo en Drive
                    </Label>
                    <Input
                      value={fileCfg.expectedFileName}
                      onChange={(e) =>
                        onUpdateDriveFile(fileCfg.key, { expectedFileName: e.target.value })
                      }
                      placeholder={fileCfg.key}
                      className="h-8 text-xs font-medium"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground font-medium">
                      Temporizador Propio (horas)
                    </Label>
                    <Input
                      type="number"
                      min={1}
                      max={720}
                      value={fileCfg.staleThresholdHours ?? ""}
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        onUpdateDriveFile(fileCfg.key, {
                          staleThresholdHours:
                            raw === "" ? null : Math.max(1, Math.min(720, Number(raw) || 1)),
                        });
                      }}
                      placeholder={`Global (${driveMonitor.staleThresholdHours}h)`}
                      className="h-8 text-xs font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t text-xs text-muted-foreground">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                    <span>
                      Última modificación:{" "}
                      <strong className="text-foreground">
                        {live?.formattedModifiedTime || "Sin datos todavía"}
                      </strong>
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <UserCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>
                      Modificado por:{" "}
                      <strong className="text-foreground">
                        {live?.lastModifiedBy || live?.lastModifiedByEmail || "N/D"}
                      </strong>
                    </span>
                  </span>
                </div>

                {live?.webViewLink && (
                  <a
                    href={live.webViewLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 hover:underline font-medium"
                  >
                    <span>Ver en Drive</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
