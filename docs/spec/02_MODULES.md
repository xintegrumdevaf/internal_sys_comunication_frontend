# 02_MODULES.md

Mapeo módulo → ruta → endpoints reales, y qué pasa con cada pantalla actual.

## 1. Rutas nuevas/actualizadas

| Ruta                  | Módulo                                                                                           | Endpoints reales                                                                                                                                                                                                                                                                                                                |
| --------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/login`              | Login real (correo + contraseña)                                                                 | `POST /api/auth/login`                                                                                                                                                                                                                                                                                                          |
| `/` (dashboard)       | KPIs del agente                                                                                  | `GET /api/dashboard?userId=`                                                                                                                                                                                                                                                                                                    |
| `/bandeja`            | Bandeja unificada de conversaciones + panel de caso                                              | `GET /api/conversations`, `GET /api/conversations/counts`, `GET /api/conversations/:id/messages`, `GET /api/conversations/:id/cases`, `GET /api/conversations/:id/automation`, `POST /api/conversations/:id/reply`, `POST /api/conversations/:id/take-control`, `GET /api/cases/:id[/summary,/timeline]`, acciones de caso (§3 de `04_ASSIGNMENT_MANAGEMENT.md`) |
| `/escalaciones`       | Bandeja de escalaciones + pool de triage                                                         | `GET /api/escalations?departmentId=&status=`, `?triage=true`                                                                                                                                                                                                                                                                    |
| `/asignaciones`       | Gestión/monitoreo de carga por agente                                                            | `GET /api/conversations` + `GET /api/cases/:id` agregados client-side, `POST /api/cases/:id/assign\|reassign`                                                                                                                                                                                                                   |
| `/calidad`            | Supervisión de calidad / eficiencia de agentes humanos                                           | `GET /api/quality/agents`, `GET/POST /api/quality/reviews`, `GET /api/quality/reviews/:id`, `GET /api/quality/score-evolution`, `POST .../notes`, `PATCH .../:id` (`07_QUALITY_SUPERVISION.md`) |
| `/analytics`          | Analíticas gerenciales, casos/clientes atendidos, asistencia/sesiones y exportación Excel        | `GET /api/analytics/overview`, `GET /api/analytics/departments`, `GET /api/analytics/agents`, `GET /api/analytics/cases`, `GET /api/analytics/customers`, `GET /api/analytics/sessions`, `GET /api/analytics/export` |
| `/auditoria`          | Auditoría                                                                                        | `GET /api/audit?limit=`                                                                                                                                                                                                                                                                                                         |
| `/flujos`             | Catálogo n8n (solo `role=admin`)                                                                 | `GET/PUT/DELETE /api/admin/n8n-workflows[/:action]`                                                                                                                                                                                                                                                                             |
| `/usuarios`           | Directorio de agentes: crear/editar/desactivar/restablecer contraseña                            | `GET/POST/PUT/DELETE /api/agents`, `POST /api/agents/:id/reset-password`, `GET /api/departments`                                                                                                                                                                                                                                |
| `/chat-interno`       | Chat interno 1:1 y coaching de calidad sincronizado por backend                                  | `GET /api/internal/threads`, `POST /api/internal/threads/direct`, `GET/POST /api/internal/threads/:id/messages`, `POST /api/internal/threads/:id/read`, SSE `INTERNAL_MESSAGE_SENT`/`INTERNAL_THREAD_READ`                                                                                                                      |
| `/respuestas-rapidas` | Catálogo y configuración de respuestas rápidas (`/atajo`)                                        | `GET/POST/PUT/DELETE /api/quick-replies[/:id]`, `GET /api/quick-replies/resolve`, `POST /api/quick-replies/refine-tone` (refinamiento de tono con IA)                                                                                                                                                                           |
| `/configuracion`      | Configuración global del sistema, IA, Red MikroTik/OLT, Telegram Ops y permisos por departamento | `GET/PUT /api/admin/settings[/channels,/ai,/telegram,/access-policy]`, `GET /api/settings/access-policy`, `POST /api/admin/settings/telegram/{detect-chat,test,test-topic,send-digest,check-alerts,test-alert,set-webhook}`, `/api/admin/settings/network/*`                                                                    |

## 2. Qué pasa con cada pantalla actual

Nota: tras la reestructuración hexagonal, la lógica de cada pantalla vive en `src/modules/<feature>/` (ver `docs/FOLDER_STRUCTURE.md`); las rutas de abajo son solo la cáscara delgada que arma `<AppShell>` + el componente `ui/` del módulo.

| Pantalla actual                                                                                 | Acción                                                                                                                                                                                                            |
| ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/routes/bandeja.tsx` → `modules/conversations/ui/OperationalInbox.tsx`                      | **Reescrita** sobre el contrato real + SSE (Etapa 2/3), autocompletado `/` de respuestas rápidas, selector universal de emojis y edición de mensajes en tiempo real                                               |
| `src/routes/soporte.tsx`, `cartera.tsx`, `utga.tsx`                                             | **Eliminadas** — dependían de `PaymentCase`/`WorkOrder` (`ops-types.ts`), que no existen en el backend nuevo. Reemplazadas por `/bandeja` filtrada por departamento + `/asignaciones`                             |
| `src/routes/campanas.tsx`                                                                       | **Fuera de alcance** de esta entrega (no hay endpoint de campañas masivas en el backend nuevo); placeholder claramente marcado, no se borra la ruta para no romper navegación existente sin decisión explícita    |
| `src/routes/index.tsx` → `modules/dashboard/ui/DashboardOverview.tsx`                           | **Reescrita** sobre `DashboardDto` real (Etapa 6)                                                                                                                                                                 |
| `src/routes/auditoria.tsx` → `modules/audit/ui/AuditLogView.tsx`                                | **Adaptada** — el shape es casi idéntico (Etapa 6)                                                                                                                                                                |
| `src/routes/flujos.tsx` → `modules/admin-n8n/ui/N8nWorkflowCatalog.tsx`                         | **Reescrita** contra `/api/admin/n8n-workflows` real (Etapa 6)                                                                                                                                                    |
| `src/routes/usuarios.tsx` → `modules/identity/ui/UsersDirectoryPanel.tsx`                       | **CRUD real completo** (crear/editar/desactivar/restablecer contraseña, `06_BACKEND_GAPS.md` §1)                                                                                                                  |
| `src/routes/whatsapp.tsx` + `src/components/whatsapp/*`                                         | **Eliminadas** — sin equivalente en el backend nuevo (`/api/whatsapp/status` no existe)                                                                                                                           |
| `src/routes/chat-interno.tsx` → `modules/internal-chat/ui/InternalChatShell.tsx`                | **Migrada a backend persistente**: sincronización en tiempo real vía SSE, selector de emojis, tarjetas `QualityQuoteCard`, badges de no leídos y deep-link `?threadId=&peerId=&qualityReviewId=` desde `/calidad` |
| `src/routes/calidad.tsx` → `modules/quality/ui/...`                                             | **Nueva** — ranking + reviews + detalle con highlight (`07_QUALITY_SUPERVISION.md`) y badges de mensajes editados                                                                                                 |
| `src/routes/login.tsx`                                                                          | **Reescrita**: login real con correo + contraseña sobre `POST /api/auth/login` (`06_BACKEND_GAPS.md` §1.b)                                                                                                        |
| `src/routes/respuestas-rapidas.tsx` → `modules/quick-replies/ui/QuickRepliesManagementView.tsx` | **Nueva** — CRUD de plantillas reutilizables, refinamiento empático de tono on-demand con IA (`POST /api/quick-replies/refine-tone`) y selector universal de emojis                                               |

## 3. Navegación dinámica por departamento

`AppShell` deja de usar `SEED_DEPARTMENTS`/rutas fijas (`ti`, `soporte`, `cartera`, `traslados`, `administracion`). El bloque "Mi área" se genera desde `GET /api/departments` (seed real: `support`, `billing`, `sales`), enlazando a `/bandeja?departmentId=` filtrado. El pool de triage (`departmentId=null`) se expone como entrada adicional solo para `manager`/`admin`, enlazando a `/escalaciones?triage=true`.

## 4. Roles y accesos

| Regla                            | Backend                                                                               | Frontend                                                                                                                                                             |
| -------------------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lectura de depto `shared`        | Cualquier agente                                                                      | `canAccessDepartment` ya no depende de memberships locales — cualquier agente autenticado lee                                                                        |
| Lectura de depto `restricted`    | Solo `agent_membership`                                                               | Requiere membership (si el backend expone memberships por agente; si no, se trata como hueco — ver `06_BACKEND_GAPS.md`)                                             |
| Pool de triage                   | Solo `manager`/`admin`                                                                | Oculto para `role=agent`                                                                                                                                             |
| Admin n8n (`/flujos`)            | Solo `role=admin`                                                                     | Oculto para `agent`/`manager`                                                                                                                                        |
| Calidad (`/calidad`)             | Solo `role IN (manager, admin)`; manager acotado a sus deptos                         | Oculto para `role=agent`; empty state honesto si falta backend Etapa 10                                                                                              |
| Configuración (`/configuracion`) | `role=admin` acceso total; otros roles acotados por `GET /api/settings/access-policy` | `admin` ve las 6 pestañas y el panel de permisos por departamento; Soporte Técnico (`manager`/`agent`) ve `/configuracion` con las pestañas habilitadas por política |
| Escribir sobre un caso           | `assignedAgentId=self`, sin asignar, o `manager/admin`                                | Botones de acción deshabilitados según esta regla, nunca solo ocultos (para que el agente entienda por qué no puede actuar)                                          |

## 5. Notas de voz en la bandeja (`WhatsAppAudioPlayer.tsx`)

`MessageMediaBody` sigue resolviendo la nota contra `GET /api/media` (cookie de sesión, otro origen). Quien reproduce ese archivo es `WhatsAppAudioPlayer`, no un `<audio src={mediaUrl}>`.

**Qué se cambió (2026-11-05).** El reproductor descarga la nota con `fetch` (`credentials: "include"`, `cache: "no-store"`), construye un `Blob` con el `Content-Type` de audio (si no viene, `audio/ogg`) y asigna al elemento un `blob:` local. Se quitó `crossOrigin="use-credentials"` y `preload="metadata"` sobre la URL del API. La forma de onda se calcula con ese mismo blob, no con un segundo `fetch` a la URL. Un clic extra mientras hay un `play()` en curso ya no llama a `load()`.

**Por qué.** El API responde el archivo completo como `206 Partial Content` (`Content-Range: bytes 0-…/…`, `Content-Type: audio/ogg`) y lo marca `Cache-Control: public, max-age=31536000, immutable`. Las cabeceras CORS son correctas (`Access-Control-Allow-Credentials: true` y el origen del frontend). Chrome pide ese recurso con `Range`, guarda el 206 y, al pulsar play, reutiliza la copia cacheada. El elemento queda sin fuente válida (`NotSupportedError: The element has no supported sources`) y no vuelve a salir a la red: el clic parece muerto. Abrir la consola desactiva la caché HTTP, la misma URL se pide de nuevo, aparece el 206 en Red y ahí sí suena. El reintento anterior (`load()` y `play()` en el mismo instante) empeoraba el caso: cada clic cancelaba la recarga que todavía no tenía fuente.

**Qué no revertir.** No volver a poner `/api/media` en el `src` del `<audio>`, ni disparar un `fetch` paralelo sin cookie contra la misma URL: esa combinación es la que deja el 206 inservible en caché durante un año. El test de regresión está en `src/modules/conversations/ui/WhatsAppAudioPlayer.test.tsx`. Registro del cambio: `CHANGELOG.md` `[0.2.7]`.

## 6. Ancho de la columna de chat en la bandeja

La bandeja (`OperationalInbox`) es una grilla de 12 columnas: lista, hilo y, si está abierto, el panel de detalles (`lg:col-span-3`). El hilo pasa de `lg:col-span-8` a `lg:col-span-5`. En un portátil esa columna queda en unos 300–450px aunque la ventana siga en breakpoint `sm` o `md`.

**Qué se cambió (2026-11-05).**

- La columna del hilo es un contenedor con nombre (`@container/chat`) y, junto con la lista, el panel de detalles y el área principal de `AppShell`, usa `min-w-0` para poder encogerse a su pista. El scroll de mensajes es `overflow-x-hidden`.
- `ChatHeader` deja de decidir las etiquetas con `sm:` / `md:` (ancho de la ventana). Usa el ancho de la columna: en una columna estrecha el agente se muestra en corto, "Editar contacto" queda solo con el ícono y las acciones bajan de línea en lugar de montarse sobre el nombre.
- `ChatMessageItem`, `MessageMediaBody` y `ChatComposer` limitan burbujas, archivos, iframes y el textarea a `min-w-0` / `max-w-full`. El texto largo parte (`break-words`).
- `WhatsAppAudioPlayer` ya no reserva `min-w-[140px]` ni barras fijas de `w-[3px]`. La onda es una grilla de 34 columnas `minmax(0, 1fr)`, cada barra como máximo 3px, y el reproductor no pasa de `min(100%, 260px)`.

**Por qué.** Las etiquetas largas ("Editar contacto", "Atendido por {agente}") y el reproductor de audio imponían un ancho mínimo mayor que la columna. Los ítems de grilla y flex tienen `min-width: auto`, así que la columna crecía con ese contenido y se salía de la tarjeta: burbujas, forma de onda, el control `1x` y los avatares cruzaban el borde derecho, y el botón de editar contacto se superponía a la pastilla del agente.

**Qué no revertir.** No devolver las etiquetas de la cabecera a breakpoints de viewport (`sm:`, `md:`): el ancho que importa es el de la columna, no el de la ventana. No restaurar `min-w-[140px]` ni `w-[3px]` en la onda, ni quitar `min-w-0` de la columna del hilo. Registro del cambio: `CHANGELOG.md` `[0.2.8]`.

## 7. Scroll de la lista al entrar un chat nuevo

La columna izquierda de la bandeja es la que hace scroll (`overflow-y-auto`), no la página. Cada `MESSAGE_RECEIVED` recarga la lista y la reordena con el chat más reciente arriba.

**Qué se cambió (2026-11-05).** `usePreservedListScroll` recuerda la primera fila visible (`data-conversation-id`) y, después de la recarga, la deja en el mismo sitio. Si el agente ya estaba en el tope (`scrollTop` ≤ 8px), no se corrige nada: el chat nuevo sigue viéndose. El contenedor lleva `[overflow-anchor:none]` para que el anclaje del navegador no compita con esa corrección.

**Por qué.** Sin eso el navegador pone el scroll en 0. El hilo abierto no cambia, pero la lista vuelve al inicio y hay que buscar de nuevo la conversación en la que se estaba.

**Qué no revertir.** No quitar `data-conversation-id` de `ConversationListItem` ni el `overflow-anchor: none` del scroller. No forzar `scrollTop = 0` ni `scrollIntoView` de la fila activa en cada recarga: eso es justo el salto que se está evitando. El test está en `use-preserved-list-scroll.test.tsx`. Registro del cambio: `CHANGELOG.md` `[0.2.9]`.

## 8. Resolución de caso activo en conversaciones reabiertas (`use-operational-inbox.ts`, `OperationalInbox.tsx`, `ChatHeader.tsx`, `ConversationListItem.tsx`)

Una conversación de WhatsApp reabierta por un nuevo mensaje inbound del cliente tras haber sido resuelta o cerrada no debe heredar el caso histórico completado como si estuviera activo.

**Qué se cambió (2026-11-06).**

- En `use-operational-inbox.ts`: el selector memoizado `activeCase` ahora solo evalúa casos con estados vigentes (`WAITING_USER`, `ACTIVE`, `ESCALATED`, `HUMAN_ACTIVE`, `NEW`, `PAUSED`). Si el caso explícito o los casos asociados son terminales (`COMPLETED`, `EXPIRED`, `CANCELLED`), retorna `null` para conversaciones abiertas (`status: "open"`). Solo si la conversación está en pestañas resueltas/cerradas (`status === "resolved" || status === "closed"`), recurre al caso completado (`cases[0]`) para permitir la inspección histórica.
- En `OperationalInbox.tsx`: `assignedAgentName` restringe el uso de `lastAttendedBy` exclusivamente a conversaciones resueltas o cerradas. En conversaciones abiertas sin caso activo en curso, retorna `null`. La variable `isAutomationActive` detecta si tanto `activeCase` como `selected.activeCase` son nulos o terminales, apagando la bandera de IA para permitir escritura directa.
- En `ChatHeader.tsx`: la condición de "Atención directa" y la visibilidad del botón "Cerrar conversación" ahora contemplan casos terminales, permitiendo al asesor cerrar la conversación directamente con un clic si no requiere atención operativa.
- En `CasePanel.tsx`: al ser `activeCase = null` en conversaciones abiertas sin ticket, se activa la vista honesta ("Esta conversación no tiene un caso"), ofreciendo los botones "Derivar a un área" y "Cerrar conversación" en lugar de un bloque bloqueado de caso completado.
- En `ConversationListItem.tsx`: la etiqueta de caso vivo en la lista se condiciona estrictamente a estados no terminales (`liveCase = c.activeCase && !isTerminalCase(...)`).

**Por qué.** Al llegar un mensaje de un cliente en un chat previamente cerrado, el backend reabre la conversación (`status = "open"`). Si el mensaje entrante no dispara un nuevo ticket formal, la conversación queda abierta pero sin caso activo (`activeCaseId = null`). El fallback anterior `cases[0]` tomaba el caso cerrado previo de Aracely o de cualquier otro asesor, provocando que la cabecera y el panel derecho mostraran "Caso finalizado (Completado)" y "Atendido por {agente_anterior}", bloqueando los botones de cerrar y agendar e imposibilitando cerrar o derivar la conversación reabierta.

**Qué no revertir.** No volver a colocar `cases[0] ?? null` de forma incondicional en `use-operational-inbox.ts`. No usar `lastAttendedBy` como agente activo en conversaciones con `status === "open"`. No suprimir el botón "Cerrar" en `ChatHeader` cuando no existe un caso vivo en curso. Registro del cambio: `CHANGELOG.md` `[0.2.13]`.

## 9. Panel de Telegram Ops y modularización SRP (`TelegramSettingsCard`)

El módulo de administración de Telegram en `/configuracion` sigue separación hexagonal estricta: constantes en `domain/telegram-settings.defaults.ts`, estado y acciones API en `application/use-telegram-settings.ts`, y subcomponentes presentacionales en `ui/telegram/*`, manteniendo cada archivo bajo el límite `max-lines` (`400`) y respetando `react-refresh/only-export-components`.

**Qué no revertir.** No volver a concentrar toda la vista en `TelegramSettingsCard.tsx` ni exportar constantes/hooks desde archivos `.tsx` de UI. Mantener la barra flotante única `TelegramSaveFooter` para cambios sin guardar, la sanitización de tokens enmascarados (`•` / `*`) antes de pruebas en vivo y la actualización reactiva de `defaultChatId` cuando `test` o `send-digest` retornan `migratedToChatId`. Registro del cambio: `CHANGELOG.md` `[0.2.25]`.

## 10. Recepción y Envío Nativo de Stickers Estilo WhatsApp (`MessageMediaBody.tsx`, `ChatComposer.tsx`, `outbound-media.ts`)

**Qué se cambió (2026-11-13).**

- En `outbound-media.ts`: se agregó `sticker` a `OutboundMediaKind` y se definieron sus reglas en `OUTBOUND_MEDIA_RULES` (máx. 500 KB, formatos `webp`, `png`, `jpg`). Se implementó `convertImageToWebpSticker(file)` que rasteriza cualquier imagen adjunta a un Canvas HTML5 cuadrado de 512x512 y la exporta como WebP transparente compatible con WhatsApp Cloud API.
- En `ChatComposer.tsx` y `OperationalInbox.tsx`: se habilitó el atajo directo en el popover de adjuntos y la conversión automática al subir archivos de tipo sticker.
- En `MessageMediaBody.tsx`: los mensajes con `type === "sticker"` o `body === "[sticker]"` se renderizan como stickers limpios sin el marco rectangular de foto, con drop-shadow, escalado suave interactivo (`hover:scale-105`), click para abrir en tamaño original y fallback accesible con badge de alerta.
- En `conversation.ts`: `formatQuotedMessageSnippet` formatea mensajes citados que contengan stickers como `"💟 Sticker"`.

**Por qué.** En el soporte de telecomunicaciones e ISP, los clientes y operadores se comunican ampliamente mediante stickers para confirmar acuerdos o cerrar interacciones de forma empática. Anteriormente, estos mensajes se mostraban como cadenas crudas `[sticker]` o fallaban como imágenes rotas, y la plataforma carecía de soporte para enviarlos.

**Qué no revertir.** No quitar la conversión cliente en `convertImageToWebpSticker`; WhatsApp Cloud API rechaza envíos de stickers que no sean WebP exacto de 512x512. No forzar un fondo rectangular blanco a los stickers en la burbuja. Registro del cambio: `CHANGELOG.md` `[0.2.27]`.

## 11. Detección de Enlaces y Botón Directo para Google Maps (`LinkifiedText.tsx`, `MessageMediaBody.tsx`)

**Qué se cambió (2026-11-13).**

- Creación de `LinkifiedText.tsx`: componente que tokeniza texto plano mediante `URL_REGEX`, convirtiendo enlaces `http://`, `https://` y `www.` en etiquetas `<a>` accesibles y seguras (`rel="noopener noreferrer"`, `target="_blank"`).
- Detección especializada de Google Maps y Waze (`isGoogleMapsUrl`), reconociendo URLs completas, enlaces acortados (`maps.app.goo.gl`, `goo.gl/maps`) y coordenadas GPS.
- Si el texto contiene enlaces de mapas, renderiza un botón interactivo _"Abrir ubicación en Google Maps"_ con iconos `MapPin` y `ExternalLink`, permitiendo acceso inmediato sin copiar texto.
- Integrado universalmente en `MessageMediaBody.tsx` en el cuerpo de texto, respuestas interactivas y subtítulos de imágenes, videos y audios.

**Por qué.** Cuando los suscriptores enviaban su ubicación para revisiones técnicas o instalaciones mediante enlaces de Google Maps o WhatsApp, los asesores debían seleccionar y copiar manualmente URLs largas para pegarlas en otra ventana del navegador.

**Qué no revertir.** No reemplazar `LinkifiedText` con `dangerouslySetInnerHTML` para parsear enlaces (riesgo XSS). Mantener siempre `target="_blank"` y `rel="noopener noreferrer"`. Registro del cambio: `CHANGELOG.md` `[0.2.27]`.

## 12. Pausa Operativa de Cronómetro de SLA en Casos Pendientes y Agendados (`sla-config.ts`, `OperationalInbox.tsx`)

**Qué se cambió (2026-11-13).**

- En `sla-config.ts`: se añadió el estado `"paused"` e indicador booleano `isPaused: true` a `calculateConversationSla`.
- Se evalúan las siguientes condiciones de pausa estándar ITIL Service Desk:
  1. La conversación está en estado `"pending"` (esperando respuesta o acción del cliente).
  2. El caso activo tiene estado `"WAITING_USER"` o `"PAUSED"`.
  3. El caso tiene un agendamiento técnico o llamada futura (`scheduledAt > Date.now()`).
- Al estar pausado, `minutesWaiting` se fija en 0, no se contabiliza como incumplido (`isBreached: false`) y muestra la etiqueta _"En espera"_.
- En `OperationalInbox.tsx`: el filtro de la pestaña _"Desatendidas"_ (`unattended`) y el contador numérico de cola excluyen explícitamente los casos con SLA pausado.

**Por qué.** El reloj de SLA penalizaba injustamente a los asesores cuando un suscriptor no respondía en días o cuando un caso de soporte se agendaba formalmente para una visita técnica en fecha posterior, generando alertas falsas de SLA vencido y distorsionando las estadísticas gerenciales de tiempo de atención.

**Qué no revertir.** No eliminar la verificación `!calculateConversationSla(c, slaConfig).isPaused` en el filtro de casos desatendidos. Registro del cambio: `CHANGELOG.md` `[0.2.27]`.

## 13. Alertas en Tiempo Real de SLA Sin Asignar y Botón 'Atender yo' (`use-realtime.tsx`, `NotificationBell.tsx`, `ChatHeader.tsx`, `OperationalInbox.tsx`)

**Qué se cambió (2026-11-13).**

- En `realtime-event.ts`, `realtime.gateway.ts` y `use-realtime.tsx`: soporte para el evento SSE `UNASSIGNED_SLA_BREACH`, que notifica cuando un caso escalado a cola humana supera el tiempo de espera sin ser atendido.
- Disparo de sonido de alerta, notificación nativa del navegador (`Notification`) con redirección a `/bandeja?conversationId=` y badge en rojo de alta prioridad en `NotificationBell.tsx` con los minutos de retraso.
- En `OperationalInbox.tsx`: banner animado persistente en el tope de la bandeja cuando hay casos en espera en la cola humana sin asignar.
- En `ChatHeader.tsx`: botón _"Atender yo"_ (`onClaim`) con estado visual destacado en ámbar/naranja para que cualquier asesor disponible tome el caso con un clic.

**Por qué.** Casos escalados por fallas críticas de red o solicitudes comerciales quedaban desatendidos en la cola si ningún supervisor los asignaba manualmente, incrementando el tiempo de abandono del cliente.

**Qué no revertir.** No suprimir el control `isConversationHumanUnassigned` que evita alertar sobre casos cerrados o en automatización activa del bot de IA. Registro del cambio: `CHANGELOG.md` `[0.2.27]`.

## 14. Diagnóstico Preciso de Errores de Entrega y Ventana de Atención (`customer-service-window.ts`, `delivery-error.ts`)

**Qué se cambió (2026-11-13).**

- En `customer-service-window.ts`:
  - Se refinó la función `isWhatsAppSessionWindowError(errorMessage)`. Anteriormente, evaluaba si la cadena contenía simplemente `"template"` o `"plantilla"`. Se restringió para exigir que `"template"` o `"plantilla"` esté acompañado de términos contextuales de expiración o ciclo de vida de sesión (`"24"`, `"window"`, `"ventana"`, `"expire"`, `"expir"`, `"reopen"`, `"reabrir"`, `"re-engage"`).
- En `delivery-error.ts`:
  - En `formatDeliveryError(errorMessage)`, se incorporó detección dedicada para errores de tipo `TEMPLATE_REQUIRED` y `"must start with an approved template"`.
  - Retorna `is24h: false`, indicador corto `"Plantilla requerida"` y detalle descriptivo que aclara la necesidad de iniciar con una plantilla oficial aprobada o revisar la indexación de la conversación en Zernio.
- En pruebas unitarias:
  - Adición de suite de validación `delivery-error.test.ts` y ampliación de `customer-service-window.test.ts` cubriendo ambos escenarios.

**Por qué.**
Al iniciar conversaciones salientes hacia números nuevos o clientes que no han iniciado chat previamente, la API de WhatsApp Cloud rechaza los mensajes de texto libre con el código de error `TEMPLATE_REQUIRED` ("WhatsApp messages to this user must start with an approved template"). Como la lógica anterior consideraba cualquier mención a "template" como el error 131047 (ventana de 24 horas expirada), el asesor recibía una alerta confusa indicando "Han pasado más de 24 horas desde el último mensaje del cliente", lo cual era falso para contactos que nunca habían escrito antes.

**Qué no revertir.**
No volver a usar coincidencias abiertas sobre la palabra aislada `"template"` o `"plantilla"` en `isWhatsAppSessionWindowError` sin validar la presencia de términos de ventana temporal. No marcar `is24h: true` en errores de `TEMPLATE_REQUIRED`. Registro del cambio: `CHANGELOG.md` `[0.2.27]`.

## 15. Estabilización de Pipeline CI/CD y Limpieza de Dependencias de Auditoría (`delivery-error.test.ts`, `AuditLogView.tsx`)

**Qué se cambió (2026-11-13).**

- En `delivery-error.test.ts`:
  - Se normalizó el fin de línea (EOF) del archivo de pruebas eliminando un salto de línea adicional que provocaba la falla de la regla `prettier/prettier` en el runner Ubuntu de GitHub Actions (`Delete ⏎`).
- En `AuditLogView.tsx`:
  - Se removieron 8 importaciones en desuso (`Lock`, `KeyRound`, `Layers`, `Filter`, `Bot`, `Laptop`, `useMemo`, `auditCategoryLabel`), dejando la vista de bitácora de auditoría sin advertencias de variables huérfanas en ESLint.

**Por qué.**
El pipeline de integración continua (`deploy.yml`) ejecuta `pnpm lint` con tolerancia cero a errores de formato de Prettier. Un salto de línea extra interrumpió el proceso de despliegue automatizado hacia Coolify. La depuración de imports huérfanos elimina el ruido en las inspecciones de código y asegura consistencia con el estándar de calidad del repositorio.

**Qué no revertir.**
Mantener la estructura formateada con `prettier --write` y evitar introducir saltos de línea dobles al final de los archivos `.ts` y `.tsx`. Registro del cambio: `CHANGELOG.md` `[0.2.27]`.

## 16. Optimización y Rediseño Compacto del Botón de Sincronización WhatsApp (`ZernioSyncControl.tsx`)

**Qué se cambió (2026-11-16).**

- En `ZernioSyncControl.tsx`:
  - Se redujo la etiqueta por defecto de `"Sincronizar Mensajes Anteriores de WhatsApp"` (43 caracteres) a `"Sincronizar WhatsApp"` en pantallas medianas/grandes y `"Sinc. WhatsApp"` en pantallas pequeñas (`sm:hidden`).
  - Se disminuyó la escala del botón a píldora compacta: `px-2.5 py-1 text-[11px] font-semibold rounded-full shrink-0`, alineándose simétricamente con el botón contiguo de _Alertas SLA_ (`px-2.5 py-1 rounded-full text-[11px] font-bold`).
  - Se compactaron los estados dinámicos de ejecución (`isRunning`), finalización con badge de mensajes importados (`isCompleted`) y fallo con botón de reintento (`isFailed`) a la misma escala de píldora para preservar el balance visual de la barra de filtros en `OperationalInbox.tsx`.
  - Se actualizaron las pruebas unitarias en `ZernioSyncControl.test.tsx` garantizando 100% de cobertura y validación sin regresiones.

**Por qué.**
El botón previo consumía más de 330 px en horizontal y duplicaba el ancho de los selectores de Área y Agente, desbordando los controles de filtro de la bandeja operativa en resoluciones comunes de pantallas de laptop y monitores de asesores.

**Qué no revertir.**
No volver a colocar texto sobredimensionado de más de 30 caracteres en la barra de herramientas superior de la bandeja. Mantener la clase `shrink-0` y el formato píldora (`rounded-full`) para coherencia con los badges del sistema. Registro del cambio: `CHANGELOG.md` `[0.2.28]`.

## 17. Filtro Estricto de Turno Activo y Multidepartamento en Transferencia de Casos (`CasePanel.tsx`, `audit-event.ts`, `AuditLogView.tsx`)

**Qué se cambió (2026-11-16).**

- En `CasePanel.tsx`:
  - Se añadió la verificación obligatoria `autoAssignEnabled === true` en las opciones de transferencia manual de casos, excluyendo asesores que se encuentren con el turno cerrado (Switch OFF).
  - Soporte integral de multidepartamento: se valida la pertenencia tanto por `primaryDepartmentId` como por `departmentIds`, además de confirmar que el departamento objetivo esté contenido en `activeDepartmentIds` si el agente tiene turnos departamentales asignados.
  - Limpieza de dependencias y ESLint: se unificaron las importaciones desde `@/modules/cases/domain/case` y se eliminaron identificadores y variables huérfanas (`Calendar`, `HelpCircle`, `isSupportCase` en `CustomerInfoCard`).
- En `audit-event.ts` y `AuditLogView.tsx`:
  - Se adaptó `auditActionLabel` para leer el estado del switch desde `metadata` (`metadata.switch` / `metadata.currentAutoAssign`), mostrando descripciones claras de `"Turno activado"` y `"Turno cerrado"`.
  - Se incorporaron micro-badges gráficos de estado (`ON` en verde esmeralda y `OFF` en ámbar) en la bitácora de auditoría.
  - Se corrigió el descuadre visual entre los encabezados `<th>` y los registros `<td>` reestructurando la tabla con maquetación semántica nativa (celda individual por columna en lugar de un contenedor flexbox dentro de un único `colSpan={7}`), fijando anchos proporcionales (`min-w-[950px]`, `min-w-[220px]` para Acción) para que los títulos y las acciones calcen perfectamente sin desplazamientos.
- En pruebas unitarias:
  - Adición de suite de validación en `CasePanel.test.tsx` verificando el filtrado por turno abierto y departamento.

**Por qué.**
Evita que un caso sea transferido por error a un asesor que no se encuentra laborando o que pertenece a otra área técnica, previniendo el abandono involuntario de clientes escalados. Asimismo, elimina el descuadre visual en la bitácora de auditoría asegurando que cada columna de datos se alinee verticalmente con su título de cabecera.

**Qué no revertir.**
No remover el filtro `if (!a.autoAssignEnabled) return false;` en el `<select>` de agentes de `CasePanel.tsx`. No volver a usar un único `<td colSpan={7}><div className="flex justify-between">` en `AuditLogView.tsx`. Registro del cambio: `CHANGELOG.md` `[0.2.28]`.

## 18. Normalización Forense de Rangos de Fecha y Resiliencia en Auditoría (`AuditLogView.tsx`, `audit-event.ts`, `AuditLogView.test.tsx`)

**Qué se cambió (2026-11-16).**

- En `src/modules/audit/domain/audit-event.ts`:
  - Se implementaron las funciones utilitarias `toIsoStart(dateYmd)` (medianoche local `00:00:00.000` en ISO-8601 UTC) y `toIsoEnd(dateYmd)` (final del día local `23:59:59.999` en ISO-8601 UTC).
  - Se incorporó el normalizador de dominio `resolveAuditDateRange(fromYmd, toYmd)`. Si el usuario ingresa solo `from`, se resuelve `to` al final del día actual (o del día seleccionado si es fecha futura); si ingresa solo `to`, se fija `from` en el inicio de época (`1970-01-01T00:00:00.000Z`). De esta manera, el backend nunca recibe valores `undefined` o formatos incompatibles que desaten excepciones `RangeError: Invalid time value` o `HTTP 500: Error interno inesperado`.
- En `src/modules/audit/ui/AuditLogView.tsx`:
  - **Desacoplamiento de `useEffect`**: Se removieron `fromDate` y `toDate` de las dependencias de `useEffect`. Los cambios en los inputs de fecha no disparan llamadas inmediatas a la API antes de que el usuario haya terminado de definir el rango. El filtrado por fecha se activa explícitamente mediante el botón `[ FILTRAR ]` o presionando la tecla Enter en el formulario.
  - **Validación Lógica de Rango**: Se añadió verificación previa que valida que `fromDate <= toDate`. Si el rango es inconsistente, se notifica al usuario con un toast de error descriptivo (`"La fecha 'Desde' no puede ser posterior a 'Hasta'"`) y se aborta la consulta a la red.
  - **Aislamiento con `Promise.allSettled`**: Se sustituyó `Promise.all` por `Promise.allSettled` para cargar concurrentemente los eventos y las métricas KPI (`auditApi.getStats`). Un eventual fallo en el endpoint de estadísticas no interrumpe ni bloquea la renderización de la tabla de eventos de auditoría.
  - **Visualización Explícita de Fecha Calendario (`DD/MM/AAAA`)**: La celda de la columna _Fecha y Hora_ se rediseñó para mostrar la fecha de calendario exacta en formato numérico (`DD/MM/AAAA`, ej. `02/11/2026`) en la primera línea en negrita, seguida de la hora exacta y delta relativo (`10:39:40 · 14d`) en la segunda línea, eliminando la ambigüedad de mostrar únicamente "14d" o "1m". Adicionalmente, se incluyó el atributo `title` nativo con la marca de tiempo completa al pasar el cursor y se agregó la fecha exacta en el panel de detalle expandido.
  - **Botón de Limpieza Rápida**: Se agregó un botón interactivo `[ Limpiar ]` con icono `X` que se muestra únicamente cuando hay al menos una fecha seleccionada. Al hacer clic, restablece los campos y ejecuta una consulta limpia sin fechas de forma inmediata.
- En pruebas unitarias:
  - Adición de 6 tests de dominio en `audit-event.test.ts` que validan `toIsoStart`, `toIsoEnd` y `resolveAuditDateRange`.
  - Creación de la suite `AuditLogView.test.tsx` con 5 pruebas unitarias verificando el renderizado de filtros, la ausencia de peticiones tempranas en cambios de fecha, la conversión a ISO al enviar, la validación `Desde <= Hasta`, y la limpieza reactiva de filtros.

**Por qué.**
Previene que seleccionar una fecha en `Desde:` sin haber seleccionado aún `Hasta:` provoque un error fatal HTTP 500 (`Error interno inesperado`) en pantalla. Asegura que los rangos enviados hacia el backend cumplan estrictamente la especificación ISO-8601 con límites de hora bien formados, proporcionando una experiencia de consulta forense estable y controlada.

**Qué no revertir.**
No volver a colocar `fromDate` ni `toDate` como dependencias del `useEffect` de carga inicial en `AuditLogView.tsx`. Mantener la llamada a `resolveAuditDateRange` antes de enviar parámetros a `auditApi.listEvents` y `auditApi.getStats`. Registro del cambio: `CHANGELOG.md` `[0.2.28]`.

## 19. Migración a Resolución Nativa de Rutas TypeScript en Vite (`vite.config.ts`, `vitest.config.ts`, `package.json`)

**Qué se cambió (2026-11-18).**

- En `vite.config.ts` y `vitest.config.ts`:
  - Se eliminó la importación y uso del plugin externo `vite-tsconfig-paths`.
  - Se activó la opción nativa `resolve: { tsconfigPaths: true }`.
  - Se desinstaló la dependencia `vite-tsconfig-paths` de `devDependencies` en `package.json`.
- En `CasePanel.tsx` y `OperationalInbox.tsx`:
  - Se desestructuraron y propagaron las propiedades `currentUserDepartmentId` y `currentDepartmentIds` para evaluar correctamente la pertenencia departamental del usuario en la transferencia de casos.
  - Se actualizó `CasePanel.test.tsx` con el mock de `useSession` y la validación de visibilidad de agentes según pertenencia de área.

**Por qué.**
Vite 6+ / 8+ soporta la resolución de alias y rutas de `tsconfig.json` de forma nativa e integrada en su núcleo. Retirar el plugin externo previene avisos de deprecación en la consola (`The plugin "vite-tsconfig-paths" is detected...`) y aligera la cadena de compilación.

**Qué no revertir.**
Mantener `resolve.tsconfigPaths: true` en `vite.config.ts` y `vitest.config.ts`. No reinstalar `vite-tsconfig-paths`. Registro del cambio: `CHANGELOG.md` `[0.2.29]`.

## 20. Diagnóstico y Corrección de Políticas CORS y Depuración de ESLint (`cors.middleware.ts`, `use-operational-inbox.ts`, `CaseSummaryDialog.tsx`, `CompleteCaseModal.tsx`, `CampaignLaunchModal.tsx`)

**Qué se cambió (2026-11-18).**

- En `internal_sys_comunication_backend/src/shared/http/middlewares/cors.middleware.ts`:
  - Se corrigió el middleware de CORS para asegurar que en solicitudes con `credentials: 'include'` y preflights `OPTIONS`, se refleje de manera reactiva el `Origin` entrante (`req.header("origin")` o `req.headers.origin`) fijando el encabezado mandatorio `Access-Control-Allow-Credentials: true`.
  - Se autorizaron los encabezados requeridos para el transporte de cookies y autorización (`Content-Type, Authorization, x-agent-id, x-correlation-id, Cookie, Set-Cookie`) y se fijó `Access-Control-Max-Age: 86400` para reducir preflights redundantes.
- En `internal_sys_comunication_frontend`:
  - `use-operational-inbox.ts`: Se removió el tipo huerfano `AutomationStateDto` y se agregaron las dependencias `session?.role` y `session?.departmentIds` a las dependencias de `useCallback` en `reload`.
  - `CompleteCaseModal.tsx`: Se depuraron importaciones de iconos `UserX` y `AlertCircle` no utilizados.
  - `CaseSummaryDialog.tsx`: Se unificó la importación duplicada de `@/modules/cases/domain/case`.
  - `conversation.test.ts`: Se retiró `normalizeSearchQuery` de las importaciones de Vitest.
  - `CampaignLaunchModal.tsx`: Se combinaron las importaciones duplicadas de `../domain/template` y se renombró el estado sin lectura a `_csvContent`.

**Por qué.**
Evita el bloqueo de CORS al autenticarse o consultar departamentos desde el frontend hacia el backend cuando se usan cookies de sesión httpOnly (`credentials: 'include'`). Asimismo, garantiza cumplimiento estricto de reglas de calidad de código de ESLint con 0 errores y 0 fallos de tipado en TypeScript.

**Qué no revertir.**
No condicionar `Access-Control-Allow-Credentials` a un set incompleto en peticiones preflight válidas en entornos de desarrollo local. Registro del cambio: `CHANGELOG.md` `[0.2.31]`.

## 21. Reapertura y Derivación de Conversaciones Resueltas/Cerradas (`CasePanel.tsx`, `OperationalInbox.tsx`, `use-operational-inbox.ts`, `conversation.gateway.ts`)

**Qué se cambió (2026-12-01).**

- En `OperationalInbox.tsx`: se amplió la prop `onDeriveConversation` (escritorio y móvil) para activarse tanto cuando no existe `activeCase` como cuando el último caso está en estado terminal (`COMPLETED`, `EXPIRED`, `CANCELLED`), pasando `conversationStatus={selected?.status}` a `CasePanel`.
- En `CasePanel.tsx`: se añadió el botón _"Reabrir y derivar a un área"_ con selector de área destino (preseleccionando el área del caso anterior si existe) y campo de motivo de reapertura, disponible en conversaciones sin caso y en casos finalizados.
- En `conversation.gateway.ts` y `use-operational-inbox.ts`: se añadió `reopened?: boolean` a la respuesta de `deriveConversation`, se muestra toast específico de reapertura y se actualiza optimistamente la conversación a `status: "open"` con el nuevo `activeCaseId`.

**Por qué.**
En operación diaria, clientes con conversaciones ya resueltas o cerradas vuelven a enviar comprobantes o requieren seguimiento en otra área; antes el operador no tenía forma directa desde el panel de caso de reabrir y derivar la conversación en una sola acción.

**Qué no revertir.**
No limitar `onDeriveConversation` únicamente a `!activeCase && (status === "open" || status === "pending")` ni eliminar la actualización optimista de `status: "open"` y `activeCaseId` en `use-operational-inbox.ts`. Registro del cambio: `CHANGELOG.md` `[Unreleased]`.

## 22. Detección Estricta de Ubicaciones GPS en Mensajes de Chat (`MessageMediaBody.tsx`, `MessageMediaBody.test.tsx`)

**Qué se cambió (2026-12-01).**

- En `MessageMediaBody.tsx`: se endureció la condición `isLocation` para aceptar únicamente mensajes `type === "location"`, coordenadas GPS reales con al menos 3 decimales dentro de rangos geográficos válidos (`|lat| <= 90`, `|lng| <= 180`), o mensajes de cliente cuyo texto recortado sea exactamente un placeholder de ubicación (`"📍 Location"`, `"location"`, `"ubicación"`, `"[location]"`).
- En `MessageMediaBody.test.tsx`: se añadieron 3 pruebas de regresión cubriendo texto libre con la palabra `"ubicación"`, pines GPS reales y el placeholder exacto `"📍 Location"`.

**Por qué.**
La expresión regular previa (`/location|ubicaci[oó]n|📍/i`) detectaba cualquier mensaje de texto normal donde el cliente escribiera la palabra `"ubicación"` (p. ej., pidiendo la dirección de la oficina para entregar un router) y lo reemplazaba por la tarjeta _"Ubicación compartida"_, ocultando por completo el mensaje real del cliente.

**Qué no revertir.**
No volver a evaluar la palabra `"ubicación"` o `"location"` como subcadena libre dentro de `message.body` para decidir si renderizar la tarjeta de mapa. Registro del cambio: `CHANGELOG.md` `[Unreleased]`.

## 23. Ajustes Responsivos de UI en Dashboard y Bandeja Operativa (`DashboardOverview.tsx`, `InboxStatusTabs.tsx`, `OperationalInbox.tsx`, `ZernioSyncControl.tsx`, `TeamCapacityStrip.tsx`, `AgentCapacityMeter.tsx`)

**Qué se cambió (2026-12-01).**

- **Header del Dashboard (`DashboardOverview.tsx`)**: se cambió el `<section>` del _Centro de Mando Operativo_ a `flex flex-wrap items-center justify-between gap-4`, se agregó `min-w-0 max-w-full flex-1 basis-[410px]` al bloque del título y se removió `shrink-0` del contenedor de botones (manteniendo `flex-wrap max-w-full` y `whitespace-nowrap` en cada botón).
- **Barra de filtros de Bandeja (`InboxStatusTabs.tsx`, `OperationalInbox.tsx`, `ZernioSyncControl.tsx`, `TeamCapacityStrip.tsx`)**: se compactaron los paddings, gaps y badges (`tabular-nums`) de las 6 pestañas de estado, los anchos mínimos de los selectores de `Área`/`Agente` (mostrando los prefijos de texto desde `2xl` con `aria-label`/`title`), el botón `Alertas SLA` y el botón de sincronización (`Sincronizar` debajo de `1680px`, `Sincronizar WhatsApp` en pantallas anchas), junto con la franja inferior `TeamCapacityStrip` (`Equipo:`).
- **Cupo activo inline (`AgentCapacityMeter.tsx`, `AgentCapacityMeter.test.tsx`, `OperationalInbox.tsx`)**: se eliminó el anillo circular SVG redundante y la franja separada debajo del encabezado de la lista; `AgentCapacityMeter` se integró directamente junto a `N conversación(es)` como una píldora compacta con una única barra de progreso (`role="progressbar"`) y el contador `ocupados/tope`, conservando el desglose completo (área, cupos libres y multi-departamento) en el tooltip.
- **Calidad (`quality.gateway.test.ts`)**: se eliminó la prueba obsoleta `mock-chat-largo-scroll` tras haberse removido los mocks en runtime del gateway (`a187ea6`).

**Por qué.**

1. En el Dashboard con sidebar abierto (`1024px`–`1279px`), el `shrink-0` en el bloque de 3 botones provocaba que el botón `IR A BANDEJA` sobresaliera fuera de la tarjeta y partiera el título en varias líneas.
2. En producción, al haber contadores de 2 a 4 dígitos en todas las pestañas (`47`, `8`, `26`, `27`, `2997`, `624`), los filtros saltaban a una segunda línea y, combinados con la nueva sección inferior de `Equipo:`, ocupaban 3 filas verticales sobre la bandeja.
3. El medidor de cupo activo previo duplicaba visualmente el indicador (anillo + barra) y ocupaba un bloque extra encima del buscador de conversaciones.

**Qué no revertir.**
No reintroducir `shrink-0` en el contenedor de botones del header de `DashboardOverview.tsx`. No ampliar de nuevo los paddings de `InboxStatusTabs` sin verificar que las 6 pestañas con contadores de 4 dígitos y los filtros permanezcan en una sola línea. No volver a separar `AgentCapacityMeter` en una fila aparte ni duplicar el anillo circular junto a la barra. Registro del cambio: `CHANGELOG.md` `[Unreleased]`.

## 24. Carga Resiliente por Estado, Scroll Infinito y Tarjetas de Contacto en Bandeja (`use-operational-inbox.ts`, `OperationalInbox.tsx`, `conversation.gateway.ts`, `conversation.ts`, `MessageMediaBody.tsx`, `ChatHeader.tsx`)

**Qué se cambió (2026-12-05).**

- **Carga paralela por estado y paginación incremental (`use-operational-inbox.ts`, `conversation.gateway.ts`, `OperationalInbox.tsx`)**:
  - `listConversations` acepta `limit` y `offset` junto con `{ signal, background }`.
  - Cuando `options.status === "all"`, `reload()` solicita en paralelo `open` (hasta 300), `pending` (hasta 200), `resolved` (`resolvedLimitRef`, default 40) y `closed` (`closedLimitRef`, default 20), deduplica por `id`, preserva `AbortController` para descartar respuestas obsoletas y mantiene los límites cargados durante refrescos silenciosos (reiniciándolos solo cuando cambian los filtros).
  - `loadMore(targetStatus)` pagina incrementalmente por estado (en bloques de 40 hasta un tope de 500) y se dispara desde el `onScroll` de la lista de conversaciones en `OperationalInbox.tsx` junto a `usePreservedListScroll`.
- **Tarjetas de contacto compartido y botón contextual de contacto (`conversation.ts`, `MessageMediaBody.tsx`, `ChatHeader.tsx`)**:
  - `MessageType` incluye `"contact"` y `"contacts"`. `MessageMediaBody` renderiza una tarjeta clicable con nombre, teléfono y botón _"Ir a conversación"_ (`/bandeja?search=...`) para mensajes de tipo contacto o con prefijo `👤 `.
  - `ChatHeader` alterna la etiqueta del botón entre _"Editar contacto"_ y _"Crear contacto"_ según exista `selectedCustomer`.

**Por qué.**
En modo `status: "all"`, una sola consulta paginada de 40 conversaciones mezcladas desplazaba chats `open` o `pending` y perdía las páginas cargadas al dispararse un refresco silencioso SSE/polling. Además, los contactos compartidos por WhatsApp se mostraban como texto plano sin acceso rápido al chat del contacto.

**Qué no revertir.**
No volver a cargar `status: "all"` con un único bloque global de 40 conversaciones sin separar `open`/`pending` de `resolved`/`closed`, ni eliminar el paso de `{ signal: controller.signal }` en las llamadas paralelas de `reload()`. Registro del cambio: `CHANGELOG.md` `[Unreleased]`.

## 25. Permisos de Configuración por Departamento (`settings.api.ts`, `SettingsView.tsx`, `access-control.ts`, `session.ts`, `access-control.test.ts`)

**Qué se cambió (2026-12-05).**

- **`settings.api.ts`**: se agregaron `getAccessPolicy` (`GET /api/settings/access-policy`), `listDepartments` (`GET /api/departments`) y `updateAccessPolicy` (`PUT /api/admin/settings/access-policy`), conservando intactos los endpoints de Telegram Ops y Sesión.
- **`SettingsView.tsx`**: los administradores conservan acceso total a las 6 pestañas (`channels`, `ai`, `network`, `coverage`, `telegram`, `session`) y ven el panel _"Permisos de Configuración por Departamento"_ para asignar qué departamentos acceden a cada panel configurable (`network`, `coverage`, `channels`, `ai`). Los roles no-admin cargan `getAccessPolicy()` para mostrar únicamente las pestañas autorizadas y omiten las tarjetas de resumen exclusivas de admin.
- **`session.ts`, `access-control.ts`, `access-control.test.ts`**: `isSupportManager` contempla `manager` y `agent` del departamento de Soporte Técnico, y `modulesForSession` expone `/configuracion` para dichos usuarios, cubierto por pruebas unitarias diferenciando agentes generales vs. Soporte Técnico.

**Por qué.**
Permitir que el administrador delegue de forma granular qué departamentos pueden ver y operar paneles técnicos de `/configuracion` (como Routers/OLTs o Cobertura KML) sin otorgar rol `admin` completo ni romper el acceso del personal de Soporte Técnico.

**Qué no revertir.**
Para `role === "admin"`, `allowedTabs` debe mantener siempre las 6 pestañas disponibles incluso si `getAccessPolicy()` falla o devuelve solo las 4 pestañas configurables, y las llamadas auxiliares de política/departamentos en admin no deben bloquear el render inicial de `getSettings()`/`getSetupStatus()`. Registro del cambio: `CHANGELOG.md` `[Unreleased]`.

## 26. Contadores Reales y Recarga Paginada Sin Tope de 500 en Bandeja (`OperationalInbox.tsx`, `use-operational-inbox.ts`)

**Qué se cambió (2026-12-23).**

- **`OperationalInbox.tsx`**: se consumió `statusCounts` (obtenido de `GET /api/conversations/counts`) desde `useOperationalInbox` para calcular `openCount`, `pendingCount`, `resolvedCount` y `closedCount` usando `Math.max(loaded, statusCounts[...])`. Además, cuando no hay filtros locales activos (`search`, `slaAlertsOnly`, `agentFilter === "unassigned"`) y el total del servidor supera los ítems cargados, el encabezado de la lista muestra `X de Y conversaciones`.
- **`use-operational-inbox.ts`**: en `reload()` (modo `status: "all"`), las recargas de `resolved` y `closed` se ejecutan mediante `listPaged` en bloques de hasta `200` registros (`offset: 0, 200, 400...`) cuando `resolvedLimitRef` o `closedLimitRef` superan `200` (complementando la eliminación previa del `Math.min(500, ...)` en `loadMore`).

**Por qué.**
Las pestañas (`Resueltas`, `Cerradas`, etc.) y el contador de la lista seguían contando únicamente las conversaciones cargadas en memoria en lugar de los totales reales del servidor; además, al hacer scroll más allá de 500 chats, una recarga silenciosa en una sola petición (`limit > 200/500`) podía ser truncada por un tope por petición en el backend y apagar `hasMore`.

**Qué no revertir.**
No volver a calcular `resolvedCount`/`closedCount` ignorando `statusCounts`, ni reintroducir topes fijos (`Math.min(500, ...)`) ni recargas monolíticas de `resolved`/`closed` con `limit > 200` en una sola petición. Registro del cambio: `CHANGELOG.md` `[Unreleased]`.

## 27. Atribución Correcta de Mensajes de Campaña o Sin Agente (`ChatMessageItem.tsx`)

**Qué se cambió (2026-12-24).**

- **`ChatMessageItem.tsx`**: se actualizó el cálculo de `messageAgentName` para mostrar `"Campaña Masiva"` cuando `isAutomatedCampaign` es verdadero y resolver el nombre del asesor únicamente cuando `hasHumanAgent` es verdadero (`agentId` o `agentName` explícito en el mensaje), eliminando el fallback a `assignedAgentName` (mostrando `"Agente"` cuando no hay remitente humano identificado).

**Por qué.**
El fallback a `assignedAgentName` provocaba que mensajes salientes de campañas masivas o mensajes sin `agentId`/`agentName` heredaran el nombre del último asesor que atendió o cerró un caso en la conversación.

**Qué no revertir.**
No volver a usar `assignedAgentName` como fallback para `messageAgentName` cuando `!hasHumanAgent` o `isAutomatedCampaign` sea verdadero. Registro del cambio: `CHANGELOG.md` `[Unreleased]`.
