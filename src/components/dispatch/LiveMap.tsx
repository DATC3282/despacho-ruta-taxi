import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";

import { useDespacho } from "@/lib/dispatch/store";
import { CENTRO_GUAYAQUIL, type EstiloMapa } from "@/lib/dispatch/types";

import { BotonZello, type AutorVoz } from "./BotonZello";

  const CAPAS: Record<Exclude<EstiloMapa, "oscuro">, { url: string; credito: string; zoomNativo: number }> = {
    claro: {
      url: ["https://tile.", "openstreetmap.org/", "{z}/{x}/{y}.png"].join(""),
      credito: "© OpenStreetMap contributors",
      zoomNativo: 19,
    },
    satelite: {
      url: ["https://server.", "https://arcgisonline.com", "{z}/{y}/{x}"].join(""),
      credito: "Tiles © Esri — Esri, Maxar, Earthstar Geographics",
      zoomNativo: 18,
    },
    relieve: {
      url: ["https://tile.", "opentopomap.org/", "{z}/{x}/{y}.png"].join(""),
      credito: "© OpenStreetMap contributors, SRTM | Estilo: © OpenTopoMap (CC-BY-SA)",
      zoomNativo: 17,
    },
  };

function icono(texto: string, clase: string) {
  const el = document.createElement("div");
  el.className = `marcador ${clase}`;
  el.textContent = texto;
  return L.divIcon({ html: el, className: "", iconSize: [40, 26], iconAnchor: [20, 13] });
}

export default function LiveMap({ autorVoz }: { autorVoz?: AutorVoz | undefined }) {
  const { estado } = useDespacho();
  const contenedor = useRef<HTMLDivElement>(null);
  const capa = useRef<L.LayerGroup | null>(null);
  const capaRutas = useRef<L.LayerGroup | null>(null);
  const mapaRef = useRef<L.Map | null>(null);
  const [charlySeleccionado, setCharlySeleccionado] = useState<string | null>(null);
  const [filtroRuta, setFiltroRuta] = useState<string>("todas");

  useEffect(() => {
    const el = contenedor.current;
    if (!el) return;
    const mapa = L.map(el, { center: CENTRO_GUAYAQUIL, zoom: 13, maxZoom: 19 });
    mapaRef.current = mapa;
    capaRutas.current = L.layerGroup().addTo(mapa);
    capa.current = L.layerGroup().addTo(mapa);
    const observador = new ResizeObserver(() => mapa.invalidateSize());
    observador.observe(el);
    return () => {
      observador.disconnect();
      capaRutas.current = null;
      capa.current = null;
      mapaRef.current = null;
      mapa.remove();
    };
  }, []);

  const { estiloMapa } = estado;
  useEffect(() => {
    const mapa = mapaRef.current;
    if (!mapa) return;
    let cancelado = false;
    let base: L.Layer | null = null;
    if (estiloMapa === "oscuro") {
      void import("./capaOscura").then(({ crearCapaOscura }) => {
        if (cancelado) return;
        base = crearCapaOscura().addTo(mapa);
      });
    } else {
      const c = CAPAS[estiloMapa];
      base = L.tileLayer(c.url, {
        attribution: c.credito,
        maxNativeZoom: c.zoomNativo,
        maxZoom: 19,
      }).addTo(mapa);
    }
    return () => {
      cancelado = true;
      base?.remove();
    };
  }, [estiloMapa]);
  const rutasActivas = estado.rutasMapa.filter((r) => r.activa && r.puntos.length >= 2);

  useEffect(() => {
    const grupo = capaRutas.current;
    if (!grupo) return;
    grupo.clearLayers();
    if (rutasActivas.length === 0 || filtroRuta === "ninguna") return;

    const visibles =
      rutasActivas.length === 1 || filtroRuta === "todas"
        ? rutasActivas
        : rutasActivas.filter((r) => r.id === filtroRuta);

    for (const r of visibles) {
      L.polyline(r.puntos, {
        color: r.color,
        weight: 5,
        opacity: 0.85,
      })
        .bindTooltip(r.nombre)
        .addTo(grupo);
    }
  }, [rutasActivas, filtroRuta]);

  const { unidades, conductores, usuarios, alertas } = estado;
  useEffect(() => {
    const grupo = capa.current;
    if (!grupo) return;
    grupo.clearLayers();
    const enPanico = new Set(
      alertas.filter((a) => a.tipo === "panico" && !a.atendida).map((a) => a.unidadId),
    );
    for (const ch of usuarios) {
      if (ch.rol !== "charly") continue;
      if (!ch.ingresado) continue;
      L.marker([ch.lat, ch.lng], { icon: icono("CH", "marcador--charly-ingreso"), zIndexOffset: 250 })
        .on("click", () =>
          setCharlySeleccionado((actual) => (actual === ch.id ? null : ch.id)),
        )
        .addTo(grupo);
    }
    for (const u of unidades) {
      const conductorEnTurno = conductores.find((c) => c.id === u.conductorId);
      if (!conductorEnTurno?.enTurno) continue;
      const clase = enPanico.has(u.id)
        ? "marcador--panico"
        : !u.gps
          ? "marcador--sin-gps"
          : u.modalidad === "ruta"
            ? "marcador--ruta"
            : "marcador--taxi";
      const conductor = conductorEnTurno;
      const info = document.createElement("div");
      info.textContent = `Alias ${u.alias} · ${conductor?.nombre ?? "Sin conductor"} · ${
        u.gps ? (u.modalidad === "ruta" ? "Ruta" : "Taxi") : "Sin señal GPS/Datos"
      }`;
      L.marker([u.lat, u.lng], { icon: icono(u.alias, clase), zIndexOffset: 500 })
        .bindTooltip(info)
        .addTo(grupo);
    }
  }, [unidades, conductores, usuarios, alertas]);

  const charlyEnMapa = usuarios.find((u) => u.rol === "charly" && u.id === charlySeleccionado);
  const autorEfectivo: AutorVoz = autorVoz ?? {
    id: estado.usuarios.find((u) => u.rol === "central")?.id ?? null,
    nombre: estado.usuarios.find((u) => u.rol === "central")?.nombre ?? "Central",
    rol: "central",
  };

  return (
    <div
      ref={contenedor}
      className="relative size-full"
      role="application"
      aria-label="Mapa en vivo de unidades en Guayaquil"
    >
      {rutasActivas.length >= 2 ? (
        <div className="absolute right-3 top-3 z-[1000] flex flex-wrap items-center gap-1 rounded-lg border bg-background/95 p-1 shadow-md backdrop-blur">
          <button
            type="button"
            onClick={() => setFiltroRuta("todas")}
            className={`rounded px-2 py-1 text-xs font-semibold ${
              filtroRuta === "todas" ? "bg-primary text-primary-foreground" : "hover:bg-muted"
            }`}
          >
            Todas ({rutasActivas.length})
          </button>
          {rutasActivas.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setFiltroRuta(r.id)}
              className={`flex items-center gap-1.5 rounded px-2 py-1 text-xs font-semibold ${
                filtroRuta === r.id ? "bg-primary text-primary-foreground" : "hover:bg-muted"
              }`}
            >
              <span className="size-2.5 rounded-full" style={{ backgroundColor: r.color }} />
              {r.nombre}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setFiltroRuta("ninguna")}
            className={`rounded px-2 py-1 text-xs font-semibold ${
              filtroRuta === "ninguna" ? "bg-primary text-primary-foreground" : "hover:bg-muted"
            }`}
          >
            Ocultar
          </button>
        </div>
      ) : null}

      {charlyEnMapa ? (
        <button
          type="button"
          className="tarjeta-mapa"
          onClick={() => setCharlySeleccionado(null)}
        >
          <p className="font-display text-sm font-bold uppercase tracking-wide">
            {charlyEnMapa.nombre}
          </p>
          <p className="text-xs text-muted-foreground">En turno · GPS activo</p>
        </button>
      ) : null}
      <BotonZello autor={autorEfectivo} />
    </div>
  );
}