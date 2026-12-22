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
import { cargarDesdeNube, guardarEnNube } from "./sincronizacion";
import { ESTADO_INICIAL } from "./seed";
import { CENTRO_GUAYAQUIL } from "./types";
import type {
  Cliente,
  Conductor,
  Estado,
  EstiloMapa,
  Modalidad,
  RutaMapa,
  Sesion,
  Tema,
  TransmisionEnVivo,
  Unidad,
  Usuario,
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

function crearAcciones(set: Dispatch<SetStateAction<Estado>>) {
  return {
    guardarConductor: (c: Conductor, unidadAsignadaId?: string | null) =>
      set((e) => {
        const conLista = { ...e, conductores: guardar(e.conductores, c) };
        if (unidadAsignadaId === undefined) return conLista;
        return acc.asignarUnidadAConductor(conLista, c.id, unidadAsignadaId);
      }),
    eliminarConductor: (id: string) =>
      set((e) => ({
        ...e,
        conductores: e.conductores.filter((c) => c.id !== id),
        unidades: e.unidades.map((u) => (u.conductorId === id ? { ...u, conductorId: null } : u)),
      })),
    bloquearConductor: (id: string, bloqueado: boolean) =>
      set((e) => ({
        ...e,
        conductores: e.conductores.map((c) => (c.id === id ? { ...c, bloqueado } : c)),
      })),
    guardarUnidad: (u: Unidad) => set((e) => ({ ...e, unidades: guardar(e.unidades, u) })),
    eliminarUnidad: (id: string) =>
      set((e) => ({ ...e, unidades: e.unidades.filter((u) => u.id !== id) })),
    guardarCliente: (c: Cliente) => set((e) => ({ ...e, clientes: guardar(e.clientes, c) })),
    registrarPasajeroApp: (datos: {
      nombre: string;
      cedula: string;
      telefono: string;
      correo: string;
      direccion: string;
      codigoReferido: string;
      foto: string | null;
      copiaCedula: string | null;
    }): { ok: boolean; error: string | null; cliente?: Cliente } => {
      let res: { ok: boolean; error: string | null; cliente?: Cliente } = {
        ok: false,
        error: "No se pudo registrar",
      };
      set((e) => {
        const ref = datos.codigoReferido.trim();
        const existeReferido =
          ref === "0025" ||
          e.clientes.some((c) => c.codigoUsuario === ref) ||
          e.conductores.some((c) => c.cedula === ref) ||
          e.usuarios.some((u) => u.cedula === ref);
        if (!existeReferido) {
          res = { ok: false, error: "Código de referido inválido. Verifica con quien te invitó." };
          return e;
        }
        if (e.clientes.some((c) => c.cedula === datos.cedula.trim())) {
          res = { ok: false, error: "Esta cédula ya está registrada en el sistema." };
          return e;
        }
        const maxNum = e.clientes.reduce((max, c) => {
          const n = Number.parseInt(c.codigoUsuario, 10);
          return Number.isNaN(n) ? max : Math.max(max, n);
        }, 25);
        const nuevoCodigo = String(maxNum + 1).padStart(4, "0");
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
        };
        res = { ok: true, error: null, cliente: nuevoCliente };
        return {
          ...e,
          clientes: [...e.clientes, nuevoCliente],
          sesion: { ...e.sesion, pasajeroId: nuevoCliente.id },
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
    eliminarCliente: (id: string) =>
      set((e) => ({
        ...e,
        clientes: e.clientes.filter((c) => c.id !== id),
        solicitudes: e.solicitudes.filter((s) => s.pasajeroId !== id),
        unidades: e.unidades.map((u) =>
          u.pasajeroId === id ? { ...u, pasajeroId: null, carrera: null, pinAbordaje: null } : u,
        ),
      })),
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
      guardarUsuario: (u: Usuario) => set((e) => ({ ...e, usuarios: guardar(e.usuarios, u) })),
      eliminarUsuario: (id: string) =>
        set((e) => ({ ...e, usuarios: e.usuarios.filter((u) => u.id !== id) })),
      comunicacionCharly: (id: string, comunicacion: boolean) =>
        set((e) => ({
          ...e,
          usuarios: e.usuarios.map((u) => (u.id === id ? { ...u, comunicacion } : u)),
        })),
      estiloMapa: (estilo: EstiloMapa) => set((e) => acc.cambiarEstiloMapa(e, estilo)),
      nombreApp: (nombre: string) => set((e) => acc.cambiarNombreApp(e, nombre)),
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
  
  const Contexto = createContext<{ estado: Estado; acciones: Acciones } | null>(null);
  
  export function DespachoProvider({ children }: { children: ReactNode }) {
    const [estado, setEstado] = useState<Estado>(ESTADO_INICIAL);
    const [nubeLista, setNubeLista] = useState(false);
    const acciones = useMemo(() => crearAcciones(setEstado), []);
  
    useEffect(() => {
      void cargarDesdeNube().then((remoto) => {
        if (remoto) {
          setEstado((actual) => ({ ...actual, ...remoto }));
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
  
    const valor = useMemo(() => ({ estado, acciones }), [estado, acciones]);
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
  