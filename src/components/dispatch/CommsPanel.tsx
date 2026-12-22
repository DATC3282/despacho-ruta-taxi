import { Ban, Lock, MessageSquare, Mic, Radio, Send, Square } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { bloqueoComunicacion, filtrarMensajesPrivados } from "@/lib/dispatch/acciones";
import { useDespacho } from "@/lib/dispatch/store";
import {
  ETIQUETA_ROL,
  type Canal,
  type DestinatarioChat,
  type Mensaje,
  type Rol,
} from "@/lib/dispatch/types";

import { useGrabadora } from "./voz";

export interface DestinatarioComms {
  id: string;
  nombre: string;
  rol: Rol;
}

const PESTANAS_DESTINO: { id: DestinatarioChat; etiqueta: string }[] = [
  { id: "central", etiqueta: "Central" },
  { id: "charly", etiqueta: "Charly" },
  { id: "administrador", etiqueta: "Administrador" },
];

function Burbuja({ m, propio }: { m: Mensaje; propio: boolean }) {
  return (
    <li className={cn("flex flex-col gap-0.5", propio ? "items-end" : "items-start")}>
      <p className="text-[11px] text-muted-foreground">
        <span className="font-semibold text-foreground">{m.autor}</span> · {ETIQUETA_ROL[m.rol]} ·{" "}
        <span className="font-mono">{m.hora}</span>
      </p>
      <div
        className={cn(
          "max-w-[90%] rounded-lg px-3 py-1.5 text-sm",
          propio ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground",
        )}
      >
        {m.tipo === "texto" ? (
          <p className="break-words">{m.texto}</p>
        ) : (
          <div className="space-y-1">
            <p className="flex items-center gap-1.5 font-medium">
              {m.tipo === "radio" ? (
                <Radio className="size-4" aria-hidden />
              ) : (
                <Mic className="size-4" aria-hidden />
              )}
              {m.tipo === "radio" ? "Transmisión de radio" : "Nota de voz"} · {m.duracion} s
            </p>
            {m.audioUrl ? (
              <audio controls src={m.audioUrl} className="h-8 w-52 max-w-full" />
            ) : (
              <p className="text-xs opacity-80">Sin audio: micrófono no disponible</p>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

/**
 * Canal 2 (Mensajería Privada): exige seleccionar primero el destinatario mediante
 * pestañas claras ("Central", "Charly" o "Administrador") y debajo muestra un único
 * cuadro de texto + botón de nota de voz exclusivamente para ese destinatario.
 */
export function CommsPanel({
  autor,
  destinatarios,
  className,
  titulo = "Mensajería privada · elegir destinatario",
  // Conservamos estos props opcionales por compatibilidad con vistas existentes.
  canales: _canales,
  soloVoz: _soloVoz,
}: {
  autor: { id: string | null; nombre: string; rol: Rol };
  destinatarios?: DestinatarioComms[];
  canales?: Canal[];
  soloVoz?: boolean;
  titulo?: string;
  className?: string;
}) {
  const { estado, acciones } = useDespacho();
  const [destinoRol, setDestinoRol] = useState<DestinatarioChat | null>(null);
  const [destinoId, setDestinoId] = useState<string | null>(null);
  const [texto, setTexto] = useState("");
  const { modo, iniciar, detener } = useGrabadora();
  const lista = useRef<HTMLUListElement>(null);

  const candidatosPorRol = useMemo(() => {
    if (!destinoRol) return [];
    const base =
      destinatarios && destinatarios.length > 0
        ? destinatarios
        : estado.usuarios.map((u) => ({
            id: u.id,
            nombre: u.rol === "charly" && u.punto ? `${u.nombre} (${u.punto})` : u.nombre,
            rol: u.rol,
          }));
    return base.filter((u) => u.rol === destinoRol);
  }, [destinoRol, destinatarios, estado.usuarios]);

  const destinatarioActivo = useMemo(() => {
    if (!destinoRol) return null;
    if (candidatosPorRol.length === 0) {
      if (destinatarios) return null;
      return { id: `rol:${destinoRol}`, nombre: ETIQUETA_ROL[destinoRol], rol: destinoRol };
    }
    return candidatosPorRol.find((c) => c.id === destinoId) ?? candidatosPorRol[0];
  }, [destinoRol, destinoId, candidatosPorRol, destinatarios]);

  const bloqueo = bloqueoComunicacion(estado, "operaciones", autor.rol, autor.id);

  const mensajes = useMemo(() => {
    if (!destinoRol) return [];
    return filtrarMensajesPrivados(
      estado.mensajes,
      autor.id,
      destinoRol,
      candidatosPorRol.map((c) => c.id),
      destinatarioActivo && candidatosPorRol.length > 1 ? destinatarioActivo.id : null,
    );
  }, [estado.mensajes, autor.id, destinoRol, candidatosPorRol, destinatarioActivo]);

  useEffect(() => {
    lista.current?.scrollTo({ top: lista.current.scrollHeight });
  }, [mensajes.length, destinoRol, destinoId]);

  const seleccionarPestana = (rol: DestinatarioChat) => {
    setDestinoRol(rol);
    setDestinoId(null);
  };

  const terminarNota = async () => {
    if (!destinatarioActivo || !destinoRol) return;
    const r = await detener();
    if (r) {
      acciones.enviarMensaje({
        canal: "operaciones",
        autorId: autor.id,
        autor: autor.nombre,
        rol: autor.rol,
        tipo: "nota",
        texto: "",
        paraId: destinatarioActivo.id,
        paraNombre: destinatarioActivo.nombre,
        ...r,
      });
    }
  };

  const enviarTexto = () => {
    if (!texto.trim() || !destinatarioActivo || !destinoRol) return;
    acciones.enviarMensaje({
      canal: "operaciones",
      autorId: autor.id,
      autor: autor.nombre,
      rol: autor.rol,
      tipo: "texto",
      texto,
      audioUrl: null,
      duracion: 0,
      paraId: destinatarioActivo.id,
      paraNombre: destinatarioActivo.nombre,
    });
    setTexto("");
  };

  return (
    <section
      aria-label="Mensajería privada"
      className={cn("flex min-h-0 flex-col gap-2.5 rounded-lg border bg-card p-3", className)}
    >
      <div className="space-y-1.5">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          <Lock className="size-3.5" aria-hidden />
          {titulo}
        </p>
        <div
          role="tablist"
          aria-label="Destinatario del mensaje privado"
          className="grid grid-cols-3 gap-1 rounded-md bg-background p-1"
        >
          {PESTANAS_DESTINO.map((p) => {
            const seleccionado = destinoRol === p.id;
            const esMismoRol = autor.rol === p.id && !(autor.rol === "charly" && p.id === "charly");
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={seleccionado}
                onClick={() => seleccionarPestana(p.id)}
                className={cn(
                  "rounded px-2 py-1.5 text-xs font-semibold transition-colors",
                  seleccionado
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                {p.etiqueta}
                {esMismoRol ? " (Tú)" : ""}
              </button>
            );
          })}
        </div>

        {destinoRol && candidatosPorRol.length > 1 ? (
          <select
            aria-label={`Seleccionar ${ETIQUETA_ROL[destinoRol]}`}
            value={destinatarioActivo?.id ?? ""}
            onChange={(ev) => setDestinoId(ev.target.value)}
            className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
          >
            {candidatosPorRol.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      {!destinoRol ? (
        <div className="flex min-h-28 flex-1 flex-col items-center justify-center gap-2 rounded-md border border-dashed bg-background p-4 text-center text-sm text-muted-foreground">
          <MessageSquare className="size-6 opacity-60" aria-hidden />
          <p>
            Selecciona primero el destinatario (<strong>Central</strong>, <strong>Charly</strong> o{" "}
            <strong>Administrador</strong>) para ver su historial y enviar un mensaje o nota de voz.
          </p>
        </div>
      ) : !destinatarioActivo ? (
        <div className="flex min-h-28 flex-1 flex-col items-center justify-center gap-2 rounded-md border border-dashed bg-background p-4 text-center text-sm text-muted-foreground">
          <MessageSquare className="size-6 opacity-60" aria-hidden />
          <p>
            {destinoRol === "charly"
              ? "No hay otros Charlys activos en turno."
              : `No hay un ${ETIQUETA_ROL[destinoRol]} disponible.`}
          </p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2 rounded bg-background px-2 py-1 text-[11px] text-muted-foreground">
            <span className="truncate">
              Conversación privada con{" "}
              <strong className="text-foreground">{destinatarioActivo?.nombre}</strong>
            </span>
            <span className="shrink-0 font-mono">{mensajes.length}</span>
          </div>

          <ul
            ref={lista}
            aria-label={`Mensajes con ${destinatarioActivo?.nombre ?? ETIQUETA_ROL[destinoRol]}`}
            className="min-h-24 flex-1 space-y-2 overflow-y-auto rounded-md bg-background p-2"
          >
            {mensajes.length === 0 ? (
              <li className="py-4 text-center text-sm text-muted-foreground">
                Sin mensajes con {destinatarioActivo?.nombre}.
              </li>
            ) : (
              mensajes.map((m) => <Burbuja key={m.id} m={m} propio={m.autorId === autor.id || m.autor === autor.nombre} />)
            )}
          </ul>

          {bloqueo ? (
            <p
              role="status"
              className="flex items-center justify-center gap-2 rounded-md border-2 border-warning bg-warning/15 px-3 py-2 text-center text-sm font-bold uppercase tracking-wide text-warning"
            >
              <Ban className="size-4" aria-hidden />
              {bloqueo}
            </p>
          ) : (
            <form
              className="flex items-center gap-1.5"
              onSubmit={(ev) => {
                ev.preventDefault();
                enviarTexto();
              }}
            >
              <Input
                value={texto}
                onChange={(ev) => setTexto(ev.target.value)}
                maxLength={500}
                placeholder={`Mensaje para ${ETIQUETA_ROL[destinoRol]}…`}
                aria-label={`Mensaje privado para ${ETIQUETA_ROL[destinoRol]}`}
                className="min-w-0 flex-1"
              />
              <Button
                type="button"
                size="icon"
                variant={modo === "nota" ? "destructive" : "secondary"}
                aria-label={
                  modo === "nota"
                    ? "Detener y enviar nota de voz"
                    : `Grabar nota de voz para ${ETIQUETA_ROL[destinoRol]}`
                }
                title={modo === "nota" ? "Detener y enviar nota de voz" : "Enviar nota de voz"}
                onClick={() => (modo === "nota" ? void terminarNota() : void iniciar("nota"))}
              >
                {modo === "nota" ? <Square aria-hidden /> : <Mic aria-hidden />}
              </Button>
              <Button
                type="submit"
                size="icon"
                disabled={!texto.trim()}
                aria-label="Enviar mensaje privado"
              >
                <Send aria-hidden />
              </Button>
            </form>
          )}
        </>
      )}
    </section>
  );
}
