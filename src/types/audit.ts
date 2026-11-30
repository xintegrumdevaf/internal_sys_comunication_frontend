export type AuditCategory = "security" | "operational" | "data_change" | "system";
export type AuditActorType = "agent" | "system" | "customer" | "external_api";

export interface AuditDetailItem {
  label: string;
  value: string;
  technicalId?: string;
}

export interface AuditEvent {
  id: string;
  action: string;
  category: AuditCategory;
  resourceType: string;
  resourceId: string;
  resourceLabel?: string | null;
  summary?: string;
  details?: AuditDetailItem[];
  actor: {
    id: string | null;
    name: string;
    email: string | null;
    role: string | null;
    type: AuditActorType;
  };
  department: {
    id: string;
    name: string;
  } | null;
  metadata: Record<string, unknown>;
  beforeState: Record<string, unknown> | null;
  afterState: Record<string, unknown> | null;
  ipAddress: string | null;
  userAgent: string | null;
  correlationId: string | null;
  occurredAt: string;
  /** Compatibilidad hacia atrás */
  createdAt?: string;
  actorUserId?: string | null;
}

export interface AuditStats {
  totalEvents: number;
  byCategory: Record<AuditCategory, number>;
  topActions: Array<{ action: string; count: number }>;
  topActors: Array<{ actorId: string; actorName: string; count: number }>;
}

export interface AuditFilterParams {
  action?: string;
  category?: AuditCategory;
  resourceType?: string;
  resourceId?: string;
  actorId?: string;
  departmentId?: string;
  from?: string;
  to?: string;
  search?: string;
  limit?: number;
  cursor?: string;
}

export type SessionLogoutReason =
  "manual" | "tab_closed" | "inactivity_timeout" | "superseded" | "forced";

export interface AgentSessionItem {
  id: string;
  agent: {
    id: string;
    name: string;
    email: string | null;
    role: string | null;
  };
  department: {
    id: string;
    name: string;
  } | null;
  status: "active" | "closed";
  loggedInAt: string;
  lastActivityAt: string;
  loggedOutAt: string | null;
  logoutReason: SessionLogoutReason | null;
  durationSeconds: number;
  ipAddress: string | null;
  userAgent: string | null;
}

export interface AgentSessionStats {
  activeCount: number;
  closedCount: number;
  inactivityExpiredCount: number;
  avgDurationSeconds: number;
}

export interface AuditSessionsFilterParams {
  departmentId?: string;
  agentId?: string;
  status?: "active" | "closed";
  from?: string;
  to?: string;
  search?: string;
  limit?: number;
  cursor?: string;
}

export type AuditViewTab = "events" | "sessions";

export interface AuditUrlSearchParams {
  tab?: AuditViewTab;
  search?: string;
  category?: AuditCategory;
  sessionStatus?: "active" | "closed";
  departmentId?: string;
  from?: string;
  to?: string;
}
