import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Camera,
  Car,
  CheckCircle2,
  Clock,
  KeyRound,
  LogOut,
  MapPin,
  Navigation,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDespacho } from "@/lib/dispatch/store";
import { CENTRO_GUAYAQUIL, type Modalidad, type Unidad } from "@/lib/dispatch/types";

import { Foto, ModalidadBadge, Selector } from "./comunes";

function MiniMapaAcercamiento({ unidad }: { unidad: Unidad }) {
  const contenedor = useRef<HTMLDivElement>(null);
  const marcadorRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    const el = contenedor.current;
    if (!el) return;
    const mapa = L.map(el, {
      center: [unidad.lat || CENTRO_GUAYAQUIL[0], unidad.lng || CENTRO_GUAYAQUIL[1]],
      zoom: 15,
      zoomControl: false,
      attributionControl: false,
    });
    L.tileLayer(["https://tile.", "openstreetmap.org/", "{z}/{x}/{y}.png"].join(""), {
      maxZoom: 19,
    }).addTo(mapa);

    const elIcono = document.createElement("div");
    elIcono.className = "marcador marcador--taxi";
    elIcono.textContent = unidad.alias;
    const icono = L.divIcon({ html: elIcono, className: "", iconSize: L.point(42, 26), iconAnchor: L.point(21, 13) });

    marcadorRef.current = L.marker([unidad.lat, unidad.lng], { icon: icono }).addTo(mapa);

    const obs = new ResizeObserver(() => mapa.invalidateSize());
    obs.observe(el);
    return () => {
      obs.disconnect();
      marcadorRef.current = null;
      mapa.remove();
    };
  }, [unidad.id, unidad.alias]);

  useEffect(() => {
    marcadorRef.current?.setLatLng([unidad.lat, unidad.lng]);
  }, [unidad.lat, unidad.lng]);

  return (
    <div
      ref={contenedor}
      className="h-40 w-full overflow-hidden rounded-lg border"
      aria-label="Ubicación en vivo de la unidad asignada"
    />
  );
}
function leerImagen(ev: React.ChangeEvent<HTMLInputElement>, onListo: (url: string) => void) {
    const archivo = ev.target.files?.[0];
    if (!archivo) return;
    if (archivo.size > 2_000_000) {
      toast.error("La imagen debe pesar menos de 2 MB");
      return;
    }
    const lector = new FileReader();
    lector.onload = () => {
      if (typeof lector.result === "string") onListo(lector.result);
    };
    lector.readAsDataURL(archivo);
  }
  
  function PantallaAccesoPasajero() {
    const { estado, acciones } = useDespacho();
    const [modo, setModo] = useState<"ingresar" | "registro">("ingresar");
    const [cedulaLogin, setCedulaLogin] = useState("");
  
    // Formulario de registro con referido
    const [nombre, setNombre] = useState("");
    const [cedula, setCedula] = useState("");
    const [telefono, setTelefono] = useState("");
    const [correo, setCorreo] = useState("");
    const [direccion, setDireccion] = useState("");
    const [codigoReferido, setCodigoReferido] = useState("");
    const [foto, setFoto] = useState<string | null>(null);
    const [copiaCedula, setCopiaCedula] = useState<string | null>(null);
  
    const ingresar = (ev: React.FormEvent) => {
      ev.preventDefault();
      const q = cedulaLogin.trim();
      const encontrado = estado.clientes.find(
        (c) => c.cedula === q || c.codigoUsuario === q,
      );
      if (!encontrado) {
        toast.error("No encontramos ese número de cédula o código. Si eres nuevo, regístrate con tu código de referido.");
        return;
      }
      acciones.sesion({ pasajeroId: encontrado.id });
      toast.success(`Bienvenido, ${encontrado.nombre}`);
    };
  
    const registrar = (ev: React.FormEvent) => {
      ev.preventDefault();
      if (!foto) {
        toast.error("Debes subir una foto clara de tu rostro (selfie)");
        return;
      }
      const r = acciones.registrarPasajeroApp({
        nombre,
        cedula,
        telefono,
        correo,
        direccion,
        codigoReferido,
        foto,
        copiaCedula,
      });
      if (!r.ok) {
        toast.error(r.error ?? "No se pudo completar el registro");
        return;
      }
      toast.success(`Registro enviado. Tu código único de usuario es #${r.cliente?.codigoUsuario}`);
    };
  
    return (
      <div className="mx-auto w-full max-w-md space-y-4 rounded-2xl border bg-card p-5 shadow-lg">
        <div className="flex items-center gap-3">
          <img
            src={estado.logoSistema || "/favicon.svg"}
            alt="Logo"
            className="size-11 rounded-xl border bg-background p-1 object-contain"
          />
          <div>
            <h1 className="font-display text-2xl font-bold uppercase tracking-wide">
              {estado.nombreApp} · Pasajero
            </h1>
            <p className="text-xs text-muted-foreground">
              Transporte seguro en Guayaquil y Durán
            </p>
          </div>
        </div>
  
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
          <button
            type="button"
            onClick={() => setModo("ingresar")}
            className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
              modo === "ingresar" ? "bg-background shadow-sm" : "text-muted-foreground"
            }`}
          >
            Ya tengo cuenta
          </button>
          <button
            type="button"
            onClick={() => setModo("registro")}
            className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
              modo === "registro" ? "bg-background shadow-sm" : "text-muted-foreground"
            }`}
          >
            Registrarme (Con Referido)
          </button>
        </div>
  
        {modo === "ingresar" ? (
          <form onSubmit={ingresar} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="pas-login">Número de Cédula o Código de Usuario</Label>
              <Input
                id="pas-login"
                value={cedulaLogin}
                placeholder="Ej. 0967890123 o 0025"
                required
                onChange={(e) => setCedulaLogin(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full">
              Ingresar a mi cuenta
            </Button>
            <p className="text-center text-[11px] text-muted-foreground">
              Prueba rápida: ingresa con cédula <strong>0967890123</strong> o código <strong>0025</strong>
            </p>
          </form>
        ) : (
          <form onSubmit={registrar} className="space-y-3">
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-2.5">
              <Label htmlFor="pas-ref" className="text-xs font-bold text-primary">
                Código de Referido (Obligatorio) *
              </Label>
              <Input
                id="pas-ref"
                value={codigoReferido}
                placeholder="Ej. 0025"
                required
                className="mt-1 font-mono font-bold"
                onChange={(e) => setCodigoReferido(e.target.value)}
              />
            </div>
  
            <div className="space-y-1">
              <Label htmlFor="pas-nombre">Nombres y Apellidos *</Label>
              <Input id="pas-nombre" value={nombre} required onChange={(e) => setNombre(e.target.value)} />
            </div>
  
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="pas-cedula">Cédula *</Label>
                <Input
                  id="pas-cedula"
                  value={cedula}
                  maxLength={10}
                  required
                  onChange={(e) => setCedula(e.target.value.replace(/\D/g, ""))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="pas-tel">Celular / WhatsApp *</Label>
                <Input
                  id="pas-tel"
                  value={telefono}
                  maxLength={10}
                  required
                  onChange={(e) => setTelefono(e.target.value.replace(/\D/g, ""))}
                />
              </div>
            </div>
  
            <div className="space-y-1">
              <Label htmlFor="pas-dir">Sector / Dirección habitual *</Label>
              <Input
                id="pas-dir"
                value={direccion}
                placeholder="Ej. Alborada 6ta Etapa, Guayaquil"
                required
                onChange={(e) => setDireccion(e.target.value)}
              />
            </div>
  
            <div className="space-y-1">
              <Label htmlFor="pas-correo">Correo electrónico</Label>
              <Input
                id="pas-correo"
                type="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
              />
            </div>
  
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="space-y-1">
                <Label htmlFor="pas-foto" className="flex items-center gap-1 text-xs">
                  <Camera className="size-3.5" /> Foto de rostro (Selfie) *
                </Label>
                <Input
                  id="pas-foto"
                  type="file"
                  accept="image/*"
                  capture="user"
                  className="text-xs"
                  onChange={(e) => leerImagen(e, setFoto)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="pas-doc" className="text-xs">
                  Copia de cédula (opcional)
                </Label>
                <Input
                  id="pas-doc"
                  type="file"
                  accept="image/*"
                  className="text-xs"
                  onChange={(e) => leerImagen(e, setCopiaCedula)}
                />
              </div>
            </div>
  
            <Button type="submit" className="w-full">
              <UserPlus className="mr-1.5 size-4" /> Enviar Registro para Verificación
            </Button>
          </form>
        )}
      </div>
    );
  }
  export function PasajeroView() {
    const { estado, acciones } = useDespacho();
    const pasajero = estado.clientes.find((c) => c.id === estado.sesion.pasajeroId);
  
    const [origen, setOrigen] = useState("");
    const [destino, setDestino] = useState("");
    const [modalidad, setModalidad] = useState<Modalidad>("taxi");
    const [gpsDetectado, setGpsDetectado] = useState<string | null>(null);
  
    if (!pasajero) {
      return (
        <main className="flex min-h-0 flex-1 items-start justify-center overflow-y-auto bg-muted/30 p-4 md:items-center">
          <PantallaAccesoPasajero />
        </main>
      );
    }
  
    const solicitudActiva = estado.solicitudes.find(
      (s) => s.pasajeroId === pasajero.id && s.estado !== "finalizada",
    );
    const unidadAsignada = solicitudActiva?.unidadId
      ? estado.unidades.find((u) => u.id === solicitudActiva.unidadId)
      : estado.unidades.find((u) => u.pasajeroId === pasajero.id && u.carrera);
    const conductorAsignado = unidadAsignada
      ? estado.conductores.find((c) => c.id === unidadAsignada.conductorId)
      : undefined;
  
    const detectarUbicacion = () => {
      if (!("geolocation" in navigator)) {
        toast.error("Tu dispositivo no soporta GPS");
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = `GPS (${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)})`;
          setGpsDetectado(coords);
          if (!origen.trim()) setOrigen(coords);
          toast.success("Ubicación GPS actual capturada");
        },
        () => toast.error("No se pudo obtener el GPS; escribe tu referencia manualmente"),
        { enableHighAccuracy: true, timeout: 8000 },
      );
    };
  
    const solicitarServicio = (ev: React.FormEvent) => {
      ev.preventDefault();
      const origenFinal = origen.trim() || gpsDetectado || pasajero.direccion;
      const r = acciones.crearSolicitud({
        pasajeroId: pasajero.id,
        origen: origenFinal,
        destino: destino.trim() || "Por confirmar al conductor",
        modalidad,
      });
      if (!r.ok) {
        toast.error(r.error ?? "No se pudo enviar la solicitud");
        return;
      }
      toast.success("Solicitud enviada a Central. En breve recibirás tu unidad asignada.");
      setOrigen("");
      setDestino("");
    };
  
    return (
      <main className="flex min-h-0 flex-1 items-start justify-center overflow-y-auto bg-muted/30 p-4">
        <div className="w-full max-w-md space-y-4">
          <div className="flex items-center justify-between gap-3 rounded-2xl border bg-card p-4 shadow-sm">
            <div className="flex min-w-0 items-center gap-3">
              <Foto src={pasajero.foto} nombre={pasajero.nombre} className="size-12 shrink-0" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{pasajero.nombre}</p>
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="rounded bg-primary/10 px-1.5 py-0.5 font-mono font-bold text-primary">
                    Código #{pasajero.codigoUsuario}
                  </span>
                  <span className="text-muted-foreground">Ref: #{pasajero.codigoReferido}</span>
                </div>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => acciones.sesion({ pasajeroId: null })}
              title="Salir"
            >
              <LogOut className="size-4" />
            </Button>
          </div>
  
          {pasajero.verificacion !== "verificado" ? (
            <div className="space-y-2 rounded-2xl border-2 border-amber-500/40 bg-card p-5 text-center shadow-sm">
              <ShieldAlert className="mx-auto size-10 text-amber-500" />
              <h2 className="font-display text-lg font-bold uppercase">
                Cuenta {pasajero.verificacion === "pendiente" ? "Pendiente de Verificación" : "Rechazada"}
              </h2>
              <p className="text-xs text-muted-foreground">
                Tu ficha con foto y código de referido <strong>#{pasajero.codigoReferido}</strong> fue enviada a Central y Administración. Apenas aprueben tu identidad podrás solicitar unidades.
              </p>
              <div className="rounded-lg bg-muted p-2.5 text-xs">
                Tu código único asignado para referir amigos es:{" "}
                <strong className="font-mono text-sm text-primary">#{pasajero.codigoUsuario}</strong>
              </div>
            </div>
          ) : unidadAsignada ? (
            <div className="space-y-3 rounded-2xl border-2 border-primary bg-card p-4 shadow-md">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-primary">
                <ShieldCheck className="size-4" /> Unidad Asignada · Seguridad Verificada
              </span>
              <ModalidadBadge modalidad={solicitudActiva?.modalidad ?? unidadAsignada.modalidad} />
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-xl border bg-background p-2.5">
              <div className="flex items-center gap-2">
                <Foto
                  src={unidadAsignada.foto}
                  nombre={unidadAsignada.alias}
                  className="size-12 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase text-muted-foreground">Placa / Alias</p>
                  <p className="truncate font-mono text-sm font-bold">{unidadAsignada.placa}</p>
                  <p className="text-xs font-semibold text-primary">Alias {unidadAsignada.alias}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Foto
                  src={conductorAsignado?.foto ?? null}
                  nombre={conductorAsignado?.nombre ?? "SC"}
                  className="size-12 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase text-muted-foreground">Conductor</p>
                  <p className="truncate text-xs font-bold">
                    {conductorAsignado?.nombre ?? "Asignado"}
                  </p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    {unidadAsignada.marca} {unidadAsignada.color}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-dashed border-primary bg-primary/10 px-4 py-2.5">
              <div>
                <p className="flex items-center gap-1 text-[11px] font-bold uppercase text-primary">
                  <KeyRound className="size-3.5" /> Tu PIN de Abordaje
                </p>
                <p className="text-[11px] text-muted-foreground">Díselo al conductor al subir</p>
              </div>
              <span className="font-mono text-2xl font-black tracking-[0.25em] text-primary">
                {unidadAsignada.pinAbordaje ?? "----"}
              </span>
            </div>

            {unidadAsignada.carrera === "abordo" ? (
              <div className="flex items-center justify-center gap-2 rounded-xl bg-success/15 p-3 text-sm font-bold text-success">
                <CheckCircle2 className="size-5" /> Abordaje confirmado · Viaje en curso
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1 font-semibold text-muted-foreground">
                    <Clock className="size-3.5 text-primary" /> Tiempo estimado de llegada:
                  </span>
                  <span className="rounded-full bg-primary px-2.5 py-0.5 font-bold text-primary-foreground">
                    ~{solicitudActiva?.etaMinutos ?? 4} min
                  </span>
                </div>
                <MiniMapaAcercamiento unidad={unidadAsignada} />
              </div>
            )}
          </div>
        ) : solicitudActiva?.estado === "pendiente" ? (
          <div className="space-y-2 rounded-2xl border bg-card p-5 text-center shadow-sm">
            <Car className="mx-auto size-10 animate-pulse text-primary" />
            <h2 className="font-display text-lg font-bold uppercase">Buscando Unidad Cercana</h2>
            <p className="text-xs text-muted-foreground">
              Central ya recibió tu solicitud ({solicitudActiva.modalidad.toUpperCase()}) desde{" "}
              <strong>{solicitudActiva.origen}</strong>. En segundos verás aquí la foto del
              vehículo, conductor y tu PIN.
            </p>
          </div>
        ) : (
          <form
            onSubmit={solicitarServicio}
            className="space-y-3 rounded-2xl border bg-card p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold uppercase tracking-wide">
                Solicitar Unidad
              </h2>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={detectarUbicacion}
              >
                <Navigation className="mr-1 size-3.5 text-primary" /> Usar mi GPS
              </Button>
            </div>

            <div className="space-y-1">
              <Label htmlFor="sol-origen" className="text-xs">
                Punto de recogida / Referencia
              </Label>
              <div className="relative">
                <MapPin className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                <Input
                  id="sol-origen"
                  className="pl-8"
                  value={origen}
                  placeholder={pasajero.direccion || "Ej. Av. 9 de Octubre y Boyacá"}
                  onChange={(e) => setOrigen(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="sol-destino" className="text-xs">
                Destino (opcional)
              </Label>
              <Input
                id="sol-destino"
                value={destino}
                placeholder="Ej. Terminal Terrestre / Durán"
                onChange={(e) => setDestino(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="sol-mod" className="text-xs">
                Tipo de servicio
              </Label>
              <Selector
                id="sol-mod"
                value={modalidad}
                onChange={(e) => setModalidad(e.target.value as Modalidad)}
              >
                <option value="taxi">Taxi (Puerta a puerta · PIN)</option>
                <option value="ruta">Ruta (Recorrido · PIN + Voz Zello)</option>
              </Selector>
            </div>

            <Button type="submit" className="w-full">
              Pedir Unidad a Central
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}