import { MapPin, Siren, WifiOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useDespacho } from "@/lib/dispatch/store";
import type { TipoAlerta } from "@/lib/dispatch/types";

import { TituloPanel } from "./comunes";

const ESTILO: Record<TipoAlerta, { caja: string; icono: typeof Siren }> = {
  panico: { caja: "border-destructive bg-destructive/20 pulso-alerta", icono: Siren },
  gps: { caja: "border-warning bg-warning/15", icono: WifiOff },
  abordo: { caja: "border-primary bg-primary/10", icono: MapPin },
  turno: { caja: "border-success bg-success/15", icono: MapPin },
};
const COLOR_ICONO: Record<TipoAlerta, string> = {
  panico: "text-destructive",
  gps: "text-warning",
  abordo: "text-primary",
  turno: "text-success",
};
const ORDEN: Record<TipoAlerta, number> = { panico: 0, gps: 1, abordo: 2, turno: 3 };

export function AlertsPanel({ compacto = false }: { compacto?: boolean | undefined }) {
  const { estado, acciones } = useDespacho();
  const activas = estado.alertas
    .filter((a) => !a.atendida)
    .sort((a, b) => ORDEN[a.tipo] - ORDEN[b.tipo]);

  return (
    <section aria-label="Alertas" className={compacto ? "space-y-1.5" : "space-y-2"}>
      <div className="flex items-center justify-between">
        <TituloPanel>Alertas</TituloPanel>
        <span className="font-mono text-xs text-muted-foreground">{activas.length} activas</span>
      </div>
      {activas.length === 0 ? (
        <p className="rounded-md border border-dashed px-2.5 py-1.5 text-xs text-muted-foreground">
          Sin alertas activas.
        </p>
      ) : (
        <ul className={compacto ? "space-y-1.5" : "space-y-2"}>
          {activas.map((a) => {
            const Icono = ESTILO[a.tipo].icono;
            if (compacto) {
              return (
                <li
                  key={a.id}
                  role="alert"
                  className={cn(
                    "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-md border px-2 py-1.5",
                    ESTILO[a.tipo].caja,
                  )}
                >
                  <Icono className={cn("size-4 shrink-0", COLOR_ICONO[a.tipo])} aria-hidden />
                  <div className="min-w-0 leading-tight">
                    <p className="truncate font-display text-xs font-bold uppercase tracking-wide">
                      {a.titulo}
                      {a.origen ? ` · ${a.origen}` : ""}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {a.detalle} · <span className="font-mono">{a.hora}</span>
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-6 px-2 text-[11px]"
                    onClick={() => acciones.atenderAlerta(a.id)}
                    aria-label={`Atender alerta: ${a.titulo} ${a.detalle}`}
                  >
                    Atender
                  </Button>
                </li>
              );
            }
            return (
              <li
                key={a.id}
                role="alert"
                className={cn(
                  "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md border-2 px-3 py-2",
                  ESTILO[a.tipo].caja,
                )}
              >
                <Icono className={cn("size-6 shrink-0", COLOR_ICONO[a.tipo])} aria-hidden />
                <div className="min-w-0">
                  <p className="font-display text-base font-bold uppercase tracking-wide">
                    {a.titulo}
                    {a.origen ? ` · ${a.origen}` : ""}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">{a.detalle}</p>
                  <p className="font-mono text-[11px] text-muted-foreground">{a.hora}</p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => acciones.atenderAlerta(a.id)}
                  aria-label={`Atender alerta: ${a.titulo} ${a.detalle}`}
                >
                  Atender
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
