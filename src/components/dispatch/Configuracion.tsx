import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ImagePlus, Pencil, Plus, RotateCcw, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { nuevoId, useDespacho } from "@/lib/dispatch/store";
import {
  CENTRO_GUAYAQUIL,
  ESTILOS_MAPA,
  TEMAS,
  type EstiloMapa,
  type RutaMapa,
  type Tema,
} from "@/lib/dispatch/types";
import { useTema } from "@/lib/use-tema";

const COLORES_RUTA = ["#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

function GrupoOpciones<T extends string>({
  etiquetaAria,
  valor,
  opciones,
  elegido,
  onElegir,
}: {
  etiquetaAria: string;
  valor: T;
  opciones: readonly { id: T; nombre: string; descripcion: string }[];
  elegido: (id: T) => boolean;
  onElegir: (id: T) => void;
}) {
  return (
    <RadioGroup
      aria-label={etiquetaAria}
      value={valor}
      onValueChange={(v) => onElegir(v as T)}
      className="grid gap-3 sm:grid-cols-2"
    >
      {opciones.map((o) => (
        <Label
          key={o.id}
          htmlFor={`${etiquetaAria}-${o.id}`}
          className={cn(
            "grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-md border p-3",
            elegido(o.id) ? "border-primary bg-primary/10" : "hover:bg-accent/40",
          )}
        >
          <RadioGroupItem id={`${etiquetaAria}-${o.id}`} value={o.id} className="mt-0.5" />
          <span className="min-w-0 space-y-1">
            <span className="block font-semibold">{o.nombre}</span>
            <span className="block text-xs font-normal text-muted-foreground">{o.descripcion}</span>
          </span>
        </Label>
      ))}
    </RadioGroup>
  );
}
function DibujadorRutaMapa({
  puntos,
  color,
  onAgregarPunto,
}: {
  puntos: [number, number][];
  color: string;
  onAgregarPunto: (p: [number, number]) => void;
}) {
  const contenedor = useRef<HTMLDivElement>(null);
  const capaRef = useRef<L.LayerGroup | null>(null);
  const callbackRef = useRef(onAgregarPunto);
  callbackRef.current = onAgregarPunto;

  useEffect(() => {
    const el = contenedor.current;
    if (!el) return;
    const mapa = L.map(el, { center: CENTRO_GUAYAQUIL, zoom: 13, maxZoom: 19 });
    L.tileLayer(["https://tile.", "openstreetmap.org/", "{z}/{x}/{y}.png"].join(""), {
      attribution: "© OpenStreetMap",
      maxZoom: 19,
    }).addTo(mapa);
    capaRef.current = L.layerGroup().addTo(mapa);

    mapa.on("click", (e: L.LeafletMouseEvent) => {
      callbackRef.current([Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6))]);
    });

    const obs = new ResizeObserver(() => mapa.invalidateSize());
    obs.observe(el);
    return () => {
      obs.disconnect();
      capaRef.current = null;
      mapa.remove();
    };
  }, []);

  useEffect(() => {
    const grupo = capaRef.current;
    if (!grupo) return;
    grupo.clearLayers();
    if (puntos.length >= 2) {
      L.polyline(puntos, { color, weight: 5, opacity: 0.9 }).addTo(grupo);
    }
    puntos.forEach((p, idx) => {
      L.circleMarker(p, {
        radius: idx === 0 || idx === puntos.length - 1 ? 6 : 4,
        color: "#ffffff",
        weight: 2,
        fillColor: color,
        fillOpacity: 1,
      })
        .bindTooltip(`Punto ${idx + 1}`)
        .addTo(grupo);
    });
  }, [puntos, color]);

  return (
    <div
      ref={contenedor}
      className="h-72 w-full cursor-crosshair overflow-hidden rounded-md border"
      aria-label="Mapa interactivo para trazar calles de la ruta"
    />
  );
}
  export function Configuracion() {
    const { estado, acciones } = useDespacho();
    const [nombre, setNombre] = useState(estado.nombreApp);
    useTema(estado.tema);
  
    const [editandoRuta, setEditandoRuta] = useState<RutaMapa | null>(null);
    const [nombreRuta, setNombreRuta] = useState("");
    const [colorRuta, setColorRuta] = useState(COLORES_RUTA[0]);
    const [puntosRuta, setPuntosRuta] = useState<[number, number][]>([]);
  
    useEffect(() => setNombre(estado.nombreApp), [estado.nombreApp]);
  
    function iniciarNuevaRuta() {
      const siguienteNum = estado.rutasMapa.length + 1;
      const color = COLORES_RUTA[(siguienteNum - 1) % COLORES_RUTA.length];
      setEditandoRuta({
        id: nuevoId(),
        nombre: `Ruta ${siguienteNum}`,
        color,
        activa: true,
        puntos: [],
      });
      setNombreRuta(`Ruta ${siguienteNum}`);
      setColorRuta(color);
      setPuntosRuta([]);
    }
  
    function editarRutaExistente(r: RutaMapa) {
      setEditandoRuta(r);
      setNombreRuta(r.nombre);
      setColorRuta(r.color);
      setPuntosRuta([...r.puntos]);
    }
  
    function guardarRuta() {
      if (!editandoRuta) return;
      if (!nombreRuta.trim()) {
        toast.error("Escribe un nombre para la ruta");
        return;
      }
      if (puntosRuta.length < 2) {
        toast.error("Haz clic en al menos 2 puntos sobre las calles del mapa para trazar la ruta");
        return;
      }
      acciones.guardarRutaMapa({
        ...editandoRuta,
        nombre: nombreRuta.trim(),
        color: colorRuta,
        puntos: puntosRuta,
      });
      toast.success(`Ruta "${nombreRuta.trim()}" guardada en el mapa`);
      setEditandoRuta(null);
    }
  
    function manejarSubidaLogo(ev: React.ChangeEvent<HTMLInputElement>) {
      const archivo = ev.target.files?.[0];
      if (!archivo) return;
      if (archivo.size > 1_500_000) {
        toast.error("El logotipo debe pesar menos de 1.5 MB");
        return;
      }
      const lector = new FileReader();
      lector.onload = () => {
        if (typeof lector.result === "string") {
          acciones.logoSistema(lector.result);
          toast.success("Logotipo del sistema actualizado");
        }
      };
      lector.readAsDataURL(archivo);
    }
  
    return (
      <div className="max-w-4xl space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold uppercase tracking-wide">Configuración</h1>
          <p className="text-sm text-muted-foreground">
            Identidad visual, trazado de rutas por calles y apariencia del sistema
          </p>
        </div>
  
        <div className="space-y-4 rounded-lg border bg-card p-4">
          <div>
            <h2 className="font-display text-xl font-bold uppercase tracking-wide">
              Nombre y Logotipo del Sistema
            </h2>
            <p className="text-sm text-muted-foreground">
              Personaliza el nombre y el logotipo que aparecen en la barra superior, accesos y App del Pasajero.
            </p>
          </div>
  
          <div className="grid gap-4 md:grid-cols-2">
            <form
              className="flex flex-col justify-between gap-3 rounded-md border p-3"
              onSubmit={(ev) => {
                ev.preventDefault();
                acciones.nombreApp(nombre);
                toast.success("Nombre actualizado");
              }}
            >
              <div className="space-y-1.5">
                <Label htmlFor="nombre-app">Nombre de la aplicación</Label>
                <Input
                  id="nombre-app"
                  value={nombre}
                  required
                  maxLength={40}
                  onChange={(ev) => setNombre(ev.target.value)}
                />
              </div>
              <Button
                type="submit"
                className="self-start"
                disabled={!nombre.trim() || nombre.trim() === estado.nombreApp}
              >
                Guardar nombre
              </Button>
            </form>
  
            <div className="flex items-center gap-4 rounded-md border p-3">
              <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted">
                {estado.logoSistema ? (
                  <img
                    src={estado.logoSistema}
                    alt="Logotipo del sistema"
                    className="size-full object-contain"
                  />
                ) : (
                  <ImagePlus className="size-6 text-muted-foreground" />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-sm font-semibold">
                  {estado.logoSistema ? "Logotipo cargado" : "Sin logotipo personalizado"}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Label
                    htmlFor="input-logo-sistema"
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                  >
                    <Upload className="size-3.5" />
                    {estado.logoSistema ? "Cambiar logotipo" : "Subir logotipo"}
                  </Label>
                  <input
                    id="input-logo-sistema"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={manejarSubidaLogo}
                  />
                  {estado.logoSistema ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        acciones.logoSistema(null);
                        toast.success("Logotipo quitado");
                      }}
                    >
                      Quitar
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="space-y-4 rounded-lg border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold uppercase tracking-wide">
              Rutas Trazadas en el Mapa
            </h2>
            <p className="text-sm text-muted-foreground">
              Por omisión no sale ninguna ruta hasta que traces la primera. Si creas 1 sola, sale por defecto; si creas 2 o más, aparecen todas con selector.
            </p>
          </div>
          {!editandoRuta ? (
            <Button type="button" size="sm" onClick={iniciarNuevaRuta}>
              <Plus className="mr-1.5 size-4" />
              Nueva ruta
            </Button>
          ) : null}
        </div>

        {editandoRuta ? (
          <div className="space-y-3 rounded-md border bg-muted/30 p-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="nombre-ruta">Nombre de la ruta</Label>
                <Input
                  id="nombre-ruta"
                  value={nombreRuta}
                  placeholder="Ej. Ruta 1 · Centro – Durán"
                  onChange={(e) => setNombreRuta(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Color del trazo</Label>
                <div className="flex items-center gap-2 pt-1">
                  {COLORES_RUTA.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Color ${c}`}
                      onClick={() => setColorRuta(c)}
                      className={cn(
                        "size-7 rounded-full border-2 transition-transform",
                        colorRuta === c ? "scale-110 border-foreground" : "border-transparent",
                      )}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <p className="text-xs font-medium text-muted-foreground">
              Haz clic punto por punto sobre las calles del mapa para dibujar el recorrido ({puntosRuta.length} puntos marcados):
            </p>
            <DibujadorRutaMapa
              puntos={puntosRuta}
              color={colorRuta}
              onAgregarPunto={(p) => setPuntosRuta((prev) => [...prev, p])}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={puntosRuta.length === 0}
                  onClick={() => setPuntosRuta((prev) => prev.slice(0, -1))}
                >
                  <RotateCcw className="mr-1.5 size-3.5" />
                  Deshacer último punto
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={puntosRuta.length === 0}
                  onClick={() => setPuntosRuta([])}
                >
                  Limpiar trazo
                </Button>
              </div>
              <div className="flex gap-2">
                <Button type="button" size="sm" variant="ghost" onClick={() => setEditandoRuta(null)}>
                  Cancelar
                </Button>
                <Button type="button" size="sm" onClick={guardarRuta}>
                  Guardar ruta en mapa
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        {estado.rutasMapa.length === 0 && !editandoRuta ? (
          <p className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
            Aún no has configurado ninguna ruta. Haz clic en Nueva ruta para trazar las calles de tu primer recorrido.
          </p>
        ) : (
          <div className="space-y-2">
            {estado.rutasMapa.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="size-4 shrink-0 rounded-full border"
                    style={{ backgroundColor: r.color }}
                  />
                  <div>
                    <p className="text-sm font-semibold">{r.nombre}</p>
                    <p className="text-xs text-muted-foreground">{r.puntos.length} puntos trazados</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={r.activa}
                    onCheckedChange={(activa) => acciones.guardarRutaMapa({ ...r, activa })}
                  />
                  <span className="text-xs text-muted-foreground">{r.activa ? "Visible" : "Oculta"}</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => editarRutaExistente(r)}
                  >
                    <Pencil className="mr-1 size-3.5" />
                    Editar calles
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      acciones.eliminarRutaMapa(r.id);
                      toast.success("Ruta eliminada");
                    }}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3 rounded-lg border bg-card p-4">
        <div>
          <h2 className="font-display text-xl font-bold uppercase tracking-wide">Tema de la interfaz</h2>
          <p className="text-sm text-muted-foreground">Claro, oscuro o según el dispositivo.</p>
        </div>
        <GrupoOpciones<Tema>
          etiquetaAria="tema-interfaz"
          valor={estado.tema}
          opciones={TEMAS}
          elegido={(id) => estado.tema === id}
          onElegir={(t) => acciones.tema(t)}
        />
      </div>

      <div className="space-y-3 rounded-lg border bg-card p-4">
        <div>
          <h2 className="font-display text-xl font-bold uppercase tracking-wide">Estilo del mapa</h2>
          <p className="text-sm text-muted-foreground">
            Se aplica al mapa de Administrador, Central, Charly y App Pasajero.
          </p>
        </div>
        <GrupoOpciones<EstiloMapa>
          etiquetaAria="estilo-mapa"
          valor={estado.estiloMapa}
          opciones={ESTILOS_MAPA}
          elegido={(id) => estado.estiloMapa === id}
          onElegir={(m) => acciones.estiloMapa(m)}
        />
      </div>
    </div>
  );
}