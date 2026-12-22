// Capa nocturna (OpenFreeMap). Solo se descarga cuando se elige el estilo oscuro.
import L from "leaflet";
import { setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import urlWorker from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "@maplibre/maplibre-gl-leaflet";

setWorkerUrl(urlWorker);

export function crearCapaOscura(): L.Layer {
  return L.maplibreGL({ style: "https://tiles.openfreemap.org/styles/dark" });
}
