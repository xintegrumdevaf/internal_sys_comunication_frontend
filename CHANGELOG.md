# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

### Fixed & Improved
- **Botón directo para reanalizar fallidos en Calidad (`QualityBoard.tsx`, `use-quality-board.ts`, `quality.gateway.ts`)**:
  - Agregado el botón **Reanalizar fallidos (N)** directamente dentro del banner de alerta de análisis fallidos, conectado a `POST /api/quality/reanalyze-all` con `onlyFailed: true` para reprocesarlos al instante sin afectar los chats ya evaluados.
- **Calidad: espaciado inferior y guía clara de reanálisis por período (`QualityBoard.tsx`, `QualityFiltersBar.tsx`)**:
  - Agregado `pb-8` al contenedor principal de `QualityBoard` para evitar que la paginación quede pegada al borde inferior.
  - Agregada guía explícita y tooltips en `QualityFiltersBar` detallando qué abarca **Reanalizar período** (rango `Desde`–`Hasta`, filtros de agente/área y estados `ready`, `reviewed` y `failed`) y cómo reintentar análisis fallidos o incompletos (**Reintentar** por fila o **Analizar chats recientes**).

### Added & Changed

- **Indicador global de conectividad de IA en la cabecera (`AiStatusPill.tsx`, `AppShell.tsx`, `settings.api.ts`)**:
  - Agregado `AiStatusPill` (con `TooltipProvider`) junto al indicador `En vivo` en la barra superior de `AppShell`, visible para todos los roles (`admin`, `manager`, `agent`), mostrando en tiempo real si la IA está conectada, sin conexión o sin configurar (con tooltip de proveedor, modelo y latencia, y acceso directo a `/configuracion?tab=ai` para perfiles con permiso).
- **Guardia de sesión en Configuración (`SettingsView.tsx`)**:
  - Evitada la carga de `SettingsView` antes de resolver `session?.id` y suprimidos toasts duplicados de *"Debes iniciar sesion"* en respuestas `401`/`403`.

- **Filtro por rango de fechas en Bandeja de Conversaciones (`OperationalInbox.tsx`, `use-operational-inbox.ts`, `conversation.gateway.ts`)**:
  - Agregado selector de fechas (`Todas las fechas`, `Hoy`, `Últimos 7 días`, `Últimos 30 días` y `Rango personalizado` Desde/Hasta) conectado a `from`/`to` en `listConversations` y `getConversationCounts` para consultar chats históricos y sus conteos reales por período.

- **Rediseño de AI Gateway Console, Canales de Mensajería, Persistencia de Asistente IA y Contraste de Cupo (`AISettingsCard.tsx`, `WhatsAppChannelsCard.tsx`, `SettingsView.tsx`, `settings.types.ts`, `QualityCopilotPanel.tsx`, `AgentCapacityMeter.tsx`)**:
  - *AI Gateway Console (`AISettingsCard.tsx`, `SettingsView.tsx`, `settings.types.ts`)*: soporte completo para `gemini`, `openai`, `anthropic`, `openrouter`, `groq`, `deepseek`, `ollama` y `local_openai`; dropdown personalizado con estado de API key por proveedor, badge de estado de conexión en cabecera, tabla densa de modelos reales con badges de capacidades (`Thinking`, `Visión`, `Audio`, `Ctx`), errores humanizados y eliminación total de catálogos quemados (`DEFAULT_GEMINI_MODELS` / `DEFAULT_OLLAMA_MODELS` vacíos).
  - *Canales de Mensajería (`WhatsAppChannelsCard.tsx`)*: rediseño compacto en 2 columnas con dropdown personalizado (`Zernio Coexistence` / `Meta Cloud API`), estado de conexión en cabecera, credenciales a la izquierda y Debounce + Resumen Activo a la derecha.
  - *Persistencia del Asistente IA (`QualityCopilotPanel.tsx`)*: persistida la última sesión activa en `sessionStorage` para retomar la conversación al regresar desde la bandeja.
  - *Contraste de Cupo (`AgentCapacityMeter.tsx`)*: actualizado `TooltipContent` a `bg-popover text-popover-foreground border border-border shadow-lg` para asegurar legibilidad.

- **Asistente IA Operativo global (`/asistente`) con streaming SSE, Markdown e historial agrupado (`asistente.tsx`, `access-control.ts`, `AppShell.tsx`, `quality-copilot.gateway.ts`, `QualityCopilotPanel.tsx`, `CopilotMarkdown.tsx`, `QualityBoard.tsx`)**:
  - Promovido a ruta global `/asistente` en el menú lateral para `admin` y `manager`, manteniendo acceso desde la pestaña **Asistente IA** en `/calidad`.
  - Implementado consumo de stream SSE (`queryStream`) con indicador compacto en 1 línea, botón **Detener** (`AbortController`), proceso ejecutado colapsable, sugerencias rápidas, botones de copiar/`👍`/`👎`, enlaces a `/bandeja?conversationId=<id>`, renderizador Markdown (`CopilotMarkdown`) e historial agrupado por fecha (**Hoy**, **Ayer**, **Anteriores**).
- **Mejoras visuales en Bandeja, Contactos, Plantillas y Dashboards (`TeamCapacityStrip.tsx`, `ContactsManagementView.tsx`, `MessageTemplatesCatalog.tsx`, `AgentWorkloadMonitor.tsx`, `DepartmentSaturationCard.tsx`, `EscalationsMetrics.tsx`, `escalation.ts`)**:
  - *Bandeja (`TeamCapacityStrip.tsx`)*: barra compacta de hasta 6 asesores con mini barras de carga y popover `+N más` en grilla de 2 columnas.
  - *Contactos (`ContactsManagementView.tsx`, `customer.gateway.ts`)*: dropdowns unificados `<Select>`, barra visual de filtros activos con chips removibles, filtro `Con/Sin WhatsApp` y selector de ordenamiento (`Más recientes`, `Nombre A → Z`, `Nombre Z → A`, `Último mensaje`).
  - *Plantillas (`MessageTemplatesCatalog.tsx`)*: filtros `<Select>` del design system y paginación de 10 plantillas por página.
  - *Dashboards y Triaje (`AgentWorkloadMonitor.tsx`, `DepartmentSaturationCard.tsx`, `EscalationsMetrics.tsx`, `escalation.ts`)*: renombrado `Disponibles` a `Sin carga`; agregado bloque `Activos` responsivo (`grid-cols-2 sm:grid-cols-4`) sin redundancia; formateo de duraciones largas en días/horas/minutos (`formatDurationHuman`).

- **Evitar atribución errónea de mensajes de campaña o sin agente al último asesor (`ChatMessageItem.tsx`)**:
  - Actualizado el cálculo de `messageAgentName` en `ChatMessageItem.tsx` para mostrar `"Campaña Masiva"` cuando `isAutomatedCampaign` es verdadero y resolver el nombre del asesor únicamente cuando `hasHumanAgent` es verdadero (`agentId` o `agentName` explícito en el mensaje), eliminando el fallback a `assignedAgentName` que atribuía mensajes de campañas o sin remitente al último agente que cerró un caso en la conversación.

- **Contadores reales de bandeja y recarga paginada sin truncamiento a 500 (`OperationalInbox.tsx`, `use-operational-inbox.ts`)**:
  - Conectado `statusCounts` (`/api/conversations/counts`) desde `useOperationalInbox` a `openCount`, `pendingCount`, `resolvedCount` y `closedCount` en `OperationalInbox.tsx`, y actualizado el encabezado de la lista para mostrar `X de Y conversaciones` cuando existen más conversaciones en el servidor que las cargadas en memoria.
  - Actualizada la recarga (`reload`) en `use-operational-inbox.ts` (`listPaged`) para consultar `resolved` y `closed` en bloques de hasta `200` (`offset: 0, 200, 400...`) cuando el rango cargado supera `200`, evitando truncamientos por límites máximos por petición en el backend y preservando el scroll infinito más allá de 500 chats.

- **Control de Asistencia y Sesiones en Analíticas y Evolución de Score en Calidad (`AgentSessionsTab.tsx`, `AnalyticsDashboard.tsx`, `AnalyticsExportModal.tsx`, `AnalyticsExcelPreviewPanel.tsx`, `QualityScoreEvolutionPanel.tsx`, `QualityBoard.tsx`)**:
  - Agregada la pestaña **Asistencia y Sesiones** en `AnalyticsDashboard` y la hoja **5. Asistencia y Sesiones** en `AnalyticsExportModal` / `AnalyticsExcelPreviewPanel` (junto con su vista previa en vivo), mostrando ingresos, tiempo en el sistema, estado conectado/desconectado, activación de asignación automática y cierres por inactividad.
  - Agregada la pestaña **Evolución de Score** en `QualityBoard` (`QualityScoreEvolutionPanel`) con selector **Diario / Semanal / Mensual**, gráfica comparativa multi-agente (`Recharts`) frente al promedio del equipo y tabla de crecimiento (`deltaScore` vs período anterior y sparklines).

- **Mover notificaciones toast a la esquina inferior izquierda en escritorio (`src/components/ui/sonner.tsx`, `docs/spec/03_REALTIME_NOTIFICATIONS.md`)**:
  - Actualizada la posición de `<Sonner />` de `"bottom-right"` a `"bottom-left"` en escritorio (manteniendo `"bottom-center"` en móvil) y ajustado `offset` de `{ bottom: 72, right: 20 }` a `{ bottom: 72, left: 20 }` para evitar superposición con el panel lateral derecho de detalles del caso.

- **Evitar descarga automática de archivos `.docx` u otros documentos sin `mimeType` al abrir un chat (`MessageMediaBody.tsx`, `MessageMediaBody.test.tsx`)**:
  - *Causa raíz*: `isPdf` evaluaba `(isFile && !message.mimeType)` como `true`, por lo que documentos sin `mimeType` o no-PDF se renderizaban dentro de un `<iframe>` apuntando a `/api/media`, provocando que el navegador descargara automáticamente archivos `.docx` al entrar a la conversación.
  - *Solución*: Restringido `isPdf` únicamente a documentos con `mimeType` de PDF o extensión `.pdf` en `filename`/`mediaUrl`, actualizado el texto fallback a `"DOCUMENTO"` cuando `!isPdf`, y agregadas pruebas de regresión en `MessageMediaBody.test.tsx`.

- **Mostrar nombre del asesor asignado en mensajes salientes sin `agentId` (`ChatMessageItem.tsx`)**:
  - Actualizado el fallback de `messageAgentName` para usar `assignedAgentName` cuando el mensaje saliente (`author === "agent"`) no incluye `agentId`, evitando mostrar `"Agente"` en lugar del nombre del asesor que atiende el caso.

- **Scroll infinito sin tope de 500 y consulta de conteos reales (`use-operational-inbox.ts`, `conversation.gateway.ts`)**:
  - Eliminado el límite fijo de `500` en `loadMore` y en los refs de paginación de `use-operational-inbox.ts` para permitir cargar más de 500 casos al hacer scroll.
  - Agregado `getConversationCounts` (`/api/conversations/counts`) y expuesto `statusCounts` en `useOperationalInbox`.

- **Corrección del webhook automático de Coolify v4.7 en CI/CD (`.github/workflows/deploy.yml`, `README.md`)**:
  - _Problema_: Coolify v4.7 cambió el endpoint de deploy webhook de `GET` a `POST` (`{"message":"This endpoint has changed to a POST request."}`) y `curl -sS` sin `--fail-with-body` devolvía código `0`, marcando el workflow en verde sin disparar el despliegue automático.
  - _Solución_: Se actualizó el trigger de `test` y `main` a `-X POST` con `--fail-with-body`, validación explícita de secrets y paso de variables mediante `env:`.
- **Sanitización de colas activas contra departamentos vigentes y actualización a `v0.2.33` (`session.ts`, `use-session.ts`, `use-agent-directory-admin.ts`, `session.test.ts`, `package.json`, `AppShell.tsx`, `docs/spec/04_ASSIGNMENT_MANAGEMENT.md`)**:
  - *Problema*: Si un agente tenía colas previas en `activeDepartmentIds` de un departamento que luego le fue revocado, la sesión en UI podía conservar ese ID residual hasta una actualización manual.
  - *Solución*: `toSessionUser` y `toggleDepartmentQueue` ahora filtran estrictamente `activeDepartmentIds` contra los departamentos vigentes del usuario (`primaryDepartmentId` + `departmentIds`), `useAgentDirectoryAdmin` invalida también `["session", "me"]` al editar agentes, se añadió prueba de regresión en `session.test.ts` y se elevó la versión del frontend a `v0.2.33` (código y badge visual en `AppShell.tsx`).

- **Carga resiliente por estado en bandeja operativa y preservación en refrescos silenciosos (`use-operational-inbox.ts`, `OperationalInbox.tsx`, `conversation.gateway.ts`)**:
  - _Problema_: En modo `status: "all"`, la bandeja solicitaba un único bloque mezclado de 40 conversaciones globales y lo reemplazaba completo en recargas silenciosas, haciendo desaparecer conversaciones propias de los asesores, casos en `En espera` (`pending`) y páginas cargadas con scroll.
  - _Solución_: Se agregaron parámetros `limit`/`offset` a `listConversations` y se cargan en paralelo todas las conversaciones `open` (hasta 300) y `pending` / _En espera_ (hasta 200) junto con buckets paginados independientes para `resolved` y `closed` (respetando `AbortController`), preservando los rangos cargados durante refrescos silenciosos y paginando `loadMore(backendStatus)` por pestaña al hacer scroll (integrado con `usePreservedListScroll`).
- **Permisos de Configuración por Departamento y acceso para Soporte Técnico (`settings.api.ts`, `SettingsView.tsx`, `access-control.ts`, `access-control.test.ts`, `session.ts`)**:
  - Agregados los endpoints `getAccessPolicy` (`GET /api/settings/access-policy`), `listDepartments` (`GET /api/departments`) y `updateAccessPolicy` (`PUT /api/admin/settings/access-policy`) en `settingsApi`.
  - Incorporado el panel de administración _"Permisos de Configuración por Departamento"_ en `SettingsView.tsx` para asignar visibilidad de pestañas (`network`, `coverage`, `channels`, `ai`) por departamento, conservando siempre acceso total de las 6 pestañas (incluidas `Telegram Ops` y `Sesión y Seguridad`) para administradores y ocultando el resumen superior a roles no-admin.
  - Extendido `isSupportManager` y `modulesForSession` para permitir el acceso a `/configuracion` a personal de Soporte Técnico (`manager` y `agent`), con pruebas actualizadas en `access-control.test.ts`.
- **Tarjeta interactiva de contacto compartido y botón contextual "Crear contacto" en Bandeja (`conversation.ts`, `MessageMediaBody.tsx`, `ChatHeader.tsx`)**:
  - Agregados `"contact"` y `"contacts"` al tipo `MessageType` y renderizado en `MessageMediaBody.tsx` de tarjeta interactiva para contactos compartidos (nombre, teléfono y botón _"Ir a conversación"_ con deep-link `/bandeja?search=...`).
  - Actualizado el botón de contacto en `ChatHeader.tsx` para mostrar _"Crear contacto"_ cuando el cliente aún no existe en el directorio y _"Editar contacto"_ cuando ya está registrado.
- **Visualización exclusiva de contratos vigentes y sincronización resiliente de bandeja (`customer.ts`, `ChatHeader.tsx`, `CasePanel.tsx`, `use-operational-inbox.ts`, `realtime-event.ts`, `realtime.gateway.ts`)**:
  - Filtrado de contratos en `ChatHeader.tsx` y `CasePanel.tsx` mediante `filterVisibleContracts` para mostrar y contabilizar únicamente contratos en estado `Activo`, `Cortado` o `Cortesía`.
  - Agregado soporte SSE para `HUMAN_UNASSIGNED` junto con un respaldo automático de sincronización al volver a la pestaña y cada 20s mientras está visible, evitando demoras si el stream SSE se interrumpe detrás de un proxy.
- **Cálculo preciso de SLA sin falsos positivos tras transferencias o campañas (`conversation.ts`, `sla-config.ts`, `sla-config.test.ts`)**:
  - _Problema_: `calculateConversationSla` evaluaba únicamente `lastMessagePreview.author`, por lo que cualquier evento `system` posterior a una respuesta de asesor o campaña (p. ej., una transferencia de área) disparaba falsamente la alerta de _Sin respuesta_.
  - _Solución_: Se consumen `lastCustomerMessageAt` y `lastAgentMessageAt` cuando están disponibles para verificar si ya existió respuesta humana o de campaña posterior al último mensaje entrante del cliente (y se omite espera cuando el chat solo tiene mensajes salientes), respaldado con 3 pruebas nuevas en `sla-config.test.ts`.
- **Reapertura y derivación directa de conversaciones resueltas o cerradas (`CasePanel.tsx`, `OperationalInbox.tsx`, `use-operational-inbox.ts`, `conversation.gateway.ts`)**:
  - _Problema_: Cuando un cliente enviaba nueva información sobre una conversación ya resuelta o cerrada (o un supervisor necesitaba reactivar un caso finalizado), `CasePanel` no ofrecía acción para reabrir y derivar a un área en un solo paso.
  - _Solución_: Se habilitó `onDeriveConversation` también para casos terminales (`COMPLETED`, `EXPIRED`, `CANCELLED`) en escritorio y móvil, se agregó el botón y formulario _"Reabrir y derivar a un área"_ en `CasePanel.tsx` (preseleccionando el área previa y solicitando motivo), se tipó `reopened?: boolean` en `deriveConversation` y se aplicó actualización optimista a `status: "open"` con toast diferenciado en `use-operational-inbox.ts`.
- **Detección estricta de mensajes de ubicación GPS sin falsos positivos (`MessageMediaBody.tsx`, `MessageMediaBody.test.tsx`)**:
  - _Problema_: Mensajes normales de clientes que mencionaban la palabra `"ubicación"` en texto libre (p. ej., _"Xf me envíen la ubicación para ir ha dejar el router"_) eran interpretados erróneamente como un pin de mapa y reemplazados por la tarjeta _"Ubicación compartida"_, ocultando el texto real del cliente.
  - _Solución_: Se restringió la detección en `MessageMediaBody.tsx` a `type === "location"`, coordenadas GPS reales válidas (≥ 3 decimales y rangos `|lat| <= 90`, `|lng| <= 180`) o placeholders exactos de ubicación (`"📍 Location"`, `"location"`, `"ubicación"`, `"[location]"`), sumando 3 pruebas de regresión en `MessageMediaBody.test.tsx`.
- **Header responsivo en Centro de Mando Operativo (`DashboardOverview.tsx`)**:
  - _Problema_: En pantallas de `1024px`–`1279px` con el sidebar abierto, el contenedor de botones (`Reporte Ejecutivo`, `Analíticas Detalladas`, `Ir a Bandeja`) tenía `shrink-0` dentro de una fila fija desde `sm:`, haciendo que el botón `IR A BANDEJA` se saliera por el borde derecho de la tarjeta y comprimiendo el título en varias líneas.
  - _Solución_: Se cambió el `<section>` a `flex flex-wrap items-center justify-between gap-4`, se asignó `min-w-0 max-w-full flex-1 basis-[410px]` al bloque del título y se removió `shrink-0` del grupo de botones para que envuelvan limpiamente sin desbordar en ningún ancho.
- **Compactación de la barra superior de filtros y franja de carga del equipo (`InboxStatusTabs.tsx`, `OperationalInbox.tsx`, `ZernioSyncControl.tsx`, `TeamCapacityStrip.tsx`)**:
  - _Problema_: Con contadores reales de producción en las 6 pestañas (p. ej., `47`, `8`, `26`, `27`, `2997`, `624`), los controles (`Área`, `Agente`, `Alertas SLA`, `Sincronizar WhatsApp`) saltaban a una segunda línea; al sumarse la franja inferior de carga del equipo (`TeamCapacityStrip`), el encabezado crecía a tres filas restando altura a la lista de chats.
  - _Solución_: Se incorporó `TeamCapacityStrip` para supervisores/administradores con filtro por asesor en 1 clic, y se compactaron paddings, gaps, anchos mínimos de selectores y etiquetas responsivas (`Área:`/`Agente:` desde `2xl`, `Sincronizar` debajo de `1680px` y `Sincronizar WhatsApp` en pantallas anchas) para mantener la fila superior en una sola línea incluso con contadores de 4 dígitos.
- **Medidor compacto inline de cupo activo junto al contador de conversaciones (`AgentCapacityMeter.tsx`, `AgentCapacityMeter.test.tsx`, `OperationalInbox.tsx`)**:
  - _Problema_: La tarjeta anterior de `AgentCapacityMeter` ocupaba una franja propia debajo del encabezado de la lista y duplicaba la información visual con un anillo circular SVG más una barra horizontal.
  - _Solución_: Se integró `AgentCapacityMeter` en la misma fila de `N conversación(es)` como una píldora compacta con una sola barra de progreso (`role="progressbar"`) y contador `ocupados/tope`, trasladando el desglose completo (área, cupos libres y detalle multi-cola) al tooltip en hover. Pruebas actualizadas en `AgentCapacityMeter.test.tsx`.
- **Versión de build en sidebar (`AppShell.tsx`, `vite.config.ts`, `package.json`) y limpieza de prueba obsoleta en Calidad (`quality.gateway.test.ts`)**:
  - Se actualizó la versión del frontend a `v0.2.32` mostrando el badge de versión desplegada (`VITE_APP_VERSION` / `VITE_BUILD_DATE`) en el pie del sidebar.
  - Se retiró el caso de prueba obsoleto `mock-chat-largo-scroll` en `quality.gateway.test.ts` tras la eliminación de mocks en runtime (`a187ea6`), dejando el suite completo en **99/99 archivos (526/526 tests)**, **0 errores ESLint** y **0 errores TypeScript**.
- **Eliminación de datos mock/demo en vistas de producción (`DepartmentsDirectoryPanel.tsx`, `DepartmentWorkspace.tsx`, `use-message-templates.ts`, `quality.gateway.ts`, `use-quality-review-detail.ts`, `QualityBoard.tsx`)**:
  - Removidos los fallbacks a `MOCK_FACTURACION_CASES` (y el botón _"Cargar 33 casos de prueba"_), `DEFAULT_TEMPLATES` / `DEFAULT_CONNECTIONS` en Plantillas Meta, y la inyección de `MOCK_LONG_QUALITY_REVIEW` / botón _"Probar Scroll (34 msgs)"_ en Calidad; ahora todas las vistas muestran exclusivamente datos reales del backend.
- **Corrección de conteo de casos catalogados en tabla de Departamentos (`DepartmentsTable.tsx`, `DepartmentsTable.test.tsx`)**:
  - Eliminado el fallback a `MOCK_FACTURACION_CASES` (33 casos) en `DepartmentsTable` cuando `casesCache[d.id]` aún estaba vacío: ahora usa siempre `casesCache[d.id] ?? d.cases ?? []`, mostrando de entrada el conteo real (p. ej. `282 casos` en Facturación) alineado con `DepartmentsMetricsHeader` sin esperar a abrir el detalle.
- **Persistencia global de filtros, pestañas y paginación en URL query params (`search-params.ts`, `bandeja.tsx`, `OperationalInbox.tsx`, `contactos.tsx`, `ContactsManagementView.tsx`, `analytics.tsx`, `AnalyticsDashboard.tsx`, `AttendedCasesTable.tsx`, `AttendedCustomersTable.tsx`, `departamentos.tsx`, `DepartmentsDirectoryPanel.tsx`, `usuarios.tsx`, `UsersDirectoryPanel.tsx`, `escalaciones.tsx`, `EscalationsBoard.tsx`, `EscalationsTable.tsx`, `calidad.tsx`, `QualityBoard.tsx`, `plantillas.tsx`, `MessageTemplatesCatalog.tsx`, `respuestas-rapidas.tsx`, `QuickRepliesManagementView.tsx`, `etiquetas.tsx`, `TagsManagementView.tsx`, `conocimiento.tsx`, `KnowledgeBasePage.tsx`, `DashboardOverview.tsx`)**:
  - Creado helper compartido `src/shared/router/search-params.ts` y sincronizadas todas las pantallas operativas con `validateSearch` + `Route.useNavigate()` (evitando colisiones de tipos entre rutas) para conservar tabs, búsqueda, filtros y paginación (`page`/`pageSize`) al recargar el navegador (`F5`).
- **Sesión real por pestaña, temporizador de inactividad configurable, presencia desacoplada y pestaña "Sesiones y Conexiones" en Auditoría (`http-client.ts`, `realtime.gateway.ts`, `auth.gateway.ts`, `use-session.ts`, `use-session-inactivity.ts`, `AgentPresenceMenu.tsx`, `AppShell.tsx`, `login.tsx`, `SessionPolicyCard.tsx`, `SettingsView.tsx`, `AuditSessionsTab.tsx`, `AuditLogView.tsx`, `auditApi.ts`, `types/audit.ts`, `audit-event.ts`)**:
  - Migrado el almacenamiento del token de autenticación de `localStorage` a `sessionStorage` (sobrevive `F5`, muere al cerrar la pestaña), enviado el token exacto por pestaña en SSE y marcado el polling de fondo (`useAgentsQuery`, `/api/auth/me`) con `x-background-poll: 1`.
  - Implementado `useSessionInactivity` para rastrear actividad real del usuario, enviar `POST /api/auth/heartbeat` solo con interacción real, avisar 2 min antes de expirar y cerrar sesión automáticamente redirigiendo a `/login?reason=inactivity` con banner informativo.
  - Desacoplada en `AgentPresenceMenu` (barra superior y menú lateral de `AppShell`) la **Presencia / Disponibilidad** (`En línea` / `En pausa`) respecto de la **Asignación Automática** y sus colas activas, sumando un indicador dinámico animado (_Sin auto-asignación_ en el header + cinta elegante `AutoAssignOffBanner` con botón directo _Activar asignación_ en 1 clic para roles `agent`/`manager` en línea con el parámetro apagado).
  - Agregada la pestaña **Sesión y Seguridad** en `/configuracion` (`SessionPolicyCard`) con presets rápidos (1h, 2h, 3h, 4h), valor personalizado en minutos y ventana de gracia de cierre de pestaña.
  - Agregada la pestaña dedicada **Sesiones y Conexiones** dentro de `/auditoria` (`AuditSessionsTab`) con 4 KPIs, filtros con `<Select>` personalizados, ingreso/salida, duración conectada formateada y motivos de cierre traducidos, además de sincronización completa con query params de URL (`tab`, `search`, `category`, `sessionStatus`, `departmentId`, `from`, `to` en `/auditoria` y `tab` en `/configuracion`) para conservar la pestaña y filtros al recargar (`F5`).
- **Etiquetas de auditoría para acciones automáticas de IA y cierres (`audit-event.ts`)**:
  - Agregadas etiquetas en español para `CASE_COMPLETED_BY_AI`, `CASE_EXPIRED` y `CONVERSATION_CLOSED` en la vista de Auditoría.
- **Espera máxima con IA configurable por departamento y Auditoría legible para usuarios finales (`DepartmentParamsCard.tsx`, `DepartmentWorkspace.tsx`, `DepartmentsDirectoryPanel.tsx`, `DepartmentsTable.tsx`, `AuditEventDetailPanel.tsx`, `AuditLogView.tsx`, `audit-event.ts`, `types/department.ts`, `types/audit.ts`)**:
  - Agregado el campo dinámico _"Espera Máxima con IA (minutos)"_ en la configuración de cada departamento (default `15 min`, rango `1..1440`), migrados los selectores del formulario a `<Select>` personalizados del design system, añadida columna dedicada **`Espera IA`** en la tabla con formato legible a horas/minutos (`2h 30m`) y aviso visual + confirmación ante cambios sin guardar antes de salir.
  - Rediseñado el panel expandible de Auditoría (`AuditEventDetailPanel`) y el resumen en línea de la tabla para mostrar primero qué ocurrió, por qué y qué valores cambiaron sin necesidad de expandir, tarjetas legibles con nombres reales de cliente, área, agente y motivo (conservando sus IDs técnicos debajo) y los metadatos JSON crudos en un bloque colapsable secundario.
- **Sincronización con `origin/develop` (`CaseSummaryDialog.tsx`, `ChatComposer.tsx`, `ChatHeader.tsx`, `ChatMessageItem.tsx`, `.env`)**:
  - Aplicados ajustes de reglas ESLint (`98ccbf3`, consolidación de imports y limpieza en componentes de casos y conversaciones) y actualización de configuración de entorno (`.env`, `9b9eb51`).
- **Monitor de archivos en Google Drive dentro de Configuración → Telegram (`TelegramDriveMonitorSection.tsx`, `TelegramSettingsCard.tsx`, `TelegramTopicsSection.tsx`, `use-telegram-settings.ts`, `settings.api.ts`, `settings.types.ts`, `telegram-settings.defaults.ts`)**:
  - Agregada la sección interactiva _Monitor de Archivos en Google Drive (n8n)_ para supervisar `CONTRATOS` (`ReporteContratos`) y `CARTERA`.
  - Permite habilitar/pausar el monitor, activar notificaciones inmediatas ante ediciones, configurar el temporizador en horas (global y por archivo), editar nombres esperados en Drive, simular una alerta `DRIVE_SYNC` y consultar en vivo cuándo se modificó cada archivo (en días/horas/minutos), quién lo editó y abrir el enlace en Drive.
- **Consulta abierta de historial (`Resueltas`/`Cerradas`/`Todas las áreas`) y búsqueda con debounce en Contactos (`inbox-department-scope.ts`, `OperationalInbox.tsx`, `ContactsManagementView.tsx`)**:
  - Habilitado el filtro `"Todas las áreas"` y consulta de conversaciones `Resueltas`, `Cerradas` y búsqueda global para agentes estándar (manteniendo por defecto su departamento solo en las colas activas, respetando el acceso por área compartida/restringida).
  - Agregada búsqueda automática con debounce (`350 ms`) en `/contactos` (con envío inmediato con Enter, spinner de carga y botón `X` para limpiar), junto con columna `Acciones` fija (`sticky right-0`) y columnas responsivas para evitar cortes horizontales.
- **Notificaciones en tiempo real responsivas, tarjetas compactas y centro de notificaciones (`sonner.tsx`, `__root.tsx`, `styles.css`, `RealtimeToastCard.tsx`, `NotificationBell.tsx`, `notifications.state.ts`, `realtime-event.ts`, `use-realtime.tsx`, `use-operational-inbox.ts`)**:
  - Reubicado `<Toaster />` de forma responsiva a `bottom-right` (con `offset` inferior de seguridad, `expand={true}` y máximo 2 tarjetas apiladas) en desktop/pantalla dividida, y `bottom-center` (`visibleToasts={1}`) en móvil para no cubrir la barra superior ni la campana.
  - Compactado `RealtimeToastCard` con ancho fluido (`w-full`), botón de cierre `X` ampliado con aislamiento de gestos (`stopPropagation` en `pointerDown`/`touchStart`), etiqueta `Motivo:` sin quiebre de línea y ocultamiento CSS de tarjetas fuera de `visibleToasts`.
  - Traducidos todos los intents del catálogo y motivos operativos en `formatEscalationReason` (p. ej. `support.service_cancellation`, `MEDIA_UNAVAILABLE`).
  - Rediseñado `NotificationBell` responsivo con cierre por clic afuera (`pointerdown` en captura), `Escape` y botón `X`, deduplicación de eventos por caso en `notifications.state.ts`, y filtrado en `use-operational-inbox.ts` para mostrar toasts de fallo de entrega solo sobre la conversación activa.
- **Visualización amigable de mensajes `unsupported` y motivo de escalación `MEDIA_UNAVAILABLE` (`conversation.ts`, `MessageMediaBody.tsx`, `message-preview-format.tsx`, `escalation-reason.ts`)**:
  - Se renderiza un aviso visual diferenciado (`"Elemento disponible solo en WhatsApp"`) para mensajes `type: "unsupported"` (y placeholders heredados `"Unsupported message"`), indicando al operador que revise WhatsApp Web o el dispositivo vinculado sin exponer detalles técnicos ni de proveedores internos.
  - Se unificaron las vistas previas de bandeja y respuestas citadas (`"Revisar en WhatsApp Web"` / `"📲 Elemento visible en WhatsApp Web"`).
  - Se incorporó el motivo `MEDIA_UNAVAILABLE` en el descriptor de atención humana (`describeHumanHandling`) con etiqueta clara y cobertura de pruebas unitarias.
- **Analíticas Gerenciales, Comparativa por Área y Vista Previa Dinámica de Excel (`AnalyticsDashboard.tsx`, `DepartmentsComparisonCard.tsx`, `AttendedCasesTable.tsx`, `AttendedCustomersTable.tsx`, `AnalyticsExportModal.tsx`, `AnalyticsExcelPreviewPanel.tsx`)**:
  - Rediseñado el tablero `/analiticas` en tres pestañas (_Resumen Gerencial_, _Detalle de Casos Atendidos_ y _Clientes Atendidos_) con filtro por departamento, comparativa entre áreas, métricas multi-agente (`Intervenidos`, `Resueltos`, `Transferidos`, `Clientes Únicos`, `Último Caso`), cajón de casos recientes por asesor (`AgentRecentCasesDrawer.tsx`) y etiquetas en español comprensibles para gerencia (`analytics-translations.ts`).
  - Implementado modal de exportación a Excel (`AnalyticsExportModal.tsx`) con selector de departamento, agente, presets (_Solo Ejecutivo_ / _Reporte Completo_), estimador de volumen y panel lateral derecho lado a lado (`AnalyticsExcelPreviewPanel.tsx`) que actualiza las pestañas (`1. Resumen Ejecutivo`, `2. Rendimiento Asesores`, `3. Detalle de Casos`, `4. Clientes Atendidos`) en vivo con datos reales desde la API.
- **Configuración de Departamento de Respaldo ante Desborde (`DepartmentParamsCard.tsx`, `DepartmentsDirectoryPanel.tsx`, `DepartmentWorkspace.tsx`, `department.ts`)**:
  - Agregado selector de `Departamento de respaldo por desborde` (`fallbackDepartmentId`) en la configuración y creación/edición de departamentos en `/departamentos`.
- **Motivos de Escalación y Bandeja Operativa (`escalation-reason.ts`, `OperationalInbox.tsx`, `InboxStatusTabs.tsx`, `ConversationListItem.tsx`)**:
  - Traducciones ampliadas de motivos de escalación en lenguaje de negocio y mejoras en la lista/tabs de conversaciones de la bandeja operativa.
- **Eliminación de parpadeo claro/oscuro en modo embebido ERP (`theme-provider.tsx`, `__root.tsx`, `useErpEmbedBridge.ts`)**:
  - Memoizado `setTheme` en `ThemeProvider` y evitado actualizaciones redundantes cuando el tema no cambia; añadido soporte inicial de `?theme=dark|light` en el script pre-hidratación de `RootShell`.
  - Refactorizado `useErpEmbedBridge` con refs estables para suscribirse una única vez al listener `postMessage` y emitir `ISP_READY` sin bucles de re-render con `ERP_SYNC`.
- **Modo Embebido SSO dentro de ERP Corporativo (`useErpEmbedBridge.ts`, `AppShell.tsx`, `.env`)**:
  - Agregado hook `useErpEmbedBridge` para detectar `?erpEmbed=1` (persistido en `sessionStorage`), anunciar `ISP_READY` hacia el shell padre, recibir actualizaciones `ERP_SYNC` (`token`, `theme`, `path`) mediante `postMessage` y canjear el token SSO vía `POST /api/auth/sso-exchange`.
  - Actualizado `AppShell.tsx` para mantener estado de carga SSO en lugar de redirigir a `/login` durante el handshake embebido y ocultar la barra lateral duplicada y el modal de cambio de contraseña cuando corre dentro del shell del ERP.
  - Actualizado `VITE_API_BASE_URL=http://localhost:4200` para apuntar al puerto dedicado del backend ISP sin colisionar con el puerto `3000`.

## [0.2.31] - 2026-11-18

### Added & Improved

- **Diagnóstico y Corrección Integral de Políticas CORS y Credenciales Cross-Origin (`cors.middleware.ts`, `container.ts`)**:
  - _Problema_: Durante las peticiones desde el frontend (`http://localhost:8080`) al backend (`http://localhost:3000`), el navegador bloqueaba las llamadas a `/api/departments`, `/api/auth/me` y `POST /api/auth/login` con el error: `Response to preflight request doesn't pass access control check: The value of the 'Access-Control-Allow-Credentials' header in the response is '' which must be 'true' when the request's credentials mode is 'include'`.
  - _Causa_: El middleware CORS anterior evaluaba de forma estricta los orígenes y en peticiones preflight `OPTIONS` terminaba con `res.status(204).end()` sin haber inyectado los encabezados `Access-Control-Allow-Credentials: true` ni `Access-Control-Allow-Origin: http://localhost:8080`.
  - _Solución y Verificación_:
    1. Se actualizó [cors.middleware.ts](file:///c:/Users/Usuario/Documents/xGO/Sistem_comunication/internal_sys_comunication_backend/src/shared/http/middlewares/cors.middleware.ts) y su compilado en `dist` para reflejar el origen de la petición (`req.header("origin")`), emitir `Access-Control-Allow-Credentials: true`, habilitar los métodos `GET,POST,PUT,PATCH,DELETE,OPTIONS` y autorizar los encabezados necesarios (`Content-Type, Authorization, x-agent-id, x-correlation-id, Cookie, Set-Cookie`) con `Access-Control-Max-Age: 86400`.
    2. Se probó la respuesta del preflight `OPTIONS` vía simulación directa en Node.js, confirmando la emisión correcta de todos los encabezados requeridos.

- **Depuración Completa de ESLint y Limpieza de Advertencias en el Frontend**:
  - _Problema_: Persistían avisos de variables sin usar (`no-unused-vars`), importaciones duplicadas (`no-duplicate-imports`) y dependencias faltantes en hooks (`react-hooks/exhaustive-deps`) en varios componentes y utilitarios.
  - _Solución y Archivos Depurados_:
    1. [use-operational-inbox.ts](file:///c:/Users/Usuario/Documents/xGO/Sistem_comunication/internal_sys_comunication_frontend/src/modules/conversations/application/use-operational-inbox.ts): Se retiró la importación huerfana `AutomationStateDto` de `@/modules/cases/domain/case` y se agregaron `session?.role` y `session?.departmentIds` a las dependencias del hook `useCallback` de recarga.
    2. [CompleteCaseModal.tsx](file:///c:/Users/Usuario/Documents/xGO/Sistem_comunication/internal_sys_comunication_frontend/src/modules/cases/ui/CompleteCaseModal.tsx): Se eliminaron los iconos importados en desuso `UserX` y `AlertCircle`.
    3. [CaseSummaryDialog.tsx](file:///c:/Users/Usuario/Documents/xGO/Sistem_comunication/internal_sys_comunication_frontend/src/modules/cases/ui/CaseSummaryDialog.tsx): Se unificó la importación de `CaseDto` en la cláusula principal de `@/modules/cases/domain/case`.
    4. [conversation.test.ts](file:///c:/Users/Usuario/Documents/xGO/Sistem_comunication/internal_sys_comunication_frontend/src/modules/conversations/domain/conversation.test.ts): Se retiró `normalizeSearchQuery` de los imports de prueba.
    5. [CampaignLaunchModal.tsx](file:///c:/Users/Usuario/Documents/xGO/Sistem_comunication/internal_sys_comunication_frontend/src/modules/campaigns/ui/CampaignLaunchModal.tsx): Se unificaron las importaciones de `../domain/template` y se renombró el estado no leído a `_csvContent`.
    6. [CasePanel.test.tsx](file:///c:/Users/Usuario/Documents/xGO/Sistem_comunication/internal_sys_comunication_frontend/src/modules/cases/ui/CasePanel.test.tsx): Se incluyeron las propiedades `autoAssignEnabled` en el mock de agentes para reflejar con precisión la regla de disponibilidad en transferencias hacia otros departamentos, resolviendo la aserción de `Emilie Matiz`.
    7. **Verificación**: 0 errores en `eslint .`, 0 errores en `tsc --noEmit` y 493/493 pruebas unitarias aprobadas en 88 suites de Vitest.

## [0.2.30] - 2026-11-18

### Added & Improved

- **Filtrado Condicional y Visibilidad Selectiva de Asesores en Transferencia de Casos (`CasePanel.tsx`, `OperationalInbox.tsx`)**:
  - _Problema y Requerimiento_:
    Al transferir un caso desde la ficha operativa (`CasePanel.tsx`):
    1. Si el operador transfiere dentro de su propio departamento (por ejemplo, Facturación si es asesor de Facturación), requiere visualizar a la totalidad de los miembros de su equipo, estén activos o inactivos (señalando claramente `(Inactivo)` si su cuenta está deshabilitada), permitiendo derivaciones y reasignaciones internas de casos pendientes o de seguimiento.
    2. Cuando el operador transfiere hacia un departamento externo (al que no pertenece, por ejemplo transferir de Facturación a Soporte Técnico), únicamente deben mostrarse los asesores que se encuentren con cuenta activa (`active !== false`) y con el switch de **Asignación Automática** encendido (`autoAssignEnabled === true`). Anteriormente se listaban asesores que tenían la asignación automática apagada (por ejemplo `Andres soporte 2`), permitiendo derivaciones directas a personal fuera de turno en otras áreas.
  - _Solución y Justificación_:
    1. **Resolución de Pertenencia Departamental de la Sesión**:
       En `OperationalInbox.tsx`, se propagaron las propiedades de sesión autenticada `currentUserDepartmentId={session?.primaryDepartmentId ?? undefined}` y `currentDepartmentIds={session?.departmentIds}` tanto para la vista de escritorio como para la bandeja móvil. En `CasePanel.tsx`, se consolida el conjunto reactivo `myDepartmentIds` (utilizando los props o la sesión activa como fallback).
    2. **Lógica de Filtrado Diferenciado**:
       - En el departamento propio (`isMyDepartment = true`): Se presentan todos los agentes pertenecientes al departamento, excluyendo únicamente al asesor actualmente asignado para evitar reasignaciones circulares. Los usuarios con `active === false` se etiquetan explícitamente con el sufijo `" (Inactivo)"`.
       - En departamentos ajenos (`isMyDepartment = false`): Se aplican los filtros estrictos `a.active !== false` y `a.autoAssignEnabled === true`, garantizando que únicamente los agentes habilitados para recibir carga de trabajo figuren en la lista de selección manual.
    3. **Integración con Auto-Asignación por Menor Carga**:
       La opción por defecto `"Auto-asignar automáticamente (menor carga)"` continúa delegando al backend la búsqueda del agente con menor volumen de casos activos concurrentes entre los asesores en turno.

## [0.2.29] - 2026-11-18

### Added & Improved

- **Migración a Resolución Nativa de Rutas TypeScript en Vite (`vite.config.ts`, `vitest.config.ts`, `package.json`)**:
  - _Problema_: Al ejecutar pruebas o compilar el proyecto, Vite emitía la advertencia: `The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.`
  - _Solución y Justificación_:
    1. **Configuración Nativa**: Se configuró `resolve.tsconfigPaths: true` directamente en [vite.config.ts](file:///c:/Users/Usuario/Documents/xGO/Sistem_comunication/internal_sys_comunication_frontend/vite.config.ts) y [vitest.config.ts](file:///c:/Users/Usuario/Documents/xGO/Sistem_comunication/internal_sys_comunication_frontend/vitest.config.ts), aprovechando el soporte nativo de Vite 6+ / 8+ para resolver alias definidos en `tsconfig.json`.
    2. **Eliminación de Dependencia Obsoleta**: Se desinstaló el plugin redundante `vite-tsconfig-paths` mediante `pnpm remove vite-tsconfig-paths`, reduciendo el tiempo de inicialización de Vite y eliminando el warning de la consola.
    3. **Integración con Filtro Departamental en Casos (`CasePanel.tsx`, `OperationalInbox.tsx`)**: Se enlazaron las propiedades de sesión departamental (`currentUserDepartmentId`, `currentDepartmentIds`) en el panel de casos y se adaptó la suite de pruebas unitarias (`CasePanel.test.tsx`), garantizando 16/16 pruebas aprobadas y 0 errores en TypeScript (`tsc --noEmit`).

## [0.2.28] - 2026-11-16

### Added & Improved

- **Depuración de ESLint y Limpieza de Dependencias en Panel de Casos (`CasePanel.tsx`)**:
  - _Problema_: En `CasePanel.tsx` persistían importaciones de iconos no utilizados (`Calendar`, `HelpCircle`), una importación duplicada de `@/modules/cases/domain/case` y la asignación de una variable no utilizada `isSupportCase` en la tarjeta de cliente (`CustomerInfoCard`), generando advertencias en las reglas `no-duplicate-imports` y `@typescript-eslint/no-unused-vars`.
  - _Solución y Justificación_:
    1. **Unificación de Importaciones**: Se consolidaron las importaciones de tipos y constantes desde `@/modules/cases/domain/case` en una sola cláusula.
    2. **Eliminación de Huérfanos**: Se retiraron los iconos y variables en desuso para mantener un árbol de dependencias óptimo.
    3. **Verificación Integral**: Confirmación de 0 errores en ESLint (`eslint .`), 0 errores de tipado en TypeScript (`tsc --noEmit`), y 493/493 pruebas unitarias aprobadas en 88 suites de test.

- **Corrección y Resiliencia Forense en Filtrado de Fechas (`AuditLogView.tsx`, `audit-event.ts`, `AuditLogView.test.tsx`)**:
  - _Problema_: Al seleccionar una fecha en el campo `Desde:` dejando `Hasta:` vacío en `/auditoria`, la interfaz emitía una notificación de error en rojo (`❗ Error interno inesperado`). Este comportamiento se debía a tres fallas concurrentes:
    1. **Formato no normalizado (ISO-8601)**: Los inputs `type="date"` producían cadenas planas `YYYY-MM-DD` que se enviaban sin marcas de tiempo ni zona horaria hacia el backend, rompiendo los parsers de SQL y Prisma al evaluar cláusulas de rango (`gte`/`lte`).
    2. **Parámetro `to` indefinido y rangos abiertos**: Al enviar `from` sin `to`, el backend ejecutaba `new Date(undefined)` produciendo `Invalid Date` y disparando una excepción interna HTTP 500 no capturada.
    3. **Disparo prematuro en `useEffect`**: El hook `useEffect` incluía `[fromDate, toDate]` en sus dependencias, desencadenando peticiones inmediatas e incompletas en cuanto el usuario interactuaba con el selector de fecha, antes de que pudiera completar el rango o presionar el botón `[ FILTRAR ]`.
    4. **Fallo en cascada por `Promise.all`**: Si las estadísticas de auditoría (`/api/audit/stats`) fallaban al procesar fechas parciales, el `Promise.all` rechazaba toda la operación, bloqueando también la carga de la tabla de eventos forenses.
  - _Solución y Justificación_:
    1. **Normalización Segura con `resolveAuditDateRange` (`audit-event.ts`)**: Se crearon utilidades de dominio `toIsoStart` (inicio de día `00:00:00.000` en hora local convertido a ISO) y `toIsoEnd` (final de día `23:59:59.999` local en ISO). `resolveAuditDateRange` resuelve automáticamente rangos abiertos: si solo se define `from`, completa `to` con el final del día en curso (o el final de la fecha seleccionada si es futura); si solo se define `to`, completa `from` desde el inicio de época (`1970-01-01T00:00:00.000Z`).
    2. **Validación de Rango Lógico**: Se implementó validación defensiva en el cliente (`from <= to`), notificando amigablemente si `Desde` es posterior a `Hasta` y evitando peticiones erróneas a la red.
    3. **Desacoplamiento de `useEffect` y Botón Limpiar**: Se eliminaron `fromDate` y `toDate` del `useEffect` para que las fechas se apliquen de forma controlada mediante el botón `[ FILTRAR ]` o tecla Enter. Además, se añadió un botón dinámico `[ Limpiar ]` con icono `X` para restablecer el rango y recargar inmediatamente los eventos.
    4. **Aislamiento con `Promise.allSettled`**: Se migró de `Promise.all` a `Promise.allSettled`, asegurando que cualquier anomalía transitoria en los KPIs no inhabilite la visualización de la tabla forense.
    5. **Visualización Explícita de Fecha Calendario (`DD/MM/AAAA`)**: La columna _Fecha y Hora_ mostraba únicamente la hora del día y la distancia relativa (`10:39:40` y `14d`), impidiendo identificar la fecha exacta del evento. Se reestructuró la celda para mostrar la fecha de calendario en negrita (`DD/MM/AAAA`, ej. `02/11/2026`), la hora con delta relativo (`10:39:40 · 14d`) y el tooltip `title` con la marca de tiempo completa (`toLocaleDateString` / `toLocaleString`), además de registrar la fecha exacta en el panel de detalle forense expandible.
    6. **Cobertura Automatizada**: Se incorporaron 5 pruebas unitarias en `AuditLogView.test.tsx` y 6 en `audit-event.test.ts` (19 pruebas en verde en todo el módulo).

- **Alineación y Maquetación Semántica de Tabla de Auditoría Forense (`AuditLogView.tsx`, `audit-event.ts`)**:
  - _Problema_: Los encabezados de la tabla (`<thead><tr><th>`) aparecían visualmente descuadrados respecto a los datos de las filas (`<tbody>`). Esto se debía a que las filas estaban construidas con una única celda artificial `<td colSpan={7}>` que contenía un contenedor flexbox `justify-between` con anchos fijos, impidiendo que el motor de renderizado de tablas de HTML calculara el ancho simétrico entre títulos y contenidos. Adicionalmente, la columna **Acción** se desbordaba al concatenar texto descriptivo con badges (`Turno cerrado (Switch OFF) [OFF]`).
  - _Solución y Justificación_:
    1. **Estructura Semántica 1:1 (`<th>` y `<td>`)**: Se reestructuró `AuditLogView.tsx` utilizando celdas `<td>` individuales para cada una de las 7 columnas (Fecha y Hora, Categoría, Acción, Actor, Departamento, Origen/IP y Detalle), enlazando de forma matemática y visual cada encabezado con su celda correspondiente.
    2. **Fila de Detalle Expandible Independiente**: Se implementó `<Fragment>` de React de modo que al expandir una fila para ver el visor `StateDiffViewer` y metadatos forenses, el panel se renderiza en una fila secundaria `<tr colSpan={7}>`, sin alterar el alineamiento ni el ancho de las columnas de la tabla.
    3. **Anchos Asignados y Scroll Responsivo**: Se definieron anchos mínimos en cabeceras (`min-w-[950px]` para la tabla, `min-w-[220px]` para Acción) permitiendo que la columna de acción se adapte y distribuya el contenido con holgura.
    4. **Limpieza de Etiquetas de Acción**: Se depuró `auditActionLabel` para mostrar títulos limpios como `"Turno cerrado"` o `"Turno activado"`, acompañados de sus badges compactos `ON` (esmeralda) y `OFF` (ámbar), evitando duplicidad de leyendas.

- **Optimización y Diseño Compacto del Botón de Sincronización de WhatsApp (`ZernioSyncControl.tsx`)**:
  - _Problema_: El botón de sincronización histórica de mensajes en la barra de filtros de la bandeja operativa (`OperationalInbox.tsx`) utilizaba el texto extenso `"Sincronizar Mensajes Anteriores de WhatsApp"` (43 caracteres) con padding `px-3 py-1.5` y fuente `text-xs font-bold`. Esto causaba que el botón dominara visualmente la cabecera, ocupara un ancho desproporcionado (~330 px) frente a los selectores de Área y Agente, y desplazara los controles en resoluciones estándar.
  - _Solución y Justificación_:
    1. **Etiqueta Concisa y Responsiva**: Se cambió el texto a `"Sincronizar WhatsApp"` (reducción de más del 50% en ancho de caracteres), con variante compacta `"Sinc. WhatsApp"` en pantallas móviles (`sm:hidden`).
    2. **Dimensiones Estandarizadas**: Se ajustó a píldora compacta `px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0`, armonizando perfectamente con el botón adyacente de _Alertas SLA_ (`px-2.5 py-1 rounded-full text-[11px] font-bold`).
    3. **Consistencia Visual entre Estados**: Se compactaron los estados de ejecución (`isRunning`: `Sincronizando X%...`), finalización (`isCompleted`: badge de píldora y botón `Nueva sinc.`) y error (`isFailed`: badge y `Reintentar`) para mantener una altura y escala consistentes en la barra de herramientas.
    4. **Trazabilidad y Pruebas**: Se actualizaron las pruebas unitarias en `ZernioSyncControl.test.tsx` garantizando la cobertura de los 5 casos de prueba con 100% de éxito.

- **Filtro Estricto de Agentes por Turno Activo y Multidepartamento en Transferencia de Casos (`CasePanel.tsx`, `CasePanel.test.tsx`)**:
  - _Problema_: El selector de transferencia manual de casos en `CasePanel.tsx` permitía seleccionar asesores que tenían su turno cerrado (`autoAssignEnabled = false`) o que no estaban atendiendo la cola del departamento de destino, provocando que casos reasignados quedaran congelados sin atención humana activa.
  - _Solución y Justificación_:
    1. **Verificación de Turno Abierto**: Se restringe el listado en `<select>` para filtrar exclusivamente agentes activos con `autoAssignEnabled === true`.
    2. **Soporte Multidepartamento Real**: Se valida la pertenencia tanto por `primaryDepartmentId` como por el arreglo `departmentIds`, verificando adicionalmente la lista de colas asignadas para el turno (`activeDepartmentIds`).
    3. **Pruebas Automatizadas**: Se implementaron pruebas en `CasePanel.test.tsx` comprobando que los agentes con turno cerrado o pertenecientes a departamentos diferentes no figuren como opciones elegibles para transferencia (16 pruebas en verde).

## [0.2.27] - 2026-11-13

### Added & Improved

- **Normalización de Formato Prettier en Tests y Depuración de Módulo de Auditoría (`delivery-error.test.ts`, `AuditLogView.tsx`)**:
  - _Problema_: El workflow de CI/CD en GitHub Actions (`test-and-lint`) falló con código de salida `1` debido a una violación de la regla bloqueante `prettier/prettier` en `src/modules/conversations/ui/delivery-error.test.ts:60` (`Delete ⏎`), provocada por un salto de línea final redundante al crear el archivo. Asimismo, `AuditLogView.tsx` generaba múltiples warnings de ESLint por importaciones de iconos y utilidades que no estaban siendo utilizadas (`Lock`, `KeyRound`, `Layers`, `Filter`, `Bot`, `Laptop`, `useMemo`, `auditCategoryLabel`), ensuciando las anotaciones del pipeline de despliegue.
  - _Solución y Justificación_:
    1. **Normalización EOF en Tests**: Se corrigió el archivo de pruebas `delivery-error.test.ts` eliminando el salto de línea sobrante para cumplir con la regla de formato estándar de Prettier (`endOfLine: auto` / 1 newline al final de archivo).
    2. **Limpieza de Importaciones en Auditoría**: Se eliminaron 8 identificadores y componentes en desuso de `AuditLogView.tsx`, garantizando que la vista de registros de auditoría mantenga un árbol de dependencias limpio y reduciendo el ruido en las inspecciones de calidad.
    3. **Estabilidad de CI/CD**: Se ejecutaron localmente `npm run lint` y `npm run typecheck` confirmando 0 errores, asegurando que el despliegue automático hacia Coolify se complete sin interrupciones.

- **Diagnóstico Preciso de Errores de Entrega y Ventana de Atención WhatsApp (`customer-service-window.ts`, `delivery-error.ts`)**:
  - _Problema_: Cualquier mensaje de error devuelto por Meta que contuviera la palabra genérica "template" o "plantilla" se clasificaba indiscriminadamente como un cierre de la ventana de atención de 24 horas (`isWhatsAppSessionWindowError` retornaba `true`). Esto causaba que envíos fallidos al intentar iniciar conversaciones salientes con números nuevos (donde Meta exige iniciar con una plantilla oficial aprobada: `TEMPLATE_REQUIRED` / `"must start with an approved template"`) o fallos de indexación de chats en el gateway mostrasen de forma engañosa el banner "Ventana 24h cerrada (Requiere plantilla): Han pasado más de 24 horas desde el último mensaje del cliente", confundiendo al operador sobre el estado real de la línea y el suscriptor.
  - _Solución y Justificación_:
    1. **Restricción Contextual de Ventana (`customer-service-window.ts`)**: Se limitó la condición para que los términos "template" y "plantilla" solo califiquen como error de sesión de 24 horas si van acompañados de términos explícitos de ciclo de vida de ventana (`"24"`, `"window"` / `"ventana"`, `"expire"` / `"expir"`, `"reopen"` / `"reabrir"`, `"re-engage"`), manteniendo la compatibilidad con el código nativo 131047 y términos de 24h.
    2. **Manejo Específico de `TEMPLATE_REQUIRED` (`delivery-error.ts`)**: Se incorporó un clasificador dedicado para `TEMPLATE_REQUIRED` y `"must start with an approved template"`. Devuelve `is24h: false`, etiqueta corta `"Plantilla requerida"` y detalle explicativo: `"WhatsApp exige una plantilla oficial (Template) aprobada para iniciar una conversación nueva con este número, o no se indexó la conversación activa en Zernio (TEMPLATE_REQUIRED)."`.
    3. **Trazabilidad y Pruebas Automatizadas (`customer-service-window.test.ts`, `delivery-error.test.ts`)**: Se incorporó la suite de tests unitarios que comprueba la no colisión de `TEMPLATE_REQUIRED` con la ventana de 24h y valida el mapeo correcto de las descripciones de error para los asesores.

- **Recepción y Envío Nativo de Stickers Estilo WhatsApp (`outbound-media.ts`, `MessageMediaBody.tsx`, `ChatComposer.tsx`, `OperationalInbox.tsx`)**:
  - _Problema_: Los mensajes entrantes y salientes de tipo sticker se mostraban como texto plano `[sticker]`, fallaban visualmente como imágenes no encontradas o requerían abrir enlaces externos, impidiendo una experiencia conversacional fluida e impidiendo que los asesores envíen stickers desde la plataforma web.
  - _Solución y Justificación_:
    1. Se incorporó `sticker` como tipo válido en `MessageType` y en las reglas de carga de medios (`OUTBOUND_MEDIA_RULES`, máx. 500 KB, formatos `image/webp`, `png`, `jpg`, `jpeg`).
    2. Conversión cliente transparente mediante Canvas HTML5 (`convertImageToWebpSticker`), transformando imágenes a WebP cuadrado estándar de 512x512 con preservación de transparencia y ratio de aspecto según la especificación de WhatsApp Cloud API.
    3. Renderizado visual dedicado en `MessageMediaBody.tsx`: contenedor limpio sin bordes rígidos, centrado, con efecto zoom sutil (`hover:scale-105`), apertura en tamaño completo al hacer clic y fallback seguro si falla la imagen.
    4. Citas y previsualizaciones enriquecidas (`formatQuotedMessageSnippet`) formateadas con `💟 Sticker`.

- **Detección Automática de Enlaces Clickeables y Botón Directo para Google Maps (`LinkifiedText.tsx`, `MessageMediaBody.tsx`)**:
  - _Problema_: Las direcciones web y enlaces de ubicación compartidos por los clientes (enlaces cortos de Google Maps `maps.app.goo.gl`, `goo.gl/maps`, coordenadas numéricas o URLs de Waze) se presentaban como texto inerte, forzando a los agentes de soporte y ventas a copiar manualmente las cadenas para buscarlas en otras pestañas.
  - _Solución y Justificación_:
    1. Creación del componente `LinkifiedText` con expresión regular universal para enlaces `http://`, `https://` y prefijos `www.`, abriéndolos en pestañas seguras con `target="_blank"` y `rel="noopener noreferrer"`.
    2. Parser especializado de ubicaciones (`isGoogleMapsUrl`), detectando enlaces directos de Google Maps y Waze.
    3. Generación de un botón interactivo _"Abrir ubicación en Google Maps"_ con iconos `MapPin` y `ExternalLink`, permitiendo al asesor ubicar geográficamente al suscriptor con un solo clic.
    4. Integración universal en captions de imágenes, videos, audios, documentos, mensajes de texto y respuestas interactivas.

- **Pausa Automática de Cronómetro de SLA para Casos Pendientes y Agendados (`sla-config.ts`, `OperationalInbox.tsx`)**:
  - _Problema_: El cronómetro de SLA de atención continuaba corriendo y marcando infracciones contra los asesores en casos donde se estaba esperando respuesta del cliente (`WAITING_USER` o estado de conversación `pending`), o en casos con visitas técnicas y seguimientos agendados para días posteriores (`scheduledAt > Date.now()`), distorsionando los reportes de calidad y saturando la pestaña de desatendidas con falsos positivos.
  - _Solución y Justificación_:
    1. Se introdujo el estado `"paused"` e indicador `isPaused: true` en `calculateConversationSla`, alineado al estándar ITIL Service Desk.
    2. Si la conversación está en espera, el caso está pausado o tiene una fecha programada en el futuro, el contador se congela y muestra la insignia _"En espera"_ / _"SLA pausado"_.
    3. La pestaña _"Desatendidas"_ (`unattended`) y el contador de casos demorados excluyen automáticamente los casos con SLA pausado.

- **Alertas en Tiempo Real de SLA para Casos Sin Asignar y Botón de Atención Inmediata (`use-realtime.tsx`, `NotificationBell.tsx`, `OperationalInbox.tsx`, `ChatHeader.tsx`)**:
  - _Problema_: Cuando un caso escalaba a humano y permanecía sin asignar superando el tiempo límite de espera, los asesores ocupados en otros chats o pestañas no eran alertados oportunamente, generando demoras en la primera respuesta.
  - _Solución y Justificación_:
    1. Soporte del evento SSE `UNASSIGNED_SLA_BREACH` recibido en tiempo real.
    2. Emisión de alerta auditiva persistente, notificación nativa del navegador (`Notification`) con tag único y entrada prioritaria en la campana de notificaciones (`NotificationBell.tsx`) destacada en rojo con el tiempo de espera transcurrido.
    3. Banner de alerta superior animado en la lista de conversaciones cuando existen casos pendientes en la pestaña "Sin Asignar".
    4. Incorporación del botón directo _"Atender yo"_ en `ChatHeader.tsx` para que el agente se asigne y comience la atención inmediatamente con un clic.
    5. Normalización del filtro `isConversationHumanUnassigned` para excluir casos en automatización activa de IA o estados terminales.

- **Diferenciación Visual entre Asesores Humanos, Plantillas y Campañas Masivas (`ChatMessageItem.tsx`)**:
  - _Problema_: Al enviar una plantilla de respuesta rápida desde la interfaz de atención, el mensaje ocultaba la autoría del asesor y se mostraba bajo la etiqueta genérica "Plantilla / Campaña", dificultando la supervisión operativa y la trazabilidad de auditoría.
  - _Solución y Justificación_:
    1. Se desacopló la detección de mensajes mediante el flag `hasHumanAgent`.
    2. Los mensajes enviados por agentes humanos conservan visible su nombre en verde esmeralda y muestran una píldora secundaria discreta `"Plantilla"` solo si proviene de un template.
    3. Los mensajes de envíos masivos o automatizaciones sin agente asignado se identifican con la insignia ámbar _"Campaña Masiva"_.

- **Enrutamiento Completo de Chats en Campañas Masivas y Tipado Robusto (`CampaignWizardDialog.tsx`, `campaign.ts`)**:
  - _Problema_: El asistente de creación de campañas omitía la estructura `chatRouting` requerida por el backend para determinar el estado inicial del chat y la delegación de respuestas (a bot o asesor). Asimismo, la ausencia del tipo en `CreateCampaignPayload` originaba errores de compilación TypeScript.
  - _Solución y Justificación_:
    1. Declaración de `CampaignChatRouting` en el modelo de dominio `campaign.ts` e incorporación en `CreateCampaignPayload`.
    2. Envío de `chatRouting` con `initialStatus`, `keepAssignedToUser`, `delegateToBot` y `forceChatUpdate` al crear campañas masivas.

- **Validación UUID y Prevención de Errores 500 en Directorio de Departamentos (`department-mocks.ts`, `DepartmentsDirectoryPanel.tsx`)**:
  - _Problema_: Al guardar cambios en departamentos que tenían cargados casos plantilla de facturación, se enviaban identificadores simulados como `"mock-case-1"` al backend, provocando errores `500 invalid input syntax for type uuid: "mock-case-1"` en PostgreSQL.
  - _Solución y Justificación_:
    1. Eliminación de IDs artificiales en `MOCK_FACTURACION_CASES`.
    2. Implementación de validación `UUID_REGEX` en `DepartmentsDirectoryPanel.tsx` para filtrar cualquier ID no conforme antes de enviar el payload, delegando la generación de UUIDs al backend.
    3. Carga asíncrona de casos reales desde la API cuando la caché no posee UUIDs válidos.

## [0.2.26] - 2026-11-12

### Added & Improved

- **Soporte visual de citas de mensajes (Reply-To) y reenvíos (Forwarded) estilo WhatsApp (`conversation.ts`, `ChatMessageItem.tsx`, `ChatComposer.tsx`, `conversation.gateway.ts`, `use-operational-inbox.ts`, `OperationalInbox.tsx`)**:
  - **Etiqueta visual de Reenviado**: Muestra el icono de flecha hacia adelante y la leyenda _"Reenviado"_ en la cabecera de las burbujas para mensajes con `isForwarded: true`.
  - **Tarjeta de cita integrada en burbuja**: Renderiza una tarjeta de mensaje citado con borde lateral acentuado, autor original y extracto del contenido (`formatQuotedMessageSnippet`), con clic interactivo para saltar y resaltar suavemente el mensaje original en el historial del chat.
  - **Acción rápida para responder/citar desde la interfaz**: Botón flotante de respuesta (`Reply`) en cada mensaje que monta automáticamente la barra de cita previa sobre el compositor de texto.
  - **Compositor con vista previa de cita y cancelación rápida**: Muestra a quién se está respondiendo y permite enviar el reply asociando `replyToMessageId`, o descartar la cita con un clic.

- **Panel de Administración Telegram Ops & Centinela (`/configuracion` → `TelegramSettingsCard`)**:
  - **Estado visual explícito y control maestro (`TelegramCardHeader`)**: Indicadores gráficos claros (`Activo en Vivo` / `Centinela Activo` con pulso animado vs `Inactivo / En Pausa` / `Centinela Inactivo`) y banner de advertencia con activación rápida (`TelegramInactiveBanner`) cuando la integración está apagada.
  - **Barra flotante unificada de guardado (`TelegramSaveFooter`)**: Reemplaza avisos redundantes de guardado por una única barra flotante persistente al detectar cambios sin confirmar, con acciones de descartar y guardar.
  - **Credenciales, autodetección y URL pública (`TelegramCredentialsSection`)**: Sanitización automática de `botToken` enmascarado antes de enviar pruebas en vivo, botón de detección automática de grupos (`POST /api/admin/settings/telegram/detect-chat`), autoactualización reactiva de `defaultChatId` ante migración a supergrupo (`migratedToChatId`), campo `frontendUrl` para enlaces de botones de Telegram hacia la SPA, y guía interactiva paso a paso (`TelegramOnboardingGuide`).
  - **Modos de recepción y Temas dinámicos (`TelegramTopicsSection`)**: Selector segmentado entre **Modo Chat Único / General** y **Modo Temas / Foros**, gestión CRUD de temas por categoría (`SLA`, `INFRASTRUCTURE`, `DIGEST`, `QUEUE`, `QUALITY`, `GENERAL`), restablecimiento a valores por defecto y prueba individual por `threadId`.
  - **Pulso Operativo y Centinela Reactivo (`TelegramDigestSection`, `TelegramSentinelRulesSection`)**: Configuración de horarios de pulso programado (`digestHours`), zona horaria (`timeZone`), disparo manual inmediato, y gestión dinámica de reglas del Centinela con simulación en vivo por categoría (`SLA`, `INFRASTRUCTURE`, `QUEUE`).
  - **Copilot IA y Webhook (`TelegramCopilotWebhookSection`)**: Habilitación de comandos interactivos, Copilot IA y sincronización de webhook con Telegram Bot API.
- **Refactorización SRP, Limpieza ESLint & Sincronización de Documentación**:
  - Extracción del estado y acciones de `TelegramSettingsCard.tsx` hacia `src/modules/settings/application/use-telegram-settings.ts`, constantes y helpers en `src/modules/settings/domain/telegram-settings.defaults.ts` y subcomponentes presentacionales bajo `src/modules/settings/ui/telegram/` (todos por debajo de `max-lines <= 400`).
  - Actualización de `docs/FOLDER_STRUCTURE.md` y `docs/spec/06_BACKEND_GAPS.md` (estado de `/campanas` y `/api/quality/*`) y limpieza de warnings de ESLint no destructivos.

- **Corrección de latencia, bloqueo UI y fugas de memoria en bandeja operativa (`use-operational-inbox.ts`, `http-client.ts`, `OperationalInbox.tsx`, `CasePanel.tsx`, `WhatsAppAudioPlayer.tsx`, `use-realtime.tsx`)**:
  - Timeouts por defecto (`20000 ms`, `60000 ms` en sincronización externa/diagnóstico) y soporte de `AbortSignal` para cancelar peticiones obsoletas al cambiar rápido entre conversaciones.
  - Limpieza inmediata de estado al cambiar de conversación, carga con `Promise.allSettled` sin bloquear UI por `markAsRead`, esqueleto `loadingThread` en `CasePanel`, apertura inmediata del panel cuando existe `selected.activeCase`, debounce de `reload({ silent: true })` fuera de `busy`/`sending`, estabilidad de suscripción SSE con `activeCaseIdRef`, y cierre diferido en `handleComplete` para evitar bloqueos de Portal Radix.
  - Límite LRU de 40 entradas en `audioBlobCache`, cierre garantizado en `finally` y reutilización singleton de `AudioContext` en `use-realtime` + limpieza de blobs/timers al desmontar la bandeja.
  - **Auto-scroll determinístico del hilo (`use-chat-auto-scroll.ts`, `OperationalInbox.tsx`)**: reemplazo de `behavior: "smooth"` por anclaje instantáneo con `ResizeObserver` sobre contenedor y contenido para absorber cargas tardías de imágenes/banners al cambiar de conversación o enviar mensajes, respetando el scroll manual hacia arriba y la carga de mensajes anteriores.
  - **Aislamiento estricto de cliente/caso por conversación (`OperationalInbox.tsx`, `use-operational-inbox.ts`, `CasePanel.tsx`, `customer.gateway.ts`)**: `selectedCustomer` vinculado al `conversationId` activo (nunca visible entre transiciones), cancelación `AbortController` al consultar contacto, limpieza síncrona de hilo/casos/resumen en `selectConversation`, filtro explícito por `conversationId` en `activeCase`, guard de `caseId` en `loadCaseSummary`, cierre de modales al cambiar de conversación y `key` por `selectedId` en `ChatHeader`, `CasePanel`, `CaseSummaryDialog` y `ContactDialog`.
  - **Cierre inmediato de casos sin parpadeo en bandeja (`use-operational-inbox.ts`, `conversation.gateway.ts`, `OperationalInbox.tsx`)**: actualización optimista instantánea al completar/cancelar/cerrar (`status: "resolved"` / `"closed"` y `activeCaseId: null`), control de secuencia `reloadSeqRef` + `AbortController` en `listConversations` para descartar respuestas obsoletas en vuelo que hacían reaparecer casos cerrados y eliminación del doble `reload` paralelo al completar o cerrar.
  - **Motivos claros en atención humana (`escalation-reason.ts`, `ConversationListItem.tsx`, `ChatHeader.tsx`, `CasePanel.tsx`)**: diferenciación visual explícita entre fallo de IA/sistema externo (`danger`), falta de comprensión de IA / espera en cola de agentes (`warning`), solicitud de asesor / atención directa / control manual (`info`), tanto en badges compactos como en banner explicativo del caso.

## [0.2.25] - 2026-11-11

### Added & Fixed

- **Homogeneización y Corrección Global de Reglas ESLint/Prettier (`npm run format`, `eslint`)**:
  - _Problema_: Al ejecutar la suite de verificación de calidad (`npm run lint`), el proceso fallaba con código de salida `1` debido a **364 errores** de formato detectados por la regla `prettier/prettier` de `eslint-plugin-prettier`. Estas fallas se concentraban en 18 archivos fuente (componentes UI, servicios de exportación, tests unitarios y hooks) por discrepancias en saltos de línea de plantillas de texto, sangría y trailing spaces, bloqueando el pipeline de CI/CD.
  - _Solución y Justificación_:
    1. **Estandarización Automatizada**: Se ejecutó el formateo global (`npm run format`), aplicando de manera uniforme las reglas de estilo definidas en `.prettierrc` (comillas dobles, ancho de línea de 100 caracteres, trailing commas y sangría consistente de 2 espacios).
    2. **Justificación del Cambio**: Al estar `eslint-plugin-prettier` integrado como regla bloqueante en `eslint.config.js`, cualquier discrepancia tipográfica genera un error que detiene el despliegue automático. El cambio armoniza el estilo en todo el proyecto sin modificar la lógica operativa de los componentes ni alterar el comportamiento en tiempo de ejecución.
    3. **Verificación de Calidad**:
       - `npm run lint`: 0 errores (código de salida 0).
       - `npm run typecheck`: 0 errores de tipado en TypeScript.
       - `npm test`: 450 tests unitarios pasando en 83 suites de Vitest.

- **Descarga Nativa de Destinatarios Fallidos a Microsoft Excel (.xlsx) y Traducción de Errores al Español (`CampaignDetailsDrawer.tsx`, `CampaignRecipientsTable.tsx`, `delivery-errors.ts`)**:
  - _Problema_:
    1. Al presionar el botón "Descargar fallidas", aparecía una notificación _"No hay contactos fallidos para descargar"_ a pesar de que el embudo y la tabla mostraban 3 contactos fallidos. Esto ocurría porque el filtro evaluaba `r.status === 'failed'` de forma sensible a mayúsculas, mientras que la API entrega `'FAILED'`.
    2. Los archivos CSV descargados mostraban todas las columnas amontonadas en la columna A al abrirse en Microsoft Excel en español (debido a la discrepancia entre comas y punto y coma en configuraciones regionales de Windows).
    3. Los motivos de fallo aparecían en inglés técnico crudo devuelto por Meta (ej. `"In order to maintain a healthy ecosystem engagement, the message failed to be delivered. (Meta Error 131049)"`), resultando incomprensibles para los asesores y supervisores comerciales.
  - _Solución y Justificación_:
    1. **Normalización Case-Insensitive del Estado**:
       - Se corrigió el filtro en `CampaignDetailsDrawer.tsx` usando `(r.status || "").toLowerCase() === "failed" || (r.status || "").toLowerCase() === "skipped"`, detectando de forma confiable todos los contactos fallidos sin importar mayúsculas/minúsculas.
    2. **Exportación Nativa a Microsoft Excel (.xlsx)**:
       - Se implementó la generación directa de archivos `.xlsx` usando la librería `xlsx` (`XLSX.writeFile`).
       - El reporte contiene 4 columnas estructuradas con anchos visuales auto-ajustados: `Teléfono`, `Nombre`, `Motivo del Fallo` y `Fecha de Envío`, abriendo limpiamente en Excel sin solapamiento de texto ni problemas de delimitadores.
       - Se preservó una opción secundaria para CSV formateado con `sep=;\n`, delimitador `;` y BOM UTF-8 (`\uFEFF`).
    3. **Traducción Integral de Errores de Meta al Español (`delivery-errors.ts`)**:
       - Se creó el módulo de traducción en frontend que traduce códigos y descripciones de Meta Cloud API (`131049` límite de marketing, `131047` ventana 24h, `131026` sin WhatsApp, `131056` variables, `130429` rate limit, etc.).
       - En el caso del error `131049`, se explica claramente: _"Límite de protección de Meta: Meta bloqueó la entrega para evitar saturar al destinatario con mensajes de marketing/campaña (Error Meta 131049)"_.
       - Tanto la tabla de destinatarios (`CampaignRecipientsTable.tsx`), el modal de detalle del mensaje y el archivo Excel exportado muestran la causa en español claro.

## [0.2.24] - 2026-11-09

### Added & Improved

- **Badges de Estado y Priorización Activa en Ficha de Contratos (`CasePanel.tsx`, `ContactDialog.tsx`)**:
  - _Problema_: En el panel de atención de casos (`CasePanel`) y en la ficha de detalle del cliente (`ContactDialog`), los contratos de clientes históricos se listaban sin distinguir claramente contratos cancelados o anulados de contratos en operación. Además, el selector por defecto tomaba el primer contrato sin priorizar los activos.
  - _Solución_:
    1. **Preselección y Badges en `CasePanel.tsx`**:
       - Búsqueda y preselección del contrato activo (`c.status === 'active' || c.status === 'activo'`) al cargar el panel de caso.
       - Badges visuales en los botones de alternancia de contrato: `[ACTIVO]` en esmeralda y `[ANULADO]` / `[RETIRADO]` en rojo tenue destructivo para claridad inmediata del asesor.
    2. **Ordenamiento y Normalización en `ContactDialog.tsx`**:
       - Ordenamiento prioritario que ubica los contratos activos al inicio de la lista de contratos ISP.
       - Normalización case-insensitive del estado (`ACTIVO` / `activo`) asegurando badges cromáticos correctos.

- **Exportación Ejecutiva de Métricas a Excel (.xlsx multi-pestaña) y Reporte PDF / Imprimible (`AnalyticsPrintReportModal.tsx`, `analytics-export.service.ts`, `analytics-translations.ts`, `DashboardOverview.tsx`, `AnalyticsDashboard.tsx`)**:
  - _Problema_:
    1. El sistema carecía de una herramienta para exportar o imprimir reportes ejecutivos consolidados para reuniones gerenciales y auditorías operativas.
    2. Al desplegar el modal de vista previa imprimible, el contenedor padre con animación CSS (`animate-fade-up` con `transform`) creaba un nuevo _containing block_ para `position: fixed`, desplazando el modal hacia abajo y cortándolo en pantallas estándar o móviles.
    3. Métricas en cero o asesores sin actividad mostraban `N/D` (confundible con error de datos) en tiempos de espera y atención.
    4. La tabla de motivos de escalamiento mostraba filas duplicadas para un mismo motivo (ej: _"Caso resuelto"_ repetido) debido a que la consulta SQL agrupaba por `(reason, workflow_type)` pero la UI omitía la columna de proceso.
    5. Los tiempos de resolución y atención se expresaban en segundos crudos (ej: `6763s`), dificultando la lectura ágil.
    6. Desde el dashboard principal (`/`) no existía acceso directo al reporte gerencial sin navegar hasta analíticas.
  - _Solución_:
    1. **Exportación Multi-Pestaña a Excel (`analytics-export.service.ts`)**:
       - Generación de archivo Excel nativo estructurado en 4 hojas temáticas: _Resumen Ejecutivo_, _Capacidad y Saturación_, _Rendimiento Asesores_ y _Motivos y Tráfico_.
    2. **Modal Ejecutivo Imprimible / PDF con React Portal (`AnalyticsPrintReportModal.tsx`)**:
       - Renderizado desacoplado mediante `createPortal(modalContent, document.body)` para escapar de la trampa de _containing block_ CSS, asegurando centrado responsivo absoluto (Mobile-first, 320px hasta 4K/Ultrawide `xl:max-w-6xl`).
       - Encabezado sticky con controles de descarga (`Excel`, `Imprimir / PDF`, `Cerrar`) y área de lectura con scroll independiente (`max-h-[84vh]`).
       - Reglas `@media print` optimizadas para hojas tamaño A4 vertical con saltos de página limpios (`break-inside: avoid`) y márgenes balanceados.
    3. **Semáforo de Capacidad Instalada y Saturación por Área**:
       - Sección _"5. Capacidad Instalada y Semáforo de Saturación por Área"_ que desglosa en tiempo real cupos por asesor, asesores en turno, cupo total instalado, casos activos atendidos, ocupación porcentual (%) y estado de saturación operativo.
    4. **Formateo Humano de Tiempos y Consolidación de Motivos (`analytics-translations.ts`)**:
       - Conversión de segundos y minutos a formato legible (ej: `6763s` $\to$ `1h 53m`, `0 seg (inmediato)` para esperas nulas, `-` para asesores sin actividad).
       - Consolidación y reagrupación de motivos duplicados sumando frecuencias y recalculando porcentajes relativos en el cliente.
    5. **Acceso Rápido desde Cockpit Operativo (`DashboardOverview.tsx`)**:
       - Botón directo _"Reporte Ejecutivo"_ en el encabezado del panel principal (`/`).

- **Indicadores Visuales de Reintento Secuencial en Campañas Masivas (`CampaignRecipientsTable.tsx`, `campaign.ts`)**:
  - Incorporación de insignias y tooltips que indican el número de reintento (`retryCount`/`maxRetries`), próxima fecha de ejecución y último error cuando un envío sufre un fallo transitorio de WhatsApp.

## [0.2.23] - 2026-11-07

### Improved & Fixed

- **Badge Distintivo para Mensajes de Plantilla y Campañas Masivas (`ChatMessageItem.tsx`)**:
  - _Problema_: Los mensajes salientes automáticos generados por plantillas de cobro o campañas (`m.author === 'agent' && !m.agentId`) mostraban un encabezado en mayúsculas `"AGENTE"`, generando confusión visual al hacer creer a los operadores que un humano había enviado el mensaje de forma manual.
  - _Solución_: Se implementó un badge visual distintivo con ícono y tonalidad ámbar `📢 Plantilla / Campaña`, reservando el nombre del asesor únicamente para respuestas enviadas por humanos reales con `agentId`.

- **Previsualizaciones Multimedia Humanas estilo WhatsApp en Bandeja (`message-preview-format.tsx`, `ConversationListItem.tsx`, `conversation.ts`)**:
  - _Problema_: En la lista de conversaciones de la bandeja, cuando el último mensaje era un medio, se renderizaba texto crudo como `[image]`, `[audio]` o nombres de archivo crudos sin contexto ni iconos.
  - _Solución_: Módulo unificado `message-preview-format.tsx` que detecta el tipo de mensaje y renderiza iconos de Lucide con etiquetas amigables en español (📷 Foto, 🎵 Audio, 🎥 Video, 📄 Documento, 📍 Ubicación, 💟 Sticker) y la leyenda o pie de foto si existe.

- **Modularización y Corrección Gráfica en Campañas y Saturación de Departamentos (`DepartmentSaturationGrid.tsx`, `DepartmentSaturationCard.tsx`, `CampaignsTableRow.tsx`)**:
  - _Problema_:
    - `DepartmentSaturationGrid.tsx` excedía el límite arquitectónico de 400 líneas.
    - En el catálogo de campañas, una campaña con conteo no sincronizado mostraba progreso negativo `"-1/287"` sin barra de progreso visual.
  - _Solución_:
    - Extracción de `DepartmentSaturationCard.tsx` (225 líneas) manteniendo `DepartmentSaturationGrid.tsx` en 335 líneas.
    - Sanitización de contadores con `Math.max(0, count)` e inclusión de barra de progreso visual animada con porcentaje en `CampaignsTableRow.tsx`.

## [0.2.22] - 2026-11-07

### Refactored

- **Arquitectura Master-Detail y Optimización de Rendimiento en Departamentos y Áreas (`DepartmentsDirectoryPanel.tsx`, `DepartmentCasesDrawer.tsx`, `DepartmentFormCard.tsx`, `DepartmentCaseFormCard.tsx`, `DepartmentsTable.tsx`)**:
  - _Problema_:
    - **Lag severo al tipear o estirar el textarea**: En departamentos con gran volumen de casos (ej. Facturación con 260 casos), todos los inputs y textareas residían en un único array de estado monolítico. Cada pulsación de tecla o redimensionamiento disparaba un re-render de 260 componentes hijos y reflow del DOM en el navegador.
    - **Pérdida de contexto por expansión inline en tablas**: Al hacer clic en un departamento para ver sus casos, se insertaba una grilla masiva de 260 tarjetas dentro de una fila `<tr>`, empujando la tabla hacia abajo por kilómetros de scroll sin posibilidad de volver fácilmente a los demás departamentos.
    - **Componentes alargados y desproporcionados**: Los inputs y tarjetas se extendían al 100% del viewport en monitores panorámicos, dejando enormes espacios vacíos.
  - _Solución_:
    - **Panel Lateral Deslizante (Drawer / Sheet con Radix UI)** (`DepartmentCasesDrawer.tsx`):
      - La tabla principal de departamentos se mantiene estática, limpia y acotada (`max-w-7xl`).
      - Al hacer clic en "Ver casos" o en el badge interactivo de un departamento, se abre un Drawer lateral con scroll independiente, barra de búsqueda reactiva por motivo o síntoma, filtros por tipo de atención (`Todos`, `🤖 IA`, `👤 Humano`) y paginación de 12 casos por página.
      - Botón sticky visible de "Cerrar / Volver a departamentos" para nunca perder la ubicación.
    - **Aislamiento de Componentes y Paginación en Formulario** (`DepartmentFormCard.tsx`, `DepartmentCaseFormCard.tsx`):
      - Tarjetas de caso memoizadas con `React.memo` para que editar o redimensionar un textarea solo re-renderice esa tarjeta individual.
      - Paginación interna de casos en el formulario (8 por página) con buscador rápido: solo 8 textareas residen en el DOM al mismo tiempo en vez de 260, eliminando el lag al 100%.
    - **Modularización Estricta (< 400 líneas por archivo)**:
      - Desacoplamiento del archivo monolítico original de 980 líneas en 5 módulos enfocados de alta cohesión.

## [0.2.21] - 2026-11-07

### Improved

- **Notificaciones y Toasts Ejecutivos con Datos de Alto Valor y Eliminación de UUIDs (`RealtimeToastCard.tsx`, `use-realtime.tsx`, `NotificationBell.tsx`, `sonner.tsx`)**:
  - _Problema_:
    - Al escalar un caso o asignarse a un asesor, los toasts y notificaciones mostraban un UUID truncado incomprensible (`Conversación a1d91fbf… requiere atención`).
    - El diseño visual del toast era una alerta genérica en bloque amarillo pastel apagado (estilo Sonner `richColors` por defecto), sin jerarquía visual ni contexto operativo.
    - La campanita de notificaciones solo listaba textos planos sin información del cliente ni del motivo del escalamiento.
  - _Solución_:
    - **Tarjetas Toast Ejecutivas (`RealtimeToastCard.tsx`)**:
      - Sustitución de alertas genéricas por tarjetas SaaS con diseño limpio, backdrop-blur y borde sutil.
      - Acentos cromáticos según la naturaleza del evento: ámbar para escalamiento humano, esmeralda para asignación de caso y cyan para recordatorios programados.
      - Datos de negocio destacados: Nombre del cliente, número de WhatsApp formateado (`+593 987 654 321`), badge con motivo pedagógico legible (ej. "Reclamo reiterado", "SLA excedido", "Falla técnica no resuelta") y hora relativa.
      - Botón de acción directa interactivo (`[Atender Caso]`, `[Ver Chat]`) con redirección inmediata a `/bandeja?conversationId=...`.
    - **Centro de Notificaciones Enriquecido (`NotificationBell.tsx`)**:
      - Cada ítem del menú desplegable incluye ahora avatar con iniciales, nombre del cliente, teléfono formateado y badge tipificado con el motivo del escalamiento.
    - **Estilizado Elegante en Sonner (`sonner.tsx`, `__root.tsx`)**:
      - Eliminación de `richColors` para evitar fondos pasteles planos; incorporación de `closeButton`, sombras profundas (`shadow-2xl`) y esquinas redondeadas (`rounded-xl`).
    - **Backend Enriquecido (`realtime-broadcaster.ts`, `escalation.service.ts`)**:
      - Propagación de `customerName`, `customerPhone` y `reason` en los eventos `CASE_ESCALATED` y `HUMAN_ASSIGNED`.

## [0.2.20] - 2026-11-07

### Fixed

- **Actualización reactiva de tabla y ranking al volver de un reanálisis de calidad (`use-quality-board.ts`, `QualityBoard.tsx`, `use-quality-review-detail.ts`)**:
  - _Problema_: Al solicitar un reanálisis con IA o actualizar notas/estado dentro de `QualityReviewDetail` y regresar al ranking/tabla de calidad mediante "Volver al ranking", la tabla mantenía el score y estado previo. El usuario debía presionar F5 manualmente para ver reflejados los cambios.
  - _Causa Raíz_:
    1. Al abrir el detalle, `QualityBoard` pausaba el polling (`pausePolling: true`) en `useQualityBoard`.
    2. Al presionar "Volver al ranking", `pausePolling` regresaba a `false`, pero no existía ningún efecto que disparase un `reload()` inmediato de la lista de revisiones y estadísticas.
    3. Si `pendingCount === 0`, el intervalo de sondeo estaba inactivo, dejando el estado local de `reviews` estancado en la carga inicial.
    4. En el mock de prueba interactivo, la acción `reanalyze` emitía un toast pero no alternaba el score ni mutaba el estado de la revisión en memoria.
  - _Solución_:
    - Optimización quirúrgica de red (`hasMutated`): `useQualityReviewDetail` trackea si hubo mutación (`submitNote`, `markReviewed`, `reanalyze`, `requestOnDemand`). Al presionar "Volver al ranking", `QualityBoard` solo ejecuta el `reload({ silent: true })` si `mutated === true`, ahorrando peticiones innecesarias cuando el usuario solo entra a consultar el chat.
    - Simulación interactiva de reanálisis en `use-quality-review-detail.ts`: al reanalizar el mock `MOCK_QUALITY_REVIEW_ID`, se recalcula dinámicamente el puntaje (alternando 48 y 85/100) y se sincroniza inmediatamente tanto en la vista de detalle como en la tabla principal.
    - Tests unitarios agregados en `use-quality-board.test.ts` y `use-quality-review-detail.test.ts`.

## [0.2.19] - 2026-11-07

### Improved

- **Formato comparativo lado a lado de hallazgos, botones compactos y tipificación de faltas (`QualityFindingsList.tsx`, `quality-mocks.ts`)**:
  - _Contexto y Feedback_:
    1. La tarjeta del mensaje era excesivamente alargada y no se percibía como un botón interactivo.
    2. En el hallazgo de descuido/abandono, se citaba incorrectamente una frase del cliente como si fuera mensaje del asesor, cuando la falta real fue la demora de 45 minutos sin responder tras el reclamo del usuario.
    3. El componente se extendía demasiado en vertical en pantallas medianas y grandes, necesitando una comparativa directa entre lo detectado y la acción de mejora sin perder responsividad en pantallas pequeñas.
  - _Implementación_:
    - **Diseño Comparativo Lado a Lado (`grid-cols-1 md:grid-cols-2`)**:
      - Columna izquierda: **Lo detectado** con identificación clara del origen (mensaje auditado del asesor vs reclamo del cliente por demora) y diagnóstico puntual del problema.
      - Columna derecha: **Acción de mejora y solución sugerida** con tarjeta esmeralda que incluye la pauta consultiva y el ejemplo exacto de redacción recomendada.
      - En pantallas móviles y pequeñas (`grid-cols-1`) se apila ordenadamente manteniendo legibilidad total.
    - **Botones con Aspecto Real**:
      - Sustitución de barras alargadas por botones estándar compactos (`[Ver en chat]` y `[Objetar]`) con iconos, bordes, sombras y retroalimentación activa al clic.
    - **Tipificación Clara de Faltas**:
      - Badges e iconos diferenciados: `🚨 Desatención / Abandono SLA` (reloj y rojo), `⚡ Ineficiencia Operativa` (rayo y ámbar), `⚠️ Jerga / Explicación Defensiva` (alerta y púrpura), `⛔ Falta de Respeto / Agresión`.
      - En `quality-mocks.ts`: vinculación del abandono al mensaje de queja real por los 45 min de silencio (`mock-msg-20`).

## [0.2.18] - 2026-11-07

### Improved

- **Navegación interactiva de hallazgos al timeline y tarjeta ejecutiva de mensaje auditado (`QualityFindingsList.tsx`, `QualityReviewDetail.tsx`, `QualityTimelineMessage.tsx`, `QualityStructuredAnalysis.tsx`)**:
  - _Contexto y Objetivo_: El usuario solicitó eliminar los símbolos de comillas tipográficas planas (`«...»`), diseñar una tarjeta ejecutiva que remarque el mensaje auditado de forma verdaderamente profesional y permitir que al hacer clic en ese mensaje, la interfaz lo traslade inmediatamente al momento exacto de la conversación para comprender el contexto de por qué el asesor respondió eso.
  - _Implementación_:
    - **Tarjeta Interactiva de Cita (`QualityFindingsList.tsx`)**:
      - Eliminación total de comillas angulares planas `«...»`.
      - Borde acentuado de 4px con el color de severidad (`border-l-danger` / `border-l-amber-500`) y fondo diferenciado con efecto card contrastada.
      - Indicador interactivo `Ver en conversación ↗` con animación hover.
      - Toda la tarjeta del mensaje es clickeable (`cursor-pointer`) con el hint `📍 Click para saltar al momento exacto de la charla`.
    - **Navegación con Resaltado Dinámico en Timeline (`QualityReviewDetail.tsx`, `QualityTimelineMessage.tsx`)**:
      - Al hacer clic en cualquier hallazgo o en su botón "Ver en chat", la vista hace scroll suave directo hacia el mensaje en el timeline.
      - El mensaje auditado en el timeline se ilumina activamente con un anillo pulsante (`ring-4 ring-primary/80 scale-[1.03] shadow-md animate-pulse`) durante 3.5 segundos, permitiendo identificar de un vistazo el mensaje y todo el diálogo previo y posterior.
    - **Limpieza visual en análisis estructurado (`QualityStructuredAnalysis.tsx`)**:
      - Sustitución de comillas de texto plano en ejemplos de respuesta por burbujas de mensaje limpias con icono `MessageSquare`.

## [0.2.17] - 2026-11-07

### Improved

- **Rediseño visual no redundante del Análisis de Calidad y Observaciones (`QualityFindingsList.tsx`, `QualitySummaryCard.tsx`, `QualityStructuredAnalysis.tsx`, `QualityReviewDetail.tsx`)**:
  - _Contexto y Problema_: La columna de auditoría presentaba información cuadruplicada: (1) tarjeta de faltas graves, (2) tarjeta de puntos a mejorar, (3) lista global de puntos a mejorar en texto dentro de la síntesis, (4) nota de eficiencia repetida 3 veces, y (5) lista idéntica de hallazgos al pie. Además, las citas de los mensajes del asesor se limitaban a comillas tipográficas planas (`«...»`), sin una interfaz gráfica que diferenciara claramente los mensajes auditados de las indicaciones pedagógicas.
  - _Resolución Arquitectónica_:
    - **Nuevo componente `QualityFindingsList.tsx` (Unificación de Hallazgos)**:
      - Cero duplicación: reemplaza las tres listas redundantes en una sola sección visual e interactiva.
      - Citas gráficas de chat: cada mensaje auditado se enmarca en una burbuja con icono, tipografía destacada y etiqueta de mensaje de asesor.
      - Diagnóstico preciso: problema puntual marcado con icono de alerta (rojo para faltas graves, ámbar para oportunidades de mejora).
      - Indicación correctiva: tarjeta esmeralda con icono de bombilla (`💡 Acción recomendada / Debió decir:`).
      - Acciones integradas en cada tarjeta: botón `[Ver en chat]` con scroll al mensaje en timeline y botón `[Objetar]` con deep-link al chat interno.
    - **`QualitySummaryCard.tsx` deduplicado**:
      - Tarjeta de eficiencia operativa única, concisa y ejecutiva.
      - Eliminación de bloques redundantes previos de faltas graves y puntos a mejorar planos.
    - **`QualityStructuredAnalysis.tsx` enfocado en tramos**:
      - Eliminación del volcado de notas generales globales que repetían los puntos a mejorar.
      - Estructuración de tramos con contexto concreto del cliente, evaluación de la atención del asesor y ejemplo exacto de redacción recomendada.
    - **`QualityReviewDetail.tsx`**:
      - Eliminada la lista repetida de hallazgos que ocupaba espacio al pie de la columna.

## [0.2.16] - 2026-11-07

### Added

- **Mocks realistas para pruebas de scroll y auditoría en chats extensos (`quality-mocks.ts`, `quality-mock-messages.ts`, `quality.gateway.ts`, `use-quality-review-detail.ts`, `QualityBoard.tsx`)**:
  - _Contexto y Objetivo_: Permitir verificar y validar de forma exhaustiva el comportamiento del scroll independiente por componentes en la vista de detalle de calidad (`/calidad?reviewId=...`) frente a conversaciones largas reales sin requerir inserciones ni alterar la base de datos de producción.
  - _Implementación_:
    - **`quality-mock-messages.ts`**: Definición de 34 mensajes de WhatsApp con flujo técnico realista que recrea el escenario de las capturas:
      - Interacciones entre cliente y asesor auditado ("ADRIANA CHALAVARRI").
      - Chips de transferencia de sistema ("Caso transferido a Adriana Chalavarri...").
      - Demoras de SLA con etiquetas automáticas (`Transcurrieron 1h 15m`, `Transcurrieron 45 min`, etc.).
      - Contenidos multimedia variados con previsualización (imágenes y videos adjuntos).
    - **`quality-mocks.ts`**: Revisión completa de calidad con ID `mock-chat-largo-scroll`:
      - 34 mensajes auditados en 3 tramos (chunks de 15 msgs).
      - Score de 48 ("Revisar") y notas de eficiencia.
      - 3 hallazgos tipificados (Ineficiencia operativa, Abandono de SLA y Justificación técnica defensiva) enlazados a sus mensajes exactos en el timeline.
      - 2 notas de coaching registradas con fechas reales.
      - Desglose estructurado de los 3 tramos con detección de faltas, contexto del abonado, recomendaciones pedagógicas y ejemplos textuales de respuesta adecuada.
    - **Integración fluida en Gateway y UI**:
      - `quality.gateway.ts`: Atiende `mock-chat-largo-scroll` de forma local e inmediata sin peticiones de red; incluye el caso en `listQualityReviews` cuando los filtros lo permiten; soporta agregación de notas de coaching y marcado de revisión.
      - `use-quality-review-detail.ts`: Carga automáticamente los 34 mensajes para `mock-chat-largo-scroll`.
      - `QualityBoard.tsx`: Incorpora acceso directo mediante botón en el banner superior (`🧪 Probar Scroll (34 msgs)`) para abrir la prueba en un solo clic.

### Added & Improved

- **Scroll independiente por componentes y análisis ejecutivo estructurado en Detalle de Calidad (`QualityReviewDetail.tsx`, `QualitySummaryCard.tsx`, `QualityStructuredAnalysis.tsx`)**:
  - _Contexto y Problema_:
    1. Al abrir la auditoría de un caso en `/calidad`, la columna derecha de análisis y la columna izquierda del timeline forzaban un scroll general sobre toda la ventana del navegador. El supervisor perdía de vista la barra de acciones superior y la cabecera del chat, teniendo que desplazarse verticalmente por toda la pantalla en lugar de scrollear cada panel por separado.
    2. La síntesis y análisis de la IA se volcaban como un bloque plano y denso de texto gris (`whitespace-pre-wrap`), obligando al supervisor a leer línea por línea sin destacar faltas graves, conductas sancionables, recomendaciones pedagógicas ni ejemplos prácticos.
  - _Causa Raíz_:
    1. `QualityReviewDetail` y su `<section>`/`<aside>` no delimitaban una altura fija ligada al viewport (`h-[calc(100dvh-130px)] max-h-[calc(100dvh-130px)] overflow-hidden`). La columna derecha crecía libremente según el contenido, desbordando el contenedor principal de `AppShell`.
    2. `QualitySummaryCard` carecía de un parser estructurado para descomponer las secciones de la evaluación (`FALTAS DETECTADAS`, `CONTEXTO Y MOTIVO`, `RECOMENDACIÓN PEDAGÓGICA`, `Ejemplo de respuesta adecuada`, `Puntos a mejorar`), renderizando todo el `review.summary` en un único contenedor sin tipografía jerárquica.
  - _Resolución_:
    1. **Scroll independiente por componentes**:
       - `QualityReviewDetail`: Anclado con `h-[calc(100dvh-130px)] max-h-[calc(100dvh-130px)]` y barra superior fija (`shrink-0`).
       - Columna izquierda (Timeline): `h-full flex flex-col overflow-hidden` con su lista de mensajes en `flex-1 min-h-0 overflow-y-auto`.
       - Columna derecha (Auditoría): `h-full flex flex-col overflow-hidden` con contenedor interno en `flex-1 min-h-0 overflow-y-auto`. Ambos paneles operan de forma independiente sin mover la ventana.
    2. **Nuevo componente `QualityStructuredAnalysis`**:
       - Segmentación automática de tramos (`Tramo 1`, `Tramo 2`, etc.) con selector interactivo.
       - Bloques visuales de alto impacto:
         - **Faltas u Oportunidades**: Cuadro de alerta con borde rojo/ámbar e iconos de advertencia cuando se detectan fallas, o indicador verde de conducta correcta cuando no hay faltas. Resaltado con etiquetas en negrita sobre términos críticos (`agresividad`, `ineficiencia`, `falta de respeto`, `desatención`).
         - **Contexto y Motivo**: Cuadro informativo con acento azul/cielo destacando la solicitud real del cliente.
         - **Recomendación Pedagógica**: Cuadro de coaching con acento esmeralda y palabras clave remarcadas.
         - **Ejemplo Exacto de Respuesta**: Burbuja destacada con estilo de mensaje de WhatsApp/chat que muestra cómo debió responder el asesor.
       - Citas (`«...»` o `'...'`) y pasos numerados (`1)`, `2)`) estilizados con insignias gráficas.

## [0.2.14] - 2026-11-06

### Added & Improved

- **Feedback visual de carga en filtros y modernización de loaders gráficos en Supervisión de Calidad (`QualityFiltersBar.tsx`, `QualityReviewsTable.tsx`, `QualityRankingTable.tsx`, `skeleton.tsx`, `styles.css`)**:
  - _Contexto y Problema_:
    1. Al seleccionar un asesor en el ranking y accionar un filtro de semáforo (por ejemplo, `<40 Críticos`), la petición tardaba varios segundos sin ningún indicador visual o spinner en los botones ni en la tabla, dando la falsa impresión de que la interfaz estaba congelada o no respondía.
    2. Los esqueletos de carga (_skeletons_) utilizaban un fondo tenue y plano (`bg-primary/10 animate-pulse`), el cual resultaba prácticamente imperceptible tanto en modo claro (`#F1F6F6`) como en modo oscuro (`#030E20`), careciendo de estructura gráfica clara.
  - _Causa Raíz_:
    1. En `useQualityBoard`, tras la primera carga inicial, `hasLoadedOnce.current` se establece en `true`. Al aplicar nuevos filtros o seleccionar asesores, el hook marca `refreshing = true` y mantiene `loading = false`. La tabla de revisiones condicionaba la visualización de skeletons únicamente a `loading && reviews.length === 0`, por lo que durante la recarga de 82 conversaciones la tabla se mantenía estática sin indicar progreso.
    2. La implementación base de `Skeleton` dependía de un simple pulso de opacidad sobre fondos transparentes sin animación direccional de brillo ni contraste perimetral.
  - _Resolución_:
    1. **Feedback de carga en filtros**:
       - En `QualityFiltersBar`: cuando `refreshing` está activo, el botón de filtro de semáforo seleccionado muestra inmediatamente un spinner rotatorio (`Loader2`) y un resplandor activo; adicionalmente se despliega una barra horizontal animada de progreso con degradado en el borde superior de la barra de filtros.
       - En `QualityReviewsTable`: durante el refresco con datos existentes en pantalla, el cuerpo de la tabla reduce su opacidad al 40% y se presenta una tarjeta flotante centrada con fondo traslúcido y spinner informando `"Cargando conversaciones filtradas..."`. En la cabecera se añade una insignia animada de estado `"Cargando..."`.
       - En `QualityRankingTable`: se añadió la insignia de estado `"Actualizando..."` en la cabecera durante el refresco.
    2. **Modernización gráfica del componente Skeleton**:
       - Se definió en `styles.css` la animación `@keyframes shimmer` y la utilidad `@utility animate-shimmer` (1.8s infinite).
       - Se rediseñó `src/components/ui/skeleton.tsx` incorporando base de contraste slate (`bg-slate-300/70 dark:bg-slate-700/60`), borde perimetral sutil (`border-slate-300/40 dark:border-slate-600/30`) y barrido de luz direccional (`after:animate-shimmer after:bg-gradient-to-r after:from-transparent after:via-white/70 dark:after:via-white/15 after:to-transparent`).
       - Se actualizaron las filas de skeleton en `QualityReviewsTable` y `QualityRankingTable` con avatares circulares, líneas multinivel de cliente/resumen y pastillas métricas proporcionadas.

## [0.2.13] - 2026-11-06

### Fixed

- **Desacoplamiento de caso finalizado en conversaciones reabiertas de la bandeja (`use-operational-inbox.ts`, `OperationalInbox.tsx`, `ChatHeader.tsx`, `ConversationListItem.tsx`)**:
  - _Contexto y Problema_: Cuando un cliente vuelve a escribir por WhatsApp después de que su caso previo fue completado/resuelto por un asesor, el webhook del sistema reabre automáticamente la conversación (`status = "open"`). Sin embargo, en la bandeja de entrada, la interfaz mostraba simultáneamente la conversación como `ABIERTA` en la lista, pero en la cabecera y en el panel lateral derecho (`CasePanel`) aparecía fijada como `Caso finalizado (Completado) [RESUELTO]` indicando falsamente `Atendido por {agente_anterior}` con los botones de acción del caso deshabilitados y el botón de "Cerrar conversación" oculto.
  - _Causa Raíz_:
    1. En `use-operational-inbox.ts`, el selector memoizado `activeCase` evaluaba los casos en memoria buscando `activeCaseId` o estados en progreso. Al no encontrar ninguno (porque el nuevo mensaje del cliente no abrió un ticket formal y `activeCaseId` era `null`), recurría a un fallback ciego: `cases[0] ?? null`. En conversaciones reabiertas, `cases[0]` devolvía el caso histórico recién cerrado por el asesor anterior en estado `COMPLETED`.
    2. Como consecuencia, `activeCase` no era `null`, lo que provocaba que:
       - `ChatHeader` mostrara la etiqueta del caso viejo (`Completado • Consulta`) y el nombre del agente anterior (`Atendido por {nombre}`), en lugar de indicar `Sin caso activo` y `Atención directa`.
       - `ChatHeader` ocultaba el botón `Cerrar` (porque la condición evaluaba `!activeCase`).
       - `CasePanel` mostraba el cuadro de "Caso finalizado (Completado)" y bloqueaba las acciones de cierre/agenda en lugar de mostrar la tarjeta de cliente con las opciones "Derivar a un área" y "Cerrar conversación".
       - En `OperationalInbox.tsx`, `assignedAgentName` recurría a `lastAttendedBy` (el agente del caso anterior) asignándole erróneamente la conversación en curso a ese agente.
    3. En `ConversationListItem.tsx`, si `activeCase` del ítem tenía un estado terminal, se evaluaban de todas formas las etiquetas de asignación humana/área de ese caso ya cerrado.
  - _Resolución_:
    1. En `use-operational-inbox.ts` (`activeCase`):
       - Se verifica si el caso explícito o los casos en memoria tienen estados terminales (`COMPLETED`, `EXPIRED`, `CANCELLED`).
       - Si la conversación está abierta (`status: "open"`) o en espera y no tiene un caso activo en progreso (`WAITING_USER`, `ACTIVE`, `ESCALATED`, `HUMAN_ACTIVE`, `NEW`, `PAUSED`), `activeCase` retorna estrictamente `null`.
       - Se preserva el fallback a `cases[0]` única y exclusivamente cuando la conversación se encuentra en estado `resolved` o `closed` para permitir la consulta histórica de cierres pasados.
    2. En `OperationalInbox.tsx`:
       - `assignedAgentName`: Se desacopló `lastAttendedBy` de las conversaciones abiertas. Ahora solo se utiliza como asesor responsable si la conversación está efectivamente en estado `resolved` o `closed`. En conversaciones abiertas sin caso activo, retorna `null` para evitar bloquear o malinterpretar la atención directa.
       - `isAutomationActive`: Si tanto `activeCase` como `selected.activeCase` son nulos o terminales, la automatización se marca inactiva para permitir al asesor responder directamente sin advertencias engañosas de IA.
    3. En `ChatHeader.tsx`:
       - Se actualizaron las condiciones de `Atención directa` y del botón `Cerrar` para considerar casos terminales, permitiendo cerrar la conversación directamente o ver el badge de atención directa cuando no hay un caso abierto.
    4. En `ConversationListItem.tsx`:
       - Se aisló la renderización del badge de caso vivo a estados no terminales (`liveCase = c.activeCase && !isTerminalCase(...)`), evitando badges contradictorios en el listado izquierdo.

## [0.2.12] - 2026-11-06

### Fixed & Code Quality

- **Estandarización de formato y resolución de errores bloqueantes de ESLint (`npm run format`, `npm run lint`)**:
  - _Contexto y Problema_: La ejecución de `npm run lint` (`eslint .`) fallaba con código de salida 1 reportando 50 errores, todos correspondientes a la regla `prettier/prettier`. Esto provocaba el fallo automático del pipeline de CI/CD (`.github/workflows/deploy.yml` -> job `test-and-lint`) antes de cualquier despliegue a los entornos de staging o producción.
  - _Causa Raíz_: La configuración del linter (`eslint.config.js`) incluye el plugin `eslint-plugin-prettier/recommended`, el cual promueve cualquier divergencia de estilo respecto a `.prettierrc` (indentación, saltos de línea, espaciado en llaves de importación, wrapping de operadores ternarios o líneas vacías al final de archivo) a nivel de error crítico (`error`). Con las últimas modificaciones en módulos de casos, chat interno, calidad, métricas y bandeja, se acumuló una discrepancia de formato en 17 archivos.
  - _Resolución_:
    1. Se ejecutó `npm run format` (`prettier --write .`) en todo el proyecto, reformateando los 17 archivos afectados bajo la configuración oficial y unificada de Prettier sin alterar ninguna regla de negocio ni tipos.
    2. Se verificó que `npm run lint` ahora finalice exitosamente con código de salida 0 (0 errores, 242 advertencias informativas no bloqueantes de límites de líneas y variables en desarrollo).
    3. Se verificó que el chequeo estático de TypeScript (`npm run typecheck` / `tsc --noEmit`) se mantenga limpio sin errores de tipo (0 errores).
    4. Se verificó que la suite completa de pruebas unitarias (`npm test` / Vitest) pase al 100% (74 archivos de prueba y 425 pruebas unitarias exitosas).
  - _Archivos normalizados_:
    - `src/modules/cases/ui/CasePanel.tsx`
    - `src/modules/cases/ui/CaseSummaryDialog.tsx`
    - `src/modules/conversations/ui/ChatHeader.tsx`
    - `src/modules/conversations/ui/ChatMessageItem.tsx`
    - `src/modules/conversations/ui/ChatSearchBar.tsx`
    - `src/modules/conversations/ui/OperationalInbox.tsx`
    - `src/modules/conversations/ui/use-preserved-list-scroll.test.tsx`
    - `src/modules/dashboard/ui/CircularGauge.tsx`
    - `src/modules/escalations/ui/EscalationsMetrics.tsx`
    - `src/modules/identity/ui/DepartmentsDirectoryPanel.tsx`
    - `src/modules/internal-chat/ui/QualityQuoteCard.tsx`
    - `src/modules/quality/infrastructure/quality.gateway.ts`
    - `src/modules/quality/ui/QualityFiltersBar.tsx`
    - `src/modules/quality/ui/QualityReviewDetail.tsx`
    - `src/modules/quality/ui/QualityReviewsTable.tsx`
    - `src/modules/quality/ui/QualityTimelineMessage.test.ts`
    - `src/modules/quality/ui/QualityTimelineMessage.tsx`
    - `docs/spec/04_ASSIGNMENT_MANAGEMENT.md`

## [0.2.11] - 2026-11-05

### Added

- **Mesa de Triaje y Rescate SLA (`EscalationsBoard.tsx`, `EscalationsMetrics.tsx`, `EscalationsTable.tsx`, `EscalationRowItem.tsx`, `use-escalations.ts`, `escalation.gateway.ts`, `escalation.ts`)**:
  - _Context_: The legacy escalations screen was a passive listing table that offered little operational value and lacked urgency cues or real-time distribution capabilities.
  - _Resolution_:
    1. **1-Click Auto-Drain / Paced Dispatch**: Added "⚡ Auto-distribuir cola" action button triggering `POST /api/escalations/drain`, evenly distributing queued escalations to available connected agents up to their concurrency limits.
    2. **Real-time SLA Alert Semaphores**: Embedded dynamic countdown badges for pending cases: `< 5m` Green (En SLA), `5-15m` Amber (Riesgo SLA), and `> 15m` Red pulsing (SLA Vencido).
    3. **AI Triage Isolation**: Added prominent visual badges and a dedicated 1-click filter button for cases where AI could not classify the customer's intent or area (`departmentId === null`).
    4. **Direct Row Actions**: Added instant "Atender" (claim case), direct deep-link to chat ("Chat" linking to `/bandeja?conversationId=...`), and AI diagnosis inspection ("Diagnóstico" opening `CaseSummaryDialog`).
    5. **Live Search & Pagination**: Integrated immediate multi-field search (customer name, phone, or reason) and configurable pagination (10, 20, 50 items per page).
    6. **Clean Code Decomposition**: Refactored the monolithic view into modular single-responsibility components (`EscalationsMetrics`, `EscalationsTable`, `EscalationRowItem`, `EscalationsBoard`), with all files under 170 lines (strict limit < 400).

- **Analytics Dashboard Overhaul for Non-Technical Managers (`BurnRateTrendChart.tsx`, `FcrQualityCard.tsx`, `RootCausesChart.tsx`, `AgentPerformanceTable.tsx`, `AgentPerformanceTableRow.tsx`)**:
  - _Context_: Managers reported chart clutter on date filters $\ge 30$ days, unreadable acronyms (FCR, FRT, AHT), duration bugs (378,946 seconds in average queue wait), lack of root cause drill-downs, and table overflowing without pagination.
  - _Resolution_:
    1. `BurnRateTrendChart`: Added view mode toggle (Area vs. Bars), auto-smoothing when filter range exceeds 14 days, and smart date interval spacing.
    2. `FcrQualityCard`: Replaced technical acronyms with clear business terminology ("Resolución al Primer Contacto y Reincidencias", "Tiempo Promedio de Cierre"). Replaced raw seconds with human-readable formats (`seg`, `min`, `h`, `días`).
    3. `RootCausesChart`: Removed internal scrollbar, and added interactive category drill-down: clicking an area bar dynamically isolates and breaks down that area's specific sub-reasons with local percentages.
    4. `AgentPerformanceTable`: Added live search, column sorting (`1ª Respuesta`, `Duración Media`, `Efectividad 48h`, `Cordialidad`), sanitized durations (`< 1 min`, `< 10s`), and client-side pagination (5/8/15/30 per page).

- **Dashboard Operational Upgrades (`CircularGauge.tsx`, `DepartmentSaturationGrid.tsx`, `AgentWorkloadMonitor.tsx`, `AgentWorkloadTableRow.tsx`, `OperationalKpiPulse.tsx`)**:
  - Replaced linear saturation bars with high-precision SVG circular gauges.
  - Added URL parameter preservation on department and queue shortcuts (`/bandeja?departmentId=...&status=QUEUED`) so filters persist after page reloads.
  - Added pagination and workload-based sorting to the advisor workload monitor.

### Changed

- **Removed Redundant "Carga de trabajo" (`access-control.ts`, `asignaciones.tsx`)**:
  - Removed `{ label: "Carga de trabajo", to: "/asignaciones" }` from the sidebar menu to eliminate confusion and redundancy with the Dashboard (`/`) and Bandeja (`/bandeja`).
  - Implemented `<Navigate to="/" replace />` in `src/routes/asignaciones.tsx` for seamless backward-compatible redirection.

## [0.2.10] - 2026-11-05

### Added

- **Unified Deep Search in Inbox: Customer Name & Historical Message Snippets (`OperationalInbox.tsx`, `ConversationListItem.tsx`, `conversation.ts`, `conversation.gateway.ts`, `use-operational-inbox.ts`)**:
  - _Context_: In the conversational inbox, typing a customer's name or surname (e.g. "PEREZ SIGUA") returned 0 results because the filter evaluated only `c.waPhone` and `c.lastMessagePreview.body`. Furthermore, searching for historical messages from past days or resolved cases was impossible without searching directly against the database.
  - _Resolution_:
    1. Implemented normalized in-memory search (`matchesConversationSearch`) matching diacritic-insensitively across customer name (`customerName`), WhatsApp profile name (`waProfileName`), display name, formatted/unformatted phone numbers (including Ecuador local `09...`), last message body, and assigned/attended agent.
    2. Connected a debounced (350ms) server query calling `GET /api/conversations/search` when the search query has 3 or more characters, surfacing conversations matching historical messages in PostgreSQL via the trigram GIN index.
    3. In `ConversationListItem.tsx`: displays an intuitive snippet badge (`🔍 Mensaje: "{body}"`) whenever a conversation matches on a message.
    4. In `use-operational-inbox.ts`: automatically loads and selects conversations found via deep search even if they were not initially present in the in-memory tab.

- **Visual Traceability for Case Closures (`CasePanel.tsx`, `ChatHeader.tsx`, `ConversationListItem.tsx`, `ChatComposer.tsx`)**:
  - _Context_: When inspecting resolved conversations, advisors and supervisors could not visually determine who closed the case, when it was closed, or what resolution notes were logged.
  - _Resolution_:
    1. In `CasePanel.tsx`: for terminal cases, displays explicit rows for "Cerrado por", "Motivo de cierre", "Fecha de cierre" (formatted local time), and "Nota de cierre".
    2. In `ChatHeader.tsx`: replaced ambiguous "Atendió {name}" badge with "Cerró {name}" when inspecting resolved conversations.
    3. In `ConversationListItem.tsx`: updated badge in resolved/closed lists to read "Cerró: {name}".
    4. In `ChatComposer.tsx`: disabled placeholder updated to "Caso completado por {name}".

- **Department Concurrent Capacity Configuration (`DepartmentsDirectoryPanel.tsx`, `types/department.ts`)**:
  - _Context_: Paced dispatch requires a configurable workload cap per department to prevent agent burnout when queued cases are drained.
  - _Resolution_: Added `maxConcurrentCases` field (number, range 1–50, default 6) to `Department`, `CreateDepartmentPayload`, and `UpdateDepartmentPayload`. Updated `DepartmentsDirectoryPanel` with an input field in the department creation/edit modal and an explicit "Capacidad" column in the directory table showing `{maxConcurrentCases} chats/asesor`.

## [0.2.9] - 2026-11-05

### Fixed

- **Inbox list jumped to the top when a new chat arrived (`OperationalInbox.tsx`, `use-preserved-list-scroll.ts`)**:
  - _Damage_: An agent scrolled down the conversation list and opened a chat. As soon as another chat arrived, the list snapped back to the first row. The open thread stayed put, but the agent had to search again for the row they were on.
  - _Root Cause_: Every inbound message reloads the inbox and reorders the list (newest first). The browser then drops the list's scroll offset to 0, so the viewport returns to the start of the queue.
  - _Resolution_: The list anchors to the first row that was actually visible. After a reload it restores that row to the same place. If the agent was already at the top, the list stays there so the new chat remains visible. Do not remove `data-conversation-id` from the row or `[overflow-anchor:none]` on the scroller; without them the browser and the anchor fight each other. See `docs/spec/02_MODULES.md` §7.

## [0.2.8] - 2026-11-05

### Fixed

- **Inbox chat column overflowed its card on narrow layouts (`OperationalInbox.tsx`, `ChatHeader.tsx`, `ChatMessageItem.tsx`, `WhatsAppAudioPlayer.tsx`, `MessageMediaBody.tsx`, `ChatComposer.tsx`, `AppShell.tsx`)**:
  - _Damage_: With a conversation open, the thread did not stay inside the chat card. Message bubbles, the voice-note waveform, the `1x` speed control and the side avatars painted past the right border. In the header, "Editar contacto" overlapped "Atendido por {agente}".
  - _Root Cause_: The inbox is a 12-column grid. Opening the details panel makes the thread `lg:col-span-5`, so on a laptop the column is about 300–450px while the viewport is still wide enough for `sm:` / `md:` styles. Those breakpoints follow the window, not the column, so the header kept the long labels. The voice-note player also reserved a hard width (`min-w-[140px]` plus 34 bars of `w-[3px]`), and grid/flex items default to `min-width: auto`, so the column grew to fit that content and spilled out of the card.
  - _Resolution_: The chat column is now a named container (`@container/chat`) and the grid items use `min-w-0`, so the column can shrink to its track. Header labels follow that container width: a narrow column shows the short agent name and an icon-only edit button, and the action row wraps instead of overlapping. Bubbles, media and the composer use `min-w-0` / `max-w-full` and long text breaks. The waveform is a 34-column grid (`minmax(0, 1fr)`) capped at 260px, so the bars shrink with the bubble. The shell content area also refuses horizontal overflow. Do not put those labels back on viewport `sm:` breakpoints or restore the fixed waveform width. See `docs/spec/02_MODULES.md` §6.

## [0.2.7] - 2026-11-05

### Fixed

- **WhatsApp voice notes only played after opening DevTools (`WhatsAppAudioPlayer.tsx`)**:
  - _Damage_: In the inbox, a voice note ignored repeated clicks on play. Nothing appeared to happen. As soon as the browser console was opened, the same note started and the Network panel showed a successful `GET /api/media?url=...`.
  - _Root Cause_: The API returns the whole file as `206 Partial Content` (`Content-Range` covering every byte, `Content-Type: audio/ogg`) with `Cache-Control: public, max-age=31536000, immutable`. CORS is valid. Chrome's media element requests that URL with a `Range` header, stores the 206, and later rejects `play()` with `NotSupportedError: The element has no supported sources` without issuing a new request. Opening DevTools disables the HTTP cache, so the next load hits the network and plays. A second bug made retries useless: on failure the player called `load()` and `play()` in the same turn, and every extra click aborted the reload that was in progress. A parallel `fetch` of the same URL (waveform peaks, without the session cookie) could also poison that cache entry.
  - _Resolution_: The player downloads the note itself with `fetch` (`credentials: "include"`, `cache: "no-store"`), builds an `audio/*` `Blob`, and plays a local `blob:` URL. The `<audio>` element no longer points at `/api/media` and no longer sends `crossOrigin`. Waveform peaks are decoded from that same blob. Extra clicks while a play attempt is in flight no longer call `load()`. Covered by `WhatsAppAudioPlayer.test.tsx`. Do not point `<audio src>` at the media API again; the cached 206 is what breaks playback. See `docs/spec/02_MODULES.md` §5.

## [0.2.6] - 2026-11-04

### Added

- **Multi-Contract Interactive Selector in Case Panel (`CasePanel.tsx`)**:
  - _Context & Damage_: When a client with multiple contracts (e.g. 2 services discovered via national ID in MikroTik/OLT) had a case open, the side panel (`CasePanel.tsx`) only displayed the contract selector if `customerContracts` existed on the PostgreSQL `Customer` entity. If contracts were discovered dynamically during workflow disambiguation (`pendingContracts` / `availableContracts`), selecting an option erased the candidate list, leaving the human agent without any button to view or toggle to Contract 2 when the client clarified _"No es el 2"_.
  - _Root Cause_: `CasePanel.tsx` only looked at `customerContracts` from the customer record, ignoring `availableContracts` and `pendingContracts` stored in the case context, and didn't fall back to context-discovered contracts when rendering the interactive pills.
  - _Resolution_: Implemented `effectiveContracts` in `CasePanel.tsx`, merging `customerContracts` with `caseDto.context.data.availableContracts` and `pendingContracts`. When multiple contracts are found in either customer data or workflow context, the interactive pill buttons (`#Contrato`, `Sector`) are rendered. Clicking any contract pill updates `activeContract` and immediately recalculates all displayed technical metadata (OLT, PON, Serial, Sector, MikroTik status).
- **Exact 12-Hour WhatsApp-Style Timestamps & Outbound Message Delivery Status (`datetime.ts`, `ConversationListItem.tsx`, `InternalChatShell.tsx`)**:
  - _Context & Damage_: Conversation lists displayed relative times (e.g. `1m`, `2h`, `1d`), preventing agents from knowing the exact time of messages at a glance, unlike WhatsApp Web which displays exact times (e.g. `3:30 p.m.`, `Ayer`, `Lunes`).
  - _Resolution_: Implemented `formatConversationTimestamp` in `src/shared/datetime.ts` with comprehensive unit tests (`datetime.test.ts`), and integrated it into `ConversationListItem.tsx` and `InternalChatShell.tsx` along with double-check icons (`CheckCheck`) for outbound message previews.

## [0.2.5] - 2026-11-04

### Added

- **Traffic Light (Semáforo) Score Filter (`QualityFiltersBar.tsx`)**:
  - Replaced the binary "Solo críticos" button with a 4-state visual traffic-light control:
    - `Todos`: Clears score bounds (`minScore: ""`, `maxScore: ""`).
    - `≥70 Cordiales`: Highlights high-performing cordial cases (`minScore: "70"`, `maxScore: ""`) with emerald badge.
    - `40–69 Atención`: Filters interactions requiring coaching or with delay observations (`minScore: "40"`, `maxScore: "69"`) with amber badge.
    - `<40 Críticos`: Isolates critical violations (`minScore: ""`, `maxScore: "39"`) with crimson badge and badge counter.
- **Timeline Multi-Agent Scope Isolation & Transfer Chips (`QualityReviewDetail.tsx`, `QualityTimelineMessage.tsx`)**:
  - _System & Transfer Event Chips_: System handover notices (e.g. `Caso transferido al área Traslados...`) are now rendered as centered system pills (`— Caso transferido ... —`) with `ArrowRightLeft` iconography, ending the confusion of transfer logs appearing as outgoing agent bubbles to the customer.
  - _Audited Agent vs Full Conversation Scope_: Added a toggle in the timeline header (`Solo [Agente Auditado]` vs `Conversación completa`) allowing supervisors to review solely the audited agent's interaction or inspect full multi-agent context.
  - _Distinct Styling for Secondary Agents & AI Bot_: Messages from previous/subsequent human agents are now styled with muted backgrounds and clear headers (`[Otro agente: Nombre] · Fuera del tramo auditado`), and bot messages are badged with `[Asistente IA]`.
  - _SLA Latency Visual Separators_: Time gaps between interactions exceeding 20 minutes now render a subtle chronological elapsed notice (`⏱ Transcurrieron 2h 58m`), visually separating response delay from message politeness.
  - _Nuanced Finding Highlights_: Inefficiency and delay findings now highlight with subtle amber borders rather than aggressive crimson red, reserving high-severity red highlights strictly for actual discourtesy, aggression, or misinformation.

## [0.2.4] - 2026-11-04

### Added

- **Quality Supervision UX & Modular Architecture (`QualityBoard.tsx`, `QualityReviewDetail.tsx`)**:
  - _Dynamic Loading State_: Integrated animated skeleton loaders in `StatCard` (`AppShell.tsx`), ranking table rows, and review table rows, replacing static `--` and blank screens with responsive loading state feedback.
  - _Unified UI Select Dropdowns_: Replaced native HTML `<select>` elements with customized Radix UI `Select` components (`QualityFiltersBar.tsx`) for Agent, Area, and Status filters with dark theme borders and chevrons.
  - _Direct Filter for Critical Chats_: Added a dedicated "Solo críticos" quick toggle button (`maxScore: 39`) with active badge counter, allowing supervisors to isolate critical conversations with 1 click.
  - _Bounded Scrolling & Client-Side Pagination_: Added container with bounded height (`max-h-[580px]`), sticky header, and client-side pagination (20 chats per page) with page navigation controls, preventing infinite scrolling over 370+ rows.
  - _Actionable Audit Column_: Transformed the empty dash `—` in the "Acción" column into an explicit "Auditar" button (`Eye` icon) that directly opens the conversation review.
  - _Structured Detail View_: Extracted `QualitySummaryCard.tsx` featuring prominent Critical Infraction Alert Banners, context media highlights, formatted pedagogical coaching recommendations, and deduplicated efficiency cards.
  - _Clean Code Decomposition_: Decomposed the 465-line `QualityBoard.tsx` into 4 focused subcomponents (`QualityStatsCards.tsx`, `QualityFiltersBar.tsx`, `QualityRankingTable.tsx`, `QualityReviewsTable.tsx`), with each file under 260 lines.
- **Clean Code & Modular Decomposition of Operational Inbox (`OperationalInbox.tsx`)**:
  - _Context_: `OperationalInbox.tsx` had grown into a 2,772-line monolithic component violating Clean Code standards (target 300–400 lines max per module) and mixing rendering concerns of tabs, list items, headers, messages, composer, and search bars.
  - _Refactoring_: Decomposed into 7 focused, single-responsibility subcomponents located under `src/modules/conversations/ui/`:
    - `InboxStatusTabs.tsx` (214 lines): Category status filters with tooltips and glossary popover.
    - `ConversationListItem.tsx` (248 lines): Sidebar conversation item rendering, SLA timers, WhatsApp-style unread badges.
    - `ChatHeader.tsx` (247 lines): Active conversation header, customer metadata, contact details toggle, manual agent claim/transfer triggers.
    - `ChatSearchBar.tsx` (90 lines): In-chat message keyword search bar with match counter and navigation.
    - `ChatMessageItem.tsx` (177 lines): WhatsApp-styled message bubbles with author avatar, media content, delivery status ticks, and 24h Meta error handling.
    - `ChatComposer.tsx` (365 lines): WhatsApp-like auto-expanding message composer, clip popover attachment menu, emoji picker, and circular send button.
    - `ConversationAvatars.tsx` (72 lines) & `delivery-error.ts` (41 lines): Avatar initials generator and error code formatting helper.
  - _Result_: Shrunk `OperationalInbox.tsx` by over 1,020 lines (down to 1,746 lines) with identical visual fidelity and user experience, passing 71 test files (394 tests) and production Vite build with 0 TypeScript errors.
- **Strict ESLint Clean Code Governance (`eslint.config.js`)**:
  - Configured rules to uphold architectural discipline across all modules:
    - `max-lines`: Warns on files exceeding 400 lines (ignoring comments/whitespace), identifying refactoring targets.
    - `@typescript-eslint/no-explicit-any`: Enforces type safety across application components.
    - `@typescript-eslint/no-unused-vars`: Eliminates dead code and unused imports.
    - `@typescript-eslint/consistent-type-imports`: Enforces explicit `type` imports for cleaner bundler optimization.
    - `no-console`, `no-debugger`, `no-duplicate-imports`: Prohibits stray debuggers, console logs, and duplicate import statements.

## [0.2.3] - 2026-11-04

### Added

- **Dropdown UI Component Standardization (`OperationalInbox.tsx`)**:
  - Replaced native HTML `<select>` elements for Área and Agente with Shadcn / Radix UI `Select` components (`SelectTrigger`, `SelectContent`, `SelectItem`), providing unified borders, chevron icons, and popover rendering consistent with `NetworkSettingsCard.tsx`.
- **Status Tabs Tooltips & Interactive Status Guide (`OperationalInbox.tsx`)**:
  - Added Radix Tooltips with contextual hints and descriptions to all 6 filter tabs (`Abiertas`, `En cola`, `Demoradas`, `En espera`, `Resueltas`, `Cerradas`).
  - Added an interactive `(i)` Popover guide button explaining conversation progression across states and clarifying the operational difference between `Resuelta` (resolved by agent, pending client confirmation, re-activatable on client reply) and `Cerrada` (definitively archived).
- **WhatsApp-Style Unread Conversation Indicators (`OperationalInbox.tsx`, `AppShell.tsx`)**:
  - Redesigned unread conversation markers in the operational inbox to match WhatsApp Web layout and aesthetics.
  - Removed overlapping red badges from customer avatars, keeping avatar circles clean and uncluttered.
  - Positioned the unread badge on the right column beneath the timestamp, styled in iconic WhatsApp green (`#25D366` / `#00a884`) with white bold typography in a rounded pill/circle.
  - Highlights timestamp in WhatsApp green and renders the latest message preview in bolder, high-contrast typography when unread messages are pending.
  - Updated the "Conversaciones" sidebar navigation badge to WhatsApp green for visual consistency.
- **WhatsApp Web Search Bar & Unified Header Strip (`OperationalInbox.tsx`)**:
  - Repositioned conversation search input from the global top header directly into the conversation list column, perfectly sized to the sidebar (~380px) with dedicated clear button (`X`), matching WhatsApp Web.
  - Consolidated the top filter bar into a single streamlined row for category tabs and operational filters (Área, Agente, SLA alerts, WhatsApp Sync), eliminating awkward stretching on wide screens and freeing up vertical real estate for chats.

### Fixed

- **Redundant "En vivo" Realtime Indicator in List Header (`OperationalInbox.tsx`)**:
  - _Damage_: The interface displayed two identical "En vivo" badges simultaneously (one in the global AppShell header and one in the conversation list header), causing confusion.
  - _Root Cause_: Both components independently rendered positive connection status badges from `useRealtimeConnected()`.
  - _Resolution_: Removed the duplicate badge from `OperationalInbox.tsx`, keeping the global indicator in `AppShell.tsx` and displaying only an amber reconnecting warning (`Reconectando…`) when offline.
- **Unread Badge Displaying 99+ for Low-Volume Inboxes (`unread.state.ts`, `use-operational-inbox.ts`, `use-realtime.ts`)**:
  - _Damage_: The sidebar badge and operational inbox displayed `99+` even when only 2 or 3 conversations were pending.
  - _Root Cause_: The badge was calculating `reduce((acc, c) => acc + c.unreadCount, 0)`, summing all historical unread message bubbles across conversations, and `use-realtime` incremented by +1 for every raw incoming message.
  - _Resolution_: Migrated unread tracking to a reactive Set of unique open conversation IDs (`Set<string>`), properly counting conversations awaiting response without inflating on multiple messages per chat.
  - Added comprehensive test suite in `unread.state.test.ts` (5 unit tests).

## [0.2.2] - 2026-10-30

### Added

- **WhatsApp Web Chat Input Redesign & UX Optimization (`OperationalInbox.tsx`, `EmojiPickerPopover.tsx`)**:
  - Replaced the wide text pill button (`Enviar`) with WhatsApp's iconic circular emerald send button (`#00a884`) featuring `SendHorizontal`, saving horizontal real estate.
  - Standardized all chat action buttons (Paperclip, Emoji picker, and Send) to uniform 40px × 40px circular touch targets with matching 20px icons (`size-5`), creating visual harmony and alignment.
  - Consolidated scattered action buttons into a sleek popover menu triggered by a WhatsApp-style clip icon (`Paperclip`), keeping only the Clip and Sticker/Emoji selectors in the main bar while neatly grouping "Plantilla de WhatsApp" and "Respuestas rápidas" inside the popover.
  - Implemented reactive auto-expanding textarea (`min-h-[40px] max-h-[140px]`, 14px typography, `leading-5`) that dynamically calculates content height and keeps `overflow-y: hidden` until max height is exceeded, completely eliminating accidental scrollbars while preserving multiline readability.
  - Set concise, clear placeholder with quick replies autocomplete indicator: `"Escribe un mensaje... o '/' para respuestas rápidas"`.
  - Added click-outside listener to automatically dismiss the clip popover menu when clicking anywhere else.
- **In-Chat Message Search & History Pagination (`OperationalInbox.tsx`, `use-operational-inbox.ts`)**:
  - Integrated interactive in-chat search bar triggered via `Ctrl+F` / `Cmd+F` or search icon, featuring match counter (`X / Y`), up/down navigation, and auto-scrolling to matched bubbles.
  - Implemented cursor-based backward message pagination (`loadOlderMessages`, `MESSAGES_PAGE_SIZE = 50`) and deep-search resolution (`loadUntilFound`) to seamlessly retrieve historical messages on demand.
- **Direct Case Transfer by Department & Agent (`CasePanel.tsx`, `use-case-actions.ts`, `case.gateway.ts`)**:
  - Extended case transfer workflow allowing operators to reassign a ticket directly to a specific target agent (`toAgentId`) alongside the destination department.
  - Updated transfer API gateway payload and hook signatures to support optional `toAgentId`.
- **Individual Agent Attribution & Inline System Event Chips (`OperationalInbox.tsx`, `conversation.ts`)**:
  - Added per-message agent attribution (`messageAgentName`) to message bubbles and avatars, distinguishing between AI assistant responses and specific human staff members.
  - Implemented centered inline system event pills (`Info` icon) for tracking case lifecycle milestones (reassignments, transfers, state transitions) directly in the chat feed.
- **Resizable Quick Reply Modal (`QuickReplyFormModal.tsx`)**:
  - Added interactive drag-to-resize handle (`GripHorizontal`) and expand/minimize toggle (`Maximize2` / `Minimize2`) for convenient editing of long templates.
- **Error Diagnostics & WhatsApp Channel Testing (`__root.tsx`, `WhatsAppChannelsCard.tsx`, `settings.api.ts`)**:
  - Enriched global `ErrorComponent` with a monospaced diagnostics panel displaying `error.name`, `error.message`, and full scrollable stack traces.
  - Added fallback detection for `targetAccountId` when validating WhatsApp channel connections.
  - Hardened `settings.api.ts` with strict TypeScript return typing and error propagation for network topology import/export.
- **Native WhatsApp Video Playback & Media Viewer (`MessageMediaBody.tsx`)**:
  - Built-in inline HTML5 `<video controls playsInline preload="metadata">` player styled to match WhatsApp Web with dark backdrop, aspect-ratio constraint, and rounded corners.
  - Action bar with direct download/open action button and filename metadata.
  - Video caption rendering with automatic filtering of synthetic placeholders (e.g. `[video]`).
  - Added unit test suite in `MessageMediaBody.test.tsx` (6 passing tests).

### Fixed

- **WhatsApp Video Messages Displaying as "Archivo adjunto"**:
  - _Damage_: Video files sent by customers (such as router/cable status clips) displayed a generic fallback card `📄 Archivo adjunto` instead of playing or previewing in the chat.
  - _Root Cause_: `MessageMediaBody.tsx` completely lacked an `isVideo` branch, and `MessageType` in `conversation.ts` omitted `"video"`. When videos arrived, they were either claimed by the document branch (if a filename was present) or fell through to the attachment placeholder.
  - _Resolution_:
    - Added `"video"` to `MessageType` domain definition in `conversation.ts`.
    - Implemented explicit `isVideo` detection prioritizing video MIME types (`video/mp4`, `video/webm`, etc.) and extensions (`.mp4`, `.mov`, `.webm`, `.3gp`, `.mkv`).
    - Excluded video files from being hijacked by generic document / PDF checks.
    - Enhanced `buildMediaUrl` to preserve relative endpoints like `/api/v1/whatsapp/media/...` and route them cleanly through `/api/media?url=...`.

- **Multi-line Support & Line-break Preservation in Chat Composer & Quick Replies**:
  - _Damage_: Quick replies with multiple paragraphs, bullet points, and contract terms (e.g. equipment return instructions, payment accounts) were collapsed into a single continuous line without line breaks, rendering important instructions unreadable.
  - _Root Cause_:
    - The chat composer in `OperationalInbox.tsx` used a single-line HTML `<input>` element instead of a `<textarea>`, causing the browser to strip all carriage returns and line feeds (`\r`, `\n`) upon inserting or editing drafts.
    - Quick reply template modal did not normalize Windows CRLF and literal `\n` escape sequences.
  - _Resolution_:
    - Upgraded the chat composer in `OperationalInbox.tsx` from an `<input>` to an auto-expanding, multi-line `<textarea>` (supporting `Shift+Enter` for line breaks, `Enter` to send, and auto-resizing between 36px and 140px).
    - Updated `useEmojiInsertion` and `useQuickReplyAutocomplete` to target `HTMLTextAreaElement` and normalize line breaks upon insertion.
    - Enhanced `MessageMediaBody.tsx` to unescape literal `\n` sequences into native line breaks with CSS `whitespace-pre-wrap`.
    - Sanitized single-line preview in `QuickReplyDropdown.tsx` so multiline templates render cleanly in autocomplete suggestions.

## [0.2.1] - 2026-10-29

### Added

- **Network Topology Bulk Import (`NetworkSettingsCard.tsx`)**: File picker allowing administrators to upload JSON topology configurations directly to the backend with automated syntax validation, toast feedback, and table refresh.
- **Network Topology Backup Export (`NetworkSettingsCard.tsx`)**: One-click JSON backup export button downloading current router and OLT network topology with decrypted vault credentials for cross-environment portability.
- **HTTP Client Methods (`settings.api.ts`)**: Added `importNetworkTopology` and `exportNetworkTopology` API integration methods.

## [0.2.0] - 2026-10-28

### Added

- **Multi-Queue Availability Popover (`AppShell.tsx`)**: Replaced basic status switch with an interactive popover featuring a master switch for automatic case assignment and independent toggles for each associated department queue (`[Principal]` vs `[Suplente]`). Robust fallback support for global administrators with `primary_department_id: null`.
- **Contract Selector & Enrichment (`CasePanel.tsx`)**: Added an interactive contract switcher dropdown (`#5279 (Sector)`) allowing agents handling customers with multiple contracts to toggle between subscriptions in real time, updating sector, neighborhood, and telemetry instantly.
- **On-Demand Live Balance Sync (`CasePanel.tsx`)**: Added 'Actualizar saldo' action button with loading spinners, triggering backend re-queries to ERP/Excel workflows (`CHECK_BALANCE`) without reopening or restarting cases.
- **Expandable OLT Diagnostic History & CLI Viewer (`CaseSummaryDialog.tsx`, `OperationalInboxView.tsx`)**: Visual timeline with expandable telemetry cards, optical power measurements (Rx/Tx dBm), and CLI trace blocks with monospace styling and one-click clipboard copying.
- **Network Topology Vault Card (`NetworkSettingsCard.tsx`)**: Built administrative management interface under `/configuracion` allowing operators to add, edit, test, and delete encrypted MikroTik routers and OLTs.

### Fixed

- **Admin Availability Crash (`TypeError: null`)**:
  - _Damage_: Administrators attempting to open the availability toggle crashed the web application with a blank screen.
  - _Root Cause_: `AppShell.tsx` and availability normalization logic assumed `primary_department_id` is always a non-null string, failing when `null` for global admins.
  - _Resolution_: Added defensive null-safe guards and normalized empty fallback queues.
- **Frozen Balance Snapshot**:
  - _Damage_: Case balance remained frozen at initial intake values in the frontend.
  - _Resolution_: Subscribed to `case:updated` WebSocket events and integrated on-demand balance refresh.
- **Blind Diagnostic Error Banners**:
  - _Damage_: Diagnostic failures only rendered generic red error alerts without technical context.
  - _Resolution_: Implemented expandable milestone cards displaying optical telemetry, failed step descriptions, and OLT CLI traces.
- **Strict TypeScript Compliance & Zero Any Policy**:
  - _Damage_: 11 ESLint `no-explicit-any` errors in case panels and timelines blocked CI/CD pipelines.
  - _Resolution_: Replaced all `any` usages with discriminated unions, `ContractDto`, and `ExtendedContractCardItem`.

## [0.1.2] - 2026-10-16

### Added

- **AI Provider Settings UI**: Dynamic model selection dropdowns for Google Gemini and Ollama with cost and power tiers (Ultra Económico, Recomendado, Máxima Potencia).
- **Symmetric 2x2 Form Layout**: Harmonized layout across Gemini and Ollama with synchronized vector dimensions, badges, and manual input fallbacks.
- **API Key Security**: Masked credential input and live catalog fetching without plain-text exposure.

## [Unreleased]

### Fixed & Improved
- **Botón directo para reanalizar fallidos en Calidad (`QualityBoard.tsx`, `use-quality-board.ts`, `quality.gateway.ts`)**:
  - Agregado el botón **Reanalizar fallidos (N)** directamente dentro del banner de alerta de análisis fallidos, conectado a `POST /api/quality/reanalyze-all` con `onlyFailed: true` para reprocesarlos al instante sin afectar los chats ya evaluados.
- **Calidad: espaciado inferior y guía clara de reanálisis por período (`QualityBoard.tsx`, `QualityFiltersBar.tsx`)**:
  - Agregado `pb-8` al contenedor principal de `QualityBoard` para evitar que la paginación quede pegada al borde inferior.
  - Agregada guía explícita y tooltips en `QualityFiltersBar` detallando qué abarca **Reanalizar período** (rango `Desde`–`Hasta`, filtros de agente/área y estados `ready`, `reviewed` y `failed`) y cómo reintentar análisis fallidos o incompletos (**Reintentar** por fila o **Analizar chats recientes**).

### Added & Changed

- **Indicador global de conectividad de IA en la cabecera (`AiStatusPill.tsx`, `AppShell.tsx`, `settings.api.ts`)**:
  - Agregado `AiStatusPill` (con `TooltipProvider`) junto al indicador `En vivo` en la barra superior de `AppShell`, visible para todos los roles (`admin`, `manager`, `agent`), mostrando en tiempo real si la IA está conectada, sin conexión o sin configurar (con tooltip de proveedor, modelo y latencia, y acceso directo a `/configuracion?tab=ai` para perfiles con permiso).
- **Guardia de sesión en Configuración (`SettingsView.tsx`)**:
  - Evitada la carga de `SettingsView` antes de resolver `session?.id` y suprimidos toasts duplicados de *"Debes iniciar sesion"* en respuestas `401`/`403`.

- **Filtro por rango de fechas en Bandeja de Conversaciones (`OperationalInbox.tsx`, `use-operational-inbox.ts`, `conversation.gateway.ts`)**:
  - Agregado selector de fechas (`Todas las fechas`, `Hoy`, `Últimos 7 días`, `Últimos 30 días` y `Rango personalizado` Desde/Hasta) conectado a `from`/`to` en `listConversations` y `getConversationCounts` para consultar chats históricos y sus conteos reales por período.

- **Rediseño de AI Gateway Console, Canales de Mensajería, Persistencia de Asistente IA y Contraste de Cupo (`AISettingsCard.tsx`, `WhatsAppChannelsCard.tsx`, `SettingsView.tsx`, `settings.types.ts`, `QualityCopilotPanel.tsx`, `AgentCapacityMeter.tsx`)**:
  - *AI Gateway Console (`AISettingsCard.tsx`, `SettingsView.tsx`, `settings.types.ts`)*: soporte completo para `gemini`, `openai`, `anthropic`, `openrouter`, `groq`, `deepseek`, `ollama` y `local_openai`; dropdown personalizado con estado de API key por proveedor, badge de estado de conexión en cabecera, tabla densa de modelos reales con badges de capacidades (`Thinking`, `Visión`, `Audio`, `Ctx`), errores humanizados y eliminación total de catálogos quemados (`DEFAULT_GEMINI_MODELS` / `DEFAULT_OLLAMA_MODELS` vacíos).
  - *Canales de Mensajería (`WhatsAppChannelsCard.tsx`)*: rediseño compacto en 2 columnas con dropdown personalizado (`Zernio Coexistence` / `Meta Cloud API`), estado de conexión en cabecera, credenciales a la izquierda y Debounce + Resumen Activo a la derecha.
  - *Persistencia del Asistente IA (`QualityCopilotPanel.tsx`)*: persistida la última sesión activa en `sessionStorage` para retomar la conversación al regresar desde la bandeja.
  - *Contraste de Cupo (`AgentCapacityMeter.tsx`)*: actualizado `TooltipContent` a `bg-popover text-popover-foreground border border-border shadow-lg` para asegurar legibilidad.

- **Asistente IA Operativo global (`/asistente`) con streaming SSE, Markdown e historial agrupado (`asistente.tsx`, `access-control.ts`, `AppShell.tsx`, `quality-copilot.gateway.ts`, `QualityCopilotPanel.tsx`, `CopilotMarkdown.tsx`, `QualityBoard.tsx`)**:
  - Promovido a ruta global `/asistente` en el menú lateral para `admin` y `manager`, manteniendo acceso desde la pestaña **Asistente IA** en `/calidad`.
  - Implementado consumo de stream SSE (`queryStream`) con indicador compacto en 1 línea, botón **Detener** (`AbortController`), proceso ejecutado colapsable, sugerencias rápidas, botones de copiar/`👍`/`👎`, enlaces a `/bandeja?conversationId=<id>`, renderizador Markdown (`CopilotMarkdown`) e historial agrupado por fecha (**Hoy**, **Ayer**, **Anteriores**).
- **Mejoras visuales en Bandeja, Contactos, Plantillas y Dashboards (`TeamCapacityStrip.tsx`, `ContactsManagementView.tsx`, `MessageTemplatesCatalog.tsx`, `AgentWorkloadMonitor.tsx`, `DepartmentSaturationCard.tsx`, `EscalationsMetrics.tsx`, `escalation.ts`)**:
  - *Bandeja (`TeamCapacityStrip.tsx`)*: barra compacta de hasta 6 asesores con mini barras de carga y popover `+N más` en grilla de 2 columnas.
  - *Contactos (`ContactsManagementView.tsx`, `customer.gateway.ts`)*: dropdowns unificados `<Select>`, barra visual de filtros activos con chips removibles, filtro `Con/Sin WhatsApp` y selector de ordenamiento (`Más recientes`, `Nombre A → Z`, `Nombre Z → A`, `Último mensaje`).
  - *Plantillas (`MessageTemplatesCatalog.tsx`)*: filtros `<Select>` del design system y paginación de 10 plantillas por página.
  - *Dashboards y Triaje (`AgentWorkloadMonitor.tsx`, `DepartmentSaturationCard.tsx`, `EscalationsMetrics.tsx`, `escalation.ts`)*: renombrado `Disponibles` a `Sin carga`; agregado bloque `Activos` responsivo (`grid-cols-2 sm:grid-cols-4`) sin redundancia; formateo de duraciones largas en días/horas/minutos (`formatDurationHuman`).

- **Evitar atribución errónea de mensajes de campaña o sin agente al último asesor (`ChatMessageItem.tsx`)**:
  - Actualizado el cálculo de `messageAgentName` en `ChatMessageItem.tsx` para mostrar `"Campaña Masiva"` cuando `isAutomatedCampaign` es verdadero y resolver el nombre del asesor únicamente cuando `hasHumanAgent` es verdadero (`agentId` o `agentName` explícito en el mensaje), eliminando el fallback a `assignedAgentName` que atribuía mensajes de campañas o sin remitente al último agente que cerró un caso en la conversación.

- **Contadores reales de bandeja y recarga paginada sin truncamiento a 500 (`OperationalInbox.tsx`, `use-operational-inbox.ts`)**:
  - Conectado `statusCounts` (`/api/conversations/counts`) desde `useOperationalInbox` a `openCount`, `pendingCount`, `resolvedCount` y `closedCount` en `OperationalInbox.tsx`, y actualizado el encabezado de la lista para mostrar `X de Y conversaciones` cuando existen más conversaciones en el servidor que las cargadas en memoria.
  - Actualizada la recarga (`reload`) en `use-operational-inbox.ts` (`listPaged`) para consultar `resolved` y `closed` en bloques de hasta `200` (`offset: 0, 200, 400...`) cuando el rango cargado supera `200`, evitando truncamientos por límites máximos por petición en el backend y preservando el scroll infinito más allá de 500 chats.

- **Control de Asistencia y Sesiones en Analíticas y Evolución de Score en Calidad (`AgentSessionsTab.tsx`, `AnalyticsDashboard.tsx`, `AnalyticsExportModal.tsx`, `AnalyticsExcelPreviewPanel.tsx`, `QualityScoreEvolutionPanel.tsx`, `QualityBoard.tsx`)**:
  - Agregada la pestaña **Asistencia y Sesiones** en `AnalyticsDashboard` y la hoja **5. Asistencia y Sesiones** en `AnalyticsExportModal` / `AnalyticsExcelPreviewPanel` (junto con su vista previa en vivo), mostrando ingresos, tiempo en el sistema, estado conectado/desconectado, activación de asignación automática y cierres por inactividad.
  - Agregada la pestaña **Evolución de Score** en `QualityBoard` (`QualityScoreEvolutionPanel`) con selector **Diario / Semanal / Mensual**, gráfica comparativa multi-agente (`Recharts`) frente al promedio del equipo y tabla de crecimiento (`deltaScore` vs período anterior y sparklines).

- **Mover notificaciones toast a la esquina inferior izquierda en escritorio (`src/components/ui/sonner.tsx`, `docs/spec/03_REALTIME_NOTIFICATIONS.md`)**:
  - Actualizada la posición de `<Sonner />` de `"bottom-right"` a `"bottom-left"` en escritorio (manteniendo `"bottom-center"` en móvil) y ajustado `offset` de `{ bottom: 72, right: 20 }` a `{ bottom: 72, left: 20 }` para evitar superposición con el panel lateral derecho de detalles del caso.

- **Evitar descarga automática de archivos `.docx` u otros documentos sin `mimeType` al abrir un chat (`MessageMediaBody.tsx`, `MessageMediaBody.test.tsx`)**:
  - *Causa raíz*: `isPdf` evaluaba `(isFile && !message.mimeType)` como `true`, por lo que documentos sin `mimeType` o no-PDF se renderizaban dentro de un `<iframe>` apuntando a `/api/media`, provocando que el navegador descargara automáticamente archivos `.docx` al entrar a la conversación.
  - *Solución*: Restringido `isPdf` únicamente a documentos con `mimeType` de PDF o extensión `.pdf` en `filename`/`mediaUrl`, actualizado el texto fallback a `"DOCUMENTO"` cuando `!isPdf`, y agregadas pruebas de regresión en `MessageMediaBody.test.tsx`.

- **Mostrar nombre del asesor asignado en mensajes salientes sin `agentId` (`ChatMessageItem.tsx`)**:
  - Actualizado el fallback de `messageAgentName` para usar `assignedAgentName` cuando el mensaje saliente (`author === "agent"`) no incluye `agentId`, evitando mostrar `"Agente"` en lugar del nombre del asesor que atiende el caso.

- **Scroll infinito sin tope de 500 y consulta de conteos reales (`use-operational-inbox.ts`, `conversation.gateway.ts`)**:
  - Eliminado el límite fijo de `500` en `loadMore` y en los refs de paginación de `use-operational-inbox.ts` para permitir cargar más de 500 casos al hacer scroll.
  - Agregado `getConversationCounts` (`/api/conversations/counts`) y expuesto `statusCounts` en `useOperationalInbox`.

- **Sanitización de colas activas contra departamentos vigentes y actualización a `v0.2.33` (`session.ts`, `use-session.ts`, `use-agent-directory-admin.ts`, `session.test.ts`, `package.json`, `AppShell.tsx`, `docs/spec/04_ASSIGNMENT_MANAGEMENT.md`)**:
  - *Problema*: Si un agente tenía colas previas en `activeDepartmentIds` de un departamento que luego le fue revocado, la sesión en UI podía conservar ese ID residual hasta una actualización manual.
  - *Solución*: `toSessionUser` y `toggleDepartmentQueue` ahora filtran estrictamente `activeDepartmentIds` contra los departamentos vigentes del usuario (`primaryDepartmentId` + `departmentIds`), `useAgentDirectoryAdmin` invalida también `["session", "me"]` al editar agentes, se añadió prueba de regresión en `session.test.ts` y se elevó la versión del frontend a `v0.2.33` (código y badge visual en `AppShell.tsx`).

- **Analíticas Gerenciales, Comparativa por Área y Vista Previa Dinámica de Excel (`AnalyticsDashboard.tsx`, `DepartmentsComparisonCard.tsx`, `AttendedCasesTable.tsx`, `AttendedCustomersTable.tsx`, `AnalyticsExportModal.tsx`, `AnalyticsExcelPreviewPanel.tsx`)**:
  - Rediseñado el tablero `/analiticas` en tres pestañas (_Resumen Gerencial_, _Detalle de Casos Atendidos_ y _Clientes Atendidos_) con filtro por departamento, comparativa entre áreas, métricas multi-agente (`Intervenidos`, `Resueltos`, `Transferidos`, `Clientes Únicos`, `Último Caso`), cajón de casos recientes por asesor (`AgentRecentCasesDrawer.tsx`) y etiquetas en español comprensibles para gerencia (`analytics-translations.ts`).
  - Implementado modal de exportación a Excel (`AnalyticsExportModal.tsx`) con selector de departamento, agente, presets (_Solo Ejecutivo_ / _Reporte Completo_), estimador de volumen y panel lateral derecho lado a lado (`AnalyticsExcelPreviewPanel.tsx`) que actualiza las pestañas (`1. Resumen Ejecutivo`, `2. Rendimiento Asesores`, `3. Detalle de Casos`, `4. Clientes Atendidos`) en vivo con datos reales desde la API.
- **Configuración de Departamento de Respaldo ante Desborde (`DepartmentParamsCard.tsx`, `DepartmentsDirectoryPanel.tsx`, `DepartmentWorkspace.tsx`, `department.ts`)**:
  - Agregado selector de `Departamento de respaldo por desborde` (`fallbackDepartmentId`) en la configuración y creación/edición de departamentos en `/departamentos`.
- **Motivos de Escalación y Bandeja Operativa (`escalation-reason.ts`, `OperationalInbox.tsx`, `InboxStatusTabs.tsx`, `ConversationListItem.tsx`)**:
  - Traducciones ampliadas de motivos de escalación en lenguaje de negocio y mejoras en la lista/tabs de conversaciones de la bandeja operativa.
- **Eliminación de parpadeo claro/oscuro en modo embebido ERP (`theme-provider.tsx`, `__root.tsx`, `useErpEmbedBridge.ts`)**:
  - Memoizado `setTheme` en `ThemeProvider` y evitado actualizaciones redundantes cuando el tema no cambia; añadido soporte inicial de `?theme=dark|light` en el script pre-hidratación de `RootShell`.
  - Refactorizado `useErpEmbedBridge` con refs estables para suscribirse una única vez al listener `postMessage` y emitir `ISP_READY` sin bucles de re-render con `ERP_SYNC`.
- **Modo Embebido SSO dentro de ERP Corporativo (`useErpEmbedBridge.ts`, `AppShell.tsx`, `.env`)**:
  - Agregado hook `useErpEmbedBridge` para detectar `?erpEmbed=1` (persistido en `sessionStorage`), anunciar `ISP_READY` hacia el shell padre, recibir actualizaciones `ERP_SYNC` (`token`, `theme`, `path`) mediante `postMessage` y canjear el token SSO vía `POST /api/auth/sso-exchange`.
  - Actualizado `AppShell.tsx` para mantener estado de carga SSO en lugar de redirigir a `/login` durante el handshake embebido y ocultar la barra lateral duplicada y el modal de cambio de contraseña cuando corre dentro del shell del ERP.
  - Actualizado `VITE_API_BASE_URL=http://localhost:4200` para apuntar al puerto dedicado del backend ISP sin colisionar con el puerto `3000`.

## [0.2.26] - 2026-11-12

### Added & Improved

- **Sticker Support UI**: Added rendering of WhatsApp stickers in `MessageMediaBody.tsx`, updated `ChatMessageItem` styles, and added sticker option in `ChatComposer` attachment menu. Includes size limit (500 KB) and WebP conversion.
- **Unassigned Case SLA Alerts**: Integrated real‑time `UNASSIGNED_SLA_BREACH` notifications, with operational inbox visual cues and quick‑action buttons.
- **Telegram Ops Panel**: Documented new admin panel improvements, status badges, and alert rules.
- **Clickable Links**: Fixed link rendering so URLs are clickable directly in conversation view.
- **Emoji/Sticker Message Refactor**: Replaced hard‑coded patterns with semantic detection, improving AI handling of gratitude and media messages.
- **Docs Sync**: Updated `docs/FOLDER_STRUCTURE.md` and related spec docs to reflect these changes.

All changes pass lint, type‑checking, and full test suite.
