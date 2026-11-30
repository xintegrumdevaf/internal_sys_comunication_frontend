import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AutoAssignOffBanner } from "./AutoAssignOffBanner";

describe("AutoAssignOffBanner", () => {
  afterEach(() => {
    cleanup();
  });

  it("muestra el aviso dinámico para agentes en línea sin asignación automática y permite activarla en 1 clic", () => {
    const onActivate = vi.fn().mockResolvedValue(undefined);
    render(
      <AutoAssignOffBanner
        role="agent"
        availabilityStatus="available"
        autoAssignEnabled={false}
        updating={false}
        onActivate={onActivate}
      />,
    );

    expect(screen.getByText("Auto-asignación apagada")).toBeInTheDocument();
    const btn = screen.getByRole("button", { name: /activar asignación/i });
    fireEvent.click(btn);
    expect(onActivate).toHaveBeenCalledTimes(1);
  });

  it("se oculta cuando la asignación automática ya está activa, el agente está en pausa o es admin", () => {
    const onActivate = vi.fn();

    const { rerender, container } = render(
      <AutoAssignOffBanner
        role="agent"
        availabilityStatus="available"
        autoAssignEnabled={true}
        updating={false}
        onActivate={onActivate}
      />,
    );
    expect(container.firstChild).toBeNull();

    rerender(
      <AutoAssignOffBanner
        role="agent"
        availabilityStatus="paused"
        autoAssignEnabled={false}
        updating={false}
        onActivate={onActivate}
      />,
    );
    expect(container.firstChild).toBeNull();

    rerender(
      <AutoAssignOffBanner
        role="admin"
        availabilityStatus="available"
        autoAssignEnabled={false}
        updating={false}
        onActivate={onActivate}
      />,
    );
    expect(container.firstChild).toBeNull();
  });
});
