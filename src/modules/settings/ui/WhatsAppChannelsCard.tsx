import { useState } from "react";
import {
  MessageSquare,
  Smartphone,
  Cloud,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
  Clock,
  Save,
  Check,
  Minus,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { WhatsAppChannelSettings, TestConnectionResult } from "../domain/settings.types";

export interface WhatsAppChannelsCardProps {
  channels: WhatsAppChannelSettings;
  setChannels: React.Dispatch<React.SetStateAction<WhatsAppChannelSettings>>;
  handleSaveChannels: () => Promise<void>;
  savingChannels: boolean;
  handleTestChannels: () => Promise<void>;
  testingChannels: boolean;
  channelTestResult: TestConnectionResult | null;
}

export function WhatsAppChannelsCard({
  channels,
  setChannels,
  handleSaveChannels,
  savingChannels,
  handleTestChannels,
  testingChannels,
  channelTestResult,
}: WhatsAppChannelsCardProps) {
  const [providerMenuOpen, setProviderMenuOpen] = useState(false);
  const [showMetaToken, setShowMetaToken] = useState(false);
  const [showMetaSecret, setShowMetaSecret] = useState(false);
  const [showZernioKey, setShowZernioKey] = useState(false);
  const [showZernioSecret, setShowZernioSecret] = useState(false);

  const currentSeconds = Math.max(
    2,
    Math.min(30, Math.round((channels.messageDebounceMs ?? 4500) / 1000)),
  );

  const updateDebounceSeconds = (sec: number) => {
    const clamped = Math.max(2, Math.min(30, sec));
    setChannels((prev) => ({ ...prev, messageDebounceMs: clamped * 1000 }));
  };

  const isZernio = channels.provider === "zernio";
  const isZernioConfigured = Boolean(
    channels.zernioAccountId?.trim() && channels.zernioApiKey?.trim(),
  );
  const isMetaConfigured = Boolean(channels.phoneNumberId?.trim() && channels.accessToken?.trim());
  const activeConfigured = isZernio ? isZernioConfigured : isMetaConfigured;

  return (
    <Card className="border-border shadow-xs">
      <CardHeader className="pb-4 border-b border-border/70">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <MessageSquare className="size-4 text-primary" />
                Canal de Atención WhatsApp
              </CardTitle>
              <Badge variant="secondary" className="text-[11px] font-mono">
                {isZernio ? "Zernio Coexistence" : "Meta Cloud API"}
              </Badge>
              <Badge
                variant="outline"
                className={`text-[10px] font-semibold gap-1 ${
                  channelTestResult?.ok
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : channelTestResult && !channelTestResult.ok
                      ? "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                      : activeConfigured
                        ? "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300"
                        : "text-muted-foreground"
                }`}
              >
                <span
                  className={`size-1.5 rounded-full ${
                    channelTestResult?.ok
                      ? "bg-emerald-500"
                      : channelTestResult && !channelTestResult.ok
                        ? "bg-rose-500"
                        : activeConfigured
                          ? "bg-sky-500"
                          : "bg-muted-foreground/40"
                  }`}
                />
                {channelTestResult?.ok
                  ? `Conectado${channelTestResult.latencyMs ? ` · ${channelTestResult.latencyMs}ms` : ""}`
                  : channelTestResult && !channelTestResult.ok
                    ? "Error de conexión"
                    : activeConfigured
                      ? "Configurado (sin probar)"
                      : "Pendiente"}
              </Badge>
            </div>
            <CardDescription className="text-xs mt-1">
              Configura la integración oficial de WhatsApp y el tiempo de consolidación de ráfagas
              de mensajes.
            </CardDescription>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleTestChannels}
              disabled={testingChannels}
              className="h-8 gap-1.5 text-xs cursor-pointer"
            >
              <Zap
                className={`size-3.5 ${testingChannels ? "animate-spin text-amber-500" : "text-amber-500"}`}
              />
              {testingChannels ? "Probando..." : "Probar Conexión"}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSaveChannels}
              disabled={savingChannels}
              className="h-8 gap-1.5 text-xs cursor-pointer"
            >
              <Save className="size-3.5" />
              {savingChannels ? "Guardando..." : "Guardar Configuración"}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-5 space-y-5">
        {/* Barra de selección de proveedor con Dropdown personalizado */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl border border-border bg-muted/20">
          <div className="w-full sm:w-80 relative space-y-1">
            <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              {isZernio ? <Smartphone className="size-3" /> : <Cloud className="size-3" />}
              Proveedor de Canal Activo
            </Label>
            <button
              type="button"
              onClick={() => setProviderMenuOpen((o) => !o)}
              className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs font-semibold text-foreground flex items-center justify-between gap-2 hover:border-primary/50 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 truncate">
                <span
                  className={`size-2 rounded-full shrink-0 ${
                    activeConfigured ? "bg-emerald-500" : "bg-muted-foreground/40"
                  }`}
                />
                <span className="truncate">
                  {isZernio ? "Zernio (Modo Coexistencia)" : "Meta Cloud API Directo"}
                </span>
              </span>
              <span className="text-[10px] text-muted-foreground shrink-0">▾</span>
            </button>

            {providerMenuOpen && (
              <div className="absolute z-50 left-0 right-0 mt-1 rounded-xl border border-border bg-popover shadow-lg p-1.5 space-y-1">
                {(
                  [
                    {
                      id: "zernio",
                      label: "Zernio (Modo Coexistencia)",
                      sub: "WhatsApp móvil + IA en paralelo",
                      configured: isZernioConfigured,
                    },
                    {
                      id: "meta",
                      label: "Meta Cloud API Directo",
                      sub: "API oficial de Meta for Developers",
                      configured: isMetaConfigured,
                    },
                  ] as const
                ).map((item) => {
                  const selected = channels.provider === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setChannels((prev) => ({ ...prev, provider: item.id }));
                        setProviderMenuOpen(false);
                      }}
                      className={`w-full px-2.5 py-2 rounded-lg text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        selected
                          ? "bg-primary/10 text-primary font-semibold"
                          : "hover:bg-muted text-foreground"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`size-2 rounded-full shrink-0 ${
                              item.configured ? "bg-emerald-500" : "bg-muted-foreground/30"
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </div>
                        <p className="text-[10px] text-muted-foreground pl-4 truncate">
                          {item.sub}
                        </p>
                      </div>
                      <span className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded ${
                            item.configured
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {item.configured ? "Listo" : "Pendiente"}
                        </span>
                        {selected && <Check className="size-3.5 text-primary" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="text-xs text-muted-foreground">
            {isZernio
              ? "Permite coexistencia con la app móvil de WhatsApp sin desconectar agentes."
              : "Requiere línea telefónica dedicada registrada en Meta for Developers."}
          </div>
        </div>

        {channelTestResult && (
          <Alert
            className={
              channelTestResult.ok
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300"
                : "bg-rose-500/10 border-rose-500/30 text-rose-800 dark:text-rose-300"
            }
          >
            <div className="flex items-center gap-2">
              {channelTestResult.ok ? (
                <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
              ) : (
                <AlertTriangle className="size-4 text-rose-500 shrink-0" />
              )}
              <AlertTitle className="text-xs font-semibold">
                {channelTestResult.ok ? "Canal conectado" : "Error de conexión en canal"}
              </AlertTitle>
              {channelTestResult.latencyMs > 0 && (
                <Badge variant="outline" className="ml-auto text-[10px] font-mono">
                  {channelTestResult.latencyMs} ms
                </Badge>
              )}
            </div>
            <AlertDescription className="text-xs mt-1">
              {channelTestResult.message}
            </AlertDescription>
          </Alert>
        )}

        {/* Cuerpo en 2 Columnas (6 / 6) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Columna Izquierda: Credenciales del Proveedor */}
          <div className="xl:col-span-6 rounded-xl border border-border bg-card p-4 space-y-3.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
              {isZernio ? "Credenciales de Zernio" : "Credenciales de Meta Cloud API"}
            </h4>

            {isZernio ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Zernio Account ID</Label>
                  <Input
                    value={channels.zernioAccountId}
                    onChange={(e) =>
                      setChannels((prev) => ({ ...prev, zernioAccountId: e.target.value }))
                    }
                    placeholder="ej. 6ae17617aa3e3cea38f2712b"
                    className="h-9 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">URL del Servidor Zernio</Label>
                  <Input
                    value={channels.zernioBaseUrl}
                    onChange={(e) =>
                      setChannels((prev) => ({ ...prev, zernioBaseUrl: e.target.value }))
                    }
                    placeholder="https://zernio.com/api/v1"
                    className="h-9 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs font-semibold">Zernio API Key</Label>
                  <div className="relative">
                    <Input
                      type={showZernioKey ? "text" : "password"}
                      value={channels.zernioApiKey}
                      onChange={(e) =>
                        setChannels((prev) => ({ ...prev, zernioApiKey: e.target.value }))
                      }
                      placeholder="sk_live_..."
                      className="h-9 text-xs font-mono pr-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowZernioKey(!showZernioKey)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showZernioKey ? (
                        <EyeOff className="size-3.5" />
                      ) : (
                        <Eye className="size-3.5" />
                      )}
                    </button>
                  </div>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs font-semibold">Zernio Webhook Secret</Label>
                  <div className="relative">
                    <Input
                      type={showZernioSecret ? "text" : "password"}
                      value={channels.zernioWebhookSecret}
                      onChange={(e) =>
                        setChannels((prev) => ({ ...prev, zernioWebhookSecret: e.target.value }))
                      }
                      placeholder="whsec_..."
                      className="h-9 text-xs font-mono pr-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowZernioSecret(!showZernioSecret)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showZernioSecret ? (
                        <EyeOff className="size-3.5" />
                      ) : (
                        <Eye className="size-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Phone Number ID</Label>
                  <Input
                    value={channels.phoneNumberId}
                    onChange={(e) =>
                      setChannels((prev) => ({ ...prev, phoneNumberId: e.target.value }))
                    }
                    placeholder="Ej: 104593829102938"
                    className="h-9 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">WABA ID</Label>
                  <Input
                    value={channels.wabaId}
                    onChange={(e) => setChannels((prev) => ({ ...prev, wabaId: e.target.value }))}
                    placeholder="Ej: 994827104928172"
                    className="h-9 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs font-semibold">Access Token Permanente</Label>
                  <div className="relative">
                    <Input
                      type={showMetaToken ? "text" : "password"}
                      value={channels.accessToken}
                      onChange={(e) =>
                        setChannels((prev) => ({ ...prev, accessToken: e.target.value }))
                      }
                      placeholder="EAAG..."
                      className="h-9 text-xs font-mono pr-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowMetaToken(!showMetaToken)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showMetaToken ? (
                        <EyeOff className="size-3.5" />
                      ) : (
                        <Eye className="size-3.5" />
                      )}
                    </button>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">App Secret (SHA-256)</Label>
                  <div className="relative">
                    <Input
                      type={showMetaSecret ? "text" : "password"}
                      value={channels.appSecret}
                      onChange={(e) =>
                        setChannels((prev) => ({ ...prev, appSecret: e.target.value }))
                      }
                      placeholder="App secret..."
                      className="h-9 text-xs font-mono pr-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowMetaSecret(!showMetaSecret)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showMetaSecret ? (
                        <EyeOff className="size-3.5" />
                      ) : (
                        <Eye className="size-3.5" />
                      )}
                    </button>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Verify Token</Label>
                  <Input
                    value={channels.verifyToken}
                    onChange={(e) =>
                      setChannels((prev) => ({ ...prev, verifyToken: e.target.value }))
                    }
                    placeholder="Token de verificación"
                    className="h-9 text-xs font-mono"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Columna Derecha: Agrupación Inteligente (Debounce) + Resumen */}
          <div className="xl:col-span-6 space-y-4">
            <div className="rounded-xl border border-border bg-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="size-4 text-primary" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Agrupación de Ráfagas (Debounce)
                  </h4>
                </div>
                <Badge variant="secondary" className="font-mono text-xs">
                  {currentSeconds}s espera
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Tiempo que espera el buffer en Redis tras el último mensaje del cliente para
                consolidar varios mensajes seguidos en una sola atención.
              </p>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { sec: 4, label: "Rápido (4s)", desc: "Mensajes únicos" },
                  { sec: 7, label: "Balanceado (7s)", desc: "Recomendado" },
                  { sec: 12, label: "Pausado (12s)", desc: "Ráfagas largas" },
                ].map((preset) => {
                  const selected = currentSeconds === preset.sec;
                  return (
                    <button
                      key={preset.sec}
                      type="button"
                      onClick={() => updateDebounceSeconds(preset.sec)}
                      className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        selected
                          ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                          : "border-border hover:border-primary/40"
                      }`}
                    >
                      <div className="text-xs font-bold text-foreground">{preset.label}</div>
                      <div className="text-[10px] text-muted-foreground">{preset.desc}</div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-border/60">
                <span className="text-xs text-muted-foreground">Ajuste fino (2s – 30s)</span>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => updateDebounceSeconds(currentSeconds - 1)}
                    className="h-7 w-7 p-0"
                  >
                    <Minus className="size-3" />
                  </Button>
                  <span className="w-12 text-center font-mono text-xs font-bold">
                    {currentSeconds}s
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => updateDebounceSeconds(currentSeconds + 1)}
                    className="h-7 w-7 p-0"
                  >
                    <Plus className="size-3" />
                  </Button>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Resumen Activo del Canal
              </h4>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-lg border border-border/70 bg-muted/15">
                  <span className="text-[10px] uppercase text-muted-foreground block">
                    Proveedor Activo
                  </span>
                  <span className="font-semibold text-foreground">
                    {isZernio ? "Zernio Coexistence" : "Meta Cloud API"}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg border border-border/70 bg-muted/15">
                  <span className="text-[10px] uppercase text-muted-foreground block">
                    Identificador
                  </span>
                  <span className="font-mono font-semibold text-foreground truncate block">
                    {(isZernio ? channels.zernioAccountId : channels.phoneNumberId) ||
                      "Sin configurar"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
