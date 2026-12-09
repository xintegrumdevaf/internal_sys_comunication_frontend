import type { AgentAvailabilityStatus, AgentDto, AgentRole } from "./agent";
import type { DepartmentDto } from "./department";

export type { AgentAvailabilityStatus, AgentRole };

/**
 * Sesion activa en este navegador - id = AgentDto.id real del backend, sin capa
 * puente ni usuario local paralelo (docs/spec/00_OVERVIEW.md §2).
 */
export type SessionUser = {
  id: string;
  name: string;
  initials: string;
  email: string;
  role: AgentRole;
  active: boolean;
  primaryDepartmentId: string | null;
  /** Departamentos a los que pertenece el agente. */
  departmentIds: string[];
  /** Colas de departamentos activas en este turno. */
  activeDepartmentIds?: string[];
  departmentSlug: string | null;
  departmentName: string | null;
  roleLabel: string;
  /** Estado de presencia real en plataforma (available / paused / offline). */
  availabilityStatus?: AgentAvailabilityStatus;
  /** Opt-in al pool de auto-asignación de su área principal. */
  autoAssignEnabled: boolean;
  /** Requiere cambio obligatorio de contraseña (primer login). */
  mustChangePassword: boolean;
  /** Ruta de aterrizaje segun el rol real del agente. */
  landing: string;
};

export function initialsFromName(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

function roleLabel(role: AgentRole, departmentName: string | null): string {
  const dept = departmentName ?? "Sin depto.";
  if (role === "admin") return "Admin";
  if (role === "manager") return `Jefe de área · ${dept}`;
  return `Agente · ${dept}`;
}

export function toSessionUser(agent: AgentDto, departments: DepartmentDto[]): SessionUser {
  const department = departments.find((d) => d.id === agent.primaryDepartmentId) ?? null;
  const rawDepartmentIds = Array.isArray(agent.departmentIds) ? agent.departmentIds : [];
  const departmentIds =
    rawDepartmentIds.length > 0
      ? rawDepartmentIds
      : agent.primaryDepartmentId
        ? [agent.primaryDepartmentId]
        : [];

  const allowedSet = new Set<string>([
    ...(agent.primaryDepartmentId ? [agent.primaryDepartmentId] : []),
    ...departmentIds,
  ]);
  const sanitizedActive = Array.isArray(agent.activeDepartmentIds)
    ? Array.from(new Set(agent.activeDepartmentIds.filter((id) => allowedSet.has(id))))
    : undefined;

  const fallbackActive = agent.primaryDepartmentId ? [agent.primaryDepartmentId] : departmentIds;
  let rawActive = fallbackActive;
  if (sanitizedActive !== undefined) {
    if (sanitizedActive.length > 0) {
      rawActive = sanitizedActive;
    } else if (agent.activeDepartmentIds && agent.activeDepartmentIds.length === 0) {
      rawActive = [];
    }
  }

  return {
    id: agent.id,
    name: agent.name,
    initials: initialsFromName(agent.name),
    email: agent.email,
    role: agent.role,
    active: agent.active,
    primaryDepartmentId: agent.primaryDepartmentId,
    departmentIds,
    activeDepartmentIds: rawActive,
    departmentSlug: department?.slug ?? null,
    departmentName: department?.name ?? null,
    roleLabel: roleLabel(agent.role, department?.name ?? null),
    availabilityStatus:
      agent.availabilityStatus ?? (agent.autoAssignEnabled ? "available" : "offline"),
    autoAssignEnabled: Boolean(agent.autoAssignEnabled),
    mustChangePassword: Boolean(agent.mustChangePassword),
    landing: agent.role === "agent" ? "/bandeja" : "/",
  };
}

export function isSupervisor(user: Pick<SessionUser, "role"> | null | undefined): boolean {
  return user?.role === "manager" || user?.role === "admin";
}

export function isAdminRole(user: Pick<SessionUser, "role"> | null | undefined): boolean {
  return user?.role === "admin";
}

export function isSupportManager(user: SessionUser | null | undefined): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (user.role === "manager" || user.role === "agent") {
    const slug = (user.departmentSlug || "").toLowerCase();
    const name = (user.departmentName || "").toLowerCase();
    return (
      slug === "support" ||
      slug === "soporte" ||
      slug === "soporte-tecnico" ||
      slug === "tecnico" ||
      name.includes("soporte") ||
      name.includes("support")
    );
  }
  return false;
}
