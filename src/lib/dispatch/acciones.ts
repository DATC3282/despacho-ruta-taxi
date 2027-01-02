import type {
  Alerta,
  Asistencia,
  AudioRadio,
  Canal,
  Conductor,
  DestinatarioChat,
  Estado,
  EstiloMapa,
  Jornada,
  Mensaje,
  Modalidad,
  Rol,
  Sesion,
  Solicitud,
  Tema,
  Unidad,
  Usuario,
} from "./types";
import { CENTRO_GUAYAQUIL, ETIQUETA_ROL } from "./types";

/** Identificador y hora que aporta quien ejecuta la acción. */
export interface Meta {
  id: string;
  hora: string;
}

export const AVISO_SIN_GPS = "Sin señal GPS/Datos";

const conUnidad = (e: Estado, id: string, f: (u: Unidad) => Unidad): Estado => ({
  ...e,
  unidades: e.unidades.map((u) => (u.id === id ? f(u) : u)),
});

const conAlerta = (e: Estado, a: Alerta): Estado => ({ ...e, alertas: [a, ...e.alertas] });

export function conductorDe(e: Estado, unidadId: string) {
  const u = e.unidades.find((x) => x.id === unidadId);
  return e.conductores.find((c) => c.id === u?.conductorId) ?? null;
}

/** En monitoreo la unidad se identifica solo por su Alias, nunca por la placa. */
export function etiquetaUnidad(e: Estado, unidadId: string): string {
  const u = e.unidades.find((x) => x.id === unidadId);
  if (!u) return "Unidad";
  return `Alias ${u.alias} · ${conductorDe(e, unidadId)?.nombre ?? "Sin conductor"}`;
}

/** Central solo puede despachar una unidad con señal GPS activa y conductor asignado. */
export function puedeDespachar(u: Pick<Unidad, "gps" | "conductorId">): {
  permitido: boolean;
  motivo: string | null;
} {
  if (!u.gps) return { permitido: false, motivo: AVISO_SIN_GPS };
  if (!u.conductorId) return { permitido: false, motivo: "Sin conductor asignado" };
  return { permitido: true, motivo: null };
}

/** Un conductor bloqueado por Administración no puede hacer nada en su app. */
export function conductorHabilitado(e: Estado, unidadId: string): boolean {
  const c = conductorDe(e, unidadId);
  return c !== null && !c.bloqueado;
}

/** Motivo por el que alguien no puede transmitir en un canal, o null si puede. */
export function bloqueoComunicacion(
  e: Estado,
  canal: Canal,
  rol: Rol,
  autorId: string | null,
): string | null {
  if (canal === "radio" && !e.radioGeneral) return "Radio de voz general deshabilitada";
  if (rol === "charly") {
    const u = e.usuarios.find((x) => x.id === autorId);
    if (!u || !u.comunicacion) return "Comunicación deshabilitada";
  }
  return null;
}

export function cambiarEstiloMapa(e: Estado, estiloMapa: EstiloMapa): Estado {
  return { ...e, estiloMapa };
}

export function cambiarNombreApp(e: Estado, nombreApp: string): Estado {
  const nombre = nombreApp.trim().slice(0, 40);
  return nombre ? { ...e, nombreApp: nombre } : e;
}

export function cambiarTema(e: Estado, tema: Tema): Estado {
  return { ...e, tema };
}

export function cambiarSesion(e: Estado, sesion: Partial<Sesion>): Estado {
  return { ...e, sesion: { ...e.sesion, ...sesion } };
}

export function horaCorta(hora: string): string {
  const [h = "0", m = "00"] = hora.trim().split(":");
  return `${h.padStart(2, "0")}:${m.padStart(2, "0")}`;
}

export function textoUbicacion(lat: number, lng: number): string {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

/** Minutos entre el ingreso y la salida del mismo día (o cruce de medianoche). */
export function duracionMinutos(fecha: string, ingreso: string, salida: string): number {
  const a = Date.parse(`${fecha}T${normalizarHora(ingreso)}`);
  const b = Date.parse(`${fecha}T${normalizarHora(salida)}`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  let ms = b - a;
  if (ms < 0) ms += 86_400_000;
  return Math.round(ms / 60000);
}

export function textoDuracion(min: number | null): string {
  if (min === null) return "En turno";
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h <= 0) return `${m} min`;
  return `${h} h ${m} min`;
}

function normalizarHora(hora: string): string {
  const [h = "0", m = "00", s = "00"] = hora.trim().split(":");
  return `${h.padStart(2, "0")}:${m.padStart(2, "0")}:${s.padStart(2, "0")}`;
}

function alertaTurno(meta: Meta, detalle: string, origen: Alerta["origen"]): Alerta {
  return {
    id: `${meta.id}-alerta`,
    tipo: "turno",
    origen,
    titulo: "Turno",
    detalle,
    hora: horaCorta(meta.hora),
    unidadId: null,
    atendida: false,
  };
}

export function buscarUsuarioPorClave(e: Estado, usuario: string, clave: string): Usuario | null {
  const nombre = usuario.trim().toLowerCase();
  if (!nombre || !clave) return null;
  return (
    e.usuarios.find((u) => u.usuario.trim().toLowerCase() === nombre && u.clave === clave) ?? null
  );
}

export function buscarConductorPorClave(
  e: Estado,
  usuario: string,
  clave: string,
): { conductor: Conductor | null; bloqueado: boolean } {
  const nombre = usuario.trim().toLowerCase();
  if (!nombre || !clave) return { conductor: null, bloqueado: false };
  const c = e.conductores.find(
    (x) => x.usuario.trim().toLowerCase() === nombre && x.clave === clave,
  );
  if (!c) return { conductor: null, bloqueado: false };
  if (c.bloqueado) return { conductor: null, bloqueado: true };
  return { conductor: c, bloqueado: false };
}

export function iniciarSesionCentral(e: Estado, id: string): Estado {
  const u = e.usuarios.find((x) => x.id === id && x.rol === "central");
  if (!u) return e;
  return { ...e, sesion: { ...e.sesion, centralId: id } };
}

export function cerrarSesionCentral(e: Estado): Estado {
  return { ...e, sesion: { ...e.sesion, centralId: null } };
}

/** El Charly inicia turno: queda ACTIVO, se marca en el mapa y se abre la bitácora. */
export function iniciarTurnoCharly(
  e: Estado,
  meta: Meta,
  id: string,
  pos?: { lat: number; lng: number },
): Estado {
  const ch = e.usuarios.find((u) => u.id === id && u.rol === "charly");
  if (!ch) return e;
  const lat = pos?.lat ?? ch.lat;
  const lng = pos?.lng ?? ch.lng;
  const abierta = e.asistencias.some((a) => a.usuarioId === id && a.rol === "charly" && !a.salida);
  const usuarios = e.usuarios.map((u) =>
    u.id === id ? { ...u, ingresado: true, lat, lng } : u,
  );
  const base: Estado = {
    ...e,
    usuarios,
    sesion: { ...e.sesion, charlyId: id },
  };
  if (ch.ingresado && abierta) return base;
  const asistencia: Asistencia = {
    id: meta.id,
    rol: "charly",
    usuarioId: id,
    nombre: ch.nombre,
    alias: "",
    fecha: hoy(),
    ingreso: meta.hora,
    salida: null,
    duracionMin: null,
    ubicacion: textoUbicacion(lat, lng),
    punto: "",
    lat,
    lng,
  };
  return {
    ...base,
    asistencias: [asistencia, ...e.asistencias],
    alertas: [
      alertaTurno(
        meta,
        `Charly ${ch.nombre} inició turno — Ubicación GPS activada`,
        "Charly",
      ),
      ...e.alertas,
    ],
  };
}

/** El conductor inicia turno: queda ACTIVO, enciende el GPS de su unidad y abre la bitácora. */
export function iniciarTurnoConductor(
  e: Estado,
  meta: Meta,
  id: string,
  pos?: { lat: number; lng: number },
): Estado {
  const c = e.conductores.find((x) => x.id === id);
  if (!c || c.bloqueado) return e;
  const unidad = e.unidades.find((u) => u.conductorId === id);
  const lat = pos?.lat ?? unidad?.lat ?? CENTRO_GUAYAQUIL[0];
  const lng = pos?.lng ?? unidad?.lng ?? CENTRO_GUAYAQUIL[1];
  const abierta = e.asistencias.some(
    (a) => a.usuarioId === id && a.rol === "conductor" && !a.salida,
  );
  const base: Estado = {
    ...e,
    sesion: { ...e.sesion, conductorId: id },
    conductores: e.conductores.map((x) => (x.id === id ? { ...x, enTurno: true } : x)),
    unidades: e.unidades.map((u) =>
      u.conductorId === id ? { ...u, lat, lng, gps: true } : u,
    ),
  };
  if (c.enTurno && abierta) return base;
  const alias = unidad?.alias ?? "—";
  const asistencia: Asistencia = {
    id: meta.id,
    rol: "conductor",
    usuarioId: id,
    nombre: c.nombre,
    alias: unidad?.alias ?? "",
    fecha: hoy(),
    ingreso: meta.hora,
    salida: null,
    duracionMin: null,
    ubicacion: textoUbicacion(lat, lng),
    punto: "",
    lat,
    lng,
  };
  return {
    ...base,
    asistencias: [asistencia, ...base.asistencias],
    alertas: [
      alertaTurno(
        meta,
        `Unidad ${alias} / Conductor ${c.nombre} inició turno — Ubicación GPS activada`,
        "Conductor",
      ),
      ...base.alertas,
    ],
  };
}

export function cambiarModalidad(e: Estado, unidadId: string, modalidad: Modalidad): Estado {
  return conUnidad(e, unidadId, (u) => ({ ...u, modalidad }));
}

export function programarDespacho(e: Estado, unidadId: string, hora: string): Estado {
  const u = e.unidades.find((x) => x.id === unidadId);
  if (!u || !puedeDespachar(u).permitido || !hora) return e;
  return conUnidad(e, unidadId, (x) => ({ ...x, despacho: { hora, confirmado: false } }));
}

export function confirmarSalida(e: Estado, unidadId: string): Estado {
  if (!conductorHabilitado(e, unidadId)) return e;
  return conUnidad(e, unidadId, (u) =>
    u.despacho ? { ...u, despacho: { ...u.despacho, confirmado: true } } : u,
  );
}

export function asignarPasajero(e: Estado, unidadId: string, clienteId: string | null): Estado {
  return conUnidad(e, unidadId, (u) => ({
    ...u,
    pasajeroId: clienteId,
    carrera: clienteId ? "asignada" : null,
    pinAbordaje: clienteId ? u.pinAbordaje : null,
  }));
}

/** Genera un código PIN numérico único de 4 dígitos que no esté activo en otra unidad. */
export function generarPinUnico(e: Estado, aleatorio: () => number = Math.random): string {
  const usados = new Set(e.unidades.map((u) => u.pinAbordaje).filter((p): p is string => !!p));
  for (let i = 0; i < 50; i++) {
    const candidato = String(Math.floor(1000 + aleatorio() * 9000));
    if (!usados.has(candidato)) return candidato;
  }
  for (let n = 1000; n <= 9999; n++) {
    const candidato = String(n);
    if (!usados.has(candidato)) return candidato;
  }
  return "0000";
}

/** Despacha una unidad a un pasajero verificado generando un Código PIN único de 4 dígitos. */
export function despacharConPin(
  e: Estado,
  unidadId: string,
  clienteId: string,
  pinForzado?: string,
): { estado: Estado; ok: boolean; error: string | null; pin: string | null } {
  const u = e.unidades.find((x) => x.id === unidadId);
  if (!u) return { estado: e, ok: false, error: "Unidad no encontrada", pin: null };
  if (u.desconectada) return { estado: e, ok: false, error: "La unidad está desconectada", pin: null };
  const permiso = puedeDespachar(u);
  if (!permiso.permitido) return { estado: e, ok: false, error: permiso.motivo, pin: null };
  if (!conductorHabilitado(e, unidadId)) {
    return { estado: e, ok: false, error: "El conductor asignado está bloqueado", pin: null };
  }
  const pasajero = e.clientes.find((c) => c.id === clienteId);
  if (!pasajero) return { estado: e, ok: false, error: "Pasajero no encontrado", pin: null };
  if (pasajero.verificacion !== "verificado") {
    return {
      estado: e,
      ok: false,
      error: "El pasajero debe estar verificado antes de despachar",
      pin: null,
    };
  }
  const pin = pinForzado && /^\d{4}$/.test(pinForzado) ? pinForzado : generarPinUnico(e);
  return {
    estado: conUnidad(e, unidadId, (x) => ({
      ...x,
      pasajeroId: clienteId,
      carrera: "asignada",
      pinAbordaje: pin,
    })),
    ok: true,
    error: null,
    pin,
  };
}

/** Confirma el abordaje validando el código PIN de 4 dígitos del pasajero. */
export function confirmarAbordoConPin(
  e: Estado,
  meta: Meta,
  unidadId: string,
  pinIngresado: string,
): { estado: Estado; ok: boolean; error: string | null } {
  const u = e.unidades.find((x) => x.id === unidadId);
  if (!u || u.carrera !== "asignada") {
    return { estado: e, ok: false, error: "No hay una solicitud asignada para esta unidad" };
  }
  if (!conductorHabilitado(e, unidadId)) {
    return { estado: e, ok: false, error: "El conductor asignado está bloqueado" };
  }
  if (u.pinAbordaje && pinIngresado.trim() !== u.pinAbordaje) {
    return { estado: e, ok: false, error: "Código PIN incorrecto" };
  }
  const siguiente = confirmarAbordo(e, meta, unidadId);
  return {
    estado: {
      ...siguiente,
      solicitudes: siguiente.solicitudes.map((s) =>
        s.unidadId === unidadId && s.estado === "asignada" ? { ...s, estado: "abordo" } : s,
      ),
    },
    ok: true,
    error: null,
  };
}

/** Asigna una unidad activa a una solicitud de pasajero verificado generando un PIN único. */
export function asignarSolicitudConPin(
  e: Estado,
  solicitudId: string,
  unidadId: string,
  pinForzado?: string,
): { estado: Estado; ok: boolean; error: string | null; pin: string | null } {
  const sol = e.solicitudes.find((s) => s.id === solicitudId);
  if (!sol) return { estado: e, ok: false, error: "Solicitud no encontrada", pin: null };
  if (sol.estado !== "pendiente") {
    return { estado: e, ok: false, error: "La solicitud ya fue asignada", pin: null };
  }
  const r = despacharConPin(e, unidadId, sol.pasajeroId, pinForzado);
  if (!r.ok || !r.pin) return r;
  return {
    estado: {
      ...r.estado,
      solicitudes: r.estado.solicitudes.map((s) =>
        s.id === solicitudId
          ? { ...s, estado: "asignada", unidadId, pinAbordaje: r.pin }
          : s,
      ),
    },
    ok: true,
    error: null,
    pin: r.pin,
  };
}

/** Crea una nueva solicitud de pasajero verificado (origen, destino, Taxi/Ruta). */
export function crearSolicitud(
  e: Estado,
  meta: Meta,
  datos: { pasajeroId: string; origen: string; destino: string; modalidad: Modalidad },
): { estado: Estado; ok: boolean; error: string | null } {
  const pasajero = e.clientes.find((c) => c.id === datos.pasajeroId);
  if (!pasajero) return { estado: e, ok: false, error: "Pasajero no encontrado" };
  if (pasajero.verificacion !== "verificado") {
    return { estado: e, ok: false, error: "Solo pasajeros verificados pueden solicitar unidad" };
  }
  if (!datos.origen.trim() || !datos.destino.trim()) {
    return { estado: e, ok: false, error: "Completa origen y destino" };
  }
  const nueva: Solicitud = {
    id: meta.id,
    pasajeroId: datos.pasajeroId,
    origen: datos.origen.trim().slice(0, 120),
    destino: datos.destino.trim().slice(0, 120),
    modalidad: datos.modalidad,
    estado: "pendiente",
    unidadId: null,
    pinAbordaje: null,
    hora: meta.hora,
  };
  return { estado: { ...e, solicitudes: [nueva, ...e.solicitudes] }, ok: true, error: null };
}

/** Cancela la asignación de una solicitud devolviéndola a estado pendiente y liberando la unidad. */
export function cancelarAsignacionSolicitud(e: Estado, solicitudId: string): Estado {
  const sol = e.solicitudes.find((s) => s.id === solicitudId);
  if (!sol || !sol.unidadId || sol.estado !== "asignada") return e;
  return {
    ...conUnidad(e, sol.unidadId, (u) => ({
      ...u,
      pasajeroId: null,
      carrera: null,
      pinAbordaje: null,
    })),
    solicitudes: e.solicitudes.map((s) =>
      s.id === solicitudId
        ? { ...s, estado: "pendiente", unidadId: null, pinAbordaje: null }
        : s,
    ),
  };
}

/** Asigna una unidad a un conductor liberando cualquier asignación previa del mismo conductor. */
export function asignarUnidadAConductor(
  e: Estado,
  conductorId: string,
  unidadId: string | null,
): Estado {
  return {
    ...e,
    unidades: e.unidades.map((u) => {
      if (unidadId && u.id === unidadId) return { ...u, conductorId };
      if (u.conductorId === conductorId) return { ...u, conductorId: null };
      return u;
    }),
  };
}

/** Filtra el historial de mensajería privada (Canal 2) según el destinatario elegido. */
export function filtrarMensajesPrivados(
  mensajes: Mensaje[],
  autorId: string | null,
  destinatarioRol: DestinatarioChat,
  destinatariosIds: string[],
  destinatarioActivoId: string | null,
): Mensaje[] {
  const idsObjetivo = new Set(destinatarioActivoId ? [destinatarioActivoId] : destinatariosIds);
  const claveRol = `rol:${destinatarioRol}`;
  return mensajes.filter((m) => {
    if (m.canal !== "operaciones") return false;
    const enviadoPorMi = autorId !== null && m.autorId === autorId;
    if (enviadoPorMi) {
      if (m.paraId && (idsObjetivo.has(m.paraId) || m.paraId === claveRol)) return true;
      if (
        !m.paraId &&
        m.paraNombre.toLowerCase() === destinatarioRol &&
        m.tipo !== "radio"
      ) {
        return true;
      }
      return false;
    }
    const autorCoincide =
      (m.autorId !== null && idsObjetivo.has(m.autorId)) ||
      (m.autorId === null && m.rol === destinatarioRol);
    if (!autorCoincide) return false;
    if (m.paraId === null) return true;
    return autorId !== null && m.paraId === autorId;
  });
}

export function confirmarAbordo(e: Estado, meta: Meta, unidadId: string): Estado {
  const u = e.unidades.find((x) => x.id === unidadId);
  if (!u || u.carrera !== "asignada" || !conductorHabilitado(e, unidadId)) return e;
  const pasajero = e.clientes.find((c) => c.id === u.pasajeroId);
  return conAlerta(
    conUnidad(e, unidadId, (x) => ({ ...x, carrera: "abordo" })),
    {
      id: meta.id,
      tipo: "abordo",
      origen: null,
      titulo: "Unidad en punto de abordo",
      detalle: `${etiquetaUnidad(e, unidadId)}${pasajero ? ` · Pasajero: ${pasajero.nombre}` : ""}`,
      hora: meta.hora,
      unidadId,
      atendida: false,
    },
  );
}

export function finalizarCarrera(e: Estado, unidadId: string): Estado {
  const u = e.unidades.find((x) => x.id === unidadId);
  if (!u || u.carrera !== "abordo" || !conductorHabilitado(e, unidadId)) return e;
  const sol = e.solicitudes.find((s) => s.unidadId === unidadId && s.estado === "abordo");
  const mod = sol?.modalidad ?? u.modalidad;
  return {
    ...conUnidad(e, unidadId, (x) => ({
      ...x,
      carrera: null,
      pasajeroId: null,
      pinAbordaje: null,
    })),
    conductores: e.conductores.map((c) => {
      if (c.id !== u.conductorId) return c;
      return mod === "ruta"
        ? { ...c, viajesRuta: (c.viajesRuta ?? 0) + 1 }
        : { ...c, viajesTaxi: (c.viajesTaxi ?? 0) + 1 };
    }),
    solicitudes: e.solicitudes.map((s) =>
      s.unidadId === unidadId && s.estado === "abordo" ? { ...s, estado: "finalizada" } : s,
    ),
  };
  return conAlerta(siguiente, {
    id: meta.id,
    tipo: "gps",
    origen: null,
    titulo: "Pérdida de señal GPS/Datos",
    detalle: etiquetaUnidad(e, unidadId),
    hora: meta.hora,
    unidadId,
    atendida: false,
  });
}

export function activarPanico(
  e: Estado,
  meta: Meta,
  origen: "Conductor" | "Charly",
  quienId: string,
): Estado {
  if (origen === "Conductor") {
    if (!conductorHabilitado(e, quienId)) return e;
    return conAlerta(e, {
      id: meta.id,
      tipo: "panico",
      origen,
      titulo: "Botón de Pánico",
      detalle: etiquetaUnidad(e, quienId),
      hora: meta.hora,
      unidadId: quienId,
      atendida: false,
    });
  }
  const ch = e.usuarios.find((u) => u.id === quienId && u.rol === "charly");
  if (!ch) return e;
  return conAlerta(e, {
    id: meta.id,
    tipo: "panico",
    origen,
    titulo: "Botón de Pánico",
    detalle: `${ch.nombre} · ${ch.punto}`,
    hora: meta.hora,
    unidadId: null,
    atendida: false,
  });
}

export function atenderAlerta(e: Estado, alertaId: string): Estado {
  return {
    ...e,
    alertas: e.alertas.map((a) => (a.id === alertaId ? { ...a, atendida: true } : a)),
  };
}

export interface NuevoMensaje {
  canal: Canal;
  autorId: string | null;
  autor: string;
  rol: Rol;
  tipo: Mensaje["tipo"];
  texto: string;
  audioUrl: string | null;
  duracion: number;
  /** Destinatario de mensaje privado; null = difusión en el canal */
  paraId?: string | null;
  paraNombre?: string;
}

export function enviarMensaje(e: Estado, meta: Meta, m: NuevoMensaje): Estado {
  if (bloqueoComunicacion(e, m.canal, m.rol, m.autorId)) return e;
  if (m.tipo === "texto" && !m.texto.trim()) return e;
  const mensaje: Mensaje = {
    id: meta.id,
    canal: m.canal,
    autorId: m.autorId,
    autor: m.autor,
    rol: m.rol,
    tipo: m.tipo,
    texto: m.texto.trim().slice(0, 500),
    audioUrl: m.audioUrl,
    duracion: m.duracion,
    hora: meta.hora,
    paraId: m.paraId ?? null,
    paraNombre: m.paraNombre ?? "",
  };
  return { ...e, mensajes: [...e.mensajes, mensaje] };
}

/** Las unidades con GPS se desplazan; sin señal la posición queda congelada. */
export function moverUnidades(e: Estado, paso: (u: Unidad) => [number, number]): Estado {
  return {
    ...e,
    unidades: e.unidades.map((u) => {
      if (!u.gps) return u;
      const [dLat, dLng] = paso(u);
      return { ...u, lat: u.lat + dLat, lng: u.lng + dLng };
    }),
  };
}

/** Estado operativo mostrado por Central: Activo (Ruta/Taxi) o Desconectado. */
export function estadoDeUnidad(u: Unidad): "activo-ruta" | "activo-taxi" | "desconectado" {
  if (u.desconectada) return "desconectado";
  return u.modalidad === "ruta" ? "activo-ruta" : "activo-taxi";
}

export const ETIQUETA_ESTADO = {
  "activo-ruta": "Activo (Ruta)",
  "activo-taxi": "Activo (Taxi)",
  desconectado: "Desconectado",
} as const;

/** Central marca la unidad como desconectada por daño o motivo particular. Cierra su jornada. */
export function desconectarUnidad(e: Estado, unidadId: string, motivo: string): Estado {
  const u = e.unidades.find((x) => x.id === unidadId);
  if (!u || u.desconectada) return e;
  const siguiente = conUnidad(e, unidadId, (x) => ({
    ...x,
    desconectada: true,
    motivoDesconexion: motivo.trim().slice(0, 200),
    llegada: null,
  }));
  const conFin = cerrarJornadaAbierta(siguiente, unidadId, motivo.trim().slice(0, 200));
  if (u.despacho) {
    return conUnidad(conFin, unidadId, (x) => ({ ...x, despacho: null, carrera: null }));
  }
  return conFin;
}

export function reconectarUnidad(e: Estado, unidadId: string): Estado {
  const u = e.unidades.find((x) => x.id === unidadId);
  if (!u) return e;
  const siguiente = conUnidad(e, unidadId, (x) => ({
    ...x,
    desconectada: false,
    motivoDesconexion: "",
  }));
  return abrirJornada(siguiente, unidadId);
}

function hoy(): string {
  return new Date().toISOString().slice(0, 10);
}

function ahora(): string {
  return new Date().toLocaleTimeString("es-EC", { hour12: false });
}

/** Abre una jornada en la bitácora para la unidad (si no tiene una abierta). */
export function abrirJornada(e: Estado, unidadId: string): Estado {
  const abierta = e.jornadas.some((j) => j.unidadId === unidadId && !j.fin);
  if (abierta) return e;
  const j: Jornada = {
    id: crypto.randomUUID(),
    unidadId,
    fecha: hoy(),
    inicio: ahora(),
    fin: null,
    motivoRetiro: "",
  };
  return { ...e, jornadas: [j, ...e.jornadas] };
}

/** Cierra la jornada abierta de la unidad registrando el motivo del retiro. */
export function cerrarJornadaAbierta(e: Estado, unidadId: string, motivo: string): Estado {
  const abierta = e.jornadas.find((j) => j.unidadId === unidadId && !j.fin);
  if (!abierta) return e;
  return {
    ...e,
    jornadas: e.jornadas.map((j) =>
      j.id === abierta.id ? { ...j, fin: ahora(), motivoRetiro: motivo } : j,
    ),
  };
}

/** El Charly cierra turno: queda FUERA DE TURNO, se oculta del mapa y se cierra la bitácora. */
export function finalizarTurnoCharly(e: Estado, meta: Meta, usuarioId: string): Estado {
  const ch = e.usuarios.find((u) => u.id === usuarioId && u.rol === "charly");
  if (!ch) return e;
  const abierta = e.asistencias.find(
    (a) => a.usuarioId === usuarioId && a.rol === "charly" && !a.salida,
  );
  const hhmm = horaCorta(meta.hora);
  return {
    ...e,
    usuarios: e.usuarios.map((u) => (u.id === usuarioId ? { ...u, ingresado: false } : u)),
    sesion: e.sesion.charlyId === usuarioId ? { ...e.sesion, charlyId: null } : e.sesion,
    asistencias: abierta
      ? e.asistencias.map((a) =>
          a.id === abierta.id
            ? {
                ...a,
                salida: meta.hora,
                duracionMin: duracionMinutos(a.fecha, a.ingreso, meta.hora),
              }
            : a,
        )
      : e.asistencias,
    alertas: [
      alertaTurno(meta, `Charly ${ch.nombre} registró salida de turno a las ${hhmm}`, "Charly"),
      ...e.alertas,
    ],
  };
}

/** El conductor cierra turno: queda FUERA DE TURNO y su unidad deja de mostrarse activa. */
export function finalizarTurnoConductor(e: Estado, meta: Meta, conductorId: string): Estado {
  const c = e.conductores.find((x) => x.id === conductorId);
  if (!c) return e;
  const unidad = e.unidades.find((u) => u.conductorId === conductorId);
  const abierta = e.asistencias.find(
    (a) => a.usuarioId === conductorId && a.rol === "conductor" && !a.salida,
  );
  const hhmm = horaCorta(meta.hora);
  const alias = unidad?.alias ?? abierta?.alias ?? "—";
  return {
    ...e,
    conductores: e.conductores.map((x) => (x.id === conductorId ? { ...x, enTurno: false } : x)),
    sesion:
      e.sesion.conductorId === conductorId ? { ...e.sesion, conductorId: null } : e.sesion,
    asistencias: abierta
      ? e.asistencias.map((a) =>
          a.id === abierta.id
            ? {
                ...a,
                salida: meta.hora,
                duracionMin: duracionMinutos(a.fecha, a.ingreso, meta.hora),
              }
            : a,
        )
      : e.asistencias,
    alertas: [
      alertaTurno(
        meta,
        `Unidad ${alias} / Conductor ${c.nombre} registró salida de turno a las ${hhmm}`,
        "Conductor",
      ),
      ...e.alertas,
    ],
  };
}

/** Cola de salida: unidades conectadas con llegada registrada, en orden estricto. */
export function colaSalida(e: Estado): Unidad[] {
  return e.unidades
    .filter((u) => !u.desconectada && u.llegada)
    .sort((a, b) => (a.llegada! < b.llegada! ? -1 : a.llegada! > b.llegada! ? 1 : 0));
}

/** Registra la llegada de una unidad a la estación/base con la hora actual. */
export function registrarLlegada(e: Estado, unidadId: string, hora: string): Estado {
  const u = e.unidades.find((x) => x.id === unidadId);
  if (!u || u.desconectada || u.llegada) return e;
  return conUnidad(e, unidadId, (x) => ({ ...x, llegada: hora }));
}

export function quitarDeCola(e: Estado, unidadId: string): Estado {
  return conUnidad(e, unidadId, (x) => ({ ...x, llegada: null }));
}

/** Registro rápido de unidad de refuerzo con datos básicos. */
export function registrarRefuerzo(
  e: Estado,
  datos: {
    alias: string;
    placa: string;
    marca: string;
    modelo: string;
    conductorNombre: string;
    conductorTelefono: string;
  },
): Estado {
  const alias = datos.alias.trim() || `R${String(e.unidades.length + 1).padStart(2, "0")}`;
  const conductor: Conductor = {
    id: crypto.randomUUID(),
    nombre: datos.conductorNombre.trim(),
    cedula: "",
    telefono: datos.conductorTelefono.trim(),
    licencia: "Refuerzo",
    foto: null,
    copiaCedula: null,
    bloqueado: false,
    usuario: "",
    clave: "",
    enTurno: false,
  };
  const unidad: Unidad = {
    id: crypto.randomUUID(),
    alias,
    disco: "",
    placa: datos.placa.trim(),
    marca: datos.marca.trim(),
    modelo: datos.modelo.trim(),
    color: "",
    anio: "",
    foto: null,
    conductorId: conductor.id,
    modalidad: "taxi",
    refuerzo: true,
    desconectada: false,
    motivoDesconexion: "",
    llegada: null,
    lat: CENTRO_GUAYAQUIL[0],
    lng: CENTRO_GUAYAQUIL[1],
    gps: false,
    despacho: null,
    pasajeroId: null,
    carrera: null,
    pinAbordaje: null,
  };
  return {
    ...e,
    conductores: [...e.conductores, conductor],
    unidades: [...e.unidades, unidad],
  };
}

/** Guarda cada transmisión de radio para control de infracciones. */
export function registrarAudio(
  e: Estado,
  audio: Omit<AudioRadio, "id" | "fecha">,
): Estado {
  const registro: AudioRadio = {
    ...audio,
    id: crypto.randomUUID(),
    fecha: new Date().toISOString().slice(0, 10),
  };
  return { ...e, audios: [registro, ...e.audios] };
}

export interface Comunicado {
  canal: Canal;
  autorId: string | null;
  autor: string;
  rol: Rol;
  texto: string;
  /** null = todos (masivo a conductores y usuarios) */
  destinoRol: Rol | null;
  destinoIds: string[];
}

/** Envía un comunicado individual o masivo como mensaje destacado. */
export function enviarComunicado(e: Estado, meta: Meta, c: Comunicado): Estado {
  const texto = c.texto.trim().slice(0, 500);
  if (!texto) return e;
  const mensaje: Mensaje = {
    id: meta.id,
    canal: c.canal,
    autorId: c.autorId,
    autor: c.autor,
    rol: c.rol,
    tipo: "nota",
    texto: `COMUNICADO${c.destinoRol ? ` a ${ETIQUETA_ROL[c.destinoRol]}s` : " general"}: ${texto}`,
    audioUrl: null,
    duracion: 0,
    hora: meta.hora,
    paraId: null,
    paraNombre: "",
  };
  return { ...e, mensajes: [...e.mensajes, mensaje] };
}
/** Central certifica llegada de unidad de Ruta a la estación (+1 vuelta Ruta) y la ingresa a la cola de salida. */
export function certificarLlegadaRuta(e: Estado, meta: Meta, unidadId: string, sumarVuelta = true): Estado {
  const u = e.unidades.find((x) => x.id === unidadId);
  if (!u) return e;
  const maxOrden = e.unidades.reduce((max, item) => Math.max(max, item.ordenColaRuta ?? 0), 0);
  const nuevoOrden = u.ordenColaRuta ? u.ordenColaRuta : maxOrden + 1;
  return {
    ...conUnidad(e, unidadId, (x) => ({
      ...x,
      modalidad: "ruta",
      llegada: meta.hora,
      ordenColaRuta: nuevoOrden,
      llamadoCharlyPos: null,
      llamadoCharlyHora: null,
    })),
    conductores: sumarVuelta && u.conductorId
      ? e.conductores.map((c) =>
          c.id === u.conductorId ? { ...c, viajesRuta: (c.viajesRuta ?? 0) + 1 } : c,
        )
      : e.conductores,
  };
}

/** Charly selecciona 1, 2 o 3 unidades en cola para avanzar al punto de salida. */
export function llamarUnidadesPuntoSalida(
  e: Estado,
  meta: Meta,
  unidadIds: string[],
): Estado {
  if (unidadIds.length === 0) return e;
  const ordenadas = [...unidadIds];
  return {
    ...e,
    unidades: e.unidades.map((u) => {
      const idx = ordenadas.indexOf(u.id);
      if (idx === -1) return u;
      return {
        ...u,
        llamadoCharlyPos: idx + 1,
        llamadoCharlyHora: meta.hora,
      };
    }),
  };
}

/** Cuando sale la primera unidad del punto de salida, las siguientes corren de puesto automáticamente. */
export function registrarSalidaUnidadRuta(e: Estado, unidadId: string): Estado {
  const saliente = e.unidades.find((u) => u.id === unidadId);
  if (!saliente) return e;
  const posSaliente = saliente.llamadoCharlyPos ?? 1;
  const colaRestante = e.unidades
    .filter((u) => u.id !== unidadId && (u.ordenColaRuta ?? 0) > 0)
    .sort((a, b) => (a.ordenColaRuta ?? 999) - (b.ordenColaRuta ?? 999));

  return {
    ...e,
    unidades: e.unidades.map((u) => {
      if (u.id === unidadId) {
        return {
          ...u,
          ordenColaRuta: null,
          llamadoCharlyPos: null,
          llamadoCharlyHora: null,
          llegada: null,
        };
      }
      const idxCola = colaRestante.findIndex((c) => c.id === u.id);
      const nuevaCola = idxCola >= 0 ? idxCola + 1 : u.ordenColaRuta ?? null;
      const nuevaPosCarril =
        u.llamadoCharlyPos && u.llamadoCharlyPos > posSaliente
          ? u.llamadoCharlyPos - 1
          : u.llamadoCharlyPos ?? null;
      return {
        ...u,
        ordenColaRuta: nuevaCola,
        llamadoCharlyPos: nuevaPosCarril,
      };
    }),
  };
}

/** Pasajero califica el servicio recibido (1 a 5 estrellas) y actualiza el promedio del conductor. */
export function calificarServicio(
  e: Estado,
  solicitudId: string,
  estrellas: number,
  comentario = "",
): Estado {
  const sol = e.solicitudes.find((s) => s.id === solicitudId);
  if (!sol || sol.calificacion) return e;
  const nota = Math.max(1, Math.min(5, Math.round(estrellas)));
  const unidad = sol.unidadId ? e.unidades.find((u) => u.id === sol.unidadId) : null;
  return {
    ...e,
    solicitudes: e.solicitudes.map((s) =>
      s.id === solicitudId
        ? { ...s, calificacion: nota, comentarioCalificacion: comentario.trim().slice(0, 200) }
        : s,
    ),
    conductores: unidad?.conductorId
      ? e.conductores.map((c) =>
          c.id === unidad.conductorId
            ? {
                ...c,
                calificacionSuma: (c.calificacionSuma ?? 0) + nota,
                calificacionTotal: (c.calificacionTotal ?? 0) + 1,
              }
            : c,
        )
      : e.conductores,
  };
}
/** Construye el nombre exacto que todos verán al modular por Zello. */
export function resolverEtiquetaZello(
  e: Estado,
  rol: Rol,
  autorId: string | null,
): string {
  if (rol === "conductor") {
    const unidad = e.unidades.find(
      (u) => u.id === autorId || u.conductorId === autorId,
    );
    return unidad?.alias ? `Unidad ${unidad.alias}` : "Unidad";
  }
  if (rol === "charly") {
    const ch = e.usuarios.find((u) => u.id === autorId);
    const ubicacion = ch?.punto?.trim();
    return ubicacion ? `Charly · ${ubicacion}` : "Charly";
  }
  if (rol === "central") return "Central";
  if (rol === "supervisor") return "Supervisor";
  return "Administrador";
}

/** Activa o detiene la señal visual en tiempo real de quién está modulando en Zello. */
export function establecerTransmisionZello(
  e: Estado,
  datos: { autorId: string | null; autor: string; rol: Rol } | null,
): Estado {
  if (!datos) return { ...e, transmisionEnVivo: null };
  if (bloqueoComunicacion(e, "radio", datos.rol, datos.autorId)) return e;
  return {
    ...e,
     transmisionEnVivo: {
      autorId: datos.autorId,
      autor: datos.autor,
      rol: datos.rol,
      etiquetaZello: resolverEtiquetaZello(e, datos.rol, datos.autorId),
    },
  };
}