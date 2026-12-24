import { ESTILO_MAPA_POR_DEFECTO, TEMA_POR_DEFECTO, type Estado } from "./types";

export const NOMBRE_APP_POR_DEFECTO = "SIGO ( Sistema Integrado de Gestion Operativa )";

// Datos de ejemplo para la demostración.
export const ESTADO_INICIAL: Estado = {
  radioGeneral: true,
  transmisionEnVivo: null,
  estiloMapa: ESTILO_MAPA_POR_DEFECTO,
 nombreApp: "SIGO",
  logoSistema: "/logo-sigo.png",
  rutasMapa: [],
  tema: TEMA_POR_DEFECTO,
  sesion: { centralId: null, charlyId: null, conductorId: null, pasajeroId: null },
  conductores: [
    { id: "c1", nombre: "Luis Macías Zambrano", cedula: "0912345678", telefono: "0991234567", licencia: "Tipo C", foto: null, copiaCedula: null, bloqueado: false, usuario: "lmacias", clave: "macias123", enTurno: true },
    { id: "c2", nombre: "Jorge Villamar Ponce", cedula: "0923456789", telefono: "0982345678", licencia: "Tipo D", foto: null, copiaCedula: null, bloqueado: false, usuario: "jvillamar", clave: "villamar123", enTurno: false },
    { id: "c3", nombre: "Carlos Quimí Tomalá", cedula: "0934567890", telefono: "0973456789", licencia: "Tipo C", foto: null, copiaCedula: null, bloqueado: true, usuario: "cquimi", clave: "quimi123", enTurno: false },
    { id: "c4", nombre: "Marcos Chóez Bajaña", cedula: "0945678901", telefono: "0964567890", licencia: "Tipo D", foto: null, copiaCedula: null, bloqueado: false, usuario: "mchoez", clave: "choez123", enTurno: false },
    { id: "c5", nombre: "Andrés Rendón Vera", cedula: "0956789012", telefono: "0995678901", licencia: "Tipo C", foto: null, copiaCedula: null, bloqueado: false, usuario: "arendon", clave: "rendon123", enTurno: false },
  ],
  unidades: [
    { id: "u1", alias: "012", disco: "012", placa: "GBA-1245", modelo: "Aveo", marca: "Chevrolet", color: "Amarillo", anio: "2021", foto: null, conductorId: "c1", modalidad: "taxi", refuerzo: false, desconectada: false, motivoDesconexion: "", llegada: "06:02:10", lat: -2.1702, lng: -79.9001, gps: true, despacho: null, pasajeroId: "p1", carrera: "asignada", pinAbordaje: "4821" },
    { id: "u2", alias: "027", disco: "027", placa: "GSC-3381", modelo: "AK", marca: "Hino", color: "Blanco / Azul", anio: "2019", foto: null, conductorId: "c2", modalidad: "ruta", refuerzo: false, desconectada: false, motivoDesconexion: "", llegada: "06:03:45", lat: -2.1503, lng: -79.9102, gps: true, despacho: { hora: "06:30", confirmado: false }, pasajeroId: null, carrera: null, pinAbordaje: null },
    { id: "u3", alias: "034", disco: "034", placa: "GTD-9012", modelo: "Rio", marca: "Kia", color: "Amarillo", anio: "2022", foto: null, conductorId: "c3", modalidad: "taxi", refuerzo: false, desconectada: false, motivoDesconexion: "", llegada: "06:05:20", lat: -2.2051, lng: -79.9003, gps: true, despacho: null, pasajeroId: null, carrera: null, pinAbordaje: null },
    { id: "u4", alias: "041", disco: "041", placa: "GRX-5567", modelo: "OF 1721", marca: "Mercedes-Benz", color: "Blanco / Celeste", anio: "2020", foto: null, conductorId: "c4", modalidad: "ruta", refuerzo: false, desconectada: true, motivoDesconexion: "Daño en la caja de cambios", llegada: null, lat: -2.1851, lng: -79.9204, gps: false, despacho: null, pasajeroId: null, carrera: null, pinAbordaje: null },
    { id: "u5", alias: "058", disco: "058", placa: "GBP-7734", modelo: "Accent", marca: "Hyundai", color: "Amarillo", anio: "2023", foto: null, conductorId: "c5", modalidad: "taxi", refuerzo: false, desconectada: false, motivoDesconexion: "", llegada: "06:08:02", lat: -2.1953, lng: -79.8952, gps: true, despacho: null, pasajeroId: null, carrera: null, pinAbordaje: null },
  ],
  clientes: [
    { id: "p1", codigoUsuario: "0025", codigoReferido: "0001", nombre: "María Fernanda Alvarado", cedula: "0967890123", telefono: "0986789012", correo: "mf.alvarado@correo.ec", direccion: "Av. Francisco de Orellana y Justino Cornejo, Kennedy Norte", foto: null, copiaCedula: null, verificacion: "verificado" },
    { id: "p2", codigoUsuario: "0026", codigoReferido: "0025", nombre: "Roberto Santana Mite", cedula: "0978901234", telefono: "0977890123", correo: "rsantana@correo.ec", direccion: "Av. 9 de Octubre y Malecón Simón Bolívar", foto: null, copiaCedula: null, verificacion: "verificado" },
    { id: "p3", codigoUsuario: "0027", codigoReferido: "0025", nombre: "Gabriela Peñafiel Cruz", cedula: "0989012345", telefono: "0968901234", correo: "gpenafiel@correo.ec", direccion: "Urdesa Central, Víctor Emilio Estrada 420", foto: null, copiaCedula: null, verificacion: "pendiente" },
  ],
  solicitudes: [
    {
      id: "sol1",
      pasajeroId: "p1",
      origen: "Kennedy Norte, Av. Fco. de Orellana",
      destino: "Malecón 2000, Puerta 4",
      modalidad: "taxi",
      estado: "asignada",
      unidadId: "u1",
      pinAbordaje: "4821",
      confirmadoVozZello: false,
      etaMinutos: 4,
      hora: "06:10:15",
    },
    {
      id: "sol2",
      pasajeroId: "p2",
      origen: "Av. 9 de Octubre y Malecón",
      destino: "Aeropuerto José Joaquín de Olmedo",
      modalidad: "ruta",
      estado: "pendiente",
      unidadId: null,
      pinAbordaje: null,
      confirmadoVozZello: false,
      etaMinutos: 6,
      hora: "06:14:02",
    },
  ],
  usuarios: [
    { id: "a1", nombre: "Patricia Lozano", cedula: "0910001112", telefono: "0990001112", usuario: "plozano", clave: "admin123", rol: "administrador", punto: "", lat: 0, lng: 0, comunicacion: true, ingresado: false },
    { id: "a2", nombre: "Operador Central 1", cedula: "0910002223", telefono: "0990002223", usuario: "central1", clave: "central123", rol: "central", punto: "", lat: 0, lng: 0, comunicacion: true, ingresado: false },
    { id: "ch1", nombre: "Charly Norte", cedula: "0910003334", telefono: "0980003334", usuario: "charly.norte", clave: "norte123", rol: "charly", punto: "", lat: -2.1601, lng: -79.8903, comunicacion: true, ingresado: true },
    { id: "ch2", nombre: "Charly Sur", cedula: "0910004445", telefono: "0980004445", usuario: "charly.sur", clave: "sur123", rol: "charly", punto: "", lat: -2.2252, lng: -79.8951, comunicacion: true, ingresado: false },
  ],
  alertas: [
    { id: "al1", tipo: "gps", origen: null, titulo: "Pérdida de señal GPS/Datos", detalle: "Alias 041 · Marcos Chóez Bajaña", hora: "06:12:40", unidadId: "u4", atendida: false },
  ],
  audios: [
    { id: "ra1", autor: "Charly Norte", rol: "charly", fecha: "2026-12-19", hora: "06:05:30", duracion: 12, audioUrl: null },
    { id: "ra2", autor: "Operador Central 1", rol: "central", fecha: "2026-12-19", hora: "06:07:15", duracion: 8, audioUrl: null },
  ],
  jornadas: [
    { id: "j1", unidadId: "u1", fecha: "2026-12-19", inicio: "05:58:00", fin: "14:02:15", motivoRetiro: "Fin de turno" },
    { id: "j2", unidadId: "u2", fecha: "2026-12-19", inicio: "06:01:30", fin: "13:45:10", motivoRetiro: "Fin de turno" },
    { id: "j3", unidadId: "u1", fecha: "2026-12-20", inicio: "05:55:42", fin: null, motivoRetiro: "" },
    { id: "j4", unidadId: "u5", fecha: "2026-12-20", inicio: "06:04:05", fin: null, motivoRetiro: "" },
  ],
  asistencias: [
    { id: "as1", rol: "charly", usuarioId: "ch1", nombre: "Charly Norte", alias: "", fecha: "2026-12-19", ingreso: "05:50:00", salida: "14:00:30", duracionMin: 490, ubicacion: "-2.16010, -79.89030", punto: "", lat: -2.1601, lng: -79.8903 },
    { id: "as2", rol: "charly", usuarioId: "ch1", nombre: "Charly Norte", alias: "", fecha: "2026-12-21", ingreso: "05:52:18", salida: null, duracionMin: null, ubicacion: "-2.16010, -79.89030", punto: "", lat: -2.1601, lng: -79.8903 },
    { id: "as-c1", rol: "conductor", usuarioId: "c1", nombre: "Luis Macías Zambrano", alias: "012", fecha: "2026-12-21", ingreso: "05:48:00", salida: null, duracionMin: null, ubicacion: "-2.17020, -79.90010", punto: "", lat: -2.1702, lng: -79.9001 },
  ],
  mensajes: [
    { id: "m1", canal: "operaciones", autorId: "ch1", autor: "Charly Norte", rol: "charly", tipo: "texto", texto: "Punto de control Américas sin novedad.", audioUrl: null, duracion: 0, hora: "06:05:10", paraId: null, paraNombre: "" },
    { id: "m2", canal: "operaciones", autorId: "a2", autor: "Operador Central 1", rol: "central", tipo: "texto", texto: "Recibido. Atentos a la salida de las 06:30.", audioUrl: null, duracion: 0, hora: "06:05:42", paraId: null, paraNombre: "" },
  ],
};