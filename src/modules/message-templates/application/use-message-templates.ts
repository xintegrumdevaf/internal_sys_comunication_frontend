import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useSession } from "@/modules/identity/application/use-session";
import type {
  MessageTemplate,
  TemplateCategory,
  TemplateStatus,
  WabaConnectionDto,
} from "@/modules/message-templates/domain/message-template";
import {
  extractTemplateVariables,
  validateAllTemplatePolicies,
  validateMetaTemplateName,
  validateTemplateBody,
} from "@/modules/message-templates/domain/message-template";
import {
  createMessageTemplate as apiCreateTemplate,
  deleteMessageTemplate as apiDeleteTemplate,
  syncAllMessageTemplates as apiSyncAllTemplates,
  listMessageTemplates as apiListTemplates,
  listWabaConnections as apiListConnections,
  type CreateMessageTemplatePayload,
} from "@/modules/message-templates/infrastructure/message-template.gateway";

export type MessageTemplateFilters = {
  search: string;
  category: TemplateCategory | "";
  connectionId: string;
  status: TemplateStatus | "";
};

const INITIAL_FILTERS: MessageTemplateFilters = {
  search: "",
  category: "",
  connectionId: "",
  status: "",
};

const PENDING_POLL_INTERVAL_MS = 10_000;

export type CreateTemplateResult = { success: boolean; error?: string };

export function useMessageTemplates(opts?: {
  pausePolling?: boolean;
  initialFilters?: Partial<MessageTemplateFilters>;
  initialViewMode?: "list" | "grid";
}) {
  const session = useSession();
  const pausePolling = opts?.pausePolling === true;

  const [filters, setFilters] = useState<MessageTemplateFilters>(() => ({
    ...INITIAL_FILTERS,
    ...opts?.initialFilters,
  }));
  const [viewMode, setViewMode] = useState<"list" | "grid">(opts?.initialViewMode ?? "list");
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [connections, setConnections] = useState<WabaConnectionDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [syncing, setSyncing] = useState(false);

  // Modales
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<MessageTemplate | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [deletingTemplate, setDeletingTemplate] = useState<MessageTemplate | null>(null);

  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Carga inicial y recarga
  const reload = useCallback(
    async (optsReload?: { silent?: boolean }) => {
      if (!optsReload?.silent) setLoading(true);
      const agentId = session?.id;

      try {
        const templatesRes = await apiListTemplates({
          query: filters.search || undefined,
          category: filters.category || undefined,
          connectionId: filters.connectionId || undefined,
          status: filters.status || undefined,
          agentUserId: agentId,
        });
        setTemplates(templatesRes);
      } catch {
        setTemplates([]);
        if (!optsReload?.silent) {
          toast.error("No se pudieron cargar las plantillas desde el servidor");
        }
      }

      try {
        const connectionsRes = await apiListConnections(agentId);
        setConnections(Array.isArray(connectionsRes) ? connectionsRes : []);
      } catch {
        setConnections([]);
      } finally {
        if (!optsReload?.silent) setLoading(false);
      }
    },
    [session?.id, filters],
  );

  useEffect(() => {
    void reload();
  }, [reload]);

  // Polling para plantillas en estado PENDING
  const hasPendingTemplates = useMemo(() => {
    return templates.some((t) => t.status === "PENDING");
  }, [templates]);

  useEffect(() => {
    if (pausePolling || !hasPendingTemplates) {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      return;
    }

    pollTimerRef.current = setInterval(() => {
      void reload({ silent: true });
    }, PENDING_POLL_INTERVAL_MS);

    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, [pausePolling, hasPendingTemplates, reload]);

  // Filtros aplicados localmente sobre el listado actual
  const filteredTemplates = useMemo(() => {
    return templates.filter((tpl) => {
      if (filters.search) {
        const q = filters.search.toLowerCase();
        const matchesName = tpl.name.toLowerCase().includes(q);
        const matchesBody = tpl.body.toLowerCase().includes(q);
        if (!matchesName && !matchesBody) return false;
      }
      if (filters.category && tpl.category !== filters.category) return false;
      if (filters.connectionId && tpl.connectionId !== filters.connectionId) return false;
      if (filters.status && tpl.status !== filters.status) return false;
      return true;
    });
  }, [templates, filters]);

  // Crear plantilla
  const createTemplate = useCallback(
    async (payload: CreateMessageTemplatePayload): Promise<CreateTemplateResult> => {
      const policyResult = validateAllTemplatePolicies({
        name: payload.name,
        body: payload.body,
        headerType: payload.header?.type,
        headerText: payload.header?.text,
        footerText: payload.footer,
        buttons: payload.buttons,
      });

      if (!policyResult.valid) {
        const errorMsg = policyResult.errors.join("; ");
        toast.error(errorMsg);
        return { success: false, error: errorMsg };
      }

      setSubmitting(true);
      try {
        const agentId = session?.id;
        const created = await apiCreateTemplate(payload, agentId);

        setTemplates((prev) => [created, ...prev.filter((t) => t.id !== created.id)]);
        toast.success(`Plantilla "${payload.name}" guardada y enviada a Meta.`);
        setIsFormOpen(false);
        await reload({ silent: true });
        return { success: true };
      } catch (e) {
        const errorMsg =
          e instanceof Error ? e.message : "Error al guardar la plantilla en el backend.";
        toast.error(errorMsg);
        return { success: false, error: errorMsg };
      } finally {
        setSubmitting(false);
      }
    },
    [session?.id, reload],
  );

  // Eliminar plantilla
  const deleteTemplate = useCallback(
    async (id: string): Promise<boolean> => {
      const target = templates.find((t) => t.id === id);
      const name = target?.name || id;

      try {
        const agentId = session?.id;
        await apiDeleteTemplate(id, agentId);
        setTemplates((prev) => prev.filter((t) => t.id !== id));
        toast.success(`Plantilla "${name}" eliminada.`);
        setDeletingTemplate(null);
        await reload({ silent: true });
        return true;
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "No se pudo eliminar la plantilla.");
        return false;
      }
    },
    [templates, session?.id, reload],
  );

  // Abrir detalle
  const openDetail = useCallback((tpl: MessageTemplate) => {
    setSelectedTemplate(tpl);
    setIsDetailOpen(true);
  }, []);

  const closeDetail = useCallback(() => {
    setSelectedTemplate(null);
    setIsDetailOpen(false);
  }, []);

  // Sincronizar plantillas con Zernio
  const syncTemplates = useCallback(async (): Promise<boolean> => {
    setSyncing(true);
    try {
      const agentId = session?.id;
      await apiSyncAllTemplates(agentId);
      toast.success("Plantillas sincronizadas con Zernio correctamente.");
      await reload({ silent: true });
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error al sincronizar con Zernio.");
      return false;
    } finally {
      setSyncing(false);
    }
  }, [session?.id, reload]);

  return {
    session,
    syncing,
    syncTemplates,
    loading,
    submitting,
    templates: filteredTemplates,
    allTemplates: templates,
    connections,
    filters,
    setFilters,
    viewMode,
    setViewMode,
    isFormOpen,
    setIsFormOpen,
    selectedTemplate,
    isDetailOpen,
    openDetail,
    closeDetail,
    deletingTemplate,
    setDeletingTemplate,
    reload,
    createTemplate,
    deleteTemplate,
  };
}
