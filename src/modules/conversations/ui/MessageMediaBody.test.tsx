import { describe, expect, it, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";

afterEach(() => {
  cleanup();
});
import { MessageMediaBody, isMediaPlaceholder } from "./MessageMediaBody";
import type { MessageDto } from "../domain/conversation";

function createMockMessage(partial: Partial<MessageDto> = {}): MessageDto {
  return {
    id: "msg-123",
    conversationId: "conv-123",
    caseId: null,
    direction: "inbound",
    author: "customer",
    agentId: null,
    body: "",
    type: "text",
    createdAt: new Date().toISOString(),
    ...partial,
  };
}

describe("isMediaPlaceholder", () => {
  it("detecta placeholders sinteticos de media", () => {
    expect(isMediaPlaceholder("[video]")).toBe(true);
    expect(isMediaPlaceholder("[image]")).toBe(true);
    expect(isMediaPlaceholder("[audio]")).toBe(true);
    expect(isMediaPlaceholder("[document]")).toBe(true);
    expect(isMediaPlaceholder("video")).toBe(true);
    expect(isMediaPlaceholder("imagen")).toBe(true);
    expect(isMediaPlaceholder("[video/mp4]")).toBe(true);
  });

  it("no filtra comentarios o texto real del cliente", () => {
    expect(isMediaPlaceholder("Aquí está el video del router")).toBe(false);
    expect(isMediaPlaceholder("Mire este video")).toBe(false);
    expect(isMediaPlaceholder("No tengo internet")).toBe(false);
  });
});

describe("MessageMediaBody - PDF", () => {
  it("muestra descarga cuando Zernio guardó el PDF como type file", () => {
    const msg = createMockMessage({
      type: "file",
      mediaId: "https://zernio.com/api/v1/whatsapp/media/voucher-id",
      filename: "voucher.pdf",
      mimeType: "application/pdf",
      body: "Compartir PDF",
    });

    render(<MessageMediaBody message={msg} />);
    expect(screen.getByText("voucher.pdf")).toBeInTheDocument();
    expect(screen.getByText("Compartir PDF")).toBeInTheDocument();
    const link = screen.getByTitle("Descargar");
    expect(link.getAttribute("href")).toContain("/api/media");
    expect(link.getAttribute("download")).toBe("voucher.pdf");
  });

  it("no renderiza iframe ni dispara descarga automática cuando type === 'document' sin mimeType ni extensión .pdf", () => {
    const msg = createMockMessage({
      type: "document",
      mediaId: "media-docx-123",
      filename: undefined,
      mimeType: undefined,
      body: "[document]",
    });

    const { container } = render(<MessageMediaBody message={msg} />);
    expect(container.querySelector("iframe")).toBeNull();
    expect(screen.getByText("Documento")).toBeInTheDocument();
    expect(screen.getByText("DOCUMENTO")).toBeInTheDocument();
  });

  it("no renderiza iframe cuando el archivo es .docx", () => {
    const msg = createMockMessage({
      type: "document",
      mediaId: "media-docx-456",
      filename: "contrato.docx",
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });

    const { container } = render(<MessageMediaBody message={msg} />);
    expect(container.querySelector("iframe")).toBeNull();
    expect(screen.getByText("contrato.docx")).toBeInTheDocument();
  });
});

describe("MessageMediaBody - Video", () => {
  it("renderiza reproductor de video HTML5 nativo cuando type === 'video'", () => {
    const msg = createMockMessage({
      type: "video",
      mediaId: "vid_12345",
      mimeType: "video/mp4",
      body: "[video]",
    });

    const { container } = render(<MessageMediaBody message={msg} />);
    const video = container.querySelector("video");
    expect(video).toBeInTheDocument();
    expect(video?.getAttribute("controls")).toBeDefined();
    expect(video?.getAttribute("src")).toContain("/api/media/vid_12345");

    // No debe renderizar el placeholder '[video]' como texto debajo del reproductor
    expect(screen.queryByText("[video]")).not.toBeInTheDocument();
  });

  it("renderiza el subtítulo o caption real debajo del video", () => {
    const msg = createMockMessage({
      type: "video",
      mediaId: "vid_999",
      mimeType: "video/mp4",
      body: "Video desde el router hasta el cuarto",
      caption: "Video desde el router hasta el cuarto",
    });

    render(<MessageMediaBody message={msg} />);
    expect(screen.getByText("Video desde el router hasta el cuarto")).toBeInTheDocument();
  });

  it("detecta video por mimeType video/* aunque type sea otro", () => {
    const msg = createMockMessage({
      type: "document",
      mediaId: "/api/v1/whatsapp/media/123",
      mimeType: "video/mp4",
      filename: "prueba_camara.mp4",
      body: "",
    });

    const { container } = render(<MessageMediaBody message={msg} />);
    const video = container.querySelector("video");
    expect(video).toBeInTheDocument();
    expect(screen.getByText("prueba_camara.mp4")).toBeInTheDocument();
  });

  it("muestra fallback amigable si no hay URL de video disponible", () => {
    const msg = createMockMessage({
      type: "video",
      mediaId: undefined,
      mediaUrl: undefined,
      filename: "video_perdido.mp4",
      body: "",
    });

    render(<MessageMediaBody message={msg} />);
    expect(screen.getByText("video_perdido.mp4")).toBeInTheDocument();
    expect(screen.getByText("VIDEO")).toBeInTheDocument();
  });
});

describe("MessageMediaBody - Sticker", () => {
  it("renderiza imagen de sticker cuando type === 'sticker' y tiene mediaId", () => {
    const msg = createMockMessage({
      type: "sticker",
      mediaId: "sticker_abc_123",
      mimeType: "image/webp",
      body: "[sticker]",
    });

    const { container } = render(<MessageMediaBody message={msg} />);
    const img = container.querySelector("img");
    expect(img).toBeInTheDocument();
    expect(img?.getAttribute("src")).toContain("/api/media/sticker_abc_123");
    expect(img?.getAttribute("alt")).toBe("Sticker");
    expect(screen.queryByText("[sticker]")).not.toBeInTheDocument();
  });

  it("renderiza fallback amigable con texto 'Sticker recibido' cuando no hay mediaId", () => {
    const msg = createMockMessage({
      type: "sticker",
      mediaId: undefined,
      mediaUrl: undefined,
      body: "[sticker]",
    });

    render(<MessageMediaBody message={msg} />);
    expect(screen.getByText("Sticker recibido")).toBeInTheDocument();
  });

  it("detecta sticker cuando body === '[sticker]' y mediaId está presente", () => {
    const msg = createMockMessage({
      type: "text",
      mediaId: "stk_999",
      mimeType: "image/webp",
      body: "[sticker]",
    });

    const { container } = render(<MessageMediaBody message={msg} />);
    const img = container.querySelector("img");
    expect(img).toBeInTheDocument();
    expect(img?.getAttribute("src")).toContain("/api/media/stk_999");
  });
});

describe("MessageMediaBody - Elemento no disponible en bandeja (WhatsApp Web)", () => {
  it("renderiza burbuja de aviso clara sin mencionar herramientas internas cuando type === 'unsupported'", () => {
    const msg = createMockMessage({
      type: "unsupported",
      body: "[unsupported]",
      caption:
        "Mensaje temporalmente no sincronizado entre el teléfono y la plataforma (revisar en WhatsApp Web o celular)",
    });

    render(<MessageMediaBody message={msg} />);
    expect(screen.getByText("Elemento disponible solo en WhatsApp")).toBeInTheDocument();
    expect(screen.getByText(/no pudo mostrarse en esta bandeja/i)).toBeInTheDocument();
    expect(screen.getAllByText(/WhatsApp Web/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/\[unsupported\]/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/zernio/i)).not.toBeInTheDocument();
  });

  it("renderiza la misma burbuja elegante si llega un registro histórico con texto '[Unsupported message]'", () => {
    const msg = createMockMessage({
      type: "text",
      body: "[Unsupported message]",
    });

    render(<MessageMediaBody message={msg} />);
    expect(screen.getByText("Elemento disponible solo en WhatsApp")).toBeInTheDocument();
    expect(screen.queryByText("[Unsupported message]")).not.toBeInTheDocument();
  });
});

describe("MessageMediaBody - detección de ubicación", () => {
  it("renderiza como texto completo cuando el cliente solo menciona la palabra 'ubicación' sin enviar pin ni coordenadas", () => {
    const fullText = "Xf me envíen la ubicación para ir ha dejar el router hoy en la tarde";
    render(<MessageMediaBody message={createMockMessage({ body: fullText })} />);

    expect(screen.getByText(fullText)).toBeInTheDocument();
    expect(screen.queryByText("Ubicación compartida")).not.toBeInTheDocument();
    expect(screen.queryByText("Toca para abrir en Google Maps")).not.toBeInTheDocument();
  });

  it("renderiza tarjeta de mapa cuando el mensaje es de tipo location con coordenadas GPS reales", () => {
    render(
      <MessageMediaBody
        message={createMockMessage({
          type: "location",
          body: "Ubicación GPS: -0.18065, -78.46784 - https://maps.google.com/?q=-0.18065,-78.46784",
          filename: "-0.18065,-78.46784",
          mediaId: "https://maps.google.com/?q=-0.18065,-78.46784",
        })}
      />,
    );

    expect(screen.getByTitle("Vista previa del mapa")).toBeInTheDocument();
    expect(screen.getByText("-0.18065, -78.46784")).toBeInTheDocument();
  });

  it("renderiza tarjeta de ubicación cuando Zernio envía únicamente el placeholder exacto '📍 Location'", () => {
    render(<MessageMediaBody message={createMockMessage({ type: "text", body: "📍 Location" })} />);

    expect(screen.getByText("Ubicación compartida")).toBeInTheDocument();
    expect(screen.getByText("Toca para abrir en Google Maps")).toBeInTheDocument();
  });
});
