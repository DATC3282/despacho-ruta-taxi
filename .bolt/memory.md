# Project memory

## Product intent & audience

- Sistema de gestión de flota tipo taxi (con estación/base "Charly"), con roles: Administrador, Central (operadores) y Conductor, más usuarios finales.
- Operación en español; la UI y dominio usan terminología de transporte (unidades, turnos, salidas, refuerzos).

## Brand personality & voice

- Tono operativo y directo, orientado a control de flota y trazabilidad (historiales, registros con fecha/hora/remitente).
- Copy de la app en español, claro y accionable (botones como "Asignar salida", "Refuerzo", "Comunicado").

## Visual design & UX direction

- Interfaz de paneles tipo consola: tablas/panels para colas y monitoreo, badges de estado (Activo (Ruta), Activo (Taxi), Desconectado) y etiquetas destacadas (p. ej. "Refuerzo").
- Flujos de alta rápida vía modales/dialogs (registro de refuerzo con campos básicos de conductor y vehículo: placa, marca, modelo, alias).
- Elementos destacados/visibles para avisos importantes en la vista del Conductor (recordatorio persistente).
- Canal de comunicaciones con mensajes destacados para comunicados masivos/individuales y controles de reproducción en historial de audio.
- Proyecto Vite + React; verificación estándar antes de cerrar cambios: typecheck, build y tests (13 tests existentes).

## Decisions, constraints & rationale

- Estados de unidad: Activo (Ruta), Activo (Taxi), Desconectado; Central desconecta indicando motivo (daño u otro) y el Conductor reconecta al volver a operativo.
- Vista del Conductor incluye recordatorio permanente de comunicar retiros a Central, más botón de auto-reporte de retiro que desconecta y registra motivo.
- "Orden de Salida en Estación": cola en orden estricto de llegada; las unidades se enlstan automáticamente al registrar llegada (con botón para registrarla si falta). Fila muestra posición, alias, estado y hora; "Asignar salida" atiende a la primera.
- Refuerzos: alta rápida desde Central/Administrador; alias automático o elegido, marcados con etiqueta "Refuerzo" en todo el sistema; el modelo de unidad incluye campo `marca`.
- Historial de radio de voz guarda fecha, hora, remitente, duración y reproducción, con fines de control de infracciones.
- Comunicados: individuales (conductor o usuario) y masivos (todos, conductores activos, o usuarios de Central/Charly); aparecen destacados en el canal de operaciones.
- Instucciones globales del usuario viven en `.bolt/prompt`; no se duplican aquí.

## Open questions & assumptions

- "Central/Charly" parece ser la marca o nombre de la operación; sin confirmación formal.
- Reglas de negocio de la cola (prioridades, expiración de posiciones, salidas canceladas) aún sin especificar más allá del orden estricto de llegada.
- Criterios exactos para el cambio automático entre Activo (Ruta) y Activo (Taxi) no definidos explícitamente; se asume gestión manual por rol.
- Definición de "infracciones" y uso del historial de audio para sanciones pendiente de detalle.