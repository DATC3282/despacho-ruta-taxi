import {
  Copy,
  ImagePlus,
  MapPin,
  Plus,
  Printer,
  Route,
  Ticket,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDespacho } from "@/lib/dispatch/store";
import { CENTRO_GUAYAQUIL, type EstiloMapa, type Tema } from "@/lib/dispatch/types";

import { TituloPanel } from "./comunes";

export function Configuracion() {
  const { estado, acciones, tickets } = useDespacho();
  const [nombreApp, setNombreApp] = useState(estado.nombreApp);
  const [cantidadTickets, setCantidadTickets] = useState(20);
  const [nombreLote, setNombreLote] = useState("Lote Alianza 46");

  const [nombreRuta, setNombreRuta] = useState("");
  const [colorRuta, setColorRuta] = useState("#eab308");
  const [puntosTexto, setPuntosTexto] = useState("");

  const disponibles = tickets.filter((t) => !t.usado);
  const usados = tickets.filter((t) => t.usado);

  const subirLogo = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        acciones.logoSistema(reader.result);
        toast.success("Logotipo actualizado");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenerarLote = () => {
    const cant = Math.min(Math.max(1, Number(cantidadTickets) || 10), 200);
    const nuevos = acciones.generarLoteTickets(cant, nombreLote);
    toast.success(`Se generaron ${nuevos.length} códigos únicos de 1 solo uso.`);
  };

  const copiarCodigosDisponibles = () => {
    if (disponibles.length === 0) {
      toast.error("No hay códigos disponibles para copiar.");
      return;
    }
    const lista = disponibles.map((t) => `${t.codigo} (${t.lote})`).join("\n");
    void navigator.clipboard.writeText(lista);
    toast.success(`${disponibles.length} códigos copiados al portapapeles`);
  };
  const imprimirCodigos = () => {
    if (disponibles.length === 0) {
      toast.error("Genera primero un lote de códigos para imprimir.");
      return;
    }
    const ventana = window.open("", "_blank", "width=700,height=800");
    if (!ventana) return;
    const filas = disponibles
      .map(
        (t) =>
          `<div style="border:1px dashed #333;padding:10px;border-radius:6px;text-align:center;font-family:monospace;">
            <div style="font-size:11px;color:#555;">${estado.nombreApp} · ${t.lote}</div>
            <div style="font-size:20px;font-weight:bold;letter-spacing:2px;margin:4px 0;">${t.codigo}</div>
            <div style="font-size:10px;color:#777;">CÓDIGO DE 1 SOLO USO</div>
          </div>`,
      )
      .join("");
    ventana.document.write(
      `<html><head><title>Códigos de Volante - ${estado.nombreApp}</title></head>
      <body style="font-family:sans-serif;padding:20px;">
        <h2>Códigos Únicos para Volantes (${disponibles.length} disponibles)</h2>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">${filas}</div>
        <script>window.print();</script>
      </body></html>`,
    );
    ventana.document.close();
  };

  const agregarRutaRapida = () => {
    if (!nombreRuta.trim()) {
      toast.error("Escribe un nombre para la ruta.");
      return;
    }
    const lineas = puntosTexto
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const puntos: [number, number][] =
      lineas.length >= 2
        ? lineas.map((linea, idx) => {
            const partes = linea.split(",").map((n) => Number.parseFloat(n.trim()));
            if (partes.length === 2 && !Number.isNaN(partes[0]) && !Number.isNaN(partes[1])) {
              return [partes[0], partes[1]];
            }
            return [
              CENTRO_GUAYAQUIL[0] + idx * 0.004,
              CENTRO_GUAYAQUIL[1] + idx * 0.004,
            ];
          })
        : [
            [CENTRO_GUAYAQUIL[0] - 0.012, CENTRO_GUAYAQUIL[1] - 0.018],
            [CENTRO_GUAYAQUIL[0] - 0.004, CENTRO_GUAYAQUIL[1] - 0.008],
            [CENTRO_GUAYAQUIL[0] + 0.005, CENTRO_GUAYAQUIL[1] + 0.004],
          ];

    acciones.guardarRutaMapa({
      id: crypto.randomUUID(),
      nombre: nombreRuta.trim(),
      color: colorRuta,
      puntos,
    });
    setNombreRuta("");
    setPuntosTexto("");
    toast.success("Ruta guardada en el mapa y en Supabase");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold uppercase tracking-wide">Configuración</h1>
        <p className="text-sm text-muted-foreground">
          Identidad del sistema, generación de códigos de volante (1 solo uso) y trazado de rutas.
        </p>
      </div>

      {/* Generador de Códigos de Volante (1 Solo Uso) */}
      <div className="space-y-4 rounded-lg border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Ticket className="size-5 text-primary" />
            <TituloPanel>Códigos Únicos para Volantes (1 Solo Uso)</TituloPanel>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Badge variant="default">{disponibles.length} Disponibles</Badge>
            <Badge variant="secondary">{usados.length} Usados</Badge>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Genera lotes de códigos únicos para anotar o imprimir en los volantes de doble cara. En
          cuanto un pasajero se registra con uno, el sistema lo quema automáticamente y le asigna
          su propio código familiar.
        </p>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1">
            <Label className="text-xs">Nombre del Lote</Label>
            <Input
              value={nombreLote}
              onChange={(e) => setNombreLote(e.target.value)}
              placeholder="Ej. Lote Octubre"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Cantidad de Códigos (1 - 200)</Label>
            <Input
              type="number"
              min={1}
              max={200}
              value={cantidadTickets}
              onChange={(e) => setCantidadTickets(Number(e.target.value))}
            />
          </div>
          <div className="flex items-end">
            <Button type="button" className="w-full" onClick={handleGenerarLote}>
              <Plus className="mr-2 size-4" />
              Generar Códigos
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={copiarCodigosDisponibles}>
            <Copy className="mr-2 size-3.5" />
            Copiar Disponibles
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={imprimirCodigos}>
            <Printer className="mr-2 size-3.5" />
            Imprimir Lista de Etiquetas
          </Button>
        </div>

        {tickets.length > 0 ? (
          <div className="max-h-48 overflow-y-auto rounded-md border p-2">
            <div className="grid gap-1.5 sm:grid-cols-3 lg:grid-cols-4">
              {tickets.slice(0, 40).map((t) => (
                <div
                  key={t.codigo}
                  className={`flex items-center justify-between rounded border px-2.5 py-1.5 text-xs ${
                    t.usado ? "bg-muted/60 opacity-60" : "bg-background"
                  }`}
                >
                  <div>
                    <p className="font-mono font-bold">{t.codigo}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {t.usado ? `Usado: ${t.usadoPorNombre ?? "Sí"}` : t.lote}
                    </p>
                  </div>
                  <Badge variant={t.usado ? "secondary" : "outline"}>
                    {t.usado ? "USADO" : "LIBRE"}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
            {/* Identidad Visual y Tema */}
            <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-lg border bg-card p-4">
          <TituloPanel>Identidad y Logotipo</TituloPanel>
          <div className="space-y-1">
            <Label className="text-xs">Nombre del Sistema / Cooperativa</Label>
            <div className="flex gap-2">
              <Input value={nombreApp} onChange={(e) => setNombreApp(e.target.value)} />
              <Button
                type="button"
                onClick={() => {
                  acciones.nombreApp(nombreApp);
                  toast.success("Nombre actualizado");
                }}
              >
                Guardar
              </Button>
            </div>
          </div>

          <div className="space-y-1">
            <Label className="flex items-center gap-1 text-xs">
              <ImagePlus className="size-3.5" /> Logotipo Oficial
            </Label>
            <Input type="file" accept="image/*" onChange={(e) => subirLogo(e.target.files?.[0])} />
            {estado.logoSistema ? (
              <div className="mt-2 flex items-center gap-3">
                <img
                  src={estado.logoSistema}
                  alt="Logo"
                  className="size-12 rounded border object-contain"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => acciones.logoSistema(null)}
                >
                  Quitar logo
                </Button>
              </div>
            ) : null}
          </div>
        </div>

        <div className="space-y-3 rounded-lg border bg-card p-4">
          <TituloPanel>Apariencia y Estilo de Mapa</TituloPanel>
          <div className="space-y-1">
            <Label className="text-xs">Tema de Pantalla</Label>
            <div className="flex gap-2">
              {(["oscuro", "claro"] as Tema[]).map((t) => (
                <Button
                  key={t}
                  type="button"
                  size="sm"
                  variant={estado.tema === t ? "default" : "outline"}
                  onClick={() => acciones.tema(t)}
                  className="capitalize"
                >
                  {t}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Capa del Mapa</Label>
            <div className="flex flex-wrap gap-2">
              {(["calles", "oscuro", "satelite"] as EstiloMapa[]).map((m) => (
                <Button
                  key={m}
                  type="button"
                  size="sm"
                  variant={estado.estiloMapa === m ? "default" : "outline"}
                  onClick={() => acciones.estiloMapa(m)}
                  className="capitalize"
                >
                  {m}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Rutas en el Mapa */}
      <div className="space-y-3 rounded-lg border bg-card p-4">
        <div className="flex items-center gap-2">
          <Route className="size-5 text-primary" />
          <TituloPanel>Rutas Trazadas en el Mapa</TituloPanel>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1">
            <Label className="text-xs">Nombre de la Ruta</Label>
            <Input
              placeholder="Ej. Ruta Alianza 46 — San Vicente"
              value={nombreRuta}
              onChange={(e) => setNombreRuta(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Color en el Mapa</Label>
            <Input
              type="color"
              value={colorRuta}
              onChange={(e) => setColorRuta(e.target.value)}
              className="h-9"
            />
          </div>
          <div className="flex items-end">
            <Button type="button" className="w-full" onClick={agregarRutaRapida}>
              <MapPin className="mr-2 size-4" />
              Guardar Ruta
            </Button>
          </div>
        </div>

        {estado.rutasMapa.length > 0 ? (
          <div className="space-y-2 pt-2">
            {estado.rutasMapa.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded border px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="size-3 rounded-full"
                    style={{ backgroundColor: r.color }}
                  />
                  <span className="font-semibold">{r.nombre}</span>
                  <span className="text-muted-foreground">({r.puntos.length} puntos)</span>
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => acciones.eliminarRutaMapa(r.id)}
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}