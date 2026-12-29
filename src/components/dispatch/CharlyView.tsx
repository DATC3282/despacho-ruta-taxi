import {
  Bus,
  CheckSquare,
  LogOut,
  MapPin,
  Maximize2,
  Minimize2,
  Moon,
  ShieldAlert,
  Sun,
  WifiOff,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { buscarUsuarioPorClave } from "@/lib/dispatch/acciones";
import { useDespacho } from "@/lib/dispatch/store";
import type { Rol } from "@/lib/dispatch/types";

import { BotonZelloGrande } from "./BotonZelloGrande";
import { CommsPanel } from "./CommsPanel";
import { LoginAcceso } from "./LoginAcceso";
import { MapPanel } from "./MapPanel";

const STORAGE_TEMA_CHARLY = "sigo_tema_charly_v1";

function posicionInicial(
  respaldo: { lat: number; lng: number },
  listo: (pos: { lat: number; lng: number }) => void,
) {
  if (!navigator.geolocation) {
    listo(respaldo);
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (p) => listo({ lat: p.coords.latitude, lng: p.coords.longitude }),
    () => listo(respaldo),
    { timeout: 5000 },
  );
}

export function CharlyView() {
  const { estado, acciones } = useDespacho();
  const charly = estado.usuarios.find((u) => u.rol === "charly" && u.id === estado.sesion.charlyId);
  const [mapaAmpliado, setMapaAmpliado] = useState(false);
  const [seleccionCola, setSeleccionCola] = useState<string[]>([]);

  const colaRuta = useMemo(() => {
    return estado.unidades
      .filter((u) => u.modalidad === "ruta" && !u.desconectada && (u.ordenColaRuta ?? 0) > 0)
      .sort((a, b) => (a.ordenColaRuta ?? 999) - (b.ordenColaRuta ?? 999));
  }, [estado.unidades]);

  const alternarUnidadCola = (id: string) => {
    setSeleccionCola((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };
    const [gpsApagado, setGpsApagado] = useState(false);

  const verificarGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsApagado(true);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      () => setGpsApagado(false),
      () => setGpsApagado(true),
      { enableHighAccuracy: true, timeout: 6000 },
    );
  };

  useEffect(() => {
    if (!charly) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsApagado(true);
      return;
    }
    const watchId = navigator.geolocation.watchPosition(
      () => setGpsApagado(false),
      () => setGpsApagado(true),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 8000 },
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [charly?.id]);
  const [tema, setTema] = useState<"oscuro" | "claro">(() => {
    if (typeof window === "undefined") return "oscuro";
    return window.localStorage.getItem(STORAGE_TEMA_CHARLY) === "claro" ? "claro" : "oscuro";
  });

  const esOscuro = tema === "oscuro";
  const cambiarTema = () => {
    const siguiente = esOscuro ? "claro" : "oscuro";
    setTema(siguiente);
    window.localStorage.setItem(STORAGE_TEMA_CHARLY, siguiente);
  };

  const destinatarios = useMemo(() => {
    if (!charly) return [];
    return estado.usuarios
      .filter((u) => {
        if (u.rol === "central" || u.rol === "administrador") return true;
        return u.rol === "charly" && u.ingresado && u.id !== charly.id;
      })
      .map((u) => ({
        id: u.id,
        nombre: u.nombre,
        rol: u.rol as Rol,
      }));
  }, [estado.usuarios, charly]);

  if (!charly) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center p-4">
        <LoginAcceso
          titulo="Charly (Punto de Control)"
          detalle="Ingresa tu usuario y contraseña para iniciar turno y encender tu ubicación."
          ejemplo="charly.sur / 1234"
          onEntrar={(usuario, clave) => {
            const u = buscarUsuarioPorClave(estado, usuario, clave);
            if (!u || u.rol !== "charly") return "Usuario o contraseña incorrectos";
            posicionInicial({ lat: u.lat, lng: u.lng }, (pos) => {
              acciones.iniciarTurnoCharly(u.id, pos);
              toast.success(`${u.nombre} inició turno`);
            });
            return null;
          }}
        />
      </div>
    );
  }
   return (
    <div
      className={cn(
        "flex min-h-0 flex-1 flex-col items-center overflow-y-auto p-2.5 transition-colors",
        esOscuro ? "bg-[#050912] text-slate-100" : "bg-slate-200 text-slate-900",
      )}
    >
      <div
        className={cn(
          "flex w-full max-w-md flex-1 flex-col justify-between space-y-3 overflow-hidden rounded-[2rem] border-4 p-3.5 shadow-2xl transition-colors",
          esOscuro
            ? "border-slate-800 bg-[#070d19] text-slate-100"
            : "border-slate-300 bg-slate-100 text-slate-900",
        )}
      >
        <div className="space-y-3">
          {/* Cabecera Superior */}
          <header
            className={cn(
              "flex items-center justify-between rounded-2xl border px-3 py-2.5 shadow-sm",
              esOscuro ? "border-amber-400/30 bg-[#0b1322]" : "border-slate-300 bg-white",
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
                  SIGO CHARLY
                </h1>
                <p className="mt-0.5 text-[11px] font-semibold opacity-70">PUNTO DE CONTROL</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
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

              <Button
                type="button"
                size="icon"
                variant="destructive"
                title="Finalizar Turno / Salir"
                className="size-8 rounded-full"
                onClick={() => acciones.finalizarTurnoCharly(charly.id)}
              >
                <LogOut className="size-3.5" />
              </Button>
            </div>
          </header>
          {gpsApagado ? (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 rounded-2xl border-2 border-red-400 bg-red-600 px-3 py-2 text-white shadow-lg"
            >
              <div className="flex items-center gap-2 text-xs">
                <WifiOff className="size-5 shrink-0 animate-pulse" />
                <div>
                  <p className="font-black uppercase">GPS del celular apagado</p>
                  <p className="text-[11px] text-red-100">Activa la ubicación para tu punto de control</p>
                </div>
              </div>
              <button
                type="button"
                onClick={verificarGps}
                className="shrink-0 rounded-xl bg-white px-2.5 py-1.5 text-[11px] font-black text-red-700 shadow active:scale-95"
              >
                Reintentar
              </button>
            </div>
          ) : null}
          {/* Tarjeta Perfil Charly y Punto Asignado */}
          <div
            className={cn(
              "flex items-center justify-between gap-3 rounded-2xl border-2 border-emerald-500/70 p-3 shadow-md",
              esOscuro
                ? "bg-gradient-to-r from-[#0f2428] to-[#0c1a24]"
                : "bg-emerald-50/90",
            )}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-amber-400 bg-slate-800 text-lg font-black text-amber-400">
                {charly.nombre.slice(0, 1)}
              </div>
              <div className="min-w-0">
                <p className="truncate text-base font-extrabold">{charly.nombre}</p>
                <p className="mt-0.5 flex items-center gap-1 text-xs font-bold text-amber-500">
                  <MapPin className="size-3.5 shrink-0" />
                  <span className="truncate">{charly.punto || "Punto de Control Activo"}</span>
                </p>
                <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-500">
                  <span className="size-2 animate-pulse rounded-full bg-emerald-500" />
                  EN TURNO · GPS ACTIVO
                </p>
              </div>
            </div>
          </div>
           {/* Cola de Ruta en Vivo (Selección múltiple 1, 2, 3...) */}
          <div
            className={cn(
              "space-y-2 rounded-2xl border p-3 shadow-sm",
              esOscuro
                ? "border-amber-400/40 bg-[#0d1626]"
                : "border-amber-500/50 bg-white",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-amber-500">
                <Bus className="size-4" />
                <h2 className="text-xs font-black uppercase tracking-wide">
                  Cola Ruta ({colaRuta.length})
                </h2>
              </div>
              {seleccionCola.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    acciones.llamarUnidadesPuntoSalida(seleccionCola);
                    toast.success(`Orden de avance enviada a ${seleccionCola.length} unidad(es)`);
                    setSeleccionCola([]);
                  }}
                  className="rounded-xl bg-amber-400 px-2.5 py-1 text-[11px] font-black text-slate-950 shadow active:scale-95"
                >
                  Llamar ({seleccionCola.length})
                </button>
              ) : null}
            </div>

            {colaRuta.length === 0 ? (
              <p className="text-[11px] opacity-70">
                Sin unidades formadas en estación. Central las ingresa al certificar llegada.
              </p>
            ) : (
              <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
                {colaRuta.map((u, idx) => {
                  const marcado = seleccionCola.includes(u.id);
                  const cond = estado.conductores.find((c) => c.id === u.conductorId);
                  return (
                    <div
                      key={u.id}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-xs",
                        u.llamadoCharlyPos
                          ? "border-emerald-500/70 bg-emerald-500/15"
                          : marcado
                            ? "border-amber-400 bg-amber-400/15"
                            : esOscuro
                              ? "border-slate-800 bg-[#070d19]"
                              : "border-slate-200 bg-slate-50",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => alternarUnidadCola(u.id)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        <CheckSquare
                          className={cn(
                            "size-4 shrink-0",
                            marcado ? "text-amber-400" : "opacity-45",
                          )}
                        />
                        <span className="rounded bg-amber-400 px-1.5 py-0.5 font-mono text-[11px] font-black text-slate-950">
                          #{idx + 1} · {u.alias || u.disco}
                        </span>
                        <span className="truncate text-[11px] font-semibold">
                          {cond?.nombre ?? u.placa}
                        </span>
                      </button>

                      {u.llamadoCharlyPos ? (
                        <button
                          type="button"
                          onClick={() => {
                            acciones.registrarSalidaUnidadRuta(u.id);
                            toast.info(`Unidad ${u.alias || u.disco} salió del punto`);
                          }}
                          className="shrink-0 rounded-lg bg-emerald-600 px-2 py-1 text-[10px] font-black text-white shadow active:scale-95"
                        >
                          Carril #{u.llamadoCharlyPos} · Salió
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Mapa GPS Grande Ampliable */}
          <div
            className={
              mapaAmpliado
                ? "fixed inset-0 z-50 flex flex-col bg-[#070d19]"
                : "overflow-hidden rounded-2xl border border-slate-700/60 shadow-md"
            }
          >
            <div className={mapaAmpliado ? "relative flex-1 w-full" : "relative h-56 w-full"}>
              <MapPanel
                className="size-full"
                autorVoz={{ id: charly.id, nombre: charly.nombre, rol: "charly" }}
              />
              <button
                type="button"
                onClick={() => setMapaAmpliado((v) => !v)}
                className="absolute top-2.5 left-2.5 z-[1000] flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0b1322]/95 px-3 py-1.5 text-xs font-extrabold text-amber-400 shadow-lg backdrop-blur hover:bg-slate-800"
              >
                {mapaAmpliado ? (
                  <>
                    <Minimize2 className="size-3.5" /> Cerrar mapa
                  </>
                ) : (
                  <>
                    <Maximize2 className="size-3.5" /> Ampliar mapa
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Mensajería Privada Compacta */}
          <div
            className={cn(
              "max-h-44 overflow-hidden rounded-2xl border",
              esOscuro ? "border-slate-800 bg-[#0d1626]" : "border-slate-300 bg-white",
            )}
          >
            <CommsPanel
              key={charly.id}
              className="h-44"
              titulo="Mensajería con Central"
              autor={{ id: charly.id, nombre: charly.nombre, rol: "charly" }}
              destinatarios={destinatarios}
            />
          </div>
        </div>

        {/* Botones Grandes Abajo Lado a Lado: Pánico (36%) + Radio Zello (64%) */}
        <div className="grid grid-cols-[36%_1fr] gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              acciones.panico("Charly", charly.id);
              toast.error("¡Alerta de Pánico enviada a Central!");
            }}
            className="flex h-24 w-full flex-col items-center justify-center rounded-2xl border-2 border-red-400/50 bg-red-600 px-2 text-center text-white shadow-lg transition-transform active:scale-95 hover:bg-red-500"
          >
            <ShieldAlert className="mb-1 size-7 stroke-[2.5]" />
            <span className="text-xs font-black uppercase leading-tight tracking-wide">
              PÁNICO / SOS
            </span>
            <span className="mt-0.5 text-[10px] font-medium leading-tight text-red-100">
              Alertar Central
            </span>
          </button>

          <BotonZelloGrande
            tema={tema}
            autor={{ id: charly.id, nombre: charly.nombre, rol: "charly" }}
          />
        </div>
      </div>
    </div>
  );
}

