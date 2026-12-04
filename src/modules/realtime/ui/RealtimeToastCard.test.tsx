import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RealtimeToastCard } from "./RealtimeToastCard";

describe("RealtimeToastCard", () => {
  afterEach(() => {
    cleanup();
  });
  it("renders customer name, formatted phone, escalation reason and triggers actions", () => {
    const onAction = vi.fn();
    const onDismiss = vi.fn();

    render(
      <RealtimeToastCard
        type="escalated"
        title="Caso escalado a humano"
        customerName="Taco Taipe John"
        customerPhone="593987654321"
        reason="REQUEST_HUMAN"
        actionLabel="Atender conversación"
        onAction={onAction}
        onDismiss={onDismiss}
      />,
    );

    expect(screen.getByText("Caso escalado a humano")).toBeInTheDocument();
    expect(screen.getByText("Taco Taipe John")).toBeInTheDocument();
    expect(screen.getByText("+593 987 654 321")).toBeInTheDocument();
    expect(screen.getByText("Solicitud de asesor humano")).toBeInTheDocument();
    expect(screen.getByText("Escalado urgente")).toBeInTheDocument();

    const actionBtn = screen.getByRole("button", { name: /atender conversación/i });
    fireEvent.click(actionBtn);
    expect(onAction).toHaveBeenCalledTimes(1);

    const dismissBtn = screen.getByRole("button", { name: /descartar notificación/i });
    fireEvent.pointerDown(dismissBtn);
    fireEvent.click(dismissBtn);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("translates technical intent and media reasons instead of showing raw codes", () => {
    render(
      <RealtimeToastCard
        type="escalated"
        title="Caso escalado a humano"
        customerName="Mariela Mejia"
        customerPhone="593995638613"
        reason="support.service_cancellation"
        onAction={vi.fn()}
        onDismiss={vi.fn()}
      />,
    );

    expect(screen.getByText("Solicitud de cancelación del servicio")).toBeInTheDocument();
    expect(screen.queryByText("support.service_cancellation")).not.toBeInTheDocument();

    const reasonLabel = screen.getByText("Motivo:");
    expect(reasonLabel).toHaveClass("shrink-0", "whitespace-nowrap");
  });

  it("translates MEDIA_UNAVAILABLE to clear WhatsApp Web guidance", () => {
    render(
      <RealtimeToastCard
        type="escalated"
        title="Caso escalado a humano"
        customerName="Cliente Demo"
        reason="MEDIA_UNAVAILABLE"
        onAction={vi.fn()}
        onDismiss={vi.fn()}
      />,
    );

    expect(screen.getByText("Elemento visible solo en WhatsApp Web")).toBeInTheDocument();
  });

  it("renders assigned card with proper badge and phone", () => {
    const onAction = vi.fn();
    const onDismiss = vi.fn();

    render(
      <RealtimeToastCard
        type="assigned"
        title="Se te asignó un caso"
        customerName="Elena Ramos"
        customerPhone="593991234567"
        actionLabel="Atender caso"
        onAction={onAction}
        onDismiss={onDismiss}
      />,
    );

    expect(screen.getByText("Se te asignó un caso")).toBeInTheDocument();
    expect(screen.getByText("Caso asignado")).toBeInTheDocument();
    expect(screen.getByText("Elena Ramos")).toBeInTheDocument();
    expect(screen.getByText("+593 991 234 567")).toBeInTheDocument();
  });
});
