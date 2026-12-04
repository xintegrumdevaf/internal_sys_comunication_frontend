export type RealtimeEvent =
  | {
      type: "MESSAGE_RECEIVED";
      conversationId: string;
      messageId: string;
      bodyPreview?: string;
      authorName?: string;
      departmentId?: string | null;
      assignedAgentId?: string | null;
      isHumanActive?: boolean;
    }
  | { type: "MESSAGE_SENT"; conversationId: string; messageId: string; author: "ai" | "agent" }
  | {
      type: "MESSAGE_EDITED";
      conversationId: string;
      messageId: string;
      newBody: string;
      editedAt: string;
    }
  | {
      type: "MESSAGE_STATUS_UPDATED";
      conversationId: string;
      messageId?: string;
      status?: string;
    }
  | {
      type: "CASE_ESCALATED";
      caseId: string;
      conversationId: string;
      departmentId: string | null;
      at: string;
      customerName?: string | null;
      customerPhone?: string | null;
      reason?: string | null;
    }
  | { type: "CASE_CLAIMED"; caseId: string; agentUserId: string }
  | {
      type: "HUMAN_ASSIGNED";
      caseId: string;
      agentUserId: string;
      conversationId?: string;
      customerName?: string | null;
      customerPhone?: string | null;
    }
  | { type: "HUMAN_UNASSIGNED"; caseId: string; conversationId?: string }
  | { type: "AUTOMATION_ENABLED"; caseId: string }
  | { type: "AUTOMATION_DISABLED"; caseId: string }
  | {
      type: "CASE_SCHEDULED_REMINDER";
      caseId: string;
      conversationId: string;
      assignedAgentId?: string | null;
      departmentId?: string | null;
      scheduledAt: string;
      scheduleTag?: string | null;
      reminderReason?: string | null;
    }
  | {
      type: "UNASSIGNED_SLA_BREACH";
      caseId: string;
      conversationId: string;
      departmentId: string | null;
      departmentName?: string | null;
      waitMinutes: number;
      customerName: string;
      customerPhone?: string;
    }
  | {
      type: "INTERNAL_MESSAGE_SENT";
      threadId: string;
      messageId?: string;
      senderAgentId?: string;
      senderAgentName?: string;
      body?: string;
      messageType?: string;
      [key: string]: unknown;
    }
  | {
      type: "INTERNAL_THREAD_READ";
      threadId: string;
      agentId?: string;
      [key: string]: unknown;
    };

const INTENT_REASON_LABELS: Record<string, string> = {
  "support.service_cancellation": "Solicitud de cancelación del servicio",
  "support.equipment_return": "Devolución o entrega de equipos",
  "support.internet": "Falla de internet o soporte técnico",
  "support.slow_internet": "Internet lento o intermitente",
  "support.home_relocation": "Solicitud de traslado de domicilio",
  "billing.balance": "Consulta de saldo pendiente",
  "billing.payment_methods": "Consulta de medios de pago",
  "billing.record_payment": "Registro de comprobante de pago",
  "billing.dispute": "Reclamo o disputa de facturación",
  "billing.payment_agreement": "Solicitud de acuerdo o prórroga de pago",
  "sales.new_contract": "Contratación de nuevo servicio",
  "sales.plans": "Consulta de planes y paquetes",
  "sales.packages": "Consulta de planes y paquetes",
  "sales.upgrade": "Cambio o mejora de plan",
  "general.complaint": "Queja o inconformidad del cliente",
  "general.inquiry": "Consulta general",
  unknown: "Consulta sin clasificar",
};

export function formatEscalationReason(reason?: string | null): string {
  if (!reason) return "Atención manual requerida";
  const trimmed = reason.trim();
  if (!trimmed) return "Atención manual requerida";

  const normalizedKey = trimmed.toLowerCase();
  if (INTENT_REASON_LABELS[normalizedKey]) {
    return INTENT_REASON_LABELS[normalizedKey];
  }

  const upper = trimmed.toUpperCase();
  if (upper.includes("MEDIA_UNAVAILABLE")) return "Elemento visible solo en WhatsApp Web";
  if (upper.includes("AI_WAITING_TIMEOUT")) return "Tiempo de espera con IA agotado";
  if (upper.includes("AI_STUCK_TIMEOUT")) return "Atasco detectado en flujo automático";
  if (upper.includes("MAX_CLARIFY_ATTEMPTS_EXCEEDED"))
    return "IA no logró clasificar tras repregunta";
  if (upper.includes("REQUEST_HUMAN")) return "Solicitud de asesor humano";
  if (upper.includes("TIMEOUT")) return "Tiempo de respuesta excedido";
  if (upper.includes("EXTERNAL_SERVICE_ERROR")) return "Falla en servicio externo";
  if (upper.includes("AI_ERROR") || upper.includes("UNSUPPORTED"))
    return "Consulta fuera de alcance IA";
  if (upper.includes("TRIAGE")) return "Pool de triage y derivación";
  if (upper.includes("TECHNICAL")) return "Incidencia técnica en enlace";
  return trimmed;
}
