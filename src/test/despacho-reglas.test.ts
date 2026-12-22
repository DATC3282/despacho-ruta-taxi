import { describe, expect, it } from "vitest";

import * as acc from "@/lib/dispatch/acciones";
import { ESTADO_INICIAL } from "@/lib/dispatch/seed";

const meta = { id: "t1", hora: "10:00:00" };
const unidad = (id: string, e = ESTADO_INICIAL) => e.unidades.find((u) => u.id === id);

describe("Reglas de despacho", () => {
  it("bloquea el despacho de una unidad sin señal GPS con el aviso 'Sin señal GPS/Datos'", () => {
    const sinGps = unidad("u4");
    expect(sinGps?.gps).toBe(false);
    expect(acc.puedeDespachar(sinGps!)).toEqual({ permitido: false, motivo: "Sin señal GPS/Datos" });
    const e = acc.programarDespacho(ESTADO_INICIAL, "u4", "07:00");
    expect(unidad("u4", e)?.despacho).toBeNull();
  });

  it("envía la hora al conductor cuando la unidad tiene GPS", () => {
    const e = acc.programarDespacho(ESTADO_INICIAL, "u5", "07:15");
    expect(unidad("u5", e)?.despacho).toEqual({
      hora: "07:15",
      confirmado: false,
    });
    expect(unidad("u5", acc.confirmarSalida(e, "u5"))?.despacho?.confirmado).toBe(true);
  });

  it("apagar el GPS alerta a Central y bloquea el despacho", () => {
    const e = acc.cambiarGps(ESTADO_INICIAL, meta, "u1", false);
    expect(e.alertas[0]).toMatchObject({ tipo: "gps", unidadId: "u1", atendida: false });
    expect(acc.puedeDespachar(unidad("u1", e)!).permitido).toBe(false);
  });

  it("un conductor bloqueado no puede realizar ninguna acción", () => {
    // u3 pertenece a un conductor bloqueado
    const conOrden = {
      ...ESTADO_INICIAL,
      unidades: ESTADO_INICIAL.unidades.map((u) =>
        u.id === "u3"
          ? { ...u, despacho: { hora: "08:00", confirmado: false } }
          : u,
      ),
    };
    expect(acc.confirmarSalida(conOrden, "u3")).toBe(conOrden);
    expect(acc.activarPanico(conOrden, meta, "Conductor", "u3")).toBe(conOrden);
  });

  it("el botón de pánico indica si proviene de un Conductor o de un Charly", () => {
    const a = acc.activarPanico(ESTADO_INICIAL, meta, "Conductor", "u1").alertas[0];
    const b = acc.activarPanico(ESTADO_INICIAL, meta, "Charly", "ch1").alertas[0];
    expect(a).toMatchObject({ tipo: "panico", origen: "Conductor", unidadId: "u1" });
    expect(b).toMatchObject({ tipo: "panico", origen: "Charly" });
  });

  it("confirmar abordo alerta 'Unidad en punto de abordo' y finalizar libera la unidad", () => {
    const e = acc.confirmarAbordo(ESTADO_INICIAL, meta, "u1");
    expect(e.alertas[0]?.titulo).toBe("Unidad en punto de abordo");
    const fin = acc.finalizarCarrera(e, "u1");
    expect(unidad("u1", fin)).toMatchObject({ pasajeroId: null, carrera: null, pinAbordaje: null });
  });

  it("un Charly bloqueado no puede enviar voz ni chat", () => {
    const bloqueado = {
      ...ESTADO_INICIAL,
      usuarios: ESTADO_INICIAL.usuarios.map((u) =>
        u.id === "ch1" ? { ...u, comunicacion: false } : u,
      ),
    };
    const msg = {
      canal: "operaciones" as const,
      autorId: "ch1",
      autor: "Charly Norte",
      rol: "charly" as const,
      tipo: "texto" as const,
      texto: "Hola",
      audioUrl: null,
      duracion: 0,
    };
    expect(acc.bloqueoComunicacion(bloqueado, "operaciones", "charly", "ch1")).toBe(
      "Comunicación deshabilitada",
    );
    expect(acc.enviarMensaje(bloqueado, meta, msg).mensajes).toHaveLength(
      bloqueado.mensajes.length,
    );
    expect(acc.enviarMensaje(ESTADO_INICIAL, meta, msg).mensajes).toHaveLength(
      ESTADO_INICIAL.mensajes.length + 1,
    );
  });

  it("con la radio general deshabilitada nadie transmite por radio", () => {
    const e = { ...ESTADO_INICIAL, radioGeneral: false };
    expect(acc.bloqueoComunicacion(e, "radio", "conductor", null)).toBe(
      "Radio de voz general deshabilitada",
    );
  });
});

describe("Alias y estilo del mapa", () => {
  it("identifica la unidad en las alertas solo por su Alias, sin la placa", () => {
    const e = {
      ...ESTADO_INICIAL,
      unidades: ESTADO_INICIAL.unidades.map((u) => (u.id === "u5" ? { ...u, alias: "105" } : u)),
    };
    const etiqueta = acc.etiquetaUnidad(e, "u5");
    expect(etiqueta).toContain("Alias 105");
    expect(etiqueta).not.toContain(unidad("u5")!.placa);
  });

  it("carga el mapa en modo claro por defecto y permite cambiar el estilo", () => {
    expect(ESTADO_INICIAL.estiloMapa).toBe("claro");
    expect(acc.cambiarEstiloMapa(ESTADO_INICIAL, "satelite").estiloMapa).toBe("satelite");
  });
});

describe("Despacho seguro con PIN y registros", () => {
  it("genera un PIN único de 4 dígitos evitando colisiones", () => {
    const pin = acc.generarPinUnico(ESTADO_INICIAL, () => 0.3821);
    expect(pin).toMatch(/^\d{4}$/);
    const usados = new Set(ESTADO_INICIAL.unidades.map((u) => u.pinAbordaje).filter(Boolean));
    expect(usados.has(pin)).toBe(false);
  });

  it("solo despacha con PIN a pasajeros verificados y valida el PIN al abordar", () => {
    // p3 está pendiente de verificación
    const rechazado = acc.despacharConPin(ESTADO_INICIAL, "u5", "p3");
    expect(rechazado.ok).toBe(false);
    expect(rechazado.pin).toBeNull();

    // p2 está verificado
    const despachado = acc.despacharConPin(ESTADO_INICIAL, "u5", "p2", "7391");
    expect(despachado.ok).toBe(true);
    expect(despachado.pin).toBe("7391");
    expect(unidad("u5", despachado.estado)?.pinAbordaje).toBe("7391");

    const pinMalo = acc.confirmarAbordoConPin(despachado.estado, meta, "u5", "0000");
    expect(pinMalo.ok).toBe(false);
    expect(pinMalo.error).toBe("Código PIN incorrecto");

    const ok = acc.confirmarAbordoConPin(despachado.estado, meta, "u5", "7391");
    expect(ok.ok).toBe(true);
    expect(unidad("u5", ok.estado)?.carrera).toBe("abordo");
    expect(ok.estado.alertas[0]?.titulo).toBe("Unidad en punto de abordo");
  });

  it("asigna una unidad a un conductor liberando su asignación previa", () => {
    const e = acc.asignarUnidadAConductor(ESTADO_INICIAL, "c1", "u5");
    expect(unidad("u1", e)?.conductorId).toBeNull();
    expect(unidad("u5", e)?.conductorId).toBe("c1");
  });

  it("filtra la mensajería privada (Canal 2) por destinatario", () => {
    const m1 = acc.enviarMensaje(ESTADO_INICIAL, { id: "pm1", hora: "10:01:00" }, {
      canal: "operaciones",
      autorId: "a2",
      autor: "Operador Central 1",
      rol: "central",
      tipo: "texto",
      texto: "Hola Charly",
      audioUrl: null,
      duracion: 0,
      paraId: "ch1",
      paraNombre: "Charly Norte",
    });
    const m2 = acc.enviarMensaje(m1, { id: "pm2", hora: "10:02:00" }, {
      canal: "operaciones",
      autorId: "a2",
      autor: "Operador Central 1",
      rol: "central",
      tipo: "texto",
      texto: "Hola Admin",
      audioUrl: null,
      duracion: 0,
      paraId: "a1",
      paraNombre: "Patricia Lozano",
    });

    const hiloCharly = acc.filtrarMensajesPrivados(m2.mensajes, "a2", "charly", ["ch1", "ch2"], "ch1");
    const hiloAdmin = acc.filtrarMensajesPrivados(m2.mensajes, "a2", "administrador", ["a1"], "a1");
    expect(hiloCharly.some((m) => m.texto === "Hola Charly")).toBe(true);
    expect(hiloCharly.some((m) => m.texto === "Hola Admin")).toBe(false);
    expect(hiloAdmin.some((m) => m.texto === "Hola Admin")).toBe(true);
    expect(hiloAdmin.some((m) => m.texto === "Hola Charly")).toBe(false);
  });

  it("crea, asigna con PIN y cancela solicitudes de pasajeros verificados", () => {
    const creada = acc.crearSolicitud(
      ESTADO_INICIAL,
      { id: "sol-test", hora: "11:00:00" },
      { pasajeroId: "p2", origen: "Urdesa", destino: "Mall del Sol", modalidad: "taxi" },
    );
    expect(creada.ok).toBe(true);

    const noVerif = acc.crearSolicitud(
      ESTADO_INICIAL,
      { id: "sol-no", hora: "11:01:00" },
      { pasajeroId: "p3", origen: "Urdesa", destino: "Centro", modalidad: "taxi" },
    );
    expect(noVerif.ok).toBe(false);

    const asignada = acc.asignarSolicitudConPin(creada.estado, "sol-test", "u5", "5624");
    expect(asignada.ok).toBe(true);
    expect(asignada.pin).toBe("5624");
    expect(asignada.estado.solicitudes.find((s) => s.id === "sol-test")?.estado).toBe("asignada");

    const cancelada = acc.cancelarAsignacionSolicitud(asignada.estado, "sol-test");
    expect(cancelada.solicitudes.find((s) => s.id === "sol-test")?.estado).toBe("pendiente");
    expect(unidad("u5", cancelada)?.carrera).toBeNull();
  });
});

describe("Inicio de sesión y bitácora de turno", () => {
  it("valida usuario y contraseña y rechaza a un conductor bloqueado", () => {
    expect(acc.buscarUsuarioPorClave(ESTADO_INICIAL, "central1", "central123")?.id).toBe("a2");
    expect(acc.buscarUsuarioPorClave(ESTADO_INICIAL, "central1", "mala")).toBeNull();
    expect(acc.buscarConductorPorClave(ESTADO_INICIAL, "lmacias", "macias123").conductor?.id).toBe(
      "c1",
    );
    expect(acc.buscarConductorPorClave(ESTADO_INICIAL, "cquimi", "quimi123")).toEqual({
      conductor: null,
      bloqueado: true,
    });
  });

  it("al iniciar turno un Charly queda activo, alerta a Central y abre la bitácora", () => {
    const e = acc.iniciarTurnoCharly(ESTADO_INICIAL, meta, "ch2", { lat: -2.22, lng: -79.89 });
    expect(e.usuarios.find((u) => u.id === "ch2")).toMatchObject({
      ingresado: true,
      lat: -2.22,
      lng: -79.89,
    });
    expect(e.sesion.charlyId).toBe("ch2");
    expect(e.alertas[0]?.detalle).toBe(
      "Charly Charly Sur inició turno — Ubicación GPS activada",
    );
    const abierta = e.asistencias.find((a) => a.usuarioId === "ch2" && !a.salida);
    expect(abierta).toMatchObject({
      rol: "charly",
      fecha: expect.any(String),
      ingreso: "10:00:00",
      lat: -2.22,
      lng: -79.89,
      duracionMin: null,
    });
  });

  it("al cerrar turno guarda la salida, la duración y oculta al Charly", () => {
    const abierto = acc.iniciarTurnoCharly(ESTADO_INICIAL, meta, "ch2", { lat: -2.22, lng: -79.89 });
    const fin = acc.finalizarTurnoCharly(abierto, { id: "t2", hora: "18:30:00" }, "ch2");
    expect(fin.usuarios.find((u) => u.id === "ch2")?.ingresado).toBe(false);
    expect(fin.sesion.charlyId).toBeNull();
    expect(fin.alertas[0]?.detalle).toBe("Charly Charly Sur registró salida de turno a las 18:30");
    const cerrada = fin.asistencias.find((a) => a.id === "t1");
    expect(cerrada?.salida).toBe("18:30:00");
    expect(cerrada?.duracionMin).toBe(8 * 60 + 30);
  });

  it("al iniciar y cerrar turno un conductor enciende y apaga su presencia en la bitácora", () => {
    const e = acc.iniciarTurnoConductor(ESTADO_INICIAL, meta, "c5", { lat: -2.19, lng: -79.9 });
    expect(e.conductores.find((c) => c.id === "c5")?.enTurno).toBe(true);
    expect(unidad("u5", e)?.gps).toBe(true);
    expect(e.alertas[0]?.detalle).toBe(
      "Unidad 058 / Conductor Andrés Rendón Vera inició turno — Ubicación GPS activada",
    );
    const fin = acc.finalizarTurnoConductor(e, { id: "t2", hora: "12:00:00" }, "c5");
    expect(fin.conductores.find((c) => c.id === "c5")?.enTurno).toBe(false);
    expect(fin.sesion.conductorId).toBeNull();
    expect(fin.alertas[0]?.detalle).toBe(
      "Unidad 058 / Conductor Andrés Rendón Vera registró salida de turno a las 12:00",
    );
    expect(fin.asistencias.find((a) => a.id === "t1")?.duracionMin).toBe(120);
    expect(acc.iniciarTurnoConductor(ESTADO_INICIAL, meta, "c3")).toBe(ESTADO_INICIAL);
  });
});
