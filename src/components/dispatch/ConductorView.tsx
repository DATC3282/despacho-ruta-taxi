import {
  CheckCircle2,
  KeyRound,
  Lock,
  MapPin,
  MapPinned,
  Megaphone,
  Moon,
  Navigation,
  Satellite,
  ShieldAlert,
  Sun,
  TriangleAlert,
  WifiOff,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useDespacho } from "@/lib/dispatch/store";

import { BotonZelloGrande } from "./BotonZelloGrande";
import { Foto, Selector } from "./comunes";
import { MapaSeguimientoPasajero } from "./MapaSeguimientoPasajero";

const STORAGE_TEMA_COND = "sigo_tema_conductor_v1";

export function ConductorView() {
  const { estado, acciones } = useDespacho();
  const [id, setId] = useState<string | null>(null);
  const [pinIngresado, setPinIngresado] = useState("");
  const [tema, setTema] = useState<"oscuro" | "claro">(() => {
    if (typeof window === "undefined") return "oscuro";
    return window.localStorage.getItem(STORAGE_TEMA_COND) === "claro" ? "claro" : "oscuro";
  });

  const esOscuro = tema === "oscuro";
  const cambiarTema = () => {
    const siguiente = esOscuro ? "claro" : "oscuro";
    setTema(siguiente);
    window.localStorage.setItem(STORAGE_TEMA_COND, siguiente);
  };

  const conductor = estado.conductores.find((c) => c.id === id) ?? estado.conductores[0];
  const unidad = estado.unidades.find((u) => u.conductorId === conductor?.id);
  const pasajero = estado.clientes.find((c) => c.id === unidad?.pasajeroId);
  const solicitudActiva = estado.solicitudes.find(
    (s) => s.unidadId === unidad?.id && s.estado !== "finalizada",
  );

  const reportarRetiro = () => {
    if (!unidad) return;
    const motivo = window.prompt(
      "Explique brevemente el motivo (daño u otro problema) para avisar a Central:",
      "",
    );
    if (motivo === null) return;
    acciones.desconectarUnidad(unidad.id, motivo.trim() || "Reportado por el conductor");
  };

  const destinoMapa: [number, number] = unidad
    ? [unidad.lat + 0.006, unidad.lng + 0.005]
    : [-2.1894, -79.8891];
      return (
    <div
      className={cn(
        "flex min-h-0 flex-1 flex-col items-center gap-2 overflow-y-auto p-2.5 transition-colors",
        esOscuro ? "bg-[#050912] text-slate-100" : "bg-slate-200 text-slate-900",
      )}
    >
      <label className="flex w-full max-w-md items-center gap-2 text-xs uppercase tracking-widest opacity-80">
        <span className="shrink-0 font-semibold">Conductor:</span>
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

      <div
        className={cn(
          "flex w-full max-w-md flex-1 flex-col overflow-hidden rounded-[2rem] border-4 shadow-2xl transition-colors",
          esOscuro
            ? "border-slate-800 bg-[#070d19] text-slate-100"
            : "border-slate-300 bg-slate-100 text-slate-900",
        )}
      >
        {!conductor ? (
          <p className="m-auto p-6 text-center opacity-70">No hay conductores registrados.</p>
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
            <p className="text-sm opacity-75">{conductor.nombre}</p>
          </div>
        ) : (
          <div className="flex flex-1 flex-col justify-between space-y-3 p-3.5">
            <div className="space-y-3">
              {/* Cabecera Superior con Botón Día / Noche */}
              <header
                className={cn(
                  "flex items-center justify-between rounded-2xl border px-3 py-2.5 shadow-sm",
                  esOscuro
                    ? "border-amber-400/30 bg-[#0b1322]"
                    : "border-slate-300 bg-white",
                )}
              >
                <div className="flex items-center gap-2.5">
                  <img
                    src={estado.logoSistema || "/logo-sigo.png"}
                    alt="SIGO"
                    className="size-10 rounded-lg border border-slate-700/40 bg-white object-contain p-0.5"
                  />
                  <div>
                    <h1 className="font-display text-base font-black uppercase leading-none tracking-wide text-amber-500">
                      SIGO CONDUCTOR
                    </h1>
                    <p className="mt-0.5 text-[11px] font-semibold opacity-70">ALIANZA 46</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={cambiarTema}
                    title={esOscuro ? "Cambiar a Modo Claro (Día)" : "Cambiar a Modo Oscuro (Noche)"}
                    className={cn(
                      "flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold transition-colors",
                      esOscuro
                        ? "border-slate-700 bg-slate-800 text-amber-300 hover:bg-slate-700"
                        : "border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200",
                    )}
                  >
                    {esOscuro ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
                    <span>{esOscuro ? "Día" : "Noche"}</span>
                  </button>
                </div>
              </header>

              {/* Tarjeta Perfil Conductor y Unidad */}
              <div
                className={cn(
                  "flex items-center justify-between gap-3 rounded-2xl border p-3 shadow-sm",
                  esOscuro
                    ? "border-slate-800 bg-[#0d1626]"
                    : "border-slate-300 bg-white",
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Foto src={conductor.foto} nombre={conductor.nombre} className="size-14 rounded-full" />
                  <div className="min-w-0">
                    <p className="truncate text-base font-extrabold">{conductor.nombre}</p>
                    {unidad ? (
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-amber-400 px-2 py-0.5 font-mono text-xs font-black text-slate-950">
                          DISCO {unidad.alias || unidad.disco} · {unidad.placa}
                        </span>
                        <span className="rounded-full border border-emerald-500/50 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-extrabold uppercase text-emerald-500">
                          {unidad.modalidad}
                        </span>
                      </div>
                    ) : (
                      <p className="text-xs opacity-70">Sin unidad asignada</p>
                    )}
                  </div>
                </div>
              </div>
                            {unidad ? (
                <>
                  {/* Tarjeta Carrera Asignada / Pasajero */}
                  {pasajero ? (
                    <section
                      aria-label="Pasajero asignado"
                      className={cn(
                        "space-y-3 rounded-2xl border-2 border-emerald-500/80 p-3.5 shadow-lg",
                        esOscuro
                          ? "bg-gradient-to-b from-[#0f2428] via-[#0c1a24] to-[#0a1320]"
                          : "bg-emerald-50/90",
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-500">
                          <span className="size-2.5 animate-pulse rounded-full bg-emerald-500" />
                          {unidad.carrera === "abordo" ? "PASAJERO A BORDO" : "CARRERA ASIGNADA"}
                        </span>
                        <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 font-mono text-xs font-bold text-emerald-500">
                          Cód: {pasajero.codigoUsuario}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <Foto src={pasajero.foto} nombre={pasajero.nombre} className="size-16 rounded-xl" />
                        <div className="min-w-0 flex-1 space-y-0.5 text-xs">
                          <p className="truncate text-base font-extrabold">{pasajero.nombre}</p>
                          <p className="font-mono opacity-80">{pasajero.telefono}</p>
                          {solicitudActiva ? (
                            <>
                              <p className="flex items-start gap-1 pt-0.5">
                                <MapPin className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
                                <span><strong>Origen:</strong> {solicitudActiva.origen}</span>
                              </p>
                              <p className="flex items-start gap-1">
                                <Navigation className="mt-0.5 size-3.5 shrink-0 text-red-500" />
                                <span><strong>Destino:</strong> {solicitudActiva.destino}</span>
                              </p>
                            </>
                          ) : (
                            <p className="opacity-80">{pasajero.direccion || "Ubicación GPS"}</p>
                          )}
                        </div>
                      </div>

                      <Button asChild variant="secondary" size="sm" className="w-full font-bold">
                       <a
                          href={
                            "https://google.com" +
                            encodeURIComponent(
                              (solicitudActiva?.destino || pasajero.direccion || "Guayaquil") + ", Ecuador",
                            )
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MapPinned className="mr-1.5 size-4" /> Abrir Navegación en Google Maps
                        </a>
                      </Button>

                      {unidad.carrera === "asignada" && unidad.pinAbordaje ? (
                        <div
                          className={cn(
                            "rounded-xl border p-2.5",
                            esOscuro
                              ? "border-amber-400/50 bg-[#070d19]/80"
                              : "border-amber-500/60 bg-white",
                          )}
                        >
                          <p className="mb-1.5 flex items-center justify-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-500">
                            <KeyRound className="size-3.5" /> Ingresar PIN del Pasajero
                          </p>
                          <Input
                            value={pinIngresado}
                            onChange={(ev) =>
                              setPinIngresado(ev.target.value.replace(/\D/g, "").slice(0, 4))
                            }
                            inputMode="numeric"
                            maxLength={4}
                            placeholder="0 0 0 0"
                            aria-label="Código PIN de abordaje"
                            className="h-11 text-center font-mono text-2xl font-black tracking-[0.4em]"
                          />
                        </div>
                      ) : null}

                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          className="bg-emerald-600 font-extrabold text-white hover:bg-emerald-500"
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
                          Confirmar Abordo
                        </Button>
                        <Button
                          variant="outline"
                          className="font-bold"
                          disabled={unidad.carrera !== "abordo"}
                          onClick={() => acciones.finalizarCarrera(unidad.id)}
                        >
                          Finalizar Carrera
                        </Button>
                      </div>
                    </section>
                  ) : null}

                  {/* Mapa GPS Grande Ampliable */}
                  <MapaSeguimientoPasajero
                    unidadAlias={`Disco ${unidad.alias || unidad.disco}`}
                    unidadPos={[unidad.lat, unidad.lng]}
                    pasajeroPos={destinoMapa}
                    etaMinutos={solicitudActiva?.etaMinutos ?? 3}
                  />
                                    {/* Orden de salida (si aplica) */}
                  {unidad.despacho ? (
                    <section
                      aria-label="Orden de salida"
                      className={cn(
                        "flex items-center justify-between rounded-2xl border-2 border-amber-400/70 p-3",
                        esOscuro ? "bg-amber-400/10" : "bg-amber-50",
                      )}
                    >
                      <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-500">
                          Orden de Salida
                        </p>
                        <p className="font-mono text-2xl font-black">{unidad.despacho.hora}</p>
                      </div>
                      {unidad.despacho.confirmado ? (
                        <span className="flex items-center gap-1 text-xs font-extrabold text-emerald-500">
                          <CheckCircle2 className="size-4" /> Confirmada
                        </span>
                      ) : (
                        <Button
                          size="sm"
                          className="bg-amber-400 font-extrabold text-slate-950 hover:bg-amber-300"
                          onClick={() => acciones.confirmarSalida(unidad.id)}
                        >
                          Confirmar Salida
                        </Button>
                      )}
                    </section>
                  ) : null}

                  {/* Estado GPS y Reporte de Retiro */}
                  <div
                    className={cn(
                      "rounded-2xl border p-2.5 text-xs",
                      esOscuro
                        ? "border-slate-800 bg-[#0d1626]"
                        : "border-slate-300 bg-white",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "flex items-center gap-1.5 font-bold",
                          unidad.gps ? "text-emerald-500" : "text-amber-500",
                        )}
                      >
                        {unidad.gps ? <Satellite className="size-4" /> : <WifiOff className="size-4" />}
                        {unidad.gps ? "GPS Activo" : "Sin GPS"}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          className="h-7 px-2.5 text-[11px] font-bold"
                          onClick={() => acciones.cambiarGps(unidad.id, !unidad.gps)}
                        >
                          {unidad.gps ? "Apagar GPS" : "Encender GPS"}
                        </Button>
                        {unidad.desconectada ? (
                          <Button
                            size="sm"
                            className="h-7 bg-emerald-600 px-2.5 text-[11px] font-bold text-white"
                            onClick={() => acciones.reconectarUnidad(unidad.id)}
                          >
                            Reconectar
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2.5 text-[11px] font-bold"
                            onClick={reportarRetiro}
                          >
                            <Megaphone className="mr-1 size-3" /> Retiro
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <p className="rounded-2xl border border-dashed p-4 text-center text-sm opacity-75">
                  Este conductor no tiene unidad asignada. Asígnala desde Administrador → Unidades.
                </p>
              )}
            </div>

            {/* Botones Grandes Abajo Lado a Lado: Pánico (36%) + Radio Zello (64%) */}
            {unidad ? (
              <div className="grid grid-cols-[36%_1fr] gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    acciones.panico("Conductor", unidad.id);
                    toast.error("¡Alerta de Pánico enviada a Central!");
                  }}
                  className="flex h-24 w-full flex-col items-center justify-center rounded-2xl border-2 border-red-400/50 bg-red-600 px-2 text-center text-white shadow-lg transition-transform active:scale-95 hover:bg-red-500"
                >
                  <ShieldAlert className="mb-1 size-7 stroke-[2.5]" />
                  <span className="text-xs font-black uppercase leading-tight tracking-wide">
                    PÁNICO / SOS
                  </span>
                  <span className="mt-0.5 text-[10px] font-medium text-red-100 leading-tight">
                    Alertar Central
                  </span>
                </button>

                <BotonZelloGrande
                  tema={tema}
                  autor={{ id: conductor.id, nombre: conductor.nombre, rol: "conductor" }}
                />
              </div>
            ) : null}

            <p className="flex items-center justify-center gap-1.5 text-center text-[10px] opacity-65">
              <TriangleAlert className="size-3 shrink-0 text-amber-500" />
              Si te retiras por daños, informa a Central para gestionar tu turno.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}