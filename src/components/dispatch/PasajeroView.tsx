import {
  AlertCircle,
  CheckCircle2,
  Download,
  KeyRound,
  LogOut,
  MapPin,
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

  const [pestanaAcceso, setPestanaAcceso] = useState<"nuevo" | "recuperar" | "ingresar">("nuevo");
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

  const leerArchivo = (file: File | undefined, destinoSetter: (val: string) => void) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") destinoSetter(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleRegistro = () => {
    if (
      !nombre.trim() ||
      !cedula.trim() ||
      !telefono.trim() ||
      !direccion.trim() ||
      !codigoReferido.trim()
    ) {
      toast.error("Completa todos los campos obligatorios y el código de volante/referido.");
      return;
    }
    if (!foto || !copiaCedula) {
      toast.error("Debes subir tu foto selfie y la foto de tu cédula para continuar.");
      return;
    }
    const res = acciones.registrarPasajeroApp(
      { nombre, cedula, telefono, correo, direccion, codigoReferido, foto, copiaCedula },
      tickets,
    );
    if (!res.ok || !res.cliente) {
      toast.error(res.error ?? "No se pudo completar el registro");
      return;
    }
    window.localStorage.setItem(STORAGE_PASAJERO, res.cliente.id);
    toast.success(`¡Registro exitoso! Tu código familiar es ${res.cliente.codigoUsuario}`);
  };
  