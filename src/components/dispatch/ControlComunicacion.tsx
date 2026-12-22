import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useDespacho } from "@/lib/dispatch/store";

import { TituloPanel } from "./comunes";

/** Bloquear o habilitar la comunicación de cada Charly y la radio general. */
export function ControlComunicacion({ conRadio }: { conRadio: boolean }) {
  const { estado, acciones } = useDespacho();
  const charlys = estado.usuarios.filter((u) => u.rol === "charly");
  return (
    <section aria-label="Control de comunicación" className="space-y-2 rounded-lg border bg-card p-3">
      <TituloPanel>Control de comunicación</TituloPanel>
      <ul className="divide-y">
        {conRadio ? (
          <li className="flex items-center justify-between gap-3 py-2">
            <Label htmlFor="sw-radio" className="min-w-0">
              Radio de voz general
            </Label>
            <Switch
              id="sw-radio"
              checked={estado.radioGeneral}
              onCheckedChange={acciones.radioGeneral}
            />
          </li>
        ) : null}
        {charlys.map((ch) => (
          <li key={ch.id} className="flex items-center justify-between gap-3 py-2">
            <Label htmlFor={`sw-${ch.id}`} className="flex min-w-0 flex-col items-start gap-1">
              <span>{ch.nombre} · voz y chat</span>
              <span className="text-xs font-normal text-muted-foreground">
                {ch.comunicacion
                  ? ch.ingresado
                    ? "Activo / en turno"
                    : "Fuera de turno"
                  : "Comunicación deshabilitada"}
              </span>
            </Label>
            <Switch
              id={`sw-${ch.id}`}
              checked={ch.comunicacion}
              onCheckedChange={(v) => acciones.comunicacionCharly(ch.id, v)}
            />
          </li>
        ))}
        {charlys.length === 0 ? (
          <li className="py-2 text-sm text-muted-foreground">No hay Charlys registrados.</li>
        ) : null}
      </ul>
    </section>
  );
}
