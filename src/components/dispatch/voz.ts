import { useRef, useState } from "react";

interface Sesion {
  grabadora: MediaRecorder | null;
  flujo: MediaStream | null;
  partes: Blob[];
  inicio: number;
  cancelada: boolean;
}

/** Graba la voz del micrófono; si no hay micrófono solo registra la duración. */
export function useGrabadora() {
  const sesion = useRef<Sesion | null>(null);
  const [modo, setModo] = useState<"radio" | "nota" | null>(null);

  const iniciar = async (m: "radio" | "nota") => {
    if (sesion.current) return;
    const s: Sesion = { grabadora: null, flujo: null, partes: [], inicio: Date.now(), cancelada: false };
    sesion.current = s;
    setModo(m);
    try {
      const flujo = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (s.cancelada) {
        flujo.getTracks().forEach((t) => t.stop());
        return;
      }
      const grabadora = new MediaRecorder(flujo);
      grabadora.ondataavailable = (ev) => s.partes.push(ev.data);
      grabadora.start();
      s.flujo = flujo;
      s.grabadora = grabadora;
    } catch {
      // Sin micrófono o permiso denegado: se registra la transmisión sin audio.
    }
  };

  const detener = () =>
    new Promise<{ audioUrl: string | null; duracion: number } | null>((resolve) => {
      const s = sesion.current;
      sesion.current = null;
      setModo(null);
      if (!s) return resolve(null);
      s.cancelada = true;
      const duracion = Math.max(1, Math.round((Date.now() - s.inicio) / 1000));
      const grabadora = s.grabadora;
      if (!grabadora || grabadora.state === "inactive") return resolve({ audioUrl: null, duracion });
      grabadora.onstop = () => {
        s.flujo?.getTracks().forEach((t) => t.stop());
        const blob = new Blob(s.partes, { type: grabadora.mimeType });
        resolve({ audioUrl: blob.size > 0 ? URL.createObjectURL(blob) : null, duracion });
      };
      grabadora.stop();
    });

  return { modo, iniciar, detener };
}
