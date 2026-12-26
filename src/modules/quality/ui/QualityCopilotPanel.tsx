import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowUp,
  Bot,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Loader2,
  MessageSquare,
  MessageSquarePlus,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { toast } from "sonner";
import { CopilotMarkdown } from "./CopilotMarkdown";
import {
  qualityCopilotGateway,
  type QualityCopilotMessage,
  type QualityCopilotSession,
} from "../infrastructure/quality-copilot.gateway";

type LocalCopilotMessage = QualityCopilotMessage & {
  steps?: string[];
  rating?: "up" | "down";
};

const QUICK_PROMPTS = [
  "¿Cuáles son los tópicos y quejas que más se repiten últimamente?",
  "¿Cuántos casos activos y resueltos tiene cada agente hoy?",
  "¿Qué campañas masivas se enviaron y cuántos fallos tuvieron?",
  "¿Cómo creo una campaña masiva y registro nuevos contactos?",
];

export type QualityCopilotPanelProps = {
  fullHeight?: boolean;
};

const COPILOT_SESSION_STORAGE_KEY = "goticket_copilot_active_session_id";

export function QualityCopilotPanel({ fullHeight = false }: QualityCopilotPanelProps) {
  const [sessions, setSessions] = useState<QualityCopilotSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<LocalCopilotMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [liveSteps, setLiveSteps] = useState<string[]>([]);
  const [expandedSteps, setExpandedSteps] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, liveSteps, loading]);

  const loadSessions = async (restoreLast = false) => {
    try {
      const list = await qualityCopilotGateway.listSessions();
      setSessions(list);
      if (restoreLast) {
        const savedId =
          typeof window !== "undefined"
            ? sessionStorage.getItem(COPILOT_SESSION_STORAGE_KEY)
            : null;
        if (savedId && list.some((s) => s.id === savedId)) {
          await handleSelectSession(savedId);
        }
      }
    } catch {
      // Silencioso en carga inicial
    }
  };

  useEffect(() => {
    void loadSessions(true);
  }, []);

  const handleSelectSession = async (id: string) => {
    setActiveSessionId(id);
    if (typeof window !== "undefined") {
      sessionStorage.setItem(COPILOT_SESSION_STORAGE_KEY, id);
    }
    try {
      const detail = await qualityCopilotGateway.getSession(id);
      setMessages(detail.messages);
    } catch {
      toast.error("No se pudo cargar la sesión");
    }
  };

  const handleNewSession = () => {
    abortRef.current?.abort();
    setActiveSessionId(undefined);
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(COPILOT_SESSION_STORAGE_KEY);
    }
    setMessages([]);
    setLiveSteps([]);
  };

  const submitQuestion = async (rawQuestion: string) => {
    const q = rawQuestion.trim();
    if (!q || loading) return;

    const optimisticUser: LocalCopilotMessage = {
      id: `tmp-${Date.now()}`,
      sessionId: activeSessionId ?? "new",
      role: "user",
      content: q,
      findings: null,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);
    setQuestion("");
    setLiveSteps([]);
    setLoading(true);

    const collectedSteps: string[] = [];
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await qualityCopilotGateway.queryStream(
        {
          sessionId: activeSessionId,
          question: q,
        },
        (step) => {
          if (
            step.startsWith("Redactando") &&
            collectedSteps.length > 0 &&
            collectedSteps[collectedSteps.length - 1]!.startsWith("Redactando")
          ) {
            collectedSteps[collectedSteps.length - 1] = step;
          } else {
            collectedSteps.push(step);
          }
          setLiveSteps([...collectedSteps]);
        },
        { signal: controller.signal },
      );
      setActiveSessionId(res.sessionId);
      const assistantMsg: LocalCopilotMessage = {
        id: `ast-${Date.now()}`,
        sessionId: res.sessionId,
        role: "assistant",
        content: res.answer,
        findings: res.findings,
        steps: [...collectedSteps],
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
      void loadSessions();
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setMessages((prev) => [
          ...prev,
          {
            id: `abort-${Date.now()}`,
            sessionId: activeSessionId ?? "abort",
            role: "assistant",
            content: "Consulta detenida por el usuario.",
            findings: null,
            steps: [...collectedSteps],
            createdAt: new Date().toISOString(),
          },
        ]);
      } else {
        const errorText =
          err instanceof Error ? err.message : "Error inesperado al consultar al asistente";
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            sessionId: activeSessionId ?? "error",
            role: "assistant",
            content: `⚠️ No se pudo completar el análisis: ${errorText}`,
            findings: null,
            steps: [...collectedSteps],
            createdAt: new Date().toISOString(),
          },
        ]);
      }
    } finally {
      abortRef.current = null;
      setLoading(false);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    void submitQuestion(question);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignorar si no hay permiso de portapapeles
    }
  };

  const groupedSessions = useMemo(() => {
    const today = new Date();
    const startToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    const startYesterday = startToday - 86400000;
    const groups: { label: string; items: QualityCopilotSession[] }[] = [
      { label: "Hoy", items: [] },
      { label: "Ayer", items: [] },
      { label: "Anteriores", items: [] },
    ];
    for (const s of sessions) {
      const ts = new Date(s.updatedAt).getTime();
      if (ts >= startToday) groups[0]!.items.push(s);
      else if (ts >= startYesterday) groups[1]!.items.push(s);
      else groups[2]!.items.push(s);
    }
    return groups.filter((g) => g.items.length > 0);
  }, [sessions]);

  const containerHeightClass = fullHeight
    ? "h-[calc(100vh-8.5rem)] min-h-[520px]"
    : "h-[calc(100vh-300px)] min-h-[420px] pb-4";

  return (
    <div className={`grid grid-cols-1 lg:grid-cols-12 gap-4 ${containerHeightClass}`}>
      {/* Sidebar de sesiones */}
      <aside className="lg:col-span-3 rounded-2xl border border-border bg-card p-3 flex flex-col gap-2.5 overflow-hidden">
        <button
          type="button"
          onClick={handleNewSession}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:brightness-95 transition cursor-pointer shadow-xs"
        >
          <MessageSquarePlus className="size-3.5" />
          <span>Nueva conversación</span>
        </button>

        <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-1 pt-1">
          Historial reciente
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {sessions.length === 0 ? (
            <p className="text-[11px] text-muted-foreground text-center py-8">
              Aún no tienes consultas guardadas.
            </p>
          ) : (
            groupedSessions.map((grp) => (
              <div key={grp.label} className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/80 px-2 pt-1">
                  {grp.label}
                </div>
                {grp.items.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => void handleSelectSession(s.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-xl text-xs transition-colors cursor-pointer flex items-center gap-2 ${
                      activeSessionId === s.id
                        ? "bg-primary/15 text-primary font-semibold border border-primary/30"
                        : "hover:bg-muted/70 text-foreground/90"
                    }`}
                    title={s.title}
                  >
                    <MessageSquare className="size-3.5 shrink-0 opacity-70" />
                    <span className="truncate flex-1">{s.title}</span>
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Área principal de chat */}
      <section className="lg:col-span-9 rounded-2xl border border-border bg-card flex flex-col overflow-hidden">
        <header className="px-5 py-3.5 border-b border-border flex items-center justify-between gap-3 bg-card/80">
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-xl bg-primary/15 text-primary grid place-items-center shrink-0">
              <Sparkles className="size-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">
                Copiloto IA Operativo de GoTicket
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Consulta en tiempo real sobre conversaciones, agentes, colas, campañas o uso de la
                app.
              </p>
            </div>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 text-[10px] font-semibold">
            <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Conectado a datos reales
          </span>
        </header>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {messages.length === 0 && (
            <div className="max-w-2xl mx-auto py-8 space-y-6 text-center">
              <div className="space-y-2">
                <div className="size-12 rounded-2xl bg-primary/10 text-primary grid place-items-center mx-auto">
                  <Bot className="size-6" />
                </div>
                <h4 className="text-base font-bold text-foreground">¿Qué deseas consultar hoy?</h4>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  Puedo consultar métricas de agentes, analizar quejas en conversaciones, revisar
                  campañas o explicarte cómo usar cualquier módulo.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                {QUICK_PROMPTS.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    onClick={() => void submitQuestion(qp)}
                    className="p-3 rounded-xl border border-border bg-background/60 hover:bg-accent/50 hover:border-primary/40 text-xs text-foreground/90 transition-all cursor-pointer flex items-start gap-2"
                  >
                    <Sparkles className="size-3.5 text-primary shrink-0 mt-0.5" />
                    <span>{qp}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col gap-2 ${m.role === "user" ? "items-end" : "items-start"}`}
            >
              {m.role === "assistant" && m.steps && m.steps.length > 0 && (
                <div className="max-w-[85%]">
                  <button
                    type="button"
                    onClick={() => setExpandedSteps((prev) => ({ ...prev, [m.id]: !prev[m.id] }))}
                    className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  >
                    <ChevronDown
                      className={`size-3 transition-transform ${expandedSteps[m.id] ? "rotate-180" : ""}`}
                    />
                    <span>Proceso ejecutado ({m.steps.length} pasos)</span>
                  </button>
                  {expandedSteps[m.id] && (
                    <div className="mt-1.5 pl-3 border-l-2 border-border space-y-1">
                      {m.steps.map((st, idx) => (
                        <p key={`${m.id}-st-${idx}`} className="text-[11px] text-muted-foreground">
                          • {st}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {m.role === "user" ? (
                <div className="max-w-[65%] rounded-2xl rounded-br-sm px-4 py-2.5 text-[13px] bg-primary text-primary-foreground font-medium shadow-xs">
                  {m.content}
                </div>
              ) : (
                <div className="w-full max-w-3xl flex items-start gap-3">
                  <div className="size-7 rounded-lg bg-primary/15 text-primary grid place-items-center shrink-0 mt-0.5">
                    <Sparkles className="size-3.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <CopilotMarkdown content={m.content} />
                  </div>
                </div>
              )}

              {m.role === "assistant" && (
                <div className="flex items-center gap-2 px-1">
                  <button
                    type="button"
                    onClick={() => void handleCopy(m.id, m.content)}
                    className="inline-flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground cursor-pointer"
                    title="Copiar respuesta"
                  >
                    {copiedId === m.id ? (
                      <Check className="size-3 text-emerald-500" />
                    ) : (
                      <Copy className="size-3" />
                    )}
                    <span>{copiedId === m.id ? "Copiado" : "Copiar"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setMessages((prev) =>
                        prev.map((x) => (x.id === m.id ? { ...x, rating: "up" } : x)),
                      )
                    }
                    className={`p-1 rounded hover:bg-muted cursor-pointer ${
                      m.rating === "up" ? "text-emerald-500" : "text-muted-foreground"
                    }`}
                    title="Respuesta útil"
                  >
                    <ThumbsUp className="size-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setMessages((prev) =>
                        prev.map((x) => (x.id === m.id ? { ...x, rating: "down" } : x)),
                      )
                    }
                    className={`p-1 rounded hover:bg-muted cursor-pointer ${
                      m.rating === "down" ? "text-rose-500" : "text-muted-foreground"
                    }`}
                    title="Respuesta mejorable"
                  >
                    <ThumbsDown className="size-3" />
                  </button>
                </div>
              )}

              {m.findings && m.findings.length > 0 && (
                <div className="w-full max-w-[92%] grid grid-cols-1 md:grid-cols-2 gap-2.5 mt-1">
                  {m.findings.map((f) => (
                    <div
                      key={`${m.id}-${f.conversationId}`}
                      className="p-3.5 rounded-xl border border-border bg-background/70 hover:border-primary/40 transition-colors flex flex-col justify-between gap-2"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-foreground truncate">
                            {f.customerName}
                          </span>
                          <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                            {f.waPhone}
                          </span>
                        </div>
                        {f.departmentName && (
                          <span className="inline-block text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold">
                            {f.departmentName}
                          </span>
                        )}
                        {f.reason && <p className="text-[11px] text-foreground/90">{f.reason}</p>}
                        {f.evidence && (
                          <p className="text-[10px] italic text-muted-foreground border-l-2 border-primary/40 pl-2">
                            &ldquo;{f.evidence}&rdquo;
                          </p>
                        )}
                      </div>

                      <Link
                        to="/bandeja"
                        search={{ conversationId: f.conversationId }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline self-end"
                      >
                        <span>Abrir conversación</span>
                        <ExternalLink className="size-3" />
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="max-w-3xl flex items-start gap-3">
              <div className="size-7 rounded-lg bg-primary/15 text-primary grid place-items-center shrink-0">
                <Loader2 className="size-3.5 animate-spin" />
              </div>
              <div className="flex-1 pt-1">
                <p className="text-xs font-medium text-foreground/90">
                  {liveSteps[liveSteps.length - 1] ?? "Analizando..."}
                </p>
                {liveSteps.length > 1 && (
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    Paso {liveSteps.length} en curso
                  </p>
                )}
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={handleSend} className="p-3.5 border-t border-border bg-card/80">
          <div className="max-w-3xl mx-auto flex items-center gap-2 rounded-2xl border border-border bg-background px-3 py-1.5 focus-within:border-primary/70 transition-colors">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Pregunta sobre conversaciones, agentes, campañas o uso de la app..."
              className="flex-1 bg-transparent py-1.5 text-xs text-foreground outline-none placeholder:text-muted-foreground/70"
            />
            {loading ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="size-8 rounded-full bg-rose-500/15 text-rose-500 border border-rose-500/30 grid place-items-center hover:bg-rose-500/25 transition cursor-pointer shrink-0"
                title="Detener"
                aria-label="Detener"
              >
                <Square className="size-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!question.trim()}
                className="size-8 rounded-full bg-primary text-primary-foreground grid place-items-center hover:brightness-95 disabled:opacity-40 transition cursor-pointer shrink-0"
                title="Enviar"
                aria-label="Enviar"
              >
                <ArrowUp className="size-4" />
              </button>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}
