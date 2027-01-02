import { supabase } from "../supabase";
import type { Estado, TicketVolante } from "./types";

export async function cargarTicketsNube(): Promise<TicketVolante[]> {
  if (!supabase) return [];
  try {
    const { data } = await supabase
      .from("tickets_volante")
      .select("*")
      .order("creado_en", { ascending: false });
    if (!data) return [];
    return data.map((t) => ({
      codigo: t.codigo,
      lote: t.lote,
      usado: t.usado,
      usadoPorId: t.usado_por_id,
      usadoPorNombre: t.usado_por_nombre,
      usadoEn: t.usado_en,
    }));
  } catch {
    return [];
  }
}

export async function guardarTicketsNube(tickets: TicketVolante[]): Promise<void> {
  if (!supabase || tickets.length === 0) return;
  try {
    await supabase.from("tickets_volante").upsert(
      tickets.map((t) => ({
        codigo: t.codigo,
        lote: t.lote,
        usado: t.usado,
        usado_por_id: t.usadoPorId ?? null,
        usado_por_nombre: t.usadoPorNombre ?? null,
        usado_en: t.usadoEn ?? null,
      })),
    );
  } catch {
    // Mantiene respaldo local si falla red
  }
}

export async function cargarDesdeNube(): Promise<Partial<Estado> | null> {
  if (!supabase) return null;
  try {
    const [
      { data: conductores },
      { data: unidades },
      { data: clientes },
      { data: solicitudes },
      { data: usuarios },
      { data: asistencias },
      { data: mensajes },
      { data: alertas },
      { data: config },
    ] = await Promise.all([
      supabase.from("conductores").select("*"),
      supabase.from("unidades").select("*"),
      supabase.from("clientes").select("*"),
      supabase.from("solicitudes").select("*"),
      supabase.from("usuarios").select("*"),
      supabase.from("asistencias").select("*"),
      supabase.from("mensajes").select("*"),
      supabase.from("alertas").select("*"),
      supabase.from("configuracion_sistema").select("*").eq("id", 1).maybeSingle(),
    ]);

    const parcial: Partial<Estado> = {};
    if (conductores && conductores.length > 0) {
      parcial.conductores = conductores.map((c) => ({
        id: c.id,
        nombre: c.nombre,
        cedula: c.cedula,
        telefono: c.telefono,
        direccion: c.direccion ?? "",
        licencia: c.licencia,
        licenciaCaducidad: c.licencia_caducidad ?? "",
        foto: c.foto,
        copiaCedula: c.copia_cedula,
        fotoLicencia: c.foto_licencia ?? null,
        bloqueado: c.bloqueado,
        usuario: c.usuario,
        clave: c.clave,
        enTurno: c.en_turno,
      }));
    }
    if (unidades && unidades.length > 0) {
      parcial.unidades = unidades.map((u) => ({
        id: u.id,
        alias: u.alias,
        disco: u.disco,
        placa: u.placa,
        modelo: u.modelo,
        marca: u.marca,
        color: u.color,
        anio: u.anio,
        foto: u.foto,
        conductorId: u.conductor_id,
        modalidad: u.modalidad,
        refuerzo: u.refuerzo,
        desconectada: u.desconectada,
        motivoDesconexion: u.motivo_desconexion,
        llegada: u.llegada,
        lat: u.lat,
        lng: u.lng,
        gps: u.gps,
        despacho: u.despacho,
        pasajeroId: u.pasajero_id,
        carrera: u.carrera,
        pinAbordaje: u.pin_abordaje,
      }));
    }
    if (clientes && clientes.length > 0) {
      parcial.clientes = clientes.map((p) => ({
        id: p.id,
        codigoUsuario: p.codigo_usuario,
        codigoReferido: p.codigo_referido,
        nombre: p.nombre,
        cedula: p.cedula,
        telefono: p.telefono,
        correo: p.correo,
        direccion: p.direccion,
        foto: p.foto,
        copiaCedula: p.copia_cedula,
        verificacion: p.verificacion,
      }));
    }
    if (solicitudes && solicitudes.length > 0) {
      parcial.solicitudes = solicitudes.map((s) => ({
        id: s.id,
        pasajeroId: s.pasajero_id,
        origen: s.origen,
        destino: s.destino,
        modalidad: s.modalidad,
        estado: s.estado,
        unidadId: s.unidad_id,
        pinAbordaje: s.pin_abordaje,
        confirmadoVozZello: s.confirmado_voz_zello,
        etaMinutos: s.eta_minutos,
        hora: s.hora,
      }));
    }
    if (usuarios && usuarios.length > 0) {
      parcial.usuarios = usuarios.map((u) => ({
        id: u.id,
        nombre: u.nombre,
        cedula: u.cedula,
        telefono: u.telefono,
        direccion: u.direccion ?? "",
        usuario: u.usuario,
        clave: u.clave,
        rol: u.rol,
        punto: u.punto,
        lat: u.lat,
        lng: u.lng,
        comunicacion: u.comunicacion,
        ingresado: u.ingresado,
      }));
    }
    if (asistencias && asistencias.length > 0) {
      parcial.asistencias = asistencias.map((a) => ({
        id: a.id,
        rol: a.rol,
        usuarioId: a.usuario_id,
        nombre: a.nombre,
        alias: a.alias,
        fecha: a.fecha,
        ingreso: a.ingreso,
        salida: a.salida,
        duracionMin: a.duracion_min,
        ubicacion: a.ubicacion,
        punto: a.punto,
        lat: a.lat,
        lng: a.lng,
      }));
    }
    if (mensajes && mensajes.length > 0) {
      parcial.mensajes = mensajes.map((m) => ({
        id: m.id,
        canal: m.canal,
        autorId: m.autor_id,
        autor: m.autor,
        rol: m.rol,
        tipo: m.tipo,
        texto: m.texto,
        audioUrl: m.audio_url,
        duracion: m.duracion,
        hora: m.hora,
        paraId: m.para_id,
        paraNombre: m.para_nombre,
      }));
    }
    if (alertas && alertas.length > 0) {
      parcial.alertas = alertas.map((a) => ({
        id: a.id,
        tipo: a.tipo,
        origen: a.origen,
        titulo: a.titulo,
        detalle: a.detalle,
        hora: a.hora,
        unidadId: a.unidad_id,
        atendida: a.atendida,
      }));
    }
    
    if (config) {
      parcial.nombreApp = config.nombre_app;
      parcial.logoSistema = config.logo_sistema;
      parcial.rutasMapa = Array.isArray(config.rutas_mapa) ? config.rutas_mapa : [];
      parcial.estiloMapa = config.estilo_mapa;
      parcial.tema = config.tema;
      parcial.transmisionEnVivo = config.transmision_en_vivo ?? null;
      (parcial as Record<string, unknown>).telefonoCentral = config.telefono_central ?? "";
    }
    return parcial;
  } catch {
    return null;
  }
}

export async function guardarEnNube(estado: Estado): Promise<void> {
  if (!supabase) return;
  try {
    await Promise.all([
      supabase.from("conductores").upsert(
        estado.conductores.map((c) => ({
          id: c.id,
          nombre: c.nombre,
          cedula: c.cedula,
          telefono: c.telefono,
          direccion: c.direccion ?? "",
          licencia: c.licencia,
          licencia_caducidad: c.licenciaCaducidad?.trim() ? c.licenciaCaducidad : null,
          foto: c.foto,
          copia_cedula: c.copiaCedula,
          foto_licencia: c.fotoLicencia ?? null,
          bloqueado: c.bloqueado,
          usuario: c.usuario,
          clave: c.clave,
          en_turno: c.enTurno,
        })),
      ),
      supabase.from("unidades").upsert(
        estado.unidades.map((u) => ({
          id: u.id,
          alias: u.alias,
          disco: u.disco,
          placa: u.placa,
          modelo: u.modelo,
          marca: u.marca,
          color: u.color,
          anio: u.anio,
          foto: u.foto,
          conductor_id: u.conductorId,
          modalidad: u.modalidad,
          refuerzo: u.refuerzo,
          desconectada: u.desconectada,
          motivo_desconexion: u.motivoDesconexion,
          llegada: u.llegada,
          lat: u.lat,
          lng: u.lng,
          gps: u.gps,
          despacho: u.despacho,
          pasajero_id: u.pasajeroId,
          carrera: u.carrera,
          pin_abordaje: u.pinAbordaje,
        })),
      ),
      supabase.from("clientes").upsert(
        estado.clientes.map((p) => ({
          id: p.id,
          codigo_usuario: p.codigoUsuario,
          codigo_referido: p.codigoReferido,
          nombre: p.nombre,
          cedula: p.cedula,
          telefono: p.telefono,
          correo: p.correo,
          direccion: p.direccion,
          foto: p.foto,
          copia_cedula: p.copiaCedula,
          verificacion: p.verificacion,
        })),
      ),
      supabase.from("solicitudes").upsert(
        estado.solicitudes.map((s) => ({
          id: s.id,
          pasajero_id: s.pasajeroId,
          origen: s.origen,
          destino: s.destino,
          modalidad: s.modalidad,
          estado: s.estado,
          unidad_id: s.unidadId,
          pin_abordaje: s.pinAbordaje,
          confirmado_voz_zello: s.confirmadoVozZello,
          eta_minutos: s.etaMinutos,
          hora: s.hora,
        })),
      ),
      supabase.from("usuarios").upsert(
        estado.usuarios.map((u) => ({
          id: u.id,
          nombre: u.nombre,
          cedula: u.cedula,
          telefono: u.telefono,
          direccion: u.direccion ?? "",
          usuario: u.usuario,
          clave: u.clave,
          rol: u.rol,
          punto: u.punto,
          lat: u.lat,
          lng: u.lng,
          comunicacion: u.comunicacion,
          ingresado: u.ingresado,
        })),
      ),
     supabase.from("configuracion_sistema").upsert({
        id: 1,
        nombre_app: estado.nombreApp,
        logo_sistema: estado.logoSistema,
        rutas_mapa: estado.rutasMapa,
        estilo_mapa: estado.estiloMapa,
        tema: estado.tema,
        transmision_en_vivo: estado.transmisionEnVivo ?? null,
        telefono_central: ((estado as unknown as Record<string, unknown>).telefonoCentral as string) ?? "",
      }),
    ]);
  } catch {
    // Mantiene operación local si hay caída momentánea de red
  }
}
export async function eliminarDeNube(
  tabla: "conductores" | "unidades" | "clientes" | "solicitudes" | "usuarios",
  id: string,
): Promise<void> {
  if (!supabase || !id) return;
  try {
    await supabase.from(tabla).delete().eq("id", id);
  } catch {
    // Ignora si no hay red
  }
}