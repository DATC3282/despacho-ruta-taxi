import { Radio } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { bloqueoComunicacion } from "@/lib/dispatch/acciones";
import { useDespacho } from "@/lib/dispatch/store";
import type { Rol } from "@/lib/dispatch/types";

import { useGrabadora } from "./voz";

export interface AutorVoz {
  id: string | null;
  nombre: string;
  rol: Rol;
}

/**
 * Canal 1 (Botón Flotante Zello): único botón mediano flotante dentro del área del mapa.
 * Al mantenerlo presionado transmite modulación en vivo a todos los conectados.
 */
export function BotonZello({
  autor,
  className,
}: {
  autor: AutorVoz;
  className?: string;
}) {
  const { estado, acciones } = useDespacho();
  const { modo, iniciar, detener } = useGrabadora();
  const bloqueo = bloqueoComunicacion(estado, "radio", autor.rol, autor.id);
  const transmitiendo = modo === "radio";
  const enVivoOtro =
    estado.transmisionEnVivo &&
    !(
      estado.transmisionEnVivo.autor === autor.nombre &&
      estado.transmisionEnVivo.rol === autor.rol
    )
      ? estado.transmisionEnVivo
      : null;

  const comenzar = () => {
    if (bloqueo) {
      toast.warning(bloqueo);
      return;
    }
    acciones.establecerTransmision({
      autorId: autor.id,
      autor: autor.nombre,
      rol: autor.rol,
    });
    void iniciar("radio");
  };

  const terminar = async () => {
    acciones.establecerTransmision(null);
    const r = await detener();
    if (r) {
      acciones.enviarMensaje({
        canal: "radio",
        autorId: autor.id,
        autor: autor.nombre,
        rol: autor.rol,
        tipo: "radio",
        texto: "",
        ...r,
      });
    }
  };

  const detenerPropagacion = (ev: React.SyntheticEvent) => {
    ev.stopPropagation();
  };

  return (
    <div
      className={cn(
        "absolute bottom-7 right-3 z-[1000] flex flex-col items-end gap-2",
        className,
      )}
      onPointerDown={detenerPropagacion}
      onMouseDown={detenerPropagacion}
      onDoubleClick={detenerPropagacion}
      onWheel={detenerPropagacion}
    >
      {transmitiendo ? (
        <div
          role="status"
          aria-live="assertive"
          className="flex items-center gap-2 rounded-full border-2 border-success bg-background/95 px-3 py-1.5 text-xs font-bold text-success shadow-lg backdrop-blur"
        >
          <span className="flex items-end gap-0.5" aria-hidden>
            <span className="h-2 w-0.5 animate-pulse rounded-full bg-success" />
            <span className="h-3.5 w-0.5 animate-pulse rounded-full bg-success [animation-delay:120ms]" />
            <span className="h-2.5 w-0.5 animate-pulse rounded-full bg-success [animation-delay:240ms]" />
            <span className="h-4 w-0.5 animate-pulse rounded-full bg-success [animation-delay:80ms]" />
          </span>
          <span>Transmitiendo a todos...</span>
        </div>
      ) : enVivoOtro ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-full border border-primary bg-background/95 px-3 py-1 text-xs font-semibold text-primary shadow-md backdrop-blur"
        >
          <span className="size-2 animate-ping rounded-full bg-primary" aria-hidden />
          <span>🎙️ Modulando: {enVivoOtro.etiquetaZello || enVivoOtro.autor}</span>
        </div>
      ) : null}

      <button
        type="button"
        aria-pressed={transmitiendo}
        aria-label={
          bloqueo
            ? `Radio general no disponible: ${bloqueo}`
            : transmitiendo
              ? "Transmitiendo a todos..."
              : "Canal 1 Zello: mantener presionado para hablar a todos"
        }
        title={bloqueo ?? "Mantener presionado para transmitir a todos"}
        disabled={!!bloqueo && !transmitiendo}
        onPointerDown={(ev) => {
          ev.stopPropagation();
          ev.currentTarget.setPointerCapture?.(ev.pointerId);
          comenzar();
        }}
        onPointerUp={(ev) => {
          ev.stopPropagation();
          if (transmitiendo) void terminar();
        }}
        onPointerCancel={(ev) => {
          ev.stopPropagation();
          if (transmitiendo) void terminar();
        }}
        onKeyDown={(ev) => {
          if ((ev.key === " " || ev.key === "Enter") && !ev.repeat) {
            ev.preventDefault();
            comenzar();
          }
        }}
        onKeyUp={(ev) => {
          if ((ev.key === " " || ev.key === "Enter") && transmitiendo) {
            ev.preventDefault();
            void terminar();
          }
        }}
        className={cn(
          "flex size-14 touch-none select-none items-center justify-center rounded-full border-2 shadow-lg transition-all active:scale-95",
          transmitiendo
            ? "scale-105 border-success bg-success text-white pulso-alerta"
            : bloqueo
              ? "border-border bg-muted text-muted-foreground opacity-75"
              : "border-primary/40 bg-primary text-primary-foreground hover:bg-primary/90",
        )}
      >
        <Radio className="size-6" aria-hidden />
      </button>
    </div>
  );
}
