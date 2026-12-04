import { useEffect, useMemo, useState } from "react";
import { Copy, KeyRound, Plus, Search, ShieldCheck, UserX } from "lucide-react";
import { toast } from "sonner";
import { useDepartmentsQuery, useDirectoryUsers } from "@/modules/identity/application/use-session";
import { useAgentDirectoryAdmin } from "@/modules/identity/application/use-agent-directory-admin";
import { groupDirectoryByDepartment } from "@/modules/identity/application/group-directory-by-department";
import type { AgentRole, SessionUser } from "@/modules/identity/domain/session";
import { Switch } from "@/components/ui/switch";

/**
 * Alta, edición y baja de agentes reales — conectado a
 * `POST/PUT/DELETE /api/agents` (docs/spec/06_BACKEND_GAPS.md §1, resuelto).
 * Toggle de asignación automática por agente (docs/superpowers/specs/2026-08-12-agent-auto-assign-toggle-design.md).
 * Esta pantalla solo la ve un administrador (access-control.ts).
 */

type FormState = {
  name: string;
  email: string;
  primaryDepartmentId: string;
  departmentIds: string[];
  role: AgentRole;
  autoAssignEnabled: boolean;
};

const emptyForm: FormState = {
  name: "",
  email: "",
  primaryDepartmentId: "",
  departmentIds: [],
  role: "agent",
  autoAssignEnabled: false,
};

function roleText(role: AgentRole): string {
  if (role === "admin") return "Administrador";
  if (role === "manager") return "Jefe de área";
  return "Agente";
}

export function UsersDirectoryPanel({
  initialSearch,
  onSearchChange,
}: {
  initialSearch?: string;
  onSearchChange?: (search: string) => void;
} = {}) {
  const users = useDirectoryUsers();
  const { data: departments = [] } = useDepartmentsQuery();
  const {
    busy,
    createAgent,
    updateAgent,
    setAutoAssign,
    deactivateAgent,
    reactivateAgent,
    resetPassword,
  } = useAgentDirectoryAdmin();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [search, setSearch] = useState(initialSearch ?? "");
  const [pendingAutoAssignId, setPendingAutoAssignId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      onSearchChange?.(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, onSearchChange]);
  const [temporaryPasswordFor, setTemporaryPasswordFor] = useState<{
    name: string;
    password: string;
  } | null>(null);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q),
    );
  }, [users, search]);

  const sections = useMemo(
    () => groupDirectoryByDepartment(filteredUsers, departments),
    [filteredUsers, departments],
  );

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormOpen(true);
  };

  const openEdit = (userId: string) => {
    const user = users.find((u) => u.id === userId);
    if (!user) return;
    setEditingId(userId);
    setForm({
      name: user.name,
      email: user.email,
      primaryDepartmentId: user.primaryDepartmentId ?? "",
      departmentIds:
        user.departmentIds && user.departmentIds.length > 0
          ? user.departmentIds
          : user.primaryDepartmentId
            ? [user.primaryDepartmentId]
            : [],
      role: user.role,
      autoAssignEnabled: user.autoAssignEnabled,
    });
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
  };

  const handleSubmit = async () => {
    const deptIds = Array.from(
      new Set([
        ...(form.primaryDepartmentId ? [form.primaryDepartmentId] : []),
        ...form.departmentIds,
      ]),
    );

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      role: form.role,
      primaryDepartmentId: form.primaryDepartmentId || null,
      departmentIds: deptIds,
    };

    if (editingId) {
      const ok = await updateAgent(editingId, payload);
      if (ok) closeForm();
      return;
    }

    const temporaryPassword = await createAgent({
      ...payload,
      autoAssignEnabled: form.autoAssignEnabled,
    });
    if (temporaryPassword) {
      closeForm();
      setTemporaryPasswordFor({ name: payload.name, password: temporaryPassword });
    }
  };

  const toggleActive = async (userId: string, currentlyActive: boolean) => {
    if (currentlyActive) {
      await deactivateAgent(userId);
    } else {
      await reactivateAgent(userId);
    }
  };

  const handleResetPassword = async (userId: string, name: string) => {
    const temporaryPassword = await resetPassword(userId);
    if (temporaryPassword) {
      setTemporaryPasswordFor({ name, password: temporaryPassword });
    }
  };

  const handleAutoAssign = async (user: SessionUser, enabled: boolean) => {
    setPendingAutoAssignId(user.id);
    try {
      await setAutoAssign(user.id, enabled);
    } finally {
      setPendingAutoAssignId(null);
    }
  };

  const copyPassword = async (password: string) => {
    try {
      await navigator.clipboard.writeText(password);
      toast.success("Contraseña copiada");
    } catch {
      // clipboard puede no estar disponible (http sin permisos) — la contraseña sigue visible en pantalla
    }
  };

  const canSubmit = form.name.trim().length >= 2 && /\S+@\S+\.\S+/.test(form.email.trim());

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="p-4 sm:p-5 rounded-xl border border-border bg-card flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div>
          <h2 className="text-sm font-bold text-foreground">Directorio de Agentes</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Gestión de usuarios y accesos agrupados por departamento. La asignación automática
            define si el agente entra al pool de distribución.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground px-4 py-2 text-xs font-bold uppercase hover:bg-primary/90 transition-colors shadow-xs"
        >
          <Plus className="size-4" />
          Nuevo agente
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nombre o correo electrónico..."
          className="w-full rounded-xl border border-border bg-card py-2.5 pl-10 pr-4 text-xs outline-none focus:ring-2 focus:ring-primary/20 shadow-xs"
        />
      </div>

      {temporaryPasswordFor && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 space-y-2">
          <h3 className="text-xs font-extrabold uppercase tracking-widest text-primary flex items-center gap-2">
            <KeyRound className="size-3.5" /> Contraseña temporal para {temporaryPasswordFor.name}
          </h3>
          <p className="text-[11px] text-muted-foreground">
            Cópiala y compártela con la persona por un canal seguro (no por WhatsApp del cliente).
            Por seguridad, <strong>no se puede volver a mostrar</strong> — si se pierde, usa
            "Restablecer contraseña".
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 px-3 py-2 rounded-md bg-card border border-border font-mono text-sm tracking-wide">
              {temporaryPasswordFor.password}
            </code>
            <button
              type="button"
              onClick={() => void copyPassword(temporaryPasswordFor.password)}
              className="p-2 rounded-md border border-border hover:bg-foreground/5"
              title="Copiar"
            >
              <Copy className="size-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setTemporaryPasswordFor(null)}
            className="text-[11px] font-bold text-muted-foreground hover:text-foreground"
          >
            Ya la copié, cerrar
          </button>
        </div>
      )}

      {formOpen && (
        <div className="rounded-xl border border-border bg-card p-4 space-y-3">
          <h3 className="text-xs font-extrabold uppercase tracking-widest flex items-center gap-2">
            <ShieldCheck className="size-3.5 text-primary" />
            {editingId ? "Editar agente" : "Nuevo agente"}
          </h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="text-[11px] space-y-1">
              <span className="font-bold uppercase tracking-wide text-muted-foreground">
                Nombre completo
              </span>
              <input
                autoFocus
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Ej: Ana Torres"
                className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm outline-none focus:ring-2 focus:ring-primary/20"
              />
            </label>
            <label className="text-[11px] space-y-1">
              <span className="font-bold uppercase tracking-wide text-muted-foreground">
                Correo (para iniciar sesión)
              </span>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="ana.torres@empresa.com"
                className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm outline-none focus:ring-2 focus:ring-primary/20"
              />
            </label>
            <label className="text-[11px] space-y-1">
              <span className="font-bold uppercase tracking-wide text-muted-foreground">
                Área principal
              </span>
              <select
                value={form.primaryDepartmentId}
                onChange={(e) => {
                  const newPrimary = e.target.value;
                  setForm((f) => ({
                    ...f,
                    primaryDepartmentId: newPrimary,
                    departmentIds: newPrimary
                      ? Array.from(new Set([...f.departmentIds, newPrimary]))
                      : f.departmentIds,
                  }));
                }}
                className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm"
              >
                <option value="">Sin área asignada</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-[11px] space-y-1">
              <span className="font-bold uppercase tracking-wide text-muted-foreground">
                Nivel de acceso
              </span>
              <select
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as AgentRole }))}
                className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm"
              >
                <option value="agent">Agente — atiende conversaciones de su área</option>
                <option value="manager">Jefe de área — además reasigna y ve escalados</option>
                <option value="admin">Administrador — acceso total al sistema</option>
              </select>
            </label>

            {/* Selector Multidepartamento */}
            <div className="space-y-1.5 sm:col-span-2">
              <span className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground block">
                Departamentos adicionales asignados (Multidepartamento)
              </span>
              {departments.length === 0 ? (
                <p className="text-xs text-muted-foreground italic">
                  No hay departamentos activos configurados.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 rounded-lg border border-border bg-background">
                  {departments.map((d) => {
                    const isSelected = form.departmentIds.includes(d.id);
                    const isPrimary = form.primaryDepartmentId === d.id;
                    return (
                      <label
                        key={d.id}
                        className={`flex items-center gap-2 p-2 rounded-md border text-xs cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-primary/10 border-primary/40 text-foreground font-semibold"
                            : "border-border hover:bg-muted/50 text-muted-foreground"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setForm((f) => ({
                                ...f,
                                departmentIds: Array.from(new Set([...f.departmentIds, d.id])),
                              }));
                            } else {
                              setForm((f) => ({
                                ...f,
                                departmentIds: f.departmentIds.filter((id) => id !== d.id),
                                primaryDepartmentId:
                                  f.primaryDepartmentId === d.id ? "" : f.primaryDepartmentId,
                              }));
                            }
                          }}
                          className="rounded border-border text-primary focus:ring-primary/20 size-3.5"
                        />
                        <span className="truncate">{d.name}</span>
                        {isPrimary && (
                          <span className="ml-auto text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-primary text-primary-foreground">
                            Principal
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {!editingId && (
              <div className="sm:col-span-2 flex items-center justify-between p-3 rounded-lg border border-border bg-background">
                <div>
                  <p className="text-xs font-bold text-foreground">Asignación automática inicial</p>
                  <p className="text-[11px] text-muted-foreground">
                    Define si el agente estará inmediatamente disponible para recibir conversaciones
                    distribuidas.
                  </p>
                </div>
                <Switch
                  checked={form.autoAssignEnabled}
                  onCheckedChange={(checked) =>
                    setForm((f) => ({ ...f, autoAssignEnabled: checked }))
                  }
                  aria-label="Asignación automática inicial"
                />
              </div>
            )}
          </div>
          {!editingId && (
            <p className="text-[11px] text-muted-foreground bg-background rounded-md px-3 py-2">
              El sistema genera una contraseña temporal automáticamente al crear el agente — la
              verás una sola vez justo después de guardar.
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy || !canSubmit}
              onClick={() => void handleSubmit()}
              className="px-3 py-2 rounded-md bg-primary text-primary-foreground text-[11px] font-bold uppercase disabled:opacity-40"
            >
              {editingId ? "Guardar cambios" : "Crear agente"}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="px-3 py-2 rounded-md border border-border text-[11px] font-bold uppercase hover:bg-foreground/5"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {sections.length === 0 ? (
        <div className="rounded-xl border border-border bg-card px-4 py-8 text-center text-sm text-muted-foreground">
          {users.length === 0
            ? 'Sin agentes — crea el primero con el botón "Nuevo agente".'
            : "Ningún agente coincide con la búsqueda."}
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map((section) => (
            <div
              key={section.departmentId ?? "none"}
              className="rounded-xl border border-border bg-card overflow-hidden"
            >
              <div className="flex items-center justify-between gap-2 border-b border-border bg-background/60 px-4 py-2.5">
                <h3 className="text-[11px] font-extrabold uppercase tracking-widest">
                  {section.title}
                </h3>
                <span className="text-[10px] font-bold text-muted-foreground">
                  {section.users.length} {section.users.length === 1 ? "agente" : "agentes"}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border text-[10px] uppercase tracking-widest text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-extrabold">Nombre</th>
                      <th className="px-4 py-3 font-extrabold">Correo</th>
                      <th className="px-4 py-3 font-extrabold">Acceso</th>
                      <th className="px-4 py-3 font-extrabold">Departamentos</th>
                      <th className="px-4 py-3 font-extrabold">Estado</th>
                      <th className="px-4 py-3 font-extrabold">Asignación automática</th>
                      <th className="px-4 py-3 font-extrabold text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {section.users.map((u) => {
                      const canToggleAutoAssign = Boolean(u.active && u.primaryDepartmentId);
                      const switchBusy = busy || pendingAutoAssignId === u.id;
                      return (
                        <tr key={u.id} className="hover:bg-muted/30">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <span className="size-7 rounded-full bg-primary/15 text-primary grid place-items-center text-[10px] font-bold">
                                {u.initials}
                              </span>
                              <span className="font-semibold">{u.name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">{u.email}</td>
                          <td className="px-4 py-3">{roleText(u.role)}</td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1 max-w-xs">
                              {u.departmentIds && u.departmentIds.length > 0 ? (
                                u.departmentIds.map((deptId) => {
                                  const dept = departments.find((d) => d.id === deptId);
                                  const isPrimary = u.primaryDepartmentId === deptId;
                                  return (
                                    <span
                                      key={deptId}
                                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                        isPrimary
                                          ? "bg-primary/15 text-primary border border-primary/30"
                                          : "bg-muted text-muted-foreground border border-border"
                                      }`}
                                    >
                                      {dept?.name ?? deptId}
                                      {isPrimary && " ★"}
                                    </span>
                                  );
                                })
                              ) : (
                                <span className="text-[10px] text-muted-foreground italic">
                                  Sin departamentos
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                u.active
                                  ? "bg-primary/10 text-primary"
                                  : "bg-muted text-muted-foreground"
                              }`}
                            >
                              {u.active ? "Activo" : "Inactivo"}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <Switch
                              checked={u.autoAssignEnabled}
                              disabled={!canToggleAutoAssign || switchBusy}
                              onCheckedChange={(checked) => void handleAutoAssign(u, checked)}
                              aria-label={`Asignación automática para ${u.name}`}
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEdit(u.id)}
                                className="px-2 py-1 rounded border border-border text-[10px] font-bold uppercase hover:bg-muted"
                              >
                                Editar
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleResetPassword(u.id, u.name)}
                                title="Genera una contraseña temporal nueva para esta persona"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-border text-[10px] font-bold uppercase hover:bg-muted disabled:opacity-40"
                              >
                                <KeyRound className="size-3" />
                                Restablecer
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void toggleActive(u.id, u.active)}
                                title={
                                  u.active
                                    ? "La persona ya no podrá iniciar sesión ni recibir conversaciones nuevas"
                                    : "Vuelve a permitir que inicie sesión y reciba conversaciones"
                                }
                                className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-bold uppercase disabled:opacity-40 ${
                                  u.active
                                    ? "border-danger/30 text-danger hover:bg-danger/10"
                                    : "border-primary/30 text-primary hover:bg-primary/10"
                                }`}
                              >
                                <UserX className="size-3" />
                                {u.active ? "Desactivar" : "Reactivar"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
