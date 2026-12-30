import {
  AlertCircle,
  Car,
  Check,
  ChevronRight,
  Download,
  History,
  Home,
  KeyRound,
  LogOut,
  MapPin,
  Moon,
  Navigation,
  PhoneCall,
  RefreshCw,
  Settings,
  Share2,
  ShieldCheck,
  Smartphone,
  Star,
  Sun,
  UserPlus,
  WifiOff,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDespacho } from "@/lib/dispatch/store";
import { CENTRO_GUAYAQUIL, type Modalidad } from "@/lib/dispatch/types";
import { MapaSeguimientoPasajero } from "./MapaSeguimientoPasajero";

const STORAGE_PASAJERO = "alianza46_pasajero_id";
const STORAGE_TEL_CENTRAL = "sigo_telefono_central_v1";

export function PasajeroView() {
  const { estado, acciones, tickets } = useDespacho();
  const pasajeroActivo = estado.clientes.find((c) => c.id === estado.sesion.pasajeroId) ?? null;
  const [tab, setTab] = useState<"nuevo" | "recuperar" | "ingresar">("nuevo");
  const [navInferior, setNavInferior] = useState<"inicio" | "viajes" | "soporte" | "ajustes">("inicio");
  const [verDetalles, setVerDetalles] = useState(false);
  const [tema, setTema] = useState<"oscuro" | "claro">(() => {
    if (typeof window === "undefined") return "oscuro";
    return window.localStorage.getItem("sigo_tema_pasajero_v1") === "claro" ? "claro" : "oscuro";
  });
  const esOscuro = tema === "oscuro";
  const cambiarTema = () => {
  const [gpsApagado, setGpsApagado] = useState(false);
  const [comunicado, setComunicado] = useState<{
    id: string;
    titulo: string;
    texto: string;
    videoUrl?: string;
  } | null>(() => {
  const [estrellasSel, setEstrellasSel] = useState<number>(5);
  const [comentarioCalif, setComentarioCalif] = useState("");
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem("sigo_comunicado_pasajeros_v1");
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const leidoId = window.localStorage.getItem("sigo_comunicado_leido_id");
      return leidoId === parsed.id ? null : parsed;
    } catch {
      return null;
    }
  });

  const verificarGpsPasajero = () => {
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
  }, []);
    const siguiente = esOscuro ? "claro" : "oscuro";
    setTema(siguiente);
    window.localStorage.setItem("sigo_tema_pasajero_v1", siguiente);
  };
  const [nombre, setNombre] = useState("");
  const [cedula, setCedula] = useState("");
  const [telefono, setTelefono] = useState("");
  const [correo, setCorreo] = useState("");
  const [direccion, setDireccion] = useState("");
  const [codigoReferido, setCodigoReferido] = useState("");
  const [foto, setFoto] = useState<string | null>(null);
  const [copiaCedula, setCopiaCedula] = useState<string | null>(null);

  const [recCedula, setRecCedula] = useState("");
  const [recCodigo, setRecCodigo] = useState("");
  const [recTelefono, setRecTelefono] = useState("");
  const [recDireccion, setRecDireccion] = useState("");
  const [loginCedula, setLoginCedula] = useState("");

  const [origen, setOrigen] = useState("");
  const [destino, setDestino] = useState("");
  const [modalidad, setModalidad] = useState<Modalidad>("taxi");
  const [posPasajero, setPosPasajero] = useState<[number, number]>(CENTRO_GUAYAQUIL);

  const telNube = (estado as unknown as Record<string, unknown>).telefonoCentral;
  const telefonoCentral =
    (typeof telNube === "string" && telNube.trim()
      ? telNube.trim()
      : typeof window !== "undefined"
        ? localStorage.getItem(STORAGE_TEL_CENTRAL)
        : null) || "099 000 0000";
  const telefonoHref = `tel:${telefonoCentral.replace(/\s+/g, "")}`;

  useEffect(() => {
    if (!estado.sesion.pasajeroId) {
      const guardado = window.localStorage.getItem(STORAGE_PASAJERO);
      if (guardado && estado.clientes.some((c) => c.id === guardado)) {
        acciones.sesion({ pasajeroId: guardado });
      }
    }
  }, [estado.clientes, estado.sesion.pasajeroId, acciones]);

  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (p) => setPosPasajero([p.coords.latitude, p.coords.longitude]),
      () => {},
    );
  }, []);

  const leerArchivo = (file: File | undefined, setter: (v: string) => void) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setter(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleRegistro = () => {
    if (!nombre.trim() || !cedula.trim() || !telefono.trim() || !codigoReferido.trim()) {
      return toast.error("Completa todos los campos obligatorios y el código de volante/referido.");
    }
    if (!foto || !copiaCedula) return toast.error("Debes subir tu selfie y foto de cédula.");
    const res = acciones.registrarPasajeroApp(
      { nombre, cedula, telefono, correo, direccion, codigoReferido, foto, copiaCedula },
      tickets,
    );
    if (!res.ok || !res.cliente) return toast.error(res.error ?? "No se pudo registrar");
    window.localStorage.setItem(STORAGE_PASAJERO, res.cliente.id);
    toast.success(`¡Registro exitoso! Tu código familiar es ${res.cliente.codigoUsuario}`);
  };

  const handleRecuperar = () => {
    if (!recCedula.trim() || !recCodigo.trim() || !recTelefono.trim()) {
      return toast.error("Ingresa cédula, código personal y nuevo celular.");
    }
    const res = acciones.recuperarCuentaPasajero({
      cedula: recCedula,
      codigoUsuario: recCodigo,
      nuevoTelefono: recTelefono,
      nuevaDireccion: recDireccion,
    });
    if (!res.ok || !res.cliente) return toast.error(res.error ?? "No se pudo recuperar");
    window.localStorage.setItem(STORAGE_PASAJERO, res.cliente.id);
    toast.success("Cuenta recuperada y número actualizado.");
  };
    if (!pasajeroActivo) {
    return (
      <div className="flex-1 overflow-y-auto bg-[#070d19] p-4 text-slate-100">
        <div className="mx-auto max-w-md space-y-4">
          <div className="flex items-center justify-between rounded-2xl border border-amber-400/30 bg-[#0d1626] p-4 shadow-lg">
            <div className="flex items-center gap-3">
              <img
                src={estado.logoSistema || "/logo-sigo.png"}
                alt={estado.nombreApp}
                className="size-12 rounded-xl border border-slate-700/60 bg-white/5 object-contain p-0.5"
              />
              <div>
                <h1 className="font-display text-xl font-black uppercase tracking-wider text-amber-400">
                  SIGO ALIANZA 46
                </h1>
                <p className="text-xs text-slate-400">Registro Seguro y Solicitud de Unidades</p>
              </div>
            </div>
            <span className="inline-flex h-5 w-7 flex-col overflow-hidden rounded border border-slate-700 shadow-xs">
              <span className="h-1/2 bg-amber-400" />
              <span className="h-1/4 bg-blue-700" />
              <span className="h-1/4 bg-red-600" />
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-800 bg-[#0d1626] p-1 text-xs">
            <button
              type="button"
              onClick={() => setTab("nuevo")}
              className={`rounded-lg py-2 font-bold transition-all ${
                tab === "nuevo" ? "bg-amber-400 text-slate-950 shadow" : "text-slate-400 hover:text-white"
              }`}
            >
              Soy Nuevo
            </button>
            <button
              type="button"
              onClick={() => setTab("recuperar")}
              className={`rounded-lg py-2 font-bold transition-all ${
                tab === "recuperar" ? "bg-amber-400 text-slate-950 shadow" : "text-slate-400 hover:text-white"
              }`}
            >
              Cambié Celular
            </button>
            <button
              type="button"
              onClick={() => setTab("ingresar")}
              className={`rounded-lg py-2 font-bold transition-all ${
                tab === "ingresar" ? "bg-amber-400 text-slate-950 shadow" : "text-slate-400 hover:text-white"
              }`}
            >
              Ingresar
            </button>
          </div>

          {tab === "nuevo" ? (
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-[#0d1626] p-4 shadow-lg">
              <div className="flex items-center gap-2 text-amber-400">
                <UserPlus className="size-4" />
                <h2 className="font-bold">Registro con Volante o Referido</h2>
              </div>
              <div className="space-y-1">
                <Label className="text-slate-300">Código Único de Volante o Referido *</Label>
                <Input
                  placeholder="Ej. TR-4829A o 0025"
                  value={codigoReferido}
                  onChange={(e) => setCodigoReferido(e.target.value.toUpperCase())}
                  className="border-slate-700 bg-[#070d19] font-mono text-white"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-slate-300">Nombre y Apellido *</Label>
                <Input
                  placeholder="Nombre completo"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="border-slate-700 bg-[#070d19] text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-slate-300">Cédula *</Label>
                  <Input
                    placeholder="09XXXXXXXX"
                    value={cedula}
                    onChange={(e) => setCedula(e.target.value)}
                    className="border-slate-700 bg-[#070d19] text-white"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-slate-300">Celular *</Label>
                  <Input
                    placeholder="09XXXXXXXX"
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    className="border-slate-700 bg-[#070d19] text-white"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-slate-300">Dirección (Opcional)</Label>
                <Input
                  placeholder="Sector, mz, villa"
                  value={direccion}
                  onChange={(e) => setDireccion(e.target.value)}
                  className="border-slate-700 bg-[#070d19] text-white"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-slate-300">Correo (Opcional)</Label>
                <Input
                  type="email"
                  placeholder="correo@ejemplo.com"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  className="border-slate-700 bg-[#070d19] text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="space-y-1">
                  <Label className="text-xs text-slate-300">Selfie *</Label>
                  <Input
                    type="file"
                    accept="image/*"
                    capture="user"
                    onChange={(e) => leerArchivo(e.target.files?.[0], setFoto)}
                    className="border-slate-700 bg-[#070d19] text-xs text-white"
                  />
                  {foto ? <span className="text-[11px] font-semibold text-emerald-400">Lista ✓</span> : null}
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-slate-300">Cédula *</Label>
                  <Input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(e) => leerArchivo(e.target.files?.[0], setCopiaCedula)}
                    className="border-slate-700 bg-[#070d19] text-xs text-white"
                  />
                  {copiaCedula ? <span className="text-[11px] font-semibold text-emerald-400">Lista ✓</span> : null}
                </div>
              </div>
              <Button
                type="button"
                className="w-full rounded-xl bg-amber-400 py-5 font-extrabold text-slate-950 shadow-md hover:bg-amber-300"
                onClick={handleRegistro}
              >
                Completar Registro y Desbloquear App
              </Button>
            </div>
          ) : null}

          {tab === "recuperar" ? (
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-[#0d1626] p-4 shadow-lg">
              <div className="flex items-center gap-2 text-amber-400">
                <Smartphone className="size-4" />
                <h2 className="font-bold">Recuperar Cuenta (Cambio/Robo Celular)</h2>
              </div>
              <div className="space-y-1">
                <Label className="text-slate-300">Cédula *</Label>
                <Input
                  placeholder="09XXXXXXXX"
                  value={recCedula}
                  onChange={(e) => setRecCedula(e.target.value)}
                  className="border-slate-700 bg-[#070d19] text-white"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-slate-300">Código Personal de Referido *</Label>
                <Input
                  placeholder="Ej. 0026"
                  value={recCodigo}
                  onChange={(e) => setRecCodigo(e.target.value.toUpperCase())}
                  className="border-slate-700 bg-[#070d19] font-mono text-white"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-slate-300">Nuevo Celular *</Label>
                <Input
                  placeholder="09XXXXXXXX"
                  value={recTelefono}
                  onChange={(e) => setRecTelefono(e.target.value)}
                  className="border-slate-700 bg-[#070d19] text-white"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-slate-300">Nueva Dirección (Opcional)</Label>
                <Input
                  placeholder="Dejar vacío para mantener"
                  value={recDireccion}
                  onChange={(e) => setRecDireccion(e.target.value)}
                  className="border-slate-700 bg-[#070d19] text-white"
                />
              </div>
              <Button
                type="button"
                className="w-full rounded-xl bg-amber-400 py-5 font-extrabold text-slate-950 hover:bg-amber-300"
                onClick={handleRecuperar}
              >
                <RefreshCw className="mr-2 size-4" /> Actualizar Número y Entrar
              </Button>
            </div>
          ) : null}

          {tab === "ingresar" ? (
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-[#0d1626] p-4 shadow-lg">
              <h2 className="font-bold text-white">Ingresar con mi Cédula</h2>
              <Input
                placeholder="09XXXXXXXX"
                value={loginCedula}
                onChange={(e) => setLoginCedula(e.target.value)}
                className="border-slate-700 bg-[#070d19] text-white"
              />
              <Button
                type="button"
                className="w-full rounded-xl bg-amber-400 py-5 font-extrabold text-slate-950 hover:bg-amber-300"
                onClick={() => {
                  const c = estado.clientes.find((x) => x.cedula.trim() === loginCedula.trim());
                  if (!c) return toast.error("Cédula no encontrada.");
                  acciones.sesion({ pasajeroId: c.id });
                  window.localStorage.setItem(STORAGE_PASAJERO, c.id);
                }}
              >
                Entrar
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    );
  }
   const solActiva = estado.solicitudes.find(
  
    (s) => s.pasajeroId === pasajeroActivo.id && s.estado !== "finalizada",
  );
  const solPorCalificar = [...estado.solicitudes]
    .reverse()
    .find(
      (s) =>
        s.pasajeroId === pasajeroActivo.id &&
        s.estado === "finalizada" &&
        !s.calificacion,
    );
  const historialViajes = estado.solicitudes.filter((s) => s.pasajeroId === pasajeroActivo.id);
  const unidad = solActiva?.unidadId
    ? estado.unidades.find((u) => u.id === solActiva.unidadId)
    : estado.unidades.find((u) => u.pasajeroId === pasajeroActivo.id);
  const conductor = unidad?.conductorId
    ? estado.conductores.find((c) => c.id === unidad.conductorId)
    : null;
  const pinMostrado = unidad?.pinAbordaje ?? solActiva?.pinAbordaje ?? "";
  const pinEspaciado = pinMostrado ? pinMostrado.split("").join(" ") : "";

  const compartirViajeWhatsapp = () => {
    const texto = encodeURIComponent(
      `Viaje Seguro SIGO Alianza 46\nUnidad: ${unidad?.alias ?? "Asignada"} (${unidad?.placa ?? "—"})\nConductor: ${conductor?.nombre ?? "En ruta"}\nPIN de abordaje: ${pinMostrado}`,
    );
    window.open(`https://wa.me{texto}`, "_blank", "noopener,noreferrer");
  };

   return (
    <div
      className={`flex min-h-0 flex-1 flex-col transition-colors ${
        esOscuro ? "bg-[#070d19] text-slate-100" : "bg-slate-100 text-slate-900"
      }`}
    >
      <header
        className={`flex items-center justify-between border-b px-4 py-2.5 shadow-md ${
          esOscuro
            ? "border-amber-400/35 bg-[#0b1322]"
            : "border-slate-300 bg-white"
        }`}
      >
        <div className="flex items-center gap-3">
          <img
            src={estado.logoSistema || "/logo-sigo.png"}
            alt="SIGO Alianza 46"
            className="size-10 rounded-lg border border-slate-700/70 bg-white object-contain p-0.5"
          />
          <h1 className="font-display text-xl font-black tracking-wider text-amber-500">
            SIGO ALIANZA 46
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={cambiarTema}
            title={esOscuro ? "Cambiar a Modo Claro (Día)" : "Cambiar a Modo Oscuro (Noche)"}
            className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold transition-colors ${
              esOscuro
                ? "border-slate-700 bg-slate-800 text-amber-300 hover:bg-slate-700"
                : "border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200"
            }`}
          >
            {esOscuro ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
            <span>{esOscuro ? "Día" : "Noche"}</span>
          </button>
          <span
            aria-label="Ecuador"
            className="inline-flex h-4 w-6 flex-col overflow-hidden rounded-xs border border-slate-700 shadow-xs"
          >
            <span className="h-1/2 bg-amber-400" />
            <span className="h-1/4 bg-blue-700" />
            <span className="h-1/4 bg-red-600" />
          </span>
        </div>
      </header>
      {gpsApagado ? (
        <div
          role="alert"
          className="mx-3 mt-2 flex items-center justify-between gap-2 rounded-2xl border-2 border-red-400 bg-red-600 px-3 py-2 text-white shadow-lg"
        >
          <div className="flex items-center gap-2 text-xs">
            <WifiOff className="size-5 shrink-0 animate-pulse" />
            <div>
              <p className="font-black uppercase">Ubicación GPS desactivada</p>
              <p className="text-[11px] text-red-100">Activa el GPS para que la unidad te ubique</p>
            </div>
          </div>
          <button
            type="button"
            onClick={verificarGpsPasajero}
            className="shrink-0 rounded-xl bg-white px-2.5 py-1.5 text-[11px] font-black text-red-700 shadow active:scale-95"
          >
            Activar
          </button>
        </div>
      ) : null}
     {comunicado ? (
        <div className="mx-3 mt-2 space-y-2 rounded-2xl border border-amber-400/70 bg-amber-500/15 px-3.5 py-2.5 text-xs shadow">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-0.5">
              <p className="font-black uppercase tracking-wide text-amber-500">
                📢 {comunicado.titulo}
              </p>
              <p className="leading-snug opacity-90">{comunicado.texto}</p>
            </div>
            <button
              type="button"
              aria-label="Cerrar comunicado"
              onClick={() => {
                window.localStorage.setItem("sigo_comunicado_leido_id", comunicado.id);
                setComunicado(null);
              }}
              className="shrink-0 rounded-lg p-1 opacity-70 hover:opacity-100"
            >
              <X className="size-4" />
            </button>
          </div>

          {comunicado.videoUrl ? (
            (() => {
              const url = comunicado.videoUrl.trim();
              const ytMatch = url.match(
                /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
              );
              if (ytMatch?.[1]) {
                const ytBase = "https://youtube.com" + "/embed/";
                return (
                  <div className="overflow-hidden rounded-xl border border-amber-400/40 bg-black">
                    <iframe
                      title={comunicado.titulo}
                      src={ytBase + ytMatch[1] + "?rel=0"}
                      className="aspect-video w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                );
              }
              if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) {
                return (
                  <video
                    src={url}
                    controls
                    playsInline
                    className="max-h-48 w-full rounded-xl border border-amber-400/40 bg-black"
                  />
                );
              }
              return (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-[11px] font-black text-slate-950 shadow"
                >
                  ▶ Ver Video Informativo
                </a>
              );
            })()
          ) : null}
        </div>
      ) : null}
      <div className="flex-1 overflow-y-auto px-3.5 py-3">
        <div className="mx-auto max-w-md space-y-2.5">
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-800/90 bg-gradient-to-r from-[#101a2e] to-[#0c1424] p-3 shadow-md">
            <div className="flex min-w-0 items-center gap-3">
              {pasajeroActivo.foto ? (
                <img
                  src={pasajeroActivo.foto}
                  alt={pasajeroActivo.nombre}
                  className="size-14 shrink-0 rounded-full border-2 border-slate-400/70 object-cover shadow"
                />
              ) : (
                <div className="flex size-14 shrink-0 items-center justify-center rounded-full border-2 border-amber-400/60 bg-slate-800 text-lg font-extrabold text-amber-400">
                  {pasajeroActivo.nombre.slice(0, 1)}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-bold text-white">{pasajeroActivo.nombre}</p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="rounded-md bg-amber-400 px-2 py-0.5 font-mono text-xs font-black text-slate-950 shadow-xs">
                    Cód: {pasajeroActivo.codigoUsuario}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-xs">
                  <span className="font-medium text-slate-300">{pasajeroActivo.telefono}</span>
                  <span className="text-slate-400">
                    Comparte tu código{" "}
                    <strong className="font-mono text-amber-400">{pasajeroActivo.codigoUsuario}</strong>
                  </span>
                </div>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              title="Cerrar sesión"
              className="shrink-0 self-start text-slate-400 hover:bg-slate-800 hover:text-white"
              onClick={() => {
                window.localStorage.removeItem(STORAGE_PASAJERO);
                acciones.sesion({ pasajeroId: null });
              }}
            >
              <LogOut className="size-4" />
            </Button>
          </div>

          <a
            href="/Pasajero_Alianza46.apk"
            download="Pasajero_Alianza46.apk"
            className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0d1626] px-3 py-2 text-xs transition-colors hover:border-emerald-500/40 hover:bg-[#111d32]"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950">
                <Check className="size-3.5 stroke-[3]" />
              </span>
              <span className="truncate font-medium text-slate-200">
                Instalador Android (.APK) ·{" "}
                <strong className="font-semibold text-emerald-400">Descargar</strong>
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1 text-slate-400">
              <Download className="size-3.5 text-amber-400" />
              <ChevronRight className="size-4" />
            </div>
          </a>
          {navInferior === "viajes" ? (
            <div className="space-y-2.5 rounded-2xl border border-slate-800 bg-[#0d1626] p-4">
              <h2 className="text-sm font-bold uppercase tracking-wide text-amber-400">Mis Viajes</h2>
              {historialViajes.length === 0 ? (
                <p className="text-xs text-slate-400">Aún no tienes viajes registrados.</p>
              ) : (
                historialViajes.map((v) => (
                  <div key={v.id} className="rounded-xl border border-slate-800 bg-[#070d19] p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="border-amber-400/50 text-amber-300">
                        {v.estado.toUpperCase()}
                      </Badge>
                      <span className="text-slate-400">{v.hora}</span>
                    </div>
                    <p className="mt-1.5 text-slate-200"><strong>Origen:</strong> {v.origen}</p>
                    <p className="text-slate-200"><strong>Destino:</strong> {v.destino}</p>
                  </div>
                ))
              )}
            </div>
          ) : navInferior === "soporte" ? (
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-[#0d1626] p-4 text-xs">
              <h2 className="text-sm font-bold uppercase tracking-wide text-amber-400">
                Soporte y Central Alianza 46
              </h2>
              <p className="text-slate-300">
                Para objetos olvidados, reportes de servicio o emergencias, comunícate directamente con nuestra Central operativa:
              </p>
              <a
                href={telefonoHref}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 py-3 text-sm font-bold text-white shadow-md hover:bg-red-500"
              >
                <PhoneCall className="size-4" /> Llamar a Central ({telefonoCentral})
              </a>
            </div>
          ) : navInferior === "ajustes" ? (
            <div className="space-y-2 rounded-2xl border border-slate-800 bg-[#0d1626] p-4 text-xs">
              <h2 className="text-sm font-bold uppercase tracking-wide text-amber-400">Mis Datos</h2>
              <p className="text-slate-300"><strong>Titular:</strong> {pasajeroActivo.nombre}</p>
              <p className="text-slate-300"><strong>Cédula:</strong> {pasajeroActivo.cedula}</p>
              <p className="text-slate-300"><strong>Celular:</strong> {pasajeroActivo.telefono}</p>
              <p className="text-slate-300"><strong>Código Familiar:</strong> {pasajeroActivo.codigoUsuario}</p>
            </div>
            ) : solPorCalificar ? (
            <div className="space-y-3 rounded-2xl border-2 border-amber-400 bg-gradient-to-b from-amber-500/15 to-[#0d1626] p-4 shadow-lg">
              <div className="text-center">
                <p className="text-xs font-black uppercase tracking-wider text-amber-400">
                  Viaje Finalizado
                </p>
                <h2 className="mt-0.5 text-base font-extrabold text-white">
                  ¿Cómo estuvo tu servicio?
                </h2>
                <p className="text-xs text-slate-300">
                  {solPorCalificar.origen} → {solPorCalificar.destino}
                </p>
              </div>

              <div className="flex items-center justify-center gap-2 py-1">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    aria-label={`${num} estrellas`}
                    onClick={() => setEstrellasSel(num)}
                    className="rounded-xl p-1.5 transition-transform active:scale-90"
                  >
                    <Star
                      className={`size-9 ${
                        num <= estrellasSel
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-600"
                      }`}
                    />
                  </button>
                ))}
              </div>

              <Input
                placeholder="Comentario opcional sobre el conductor..."
                value={comentarioCalif}
                onChange={(e) => setComentarioCalif(e.target.value)}
                className="border-slate-700 bg-[#070d19] text-white"
              />

              <Button
                type="button"
                className="w-full rounded-xl bg-amber-400 py-5 font-extrabold text-slate-950 hover:bg-amber-300"
                onClick={() => {
                  acciones.calificarServicio(
                    solPorCalificar.id,
                    estrellasSel,
                    comentarioCalif,
                  );
                  setComentarioCalif("");
                  setEstrellasSel(5);
                  toast.success("¡Gracias por tu calificación!");
                }}
              >
                Enviar Calificación ({estrellasSel} ★)
              </Button>
            </div>
          ) : unidad ? (
              <>
              <div className="space-y-3 rounded-2xl border-2 border-emerald-500/75 bg-gradient-to-b from-[#0f2428] via-[#0c1a24] to-[#0a1320] p-3.5 shadow-[0_0_24px_-6px_rgba(16,185,129,0.35)]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-emerald-400">
                    <span className="flex size-5 items-center justify-center rounded-full bg-emerald-500 text-slate-950">
                      <Check className="size-3.5 stroke-[3]" />
                    </span>
                    <span className="text-xs font-extrabold uppercase tracking-wider">UNIDAD ASIGNADA</span>
                  </div>
                  <span className="rounded-full border border-emerald-400/80 bg-emerald-500/15 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                    {unidad.modalidad}
                  </span>
                </div>

                <div className="grid grid-cols-[1fr_118px] items-center gap-3 border-b border-slate-700/60 pb-3">
                  <div className="space-y-0.5 text-xs">
                    <p className="text-slate-300">
                      Unidad: <strong className="text-sm font-extrabold text-white">{unidad.alias || `Disco ${unidad.disco}`}</strong>
                    </p>
                    <p className="text-slate-300">
                      Placa: <strong className="font-mono font-bold text-white">{unidad.placa}</strong>
                    </p>
                    <p className="pt-1 text-slate-300">
                      Color:{" "}
                      <strong className="font-semibold text-white">
                        {unidad.color || "Amarillo"}
                        {unidad.marca || unidad.modelo ? ` (${[unidad.marca, unidad.modelo].filter(Boolean).join(" ")})` : ""}
                      </strong>
                    </p>
                  </div>
                  {unidad.foto ? (
                    <img src={unidad.foto} alt={`Unidad ${unidad.alias}`} className="h-20 w-full rounded-xl border border-slate-600/80 object-cover shadow-md" />
                  ) : (
                    <div className="flex h-20 w-full flex-col items-center justify-center rounded-xl border border-amber-400/40 bg-gradient-to-br from-amber-400/20 to-slate-900 text-amber-400">
                      <Car className="size-7" />
                      <span className="mt-1 font-mono text-[10px] font-extrabold text-white">{unidad.placa}</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-[1fr_82px] items-center gap-3">
                  <div className="space-y-1 text-xs">
                    <p className="text-slate-300">
                      Conductor: <strong className="text-sm font-extrabold text-white">{conductor?.nombre ?? "En ruta"}</strong>
                    </p>
                    {conductor ? (
                      <p className="inline-flex items-center gap-1 text-xs font-bold text-amber-400">
                        <Star className="size-3.5 fill-amber-400 text-amber-400" />
                        {conductor.calificacionTotal && conductor.calificacionTotal > 0
                          ? ((conductor.calificacionSuma ?? 0) / conductor.calificacionTotal).toFixed(1)
                          : "5.0"}{" "}
                        · {(conductor.viajesTaxi ?? 0) + (conductor.viajesRuta ?? 0)} servicios
                      </p>
                    ) : null}
                    <p className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                      <ShieldCheck className="size-3.5" /> Conductor verificado Alianza 46
                    </p>
                  </div>
                  {conductor?.foto ? (
                    <img src={conductor.foto} alt={conductor.nombre} className="h-18 w-full rounded-xl border border-slate-600/80 object-cover shadow-md" />
                  ) : (
                    <div className="flex h-18 w-full items-center justify-center rounded-xl border border-slate-700 bg-slate-800/90 text-xl font-black text-amber-400">
                      {(conductor?.nombre ?? "C").slice(0, 1)}
                    </div>
                  )}
                </div>

                {pinMostrado ? (
                  <div className="rounded-xl border border-amber-400/75 bg-gradient-to-b from-amber-500/20 to-amber-600/10 px-4 py-2.5 text-center shadow-inner">
                    <div className="flex items-center justify-center gap-1.5 text-amber-300">
                      <KeyRound className="size-3.5" />
                      <span className="text-[11px] font-extrabold uppercase tracking-widest">PIN DE ABORDAJE</span>
                    </div>
                    <p className="mt-0.5 font-mono text-3xl font-black tracking-[0.2em] text-white">{pinEspaciado}</p>
                  </div>
                ) : null}
                </div>
       <MapaSeguimientoPasajero
                unidadAlias={unidad.alias || `Disco ${unidad.disco}`}
                unidadPos={[unidad.lat, unidad.lng]}
                pasajeroPos={posPasajero}
                etaMinutos={solActiva?.etaMinutos ?? 4}
              />

              <a href={telefonoHref} className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-[#0d1626] px-3.5 py-2.5 shadow-md transition-colors hover:border-red-500/50">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white shadow">
                  <PhoneCall className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-white">Central de Auxilio / SOS: {telefonoCentral}</p>
                  <p className="text-xs text-slate-400">Llamar a Central</p>
                </div>
              </a>

              <Button type="button" onClick={() => setVerDetalles((v) => !v)} className="w-full rounded-xl bg-amber-400 py-5 text-base font-extrabold text-slate-950 shadow-lg hover:bg-amber-300">
                {verDetalles ? "Ocultar Detalles del Viaje" : "Ver Detalles del Viaje"}
              </Button>

              {verDetalles ? (
                <div className="space-y-2.5 rounded-2xl border border-amber-400/40 bg-[#0d1626] p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold uppercase text-amber-400">Resumen del Servicio</span>
                    <button type="button" onClick={() => setVerDetalles(false)} className="text-slate-400 hover:text-white"><X className="size-4" /></button>
                  </div>
                  <p className="flex items-start gap-1.5 text-slate-200"><MapPin className="mt-0.5 size-3.5 shrink-0 text-emerald-400" /><span><strong>Origen:</strong> {solActiva?.origen ?? "Ubicación GPS actual"}</span></p>
                  <p className="flex items-start gap-1.5 text-slate-200"><MapPin className="mt-0.5 size-3.5 shrink-0 text-red-400" /><span><strong>Destino:</strong> {solActiva?.destino ?? "Por confirmar"}</span></p>
                  <p className="text-slate-400"><strong>Hora:</strong> {solActiva?.hora ?? "En curso"} · <strong>ETA:</strong> {solActiva?.etaMinutos ?? 4} min</p>
                  <Button type="button" variant="outline" onClick={compartirViajeWhatsapp} className="w-full border-emerald-500/40 bg-emerald-500/10 font-bold text-emerald-300 hover:bg-emerald-500/20">
                    <Share2 className="mr-2 size-3.5" /> Compartir viaje por WhatsApp
                  </Button>
                </div>
              ) : null}
                      </>
          ) : solActiva ? (
            <div className="space-y-3 rounded-2xl border border-amber-400/40 bg-[#0d1626] p-4 text-xs">
              <div className="flex items-center gap-3">
                <AlertCircle className="size-5 shrink-0 text-amber-400" />
                <p className="text-slate-200">Solicitud en curso ({solActiva.modalidad.toUpperCase()}): <strong>{solActiva.origen}</strong> → <strong>{solActiva.destino}</strong>. Esperando asignación...</p>
              </div>
              <a href={telefonoHref} className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 py-2.5 font-semibold text-red-300">
                <PhoneCall className="size-3.5" /> Central de Auxilio ({telefonoCentral})
              </a>
            </div>
          ) : (
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-[#0d1626] p-4 shadow-md">
              <h2 className="text-sm font-bold uppercase tracking-wide text-white">Solicitar Unidad</h2>
              <div className="grid grid-cols-2 gap-2">
                <Button type="button" variant={modalidad === "taxi" ? "default" : "outline"} className={modalidad === "taxi" ? "bg-amber-400 font-extrabold text-slate-950" : "border-slate-700 text-slate-300"} onClick={() => setModalidad("taxi")}>Pedir Taxi</Button>
                <Button type="button" variant={modalidad === "ruta" ? "default" : "outline"} className={modalidad === "ruta" ? "bg-amber-400 font-extrabold text-slate-950" : "border-slate-700 text-slate-300"} onClick={() => setModalidad("ruta")}>Pedir Ruta</Button>
              </div>
              <div className="flex gap-2">
                <Input placeholder="Punto de recogida (Origen)" value={origen} onChange={(e) => setOrigen(e.target.value)} className="border-slate-700 bg-[#070d19] text-white" />
                <Button type="button" variant="outline" size="icon" className="border-slate-700 bg-[#070d19] text-amber-400" onClick={() => navigator.geolocation?.getCurrentPosition((p) => setOrigen(`GPS (${p.coords.latitude.toFixed(5)}, ${p.coords.longitude.toFixed(5)})`), () => setOrigen("Guayaquil — Ubicación actual"))}>
                  <Navigation className="size-4" />
                </Button>
              </div>
              <Input placeholder="Destino" value={destino} onChange={(e) => setDestino(e.target.value)} className="border-slate-700 bg-[#070d19] text-white" />
              <Button type="button" className="w-full rounded-xl bg-amber-400 py-5 font-extrabold text-slate-950 hover:bg-amber-300" onClick={() => {
                if (!origen.trim() || !destino.trim()) return toast.error("Indica origen y destino.");
                const r = acciones.crearSolicitud({ pasajeroId: pasajeroActivo.id, origen, destino, modalidad });
                if (!r.ok) return toast.error(r.error ?? "No se pudo pedir");
                setDestino("");
                toast.success("Solicitud enviada a Central");
              }}>
                Pedir {modalidad === "taxi" ? "Taxi Seguro" : "Ruta"}
              </Button>
              <a href={telefonoHref} className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#070d19] px-3 py-2.5 text-xs">
                <span className="font-medium text-slate-300">Central de Auxilio / SOS</span>
                <span className="inline-flex items-center gap-1.5 font-bold text-red-400"><PhoneCall className="size-3.5" /> {telefonoCentral}</span>
              </a>
            </div>
          )}
        </div>
      </div>

      <nav className="grid grid-cols-4 border-t border-slate-800 bg-[#0b1322] py-1.5 text-[11px]">
        <button type="button" onClick={() => setNavInferior("inicio")} className={`flex flex-col items-center gap-0.5 py-1 font-bold ${navInferior === "inicio" ? "text-amber-400" : "text-slate-400"}`}><Home className="size-4" /> Inicio</button>
        <button type="button" onClick={() => setNavInferior("viajes")} className={`flex flex-col items-center gap-0.5 py-1 font-bold ${navInferior === "viajes" ? "text-amber-400" : "text-slate-400"}`}><History className="size-4" /> Mis Viajes</button>
        <button type="button" onClick={() => setNavInferior("soporte")} className={`flex flex-col items-center gap-0.5 py-1 font-bold ${navInferior === "soporte" ? "text-amber-400" : "text-slate-400"}`}><PhoneCall className="size-4" /> Soporte</button>
        <button type="button" onClick={() => setNavInferior("ajustes")} className={`flex flex-col items-center gap-0.5 py-1 font-bold ${navInferior === "ajustes" ? "text-amber-400" : "text-slate-400"}`}><Settings className="size-4" /> Ajustes</button>
      </nav>
    </div>
  );
}