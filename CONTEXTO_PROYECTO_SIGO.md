```
# FICHA MAESTRA DE CONTEXTO Y ARQUITECTURA — PROYECTO SIGO (ALIANZA 46)

## 1. Identidad del Proyecto y Entorno Operativo
- **Nombre Oficial:** SIGO — Sistema Integrado de Gestión Operativa (Taxi & Ruta).
- **Organización:** Cooperativa de Taxis y Transporte Alianza 46 · San Vicente de Paúl, Guayaquil, Ecuador.
- **Repositorio GitHub:** `DATC3282/despacho-ruta-taxi` (rama principal `main`).
- **Despliegue en Vivo (Hosting):** Vercel conectado automáticamente a GitHub (cada `git push` publica la nueva versión en HTTPS).
- **Base de Datos y Tiempo Real:** Supabase (PostgreSQL + Realtime) mediante `@/lib/supabase` y `@/lib/dispatch/sincronizacion.ts`.
  - **Tablas principales en Supabase:** `conductores`, `unidades`, `clientes`, `solicitudes`, `usuarios`, `tickets_volante`, `alertas`, `jornadas`, `asistencias`, `mensajes`.
  - **Borrado sincronizado:** `eliminarDeNube(tabla, id)` en `sincronizacion.ts` ejecuta `DELETE` real en Supabase al eliminar conductores, unidades, clientes, solicitudes o usuarios en `store.tsx`.
  - **Estado inicial limpio (`seed.ts`):** Sin datos ficticios; conserva únicamente los usuarios base `plozano` (Administrador) y `central1` (Central).
- **Stack Tecnológico:** React 18 + TypeScript + Vite + Tailwind CSS + shadcn/ui + Lucide Icons + Leaflet / OpenStreetMap + `qrcode`.
- **Estrategia Móvil (Cero costos de tiendas):**
  - **Conductor y Charly:** Acceso vía navegador móvil en HTTPS + instalación como PWA ("Agregar a pantalla de inicio").
  - **Pasajero:** Acceso vía navegador / PWA o descarga directa de `.APK` desde su pantalla.
- **Reglas de Trabajo con el Usuario:**
  - El usuario no es programador.
  - Entregar siempre código en bloques cortos y completos para copiar/pegar sin cortes, indicando números de línea exactos y comandos de terminal en bloques separados (`npm run build`, `git add .`, `git commit -m "..."`, `git push`).

## 2. Claves de Almacenamiento Local (`localStorage`)
- `sigo_telefono_central_v1`: Teléfono oficial de Central / Auxilio SOS (usado en App Pasajero y Tarjetas QR).
- `sigo_sesion_conductor_id_v1`: ID del conductor con sesión activa en el celular (persiste hasta tocar *Cerrar Sesión*).
- `sigo_tema_pasajero_v1`, `sigo_tema_conductor_v1`, `sigo_tema_charly_v1`: Preferencia de tema `"oscuro"` o `"claro"` por rol.
- `sigo_comunicado_pasajeros_v1`: Objeto JSON `{ id, titulo, texto, videoUrl? }` del comunicado global vigente para pasajeros.
- `sigo_comunicado_leido_id`: ID del último comunicado cerrado por el pasajero en su dispositivo.

## 3. Mapa de Archivos Principales (`src/`)
- `src/lib/dispatch/types.ts`: Tipos e interfaces (`Unidad`, `Conductor`, `Cliente`, `Solicitud`, `Usuario`, `TicketVolante`, `Alerta`, `Estado`).
- `src/lib/dispatch/seed.ts`: `ESTADO_INICIAL` limpio con usuarios administrativos base.
- `src/lib/dispatch/acciones.ts`: Lógica pura de negocio (despacho con PIN, `finalizarCarrera` con conteo Taxi/Ruta, `certificarLlegadaRuta`, `llamarUnidadesPuntoSalida`, `registrarSalidaUnidadRuta`, `calificarServicio`, `panico`, `enviarComunicado`).
- `src/lib/dispatch/store.tsx`: Proveedor global `useDespacho()`, persistencia en nube, gestión de tickets, registro de pasajeros con alerta automática al Administrador.
- `src/lib/dispatch/sincronizacion.ts`: `cargarDesdeNube`, `guardarEnNube`, `eliminarDeNube`, `cargarTicketsNube`, `guardarTicketsNube`.
- `src/components/dispatch/Configuracion.tsx`: Identidad, logo, teléfono Central, rutas en mapa, generación por lotes de volantes, ventana modal de búsqueda/reimpresión de volantes dañados (4 por hoja A4) e impresión de Tarjetas QR para unidades (6 por hoja A4).
- `src/components/dispatch/GestionRegistros.tsx`: Administración de Conductores (con historial Taxi/Ruta y estrellas), Unidades, Charlys (con `ModalAccesoGenerado` + WhatsApp) y Pasajeros (con fecha/hora de registro y panel de difusión global con video).
- `src/components/dispatch/CentralView.tsx`: Panel de despacho, mapa en vivo por `alias`, alertas, radio Zello y **Control de Estación Ruta** (certificar llegada `+1 Ruta` e ingreso a cola).
- `src/components/dispatch/CharlyView.tsx`: Control en vía con login, tema Día/Noche, GPS, mapa ampliable, mensajería, SOS, Zello y **Cola de Ruta con selección múltiple (`1, 2, 3`)** para llamar al punto de salida y avanzar puestos.
- `src/components/dispatch/ConductorView.tsx`: App móvil del conductor con login persistente, estadísticas en vivo (**Taxi / Ruta / Estrellas**), alerta animada de avance al punto de salida de Charly, PIN de abordaje, mapa ampliable, Día/Noche, SOS y Zello grande.
- `src/components/dispatch/PasajeroView.tsx`: App móvil del pasajero con registro por volante/referido, recuperación *Cambié Celular*, alerta GPS apagado, banner de comunicados con reproductor **YouTube / Shorts / MP4**, seguimiento GPS en vivo, llamada a Central y **calificación con 1 a 5 estrellas + comentario**.

## 4. Flujos Operativos Detallados por Rol

### 4.1 Administrador (`Configuracion.tsx` y `GestionRegistros.tsx`)
1. **Volantes Publicitarios por Lotes y Reimpresión (`Configuracion.tsx`):**
   - Permite nombrar cada remesa (ej. `Lote 30/12/2026` o `Remesa Centro`) y generar códigos únicos `TR-XXXX`.
   - Mantiene la pantalla compacta: los códigos se gestionan dentro de un **Modal ("Ver / Reimprimir Dañados")** con filtro por lote y buscador por código.
   - Apenas un pasajero se registra con un código, este pasa a `usado = true` y **desaparece automáticamente** de la lista de disponibles.
   - Permite marcar códigos dañados y reimprimirlos en hojas A4 de **4 volantes por página** (`@page { size: A4 portrait }`, salto de página exacto cada 4 tarjetas).
2. **Tarjetas QR para Unidades (`Configuracion.tsx`):**
   - Genera una hoja A4 con **6 tarjetas recortables** que contienen el QR real de la App Pasajero, instrucciones de registro/recuperación y el **Teléfono de Central / Objetos Perdidos** centrado en `.caja-tel`.
3. **Alta de Conductores y Charlys (`ModalAccesoGenerado`):**
   - Al guardar un Conductor (usuario = cédula) o un Charly, abre automáticamente un modal con el enlace directo de acceso, usuario, contraseña y botón **"Enviar por WhatsApp"** (`https://whatsapp.com`).
4. **Historial y Valoración de Conductores:**
   - En la tabla de Conductores se muestra en tiempo real: `🚕 viajesTaxi · 🚐 viajesRuta` y `★ promedio (total calificaciones)`.
5. **Gestión de Pasajeros y Difusión Multimedia (`TabPasajeros`):**
   - Cada pasajero muestra su código personal, código de referido y **fecha + hora exacta de registro (`fechaRegistro`)**.
   - Cada registro nuevo dispara automáticamente una **alerta de notificación al Administrador/Central**.
   - Incluye el panel **"Comunicado / Publicidad a Todos los Pasajeros"** con **Título**, **Mensaje** y **Enlace de Video opcional** (YouTube, Shorts, MP4, TikTok o Facebook).

### 4.2 Central (`CentralView.tsx`)
- **Identificación en Mapa:** Todas las unidades se muestran por su `alias` corto en marcadores y listas.
- **Despacho Taxi:** Asigna unidad a solicitud pendiente, genera PIN de 4 dígitos y notifica al conductor y pasajero.
- **Control de Estación Ruta:**
  - **Certificar (+1 Ruta):** Suma `+1` a `viajesRuta` del conductor e ingresa la unidad al final de la cola de salida (`ordenColaRuta`).
  - **Ingresar a Cola:** Ingresa una unidad nueva al turno de salida sin sumar vuelta previa.

### 4.3 Charly — Punto de Control (`CharlyView.tsx`)
- **Cola de Ruta en Vivo:** Lista ordenada (`#1, #2, #3...`) de unidades formadas en estación.
- **Llamado Múltiple al Punto de Salida:** Charly selecciona **1, 2 o 3 unidades simultáneamente** y presiona **Llamar (X)**, asignándoles su turno en carril (`llamadoCharlyPos = 1, 2, 3`) y enviando alerta visual/sonora a los conductores.
- **Avance Automático:** Al presionar **Carril #1 · Salió**, la unidad sale de la cola y las siguientes avanzan automáticamente (`#2` pasa a `#1`, etc.).

### 4.4 Conductor (`ConductorView.tsx`)
- **Login Persistente:** Ingresa con Cédula + Contraseña (`sigo_sesion_conductor_id_v1`) y cierra solo con el botón **Cerrar Sesión**.
- **Tarjetas Superiores:** Perfil con disco/alias + barra de **Servicios Taxi / Vueltas Ruta / Valoración (`★`)** + **Alerta animada de Llamado de Charly** cuando es llamado al punto de salida.
- **Operación en Carrera:** Verificación de PIN de abordaje, botón **Finalizar Carrera** (incrementa `viajesTaxi` o `viajesRuta` y habilita la encuesta de estrellas al pasajero), **Mapa GPS Ampliable**, selector **Día/Noche**, vigilancia GPS continua, **Pánico SOS** y **Radio Zello grande**.

### 4.5 Pasajero (`PasajeroView.tsx`)
- **Acceso y Seguridad:** Registro con código de volante (`TR-XXXX`) o referido + selfie y cédula; recuperación de cuenta con *Cambié Celular*; alerta roja si el GPS está apagado.
- **Comunicados con Video:** Banner dorado superior que incrusta reproductor de **YouTube / Shorts** (`<iframe>`) o `<video>` MP4 directamente en la App.
- **Viaje y Calificación:** Tarjeta verde esmeralda con unidad asignada y **PIN de 4 dígitos**, mapa GPS ampliable, botón de llamada directa a Central y **tarjeta de calificación con 1 a 5 estrellas + comentario** al finalizar cada viaje.
```
