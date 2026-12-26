import { useState, useMemo } from "react";
import {
  Cpu,
  Cloud,
  Server,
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
  RefreshCw,
  Search,
  Layers,
  Terminal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type {
  AiProvider,
  AiProviderSettings,
  TestConnectionResult,
  ListAiModelsResult,
  AiModelInfo,
} from "../domain/settings.types";

export interface AISettingsCardProps {
  ai: AiProviderSettings;
  setAi: React.Dispatch<React.SetStateAction<AiProviderSettings>>;
  handleSaveAi: () => Promise<void>;
  savingAi: boolean;
  handleTestAi: () => Promise<void>;
  testingAi: boolean;
  aiTestResult: TestConnectionResult | null;
  geminiModels: ListAiModelsResult;
  ollamaModels: ListAiModelsResult;
  gatewayModels?: Record<string, ListAiModelsResult>;
  handleFetchAiModels: () => Promise<void>;
  fetchingModels: boolean;
}

const PROVIDER_META: Record<
  AiProvider,
  { label: string; kind: "Cloud" | "Local"; keyPlaceholder: string }
> = {
  gemini: { label: "Google Gemini", kind: "Cloud", keyPlaceholder: "AIzaSy..." },
  openai: { label: "OpenAI", kind: "Cloud", keyPlaceholder: "sk-..." },
  anthropic: { label: "Anthropic (Claude)", kind: "Cloud", keyPlaceholder: "sk-ant-..." },
  openrouter: { label: "OpenRouter", kind: "Cloud", keyPlaceholder: "sk-or-..." },
  groq: { label: "Groq", kind: "Cloud", keyPlaceholder: "gsk_..." },
  deepseek: { label: "DeepSeek", kind: "Cloud", keyPlaceholder: "sk-..." },
  ollama: { label: "Ollama (Local)", kind: "Local", keyPlaceholder: "http://localhost:11434" },
  local_openai: {
    label: "Local OpenAI (LM Studio / vLLM)",
    kind: "Local",
    keyPlaceholder: "http://localhost:1234/v1",
  },
};

export function AISettingsCard({
  ai,
  setAi,
  handleSaveAi,
  savingAi,
  handleTestAi,
  testingAi,
  aiTestResult,
  geminiModels,
  ollamaModels,
  gatewayModels = {},
  handleFetchAiModels,
  fetchingModels,
}: AISettingsCardProps) {
  const [showSecret, setShowSecret] = useState(false);
  const [providerMenuOpen, setProviderMenuOpen] = useState(false);
  const [modelTab, setModelTab] = useState<"all" | "inference" | "embedding">("all");
  const [modelSearch, setModelSearch] = useState("");
  const [showManualInput, setShowManualInput] = useState(false);

  const humanizeConnectionError = (msg: string): string => {
    const lower = msg.toLowerCase();
    if (
      lower.includes("fetch failed") ||
      lower.includes("econnrefused") ||
      lower.includes("network")
    ) {
      return isLocal
        ? "No se pudo conectar con el servidor local. Verifica que el servicio (Ollama / LM Studio) esté encendido y escuchando en esa URL."
        : "No hubo respuesta de internet hacia el proveedor. Verifica tu conexión o intenta nuevamente.";
    }
    if (
      lower.includes("401") ||
      lower.includes("403") ||
      lower.includes("api key") ||
      lower.includes("unauthorized")
    ) {
      return "La API Key ingresada es inválida, expiró o no tiene permisos suficientes.";
    }
    if (
      lower.includes("404") ||
      lower.includes("not found") ||
      lower.includes("no longer available") ||
      lower.includes("deprecated")
    ) {
      return `El modelo seleccionado (${activeInferenceModel || "actual"}) no existe o fue retirado por el proveedor. Pulsa "Cargar Modelos" y elige un modelo vigente.`;
    }
    if (lower.includes("429") || lower.includes("quota") || lower.includes("rate limit")) {
      return "Se alcanzó el límite de uso o cuota de tu cuenta en este proveedor.";
    }
    return msg;
  };

  const meta = PROVIDER_META[ai.provider] ?? PROVIDER_META.gemini;
  const isLocal = meta.kind === "Local";

  const currentTimeoutSec = Math.round((ai.aiCallTimeoutMs || 45000) / 1000);
  const currentQualityMin = Math.round((ai.aiQualityTimeoutMs || 600000) / 60000);

  const updateTimeoutSec = (sec: number) => {
    const clamped = Math.max(10, Math.min(120, sec));
    setAi((prev) => ({ ...prev, aiCallTimeoutMs: clamped * 1000 }));
  };

  const updateQualityMin = (min: number) => {
    const clamped = Math.max(1, Math.min(30, min));
    setAi((prev) => ({ ...prev, aiQualityTimeoutMs: clamped * 60000 }));
  };

  // Credencial / Endpoint activo según proveedor
  const activeCredential = (() => {
    switch (ai.provider) {
      case "gemini":
        return ai.geminiApiKey || "";
      case "openai":
        return ai.openaiApiKey || "";
      case "anthropic":
        return ai.anthropicApiKey || "";
      case "openrouter":
        return ai.openrouterApiKey || "";
      case "groq":
        return ai.groqApiKey || "";
      case "deepseek":
        return ai.deepseekApiKey || "";
      case "ollama":
        return ai.ollamaBaseUrl || "";
      case "local_openai":
        return ai.localOpenaiBaseUrl || "";
    }
  })();

  const setActiveCredential = (val: string) => {
    setAi((prev) => {
      switch (prev.provider) {
        case "gemini":
          return { ...prev, geminiApiKey: val };
        case "openai":
          return { ...prev, openaiApiKey: val };
        case "anthropic":
          return { ...prev, anthropicApiKey: val };
        case "openrouter":
          return { ...prev, openrouterApiKey: val };
        case "groq":
          return { ...prev, groqApiKey: val };
        case "deepseek":
          return { ...prev, deepseekApiKey: val };
        case "ollama":
          return { ...prev, ollamaBaseUrl: val };
        case "local_openai":
          return { ...prev, localOpenaiBaseUrl: val };
      }
    });
  };

  // Modelo activo de inferencia y de embeddings según proveedor
  const activeInferenceModel = (() => {
    switch (ai.provider) {
      case "gemini":
        return ai.geminiModel || "";
      case "ollama":
        return ai.ollamaModel || "";
      case "openai":
        return ai.openaiModel || "";
      case "anthropic":
        return ai.anthropicModel || "";
      case "openrouter":
        return ai.openrouterModel || "";
      case "groq":
        return ai.groqModel || "";
      case "deepseek":
        return ai.deepseekModel || "";
      case "local_openai":
        return ai.localOpenaiModel || "";
    }
  })();

  const setActiveInferenceModel = (val: string) => {
    setAi((prev) => {
      switch (prev.provider) {
        case "gemini":
          return { ...prev, geminiModel: val };
        case "ollama":
          return { ...prev, ollamaModel: val };
        case "openai":
          return { ...prev, openaiModel: val };
        case "anthropic":
          return { ...prev, anthropicModel: val };
        case "openrouter":
          return { ...prev, openrouterModel: val };
        case "groq":
          return { ...prev, groqModel: val };
        case "deepseek":
          return { ...prev, deepseekModel: val };
        case "local_openai":
          return { ...prev, localOpenaiModel: val };
      }
    });
  };

  const activeEmbeddingModel = (() => {
    if (ai.provider === "gemini") return ai.geminiEmbeddingModel || "";
    if (ai.provider === "ollama") return ai.ollamaEmbeddingModel || "";
    if (ai.provider === "openai") return ai.openaiEmbeddingModel || "";
    if (ai.provider === "local_openai") return ai.localOpenaiEmbeddingModel || "";
    return "";
  })();

  const setActiveEmbeddingModel = (val: string, dim?: number) => {
    setAi((prev) => {
      if (prev.provider === "gemini") {
        return {
          ...prev,
          geminiEmbeddingModel: val,
          ...(dim ? { geminiEmbeddingDimension: dim } : {}),
        };
      }
      if (prev.provider === "ollama") {
        return {
          ...prev,
          ollamaEmbeddingModel: val,
          ...(dim ? { ollamaEmbeddingDimension: dim } : {}),
        };
      }
      if (prev.provider === "openai") {
        return {
          ...prev,
          openaiEmbeddingModel: val,
          ...(dim ? { openaiEmbeddingDimension: dim } : {}),
        };
      }
      if (prev.provider === "local_openai") {
        return {
          ...prev,
          localOpenaiEmbeddingModel: val,
          ...(dim ? { localOpenaiEmbeddingDimension: dim } : {}),
        };
      }
      return prev;
    });
  };

  // Catálogo real del proveedor actual
  const activeCatalog: ListAiModelsResult = useMemo(() => {
    if (ai.provider === "gemini") return geminiModels;
    if (ai.provider === "ollama") return ollamaModels;
    return (
      gatewayModels[ai.provider] ?? {
        provider: ai.provider,
        inferenceModels: [],
        embeddingModels: [],
      }
    );
  }, [ai.provider, geminiModels, ollamaModels, gatewayModels]);

  const combinedModels = useMemo(() => {
    const inf = activeCatalog.inferenceModels ?? [];
    const emb = activeCatalog.embeddingModels ?? [];
    const list = modelTab === "inference" ? inf : modelTab === "embedding" ? emb : [...inf, ...emb];
    const q = modelSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (m) =>
        m.id.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        (m.tierLabel || "").toLowerCase().includes(q),
    );
  }, [activeCatalog, modelTab, modelSearch]);

  return (
    <Card className="border-border shadow-xs">
      {/* Cabecera empresarial con acciones principales */}
      <CardHeader className="pb-4 border-b border-border/70">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="text-base font-bold">
                AI Gateway &amp; Motor de Inteligencia Artificial
              </CardTitle>
              <Badge variant="secondary" className="text-[11px] font-mono">
                {meta.label} · {activeInferenceModel || "sin modelo"}
              </Badge>
              <Badge
                variant="outline"
                className={`text-[10px] font-semibold gap-1 ${
                  aiTestResult?.ok
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : aiTestResult && !aiTestResult.ok
                      ? "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                      : activeCredential.trim()
                        ? "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300"
                        : "text-muted-foreground"
                }`}
              >
                <span
                  className={`size-1.5 rounded-full ${
                    aiTestResult?.ok
                      ? "bg-emerald-500"
                      : aiTestResult && !aiTestResult.ok
                        ? "bg-rose-500"
                        : activeCredential.trim()
                          ? "bg-sky-500"
                          : "bg-muted-foreground/40"
                  }`}
                />
                {aiTestResult?.ok
                  ? `Conectado${aiTestResult.latencyMs ? ` · ${aiTestResult.latencyMs}ms` : ""}`
                  : aiTestResult && !aiTestResult.ok
                    ? "Error de conexión"
                    : activeCredential.trim()
                      ? "Configurado (sin probar)"
                      : "Sin configurar"}
              </Badge>
            </div>
            <CardDescription className="text-xs mt-1">
              Configura proveedores Cloud o Locales, consulta modelos reales en vivo y valida
              conexión e inferencia.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleTestAi}
              disabled={testingAi}
              className="h-8 gap-1.5 text-xs cursor-pointer"
            >
              <Zap
                className={`size-3.5 ${testingAi ? "animate-spin text-amber-500" : "text-amber-500"}`}
              />
              {testingAi ? "Probando..." : "Probar Conexión"}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSaveAi}
              disabled={savingAi}
              className="h-8 gap-1.5 text-xs cursor-pointer"
            >
              <Save className="size-3.5" />
              {savingAi ? "Guardando..." : "Guardar Configuración"}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-5 space-y-5">
        {/* Barra única de Conexión: Dropdown Personalizado + Credencial/Endpoint + Cargar Modelos compacto */}
        <div className="flex flex-col lg:flex-row lg:items-end gap-3 p-3 rounded-xl border border-border bg-muted/20">
          {/* Dropdown Personalizado de Proveedor */}
          <div className="w-full lg:w-72 shrink-0 space-y-1 relative">
            <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              {isLocal ? <Server className="size-3" /> : <Cloud className="size-3" />}
              Proveedor Activo
            </Label>
            <button
              type="button"
              onClick={() => setProviderMenuOpen((o) => !o)}
              className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs font-semibold text-foreground flex items-center justify-between gap-2 hover:border-primary/50 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 truncate">
                <span
                  className={`size-2 rounded-full shrink-0 ${
                    activeCredential.trim() ? "bg-emerald-500" : "bg-muted-foreground/40"
                  }`}
                />
                <span className="truncate">{meta.label}</span>
              </span>
              <span className="text-[10px] text-muted-foreground shrink-0">{meta.kind} ▾</span>
            </button>

            {providerMenuOpen && (
              <div className="absolute z-50 left-0 right-0 mt-1 rounded-xl border border-border bg-popover shadow-lg p-1.5 space-y-1">
                {(
                  [
                    { id: "gemini", configured: Boolean(ai.geminiApiKey?.trim()) },
                    { id: "openai", configured: Boolean(ai.openaiApiKey?.trim()) },
                    { id: "anthropic", configured: Boolean(ai.anthropicApiKey?.trim()) },
                    { id: "openrouter", configured: Boolean(ai.openrouterApiKey?.trim()) },
                    { id: "groq", configured: Boolean(ai.groqApiKey?.trim()) },
                    { id: "deepseek", configured: Boolean(ai.deepseekApiKey?.trim()) },
                    {
                      id: "ollama",
                      configured: Boolean(ai.ollamaBaseUrl?.trim() && ai.ollamaModel?.trim()),
                    },
                    {
                      id: "local_openai",
                      configured: Boolean(
                        ai.localOpenaiBaseUrl?.trim() && ai.localOpenaiModel?.trim(),
                      ),
                    },
                  ] as const
                ).map((item) => {
                  const itemMeta = PROVIDER_META[item.id];
                  const selected = ai.provider === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setAi((prev) => ({ ...prev, provider: item.id }));
                        setProviderMenuOpen(false);
                      }}
                      className={`w-full px-2.5 py-2 rounded-lg text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        selected
                          ? "bg-primary/10 text-primary font-semibold"
                          : "hover:bg-muted text-foreground"
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className={`size-2 rounded-full shrink-0 ${
                            item.configured ? "bg-emerald-500" : "bg-muted-foreground/30"
                          }`}
                        />
                        <span className="truncate">{itemMeta.label}</span>
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded ${
                            item.configured
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {item.configured
                            ? itemMeta.kind === "Local"
                              ? "Listo"
                              : "Key guardada"
                            : "Sin key"}
                        </span>
                        {selected && <Check className="size-3.5 text-primary" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Credencial / Endpoint + Botón Cargar Modelos compacto */}
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {isLocal ? "Endpoint (Base URL)" : `API Key de ${meta.label}`}
              </Label>
              <span
                className={`text-[10px] font-semibold ${
                  activeCredential.trim()
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-muted-foreground"
                }`}
              >
                {activeCredential.trim()
                  ? isLocal
                    ? "● URL configurada"
                    : "● API Key configurada"
                  : "○ Pendiente"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Input
                  type={!isLocal && !showSecret ? "password" : "text"}
                  value={activeCredential}
                  onChange={(e) => setActiveCredential(e.target.value)}
                  placeholder={meta.keyPlaceholder}
                  className="h-9 text-xs font-mono pr-9 bg-background"
                />
                {!isLocal && (
                  <button
                    type="button"
                    onClick={() => setShowSecret(!showSecret)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showSecret ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                  </button>
                )}
              </div>

              {ai.provider === "local_openai" && (
                <Input
                  type="password"
                  value={ai.localOpenaiApiKey || ""}
                  onChange={(e) =>
                    setAi((prev) => ({ ...prev, localOpenaiApiKey: e.target.value }))
                  }
                  placeholder="API Key (opcional)"
                  className="h-9 w-44 text-xs font-mono bg-background shrink-0"
                />
              )}

              <Button
                type="button"
                variant="outline"
                onClick={handleFetchAiModels}
                disabled={fetchingModels}
                className="h-9 px-3.5 gap-1.5 text-xs shrink-0 cursor-pointer"
              >
                <RefreshCw className={`size-3.5 ${fetchingModels ? "animate-spin" : ""}`} />
                {fetchingModels ? "Cargando..." : "Cargar Modelos"}
              </Button>
            </div>
          </div>
        </div>

        {/* Alerta de Prueba de Conexión si existe */}
        {aiTestResult && (
          <Alert
            className={
              aiTestResult.ok
                ? aiTestResult.warning
                  ? "bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300"
                  : "bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300"
                : "bg-rose-500/10 border-rose-500/30 text-rose-800 dark:text-rose-300"
            }
          >
            <div className="flex items-center gap-2">
              {aiTestResult.ok ? (
                <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
              ) : (
                <AlertTriangle className="size-4 text-rose-500 shrink-0" />
              )}
              <AlertTitle className="text-xs font-semibold">
                {aiTestResult.ok ? "Conexión verificada" : "Error de conexión"}
              </AlertTitle>
              {aiTestResult.latencyMs > 0 && (
                <Badge variant="outline" className="ml-auto text-[10px] font-mono">
                  {aiTestResult.latencyMs} ms
                </Badge>
              )}
            </div>
            <AlertDescription className="text-xs mt-1">
              {aiTestResult.ok
                ? aiTestResult.message
                : humanizeConnectionError(aiTestResult.message)}
            </AlertDescription>
          </Alert>
        )}

        {/* Cuerpo Principal en 2 Columnas equilibradas (6 / 6) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Columna Izquierda: Tabla Densa de Modelos Reales */}
          <div className="xl:col-span-6 rounded-xl border border-border bg-card overflow-hidden">
            <div className="p-3 border-b border-border/70 bg-muted/15 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {(
                  [
                    {
                      id: "all",
                      label: `Todos (${(activeCatalog.inferenceModels?.length ?? 0) + (activeCatalog.embeddingModels?.length ?? 0)})`,
                    },
                    {
                      id: "inference",
                      label: `Inferencia (${activeCatalog.inferenceModels?.length ?? 0})`,
                    },
                    {
                      id: "embedding",
                      label: `Embeddings (${activeCatalog.embeddingModels?.length ?? 0})`,
                    },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setModelTab(t.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      modelTab === t.id
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative w-44 sm:w-52">
                  <Search className="size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <Input
                    value={modelSearch}
                    onChange={(e) => setModelSearch(e.target.value)}
                    placeholder="Filtrar modelo..."
                    className="h-7 pl-8 text-xs"
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowManualInput(!showManualInput)}
                  className="h-7 px-2 text-[11px] text-primary"
                >
                  {showManualInput ? "Ocultar manual" : "Manual"}
                </Button>
              </div>
            </div>

            {showManualInput && (
              <div className="p-3 border-b border-border/70 bg-muted/10 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <Label className="text-[11px] font-semibold">
                    Modelo de Inferencia (ID manual)
                  </Label>
                  <Input
                    value={activeInferenceModel}
                    onChange={(e) => setActiveInferenceModel(e.target.value)}
                    placeholder="ej. gpt-4o-mini / qwen3.5:9b"
                    className="h-8 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] font-semibold">
                    Modelo de Embeddings (opcional)
                  </Label>
                  <Input
                    value={activeEmbeddingModel}
                    onChange={(e) => setActiveEmbeddingModel(e.target.value)}
                    placeholder="ej. text-embedding-3-small"
                    className="h-8 text-xs font-mono"
                  />
                </div>
              </div>
            )}

            {/* Tabla compacta de modelos reales */}
            <div className="max-h-[340px] overflow-y-auto divide-y divide-border/60">
              {combinedModels.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <Cpu className="size-7 mx-auto text-muted-foreground/50" />
                  <p className="text-xs font-medium text-foreground">
                    Sin modelos cargados para {meta.label}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Ingresa tu {isLocal ? "Base URL" : "API Key"} arriba y pulsa{" "}
                    <strong>Cargar Modelos</strong> para consultar el catálogo real.
                  </p>
                </div>
              ) : (
                combinedModels.map((m: AiModelInfo) => {
                  const isEmbedding = m.type === "embedding";
                  const isSelected = isEmbedding
                    ? activeEmbeddingModel === m.id
                    : activeInferenceModel === m.id;

                  return (
                    <button
                      key={`${m.type}-${m.id}`}
                      type="button"
                      onClick={() =>
                        isEmbedding
                          ? setActiveEmbeddingModel(m.id, m.defaultDimension)
                          : setActiveInferenceModel(m.id)
                      }
                      className={`w-full px-3 py-2 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isSelected ? "bg-primary/8 hover:bg-primary/10" : "hover:bg-muted/40"
                      }`}
                    >
                      <div className="min-w-0 flex items-center gap-2.5">
                        <span
                          className={`size-4 rounded-full border flex items-center justify-center shrink-0 ${
                            isSelected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-muted-foreground/40"
                          }`}
                        >
                          {isSelected && <Check className="size-2.5" />}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-foreground truncate">
                            {m.name}
                          </div>
                          <div className="text-[11px] font-mono text-muted-foreground truncate">
                            {m.id}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                        {(() => {
                          const txt = `${m.id} ${m.name} ${m.description || ""}`.toLowerCase();
                          const hasVision =
                            txt.includes("vision") ||
                            txt.includes("-vl") ||
                            txt.includes("4o") ||
                            txt.includes("gemini-2") ||
                            txt.includes("claude-3");
                          const hasAudio =
                            txt.includes("audio") ||
                            txt.includes("whisper") ||
                            txt.includes("tts") ||
                            txt.includes("gemini-2");
                          const hasThinking =
                            txt.includes("reasoner") ||
                            txt.includes("r1") ||
                            txt.includes("thinking") ||
                            txt.includes("o1") ||
                            txt.includes("o3") ||
                            txt.includes("2.5-pro");
                          return (
                            <>
                              {hasThinking && (
                                <Badge
                                  variant="outline"
                                  className="text-[9px] px-1.5 py-0 border-purple-500/40 text-purple-700 dark:text-purple-300"
                                >
                                  Thinking
                                </Badge>
                              )}
                              {hasVision && (
                                <Badge
                                  variant="outline"
                                  className="text-[9px] px-1.5 py-0 border-sky-500/40 text-sky-700 dark:text-sky-300"
                                >
                                  Visión
                                </Badge>
                              )}
                              {hasAudio && (
                                <Badge
                                  variant="outline"
                                  className="text-[9px] px-1.5 py-0 border-amber-500/40 text-amber-700 dark:text-amber-300"
                                >
                                  Audio
                                </Badge>
                              )}
                              {m.contextWindow && (
                                <Badge
                                  variant="outline"
                                  className="text-[9px] px-1.5 py-0 font-mono"
                                >
                                  {Math.round(m.contextWindow / 1000)}k
                                </Badge>
                              )}
                            </>
                          );
                        })()}
                        <Badge variant="outline" className="text-[10px] font-normal px-1.5 py-0">
                          {isEmbedding ? (
                            <span className="flex items-center gap-1">
                              <Layers className="size-2.5" />
                              {m.defaultDimension ? `${m.defaultDimension}d` : "Embed"}
                            </span>
                          ) : (
                            m.tierLabel || "Inferencia"
                          )}
                        </Badge>
                        {m.recommended && (
                          <Badge className="text-[9px] px-1.5 py-0 bg-emerald-600 text-white">
                            Recomendado
                          </Badge>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Columna Derecha: Operación + Resumen Activo */}
          <div className="xl:col-span-6 space-y-4">
            {/* Parámetros Operativos */}
            <div className="rounded-xl border border-border bg-card p-3.5 space-y-3">
              <div className="flex items-center gap-2">
                <Clock className="size-4 text-primary" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Tiempos de Operación
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-2.5 rounded-lg border border-border/70 bg-muted/15 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold">Timeout NLU</span>
                    <span className="text-xs font-mono font-bold text-primary">
                      {currentTimeoutSec}s
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => updateTimeoutSec(currentTimeoutSec - 5)}
                      className="h-7 w-7 p-0"
                    >
                      <Minus className="size-3" />
                    </Button>
                    {[30, 45, 60].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => updateTimeoutSec(v)}
                        className={`flex-1 h-7 rounded text-[11px] font-medium border ${
                          currentTimeoutSec === v
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-background text-muted-foreground"
                        }`}
                      >
                        {v}s
                      </button>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => updateTimeoutSec(currentTimeoutSec + 5)}
                      className="h-7 w-7 p-0"
                    >
                      <Plus className="size-3" />
                    </Button>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg border border-border/70 bg-muted/15 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold">Auditoría Calidad</span>
                    <span className="text-xs font-mono font-bold text-primary">
                      {currentQualityMin}m
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => updateQualityMin(currentQualityMin - 1)}
                      className="h-7 w-7 p-0"
                    >
                      <Minus className="size-3" />
                    </Button>
                    {[5, 10, 15].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => updateQualityMin(v)}
                        className={`flex-1 h-7 rounded text-[11px] font-medium border ${
                          currentQualityMin === v
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-background text-muted-foreground"
                        }`}
                      >
                        {v}m
                      </button>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => updateQualityMin(currentQualityMin + 1)}
                      className="h-7 w-7 p-0"
                    >
                      <Plus className="size-3" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* Resumen Real de Configuración y Capacidades del Gateway */}
            <div className="rounded-xl border border-border bg-card p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Terminal className="size-4 text-primary" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Resumen Activo del Gateway
                  </h4>
                </div>
                <Badge variant="outline" className="text-[10px]">
                  {meta.kind}
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-lg border border-border/70 bg-muted/15">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Modelo de Inferencia (NLU / Chat)
                    </span>
                    {aiTestResult && !aiTestResult.ok && (
                      <Badge
                        variant="outline"
                        className="text-[9px] px-1.5 py-0 border-rose-500/40 text-rose-600"
                      >
                        Sin conexión
                      </Badge>
                    )}
                  </div>
                  <span className="font-mono font-semibold text-foreground truncate block mt-0.5">
                    {activeInferenceModel || "No seleccionado"}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg border border-border/70 bg-muted/15">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground block">
                    Modelo de Embeddings (RAG)
                  </span>
                  <span className="font-mono font-semibold text-foreground truncate block mt-0.5">
                    {activeEmbeddingModel || "Usa proveedor por defecto"}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1 text-[11px]">
                <Badge variant="secondary" className="text-[10px] font-normal">
                  ✓ Clasificación NLU
                </Badge>
                <Badge variant="secondary" className="text-[10px] font-normal">
                  ✓ Redacción de respuestas
                </Badge>
                <Badge variant="secondary" className="text-[10px] font-normal">
                  ✓ Auditoría de calidad
                </Badge>
                <Badge variant="secondary" className="text-[10px] font-normal">
                  {ai.provider === "gemini" || ai.provider === "ollama"
                    ? "✓ Embeddings nativos"
                    : "↗ Embeddings vía fallback"}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
