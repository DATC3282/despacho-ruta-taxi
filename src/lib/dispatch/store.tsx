import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

import * as acc from "./acciones";
import { ESTADO_INICIAL } from "./seed";
import {
  cargarDesdeNube,
  cargarTicketsNube,
  eliminarDeNube,
  guardarEnNube,
  guardarTicketsNube,
} from "./sincronizacion";
import {
  CENTRO_GUAYAQUIL,
  type Cliente,
  type Conductor,
  type Estado,
  type EstiloMapa,
  type Modalidad,
  type RutaMapa,
  type Sesion,
  type Tema,
  type TicketVolante,
  type TransmisionEnVivo,
  type Unidad,
  type Usuario,
} from "./types";

const meta = (): acc.Meta => ({
  id: crypto.randomUUID(),
  hora: new Date().toLocaleTimeString("es-EC", { hour12: false }),
});

function guardar<T extends { id: string }>(lista: T[], item: T): T[] {
  return lista.some((x) => x.id === item.id)
    ? lista.map((x) => (x.id === item.id ? item : x))
    : [...lista, item];
}

function crearAlertaSeguridad(e: Estado, titulo: string, detalle: string): Estado {
  const m = meta();
  return {
    ...e,
    alertas: [
      {
        id: m.id,
        tipo: "seguridad",
        origen: "Sistema",
        titulo,
        detalle,
        hora: m.hora,
        unidadId: null,
        atendida: false,
      },
      ...e.alertas,
    ],
  };
}

function crearAcciones(
  set: Dispatch<SetStateAction<Estado>>,
  setTickets: Dispatch<SetStateAction<TicketVolante[]>>,
) {
  return {
 eliminarTicketsLibres: (lote?: string) => {
      setTickets((prev) =>
        prev.filter((t) => t.usado || (lote && t.lote !== lote)),
      );
    },
    generarLoteTickets: (cantidad: number, nombreLote?: string): TicketVolante[] => {
      const lote = (nombreLote || `Lote ${new Date().toLocaleDateString("es-EC")}`).trim();
      const nuevos: TicketVolante[] = [];
      for (let i = 0; i < cantidad; i += 1) {
        const num = Math.floor(1000 + Math.random() * 9000);
        const letra = String.fromCharCode(65 + Math.floor(Math.random() * 26));
        nuevos.push({
          codigo: `TR-${num}${letra}`,
          lote,
          usado: false,
          usadoPorId: null,
          usadoPorNombre: null,
          usadoEn: null,
        });
      }
      setTickets((prev) => {
        const actualizados = [...nuevos, ...prev];
        void guardarTicketsNube(nuevos);
        return actualizados;
      });
      return nuevos;
    },
    guardarConductor: (
      c: Conductor,
      unidadAsignadaId?: string | null,
    ): { ok: boolean; error: string | null } => {
      let res: { ok: boolean; error: string | null } = { ok: true, error: null };
      set((e) => {
        const dup = e.conductores.find(
          (x) =>
            x.id !== c.id &&
            (x.cedula.trim() === c.cedula.trim() || x.telefono.trim() === c.telefono.trim()),
        );
        if (dup) {
          res = {
            ok: false,
            error: `Duplicado detectado (${dup.nombre}). Se envió alerta a Central para verificar.`,
          };
          return crearAlertaSeguridad(
            e,
            "Intento de Conductor duplicado",
            `Se intentó registrar cédula ${c.cedula} / tel. ${c.telefono}, ya asignados a ${dup.nombre}.`,
          );
        }
        const conLista = { ...e, conductores: guardar(e.conductores, c) };
        if (unidadAsignadaId === undefined) return conLista;
        return acc.asignarUnidadAConductor(conLista, c.id, unidadAsignadaId);
      });
      return res;
    },
    eliminarConductor: (id: string) => {
      void eliminarDeNube("conductores", id);
      set((e) => ({
        ...e,
        conductores: e.conductores.filter((c) => c.id !== id),
        unidades: e.unidades.map((u) => (u.conductorId === id ? { ...u, conductorId: null } : u)),
      }));
    },
    bloquearConductor: (id: string, bloqueado: boolean) =>
      set((e) => ({
        ...e,
        conductores: e.conductores.map((c) => (c.id === id ? { ...c, bloqueado } : c)),
      })),
    guardarUnidad: (u: Unidad) => set((e) => ({ ...e, unidades: guardar(e.unidades, u) })),
    eliminarUnidad: (id: string) => {
      void eliminarDeNube("unidades", id);
      set((e) => ({ ...e, unidades: e.unidades.filter((u) => u.id !== id) }));
    },
    guardarCliente: (c: Cliente) => set((e) => ({ ...e, clientes: guardar(e.clientes, c) })),
    registrarPasajeroApp: (
      datos: {
        nombre: string;
        cedula: string;
        telefono: string;
        correo: string;
        direccion: string;
        codigoReferido: string;
        foto: string | null;
        copiaCedula: string | null;
      },
      ticketsActuales: TicketVolante[],
    ): { ok: boolean; error: string | null; cliente?: Cliente } => {
      let res: { ok: boolean; error: string | null; cliente?: Cliente } = {
        ok: false,
        error: "No se pudo registrar",
      };
      const ref = datos.codigoReferido.trim().toUpperCase();
      const ticketEncontrado = ticketsActuales.find((t) => t.codigo.toUpperCase() === ref);

      if (ticketEncontrado && ticketEncontrado.usado) {
        return {
          ok: false,
          error: `Este código de volante (${ticketEncontrado.codigo}) ya fue utilizado por ${ticketEncontrado.usadoPorNombre ?? "otro usuario"}. Solicita un código personal a un familiar afiliado.`,
        };
      }

      set((e) => {
        const dup = e.clientes.find(
          (c) =>
            c.cedula.trim() === datos.cedula.trim() ||
            c.telefono.trim() === datos.telefono.trim(),
        );
        if (dup) {
          res = {
            ok: false,
            error:
              "Ya existe una cuenta con esta cédula o teléfono. Si perdiste tu celular, usa la opción 'Ya tengo cuenta (Recuperar)' y se notificó a Central.",
          };
          return crearAlertaSeguridad(
            e,
            "Intento de Pasajero duplicado / posible robo",
            `Intento de registro con cédula ${datos.cedula} / tel. ${datos.telefono} (titular existente: ${dup.nombre}, código ${dup.codigoUsuario}).`,
          );
        }

        const existeReferido =
          Boolean(ticketEncontrado && !ticketEncontrado.usado) ||
          ref === "0025" ||
          e.clientes.some((c) => c.codigoUsuario.toUpperCase() === ref);

        if (!existeReferido) {
          res = {
            ok: false,
            error:
              "Código inválido. Ingresa un código de volante de 1 solo uso vigente o el código personal de un usuario afiliado.",
          };
          return e;
        }

        const maxNum = e.clientes.reduce((max, c) => {
          const n = Number.parseInt(c.codigoUsuario, 10);
          return Number.isNaN(n) ? max : Math.max(max, n);
        }, 25);
        const nuevoCodigo = String(maxNum + 1).padStart(4, "0");
        const fechaRegistro = new Date().toLocaleString("es-EC", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        });
        const nuevoCliente: Cliente = {
          id: crypto.randomUUID(),
          codigoUsuario: nuevoCodigo,
          codigoReferido: ref,
          nombre: datos.nombre.trim(),
          cedula: datos.cedula.trim(),
          telefono: datos.telefono.trim(),
          correo: datos.correo.trim(),
          direccion: datos.direccion.trim(),
          foto: datos.foto,
          copiaCedula: datos.copiaCedula,
          verificacion: "pendiente",
          fechaRegistro,
        };

        if (ticketEncontrado) {
          const quemado: TicketVolante = {
            ...ticketEncontrado,
            usado: true,
            usadoPorId: nuevoCliente.id,
            usadoPorNombre: nuevoCliente.nombre,
            usadoEn: new Date().toISOString(),
          };
          setTickets((prev) =>
            prev.map((t) => (t.codigo === quemado.codigo ? quemado : t)),
          );
          void guardarTicketsNube([quemado]);
        }

        const conAlertaRegistro = crearAlertaSeguridad(
          e,
          "Nuevo pasajero afiliado",
          `${nuevoCliente.nombre} (Cód. ${nuevoCliente.codigoUsuario}) ingresó usando el código ${ref} el ${fechaRegistro}.`,
        );

        res = { ok: true, error: null, cliente: nuevoCliente };
        return {
          ...conAlertaRegistro,
          clientes: [...conAlertaRegistro.clientes, nuevoCliente],
          sesion: { ...conAlertaRegistro.sesion, pasajeroId: nuevoCliente.id },
        };
      });
      return res;
    },
    recuperarCuentaPasajero: (datos: {
      cedula: string;
      codigoUsuario: string;
      nuevoTelefono: string;
      nuevaDireccion?: string;
    }): { ok: boolean; error: string | null; cliente?: Cliente } => {
      let res: { ok: boolean; error: string | null; cliente?: Cliente } = {
        ok: false,
        error: "No se pudo validar la cuenta",
      };
      set((e) => {
        const encontrado = e.clientes.find(
          (c) =>
            c.cedula.trim() === datos.cedula.trim() &&
            c.codigoUsuario.trim().toUpperCase() === datos.codigoUsuario.trim().toUpperCase(),
        );
        if (!encontrado) {
          res = {
            ok: false,
            error: "Cédula o Código Personal incorrectos. Verifica ambos datos o contacta a Central.",
          };
          return e;
        }
        const telEnUso = e.clientes.find(
          (c) => c.id !== encontrado.id && c.telefono.trim() === datos.nuevoTelefono.trim(),
        );
        if (telEnUso) {
          res = {
            ok: false,
            error: "Ese número de teléfono ya pertenece a otro usuario registrado.",
          };
          return e;
        }
        const telAnterior = encontrado.telefono;
        const actualizado: Cliente = {
          ...encontrado,
          telefono: datos.nuevoTelefono.trim(),
          direccion: datos.nuevaDireccion?.trim()
            ? datos.nuevaDireccion.trim()
            : encontrado.direccion,
        };
        res = { ok: true, error: null, cliente: actualizado };
        const conAlerta = crearAlertaSeguridad(
          e,
          "Cambio de celular por pérdida/robo",
          `Pasajero ${encontrado.nombre} (Cód. ${encontrado.codigoUsuario}) actualizó su celular de ${telAnterior} a ${actualizado.telefono}.`,
        );
        return {
          ...conAlerta,
          clientes: conAlerta.clientes.map((c) => (c.id === actualizado.id ? actualizado : c)),
          sesion: { ...conAlerta.sesion, pasajeroId: actualizado.id },
        };
      });
      return res;
    },
    confirmarVozZelloSolicitud: (solicitudId: string) =>
      set((e) => ({
        ...e,
        solicitudes: e.solicitudes.map((s) =>
          s.id === solicitudId ? { ...s, confirmadoVozZello: true } : s,
        ),
      })),
    eliminarCliente: (id: string) => {
      void eliminarDeNube("clientes", id);
      set((e) => ({
        ...e,
        clientes: e.clientes.filter((c) => c.id !== id),
        solicitudes: e.solicitudes.filter((s) => s.pasajeroId !== id),
        unidades: e.unidades.map((u) =>
          u.pasajeroId === id ? { ...u, pasajeroId: null, carrera: null, pinAbordaje: null } : u,
        ),
      }));
    },
    crearSolicitud: (datos: {
      pasajeroId: string;
      origen: string;
      destino: string;
      modalidad: Modalidad;
    }): { ok: boolean; error: string | null } => {
      const m = meta();
      let res: { ok: boolean; error: string | null } = { ok: false, error: "No se pudo crear" };
      set((e) => {
        const r = acc.crearSolicitud(e, m, datos);
        res = { ok: r.ok, error: r.error };
        return r.estado;
      });
      return res;
    },
    asignarSolicitudConPin: (
      solicitudId: string,
      unidadId: string,
    ): { ok: boolean; error: string | null; pin: string | null } => {
      let res: { ok: boolean; error: string | null; pin: string | null } = {
        ok: false,
        error: "No se pudo asignar",
        pin: null,
      };
      set((e) => {
        const r = acc.asignarSolicitudConPin(e, solicitudId, unidadId);
        res = { ok: r.ok, error: r.error, pin: r.pin };
        return r.estado;
      });
      return res;
    },
    cancelarAsignacionSolicitud: (solicitudId: string) =>
      set((e) => acc.cancelarAsignacionSolicitud(e, solicitudId)),
    guardarUsuario: (u: Usuario): { ok: boolean; error: string | null } => {
      let res: { ok: boolean; error: string | null } = { ok: true, error: null };
      set((e) => {
        const dup = e.usuarios.find(
          (x) =>
            x.id !== u.id &&
            (x.cedula.trim() === u.cedula.trim() || x.telefono.trim() === u.telefono.trim()),
        );
        if (dup) {
          res = {
            ok: false,
            error: `Duplicado detectado en ${dup.rol} (${dup.nombre}). Se envió alerta a Central.`,
          };
          return crearAlertaSeguridad(
            e,
            `Intento de ${u.rol} duplicado`,
            `Se intentó registrar cédula ${u.cedula} / tel. ${u.telefono}, ya asignados a ${dup.nombre}.`,
          );
        }
        return { ...e, usuarios: guardar(e.usuarios, u) };
      });
      return res;
    },
   eliminarUsuario: (id: string) => {
      void eliminarDeNube("usuarios", id);
      set((e) => ({ ...e, usuarios: e.usuarios.filter((u) => u.id !== id) }));
    },
    comunicacionCharly: (id: string, comunicacion: boolean) =>
      set((e) => ({
        ...e,
        usuarios: e.usuarios.map((u) => (u.id === id ? { ...u, comunicacion } : u)),
      })),
    estiloMapa: (estilo: EstiloMapa) => set((e) => acc.cambiarEstiloMapa(e, estilo)),
    nombreApp: (nombre: string) => set((e) => acc.cambiarNombreApp(e, nombre)),
    telefonoCentral: (tel: string) => {
      const limpio = tel.trim().slice(0, 30);
      if (typeof window !== "undefined") {
        window.localStorage.setItem("sigo_telefono_central_v1", limpio);
      }
      set((e) => ({ ...e, telefonoCentral: limpio } as Estado));
    },
    logoSistema: (logo: string | null) => set((e) => ({ ...e, logoSistema: logo })),
    guardarRutaMapa: (ruta: RutaMapa) =>
      set((e) => ({ ...e, rutasMapa: guardar(e.rutasMapa, ruta) })),
    eliminarRutaMapa: (id: string) =>
      set((e) => ({ ...e, rutasMapa: e.rutasMapa.filter((r) => r.id !== id) })),
    tema: (t: Tema) => set((e) => acc.cambiarTema(e, t)),
    sesion: (s: Partial<Sesion>) => set((e) => acc.cambiarSesion(e, s)),
    iniciarSesionCentral: (id: string) => set((e) => acc.iniciarSesionCentral(e, id)),
    cerrarSesionCentral: () => set((e) => acc.cerrarSesionCentral(e)),
    iniciarTurnoCharly: (id: string, pos?: { lat: number; lng: number }) => {
      const m = meta();
      set((e) => acc.iniciarTurnoCharly(e, m, id, pos));
    },
    finalizarTurnoCharly: (id: string) => {
      const m = meta();
      set((e) => acc.finalizarTurnoCharly(e, m, id));
    },
    iniciarTurnoConductor: (id: string, pos?: { lat: number; lng: number }) => {
      const m = meta();
      set((e) => acc.iniciarTurnoConductor(e, m, id, pos));
    },
    finalizarTurnoConductor: (id: string) => {
      const m = meta();
      set((e) => acc.finalizarTurnoConductor(e, m, id));
    },
    desconectarUnidad: (id: string, motivo: string) =>
      set((e) => acc.desconectarUnidad(e, id, motivo)),
    reconectarUnidad: (id: string) => set((e) => acc.reconectarUnidad(e, id)),
    registrarLlegada: (id: string, hora: string) => set((e) => acc.registrarLlegada(e, id, hora)),
    quitarDeCola: (id: string) => set((e) => acc.quitarDeCola(e, id)),
    registrarRefuerzo: (datos: Parameters<typeof acc.registrarRefuerzo>[1]) =>
      set((e) => acc.registrarRefuerzo(e, datos)),
    enviarComunicado: (c: acc.Comunicado) => {
      const m = meta();
      set((e) => acc.enviarComunicado(e, m, c));
    },
    radioGeneral: (activa: boolean) => set((e) => ({ ...e, radioGeneral: activa })),
    establecerTransmision: (t: TransmisionEnVivo | null) =>
      set((e) => ({ ...e, transmisionEnVivo: t })),
    cambiarModalidad: (id: string, m: Modalidad) => set((e) => acc.cambiarModalidad(e, id, m)),
    programarDespacho: (id: string, hora: string) =>
      set((e) => acc.programarDespacho(e, id, hora)),
    confirmarSalida: (id: string) => set((e) => acc.confirmarSalida(e, id)),
    asignarPasajero: (id: string, clienteId: string | null) =>
      set((e) => acc.asignarPasajero(e, id, clienteId)),
    despacharConPin: (
      unidadId: string,
      clienteId: string,
    ): { ok: boolean; error: string | null; pin: string | null } => {
      let resultado: { ok: boolean; error: string | null; pin: string | null } = {
        ok: false,
        error: "No se pudo despachar",
        pin: null,
      };
      set((e) => {
        const r = acc.despacharConPin(e, unidadId, clienteId);
        resultado = { ok: r.ok, error: r.error, pin: r.pin };
        return r.estado;
      });
      return resultado;
    },
    confirmarAbordoConPin: (
      unidadId: string,
      pin: string,
    ): { ok: boolean; error: string | null } => {
      const m = meta();
      let resultado: { ok: boolean; error: string | null } = {
        ok: false,
        error: "No se pudo confirmar",
      };
      set((e) => {
        const r = acc.confirmarAbordoConPin(e, m, unidadId, pin);
        resultado = { ok: r.ok, error: r.error };
        return r.estado;
      });
      return resultado;
    },
    confirmarAbordo: (id: string) => {
      const m = meta();
      set((e) => acc.confirmarAbordo(e, m, id));
    },
    finalizarCarrera: (id: string) => set((e) => acc.finalizarCarrera(e, id)),
    certificarLlegadaRuta: (unidadId: string, sumarVuelta = true) => {
      const m = meta();
      set((e) => acc.certificarLlegadaRuta(e, m, unidadId, sumarVuelta));
    },
    llamarUnidadesPuntoSalida: (unidadIds: string[]) => {
      const m = meta();
      set((e) => acc.llamarUnidadesPuntoSalida(e, m, unidadIds));
    },
    registrarSalidaUnidadRuta: (unidadId: string) =>
      set((e) => acc.registrarSalidaUnidadRuta(e, unidadId)),
    calificarServicio: (solicitudId: string, estrellas: number, comentario = "") =>
      set((e) => acc.calificarServicio(e, solicitudId, estrellas, comentario)),
    cambiarGps: (id: string, activo: boolean) => {
      const m = meta();
      set((e) => acc.cambiarGps(e, m, id, activo));
    },
    panico: (origen: "Conductor" | "Charly", quienId: string) => {
      const m = meta();
      set((e) => acc.activarPanico(e, m, origen, quienId));
    },
    atenderAlerta: (id: string) => set((e) => acc.atenderAlerta(e, id)),
    enviarMensaje: (n: acc.NuevoMensaje) => {
      const m = meta();
      set((e) => {
        const siguiente = acc.enviarMensaje(e, m, n);
        if (n.tipo === "radio" && siguiente.mensajes.length > e.mensajes.length) {
          return acc.registrarAudio(siguiente, {
            autor: n.autor,
            rol: n.rol,
            hora: m.hora,
            duracion: n.duracion,
            audioUrl: n.audioUrl,
          });
        }
        return siguiente;
      });
    },
  };
}

export type Acciones = ReturnType<typeof crearAcciones>;

const Contexto = createContext<{
  estado: Estado;
  acciones: Acciones;
  tickets: TicketVolante[];
} | null>(null);

export function DespachoProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>(ESTADO_INICIAL);
  const [tickets, setTickets] = useState<TicketVolante[]>([]);
  const [nubeLista, setNubeLista] = useState(false);
  const acciones = useMemo(() => crearAcciones(setEstado, setTickets), []);

  useEffect(() => {
    void Promise.all([cargarDesdeNube(), cargarTicketsNube()]).then(([remoto, ticketsNube]) => {
      if (remoto) {
        setEstado((actual) => ({ ...actual, ...remoto }));
      }
      if (ticketsNube.length > 0) {
        setTickets(ticketsNube);
      }
      setNubeLista(true);
    });
  }, []);

  useEffect(() => {
    if (!nubeLista) return;
    const t = window.setTimeout(() => {
      void guardarEnNube(estado);
    }, 1500);
    return () => window.clearTimeout(t);
  }, [estado, nubeLista]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setEstado((e) =>
        acc.moverUnidades(e, (u) => {
          const haciaCentroLat = (CENTRO_GUAYAQUIL[0] - 0.01 - u.lat) * 0.02;
          const haciaCentroLng = (CENTRO_GUAYAQUIL[1] - 0.015 - u.lng) * 0.02;
          return [
            (Math.random() - 0.5) * 0.0012 + haciaCentroLat,
            (Math.random() - 0.5) * 0.0012 + haciaCentroLng,
          ];
        }),
      );
    }, 2500);
    return () => window.clearInterval(timer);
  }, []);

  const valor = useMemo(() => ({ estado, acciones, tickets }), [estado, acciones, tickets]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useDespacho() {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error("useDespacho debe usarse dentro de DespachoProvider");
  return ctx;
}

export function nuevoId(): string {
  return crypto.randomUUID();
}