export const VISTAS = [
  { id: "administrador", nombre: "Administrador" },
  { id: "central", nombre: "Central" },
  { id: "charly", nombre: "Charly (Punto de Control)" },
  { id: "conductor", nombre: "App Conductor" },
  { id: "pasajero", nombre: "App Pasajero" },
] as const;
export type Vista = (typeof VISTAS)[number]["id"];
export const SECCIONES = [
  { id: "mapa", nombre: "Mapa y Monitoreo" },
  { id: "registros", nombre: "Gestión de Registros" },
  { id: "bitacora", nombre: "Bitácora de Turnos" },
  { id: "usuarios", nombre: "Usuarios del Sistema" },
  { id: "configuracion", nombre: "Configuración" },
  { id: "informes", nombre: "Informes" },
] as const;
export type Seccion = (typeof SECCIONES)[number]["id"];

export const esVista = (v: unknown): v is Vista => VISTAS.some((x) => x.id === v);
export const esSeccion = (v: unknown): v is Seccion => SECCIONES.some((x) => x.id === v);
