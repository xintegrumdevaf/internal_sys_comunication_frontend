import type { ConversationDto } from "@/modules/conversations/domain/conversation";

export type SlaConfigDto = {
  /** Tiempo límite de respuesta en minutos (ej. 5) */
  responseThresholdMinutes: number;
  /** Activar/desactivar las alertas de SLA globalmente */
  enabled: boolean;
  /** Activar/desactivar sonido de alerta al superar el SLA */
  alertSoundEnabled: boolean;
  /** Porcentaje a partir del cual se muestra estado de advertencia (ej. 80% = 4m para un límite de 5m) */
  warningThresholdPercent: number;
};

export const DEFAULT_SLA_CONFIG: SlaConfigDto = {
  responseThresholdMinutes: 5,
  enabled: true,
  alertSoundEnabled: false,
  warningThresholdPercent: 80,
};

export type ConversationSlaStatus = {
  isWaitingForResponse: boolean;
  minutesWaiting: number;
  status: "ok" | "warning" | "breached" | "paused";
  isBreached: boolean;
  isPaused: boolean;
  thresholdMinutes: number;
  formattedShort: string;
  formattedFull: string;
};

/**
 * Formatea los minutos de espera del SLA a unidades convencionales (minutos, horas o días).
 *
 * - Formato 'short' (para badges y etiquetas compactas):
 *   - < 60 min: "15m"
 *   - 1h a < 24h: "1h 15m" (o "2h" si 0 min)
 *   - >= 24h: "7d 15h" (o "7d" si 0 horas)
 *
 * - Formato 'full' (para textos descriptivos y alertas):
 *   - < 60 min: "1 minuto" / "15 minutos"
 *   - 1h a < 24h: "1 hora y 15 minutos" / "2 horas"
 *   - >= 24h: "7 días y 15 horas" / "1 día"
 */
export function formatSlaWaitTime(minutes: number, format: "short" | "full" = "short"): string {
  const safeMinutes = Math.max(0, Math.floor(minutes));

  if (safeMinutes < 60) {
    if (format === "short") {
      return `${safeMinutes}m`;
    }
    return safeMinutes === 1 ? "1 minuto" : `${safeMinutes} minutos`;
  }

  const hours = Math.floor(safeMinutes / 60);
  const remainingMins = safeMinutes % 60;

  if (hours < 24) {
    if (format === "short") {
      return remainingMins > 0 ? `${hours}h ${remainingMins}m` : `${hours}h`;
    }
    const hoursLabel = hours === 1 ? "1 hora" : `${hours} horas`;
    if (remainingMins === 0) {
      return hoursLabel;
    }
    const minsLabel = remainingMins === 1 ? "1 minuto" : `${remainingMins} minutos`;
    return `${hoursLabel} y ${minsLabel}`;
  }

  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;

  if (format === "short") {
    return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
  }

  const daysLabel = days === 1 ? "1 día" : `${days} días`;
  if (remainingHours === 0) {
    return daysLabel;
  }
  const hoursLabel = remainingHours === 1 ? "1 hora" : `${remainingHours} horas`;
  return `${daysLabel} y ${hoursLabel}`;
}

/**
 * Calcula si una conversación tiene un mensaje de cliente pendiente de respuesta por parte del asesor humano
 * y si ha superado el umbral configurable de SLA (ej. 5 minutos).
 */
export function calculateConversationSla(
  conversation: Pick<
    ConversationDto,
    | "status"
    | "lastActivityAt"
    | "lastMessagePreview"
    | "activeCase"
    | "lastCustomerMessageAt"
    | "lastAgentMessageAt"
  >,
  config: SlaConfigDto = DEFAULT_SLA_CONFIG,
): ConversationSlaStatus {
  const defaultZeroStatus = (threshold: number): ConversationSlaStatus => ({
    isWaitingForResponse: false,
    minutesWaiting: 0,
    status: "ok",
    isBreached: false,
    isPaused: false,
    thresholdMinutes: threshold,
    formattedShort: "0m",
    formattedFull: "0 minutos",
  });

  if (!config.enabled) {
    return defaultZeroStatus(config.responseThresholdMinutes);
  }

  // Una conversación no requiere SLA si está resuelta o cerrada
  const isResolvedOrClosed = conversation.status === "resolved" || conversation.status === "closed";
  if (isResolvedOrClosed) {
    return defaultZeroStatus(config.responseThresholdMinutes);
  }

  // Si la conversación está en espera, o el caso está en espera / pausado / agendado en el futuro,
  // el SLA se pausa operativamente (estándar ITIL Service Desk: no corre tiempo de respuesta contra el asesor).
  const isFutureScheduled = Boolean(
    conversation.activeCase?.scheduledAt &&
    new Date(conversation.activeCase.scheduledAt).getTime() > Date.now(),
  );
  const isPaused =
    conversation.status === "pending" ||
    conversation.activeCase?.status === "WAITING_USER" ||
    conversation.activeCase?.status === "PAUSED" ||
    isFutureScheduled;

  if (isPaused) {
    return {
      isWaitingForResponse: false,
      minutesWaiting: 0,
      status: "paused",
      isBreached: false,
      isPaused: true,
      thresholdMinutes: config.responseThresholdMinutes,
      formattedShort: "En espera",
      formattedFull: "SLA pausado (en espera)",
    };
  }

  const lastPreview = conversation.lastMessagePreview;

  // Si el último mensaje registrado fue enviado por un agente humano (o campaña), ya se respondió
  const isRespondedByHumanAgent = lastPreview?.author === "agent";
  if (isRespondedByHumanAgent) {
    return defaultZeroStatus(config.responseThresholdMinutes);
  }

  const isHumanHandled =
    conversation.activeCase?.status === "HUMAN_ACTIVE" ||
    conversation.activeCase?.automationEnabled === false ||
    Boolean(conversation.activeCase?.assignedAgentId);

  const hasExplicitTimestamps =
    conversation.lastCustomerMessageAt !== undefined ||
    conversation.lastAgentMessageAt !== undefined;

  let referenceTimeMs: number | null = null;

  if (hasExplicitTimestamps) {
    const customerMs = conversation.lastCustomerMessageAt
      ? new Date(conversation.lastCustomerMessageAt).getTime()
      : null;
    const agentMs = conversation.lastAgentMessageAt
      ? new Date(conversation.lastAgentMessageAt).getTime()
      : null;

    // Si existe una respuesta de agente/campaña posterior o igual al último mensaje del cliente
    // (aunque después haya eventos del sistema como transferencias), no hay deuda de respuesta.
    if (agentMs !== null && (customerMs === null || agentMs >= customerMs)) {
      return defaultZeroStatus(config.responseThresholdMinutes);
    }

    // Si nunca hubo mensaje entrante del cliente (ej. chat iniciado solo por campaña), no hay espera.
    if (customerMs === null) {
      return defaultZeroStatus(config.responseThresholdMinutes);
    }

    const isLastFromCustomer =
      Boolean(lastPreview) &&
      (lastPreview?.author === "customer" || lastPreview?.direction === "inbound");

    if (!isLastFromCustomer && !isHumanHandled) {
      return defaultZeroStatus(config.responseThresholdMinutes);
    }

    referenceTimeMs = customerMs;
  } else {
    // Fallback cuando el DTO no incluye timestamps granulares (ej. pruebas unitarias simples)
    const isLastFromCustomer =
      Boolean(lastPreview) &&
      (lastPreview?.author === "customer" || lastPreview?.direction === "inbound");

    const isWaitingForResponse = isLastFromCustomer || (isHumanHandled && !isRespondedByHumanAgent);

    if (!isWaitingForResponse) {
      return defaultZeroStatus(config.responseThresholdMinutes);
    }

    referenceTimeMs = new Date(lastPreview?.createdAt || conversation.lastActivityAt).getTime();
  }

  const now = Date.now();
  const diffMs = Math.max(0, now - referenceTimeMs);
  const minutesWaiting = Math.floor(diffMs / 60000);

  const threshold = config.responseThresholdMinutes || 5;
  const warningMinutes = Math.floor((threshold * config.warningThresholdPercent) / 100);

  const isBreached = minutesWaiting >= threshold;
  const isWarning = !isBreached && minutesWaiting >= warningMinutes;

  return {
    isWaitingForResponse: true,
    minutesWaiting,
    status: isBreached ? "breached" : isWarning ? "warning" : "ok",
    isBreached,
    isPaused: false,
    thresholdMinutes: threshold,
    formattedShort: formatSlaWaitTime(minutesWaiting, "short"),
    formattedFull: formatSlaWaitTime(minutesWaiting, "full"),
  };
}
