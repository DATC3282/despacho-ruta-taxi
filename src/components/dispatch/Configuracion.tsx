import { Copy, ImagePlus, MapPin, Plus, Printer, Route, Ticket, Trash2 } from "lucide-react";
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
  const [cantidad, setCantidad] = useState(20);
  const [lote, setLote] = useState("Lote Alianza 46");
  const [nombreRuta, setNombreRuta] = useState("");
  const [colorRuta, setColorRuta] = useState("#eab308");
  const disponibles = tickets.filter((t) => !t.usado);
  const usados = tickets.filter((t) => t.usado);

  const subirLogo = (file?: File) => {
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

  const imprimir = () => {
    if (!disponibles.length) return toast.error("Genera primero un lote de códigos.");
    const w = window.open("", "_blank", "width=700,height=800");
    if (!w) return;
    const html = disponibles
      .map(
        (t) =>
          `<div style="border:1px dashed #333;padding:8px;text-align:center;font-family:monospace;"><div>${t.lote}</div><strong style="font-size:18px;">${t.codigo}</strong><div>1 SOLO USO</div></div>`,
      )
      .join("");
    w.document.write(
      `<html><body style="font-family:sans-serif;padding:16px;"><h3>Códigos Volante (${disponibles.length})</h3><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">${html}</div><script>window.print();</script></body></html>`,
    );
    w.document.close();
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold uppercase">Configuración</h1>

      <div className="space-y-3 rounded-lg border bg-card p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Ticket className="size-5 text-primary" />
            <TituloPanel>Códigos Únicos para Volantes (1 Solo Uso)</TituloPanel>
          </div>
          <div className="flex gap-2 text-xs">
            <Badge>{disponibles.length} Disponibles</Badge>
            <Badge variant="secondary">{usados.length} Usados</Badge>
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          <Input value={lote} onChange={(e) => setLote(e.target.value)} placeholder="Nombre lote" />
          <Input
            type="number"
            min={1}
            max={200}
            value={cantidad}
            onChange={(e) => setCantidad(Number(e.target.value))}
          />
          <Button
            type="button"
            onClick={() => {
              const n = acciones.generarLoteTickets(Math.min(Math.max(1, cantidad || 10), 200), lote);
              toast.success(`${n.length} códigos generados`);
            }}
          >
            <Plus className="mr-2 size-4" /> Generar Códigos
          </Button>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              void navigator.clipboard.writeText(disponibles.map((t) => t.codigo).join("\n"));
              toast.success("Códigos copiados");
            }}
          >
            <Copy className="mr-2 size-3.5" /> Copiar Disponibles
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={imprimir}>
            <Printer className="mr-2 size-3.5" /> Imprimir Etiquetas
          </Button>
        </div>
        {tickets.length > 0 ? (
          <div className="grid max-h-40 gap-1.5 overflow-y-auto rounded border p-2 sm:grid-cols-4">
            {tickets.slice(0, 40).map((t) => (
              <div key={t.codigo} className="flex items-center justify-between rounded border px-2 py-1 text-xs">
                <span className="font-mono font-bold">{t.codigo}</span>
                <Badge variant={t.usado ? "secondary" : "outline"}>{t.usado ? "USADO" : "LIBRE"}</Badge>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-lg border bg-card p-4">
          <TituloPanel>Identidad y Logotipo</TituloPanel>
          <div className="flex gap-2">
            <Input value={nombreApp} onChange={(e) => setNombreApp(e.target.value)} />
            <Button type="button" onClick={() => { acciones.nombreApp(nombreApp); toast.success("Guardado"); }}>
              Guardar
            </Button>
          </div>
          <Label className="flex items-center gap-1 text-xs">
            <ImagePlus className="size-3.5" /> Logotipo Oficial
          </Label>
          <Input type="file" accept="image/*" onChange={(e) => subirLogo(e.target.files?.[0])} />
        </div>

        <div className="space-y-3 rounded-lg border bg-card p-4">
          <TituloPanel>Tema y Mapa</TituloPanel>
          <div className="flex flex-wrap gap-2">
            {(["oscuro", "claro"] as Tema[]).map((t) => (
              <Button key={t} type="button" size="sm" variant={estado.tema === t ? "default" : "outline"} onClick={() => acciones.tema(t)}>
                {t}
              </Button>
            ))}
            {(["calles", "oscuro", "satelite"] as EstiloMapa[]).map((m) => (
              <Button key={m} type="button" size="sm" variant={estado.estiloMapa === m ? "default" : "outline"} onClick={() => acciones.estiloMapa(m)}>
                {m}
              </Button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-3 rounded-lg border bg-card p-4">
        <div className="flex items-center gap-2">
          <Route className="size-5 text-primary" />
          <TituloPanel>Rutas en el Mapa</TituloPanel>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Input placeholder="Nombre de la ruta" value={nombreRuta} onChange={(e) => setNombreRuta(e.target.value)} />
          <Input type="color" value={colorRuta} onChange={(e) => setColorRuta(e.target.value)} />
          <Button
            type="button"
            onClick={() => {
              if (!nombreRuta.trim()) return;
              acciones.guardarRutaMapa({
                id: crypto.randomUUID(),
                nombre: nombreRuta.trim(),
                color: colorRuta,
                puntos: [
                  [CENTRO_GUAYAQUIL[0] - 0.012, CENTRO_GUAYAQUIL[1] - 0.018],
                  [CENTRO_GUAYAQUIL[0] + 0.005, CENTRO_GUAYAQUIL[1] + 0.004],
                ],
              });
              setNombreRuta("");
              toast.success("Ruta guardada");
            }}
          >
            <MapPin className="mr-2 size-4" /> Guardar Ruta
          </Button>
        </div>
        {estado.rutasMapa.map((r) => (
          <div key={r.id} className="flex items-center justify-between rounded border px-3 py-2 text-xs">
            <span className="font-semibold">{r.nombre}</span>
            <Button type="button" size="icon" variant="ghost" onClick={() => acciones.eliminarRutaMapa(r.id)}>
              <Trash2 className="size-4 text-destructive" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
