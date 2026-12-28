import { useSession } from "@/modules/identity/application/use-session";
import { ApiError } from "@/shared/http/http-client";
import { isSupportManager } from "@/modules/identity/domain/session";
import { useState, useEffect } from "react";
import {
  MessageSquare,
  Server,
  Bot,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Eye,
  EyeOff,
  Zap,
  Save,
  ExternalLink,
  MapPin,
  Send,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ZernioSyncCard } from "./ZernioSyncCard";
import { WhatsAppChannelsCard } from "./WhatsAppChannelsCard";
import { AISettingsCard } from "./AISettingsCard";
import { CoverageSettingsCard } from "./CoverageSettingsCard";
import { NetworkSettingsCard } from "./NetworkSettingsCard";
import { TelegramSettingsCard } from "./TelegramSettingsCard";
import { SessionPolicyCard } from "./SessionPolicyCard";
import { settingsApi } from "../infrastructure/settings.api";
import type {
  WhatsAppChannelSettings,
  AiProviderSettings,
  SystemSetupStatus,
  TestConnectionResult,
  AiModelInfo,
  ListAiModelsResult,
} from "../domain/settings.types";
import { toast } from "sonner";

const DEFAULT_GEMINI_MODELS: ListAiModelsResult = {
  provider: "gemini",
  inferenceModels: [],
  embeddingModels: [],
};

const DEFAULT_OLLAMA_MODELS: ListAiModelsResult = {
  provider: "ollama",
  inferenceModels: [],
  embeddingModels: [],
};

export type SettingsTab = "channels" | "ai" | "network" | "coverage" | "telegram" | "session";
type ConfigurableSettingsTab = "channels" | "ai" | "network" | "coverage";

const ALL_ADMIN_TABS: SettingsTab[] = [
  "channels",
  "ai",
  "network",
  "coverage",
  "telegram",
  "session",
];

type SettingsViewProps = {
  activeTab?: SettingsTab;
  onTabChange?: (tab: SettingsTab) => void;
};

export function SettingsView({ activeTab, onTabChange }: SettingsViewProps = {}) {
  const session = useSession();
  const isAdmin = session?.role === "admin";
  const [allowedTabs, setAllowedTabs] = useState<SettingsTab[]>(
    isAdmin ? ALL_ADMIN_TABS : ["network", "coverage"],
  );
  const [tabDepartments, setTabDepartments] = useState<Record<ConfigurableSettingsTab, string[]>>({
    channels: [],
    ai: [],
    network: [],
    coverage: [],
  });
  const [allDepartments, setAllDepartments] = useState<Array<{ id: string; name: string }>>([]);
  const [savingAccessPolicy, setSavingAccessPolicy] = useState(false);

  const defaultTab: SettingsTab = isAdmin ? "channels" : (allowedTabs[0] ?? "network");
  const resolvedTab: SettingsTab =
    activeTab && allowedTabs.includes(activeTab) ? activeTab : defaultTab;
  const [localTab, setLocalTab] = useState<SettingsTab>(resolvedTab);
  const currentTab: SettingsTab = activeTab ? resolvedTab : localTab;
  const [loading, setLoading] = useState(true);
  const [savingChannels, setSavingChannels] = useState(false);
  const [savingAi, setSavingAi] = useState(false);
  const [testingChannels, setTestingChannels] = useState(false);
  const [testingAi, setTestingAi] = useState(false);

  const [channels, setChannels] = useState<WhatsAppChannelSettings>({
    provider: "meta",
    phoneNumberId: "",
    wabaId: "",
    accessToken: "",
    appSecret: "",
    verifyToken: "",
    zernioApiKey: "",
    zernioAccountId: "",
    zernioWebhookSecret: "",
    zernioBaseUrl: "https://zernio.com/api/v1",
    messageDebounceMs: 4500,
  });

  const [ai, setAi] = useState<AiProviderSettings>({
    provider: "gemini",
    geminiApiKey: "",
    geminiModel: "gemini-2.5-flash",
    geminiEmbeddingModel: "text-embedding-004",
    geminiEmbeddingDimension: 768,
    ollamaBaseUrl: "http://localhost:11434",
    ollamaModel: "qwen3.5:4b",
    ollamaEmbeddingModel: "qwen3-embedding:4b",
    ollamaEmbeddingDimension: 2560,
    aiCallTimeoutMs: 45000,
    aiQualityTimeoutMs: 600000,
  });

  const [setupStatus, setSetupStatus] = useState<SystemSetupStatus | null>(null);
  const [channelTestResult, setChannelTestResult] = useState<TestConnectionResult | null>(null);
  const [aiTestResult, setAiTestResult] = useState<TestConnectionResult | null>(null);
  const [geminiModels, setGeminiModels] = useState<ListAiModelsResult>(DEFAULT_GEMINI_MODELS);
  const [ollamaModels, setOllamaModels] = useState<ListAiModelsResult>(DEFAULT_OLLAMA_MODELS);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [customGeminiInference, setCustomGeminiInference] = useState(false);
  const [customGeminiEmbedding, setCustomGeminiEmbedding] = useState(false);
  const [customOllamaInference, setCustomOllamaInference] = useState(false);
  const [customOllamaEmbedding, setCustomOllamaEmbedding] = useState(false);

  const selectedGeminiInference =
    geminiModels.inferenceModels.find((m: AiModelInfo) => m.id === ai.geminiModel) ||
    DEFAULT_GEMINI_MODELS.inferenceModels.find((m: AiModelInfo) => m.id === ai.geminiModel);

  const selectedOllamaInference =
    ollamaModels.inferenceModels.find((m: AiModelInfo) => m.id === ai.ollamaModel) ||
    DEFAULT_OLLAMA_MODELS.inferenceModels.find((m: AiModelInfo) => m.id === ai.ollamaModel);

  const [showMetaToken, setShowMetaToken] = useState(false);
  const [showMetaSecret, setShowMetaSecret] = useState(false);
  const [showZernioKey, setShowZernioKey] = useState(false);
  const [showZernioSecret, setShowZernioSecret] = useState(false);
  const [showGeminiKey, setShowGeminiKey] = useState(false);

  const loadData = async () => {
    if (!isAdmin) {
      setLoading(true);
      try {
        const policyData = await settingsApi.getAccessPolicy();
        setAllowedTabs(policyData.allowedTabs);
        if (policyData.tabDepartments) {
          setTabDepartments(policyData.tabDepartments);
        }
      } catch {
        // fallback a defaults por rol
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    try {
      const [settingsData, statusData] = await Promise.all([
        settingsApi.getSettings(),
        settingsApi.getSetupStatus(),
      ]);
      setChannels(settingsData.channels);
      setAi(settingsData.ai);
      setSetupStatus(statusData);
      void settingsApi
        .getAccessPolicy()
        .then((policyData) => {
          if (policyData.tabDepartments) {
            setTabDepartments(policyData.tabDepartments);
          }
        })
        .catch(() => {});
      void settingsApi
        .listDepartments()
        .then((depts) => {
          setAllDepartments(depts.map((d) => ({ id: d.id, name: d.name })));
        })
        .catch(() => {});
      if (settingsData.ai.geminiApiKey) {
        void settingsApi
          .listAiModels({ provider: "gemini", apiKey: settingsData.ai.geminiApiKey })
          .then((res) => setGeminiModels(res))
          .catch(() => {});
      }
      void settingsApi
        .listAiModels({ provider: "ollama", baseUrl: settingsData.ai.ollamaBaseUrl })
        .then((res) => setOllamaModels(res))
        .catch(() => {});
    } catch (err) {
      const isAuthErr = err instanceof ApiError && (err.status === 401 || err.status === 403);
      if (!isAuthErr) {
        toast.error(
          err instanceof Error ? err.message : "Error al cargar configuración del sistema",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!session) return;
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id]);

  const handleSaveChannels = async () => {
    setSavingChannels(true);
    try {
      const updated = await settingsApi.updateChannels(channels);
      setChannels(updated);
      toast.success("Configuración de canales guardada exitosamente");
      const statusData = await settingsApi.getSetupStatus();
      setSetupStatus(statusData);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar canales");
    } finally {
      setSavingChannels(false);
    }
  };

  const handleSaveAi = async () => {
    setSavingAi(true);
    try {
      const updated = await settingsApi.updateAi(ai);
      setAi(updated);
      toast.success("Configuración de IA guardada exitosamente");
      const statusData = await settingsApi.getSetupStatus();
      setSetupStatus(statusData);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar configuración de IA");
    } finally {
      setSavingAi(false);
    }
  };

  const handleTestChannels = async () => {
    setTestingChannels(true);
    setChannelTestResult(null);
    try {
      const res = await settingsApi.testChannels(channels);
      setChannelTestResult(res);
      if (res.ok) {
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Fallo la prueba de conexión");
    } finally {
      setTestingChannels(false);
    }
  };

  const [gatewayModels, setGatewayModels] = useState<Record<string, ListAiModelsResult>>({});

  useEffect(() => {
    setAiTestResult(null);
  }, [ai.provider]);

  const clearActiveProviderModels = () => {
    if (ai.provider === "gemini") setGeminiModels(DEFAULT_GEMINI_MODELS);
    else if (ai.provider === "ollama") setOllamaModels(DEFAULT_OLLAMA_MODELS);
    else {
      setGatewayModels((prev) => ({
        ...prev,
        [ai.provider]: { provider: ai.provider, inferenceModels: [], embeddingModels: [] },
      }));
    }
  };

  const handleFetchAiModels = async () => {
    setFetchingModels(true);
    try {
      if (ai.provider === "gemini") {
        const res = await settingsApi.listAiModels({
          provider: "gemini",
          apiKey: ai.geminiApiKey,
        });
        setGeminiModels(res);
        toast.success(
          `Modelos reales de Gemini: ${res.inferenceModels.length} de inferencia y ${res.embeddingModels.length} de embeddings.`,
        );
      } else if (ai.provider === "ollama") {
        const res = await settingsApi.listAiModels({
          provider: "ollama",
          baseUrl: ai.ollamaBaseUrl,
        });
        setOllamaModels(res);
        toast.success(
          `Modelos reales de Ollama detectados: ${res.inferenceModels.length} instalados.`,
        );
      } else {
        const apiKey =
          ai.provider === "openai"
            ? ai.openaiApiKey
            : ai.provider === "anthropic"
              ? ai.anthropicApiKey
              : ai.provider === "openrouter"
                ? ai.openrouterApiKey
                : ai.provider === "groq"
                  ? ai.groqApiKey
                  : ai.provider === "deepseek"
                    ? ai.deepseekApiKey
                    : ai.localOpenaiApiKey;
        const res = await settingsApi.listAiModels({
          provider: ai.provider,
          apiKey,
          baseUrl: ai.provider === "local_openai" ? ai.localOpenaiBaseUrl : undefined,
        });
        setGatewayModels((prev) => ({ ...prev, [ai.provider]: res }));
        toast.success(
          `Modelos reales de ${ai.provider}: ${res.inferenceModels.length} de inferencia y ${res.embeddingModels.length} de embeddings.`,
        );
      }
    } catch (err) {
      clearActiveProviderModels();
      toast.error(err instanceof Error ? err.message : "Error al consultar modelos compatibles");
    } finally {
      setFetchingModels(false);
    }
  };

  const handleTestAi = async () => {
    setTestingAi(true);
    setAiTestResult(null);
    try {
      const res = await settingsApi.testAi(ai);
      setAiTestResult(res);
      if (res.ok) {
        if (res.warning) {
          toast.warning(res.message);
        } else {
          toast.success(res.message);
        }
      }
    } catch (err) {
      setAiTestResult({
        ok: false,
        latencyMs: 0,
        message: err instanceof Error ? err.message : "Fallo la prueba de IA",
      });
    } finally {
      setTestingAi(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-3">
        <RefreshCw className="size-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Cargando configuración del sistema...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Resumen de Estado (solo admin) */}
      {isAdmin && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="p-4 border-border bg-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium">Canal Activo</p>
                <h4 className="text-sm font-bold uppercase tracking-wider mt-0.5">
                  {channels.provider === "meta" ? "Meta Cloud API" : "Zernio Coexistence"}
                </h4>
              </div>
              <Badge variant={setupStatus?.isChannelConfigured ? "default" : "destructive"}>
                {setupStatus?.isChannelConfigured ? "Conectado" : "Pendiente"}
              </Badge>
            </div>
          </Card>

          <Card className="p-4 border-border bg-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium">Proveedor IA</p>
                <h4 className="text-sm font-bold uppercase tracking-wider mt-0.5">
                  {ai.provider === "gemini" ? "Google Gemini" : "Ollama Local"}
                </h4>
              </div>
              <Badge variant={setupStatus?.isAiConfigured ? "default" : "destructive"}>
                {setupStatus?.isAiConfigured ? "Listo" : "Incompleto"}
              </Badge>
            </div>
          </Card>

          <Card className="p-4 border-border bg-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium">Modelo Principal</p>
                <h4 className="text-sm font-mono font-medium truncate max-w-[140px] mt-0.5">
                  {ai.provider === "gemini" ? ai.geminiModel : ai.ollamaModel}
                </h4>
              </div>
              <Badge variant="outline" className="text-[10px]">
                {ai.provider === "gemini" ? "Cloud" : "Local"}
              </Badge>
            </div>
          </Card>

          <Card className="p-4 border-border bg-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium">Estado General</p>
                <h4 className="text-sm font-bold mt-0.5">
                  {setupStatus?.isInitialSetupComplete ? "Operativo 100%" : "Setup Parcial"}
                </h4>
              </div>
              <div className="flex items-center">
                {setupStatus?.isInitialSetupComplete ? (
                  <CheckCircle2 className="size-5 text-emerald-500" />
                ) : (
                  <AlertTriangle className="size-5 text-amber-500" />
                )}
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Tabs Principales de Configuración */}
      <Tabs
        value={currentTab}
        onValueChange={(value) => {
          const next = value as SettingsTab;
          setLocalTab(next);
          onTabChange?.(next);
        }}
        className="space-y-6"
      >
        <TabsList
          className={`grid ${isAdmin ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 max-w-5xl h-auto" : "max-w-xl h-auto"}`}
          style={
            isAdmin
              ? undefined
              : {
                  gridTemplateColumns: `repeat(${Math.max(1, allowedTabs.length)}, minmax(0, 1fr))`,
                }
          }
        >
          {allowedTabs.includes("channels") && (
            <TabsTrigger value="channels" className="gap-2">
              <MessageSquare className="size-4" />
              Canales de Mensajería
            </TabsTrigger>
          )}
          {allowedTabs.includes("ai") && (
            <TabsTrigger value="ai" className="gap-2">
              <Bot className="size-4" />
              Inteligencia Artificial
            </TabsTrigger>
          )}
          {allowedTabs.includes("network") && (
            <TabsTrigger value="network" className="gap-2">
              <Server className="size-4" />
              Routers y OLTs
            </TabsTrigger>
          )}
          {allowedTabs.includes("coverage") && (
            <TabsTrigger value="coverage" className="gap-2">
              <MapPin className="size-4" />
              Cobertura KML
            </TabsTrigger>
          )}
          {isAdmin && (
            <TabsTrigger value="telegram" className="gap-2">
              <Send className="size-4 text-sky-500" />
              Telegram Ops
            </TabsTrigger>
          )}
          {isAdmin && (
            <TabsTrigger value="session" className="gap-2">
              <ShieldCheck className="size-4 text-emerald-500" />
              Sesión y Seguridad
            </TabsTrigger>
          )}
        </TabsList>

        {/* --- Pestaña: Canales de Mensajería --- */}
        <TabsContent value="channels" className="space-y-6">
          <WhatsAppChannelsCard
            channels={channels}
            setChannels={setChannels}
            handleSaveChannels={handleSaveChannels}
            savingChannels={savingChannels}
            handleTestChannels={handleTestChannels}
            testingChannels={testingChannels}
            channelTestResult={channelTestResult}
          />

          {/* Sincronización de Historial de Zernio si está activo */}
          {channels.provider === "zernio" && <ZernioSyncCard />}
        </TabsContent>

        {/* --- Pestaña: Inteligencia Artificial --- */}
        <TabsContent value="ai" className="space-y-6">
          <AISettingsCard
            ai={ai}
            setAi={setAi}
            handleSaveAi={handleSaveAi}
            savingAi={savingAi}
            handleTestAi={handleTestAi}
            testingAi={testingAi}
            aiTestResult={aiTestResult}
            geminiModels={geminiModels}
            ollamaModels={ollamaModels}
            gatewayModels={gatewayModels}
            handleFetchAiModels={handleFetchAiModels}
            fetchingModels={fetchingModels}
          />
        </TabsContent>

        {/* --- Pestaña: Infraestructura de Red (Routers y OLTs) --- */}
        <TabsContent value="network" className="space-y-6">
          <NetworkSettingsCard />
        </TabsContent>

        {/* --- Pestaña: Cobertura Geográfica (KML) --- */}
        <TabsContent value="coverage" className="space-y-6">
          <CoverageSettingsCard />
        </TabsContent>

        {/* --- Pestaña: Telegram Ops & Centinela --- */}
        {isAdmin && (
          <TabsContent value="telegram" className="space-y-6">
            <TelegramSettingsCard />
          </TabsContent>
        )}

        {/* --- Pestaña: Sesión y Seguridad --- */}
        {isAdmin && (
          <TabsContent value="session" className="space-y-6">
            <SessionPolicyCard />
          </TabsContent>
        )}
      </Tabs>

      {isAdmin && allDepartments.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">Permisos de Configuración por Departamento</h3>
              <p className="text-xs text-muted-foreground">
                Marca qué departamentos pueden ver y gestionar cada panel de configuración (los
                administradores siempre tienen acceso total).
              </p>
            </div>
            <button
              type="button"
              disabled={savingAccessPolicy}
              onClick={async () => {
                setSavingAccessPolicy(true);
                try {
                  await settingsApi.updateAccessPolicy(tabDepartments);
                  toast.success("Permisos por departamento guardados");
                } catch {
                  toast.error("No se pudieron guardar los permisos");
                } finally {
                  setSavingAccessPolicy(false);
                }
              }}
              className="rounded-lg bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 cursor-pointer"
            >
              {savingAccessPolicy ? "Guardando..." : "Guardar permisos"}
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {(
              [
                { key: "network", label: "Routers y OLTs" },
                { key: "coverage", label: "Cobertura KML" },
                { key: "channels", label: "Canales de Mensajería" },
                { key: "ai", label: "Inteligencia Artificial" },
              ] as const
            ).map((item) => (
              <div key={item.key} className="rounded-lg border border-border/70 p-3 space-y-2">
                <p className="text-xs font-semibold">{item.label}</p>
                <div className="flex flex-wrap gap-2">
                  {allDepartments.map((dept) => {
                    const checked = (tabDepartments[item.key] ?? []).includes(dept.id);
                    return (
                      <label
                        key={dept.id}
                        className="flex items-center gap-1.5 rounded-md border border-border/60 px-2 py-1 text-xs cursor-pointer hover:bg-muted/50"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            setTabDepartments((prev) => {
                              const current = prev[item.key] ?? [];
                              const next = e.target.checked
                                ? [...new Set([...current, dept.id])]
                                : current.filter((id) => id !== dept.id);
                              return { ...prev, [item.key]: next };
                            });
                          }}
                        />
                        <span>{dept.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
