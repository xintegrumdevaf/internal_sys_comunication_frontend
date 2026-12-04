// eslint-disable-next-line react-refresh/only-export-components
export function isMediaPlaceholder(text?: string | null): boolean {
  if (!text) return false;
  const t = text.trim().toLowerCase();
  return (
    /^\[?(image|imagen|photo|foto|audio|voice note|nota de voz|video|document|documento|archivo|file|sticker)\]?$/i.test(
      t,
    ) ||
    t.startsWith("[audio/") ||
    t.startsWith("[image/") ||
    t.startsWith("[video/")
  );
}

import { useState } from "react";
import {
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  Reply,
  User,
  Video as VideoIcon,
} from "lucide-react";
import type { MessageDto } from "@/modules/conversations/domain/conversation";
import { resolveApiUrl } from "@/shared/http/api-base";
import { WhatsAppAudioPlayer } from "./WhatsAppAudioPlayer";

type Props = {
  message: MessageDto;
  /** Extra classes for media elements. */
  mediaClassName?: string;
  captionClassName?: string;
};

/**
 * Renderiza archivos multimedia al estilo WhatsApp Web (con vista previa de PDF e imágenes).
 */
export function MessageMediaBody({
  message,
  mediaClassName = "w-full max-w-sm rounded-xl",
  captionClassName = "mt-2 whitespace-pre-wrap text-[12px] leading-snug",
}: Props) {
  const [iframeError, setIframeError] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const buildMediaUrl = (target?: string | null) => {
    if (!target) return undefined;
    if (target.startsWith("/api/media") || target.startsWith("api/media")) {
      return resolveApiUrl(target.startsWith("/") ? target : `/${target}`);
    }
    if (target.startsWith("http://") || target.startsWith("https://") || target.startsWith("/")) {
      return resolveApiUrl(`/api/media?url=${encodeURIComponent(target)}`);
    }
    return resolveApiUrl(`/api/media/${encodeURIComponent(target)}`);
  };

  const mediaUrl = message.mediaUrl
    ? buildMediaUrl(message.mediaUrl)
    : message.mediaId
      ? buildMediaUrl(message.mediaId)
      : undefined;

  const isVideo =
    message.type === "video" ||
    Boolean(message.mimeType?.startsWith("video/")) ||
    Boolean(message.filename?.match(/\.(mp4|mov|webm|3gp|3gpp|mkv)$/i)) ||
    Boolean(mediaUrl?.match(/\.(mp4|mov|webm|3gp|3gpp|mkv)(\?.*)?$/i));

  const isPdf =
    !isVideo &&
    (message.mimeType?.includes("pdf") ||
      message.filename?.toLowerCase().endsWith(".pdf") ||
      (message.type === "document" && !message.mimeType));

  const isImage =
    !isVideo && (message.type === "image" || Boolean(message.mimeType?.startsWith("image/")));

  const isAudio =
    !isVideo && (message.type === "audio" || Boolean(message.mimeType?.startsWith("audio/")));

  const isDocument =
    !isVideo &&
    !isImage &&
    !isAudio &&
    (message.type === "document" ||
      isPdf ||
      Boolean(message.filename) ||
      message.mimeType?.includes("document") ||
      message.mimeType?.includes("sheet") ||
      message.mimeType?.includes("zip"));

  const caption = message.caption?.trim() || "";
  const bodyText = message.body?.trim() || "";
  const rawCaption = caption || (bodyText && bodyText !== message.filename ? bodyText : "");
  const displayCaption = isMediaPlaceholder(rawCaption) ? "" : rawCaption;

  // Detección estricta de mensaje de ubicación (solo para mensajes de tipo location o con coordenadas reales)
  const rawContent = `${message.body || ""} ${message.mediaId || ""} ${message.filename || ""} ${message.caption || ""}`;
  const coordMatch = rawContent.match(/([-+]?\d{1,2}\.\d+)\s*,\s*([-+]?\d{1,3}\.\d+)/);
  const hasCoordinates = Boolean(coordMatch);
  const isCustomerPin =
    message.author === "customer" &&
    (hasCoordinates || /location|ubicaci[oó]n|📍/i.test(message.body || ""));
  const isLocation =
    message.type === "location" ||
    isCustomerPin ||
    (hasCoordinates && Boolean(message.mediaId?.includes("maps")));

  if (isLocation) {
    let lat: number | null = null;
    let lng: number | null = null;

    if (coordMatch?.[1] && coordMatch[2]) {
      lat = Number.parseFloat(coordMatch[1]);
      lng = Number.parseFloat(coordMatch[2]);
    } else if (message.filename) {
      const fnMatch = message.filename.match(/([-+]?\d{1,2}\.\d+)\s*,\s*([-+]?\d{1,3}\.\d+)/);
      if (fnMatch?.[1] && fnMatch[2]) {
        lat = Number.parseFloat(fnMatch[1]);
        lng = Number.parseFloat(fnMatch[2]);
      }
    }

    const mapsUrl =
      (message.mediaId?.startsWith("http") ? message.mediaId : null) ||
      (lat !== null && lng !== null
        ? `https://www.google.com/maps?q=${lat},${lng}`
        : "https://www.google.com/maps");

    let locationTitle = "Ubicación GPS compartida";
    let locationAddress = "";

    if (
      message.caption &&
      message.caption !== "Ubicación compartida" &&
      !message.caption.startsWith("Ubicación GPS")
    ) {
      locationTitle = message.caption;
    } else if (bodyText) {
      const parts = bodyText.split(" - ").map((p) => p.trim());
      const nonGpsParts = parts.filter(
        (p) => !p.startsWith("Ubicación GPS") && !p.startsWith("http") && p !== "📍 Location",
      );
      if (nonGpsParts.length > 0) {
        locationTitle = nonGpsParts[0];
        if (nonGpsParts.length > 1) {
          locationAddress = nonGpsParts.slice(1).join(" - ");
        }
      }
    }

    const embedUrl =
      lat !== null && lng !== null
        ? `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.004}%2C${lat - 0.0025}%2C${lng + 0.004}%2C${lat + 0.0025}&layer=mapnik&marker=${lat}%2C${lng}`
        : null;

    return (
      <div className="space-y-1.5 my-1 max-w-xs select-none">
        <div
          onClick={() => window.open(mapsUrl, "_blank")}
          className="rounded-2xl overflow-hidden border border-border/80 bg-background/80 hover:bg-background/95 transition shadow-sm cursor-pointer group"
        >
          {/* Vista previa del Mapa */}
          <div className="relative w-full h-44 bg-muted/40 overflow-hidden border-b border-border/60 flex items-center justify-center">
            {embedUrl ? (
              <iframe
                src={embedUrl}
                title="Vista previa del mapa"
                className="w-full h-full pointer-events-none scale-100 origin-top"
                loading="lazy"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-background flex flex-col items-center justify-center gap-2">
                <div className="size-12 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-inner">
                  <MapPin className="size-6 animate-bounce" />
                </div>
                <span className="text-xs font-semibold text-muted-foreground">
                  Ubicación compartida
                </span>
              </div>
            )}
            <div className="absolute inset-0 bg-transparent group-hover:bg-black/5 transition-colors" />
            <div className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md text-[10px] font-bold text-white uppercase tracking-wider flex items-center gap-1.5 shadow-sm">
              <MapPin className="size-3 text-red-400" />
              <span>MAPA</span>
              <ExternalLink className="size-2.5 opacity-80" />
            </div>
          </div>

          {/* Barra de información inferior estilo WhatsApp */}
          <div className="p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Navigation className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-xs truncate text-foreground group-hover:text-primary transition-colors">
                  {locationTitle}
                </p>
                <p className="text-[10px] text-muted-foreground truncate mt-0.5 font-medium">
                  {locationAddress ||
                    (lat !== null && lng !== null
                      ? `${lat.toFixed(5)}, ${lng.toFixed(5)}`
                      : "Toca para abrir en Google Maps")}
                </p>
              </div>
            </div>
            <div
              className="size-8 rounded-full bg-foreground/5 group-hover:bg-primary group-hover:text-primary-foreground flex items-center justify-center shrink-0 transition-colors"
              title="Abrir en Google Maps"
            >
              <ExternalLink className="size-4" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Tarjeta de Documento / PDF estilo WhatsApp
  if (isDocument) {
    const filename =
      message.filename?.trim() || caption || (isPdf ? "Comprobante.pdf" : "Documento");
    const targetUrl = mediaUrl || (message.mediaId ? `/api/media/${message.mediaId}` : "#");

    return (
      <div className="space-y-1.5 my-1 max-w-xs">
        <div
          onClick={() => targetUrl !== "#" && window.open(targetUrl, "_blank")}
          className="rounded-xl overflow-hidden border border-border/80 bg-background/60 hover:bg-background/90 transition shadow-sm cursor-pointer group select-none"
        >
          {/* Vista previa superior (estilo WhatsApp) */}
          {isPdf && targetUrl !== "#" && !iframeError ? (
            <div className="relative w-full h-44 bg-muted/40 overflow-hidden border-b border-border/60 flex items-center justify-center">
              <iframe
                src={`${targetUrl}#toolbar=0&navpanes=0&scrollbar=0`}
                title={filename}
                onError={() => setIframeError(true)}
                className="w-full h-full pointer-events-none scale-100 origin-top"
              />
              <div className="absolute inset-0 bg-transparent" />
              <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/60 backdrop-blur-md text-[9px] font-bold text-white uppercase tracking-wider flex items-center gap-1">
                <span>PDF</span>
                <ExternalLink className="size-2.5 opacity-80" />
              </div>
            </div>
          ) : (
            <div className="w-full h-24 bg-gradient-to-br from-red-500/10 via-red-500/5 to-background border-b border-border/60 flex items-center justify-center">
              <div className="size-12 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center shadow-inner">
                <FileText className="size-6" />
              </div>
            </div>
          )}

          {/* Barra de información inferior */}
          <div className="p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="size-8 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                <FileText className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-xs truncate text-foreground group-hover:text-primary transition-colors">
                  {filename}
                </p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mt-0.5 font-medium">
                  {message.mimeType?.split("/")[1]?.toUpperCase() || "DOCUMENTO PDF"}
                </p>
              </div>
            </div>
            <div className="size-8 rounded-full bg-foreground/5 group-hover:bg-primary group-hover:text-primary-foreground flex items-center justify-center shrink-0 transition-colors">
              <Download className="size-4" />
            </div>
          </div>
        </div>

        {displayCaption && displayCaption !== filename && (
          <p className={captionClassName}>{displayCaption}</p>
        )}
      </div>
    );
  }

  // Vista de Video estilo WhatsApp Web
  if (isVideo) {
    const targetUrl = mediaUrl || (message.mediaId ? buildMediaUrl(message.mediaId) : undefined);
    const videoFilename = message.filename?.trim() || "video.mp4";

    return (
      <div className="space-y-1.5 my-1 max-w-xs sm:max-w-sm">
        {targetUrl && !videoError ? (
          <div className="rounded-2xl overflow-hidden border border-border/80 bg-black shadow-md flex flex-col group select-none">
            <video
              src={targetUrl}
              controls
              playsInline
              preload="metadata"
              onError={() => setVideoError(true)}
              className="w-full max-h-80 object-contain bg-black"
            />
            <div className="px-3 py-1.5 bg-black/75 backdrop-blur-xs flex items-center justify-between text-xs text-white/90 border-t border-white/10">
              <span className="text-[11px] truncate text-slate-300 font-medium">
                {message.filename || "Video"}
              </span>
              <a
                href={targetUrl}
                download={videoFilename}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1 hover:text-emerald-400 text-slate-300 transition-colors"
                title="Descargar o abrir video"
                onClick={(e) => e.stopPropagation()}
              >
                <Download className="size-4" />
              </a>
            </div>
          </div>
        ) : (
          <div className="p-3 bg-muted/40 rounded-xl border border-border flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <VideoIcon className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-xs truncate text-foreground">
                  {message.filename || "Video adjunto"}
                </p>
                <p className="text-[10px] text-muted-foreground uppercase">
                  {message.mimeType || "VIDEO"}
                </p>
              </div>
            </div>
            {targetUrl && (
              <a
                href={targetUrl}
                download={videoFilename}
                target="_blank"
                rel="noopener noreferrer"
                className="size-8 rounded-full bg-foreground/5 hover:bg-primary hover:text-primary-foreground flex items-center justify-center shrink-0 transition-colors"
                title="Descargar video"
              >
                <Download className="size-4" />
              </a>
            )}
          </div>
        )}
        {displayCaption && <p className={captionClassName}>{displayCaption}</p>}
      </div>
    );
  }

  // Vista de Imagen estilo WhatsApp
  if (isImage) {
    const targetUrl = mediaUrl || (message.mediaId ? `/api/media/${message.mediaId}` : undefined);

    return (
      <div className="space-y-1.5 my-1 max-w-xs">
        {targetUrl ? (
          <div
            onClick={() => window.open(targetUrl, "_blank")}
            className="relative group overflow-hidden rounded-xl cursor-pointer border border-border/60 shadow-sm bg-muted/20"
          >
            <img
              src={targetUrl}
              alt={displayCaption || "Imagen adjunta"}
              className={`${mediaClassName} max-h-80 object-cover hover:scale-[1.02] transition-transform duration-200`}
              loading="lazy"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors pointer-events-none" />
          </div>
        ) : (
          <div className="flex items-center gap-2 p-3 rounded-xl border border-border bg-foreground/5 text-xs text-muted-foreground">
            <ImageIcon className="size-4" />
            <span>Imagen no disponible</span>
          </div>
        )}
        {displayCaption && <p className={captionClassName}>{displayCaption}</p>}
      </div>
    );
  }

  // Audio estilo WhatsApp
  if (isAudio && mediaUrl) {
    const hasValidCaption = Boolean(displayCaption);

    return (
      <div className="space-y-1.5 my-1">
        <WhatsAppAudioPlayer mediaUrl={mediaUrl} messageId={message.id} author={message.author} />
        {hasValidCaption ? <p className={captionClassName}>{displayCaption}</p> : null}
      </div>
    );
  }

  // Mensaje Interactivo (botones o lista rápida estilo WhatsApp)
  let interactiveData:
    | { type: "buttons"; buttons: Array<{ id: string; title: string }> }
    | {
        type: "list";
        buttonText: string;
        sections: Array<{
          title: string;
          rows: Array<{ id: string; title: string; description?: string }>;
        }>;
      }
    | null = null;

  if (message.caption) {
    try {
      interactiveData = JSON.parse(message.caption);
    } catch {
      interactiveData = null;
    }
  }

  // Fallback inteligente para mensajes que piden elegir opción (1 o 2 / 1️⃣ 2️⃣)
  if (!interactiveData && message.author === "ai" && bodyText) {
    // 1. Detección de lista numerada con emojis (1️⃣, 2️⃣, ...) o números (1., 2.)
    const emojiMatches = Array.from(bodyText.matchAll(/([1-9])(?:\uFE0F?\u20E3|\.)\s*([^\n]+)/gu));
    if (emojiMatches.length >= 2) {
      interactiveData = {
        type: "buttons",
        buttons: emojiMatches.map((m) => {
          const num = m[1];
          const rawTitle = (m[2].split("📍")[0] ?? m[2]).trim();
          const cleanTitle = rawTitle.length > 17 ? rawTitle.slice(0, 16) + "…" : rawTitle;
          return {
            id: `option_${num}`,
            title: `${num}. ${cleanTitle}`.slice(0, 20),
          };
        }),
      };
    } else {
      // 2. Detección de mensajes como "número 1 o 2" / "selecciona el número 1 o 2"
      const asksForOptions =
        /(?:número\s*1\s*o\s*2|selecciona\s*el\s*número\s*1\s*o\s*2|respondiendo\s*con\s*el\s*número\s*1\s*o\s*2|número\s*1,\s*2)/i.test(
          bodyText,
        );
      if (asksForOptions) {
        // Extraer si menciona algún sector o nombre (ej. Montserrat)
        const montserratMatch = /en\s+([A-Za-zÁÉÍÓÚáéíóúñÑ]+)/i.exec(bodyText);
        const baseName = montserratMatch ? montserratMatch[1].toUpperCase() : "SERVICIO";
        interactiveData = {
          type: "buttons",
          buttons: [
            { id: "option_1", title: `1. ${baseName}`.slice(0, 20) },
            { id: "option_2", title: `2. ${baseName}`.slice(0, 20) },
          ],
        };
      }
    }
  }

  if (interactiveData) {
    const cleanedText = bodyText
      .replace(/\$\{[^}]+\}/g, "")
      .replace(/\s{2,}/g, " ")
      .trim();
    return (
      <div className="space-y-2.5 max-w-sm">
        {cleanedText && <p className="whitespace-pre-wrap leading-relaxed">{cleanedText}</p>}
        {interactiveData.type === "buttons" && interactiveData.buttons?.length > 0 && (
          <div className="flex flex-col gap-1.5 pt-1.5 w-full">
            {interactiveData.buttons.map((btn) => (
              <div
                key={btn.id}
                className="flex items-center justify-center gap-2 py-2 px-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 font-semibold text-xs shadow-xs hover:bg-emerald-500/20 transition-all select-none cursor-default"
              >
                <Reply className="size-3.5 rotate-180 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="truncate">{btn.title}</span>
              </div>
            ))}
          </div>
        )}
        {interactiveData.type === "list" && interactiveData.sections && (
          <div className="flex flex-col gap-1 pt-1">
            <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
              📋 {interactiveData.buttonText || "Opciones disponibles"}:
            </div>
            {interactiveData.sections
              .flatMap((s) => s.rows)
              .map((row) => (
                <div
                  key={row.id}
                  className="p-2 rounded-lg border border-primary/20 bg-background/70 text-xs space-y-0.5"
                >
                  <p className="font-semibold text-primary">{row.title}</p>
                  {row.description && (
                    <p className="text-[11px] text-muted-foreground">{row.description}</p>
                  )}
                </div>
              ))}
          </div>
        )}
      </div>
    );
  }

  const isContactCard =
    message.type === "contact" ||
    message.type === "contacts" ||
    bodyText.startsWith("👤 ");

  if (isContactCard && bodyText) {
    const lines = bodyText
      .replace(/\\n/g, "\n")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const contactName = (lines[0] || "Contacto").replace(/^👤\s*/, "").trim() || "Contacto";
    const phoneLine = lines.find((l) => l.startsWith("📱")) ?? displayCaption ?? "";
    const phoneMatch = phoneLine.match(/(\+?\d[\d\s-]{6,}\d)/);
    const contactPhone = phoneMatch ? phoneMatch[1].replace(/\s+/g, " ").trim() : null;
    const searchTarget = contactPhone ? contactPhone.replace(/[^\d+]/g, "") : contactName;

    return (
      <button
        type="button"
        onClick={() => {
          window.location.assign(`/bandeja?search=${encodeURIComponent(searchTarget)}`);
        }}
        className="flex w-full min-w-[210px] max-w-[280px] flex-col gap-2 rounded-xl border border-border/70 bg-background/70 p-2.5 text-left transition hover:bg-background/95 cursor-pointer"
        title="Presiona para buscar e ir a la conversación"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
            <User className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{contactName}</p>
            {contactPhone ? (
              <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                <Phone className="size-3 shrink-0" />
                <span>{contactPhone}</span>
              </p>
            ) : (
              <p className="truncate text-[11px] text-muted-foreground">
                Contacto compartido
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center justify-center gap-1.5 border-t border-border/60 pt-1.5 text-xs font-medium text-primary">
          <MessageSquare className="size-3.5" />
          <span>Ir a conversación</span>
        </div>
      </button>
    );
  }

  // Texto normal o fallback
  if (bodyText) {
    if (isMediaPlaceholder(bodyText)) return null;
    const formattedBody = bodyText.replace(/\\n/g, "\n");
    return <p className="whitespace-pre-wrap">{formattedBody}</p>;
  }

  if (displayCaption) {
    const formattedCaption = displayCaption.replace(/\\n/g, "\n");
    return <p className="whitespace-pre-wrap">{formattedCaption}</p>;
  }

  return (
    <div className="flex items-center gap-1.5 text-muted-foreground italic text-xs py-0.5">
      <FileText className="size-3.5" />
      <span>Archivo adjunto</span>
    </div>
  );
}
