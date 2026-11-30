import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";
import { LayoutTemplate } from "lucide-react";
import { AppShell } from "@/app/shell/AppShell";
import {
  MessageTemplatesCatalog,
  type TemplatesUrlSearchParams,
} from "@/modules/message-templates/ui/MessageTemplatesCatalog";
import type {
  TemplateCategory,
  TemplateStatus,
} from "@/modules/message-templates/domain/message-template";
import { readEnumParam, readStringParam } from "@/shared/router/search-params";

const VALID_CATEGORIES: readonly TemplateCategory[] = [
  "MARKETING",
  "UTILITY",
  "AUTHENTICATION",
] as const;
const VALID_STATUSES: readonly TemplateStatus[] = ["APPROVED", "PENDING", "REJECTED"] as const;
const VIEW_MODES = ["list", "grid"] as const;

export const Route = createFileRoute("/plantillas")({
  validateSearch: (search: Record<string, unknown>): TemplatesUrlSearchParams => ({
    search: readStringParam(search.search),
    templateCategory: readEnumParam(search.templateCategory, VALID_CATEGORIES),
    connectionId: readStringParam(search.connectionId),
    templateStatus: readEnumParam(search.templateStatus, VALID_STATUSES),
    view: readEnumParam(search.view, VIEW_MODES),
  }),
  component: PlantillasPage,
});

function PlantillasPage() {
  const navigate = Route.useNavigate();
  const searchParams = Route.useSearch();

  const handleSearchChange = useCallback(
    (patch: Partial<TemplatesUrlSearchParams>) => {
      void navigate({
        search: (prev) => {
          const merged: TemplatesUrlSearchParams = { ...prev, ...patch };
          return {
            search: merged.search || undefined,
            templateCategory: merged.templateCategory || undefined,
            connectionId: merged.connectionId || undefined,
            templateStatus: merged.templateStatus || undefined,
            view: merged.view && merged.view !== "list" ? merged.view : undefined,
          };
        },
        replace: true,
      });
    },
    [navigate],
  );

  return (
    <AppShell title="Plantillas de Mensajes WhatsApp (Meta)" icon={LayoutTemplate}>
      <MessageTemplatesCatalog searchParams={searchParams} onSearchChange={handleSearchChange} />
    </AppShell>
  );
}
