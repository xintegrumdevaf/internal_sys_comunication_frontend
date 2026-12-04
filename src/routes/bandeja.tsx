import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";
import { Inbox } from "lucide-react";
import { AppShell } from "@/app/shell/AppShell";
import { OperationalInbox, type InboxTab } from "@/modules/conversations/ui/OperationalInbox";
import type { ConversationStatus } from "@/modules/conversations/domain/conversation";

type BandejaSearch = {
  conversationId?: string;
  departmentId?: string;
  agentId?: string;
  status?: ConversationStatus;
  tab?: InboxTab;
  filter?: "unassigned" | "unattended";
  search?: string;
};

const VALID_TABS: readonly InboxTab[] = [
  "open",
  "unassigned",
  "unattended",
  "pending",
  "resolved",
  "closed",
] as const;

export const Route = createFileRoute("/bandeja")({
  validateSearch: (search: Record<string, unknown>): BandejaSearch => {
    const rawTab = typeof search.tab === "string" ? search.tab : undefined;
    const rawFilter = typeof search.filter === "string" ? search.filter : undefined;
    const resolvedTab: InboxTab | undefined =
      rawTab && (VALID_TABS as readonly string[]).includes(rawTab)
        ? (rawTab as InboxTab)
        : rawFilter === "unassigned"
          ? "unassigned"
          : rawFilter === "unattended"
            ? "unattended"
            : undefined;

    return {
      conversationId:
        typeof search.conversationId === "string" && search.conversationId.length > 0
          ? search.conversationId
          : undefined,
      departmentId:
        typeof search.departmentId === "string" && search.departmentId.length > 0
          ? search.departmentId
          : undefined,
      agentId:
        typeof search.agentId === "string" && search.agentId.length > 0
          ? search.agentId
          : undefined,
      status: typeof search.status === "string" ? (search.status as ConversationStatus) : undefined,
      tab: resolvedTab,
      filter: rawFilter === "unassigned" || rawFilter === "unattended" ? rawFilter : undefined,
      search:
        typeof search.search === "string" && search.search.trim().length > 0
          ? search.search.trim()
          : undefined,
    };
  },
  component: BandejaPage,
});

function BandejaPage() {
  const navigate = Route.useNavigate();
  const { conversationId, departmentId, agentId, status, tab, search } = Route.useSearch();
  const initialTab: InboxTab = tab ?? (status as InboxTab) ?? "open";

  const handleClearInitialConversation = useCallback(() => {
    if (!conversationId) return;
    void navigate({
      search: (prev) => ({
        ...prev,
        conversationId: undefined,
      }),
      replace: true,
    });
  }, [conversationId, navigate]);

  const handleFilterChange = useCallback(
    (filters: { departmentId?: string; agentId?: string; tab?: InboxTab; search?: string }) => {
      void navigate({
        search: (prev) => ({
          ...prev,
          departmentId: filters.departmentId || undefined,
          agentId: filters.agentId || undefined,
          tab: filters.tab,
          search: filters.search?.trim() || undefined,
        }),
        replace: true,
      });
    },
    [navigate],
  );

  return (
    <AppShell title="Bandeja de conversaciones" icon={Inbox}>
      <OperationalInbox
        initialDepartmentId={departmentId}
        initialAgentId={agentId}
        initialConversationId={conversationId}
        initialTab={initialTab}
        initialSearch={search}
        onClearInitialConversation={handleClearInitialConversation}
        onFilterChange={handleFilterChange}
      />
    </AppShell>
  );
}
