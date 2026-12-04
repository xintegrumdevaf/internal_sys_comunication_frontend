import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TelegramSettingsCard } from "./TelegramSettingsCard";
import { settingsApi } from "../infrastructure/settings.api";

describe("TelegramSettingsCard", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renderiza la cabecera, inputs y horarios configurados", async () => {
    vi.spyOn(settingsApi, "getTelegramSettings").mockResolvedValueOnce({
      enabled: true,
      botToken: "123456:••••••••••••cdef",
      defaultChatId: "-1001234567890",
      topicsEnabled: true,
      slaTopicId: 10,
      infraTopicId: 20,
      digestsTopicId: 30,
      digestsEnabled: true,
      digestHours: ["09:00", "14:00", "19:00"],
      timeZone: "America/Guayaquil",
      slaThresholdMinutes: 15,
      infraAlertMinCases: 3,
      queueSaturationThreshold: 10,
      webhookSecret: "••••••••••••",
      commandsEnabled: true,
      aiCopilotEnabled: true,
    });

    render(<TelegramSettingsCard />);

    expect(await screen.findByText("Centinela & Ops de Telegram")).toBeDefined();
    expect(screen.getByText(/Guía Rápida: ¿Cómo obtener el Token/i)).toBeDefined();
    expect(screen.getByText("Credenciales de Telegram Bot API")).toBeDefined();
    expect(screen.getByText("Modo de Recepción en Telegram")).toBeDefined();
    expect(screen.getByText("Agregar Tema")).toBeDefined();
    expect(screen.getByText("Pulso Operativo Ejecutivo (Digests Programados)")).toBeDefined();
    expect(screen.getByText("Envío Automático de Pulso Programado")).toBeDefined();
    expect(screen.getByText("Umbrales del Centinela Reactivo")).toBeDefined();
    expect(screen.getByText("Agregar Regla")).toBeDefined();
    expect(screen.getByText("Interacción Bidireccional & Copilot con IA")).toBeDefined();
    expect(screen.getByText("09:00")).toBeDefined();
    expect(screen.getByText("14:00")).toBeDefined();
    expect(screen.getByText("19:00")).toBeDefined();
    expect(screen.getByText("Guardar Configuración de Telegram")).toBeDefined();
  });

  it("renderiza el modo chat único con explicación cuando topicsEnabled es false", async () => {
    vi.spyOn(settingsApi, "getTelegramSettings").mockResolvedValueOnce({
      enabled: true,
      botToken: "123456:••••••••••••cdef",
      defaultChatId: "-1001234567890",
      topicsEnabled: false,
      digestsEnabled: true,
      digestHours: ["09:00"],
      timeZone: "America/Guayaquil",
      slaThresholdMinutes: 15,
      infraAlertMinCases: 3,
      queueSaturationThreshold: 10,
      commandsEnabled: true,
      aiCopilotEnabled: false,
    });

    render(<TelegramSettingsCard />);

    expect(
      await screen.findByText("Modo Chat Único Activo (Recomendado para grupos estándar)"),
    ).toBeDefined();
    expect(screen.getByText("Disparar Pulso Ahora (Prueba en Vivo)")).toBeDefined();
    expect(screen.getAllByText("Simular Alerta").length).toBeGreaterThan(0);

    // Cambiar a modo temas
    fireEvent.click(screen.getByText("Modo Temas / Foros"));
    expect(await screen.findByText("Modo Temas Activo:")).toBeDefined();

    // Volver a modo chat único
    fireEvent.click(screen.getByText("Volver a Chat Único"));
    expect(
      await screen.findByText("Modo Chat Único Activo (Recomendado para grupos estándar)"),
    ).toBeDefined();
  });

  it("detecta cambios pendientes, muestra barra flotante y permite descartar", async () => {
    vi.spyOn(settingsApi, "getTelegramSettings").mockResolvedValueOnce({
      enabled: true,
      botToken: "123456:••••••••••••cdef",
      defaultChatId: "-1001234567890",
      topicsEnabled: false,
      digestsEnabled: true,
      digestHours: ["09:00"],
      timeZone: "America/Guayaquil",
      slaThresholdMinutes: 15,
      infraAlertMinCases: 3,
      queueSaturationThreshold: 10,
      commandsEnabled: true,
      aiCopilotEnabled: false,
    });

    render(<TelegramSettingsCard />);

    expect((await screen.findAllByText("Guardado")).length).toBeGreaterThan(0);

    // Modificar el input de Chat ID
    const chatIdInput = screen.getByPlaceholderText("-1001234567890 o @MiCanalDirectivo");
    fireEvent.change(chatIdInput, { target: { value: "-1009999999999" } });

    // Ahora debe mostrar el estado sucio (isDirty)
    expect(await screen.findByText("Cambios sin guardar")).toBeDefined();
    expect(screen.getAllByText("Guardar Cambios").length).toBeGreaterThan(0);

    // Descartar cambios
    const discardButtons = screen.getAllByText("Descartar");
    fireEvent.click(discardButtons[0]);

    // Vuelve al valor original y estado guardado
    expect(screen.getAllByText("Guardado").length).toBeGreaterThan(0);
    expect((chatIdInput as HTMLInputElement).value).toBe("-1001234567890");
  });

  it("renderiza el monitor de Google Drive con temporizador en horas y último editor", async () => {
    vi.spyOn(settingsApi, "getTelegramSettings").mockResolvedValueOnce({
      enabled: true,
      botToken: "123456:••••••••••••cdef",
      defaultChatId: "-1001234567890",
      topicsEnabled: false,
      digestsEnabled: true,
      digestHours: ["09:00"],
      timeZone: "America/Guayaquil",
      slaThresholdMinutes: 15,
      infraAlertMinCases: 3,
      queueSaturationThreshold: 10,
      commandsEnabled: true,
      aiCopilotEnabled: false,
      driveMonitor: {
        enabled: true,
        staleThresholdHours: 12,
        notifyOnModification: true,
        notifyOnStale: true,
        files: [
          {
            key: "CONTRATOS",
            label: "Contratos de Clientes",
            expectedFileName: "CONTRATOS",
            expectedSheetName: "ReporteContratos",
            staleThresholdHours: null,
            enabled: true,
          },
          {
            key: "CARTERA",
            label: "Cartera y Saldos",
            expectedFileName: "CARTERA",
            expectedSheetName: "Sheet",
            staleThresholdHours: null,
            enabled: true,
          },
        ],
      },
    });

    vi.spyOn(settingsApi, "getTelegramDriveFilesStatus").mockResolvedValueOnce({
      enabled: true,
      staleThresholdHours: 12,
      updatedAt: "2026-11-25T15:00:00.000Z",
      timeZone: "America/Guayaquil",
      files: [
        {
          fileKey: "CONTRATOS",
          label: "Contratos de Clientes",
          expectedFileName: "CONTRATOS",
          expectedSheetName: "ReporteContratos",
          enabled: true,
          thresholdHours: 12,
          fileId: "1wFaJYgCPCLmN3nPEah_NFNaS3l4XQccJJ8i9D48bsMo",
          fileName: "CONTRATOS",
          lastModifiedTime: "2026-11-25T14:30:00.000Z",
          formattedModifiedTime: "25/11/2026, 09:30:00",
          previousModifiedTime: null,
          lastModifiedBy: "María Pérez",
          lastModifiedByEmail: "maria@isp.local",
          webViewLink:
            "https://docs.google.com/spreadsheets/d/1wFaJYgCPCLmN3nPEah_NFNaS3l4XQccJJ8i9D48bsMo",
          version: "5",
          lastReportedAt: "2026-11-25T15:00:00.000Z",
          elapsedHours: 1.5,
          isStale: false,
        },
      ],
    });

    render(<TelegramSettingsCard />);

    expect(await screen.findByText("Monitor de Archivos en Google Drive (n8n)")).toBeDefined();
    expect(await screen.findByText("María Pérez")).toBeDefined();
    expect(screen.getByText("25/11/2026, 09:30:00")).toBeDefined();
    const staleInput = document.getElementById("drive-stale-hours") as HTMLInputElement;
    expect(staleInput?.value).toBe("12");
  });
});
