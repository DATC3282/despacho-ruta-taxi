import {
  CheckSquare,
  Copy,
  Eye,
  ImagePlus,
  MapPin,
  Plus,
  Printer,
  QrCode,
  Route,
  Search,
  Ticket,
  Trash2,
} from "lucide-react";
import QRCode from "qrcode";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDespacho } from "@/lib/dispatch/store";
import { supabase } from "@/lib/supabase";
import {
  CENTRO_GUAYAQUIL,
  type EstiloMapa,
  type Tema,
  type TicketVolante,
} from "@/lib/dispatch/types";
import { TituloPanel } from "./comunes";

export function Configuracion() {
  const { estado, acciones, tickets } = useDespacho();
  const [nombreApp, setNombreApp] = useState(estado.nombreApp);
  const [telCentral, setTelCentral] = useState(
    ((estado as unknown as Record<string, unknown>).telefonoCentral as string) ||
      localStorage.getItem("sigo_telefono_central_v1") ||
      "",
  );
  const [cantidad, setCantidad] = useState(20);
  const [lote, setLote] = useState(
    () => `Lote ${new Date().toLocaleDateString("es-EC")}`,
  );
  const [loteFiltro, setLoteFiltro] = useState<string>("TODOS");
  const [busquedaCodigo, setBusquedaCodigo] = useState("");
  const [seleccionados, setSeleccionados] = useState<string[]>([]);
  const [modalTicketsAbierto, setModalTicketsAbierto] = useState(false);

  const [nombreRuta, setNombreRuta] = useState("");
  const [colorRuta, setColorRuta] = useState("#eab308");
  const [limpiando, setLimpiando] = useState(false);

  const disponibles = useMemo(() => tickets.filter((t) => !t.usado), [tickets]);
  const usados = useMemo(() => tickets.filter((t) => t.usado), [tickets]);

  const lotesUnicos = useMemo(() => {
    const setLotes = new Set<string>();
    disponibles.forEach((t) => {
      if (t.lote) setLotes.add(t.lote);
    });
    return Array.from(setLotes);
  }, [disponibles]);

  const disponiblesFiltrados = useMemo(() => {
    return disponibles.filter((t) => {
      const coincideLote = loteFiltro === "TODOS" || t.lote === loteFiltro;
      const q = busquedaCodigo.trim().toUpperCase();
      const coincideTexto = !q || t.codigo.toUpperCase().includes(q);
      return coincideLote && coincideTexto;
    });
  }, [disponibles, loteFiltro, busquedaCodigo]);

  const alternarSeleccion = (codigo: string) => {
    setSeleccionados((prev) =>
      prev.includes(codigo) ? prev.filter((c) => c !== codigo) : [...prev, codigo],
    );
  };

  const generarQrDataUrl = async (): Promise<string> => {
    const urlPasajero = `${window.location.origin}/?vista=pasajero&app=1`;
    return QRCode.toDataURL(urlPasajero, {
      width: 420,
      margin: 1,
      color: { dark: "#0b1f3a", light: "#ffffff" },
    });
  };
  const limpiarTodoPruebas = async () => {
    if (
      !window.confirm(
        "¿Seguro que deseas borrar TODOS los tickets (libres y usados) y los pasajeros registrados con ellos?",
      )
    ) {
      return;
    }
    setLimpiando(true);
    try {
      acciones.eliminarTicketsLibres();
      if (supabase) {
        await supabase.from("clientes").delete().neq("id", "");
        await supabase.from("tickets_volante").delete().neq("codigo", "");
      }
      toast.success("Tickets y pasajeros de prueba eliminados. Recargando...");
      setTimeout(() => window.location.reload(), 900);
    } catch {
      toast.error("No se pudo limpiar en la nube. Revisa tu conexión.");
    } finally {
      setLimpiando(false);
    }
  };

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

  const imprimirVolantes = async (
    cara: "frente" | "reverso",
    listaAImprimir: TicketVolante[] = disponiblesFiltrados,
  ) => {
    if (!listaAImprimir.length) {
      return toast.error("No hay códigos libres en este lote para imprimir.");
    }
    const qrDataUrl = cara === "reverso" ? await generarQrDataUrl() : "";
    const w = window.open("", "_blank", "width=850,height=950");
    if (!w) return;
    const imgUrl = `${window.location.origin}/volante-${cara}.png`;

    const hojas: TicketVolante[][] = [];
    for (let i = 0; i < listaAImprimir.length; i += 4) {
      hojas.push(listaAImprimir.slice(i, i + 4));
    }

    const htmlHojas = hojas
      .map((grupo) => {
        const tarjetas = grupo
          .map(
            (t) => `
            <div class="volante">
              <img src="${imgUrl}" />
              ${
                cara === "reverso"
                  ? `<img class="qr" src="${qrDataUrl}" /><div class="codigo">${t.codigo}</div>`
                  : ""
              }
            </div>`,
          )
          .join("");
        return `<div class="hoja"><div class="grid">${tarjetas}</div></div>`;
      })
      .join("");

    w.document.write(`
      <html><head><title>Volantes ${cara.toUpperCase()} (${listaAImprimir.length} uds)</title><style>
        @page{size:A4 portrait;margin:6mm}
        *{box-sizing:border-box;margin:0;padding:0}
        body{font-family:Arial,sans-serif;background:#fff}
        .hoja{page-break-after:always;padding-top:2mm}
        .hoja:last-child{page-break-after:auto}
        .grid{display:grid;grid-template-columns:repeat(2,96mm);gap:5mm;justify-content:center}
        .volante{position:relative;width:96mm;height:132mm;border:0.3mm dashed #999;overflow:hidden;page-break-inside:avoid}
        .volante img{width:100%;height:100%;object-fit:fill;display:block}
        .volante img.qr{position:absolute;top:5.2%;left:7.2%;width:33.5%;height:26.2%;object-fit:contain;background:#fff;border-radius:3mm;padding:1.2mm}
        .codigo{position:absolute;top:11.8%;left:48.5%;width:43.5%;height:8.2%;display:flex;align-items:center;justify-content:center;font-family:monospace;font-size:17pt;font-weight:900;letter-spacing:1.5px;color:#0b1f3a}
      </style></head><body>
        ${htmlHojas}
        <script>window.onload=()=>setTimeout(()=>window.print(),400)</script>
      </body></html>`);
    w.document.close();
  };

  const imprimirTarjetasUnidades = async () => {
    const qrDataUrl = await generarQrDataUrl();
    const w = window.open("", "_blank", "width=900,height=1100");
    if (!w) return;
    const logoUrl = estado.logoSistema || `${window.location.origin}/logo-sigo.png`;
    const tarjetaHtml = `
      <div class="tarjeta">
        <div class="cabecera">
          <img class="logo" src="${logoUrl}" onerror="this.style.display='none'" />
          <div class="titulos">
            <div class="sub">TRANSPORTE SEGURO</div>
            <div class="pri">PIDE O RECUPERA TU APP</div>
            <div class="coop">ALIANZA 46</div>
          </div>
        </div>
        <div class="cuerpo">
          <div class="col-qr">
            <div class="marco-qr"><img src="${qrDataUrl}" alt="QR App Pasajero" /></div>
            <div class="escanea">ESCANEA CON TU CÁMARA</div>
          </div>
          <div class="col-texto">
            <div class="item">
              <div class="pregunta"><span class="punto"></span>¿ERES NUEVO?</div>
              <p>Ingresa con el código único de tu volante (<b>TR-XXXX</b>) o el código de un familiar afiliado y descarga tu App.</p>
            </div>
            <div class="item">
              <div class="pregunta"><span class="punto"></span>¿CAMBIASTE O PERDISTE TU CELULAR?</div>
              <p>Toca <b>"Cambié Celular"</b>, ingresa tu cédula y tu código personal para actualizar tu número al instante.</p>
            </div>
          </div>
        </div>
        <div class="pie">
          <span>CENTRAL Y OBJETOS PERDIDOS:</span>
          <span class="caja-tel">${telCentral.trim()}</span>
        </div>
      </div>`;
    const seisTarjetas = Array.from({ length: 6 }, () => tarjetaHtml).join("");
    w.document.write(`
      <html><head><title>Tarjetas QR Unidades — Alianza 46</title><style>
        @page{size:A4 portrait;margin:8mm}
        *{box-sizing:border-box;margin:0;padding:0}
        body{font-family:Arial,Helvetica,sans-serif;color:#0b1f3a;background:#fff}
        .encabezado-hoja{text-align:center;margin-bottom:4mm}
        .encabezado-hoja h1{font-size:12pt;font-weight:900;letter-spacing:.4px}
        .encabezado-hoja p{font-size:8.5pt;color:#475569;margin-top:1mm}
        .grid{display:grid;grid-template-columns:repeat(2,92mm);gap:5mm;justify-content:center}
        .tarjeta{width:92mm;height:82mm;border:2.2px solid #0b1f3a;border-radius:4mm;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;background:#fff;page-break-inside:avoid}
        .cabecera{background:#0b1f3a;color:#fff;padding:2.5mm 3mm;display:flex;align-items:center;gap:2.5mm;border-bottom:2px solid #f59e0b}
        .logo{width:14mm;height:14mm;object-fit:contain;background:#fff;border-radius:2mm;padding:0.8mm;flex-shrink:0}
        .titulos{text-align:center;flex:1}
        .titulos .sub{color:#fbbf24;font-size:8.5pt;font-weight:900;letter-spacing:.5px}
        .titulos .pri{color:#fff;font-size:9pt;font-weight:800;margin-top:0.5mm}
        .titulos .coop{color:#fbbf24;font-size:9.5pt;font-weight:900;margin-top:0.5mm}
        .cuerpo{display:grid;grid-template-columns:33mm 1fr;gap:2.5mm;padding:2.5mm 3mm;align-items:center;flex:1}
        .col-qr{display:flex;flex-direction:column;align-items:center;text-align:center}
        .marco-qr{width:29mm;height:29mm;border:1.5px solid #0b1f3a;border-radius:2mm;padding:1mm;background:#fff}
        .marco-qr img{width:100%;height:100%;object-fit:contain;display:block}
        .escanea{font-size:6.5pt;font-weight:900;margin-top:1.5mm;line-height:1.15;color:#0b1f3a}
        .col-texto{display:flex;flex-direction:column;gap:2.2mm}
        .pregunta{font-size:7.3pt;font-weight:900;color:#0b1f3a;display:flex;align-items:center;gap:1.2mm}
        .punto{width:2.4mm;height:2.4mm;border-radius:50%;background:#f59e0b;border:1px solid #0b1f3a;flex-shrink:0}
        .item p{font-size:6.4pt;line-height:1.25;color:#1e293b;margin-top:0.6mm}
        .pie{background:#f59e0b;border-top:2px solid #0b1f3a;padding:1.5mm 2.5mm;display:flex;align-items:center;gap:2mm;color:#0b1f3a;height:13.5mm}
        .pie span:first-child{font-size:6.2pt;font-weight:900;letter-spacing:-0.2px;white-space:nowrap;flex-shrink:0;display:inline-block;transform:scaleY(2.05);transform-origin:left center}
        .caja-tel{flex:1;height:10.5mm;background:#fff;border:1.5px solid #0b1f3a;border-radius:1.8mm;display:flex;align-items:center;justify-content:center;font-family:monospace;font-size:11.5pt;font-weight:900;color:#0b1f3a;letter-spacing:0.5px}
        .nota-pie{text-align:center;font-size:8pt;color:#475569;margin-top:4mm}
      </style></head><body>
        <div class="encabezado-hoja">
          <h1>HOJA DE IMPRESIÓN A4 · TARJETAS QR PARA UNIDADES (6 UNIDADES POR HOJA)</h1>
          <p>COOPERATIVA DE TAXIS ALIANZA 46 · SAN VICENTE DE PAUL</p>
        </div>
        <div class="grid">${seisTarjetas}</div>
        <div class="nota-pie">Recortar por el borde · Imprimir en papel autoadhesivo o cartulina y plastificar</div>
        <script>window.onload=()=>setTimeout(()=>window.print(),400)</script>
      </body></html>`);
    w.document.close();
  };
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold uppercase">Configuración</h1>

      {/* Panel Volantes Publicitarios (Compacto, sin estirar la pantalla) */}
      <div className="space-y-3 rounded-lg border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Ticket className="size-5 text-primary" />
            <TituloPanel>Volantes Publicitarios y Tarjetas QR de Unidades</TituloPanel>
          </div>
          <div className="flex gap-2 text-xs">
            <Badge>{disponibles.length} Libres</Badge>
            <Badge variant="secondary">{usados.length} Usados (Ocultos)</Badge>
          </div>
        </div>

        {/* Generar nueva remesa */}
        <div className="grid gap-2 sm:grid-cols-3">
          <Input
            value={lote}
            onChange={(e) => setLote(e.target.value)}
            placeholder="Nombre de remesa / lote (Ej. Lote Centro 1)"
          />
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
              const nombreLoteFinal = lote.trim() || `Lote ${new Date().toLocaleDateString("es-EC")}`;
              const n = acciones.generarLoteTickets(
                Math.min(Math.max(1, cantidad || 10), 200),
                nombreLoteFinal,
              );
              setLoteFiltro(nombreLoteFinal);
              setSeleccionados([]);
              toast.success(`${n.length} códigos creados en "${nombreLoteFinal}"`);
            }}
          >
            <Plus className="mr-2 size-4" /> Generar Códigos
          </Button>
        </div>

        {/* Selector de Lote + Botón Ventana Emergente para Reimprimir */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-muted/30 p-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold">Remesa a imprimir:</span>
            <select
              aria-label="Seleccionar lote"
              value={loteFiltro}
              onChange={(e) => {
                setLoteFiltro(e.target.value);
                setSeleccionados([]);
              }}
              className="h-8 rounded-md border bg-background px-2 text-xs font-semibold"
            >
              <option value="TODOS">Todos los disponibles ({disponibles.length})</option>
              {lotesUnicos.map((lt) => (
                <option key={lt} value={lt}>
                  {lt} ({disponibles.filter((t) => t.lote === lt).length})
                </option>
              ))}
            </select>
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setModalTicketsAbierto(true)}
          >
            <Eye className="mr-2 size-3.5" />
            Ver / Reimprimir Dañados ({disponiblesFiltrados.length})
          </Button>
        </div>

        {/* Botones de Impresión Directa (4 por hoja A4) */}
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={() => void imprimirVolantes("frente")}>
            <Printer className="mr-2 size-3.5" /> Imprimir Cara A (Frente)
          </Button>
          <Button type="button" size="sm" onClick={() => void imprimirVolantes("reverso")}>
            <Printer className="mr-2 size-3.5" /> Imprimir Cara B ({disponiblesFiltrados.length} uds · 4/hoja)
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => void imprimirTarjetasUnidades()}
          >
            <QrCode className="mr-2 size-3.5" /> Imprimir Tarjetas Unidades (QR Real)
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              void navigator.clipboard.writeText(
                disponiblesFiltrados.map((t) => t.codigo).join("\n"),
              );
              toast.success("Códigos disponibles copiados");
            }}
          >
            <Copy className="mr-2 size-3.5" /> Copiar Códigos
          </Button>
          <Button
            type="button"
            size="sm"
            variant="destructive"
            disabled={limpiando}
            onClick={() => void limpiarTodoPruebas()}
          >
            <Trash2 className="mr-2 size-3.5" />
            {limpiando ? "Limpiando..." : "Limpiar Pruebas"}
          </Button>
        </div>
      </div>

      {/* Ventana Emergente (Modal) para revisar, buscar y reimprimir volantes dañados */}
      <Dialog open={modalTicketsAbierto} onOpenChange={setModalTicketsAbierto}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Códigos Disponibles y Reimpresión</DialogTitle>
            <DialogDescription>
              Solo se muestran códigos libres (cuando un pasajero usa un código, desaparece aquí).
              Marca los códigos dañados si necesitas reimprimirlos en hojas de 4 por página.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar código (Ej. TR-6735)..."
                  value={busquedaCodigo}
                  onChange={(e) => setBusquedaCodigo(e.target.value)}
                  className="pl-8"
                />
              </div>
              {seleccionados.length > 0 ? (
                <Button
                  type="button"
                  size="sm"
                  className="bg-amber-400 font-bold text-slate-950 hover:bg-amber-300"
                  onClick={() => {
                    const lista = disponibles.filter((t) => seleccionados.includes(t.codigo));
                    void imprimirVolantes("reverso", lista);
                  }}
                >
                  <Printer className="mr-1.5 size-3.5" />
                  Reimprimir Seleccionados ({seleccionados.length})
                </Button>
              ) : null}
            </div>

            {disponiblesFiltrados.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No hay códigos libres en esta remesa.
              </p>
            ) : (
              <div className="grid max-h-72 grid-cols-2 gap-1.5 overflow-y-auto rounded border p-2 sm:grid-cols-4">
                {disponiblesFiltrados.map((t) => {
                  const marcado = seleccionados.includes(t.codigo);
                  return (
                    <button
                      key={t.codigo}
                      type="button"
                      onClick={() => alternarSeleccion(t.codigo)}
                      className={`flex items-center justify-between rounded border px-2 py-1.5 text-left text-xs transition ${
                        marcado ? "border-amber-400 bg-amber-400/20 font-bold" : "hover:bg-muted/60"
                      }`}
                    >
                      <span className="flex items-center gap-1.5 font-mono">
                        <CheckSquare
                          className={`size-3.5 ${marcado ? "text-amber-500" : "opacity-40"}`}
                        />
                        {t.codigo}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-lg border bg-card p-4">
          <TituloPanel>Identidad y Logotipo</TituloPanel>
          <div className="flex gap-2">
            <Input value={nombreApp} onChange={(e) => setNombreApp(e.target.value)} />
            <Button
              type="button"
              onClick={() => {
                acciones.nombreApp(nombreApp);
                toast.success("Guardado");
              }}
            >
              Guardar
            </Button>
          </div>

          <Label className="text-xs">
            Teléfono Central / Auxilio SOS (App Pasajero y Publicidad)
          </Label>
          <div className="flex gap-2">
            <Input
              placeholder="Ej. 099 123 4567"
              value={telCentral}
              onChange={(e) => setTelCentral(e.target.value)}
            />
            <Button
              type="button"
              onClick={() => {
                acciones.telefonoCentral(telCentral);
                toast.success("Teléfono de Central guardado");
              }}
            >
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
              <Button
                key={t}
                type="button"
                size="sm"
                variant={estado.tema === t ? "default" : "outline"}
                onClick={() => acciones.tema(t)}
              >
                {t}
              </Button>
            ))}
            {(["calles", "oscuro", "satelite"] as EstiloMapa).map((m) => (
              <Button
                key={m}
                type="button"
                size="sm"
                variant={estado.estiloMapa === m ? "default" : "outline"}
                onClick={() => acciones.estiloMapa(m)}
              >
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
          <Input
            placeholder="Nombre de la ruta"
            value={nombreRuta}
            onChange={(e) => setNombreRuta(e.target.value)}
          />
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
          <div
            key={r.id}
            className="flex items-center justify-between rounded border px-3 py-2 text-xs"
          >
            <span className="font-semibold">{r.nombre}</span>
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
    </div>
  );
}
