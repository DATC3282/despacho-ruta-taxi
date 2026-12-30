```
# FICHA MAESTRA DE CONTEXTO — PROYECTO SIGO (ALIANZA 46)

## 1. Datos Generales y Arquitectura
- **Nombre del Sistema:** SIGO (Taxi & Ruta — Cooperativa Alianza 46, Guayaquil, Ecuador).
- **Stack Tecnológico:** React + TypeScript + Vite + Tailwind CSS + Lucide Icons + Leaflet (mapas) + Supabase (base de datos y estado en la nube) + Vercel (hosting).
- **Repositorio GitHub:** `DATC3282/despacho-ruta-taxi` (rama `main`).
- **Estrategia Móvil (Cero gastos extra):** Acceso vía navegador + "Agregar a pantalla de inicio" (PWA) para Conductor y Charly; enlace de descarga `.APK` disponible en la cabecera de la App del Pasajero.
- **Modo de Trabajo con el Usuario:** El usuario no es programador. Siempre entregar código en bloques cortos y completos para copiar/pegar sin cortes, seguidos de comandos exactos (`npm run build`, `git add .`, `git commit -m "..."`, `git push`).

## 2. Módulos y Funcionalidades Implementadas
1. **Administrador (`Configuracion.tsx` y `GestionRegistros.tsx`):**
   - Gestión completa de Unidades, Conductores, Charlys, Pasajeros, Rutas y Volantes Publicitarios / Tarjetas QR (6 tarjetas por hoja A4).
   - **Teléfono Central / Auxilio SOS (`telCentral`):** Configurable en *Configuración → Identidad y Logotipo*, sincronizado con `localStorage` (`sigo_telefono_central_v1`) y mostrado tanto en la App del Pasajero como centrado dentro de `.caja-tel` al imprimir las Tarjetas QR.
   - **Registro de Charlys (`TabCharlys` en `GestionRegistros.tsx`):** Incluye campos obligatorios de **Usuario de acceso** (`usuario`) y **Contraseña de acceso** (`clave`) al crear o editar un punto de control.

2. **App del Pasajero (`PasajeroView.tsx` y `MapaSeguimientoPasajero.tsx`):**
   - Registro con código de volante/referido, selfie y cédula; recuperación de cuenta por cambio/robo de celular; ingreso por cédula.
   - **Selector Tema Día / Noche (`☀️ Día` / `🌙 Noche`):** Guardado en `localStorage` (`sigo_tema_pasajero_v1`).
   - **Tarjeta de Unidad Asignada:** Borde verde esmeralda, fotos de unidad y conductor, badge de modalidad, **PIN de abordaje** grande, botón SOS conectado al teléfono de Central, detalles desplegables del viaje y compartir por WhatsApp (`https://wa.me...`).
   - **Mapa GPS en Vivo Ampliable (`MapaSeguimientoPasajero.tsx`):** Usa Leaflet con marcadores en vivo del taxi y del pasajero (`L.point`), ruta punteada y botón flotante **"Ampliar mapa" / "Cerrar mapa"** a pantalla completa.

3. **App del Conductor (`ConductorView.tsx` y `BotonZelloGrande.tsx`):**
   - **Selector Tema Día / Noche (`☀️ Día` / `🌙 Noche`):** Guardado en `localStorage` (`sigo_tema_conductor_v1`).
   - **Tarjeta de Carrera:** Datos del pasajero, enlace a Google Maps, validación de **PIN de 4 dígitos** (`confirmarAbordoConPin`), *Confirmar Abordo* y *Finalizar Carrera*.
   - **Mapa GPS Ampliable:** Reutiliza `MapaSeguimientoPasajero` con botón de pantalla completa.
   - **Botones Inferiores Ergonómicos:** Lado a lado abajo: **PÁNICO / SOS** (36% ancho, rojo) + **RADIO ZELLO** (`BotonZelloGrande`, 64% ancho, PTT táctil conectado al Canal 1 de voz).

4. **App de Charly — Punto de Control (`CharlyView.tsx`):**
   - Login con usuario y contraseña (`buscarUsuarioPorClave`), encendiendo GPS al iniciar turno.
   - Interfaz móvil unificada con selector **Día / Noche** (`sigo_tema_charly_v1`), botón de **Finalizar Turno**, tarjeta verde con punto de control asignado, **Mapa GPS (`MapPanel`) ampliable a pantalla completa**, mensajería privada compacta con Central (`CommsPanel`) y botones inferiores lado a lado (**PÁNICO / SOS** 36% + **RADIO ZELLO** 64%).

## 3. Pendientes Sugeridos para Próximas Sesiones
- Asegurar que `telefonoCentral` en `src/lib/dispatch/store.tsx` también persista dentro del estado sincronizado con Supabase (actualmente usa `localStorage` + estado local).
- Pruebas operativas integrales en campo con celulares reales (audio Zello entre Central, Charly y Conductor; flujo completo de solicitud → asignación → PIN → abordo → finalización).

```