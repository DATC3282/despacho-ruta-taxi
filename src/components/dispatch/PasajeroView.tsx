import {
  AlertCircle,
  Car,
  Check,
  Download,
  History,
  Home,
  KeyRound,
  LogOut,
  MapPin,
  Navigation,
  PhoneCall,
  RefreshCw,
  Settings,
  Share2,
  ShieldCheck,
  Smartphone,
  UserPlus,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDespacho } from "@/lib/dispatch/store";
import type { Modalidad } from "@/lib/dispatch/types";

const STORAGE_PASAJERO = "alianza46_pasajero_id";
const STORAGE_TEL_CENTRAL = "sigo_telefono_central_v1";

export function PasajeroView() {
  const { estado, acciones, tickets } = useDespacho();
  const pasajeroActivo = estado.clientes.find((c) => c.id === estado.sesion.pasajeroId) ?? null;
  const [tab, setTab] = useState<"nuevo" | "recuperar" | "ingresar">("nuevo");
  const [navInferior, setNavInferior] = useState<"inicio" | "viajes" | "soporte" | "ajustes">("inicio");
  const [verDetalles, setVerDetalles] = useState(false);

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
      <div className="flex-1 overflow-y-auto bg-slate-950 p-4 text-slate-100">
        <div className="mx-auto max-w-md space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900 p-4">
            <div className="flex items-center gap-3">
              <img src={estado.logoSistema || "/logo-sigo.png"} alt={estado.nombreApp} className="size-12 rounded-lg object-contain" />
              <div>
                <h1 className="font-display text-xl font-bold uppercase tracking-wide text-white">SIGO ALIANZA 46</h1>
                <p className="text-xs text-slate-400">Registro Seguro y Solicitud de Unidades</p>
              </div>
            </div>
            <span className="inline-flex h-5 w-7 flex-col overflow-hidden rounded border border-slate-700">
              <span className="h-1/2 bg-amber-400" />
              <span className="h-1/4 bg-blue-700" />
              <span className="h-1/4 bg-red-600" />
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-lg border border-slate-800 bg-slate-900 p-1 text-xs">
            <button type="button" onClick={() => setTab("nuevo")} className={`rounded-md py-2 font-semibold ${tab === "nuevo" ? "bg-amber-400 text-slate-950 shadow" : "text-slate-400"}`}>Soy Nuevo</button>
            <button type="button" onClick={() => setTab("recuperar")} className={`rounded-md py-2 font-semibold ${tab === "recuperar" ? "bg-amber-400 text-slate-950 shadow" : "text-slate-400"}`}>Cambié Celular</button>
            <button type="button" onClick={() => setTab("ingresar")} className={`rounded-md py-2 font-semibold ${tab === "ingresar" ? "bg-amber-400 text-slate-950 shadow" : "text-slate-400"}`}>Ingresar</button>
          </div>

          {tab === "nuevo" ? (
            <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex items-center gap-2 text-amber-400"><UserPlus className="size-4" /><h2 className="font-semibold">Registro con Volante o Referido</h2></div>
              <div className="space-y-1"><Label>Código Único de Volante o Referido *</Label><Input placeholder="Ej. TR-4829 o 0025" value={codigoReferido} onChange={(e) => setCodigoReferido(e.target.value.toUpperCase())} className="border-slate-700 bg-slate-950 text-white" /></div>
              <div className="space-y-1"><Label>Nombre y Apellido *</Label><Input placeholder="Nombre completo" value={nombre} onChange={(e) => setNombre(e.target.value)} className="border-slate-700 bg-slate-950 text-white" /></div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1"><Label>Cédula *</Label><Input placeholder="09XXXXXXXX" value={cedula} onChange={(e) => setCedula(e.target.value)} className="border-slate-700 bg-slate-950 text-white" /></div>
                <div className="space-y-1"><Label>Celular *</Label><Input placeholder="09XXXXXXXX" value={telefono} onChange={(e) => setTelefono(e.target.value)} className="border-slate-700 bg-slate-950 text-white" /></div>
              </div>
              <div className="space-y-1"><Label>Dirección (Opcional)</Label><Input placeholder="Sector, mz, villa" value={direccion} onChange={(e) => setDireccion(e.target.value)} className="border-slate-700 bg-slate-950 text-white" /></div>
              <div className="space-y-1"><Label>Correo (Opcional)</Label><Input type="email" placeholder="correo@ejemplo.com" value={correo} onChange={(e) => setCorreo(e.target.value)} className="border-slate-700 bg-slate-950 text-white" /></div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="space-y-1"><Label className="text-xs">Selfie *</Label><Input type="file" accept="image/*" capture="user" onChange={(e) => leerArchivo(e.target.files?.[0], setFoto)} className="border-slate-700 bg-slate-950 text-xs text-white" />{foto ? <span className="text-[11px] text-emerald-400">Lista ✓</span> : null}</div>
                <div className="space-y-1"><Label className="text-xs">Cédula *</Label><Input type="file" accept="image/*" capture="environment" onChange={(e) => leerArchivo(e.target.files?.[0], setCopiaCedula)} className="border-slate-700 bg-slate-950 text-xs text-white" />{copiaCedula ? <span className="text-[11px] text-emerald-400">Lista ✓</span> : null}</div>
              </div>
              <Button type="button" className="w-full bg-amber-400 font-bold text-slate-950 hover:bg-amber-300" onClick={handleRegistro}>Completar Registro y Desbloquear App</Button>
            </div>
          ) : null}

          {tab === "recuperar" ? (
            <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex items-center gap-2 text-amber-400"><Smartphone className="size-4" /><h2 className="font-semibold">Recuperar Cuenta (Cambio/Robo Celular)</h2></div>
              <div className="space-y-1"><Label>Cédula *</Label><Input placeholder="09XXXXXXXX" value={recCedula} onChange={(e) => setRecCedula(e.target.value)} className="border-slate-700 bg-slate-950 text-white" /></div>
              <div className="space-y-1"><Label>Código Personal de Referido *</Label><Input placeholder="Ej. 0026" value={recCodigo} onChange={(e) => setRecCodigo(e.target.value.toUpperCase())} className="border-slate-700 bg-slate-950 text-white" /></div>
              <div className="space-y-1"><Label>Nuevo Celular *</Label><Input placeholder="09XXXXXXXX" value={recTelefono} onChange={(e) => setRecTelefono(e.target.value)} className="border-slate-700 bg-slate-950 text-white" /></div>
              <div className="space-y-1"><Label>Nueva Dirección (Opcional)</Label><Input placeholder="Dejar vacío para mantener" value={recDireccion} onChange={(e) => setRecDireccion(e.target.value)} className="border-slate-700 bg-slate-950 text-white" /></div>
              <Button type="button" className="w-full bg-amber-400 font-bold text-slate-950 hover:bg-amber-300" onClick={handleRecuperar}><RefreshCw className="mr-2 size-4" />Actualizar Número y Descargar App</Button>
            </div>
          ) : null}

          {tab === "ingresar" ? (
            <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-4">
              <h2 className="font-semibold">Ingresar con mi Cédula</h2>
              <Input placeholder="09XXXXXXXX" value={loginCedula} onChange={(e) => setLoginCedula(e.target.value)} className="border-slate-700 bg-slate-950 text-white" />
              <Button type="button" className="w-full bg-amber-400 font-bold text-slate-950 hover:bg-amber-300" onClick={() => {
                const c = estado.clientes.find((x) => x.cedula.trim() === loginCedula.trim());
                if (!c) return toast.error("Cédula no encontrada.");
                acciones.sesion({ pasajeroId: c.id });
                window.localStorage.setItem(STORAGE_PASAJERO, c.id);
              }}>Entrar</Button>
            </div>
          ) : null}
        </div>
      </div>
    );
  }
    const solActiva = estado.solicitudes.find(
    (s) => s.pasajeroId === pasajeroActivo.id && s.estado !== "finalizada" && s.estado !== "cancelada",
  );
  const historialViajes = estado.solicitudes.filter((s) => s.pasajeroId === pasajeroActivo.id);
  const unidad = solActiva?.unidadId
    ? estado.unidades.find((u) => u.id === solActiva.unidadId)
    : estado.unidades.find((u) => u.pasajeroId === pasajeroActivo.id);
  const conductor = unidad?.conductorId
    ? estado.conductores.find((c) => c.id === unidad.conductorId)
    : null;
  const pinMostrado = unidad?.pinAbordaje ?? solActiva?.pinAbordaje ?? "";

  const compartirViajeWhatsapp = () => {
    const texto = encodeURIComponent(
      `Viaje Seguro SIGO Alianza 46 - Unidad: ${unidad?.alias ?? "Asignada"} (${unidad?.placa ?? "—"}) - Conductor: ${conductor?.nombre ?? "En ruta"} - PIN: ${pinMostrado}`,
    );
    window.open(`https://wa.me{texto}`, "_blank");
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-slate-950 text-slate-100">
      <header className="flex items-center justify-between border-b border-slate-800 bg-slate-900/95 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <img src={estado.logoSistema || "/logo-sigo.png"} alt="SIGO Alianza 46" className="size-9 rounded-lg object-contain" />
          <h1 className="font-display text-lg font-extrabold tracking-wide text-white">SIGO ALIANZA 46</h1>
        </div>
        <span aria-label="Ecuador" className="inline-flex h-4 w-6 flex-col overflow-hidden rounded-xs border border-slate-700">
          <span className="h-1/2 bg-amber-400" />
          <span className="h-1/4 bg-blue-700" />
          <span className="h-1/4 bg-red-600" />
        </span>
      </header>

      <div className="flex-1 overflow-y-auto p-3.5">
        <div className="mx-auto max-w-md space-y-3">
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/90 p-3">
            <div className="flex min-w-0 items-center gap-2.5">
              {pasajeroActivo.foto ? (
                <img src={pasajeroActivo.foto} alt={pasajeroActivo.nombre} className="size-11 shrink-0 rounded-full border-2 border-amber-400/70 object-cover" />
              ) : (
                <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-slate-800 font-bold text-amber-400">
                  {pasajeroActivo.nombre.slice(0, 1)}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">{pasajeroActivo.nombre}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="rounded bg-amber-400 px-1.5 py-0.5 font-mono font-extrabold text-slate-950">
                    Cód: {pasajeroActivo.codigoUsuario}
                  </span>
                  <span className="text-slate-300">{pasajeroActivo.telefono}</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Comparte tu código <strong className="text-amber-300">{pasajeroActivo.codigoUsuario}</strong>
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              title="Cerrar sesión"
              className="shrink-0 text-slate-400 hover:bg-slate-800 hover:text-white"
              onClick={() => {
                window.localStorage.removeItem(STORAGE_PASAJERO);
                acciones.sesion({ pasajeroId: null });
              }}
            >
              <LogOut className="size-4" />
            </Button>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs">
            <span className="truncate font-medium text-slate-200">Instalador Android (.APK)</span>
            <a href="/Pasajero_Alianza46.apk" download="Pasajero_Alianza46.apk" className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 font-semibold text-amber-400 transition-colors hover:bg-slate-700">
              <Download className="size-3.5" /> Descargar
            </a>
          </div>

          {navInferior === "viajes" ? (
            <div className="space-y-2.5 rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <h2 className="text-sm font-bold uppercase tracking-wide text-amber-400">Mis Viajes</h2>
              {historialViajes.length === 0 ? (
                <p className="text-xs text-slate-400">Aún no tienes viajes registrados.</p>
              ) : (
                historialViajes.map((v) => (
                  <div key={v.id} className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="border-amber-400/50 text-amber-300">{v.estado.toUpperCase()}</Badge>
                      <span className="text-slate-400">{v.hora}</span>
                    </div>
                    <p className="mt-1.5 text-slate-200"><strong>Origen:</strong> {v.origen}</p>
                    <p className="text-slate-200"><strong>Destino:</strong> {v.destino}</p>
                  </div>
                ))
              )}
            </div>
          ) : navInferior === "soporte" ? (
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-4 text-xs">
              <h2 className="text-sm font-bold uppercase tracking-wide text-amber-400">Soporte y Central Alianza 46</h2>
              <p className="text-slate-300">Para objetos olvidados, reportes de servicio o emergencias, comunícate directamente con nuestra Central operativa:</p>
              <a href={telefonoHref} className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 py-3 text-sm font-bold text-white shadow">
                <PhoneCall className="size-4" /> Llamar a Central ({telefonoCentral})
              </a>
            </div>
          ) : navInferior === "ajustes" ? (
            <div className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900 p-4 text-xs">
              <h2 className="text-sm font-bold uppercase tracking-wide text-amber-400">Mis Datos</h2>
              <p className="text-slate-300"><strong>Titular:</strong> {pasajeroActivo.nombre}</p>
              <p className="text-slate-300"><strong>Cédula:</strong> {pasajeroActivo.cedula}</p>
              <p className="text-slate-300"><strong>Celular:</strong> {pasajeroActivo.telefono}</p>
              <p className="text-slate-300"><strong>Código Familiar:</strong> {pasajeroActivo.codigoUsuario}</p>
            </div>
          ) : unidad ? (
                        <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-3.5 shadow-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-emerald-400">
                  <span className="flex size-5 items-center justify-center rounded-full bg-emerald-500/20">
                    <Check className="size-3.5" />
                  </span>
                  <span className="text-xs font-extrabold uppercase tracking-wide">UNIDAD ASIGNADA</span>
                </div>
                <span className="rounded-md bg-emerald-500 px-2.5 py-0.5 text-[11px] font-extrabold uppercase text-slate-950">
                  {unidad.modalidad}
                </span>
              </div>

              <div className="grid grid-cols-[1fr_92px] items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-950/90 p-2.5">
                <div className="space-y-0.5 text-xs">
                  <p className="text-slate-400">Unidad: <strong className="text-white">{unidad.alias || `Disco ${unidad.disco}`}</strong></p>
                  <p className="text-slate-400">Placa: <strong className="font-mono text-white">{unidad.placa}</strong></p>
                  <p className="text-slate-400">Color: <strong className="text-white">{[unidad.color, unidad.marca, unidad.modelo].filter(Boolean).join(" ") || "Amarillo"}</strong></p>
                </div>
                {unidad.foto ? (
                  <img src={unidad.foto} alt={`Unidad ${unidad.alias}`} className="h-16 w-full rounded-lg border border-slate-700 object-cover" />
                ) : (
                  <div className="flex h-16 w-full flex-col items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-amber-400">
                    <Car className="size-6" />
                    <span className="mt-0.5 font-mono text-[10px] font-bold">{unidad.placa}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-[1fr_72px] items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-950/90 p-2.5">
                <div className="text-xs">
                  <p className="text-slate-400">Conductor:</p>
                  <p className="mt-0.5 text-sm font-bold text-white">{conductor?.nombre ?? "En ruta"}</p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-emerald-400">
                    <ShieldCheck className="size-3.5" /> Conductor verificado
                  </p>
                </div>
                {conductor?.foto ? (
                  <img src={conductor.foto} alt={conductor.nombre} className="h-16 w-full rounded-lg border border-slate-700 object-cover" />
                ) : (
                  <div className="flex h-16 w-full items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-lg font-bold text-amber-400">
                    {(conductor?.nombre ?? "C").slice(0, 1)}
                  </div>
                )}
              </div>

              {pinMostrado ? (
                <div className="flex items-center justify-between rounded-xl border-2 border-amber-400/80 bg-slate-950 px-3.5 py-2.5">
                  <div className="flex items-center gap-2 text-amber-300">
                    <KeyRound className="size-4" />
                    <span className="text-xs font-extrabold uppercase tracking-wide">PIN DE ABORDAJE</span>
                  </div>
                  <span className="font-mono text-2xl font-black tracking-[0.25em] text-amber-400">{pinMostrado}</span>
                </div>
              ) : null}

              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="flex size-7 items-center justify-center rounded-full bg-red-600/20 text-red-500">
                    <PhoneCall className="size-3.5" />
                  </span>
                  <div>
                    <p className="font-bold text-white">Central de Auxilio / SOS</p>
                    <p className="text-[11px] text-slate-400">{telefonoCentral}</p>
                  </div>
                </div>
                <a href={telefonoHref} className="inline-flex size-8 items-center justify-center rounded-full bg-red-600 text-white shadow hover:bg-red-500" title="Llamar a Central">
                  <PhoneCall className="size-4" />
                </a>
              </div>

              <Button type="button" onClick={() => setVerDetalles((v) => !v)} className="w-full rounded-xl bg-amber-400 py-5 text-sm font-extrabold text-slate-950 shadow-lg hover:bg-amber-300">
                {verDetalles ? "Ocultar Detalles del Viaje" : "Ver Detalles del Viaje"}
              </Button>

              {verDetalles ? (
                <div className="space-y-2.5 rounded-xl border border-amber-400/40 bg-slate-950 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold uppercase text-amber-400">Resumen del Servicio</span>
                    <button type="button" onClick={() => setVerDetalles(false)} className="text-slate-400 hover:text-white">
                      <X className="size-4" />
                    </button>
                  </div>
                  <p className="flex items-start gap-1.5 text-slate-200">
                    <MapPin className="mt-0.5 size-3.5 shrink-0 text-emerald-400" />
                    <span><strong>Origen:</strong> {solActiva?.origen ?? "Ubicación GPS actual"}</span>
                  </p>
                  <p className="flex items-start gap-1.5 text-slate-200">
                    <MapPin className="mt-0.5 size-3.5 shrink-0 text-red-400" />
                    <span><strong>Destino:</strong> {solActiva?.destino ?? "Por confirmar"}</span>
                  </p>
                  <p className="text-slate-400">
                    <strong>Hora:</strong> {solActiva?.hora ?? "En curso"} · <strong>ETA:</strong> {solActiva?.etaMinutos ?? 4} min
                  </p>
                  <Button type="button" variant="outline" onClick={compartirViajeWhatsapp} className="w-full border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20">
                    <Share2 className="mr-2 size-3.5" /> Compartir viaje por WhatsApp
                  </Button>
                </div>
              ) : null}
            </div>
                      ) : solActiva ? (
            <div className="space-y-3 rounded-2xl border border-amber-400/40 bg-slate-900 p-4 text-xs">
              <div className="flex items-center gap-3">
                <AlertCircle className="size-5 shrink-0 text-amber-400" />
                <p className="text-slate-200">
                  Solicitud en curso ({solActiva.modalidad.toUpperCase()}): <strong>{solActiva.origen}</strong> → <strong>{solActiva.destino}</strong>. Esperando asignación...
                </p>
              </div>
              <a href={telefonoHref} className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 py-2.5 font-semibold text-red-300">
                <PhoneCall className="size-3.5" /> Central de Auxilio ({telefonoCentral})
              </a>
            </div>
          ) : (
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <h2 className="text-sm font-bold uppercase tracking-wide text-white">Solicitar Unidad</h2>
              <div className="grid grid-cols-2 gap-2">
                <Button type="button" variant={modalidad === "taxi" ? "default" : "outline"} className={modalidad === "taxi" ? "bg-amber-400 font-bold text-slate-950" : "border-slate-700 text-slate-300"} onClick={() => setModalidad("taxi")}>Pedir Taxi</Button>
                <Button type="button" variant={modalidad === "ruta" ? "default" : "outline"} className={modalidad === "ruta" ? "bg-amber-400 font-bold text-slate-950" : "border-slate-700 text-slate-300"} onClick={() => setModalidad("ruta")}>Pedir Ruta</Button>
              </div>
              <div className="flex gap-2">
                <Input placeholder="Punto de recogida (Origen)" value={origen} onChange={(e) => setOrigen(e.target.value)} className="border-slate-700 bg-slate-950 text-white" />
                <Button type="button" variant="outline" size="icon" className="border-slate-700 bg-slate-950 text-amber-400" onClick={() => navigator.geolocation?.getCurrentPosition((p) => setOrigen(`GPS (${p.coords.latitude.toFixed(5)}, ${p.coords.longitude.toFixed(5)})`), () => setOrigen("Guayaquil — Ubicación actual"))}>
                  <Navigation className="size-4" />
                </Button>
              </div>
              <Input placeholder="Destino" value={destino} onChange={(e) => setDestino(e.target.value)} className="border-slate-700 bg-slate-950 text-white" />
              <Button type="button" className="w-full bg-amber-400 font-extrabold text-slate-950 hover:bg-amber-300" onClick={() => {
                if (!origen.trim() || !destino.trim()) return toast.error("Indica origen y destino.");
                const r = acciones.crearSolicitud({ pasajeroId: pasajeroActivo.id, origen, destino, modalidad });
                if (!r.ok) return toast.error(r.error ?? "No se pudo pedir");
                setDestino("");
                toast.success("Solicitud enviada a Central");
              }}>
                Pedir {modalidad === "taxi" ? "Taxi Seguro" : "Ruta"}
              </Button>
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs">
                <span className="text-slate-300">Central de Auxilio / SOS</span>
                <a href={telefonoHref} className="inline-flex items-center gap-1.5 font-bold text-red-400">
                  <PhoneCall className="size-3.5" /> {telefonoCentral}
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      <nav className="grid grid-cols-4 border-t border-slate-800 bg-slate-900 py-1.5 text-[11px]">
        <button type="button" onClick={() => setNavInferior("inicio")} className={`flex flex-col items-center gap-0.5 py-1 font-semibold ${navInferior === "inicio" ? "text-amber-400" : "text-slate-400"}`}>
          <Home className="size-4" /> Inicio
        </button>
        <button type="button" onClick={() => setNavInferior("viajes")} className={`flex flex-col items-center gap-0.5 py-1 font-semibold ${navInferior === "viajes" ? "text-amber-400" : "text-slate-400"}`}>
          <History className="size-4" /> Mis Viajes
        </button>
        <button type="button" onClick={() => setNavInferior("soporte")} className={`flex flex-col items-center gap-0.5 py-1 font-semibold ${navInferior === "soporte" ? "text-amber-400" : "text-slate-400"}`}>
          <PhoneCall className="size-4" /> Soporte
        </button>
        <button type="button" onClick={() => setNavInferior("ajustes")} className={`flex flex-col items-center gap-0.5 py-1 font-semibold ${navInferior === "ajustes" ? "text-amber-400" : "text-slate-400"}`}>
          <Settings className="size-4" /> Ajustes
        </button>
      </nav>
    </div>
  );
}

