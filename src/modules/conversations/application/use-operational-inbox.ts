import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import * as conversationGateway from "@/modules/conversations/infrastructure/conversation.gateway";
import * as caseGateway from "@/modules/cases/infrastructure/case.gateway";
import { useCaseActions } from "@/modules/cases/application/use-case-actions";
import type {
  ConversationDto,
  ConversationStatus,
  MessageDto,
} from "@/modules/conversations/domain/conversation";
import type { CaseDto, CaseSummaryDto, CaseTimelineEntryDto } from "@/modules/cases/domain/case";
import { useSession } from "@/modules/identity/application/use-session";
import { subscribeRealtimeEvents } from "@/modules/realtime/infrastructure/realtime-bus";
import { setTotalUnread, setActiveChatId } from "@/modules/realtime/application/unread.state";
import type { AutomationStateDto } from "@/modules/cases/domain/case";

type InboxOptions = {
  /** Filtra por departamento (id real). undefined = todos los departamentos visibles. */
  departmentId?: string;
  /** Filtra por agente asignado (puede ser "a mí mismo" o cualquier otro agente). undefined = todos. */
  agentId?: string;
  /** Filtra por estado de conversación. Por defecto "open" (las que requieren atención). */
  status?: ConversationStatus | "all";
  /** Prefiere esta conversación al cargar (deep-link desde menciones internas / notificaciones). */
  initialConversationId?: string | null;
};

/**
 * Caso de uso "bandeja operativa": orquesta conversations + cases + realtime.
 * Las acciones de caso viven en cases/application/use-case-actions (DRY, se
 * comparte con escalations y assignment).
 */
export function useOperationalInbox(options: InboxOptions = {}) {
  const session = useSession();
  const [conversations, setConversations] = useState<ConversationDto[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageDto[]>([]);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [loadingOlderMessages, setLoadingOlderMessages] = useState(false);
  const messagesRef = useRef<MessageDto[]>([]);
  messagesRef.current = messages;
  const hasMoreMessagesRef = useRef(false);
  hasMoreMessagesRef.current = hasMoreMessages;
  const loadingOlderRef = useRef(false);
  loadingOlderRef.current = loadingOlderMessages;
  const MESSAGES_PAGE_SIZE = 50;
  const [cases, setCases] = useState<CaseDto[]>([]);
  const [caseSummary, setCaseSummary] = useState<CaseSummaryDto | null>(null);
  const [caseTimeline, setCaseTimeline] = useState<CaseTimelineEntryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [automationState, setAutomationState] = useState<{
    caseId: string;
    enabled: boolean;
    disabledReason: string | null;
  } | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const resolvedLimitRef = useRef(40);
  const closedLimitRef = useRef(20);
  const singleStatusLimitRef = useRef(40);
  const hasMoreByStatusRef = useRef<Record<ConversationStatus, boolean>>({
    open: false,
    pending: false,
    resolved: true,
    closed: true,
  });
  const selectedIdRef = useRef<string | null>(null);
  selectedIdRef.current = selectedId;
  const conversationsRef = useRef<ConversationDto[]>([]);
  conversationsRef.current = conversations;

  const reload = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!session) return;
      if (!opts?.silent) setLoading(true);
      try {
        let data: ConversationDto[];
        if (options.status === "all") {
          const resolvedLimit = resolvedLimitRef.current;
          const closedLimit = closedLimitRef.current;
          const [openList, pendingList, resolvedList, closedList] = await Promise.all([
            conversationGateway.listConversations({
              departmentId: options.departmentId,
              userId: options.agentId,
              status: "open",
              limit: 300,
              offset: 0,
            }),
            conversationGateway.listConversations({
              departmentId: options.departmentId,
              userId: options.agentId,
              status: "pending",
              limit: 200,
              offset: 0,
            }),
            conversationGateway.listConversations({
              departmentId: options.departmentId,
              userId: options.agentId,
              status: "resolved",
              limit: resolvedLimit,
              offset: 0,
            }),
            conversationGateway.listConversations({
              departmentId: options.departmentId,
              userId: options.agentId,
              status: "closed",
              limit: closedLimit,
              offset: 0,
            }),
          ]);
          const seenIds = new Set<string>();
          data = [];
          for (const bucket of [openList, pendingList, resolvedList, closedList]) {
            for (const item of bucket) {
              if (!seenIds.has(item.id)) {
                seenIds.add(item.id);
                data.push(item);
              }
            }
          }
          hasMoreByStatusRef.current = {
            open: openList.length >= 300,
            pending: pendingList.length >= 200,
            resolved: resolvedList.length >= resolvedLimit,
            closed: closedList.length >= closedLimit,
          };
          setHasMore(Object.values(hasMoreByStatusRef.current).some(Boolean));
        } else {
          const singleLimit = singleStatusLimitRef.current;
          data = await conversationGateway.listConversations({
            departmentId: options.departmentId,
            userId: options.agentId,
            status: options.status ?? "open",
            limit: singleLimit,
            offset: 0,
          });
          setHasMore(data.length >= singleLimit);
        }

        const preferred = options.initialConversationId;
        if (preferred && !data.some((c) => c.id === preferred)) {
          try {
            const single = await conversationGateway.getConversation(preferred);
            if (single) {
              data = [single, ...data];
            }
          } catch {
            // silencioso
          }
        }

        const prevId = selectedIdRef.current;
        const nextId =
          preferred && data.some((c) => c.id === preferred)
            ? preferred
            : prevId && data.some((c) => c.id === prevId)
              ? prevId
              : options.initialConversationId
                ? (data[0]?.id ?? null)
                : null;

        // La conversación activa actual no debe tener conteo no leído en la UI
        const normalizedData = data.map((c) => (c.id === nextId ? { ...c, unreadCount: 0 } : c));
        setConversations(normalizedData);

        const total = normalizedData.reduce((acc, c) => acc + (c.unreadCount || 0), 0);
        setTotalUnread(total);

        setSelectedId(nextId);
        if (nextId) {
          setActiveChatId(nextId);
          const activeConv = data.find((c) => c.id === nextId);
          if (activeConv && (activeConv.unreadCount ?? 0) > 0) {
            void conversationGateway.markAsRead(nextId).catch(() => {});
          }
        } else {
          setActiveChatId(null);
          setMessages([]);
          setCases([]);
        }
      } catch (e) {
        if (!opts?.silent) {
          toast.error(e instanceof Error ? e.message : "Error cargando bandeja");
        }
      } finally {
        if (!opts?.silent) setLoading(false);
      }
    },
    [session, options.departmentId, options.agentId, options.status, options.initialConversationId],
  );

  const selectConversation = useCallback((id: string | null) => {
    setSelectedId(id);
    setActiveChatId(id);
    if (id) {
      setConversations((prev) => {
        const next = prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c));
        setTotalUnread(next.reduce((acc, c) => acc + (c.unreadCount || 0), 0));
        return next;
      });
      void conversationGateway.markAsRead(id).catch(() => {});
    }
  }, []);

  useEffect(() => {
    resolvedLimitRef.current = 40;
    closedLimitRef.current = 20;
    singleStatusLimitRef.current = 40;
    void reload();
    return () => {
      setActiveChatId(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    session?.id,
    options.departmentId,
    options.agentId,
    options.status,
    options.initialConversationId,
  ]);

  const loadThread = useCallback(async (conversationId: string) => {
    const [msgs, convCases] = await Promise.all([
      conversationGateway.listMessages(conversationId, { limit: MESSAGES_PAGE_SIZE }),
      conversationGateway.listCasesForConversation(conversationId),
    ]);
    setMessages(msgs);
    setHasMoreMessages(msgs.length === MESSAGES_PAGE_SIZE);
    hasMoreMessagesRef.current = msgs.length === MESSAGES_PAGE_SIZE;
    setCases(convCases);
  }, []);

  const loadOlderMessages = useCallback(async (): Promise<number> => {
    if (!selectedId || loadingOlderRef.current || !hasMoreMessagesRef.current) return 0;
    const currentMsgs = messagesRef.current;
    const oldest = currentMsgs[0];
    if (!oldest) return 0;
    setLoadingOlderMessages(true);
    loadingOlderRef.current = true;
    try {
      const older = await conversationGateway.listMessages(selectedId, {
        limit: MESSAGES_PAGE_SIZE,
        cursor: oldest.createdAt,
      });
      if (older.length < MESSAGES_PAGE_SIZE) {
        setHasMoreMessages(false);
        hasMoreMessagesRef.current = false;
      }
      if (older.length > 0) {
        const existingIds = new Set(currentMsgs.map((m) => m.id));
        const uniqueOlder = older.filter((m) => !existingIds.has(m.id));
        setMessages((prev) => [...uniqueOlder, ...prev]);
        return uniqueOlder.length;
      }
      return 0;
    } catch {
      toast.error("Error cargando mensajes anteriores");
      return 0;
    } finally {
      setLoadingOlderMessages(false);
      loadingOlderRef.current = false;
    }
  }, [selectedId]);

  const loadUntilFound = useCallback(
    async (predicate: (m: MessageDto) => boolean): Promise<boolean> => {
      if (!selectedId) return false;
      if (messagesRef.current.some(predicate)) return true;
      while (hasMoreMessagesRef.current) {
        const loaded = await loadOlderMessages();
        if (loaded === 0) break;
        if (messagesRef.current.some(predicate)) return true;
      }
      return messagesRef.current.some(predicate);
    },
    [selectedId, loadOlderMessages],
  );

  useEffect(() => {
    if (!selectedId) {
      setMessages([]);
      setHasMoreMessages(false);
      hasMoreMessagesRef.current = false;
      setCases([]);
      setCaseSummary(null);
      setCaseTimeline([]);
      setAutomationState(null);
      setActiveChatId(null);
      return;
    }
    let cancelled = false;
    setCaseSummary(null);
    setCaseTimeline([]);
    setAutomationState(null);
    setActiveChatId(selectedId);

    // Optimísticamente garantizar que la conversación abierta tenga 0 en el badge local
    setConversations((prev) => {
      const next = prev.map((c) => (c.id === selectedId ? { ...c, unreadCount: 0 } : c));
      setTotalUnread(next.reduce((acc, c) => acc + (c.unreadCount || 0), 0));
      return next;
    });

    (async () => {
      try {
        const [msgs, convCases, automation] = await Promise.all([
          conversationGateway.listMessages(selectedId, { limit: MESSAGES_PAGE_SIZE }),
          conversationGateway.listCasesForConversation(selectedId),
          conversationGateway.getConversationAutomation(selectedId),
        ]);
        await conversationGateway.markAsRead(selectedId).catch(() => {});
        if (!cancelled) {
          setMessages(msgs);
          setHasMoreMessages(msgs.length === MESSAGES_PAGE_SIZE);
          hasMoreMessagesRef.current = msgs.length === MESSAGES_PAGE_SIZE;
          setCases(convCases);
          setAutomationState(automation);
        }
      } catch (e) {
        if (!cancelled) {
          toast.error(e instanceof Error ? e.message : "Error cargando chat");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const selected = conversations.find((c) => c.id === selectedId) ?? null;
  const activeCase = useMemo(() => {
    if (!selected) return null;
    return (
      cases.find((c) => c.id === selected.activeCaseId) ??
      cases.find((c) => c.status === "WAITING_USER" || c.status === "ACTIVE") ??
      cases.find((c) => c.status === "ESCALATED" || c.status === "HUMAN_ACTIVE") ??
      cases[0] ??
      null
    );
  }, [cases, selected]);

  // Tiempo real: refresca hilo/lista según lo que llegue por SSE (03_REALTIME_NOTIFICATIONS.md §2).
  useEffect(() => {
    return subscribeRealtimeEvents((event) => {
      if (event.type === "MESSAGE_EDITED") {
        const { conversationId, messageId, newBody, editedAt } = event;
        // Actualizar la lista de mensajes en memoria/estado si es la conversación abierta
        if (conversationId === selectedIdRef.current) {
          setMessages((prevMessages) =>
            prevMessages.map((msg) =>
              msg.id === messageId
                ? {
                    ...msg,
                    body: newBody,
                    editedAt,
                  }
                : msg,
            ),
          );
        }
        // Si la conversación tiene lastMessagePreview, actualizar el snippet si corresponde
        setConversations((prevList) =>
          prevList.map((conv) =>
            conv.id === conversationId && conv.lastMessagePreview
              ? {
                  ...conv,
                  lastMessagePreview: {
                    ...conv.lastMessagePreview,
                    body: newBody,
                    editedAt,
                  },
                }
              : conv,
          ),
        );
        return;
      }
      if (
        event.type === "MESSAGE_RECEIVED" ||
        event.type === "MESSAGE_SENT" ||
        event.type === "MESSAGE_STATUS_UPDATED"
      ) {
        if (
          event.type === "MESSAGE_STATUS_UPDATED" &&
          (event as { status?: string }).status === "failed"
        ) {
          const errRaw = String((event as { errorMessage?: string }).errorMessage || "");
          const is24h =
            errRaw.toLowerCase().includes("24 horas") ||
            errRaw.toLowerCase().includes("24-hour") ||
            errRaw.toLowerCase().includes("131047") ||
            errRaw.toLowerCase().includes("re-engagement") ||
            errRaw.toLowerCase().includes("plantilla") ||
            errRaw.toLowerCase().includes("template");
          if (is24h) {
            toast.error(
              "Ventana de 24h de WhatsApp cerrada: No se pudo entregar el mensaje. Debes enviar una plantilla aprobada (Template) para reabrir la conversación.",
              { duration: 8000 },
            );
          } else {
            toast.error(`Fallo al entregar mensaje en WhatsApp: ${errRaw || "Error de entrega"}`, {
              duration: 5000,
            });
          }
        }
        if (event.conversationId === selectedIdRef.current) {
          void loadThread(event.conversationId);
          void conversationGateway.markAsRead(event.conversationId).catch(() => {});
        }
        void reload({ silent: true });
        return;
      }
      if (
        event.type === "CASE_ESCALATED" ||
        event.type === "CASE_CLAIMED" ||
        event.type === "HUMAN_ASSIGNED" ||
        event.type === "AUTOMATION_ENABLED" ||
        event.type === "AUTOMATION_DISABLED" ||
        event.type === "CASE_SCHEDULED_REMINDER"
      ) {
        if (event.type === "AUTOMATION_DISABLED") {
          setAutomationState({
            caseId: activeCase?.id ?? "",
            enabled: false,
            disabledReason: "manual_override",
          });
        }
        void reload({ silent: true });
        if (selectedIdRef.current) void loadThread(selectedIdRef.current);
      }
    });
  }, [reload, loadThread, activeCase?.id]);

  const refreshActiveCase = useCallback(async () => {
    if (!activeCase) return;
    try {
      const fresh = await caseGateway.getCase(activeCase.id);
      setCases((prev) => prev.map((c) => (c.id === fresh.id ? fresh : c)));
    } catch {
      // silencioso: el próximo reload silencioso lo corrige
    }
  }, [activeCase]);

  const loadCaseSummary = useCallback(async (caseId: string) => {
    try {
      const [summary, timeline] = await Promise.all([
        caseGateway.getCaseSummary(caseId),
        caseGateway.getCaseTimeline(caseId),
      ]);
      setCaseSummary(summary);
      setCaseTimeline(timeline);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo cargar el resumen del caso");
    }
  }, []);

  const caseActions = useCaseActions(session, async () => {
    await refreshActiveCase();
    if (activeCase) void loadCaseSummary(activeCase.id);
    await reload({ silent: true });
  });

  const sendReply = async (body: string) => {
    if (!session || !selectedId) return false;
    const trimmed = body.trim();
    if (!trimmed) return false;
    setSending(true);
    try {
      const message = await conversationGateway.replyAsHuman(selectedId, session.id, trimmed);
      setMessages((prev) => [...prev, message]);
      await refreshActiveCase();
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo enviar");
      return false;
    } finally {
      setSending(false);
    }
  };

  const sendTemplate = async (
    templateName: string,
    languageCode = "es",
    parameters: string[] = [],
  ): Promise<boolean> => {
    if (!selectedId) return false;
    setSending(true);
    try {
      const message = await conversationGateway.sendTemplate(
        selectedId,
        templateName,
        languageCode,
        parameters,
      );
      setMessages((prev) => [...prev, message]);
      await refreshActiveCase();
      toast.success("Plantilla enviada exitosamente");
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error al enviar plantilla");
      return false;
    } finally {
      setSending(false);
    }
  };

  const takeControl = async () => {
    if (!session || !selectedId) return;
    setSending(true);
    try {
      await conversationGateway.takeControl(selectedId, session.id);
      setAutomationState({
        caseId: activeCase?.id ?? "",
        enabled: false,
        disabledReason: "manual_override",
      });
      setConversations((prev) =>
        prev.map((c) =>
          c.id === selectedId
            ? {
                ...c,
                activeCase: c.activeCase
                  ? {
                      ...c.activeCase,
                      automationEnabled: false,
                      status: "HUMAN_ACTIVE",
                      assignedAgentId: session.id,
                      assignedAgentName: session.name,
                    }
                  : undefined,
              }
            : c,
        ),
      );
      setCases((prev) =>
        prev.map((cs) =>
          cs.id === activeCase?.id
            ? {
                ...cs,
                status: "HUMAN_ACTIVE",
                assignedAgentId: session.id,
                automation: {
                  ...cs.automation,
                  enabled: false,
                  disabledReason: "manual_override",
                  disabledAt: new Date().toISOString(),
                },
              }
            : cs,
        ),
      );
      toast.success("Control tomado");
      await reload({ silent: true });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo tomar control");
    } finally {
      setSending(false);
    }
  };

  const loadMore = useCallback(
    async (targetStatus?: ConversationStatus) => {
      if (!session || loadingMore || !hasMore) return;
      setLoadingMore(true);
      try {
        const PAGE_SIZE = 40;
        if (options.status === "all") {
          const effectiveStatus: ConversationStatus = targetStatus ?? "resolved";
          if (!hasMoreByStatusRef.current[effectiveStatus]) {
            return;
          }
          const existingCount = conversationsRef.current.filter(
            (c) => c.status === effectiveStatus,
          ).length;
          const more = await conversationGateway.listConversations({
            departmentId: options.departmentId,
            userId: options.agentId,
            status: effectiveStatus,
            limit: PAGE_SIZE,
            offset: existingCount,
          });
          if (effectiveStatus === "resolved") {
            resolvedLimitRef.current = Math.min(
              500,
              Math.max(resolvedLimitRef.current, existingCount + more.length),
            );
          } else if (effectiveStatus === "closed") {
            closedLimitRef.current = Math.min(
              500,
              Math.max(closedLimitRef.current, existingCount + more.length),
            );
          }
          if (more.length < PAGE_SIZE) {
            hasMoreByStatusRef.current[effectiveStatus] = false;
            setHasMore(Object.values(hasMoreByStatusRef.current).some(Boolean));
          }
          if (more.length > 0) {
            setConversations((prev) => {
              const seen = new Set(prev.map((c) => c.id));
              const fresh = more.filter((c) => !seen.has(c.id));
              return fresh.length > 0 ? [...prev, ...fresh] : prev;
            });
          }
        } else {
          const currentLen = conversationsRef.current.length;
          const more = await conversationGateway.listConversations({
            departmentId: options.departmentId,
            userId: options.agentId,
            status: options.status ?? "open",
            limit: PAGE_SIZE,
            offset: currentLen,
          });
          singleStatusLimitRef.current = Math.min(500, currentLen + more.length);
          setHasMore(more.length >= PAGE_SIZE);
          if (more.length > 0) {
            setConversations((prev) => {
              const seen = new Set(prev.map((c) => c.id));
              const fresh = more.filter((c) => !seen.has(c.id));
              return fresh.length > 0 ? [...prev, ...fresh] : prev;
            });
          }
        }
      } finally {
        setLoadingMore(false);
      }
    },
    [session, loadingMore, hasMore, options.departmentId, options.agentId, options.status],
  );

  return {
    session,
    conversations,
    hasMore,
    loadingMore,
    loadMore,
    selected,
    selectedId,
    setSelectedId: selectConversation,
    messages,
    cases,
    activeCase,
    automationState,
    caseSummary,
    caseTimeline,
    loadCaseSummary,
    loading,
    busy: sending || caseActions.busy,
    reload,
    hasMoreMessages,
    loadingOlderMessages,
    loadOlderMessages,
    loadUntilFound,
    sendReply,
    sendTemplate,
    takeControl,
    claim: () => (activeCase ? caseActions.claim(activeCase.id) : Promise.resolve(false)),
    assign: (agentUserId: string) =>
      activeCase ? caseActions.assign(activeCase.id, agentUserId) : Promise.resolve(false),
    reassign: (agentUserId: string) =>
      activeCase ? caseActions.reassign(activeCase.id, agentUserId) : Promise.resolve(false),
    complete: (closeReason?: caseGateway.CloseReason, note?: string) =>
      activeCase
        ? caseActions.complete(activeCase.id, closeReason ?? "RESOLVED", note)
        : Promise.resolve(false),
    schedule: (scheduledAt: string, scheduleTag?: string, reminderReason?: string) =>
      activeCase
        ? caseActions.schedule(activeCase.id, scheduledAt, scheduleTag, reminderReason)
        : Promise.resolve(false),
    cancel: (reason: string) =>
      activeCase ? caseActions.cancel(activeCase.id, reason) : Promise.resolve(false),
    transfer: (toDepartmentId: string | undefined, reason: string, toAgentId?: string) =>
      activeCase
        ? caseActions.transfer(activeCase.id, toDepartmentId, reason, toAgentId)
        : Promise.resolve(false),
    disableAutomation: (reason: string) =>
      activeCase ? caseActions.disableAutomation(activeCase.id, reason) : Promise.resolve(false),
    reactivateAutomation: () =>
      activeCase ? caseActions.reactivateAutomation(activeCase.id) : Promise.resolve(false),
    advanceCase: (entities: Record<string, unknown>) =>
      activeCase ? caseActions.advance(activeCase.id, entities) : Promise.resolve(false),
    syncCaseData: () => (activeCase ? caseActions.syncData(activeCase.id) : Promise.resolve(false)),
    syncBalance: () =>
      activeCase ? caseActions.syncBalance(activeCase.id) : Promise.resolve(false),
    diagnoseCase: (contractId?: string) =>
      activeCase ? caseActions.diagnose(activeCase.id, contractId) : Promise.resolve(false),
  };
}
