# FICHA MAESTRA DE CONTEXTO — PROYECTO SIGO (TAXI & RUTA)
> Instrucción para la IA: Este archivo resume la arquitectura, estado actual y reglas de negocio del proyecto SIGO (Alianza 46 — San Vicente de Paul, Guayaquil).

## 1. Infraestructura
- URL Producción (Vercel): https://vercel.app
- Repositorio GitHub: https://github.com
- Base de Datos (Supabase): Proyecto TAXI&RUTA con 10 tablas expuestas en Data API (unidades, conductores, clientes, solicitudes, tickets_volante, alertas, asistencias, mensajes, usuarios, configuracion_sistema).
- Stack: React + TypeScript + Vite + Tailwind CSS + Supabase JS.

## 2. Vistas y APKs (public/)
- Administrador: /?vista=administrador
- Central GPS: /?vista=central
- App Pasajero: /?vista=pasajero&app=1 -> public/Pasajero_Alianza46.apk
- App Conductor: /?vista=conductor&app=1 -> public/Conductor_Alianza46.apk
- App Charly: /?vista=charly&app=1 -> public/Charly_Alianza46.apk

## 3. Archivos Clave
- src/lib/dispatch/types.ts
- src/lib/dispatch/store.tsx (incluye eliminarTicketsLibres y sync Supabase)
- src/components/dispatch/Configuracion.tsx (generador tickets TR-XXXX, impresion volantes 10x13 cm Cara A/B, borrado de libres)
- src/components/dispatch/PasajeroView.tsx (registro con ticket 1 uso o referido, selfie/cedula, cambio celular, PIN abordaje)
- public/volante-frente.png y public/volante-reverso.png

## 4. Reglas Críticas
- Tickets TR-XXXX son de 1 solo uso.
- Validar siempre con npm run build antes de git add . && git commit -m "..." && git push.
- Nunca incluir claves privadas en el repositorio.
