import { Mic } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { bloqueoComunicacion } from "@/lib/dispatch/acciones";
import { useDespacho } from "@/lib/dispatch/store";
import type { AutorVoz } from "./BotonZello";
import { useGrabadora } from "./voz";

export function BotonZelloGrande({
  autor,
  tema = "oscuro",
}: {
  autor: AutorVoz;
  tema?: "oscuro" | "claro";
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

  return (
    <button
      type="button"
      aria-pressed={transmitiendo}
      disabled={!!bloqueo && !transmitiendo}
      onPointerDown={(ev) => {
        ev.currentTarget.setPointerCapture?.(ev.pointerId);
        comenzar();
      }}
      onPointerUp={() => {
        if (transmitiendo) void terminar();
      }}
      onPointerCancel={() => {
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
        "flex h-24 w-full touch-none select-none flex-col items-center justify-center rounded-2xl border-2 px-3 text-center shadow-lg transition-all active:scale-[0.98]",
        transmitiendo
          ? "border-emerald-400 bg-emerald-600 text-white shadow-[0_0_24px_rgba(16,185,129,0.5)]"
          : bloqueo
            ? "border-slate-700 bg-slate-800/60 text-slate-400 opacity-70"
            : tema === "oscuro"
              ? "border-amber-400 bg-gradient-to-b from-[#1a2436] to-[#0f172a] text-white shadow-[0_0_18px_-4px_rgba(251,191,36,0.4)] hover:border-amber-300"
              : "border-amber-500 bg-gradient-to-b from-amber-50 to-amber-100/90 text-slate-950 shadow-md hover:bg-amber-100",
      )}
    >
      <div
        className={cn(
          "mb-1 flex size-9 items-center justify-center rounded-full",
          transmitiendo
            ? "bg-white text-emerald-700 animate-pulse"
            : "bg-amber-400 text-slate-950",
        )}
      >
        <Mic className="size-5 stroke-[2.5]" />
      </div>
      <span className="text-sm font-black uppercase tracking-wide leading-tight">
        {transmitiendo ? "TRANSMITIENDO..." : "RADIO ZELLO"}
      </span>
      <span
        className={cn(
          "mt-0.5 text-[11px] font-semibold leading-tight",
          transmitiendo
            ? "text-emerald-100"
            : enVivoOtro
              ? "text-amber-400"
              : tema === "oscuro"
                ? "text-amber-400"
                : "text-amber-700",
        )}
      >
        {enVivoOtro
          ? `🎙️ Modulando: ${enVivoOtro.etiquetaZello || enVivoOtro.autor}`
          : bloqueo
            ? "Canal bloqueado"
            : "Mantener para hablar"}
      </span>
    </button>
  );
}