import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Maximize2, Minimize2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface Props {
  unidadAlias: string;
  unidadPos: [number, number];
  pasajeroPos: [number, number];
  etaMinutos: number;
}

export function MapaSeguimientoPasajero({
  unidadAlias,
  unidadPos,
  pasajeroPos,
  etaMinutos,
}: Props) {
  const [ampliado, setAmpliado] = useState(false);
  const contenedorRef = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<L.Map | null>(null);
  const capaRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    const el = contenedorRef.current;
    if (!el) return;
    const mapa = L.map(el, {
      center: pasajeroPos,
      zoom: 15,
      zoomControl: false,
      attributionControl: false,
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
    }).addTo(mapa);
    mapaRef.current = mapa;
    capaRef.current = L.layerGroup().addTo(mapa);

    const obs = new ResizeObserver(() => mapa.invalidateSize());
    obs.observe(el);
    return () => {
      obs.disconnect();
      mapa.remove();
      mapaRef.current = null;
      capaRef.current = null;
    };
  }, [ampliado]);

  useEffect(() => {
    const mapa = mapaRef.current;
    const grupo = capaRef.current;
    if (!mapa || !grupo) return;
    grupo.clearLayers();

    const iconoTaxi = L.divIcon({
      className: "",
      iconSize: L.point(96, 30),
      iconAnchor: L.point(48, 15),
      html: `<div style="background:#f59e0b;color:#0b1322;border:2px solid #0b1322;border-radius:999px;padding:2px 8px;font-weight:900;font-size:11px;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.45);white-space:nowrap;">🚕 ${unidadAlias}</div>`,
    });

    const iconoPasajero = L.divIcon({
      className: "",
      iconSize: L.point(22, 22),
      iconAnchor: L.point(11, 11),
      html: `<div style="width:22px;height:22px;border-radius:50%;background:#2563eb;border:3px solid #ffffff;box-shadow:0 0 0 4px rgba(37,99,235,.35);"></div>`,
    });

    L.marker(unidadPos, { icon: iconoTaxi }).addTo(grupo);
    L.marker(pasajeroPos, { icon: iconoPasajero }).addTo(grupo);
    L.polyline([unidadPos, pasajeroPos], {
      color: "#2563eb",
      weight: 4,
      dashArray: "6, 8",
    }).addTo(grupo);

    const limites = L.latLngBounds([unidadPos, pasajeroPos]);
    mapa.fitBounds(limites, { padding: L.point(40, 40), maxZoom: 16 }); 
  }, [unidadAlias, unidadPos, pasajeroPos, ampliado]);

  return (
    <div
      className={
        ampliado
          ? "fixed inset-0 z-50 flex flex-col bg-[#070d19]"
          : "overflow-hidden rounded-2xl border border-slate-800 bg-[#0d1626] shadow-md"
      }
    >
      <div className={ampliado ? "relative flex-1 w-full" : "relative h-52 w-full"}>
        <div ref={contenedorRef} className="size-full" />

        <button
          type="button"
          onClick={() => setAmpliado((v) => !v)}
          className="absolute top-2.5 right-2.5 z-[1000] flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0b1322]/95 px-3 py-1.5 text-xs font-extrabold text-amber-400 shadow-lg backdrop-blur hover:bg-slate-800"
        >
          {ampliado ? (
            <>
              <Minimize2 className="size-3.5" /> Cerrar mapa
            </>
          ) : (
            <>
              <Maximize2 className="size-3.5" /> Ampliar mapa
            </>
          )}
        </button>

        <div className="absolute bottom-2.5 left-2.5 z-[1000] rounded-lg border border-slate-300 bg-white/95 px-2.5 py-1 text-[11px] font-bold text-slate-800 shadow">
          📍 Tu ubicación
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-slate-800 bg-[#0d1626] px-3.5 py-2.5 text-xs text-slate-200">
        <span>
          En ruta hacia tu ubicación · Llegada:{" "}
          <strong className="font-extrabold text-amber-400">{etaMinutos} min</strong>
        </span>
        {ampliado ? (
          <button
            type="button"
            onClick={() => setAmpliado(false)}
            className="rounded-lg bg-amber-400 px-3 py-1 font-extrabold text-slate-950"
          >
            Volver
          </button>
        ) : null}
      </div>
    </div>
  );
}