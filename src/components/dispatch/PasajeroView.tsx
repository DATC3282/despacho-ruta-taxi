import {
  AlertCircle,
  CheckCircle2,
  Download,
  KeyRound,
  LogOut,
  Navigation,
  PhoneCall,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  UserPlus,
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

export function PasajeroView() {
  const { estado, acciones, tickets } = useDespacho();
  const pasajeroActivo = estado.clientes.find((c) => c.id === estado.sesion.pasajeroId) ?? null;
  const [tab, setTab] = useState<"nuevo" | "recuperar" | "ingresar">("nuevo");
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
    if (!nombre.trim() || !cedula.trim() || !telefono.trim() || !direccion.trim() || !codigoReferido.trim()) {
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
      <div className="flex-1 overflow-y-auto bg-background p-4">
        <div className="mx-auto max-w-md space-y-4">
          <div className="flex items-center gap-3 rounded-xl border bg-card p-4">
            {estado.logoSistema ? (
              <img src={estado.logoSistema} alt={estado.nombreApp} className="size-12 rounded-lg object-contain" />
            ) : null}
            <div>
              <h1 className="font-display text-xl font-bold uppercase">{estado.nombreApp}</h1>
              <p className="text-xs text-muted-foreground">Registro Seguro y Solicitud de Unidades</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-lg border bg-muted p-1 text-xs">
            <button type="button" onClick={() => setTab("nuevo")} className={`rounded-md py-2 font-semibold ${tab === "nuevo" ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground"}`}>Soy Nuevo</button>
            <button type="button" onClick={() => setTab("recuperar")} className={`rounded-md py-2 font-semibold ${tab === "recuperar" ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground"}`}>Cambié Celular</button>
            <button type="button" onClick={() => setTab("ingresar")} className={`rounded-md py-2 font-semibold ${tab === "ingresar" ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground"}`}>Ingresar</button>
          </div>
          {tab === "nuevo" ? (
            <div className="space-y-3 rounded-xl border bg-card p-4">
              <div className="flex items-center gap-2 text-primary"><UserPlus className="size-4" /><h2 className="font-semibold">Registro con Volante o Referido</h2></div>
              <div className="space-y-1"><Label>Código Único de Volante o Referido *</Label><Input placeholder="Ej. TR-4829 o 0025" value={codigoReferido} onChange={(e) => setCodigoReferido(e.target.value.toUpperCase())} /></div>
              <div className="space-y-1"><Label>Nombre y Apellido *</Label><Input placeholder="Nombre completo" value={nombre} onChange={(e) => setNombre(e.target.value)} /></div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1"><Label>Cédula *</Label><Input placeholder="09XXXXXXXX" value={cedula} onChange={(e) => setCedula(e.target.value)} /></div>
                <div className="space-y-1"><Label>Celular *</Label><Input placeholder="09XXXXXXXX" value={telefono} onChange={(e) => setTelefono(e.target.value)} /></div>
              </div>
              <div className="space-y-1"><Label>Dirección *</Label><Input placeholder="Sector, mz, villa" value={direccion} onChange={(e) => setDireccion(e.target.value)} /></div>
              <div className="space-y-1"><Label>Correo (Opcional)</Label><Input type="email" placeholder="correo@ejemplo.com" value={correo} onChange={(e) => setCorreo(e.target.value)} /></div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="space-y-1"><Label className="text-xs">Selfie *</Label><Input type="file" accept="image/*" capture="user" onChange={(e) => leerArchivo(e.target.files?.[0], setFoto)} />{foto ? <span className="text-[11px] text-success">Lista ✓</span> : null}</div>
                <div className="space-y-1"><Label className="text-xs">Cédula *</Label><Input type="file" accept="image/*" capture="environment" onChange={(e) => leerArchivo(e.target.files?.[0], setCopiaCedula)} />{copiaCedula ? <span className="text-[11px] text-success">Lista ✓</span> : null}</div>
              </div>
              <Button type="button" className="w-full" onClick={handleRegistro}>Completar Registro y Desbloquear App</Button>
            </div>
          ) : null}

          {tab === "recuperar" ? (
            <div className="space-y-3 rounded-xl border bg-card p-4">
              <div className="flex items-center gap-2 text-amber-500"><Smartphone className="size-4" /><h2 className="font-semibold">Recuperar Cuenta (Cambio/Robo Celular)</h2></div>
              <div className="space-y-1"><Label>Cédula *</Label><Input placeholder="09XXXXXXXX" value={recCedula} onChange={(e) => setRecCedula(e.target.value)} /></div>
              <div className="space-y-1"><Label>Código Personal de Referido *</Label><Input placeholder="Ej. 0026" value={recCodigo} onChange={(e) => setRecCodigo(e.target.value.toUpperCase())} /></div>
              <div className="space-y-1"><Label>Nuevo Celular *</Label><Input placeholder="09XXXXXXXX" value={recTelefono} onChange={(e) => setRecTelefono(e.target.value)} /></div>
              <div className="space-y-1"><Label>Nueva Dirección (Opcional)</Label><Input placeholder="Dejar vacío para mantener" value={recDireccion} onChange={(e) => setRecDireccion(e.target.value)} /></div>
              <Button type="button" className="w-full" onClick={handleRecuperar}><RefreshCw className="mr-2 size-4" />Actualizar Número y Descargar App</Button>
            </div>
          ) : null}

          {tab === "ingresar" ? (
            <div className="space-y-3 rounded-xl border bg-card p-4">
              <h2 className="font-semibold">Ingresar con mi Cédula</h2>
              <Input placeholder="09XXXXXXXX" value={loginCedula} onChange={(e) => setLoginCedula(e.target.value)} />
              <Button type="button" className="w-full" onClick={() => {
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

  const solActiva = estado.solicitudes.find((s) => s.pasajeroId === pasajeroActivo.id && s.estado !== "finalizada" && s.estado !== "cancelada");
  const unidad = solActiva?.unidadId ? estado.unidades.find((u) => u.id === solActiva.unidadId) : estado.unidades.find((u) => u.pasajeroId === pasajeroActivo.id);
  const conductor = unidad?.conductorId ? estado.conductores.find((c) => c.id === unidad.conductorId) : null;

  return (
    <div className="flex-1 overflow-y-auto bg-background p-4">
      <div className="mx-auto max-w-md space-y-4">
        <div className="flex items-center justify-between rounded-xl border bg-card p-3">
          <div className="flex items-center gap-3">
            {pasajeroActivo.foto ? <img src={pasajeroActivo.foto} alt={pasajeroActivo.nombre} className="size-11 rounded-full border object-cover" /> : null}
            <div>
              <p className="font-semibold leading-tight">{pasajeroActivo.nombre}</p>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Badge variant="outline">Cód: {pasajeroActivo.codigoUsuario}</Badge>
                <span>{pasajeroActivo.telefono}</span>
              </div>
            </div>
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={() => { window.localStorage.removeItem(STORAGE_PASAJERO); acciones.sesion({ pasajeroId: null }); }}>
            <LogOut className="size-4" />
          </Button>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/10 p-3">
          <div className="text-xs">
            <p className="font-semibold text-primary">Instalador Android (.APK)</p>
            <p className="text-muted-foreground">Comparte tu código <strong>{pasajeroActivo.codigoUsuario}</strong> con tu familia.</p>
          </div>
          <a href="/Pasajero_Alianza46.apk" download="Pasajero_Alianza46.apk" className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground shadow">
            <Download className="size-3.5" /> Descargar APK
          </a>
        </div>

        {unidad ? (
          <div className="space-y-3 rounded-xl border-2 border-success bg-card p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-success"><ShieldCheck className="size-5" /><span className="font-bold">Unidad Asignada</span></div>
              <Badge>{unidad.modalidad.toUpperCase()}</Badge>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-muted p-2"><span className="text-muted-foreground">Unidad</span><p className="font-bold">{unidad.alias} ({unidad.disco})</p></div>
              <div className="rounded-lg bg-muted p-2"><span className="text-muted-foreground">Placa</span><p className="font-bold">{unidad.placa} · {unidad.color}</p></div>
            </div>
            <p className="rounded-lg bg-muted p-2 text-xs">Conductor: <strong>{conductor?.nombre ?? "En ruta"}</strong></p>
            {unidad.pinAbordaje || solActiva?.pinAbordaje ? (
              <div className="flex items-center justify-between rounded-lg bg-primary/15 p-3">
                <div className="flex items-center gap-2"><KeyRound className="size-5 text-primary" /><span className="text-xs font-semibold">PIN de Abordaje</span></div>
                <span className="font-mono text-2xl font-bold tracking-widest text-primary">{unidad.pinAbordaje ?? solActiva?.pinAbordaje}</span>
              </div>
            ) : null}
          </div>
        ) : solActiva ? (
          <div className="flex items-center gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs">
            <AlertCircle className="size-5 shrink-0 text-amber-500" />
            <p>Solicitud en curso ({solActiva.modalidad.toUpperCase()}): {solActiva.origen} → {solActiva.destino}. Esperando asignación...</p>
          </div>
        ) : (
          <div className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="font-semibold">Solicitar Unidad</h2>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant={modalidad === "taxi" ? "default" : "outline"} onClick={() => setModalidad("taxi")}>Pedir Taxi</Button>
              <Button type="button" variant={modalidad === "ruta" ? "default" : "outline"} onClick={() => setModalidad("ruta")}>Pedir Ruta</Button>
            </div>
            <div className="flex gap-2">
              <Input placeholder="Punto de recogida (Origen)" value={origen} onChange={(e) => setOrigen(e.target.value)} />
              <Button type="button" variant="outline" size="icon" onClick={() => navigator.geolocation?.getCurrentPosition((p) => setOrigen(`GPS (${p.coords.latitude.toFixed(5)}, ${p.coords.longitude.toFixed(5)})`), () => setOrigen("Guayaquil — Ubicación actual"))}>
                <Navigation className="size-4" />
              </Button>
            </div>
            <Input placeholder="Destino" value={destino} onChange={(e) => setDestino(e.target.value)} />
            <Button type="button" className="w-full" onClick={() => {
              if (!origen.trim() || !destino.trim()) return toast.error("Indica origen y destino.");
              const r = acciones.crearSolicitud({ pasajeroId: pasajeroActivo.id, origen, destino, modalidad });
              if (!r.ok) return toast.error(r.error ?? "No se pudo pedir");
              setDestino("");
              toast.success("Solicitud enviada a Central");
            }}>
              Pedir {modalidad === "taxi" ? "Taxi Seguro" : "Ruta"}
            </Button>
          </div>
        )}

        <div className="flex items-center justify-between rounded-xl border bg-card p-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="size-4 text-success" />
            Verificado: {pasajeroActivo.cedula}
          </span>
          <a href="tel:0990000000" className="inline-flex items-center gap-1 font-semibold text-primary">
            <PhoneCall className="size-3.5" /> Central
          </a>
        </div>
      </div>
    </div>
  );
}