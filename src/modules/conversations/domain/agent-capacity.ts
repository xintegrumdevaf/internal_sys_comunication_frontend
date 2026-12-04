import type { ConversationDto } from "@/modules/conversations/domain/conversation";
import type { DepartmentDto } from "@/modules/identity/domain/department";

export type DepartmentCapacityItem = {
  departmentId: string;
  departmentName: string;
  activeCount: number;
  maxCapacity: number;
};

/**
 * Calcula los casos que ocupan cupo real de un agente usando la misma regla del backend
 * (`countActiveCasesByAgent`: conversación `open`, caso `HUMAN_ACTIVE`, asignado al agente
 * y sin `scheduledAt` en espera).
 */
export function computeAgentCapacityBreakdown(params: {
  agentId: string;
  conversations: ConversationDto[];
  departments: DepartmentDto[];
  primaryDepartmentId?: string | null;
  activeDepartmentIds?: string[];
}): {
  totalActive: number;
  totalCapacity: number;
  freeSlots: number;
  byDepartment: DepartmentCapacityItem[];
} {
  const { agentId, conversations, departments, primaryDepartmentId, activeDepartmentIds } = params;

  const activeByDept = new Map<string, number>();
  let totalActive = 0;

  for (const conv of conversations) {
    if (conv.status !== "open") continue;
    const ac = conv.activeCase;
    if (!ac) continue;
    if (ac.status !== "HUMAN_ACTIVE") continue;
    if (ac.assignedAgentId !== agentId) continue;
    if (ac.scheduledAt) continue;

    totalActive += 1;
    const deptKey = ac.departmentId ?? primaryDepartmentId ?? "__other__";
    activeByDept.set(deptKey, (activeByDept.get(deptKey) ?? 0) + 1);
  }

  const relevantDeptIds = new Set<string>();
  if (Array.isArray(activeDepartmentIds) && activeDepartmentIds.length > 0) {
    for (const id of activeDepartmentIds) relevantDeptIds.add(id);
  } else if (primaryDepartmentId) {
    relevantDeptIds.add(primaryDepartmentId);
  }
  for (const deptId of activeByDept.keys()) {
    if (deptId !== "__other__") relevantDeptIds.add(deptId);
  }

  const deptMap = new Map(departments.map((d) => [d.id, d]));
  const byDepartment: DepartmentCapacityItem[] = [];

  for (const deptId of relevantDeptIds) {
    const dept = deptMap.get(deptId);
    if (!dept) continue;
    byDepartment.push({
      departmentId: dept.id,
      departmentName: dept.name,
      activeCount: activeByDept.get(dept.id) ?? 0,
      maxCapacity: dept.maxConcurrentCases ?? 6,
    });
  }

  byDepartment.sort((a, b) => a.departmentName.localeCompare(b.departmentName, "es"));

  const totalCapacity =
    byDepartment.length > 0 ? byDepartment.reduce((sum, item) => sum + item.maxCapacity, 0) : 6;
  const freeSlots = Math.max(0, totalCapacity - totalActive);

  return { totalActive, totalCapacity, freeSlots, byDepartment };
}
