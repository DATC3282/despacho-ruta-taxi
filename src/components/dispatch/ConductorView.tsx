import { CheckCircle2, Lock, MapPinned, Megaphone, Satellite, TriangleAlert, WifiOff } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useDespacho } from "@/lib/dispatch/store";
import { toast } from "sonner";

import { BotonZello } from "./BotonZello";
import { BotonPanico, Foto, ModalidadBadge, Selector, TituloPanel } from "./comunes";

export function ConductorView() {
  const { estado, acciones } = useDespacho();
  const [id, setId] = useState<string | null>(null);
  const [pinIngresado, setPinIngresado] = useState("");
  const conductor = estado.conductores.find((c) => c.id === id) ?? estado.conductores[0];
  const unidad = estado.unidades.find((u) => u.conductorId === conductor?.id);
  const pasajero = estado.clientes.find((c) => c.id === unidad?.pasajeroId);

  const reportarRetiro = () => {
    if (!unidad) return;
    const motivo = window.prompt(
      "Explique brevemente el motivo (daño u otro problema) para avisar a Central:",
      "",
    );
    if (motivo === null) return;
    acciones.desconectarUnidad(unidad.id, motivo.trim() || "Reportado por el conductor");
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center gap-3 overflow-y-auto p-3">
      <label className="flex w-full max-w-sm items-center gap-2 text-xs uppercase tracking-widest text-muted-foreground">
        <span className="shrink-0">Probar como</span>
        <Selector
          aria-label="Conductor de prueba"
          value={conductor?.id ?? ""}
          onChange={(ev) => setId(ev.target.value)}
        >
          {estado.conductores.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
              {c.bloqueado ? " (bloqueado)" : ""}
            </option>
          ))}
        </Selector>
      </label>

      <div className="flex w-full max-w-sm flex-1 flex-col overflow-hidden rounded-[2rem] border-4 border-secondary bg-panel">
        {!conductor ? (
          <p className="m-auto p-6 text-center text-muted-foreground">No hay conductores registrados.</p>
        ) : conductor.bloqueado ? (
          <div
            role="alert"
            className="flex min-h-[32rem] flex-1 flex-col items-center justify-center gap-4 bg-destructive/15 p-8 text-center"
          >
            <Lock className="size-20 text-destructive" aria-hidden />
            <h1 className="font-display text-4xl font-bold uppercase tracking-wide text-destructive">
              Acceso Suspendido
            </h1>
            <p className="text-lg font-medium">Contacte a Administración</p>
            <p className="text-sm text-muted-foreground">{conductor.nombre}</p>
          </div>
        ) : (
          <div className="space-y-3 p-3">
            <p
              role="note"
              className="flex items-start gap-2 rounded-lg border-2 border-warning bg-warning/15 px-3 py-2 text-sm font-medium text-foreground"
            >
              <TriangleAlert className="size-5 shrink-0 text-warning" aria-hidden />
              <span>
                Recuerda: si te retiras por daños u otro problema, debes comunicarte con Central
                para gestionar tu turno.
              </span>
            </p>
            <header className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
              <Foto src={conductor.foto} nombre={conductor.nombre} className="size-12" />
              <div className="min-w-0">
                <p className="truncate font-semibold">{conductor.nombre}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {unidad ? `Disco ${unidad.disco} · ${unidad.placa}` : "Sin unidad asignada"}
                </p>
              </div>
              {unidad ? <ModalidadBadge modalidad={unidad.modalidad} /> : null}
            </header>

            {unidad ? (
              <>
                <section
                  aria-label="Señal GPS"
                  className={cn(
                    "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border-2 p-3",
                    unidad.gps ? "border-success/60 bg-success/10" : "border-warning bg-warning/15",
                  )}
                >
                  <p
                    className={cn(
                      "flex items-center gap-2 font-semibold",
                      unidad.gps ? "text-success" : "text-warning",
                    )}
                  >
                    {unidad.gps ? (
                      <Satellite className="size-5" aria-hidden />
                    ) : (
                      <WifiOff className="size-5" aria-hidden />
                    )}
                    {unidad.gps ? "Señal GPS activa" : "Sin señal GPS/Datos"}
                  </p>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => acciones.cambiarGps(unidad.id, !unidad.gps)}
                  >
                    {unidad.gps ? "Apagar GPS" : "Encender GPS"}
                  </Button>
                  <p className="col-span-2 text-xs text-muted-foreground">
                    Botón de prueba: simula la pérdida de señal y alerta a Central.
                  </p>
                </section>

                {unidad.desconectada ? (
                  <section
                    role="alert"
                    aria-label="Unidad desconectada"
                    className="space-y-2 rounded-lg border-2 border-warning bg-warning/15 p-3"
                  >
                    <p className="flex items-center gap-2 font-semibold text-warning">
                      <WifiOff className="size-5" aria-hidden /> Unidad desconectada
                    </p>
                    <p className="text-sm">
                      Motivo: {unidad.motivoDesconexion || "No especificado"}. Central gestionará
                      tu turno.
                    </p>
                    <Button variant="secondary" onClick={() => acciones.reconectarUnidad(unidad.id)}>
                      Volver a operativo (reconectar)
                    </Button>
                  </section>
                ) : (
                  <Button variant="outline" className="w-full" onClick={reportarRetiro}>
                    <Megaphone aria-hidden /> Informar retiro por daños o problema
                  </Button>
                )}

                {unidad.despacho ? (
                  <section
                    aria-label="Orden de salida"
                    className="space-y-2 rounded-lg border-2 border-primary bg-primary/10 p-3"
                  >
                    <TituloPanel>Orden de salida</TituloPanel>
                    <p className="font-mono text-4xl font-bold text-primary">{unidad.despacho.hora}</p>
                    {unidad.despacho.confirmado ? (
                      <p className="flex items-center gap-1.5 font-semibold text-success">
                        <CheckCircle2 className="size-5" aria-hidden /> Salida confirmada
                      </p>
                    ) : (
                      <Button className="w-full" onClick={() => acciones.confirmarSalida(unidad.id)}>
                        Confirmar Salida
                      </Button>
                    )}
                  </section>
                ) : null}

                <section aria-label="Pasajero asignado" className="space-y-3 rounded-lg border bg-card p-3">
                  <TituloPanel>Pasajero asignado</TituloPanel>
                  {pasajero ? (
                    <>
                      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                        <Foto src={pasajero.foto} nombre={pasajero.nombre} className="size-16" />
                        <div className="min-w-0">
                          <p className="font-semibold">{pasajero.nombre}</p>
                          <p className="text-sm text-muted-foreground">{pasajero.telefono}</p>
                          <p className="text-sm text-muted-foreground">{pasajero.direccion}</p>
                        </div>
                      </div>
                      <Button asChild variant="secondary" className="w-full">
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${pasajero.direccion}, Guayaquil, Ecuador`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MapPinned aria-hidden /> Abrir en Google Maps
                        </a>
                      </Button>
                      <div className="space-y-2">
                        {unidad.carrera === "asignada" && unidad.pinAbordaje ? (
                          <div className="flex gap-1.5">
                            <Input
                              value={pinIngresado}
                              onChange={(ev) =>
                                setPinIngresado(ev.target.value.replace(/\D/g, "").slice(0, 4))
                              }
                              inputMode="numeric"
                              maxLength={4}
                              placeholder="PIN 4 dígitos"
                              aria-label="Código PIN de abordaje"
                              className="h-9 font-mono tracking-widest"
                            />
                          </div>
                        ) : null}
                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            disabled={
                              unidad.carrera !== "asignada" ||
                              (unidad.pinAbordaje !== null && pinIngresado.length !== 4)
                            }
                            onClick={() => {
                              if (unidad.pinAbordaje) {
                                const r = acciones.confirmarAbordoConPin(unidad.id, pinIngresado);
                                if (!r.ok) {
                                  toast.error(r.error ?? "Código PIN incorrecto");
                                  return;
                                }
                                toast.success("Abordaje confirmado con PIN");
                                setPinIngresado("");
                              } else {
                                acciones.confirmarAbordo(unidad.id);
                              }
                            }}
                          >
                            Confirmar Abordaje
                          </Button>
                          <Button
                            variant="outline"
                            disabled={unidad.carrera !== "abordo"}
                            onClick={() => acciones.finalizarCarrera(unidad.id)}
                          >
                            Finalizar Carrera (Desembarque)
                          </Button>
                        </div>
                      </div>
                      {unidad.carrera === "abordo" ? (
                        <p className="text-sm font-medium text-success">Pasajero a bordo · carrera en curso</p>
                      ) : null}
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">Sin pasajero asignado por ahora.</p>
                  )}
                </section>

                <div className="relative flex min-h-20 items-center justify-between gap-2 rounded-lg border bg-card p-3">
                  <div className="min-w-0 pr-16">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Canal 1 · Radio en vivo
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Mantén presionado el botón para hablar a todos.
                    </p>
                  </div>
                  <BotonZello
                    className="bottom-2 right-2"
                    autor={{ id: conductor.id, nombre: conductor.nombre, rol: "conductor" }}
                  />
                </div>
                <BotonPanico onActivar={() => acciones.panico("Conductor", unidad.id)} />
              </>
            ) : (
              <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
                Este conductor no tiene unidad asignada. Asígnala desde Administrador → Unidades.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
