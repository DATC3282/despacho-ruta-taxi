export type Modalidad = "ruta" | "taxi";
/** Estado operativo de la unidad visto por Central. */
export type EstadoUnidad = "activo-ruta" | "activo-taxi" | "desconectado";
export type Rol = "administrador" | "supervisor" | "central" | "charly" | "conductor" | "pasajero";
export type RolUsuario = Exclude<Rol, "conductor" | "pasajero">;
export type Canal = "operaciones" | "radio";
export type TipoAlerta = "abordo" | "gps" | "panico" | "turno";
export type EstadoVerificacion = "pendiente" | "verificado" | "rechazado";
export type DestinatarioChat = "central" | "charly" | "administrador" | "supervisor";

export interface Conductor {
  id: string;
  nombre: string;
  cedula: string;
  telefono: string;
  direccion?: string;
  licencia: string;
  licenciaCaducidad?: string;
  /** Foto del rostro */
  foto: string | null;
  /** Copia de cédula (imagen o PDF en vista previa) */
  copiaCedula: string | null;
  /** Foto de la licencia de conducir */
  fotoLicencia?: string | null;
  bloqueado: boolean;
  /** Credencial de la app del conductor */
  usuario: string;
  clave: string;
  /** ACTIVO / EN TURNO: su unidad se muestra en el mapa */
  enTurno: boolean;
}

export interface Despacho {
  hora: string;
  confirmado: boolean;
}

export interface Unidad {
  id: string;
  /** Identificador corto y principal de la unidad en monitoreo */
  alias: string;
  disco: string;
  placa: string;
  modelo: string;
  marca: string;
  color: string;
  anio: string;
  foto: string | null;
  conductorId: string | null;
  modalidad: Modalidad;
  /** Etiqueta de unidad de refuerzo (registro rápido externo) */
  refuerzo: boolean;
  /** Desconectada por daño o motivo particular */
  desconectada: boolean;
  motivoDesconexion: string;
  /** Marca de hora de llegada a la estación/base (orden estricto de salida) */
  llegada: string | null;
  lat: number;
  lng: number;
  gps: boolean;
  despacho: Despacho | null;
  pasajeroId: string | null;
  carrera: "asignada" | "abordo" | null;
  /** Código PIN único de 4 dígitos para confirmar el abordaje seguro */
  pinAbordaje: string | null;
   ordenColaRuta?: number | null;
  llamadoCharlyPos?: number | null;
  llamadoCharlyHora?: string | null;
}

export interface Cliente {
  id: string;
  /** Código único del pasajero en la base de datos (ej. 0026) */
  codigoUsuario: string;
  /** Código de quien lo refirió al registrarse (ej. 0025) */
  codigoReferido: string;
  nombre: string;
  cedula: string;
  telefono: string;
  correo: string;
  direccion: string;
  /** Foto del rostro (selfie) */
  foto: string | null;
  /** Copia de cédula */
  copiaCedula: string | null;
  verificacion: EstadoVerificacion;
  fechaRegistro?: string;
}

export type EstadoSolicitud = "pendiente" | "asignada" | "abordo" | "finalizada";

/** Solicitud de viaje de un pasajero verificado para despacho con PIN. */
export interface Solicitud {
  id: string;
  pasajeroId: string;
  origen: string;
  destino: string;
  modalidad: Modalidad;
  estado: EstadoSolicitud;
  unidadId: string | null;
  pinAbordaje: string | null;
  /** En Ruta, requiere además confirmación por voz Zello antes de confirmar abordo */
  confirmadoVozZello: boolean;
  /** Minutos estimados de llegada de la unidad al pasajero */
  etaMinutos: number;
  hora: string;
    calificacion?: number | null;
  comentarioCalificacion?: string;
}

export interface Usuario {
  id: string;
  nombre: string;
  cedula: string;
  telefono: string;
  direccion?: string;
  usuario: string;
  clave: string;
  rol: RolUsuario;
  /** Punto de control, solo para Charly */
  punto: string;
  lat: number;
  lng: number;
  /** Voz y chat habilitados (aplica a Charly) */
  comunicacion: boolean;
  /** El Charly registró su ingreso: su ubicación se marca en el mapa */
  ingresado: boolean;
}

export interface Alerta {
  id: string;
  tipo: TipoAlerta;
  origen: "Conductor" | "Charly" | null;
  titulo: string;
  detalle: string;
  hora: string;
  unidadId: string | null;
  atendida: boolean;
}

export interface Mensaje {
  id: string;
  canal: Canal;
  autorId: string | null;
  autor: string;
  rol: Rol;
  tipo: "texto" | "radio" | "nota";
  texto: string;
  audioUrl: string | null;
  duracion: number;
  hora: string;
  /** Destinatario de mensaje privado; null = difusión en el canal */
  paraId: string | null;
  paraNombre: string;
}

export interface AudioRadio {
  id: string;
  /** Quien transmitió */
  autor: string;
  rol: Rol;
  fecha: string;
  hora: string;
  duracion: number;
  audioUrl: string | null;
}

/** Bitácora de jornada de una unidad: se abre al activarse y cierra al reportar retiro. */
export interface Jornada {
  id: string;
  unidadId: string;
  fecha: string;
  /** Hora de activación (inicio de jornada) */
  inicio: string;
  /** Hora del retiro; null mientras la jornada esté abierta */
  fin: string | null;
  /** Motivo del retiro (daño u otro) */
  motivoRetiro: string;
}

export type RolTurno = "charly" | "conductor";

/** Bitácora de ingreso y salida de turno de Charlys y conductores. */
export interface Asistencia {
  id: string;
  rol: RolTurno;
  usuarioId: string;
  nombre: string;
  /** Alias de la unidad; vacío en turnos de Charly */
  alias: string;
  fecha: string;
  ingreso: string;
  salida: string | null;
  /** Minutos trabajados; null mientras el turno siga abierto */
  duracionMin: number | null;
  /** Texto de la ubicación inicial (coordenadas) */
  ubicacion: string;
  punto: string;
  lat: number;
  lng: number;
}

export interface TransmisionEnVivo {
  autorId: string | null;
  autor: string;
  rol: Rol;
  etiquetaZello: string;
}

/** Ruta trazada sobre las calles de Guayaquil / Durán para mostrar en el mapa */
export interface RutaMapa {
  id: string;
  nombre: string;
  color: string;
  activa: boolean;
  /** Puntos [lat, lng] que dibujan el recorrido calle por calle */
  puntos: [number, number][];
}

export interface Estado {
  conductores: Conductor[];
  unidades: Unidad[];
  clientes: Cliente[];
  solicitudes: Solicitud[];
  usuarios: Usuario[];
  alertas: Alerta[];
  /** Audios transmitidos por radio general, para control de infracciones */
  audios: AudioRadio[];
  /** Bitácora de días laborados por unidad */
  jornadas: Jornada[];
  /** Historial de asistencia de Charlys */
  asistencias: Asistencia[];
  mensajes: Mensaje[];
  radioGeneral: boolean;
  /** Quién está transmitiendo en vivo por Canal 1 (Zello) */
  transmisionEnVivo: TransmisionEnVivo | null;
  estiloMapa: EstiloMapa;
  nombreApp: string;
  /** Logotipo personalizado del sistema en base64 o URL */
  logoSistema: string | null;
  /** Rutas trazadas en el mapa configurables por el Administrador */
  rutasMapa: RutaMapa[];
  tema: Tema;
  sesion: Sesion;
}

export const ESTILOS_MAPA = [
  { id: "claro", nombre: "Claro (Calles)", descripcion: "Calles tradicionales de OpenStreetMap" },
  { id: "oscuro", nombre: "Oscuro (Nocturno)", descripcion: "Fondo oscuro para turnos de noche" },
  { id: "satelite", nombre: "Satélite", descripcion: "Imágenes aéreas de la ciudad" },
  { id: "relieve", nombre: "Relieve", descripcion: "Terreno, cerros y curvas de nivel" },
] as const;
export type EstiloMapa = (typeof ESTILOS_MAPA)[number]["id"];
export const ESTILO_MAPA_POR_DEFECTO: EstiloMapa = "claro";

export const TEMAS = [
  { id: "claro", nombre: "Claro", descripcion: "Interfaz clara, ideal de día" },
  { id: "oscuro", nombre: "Oscuro", descripcion: "Interfaz oscura, ideal de noche" },
  { id: "sistema", nombre: "Sistema", descripcion: "Sigue la configuración del dispositivo" },
] as const;
export type Tema = (typeof TEMAS)[number]["id"];
export const TEMA_POR_DEFECTO: Tema = "claro";

/** Quién está usando la app en esta prueba de escritorio. */
export interface Sesion {
  centralId: string | null;
  charlyId: string | null;
  conductorId: string | null;
  pasajeroId: string | null;
}

export const CENTRO_GUAYAQUIL: [number, number] = [-2.1894, -79.8891];

export const ETIQUETA_ROL: Record<Rol, string> = {
  administrador: "Administrador",
  supervisor: "Supervisor",
  central: "Central",
  charly: "Charly",
  conductor: "Conductor",
  pasajero: "Pasajero",
};

export const ETIQUETA_VERIFICACION: Record<EstadoVerificacion, string> = {
  pendiente: "Pendiente",
  verificado: "Verificado",
  rechazado: "Rechazado",
};
export interface TicketVolante {
  codigo: string;
  lote: string;
  usado: boolean;
  usadoPorId?: string | null;
  usadoPorNombre?: string | null;
  usadoEn?: string | null;
}