export const WORKFLOW_LABELS: Record<string, string> = {
  SUPPORT_INTERNET: "Soporte Técnico",
  BILLING_BALANCE: "Facturación",
  GENERAL_INQUIRY: "Consultas Generales",
  UNCLASSIFIED: "Sin clasificar",
  SALES: "Ventas",
  SALES_PACKAGES: "Ventas",
  HOME_RELOCATION: "Traslado de Domicilio",
  CLAIM_TRIAGE: "Mesa de Triaje",
};

export const CASE_STATUS_LABELS: Record<string, string> = {
  NEW: "Nuevo ingreso",
  ACTIVE: "Atendido por IA",
  WAITING_USER: "Esperando respuesta",
  PAUSED: "En seguimiento",
  ESCALATED: "En cola (Sin asignar)",
  HUMAN_ACTIVE: "En atención humana",
  COMPLETED: "Resuelto / Cerrado",
  EXPIRED: "Cerrado por inactividad",
  CANCELLED: "Cancelado / Cerrado",
};

export const ESCALATION_REASON_LABELS: Record<string, string> = {
  EXTERNAL_SERVICE_ERROR: "Falla de servicio externo",
  REQUEST_HUMAN: "Solicitud de asesor humano",
  UNCLEAR: "Consulta no comprendida",
  UNSUPPORTED_ACTION: "Gestión requiere asesor humano",
  MAX_ATTEMPTS_EXCEEDED: "Límite de intentos excedido",
  PAYMENT_RECEIPT_ESCALATED: "Comprobante de pago recibido",
  "Comprobante de pago adjunto (documento/imagen)": "Comprobante de pago adjunto",
  DIAGNOSTIC_FAILED: "Diagnóstico no concluyente",
  CLIENT_NO_RESPONSE: "Cliente no respondió en el plazo",
  INACTIVITY_EXPIRED: "Cerrado por inactividad del cliente",
  AI_WAITING_TIMEOUT: "Derivado automático por tiempo de espera",
  AI_STUCK_TIMEOUT: "Derivado automático por bloqueo en flujo",
};

export function formatCaseStatus(val?: string | null): string {
  if (!val) return "Sin estado";
  const key = val.toUpperCase().trim();
  return CASE_STATUS_LABELS[key] ?? val.replace(/_/g, " ");
}

export const STEP_LABELS: Record<string, string> = {
  TRIAGE: "Mesa de Triaje",
  VALIDATE_CLIENT: "Validación de Cliente",
  CHECK_CLIENT_STATUS: "Estado de Cuenta",
  CHECK_BALANCE: "Consulta de Saldo",
  DIAGNOSTIC: "Diagnóstico Técnico",
  WAITING_USER_CLIENT: "Esperando Cédula",
  WAITING_USER_DISAMBIGUATE: "Desambiguación de Contrato",
  WAITING_USER_DIAGNOSTIC: "Revisión de Router",
  WAITING_USER_RECEIPT: "Esperando Comprobante",
  CLOSED_PENDING_PAYMENT: "Pendiente de Pago",
  RESPOND_NO_DEBT: "Sin Deuda",
  RESPOND_DEBT_WITH_OPTIONS: "Saldo Pendiente",
  RECORD_PAYMENT: "Registro de Pago",
};

export function formatWorkflow(val?: string | null): string {
  if (!val) return "Sin clasificar";
  const key = val.toUpperCase().trim();
  return WORKFLOW_LABELS[key] ?? val.replace(/_/g, " ");
}

export function formatEscalationReason(val?: string | null): string {
  if (!val) return "Sin especificar";
  const key = val.trim();
  if (ESCALATION_REASON_LABELS[key]) return ESCALATION_REASON_LABELS[key];
  if (ESCALATION_REASON_LABELS[key.toUpperCase()])
    return ESCALATION_REASON_LABELS[key.toUpperCase()];
  if (/^[a-z0-9_-]+\.[a-z0-9_.-]+$/i.test(key) && !key.includes(" ")) {
    const topic = key.split(".").slice(1).join(" ").replace(/[_-]+/g, " ").trim();
    return topic ? topic.charAt(0).toUpperCase() + topic.slice(1) : key;
  }
  return val.replace(/_/g, " ");
}

export function formatStep(val?: string | null): string {
  if (!val) return "";
  const key = val.toUpperCase().trim();
  return STEP_LABELS[key] ?? val.replace(/_/g, " ");
}

/**
 * Formatea segundos a tiempo humano legible (ej: 6763s -> 1h 53m, 150s -> 2m 30s).
 */
export function formatDurationSeconds(sec?: number | null): string {
  if (sec === null || sec === undefined || isNaN(sec) || sec <= 0) return "-";
  const totalSec = Math.round(sec);
  if (totalSec < 60) return `${totalSec}s`;
  const mins = Math.floor(totalSec / 60);
  const remSec = totalSec % 60;
  if (mins < 60) return `${mins}m ${remSec > 0 ? `${remSec}s` : ""}`.trim();
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hours}h ${remMins > 0 ? `${remMins}m` : ""}`.trim();
}

/**
 * Formatea minutos a tiempo humano legible (ej: 225m -> 3h 45m).
 */
export function formatDurationMinutes(mins?: number | null): string {
  if (mins === null || mins === undefined || isNaN(mins) || mins <= 0) return "-";
  const totalMin = Math.round(mins);
  if (totalMin < 60) return `${totalMin}m`;
  const hours = Math.floor(totalMin / 60);
  const remMins = totalMin % 60;
  return `${hours}h ${remMins > 0 ? `${remMins}m` : ""}`.trim();
}
