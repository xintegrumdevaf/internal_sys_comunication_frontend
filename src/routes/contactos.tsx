import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";
import { Users } from "lucide-react";
import { AppShell } from "@/app/shell/AppShell";
import {
  ContactsManagementView,
  type ContactsUrlSearchParams,
} from "@/modules/customers/ui/ContactsManagementView";
import {
  readDateParam,
  readEnumParam,
  readPositiveIntParam,
  readStringParam,
} from "@/shared/router/search-params";

const TAG_FILTER_VALUES = ["WITH_TAGS", "NO_TAGS"] as const;
const VIEW_MODES = ["list", "grid"] as const;

export const Route = createFileRoute("/contactos")({
  validateSearch: (search: Record<string, unknown>): ContactsUrlSearchParams => ({
    search: readStringParam(search.search),
    tagFilter: readEnumParam(search.tagFilter, TAG_FILTER_VALUES),
    tagId: readStringParam(search.tagId),
    date: readDateParam(search.date),
    view: readEnumParam(search.view, VIEW_MODES),
    page: readPositiveIntParam(search.page),
  }),
  component: ContactosPage,
});

function ContactosPage() {
  const navigate = Route.useNavigate();
  const searchParams = Route.useSearch();

  const handleSearchChange = useCallback(
    (patch: Partial<ContactsUrlSearchParams>) => {
      void navigate({
        search: (prev) => {
          const merged: ContactsUrlSearchParams = { ...prev, ...patch };
          return {
            search: merged.search || undefined,
            tagFilter: merged.tagFilter || undefined,
            tagId: merged.tagId || undefined,
            date: merged.date || undefined,
            view: merged.view && merged.view !== "list" ? merged.view : undefined,
            page: merged.page && merged.page > 1 ? merged.page : undefined,
          };
        },
        replace: true,
      });
    },
    [navigate],
  );

  return (
    <AppShell title="Contactos" icon={Users}>
      <ContactsManagementView searchParams={searchParams} onSearchChange={handleSearchChange} />
    </AppShell>
  );
}
