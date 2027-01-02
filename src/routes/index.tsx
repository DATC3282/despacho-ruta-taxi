import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Lock, ShieldCheck } from "lucide-react";

import { AdminView } from "@/components/dispatch/AdminView";
import { CentralView } from "@/components/dispatch/CentralView";
import { CharlyView } from "@/components/dispatch/CharlyView";
import { ConductorView } from "@/components/dispatch/ConductorView";
import { PasajeroView } from "@/components/dispatch/PasajeroView";
import { TopBar } from "@/components/dispatch/TopBar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DespachoProvider, useDespacho } from "@/lib/dispatch/store";
import { esSeccion, esVista, type Seccion, type Vista } from "@/lib/dispatch/vistas";
import { supabase } from "@/lib/supabase";
import { useTema } from "@/lib/use-tema";

export const Route = createFileRoute("/")({
  ssr: false,
  validateSearch: (
    search: Record<string, unknown>,
  ): { vista?: Vista; seccion?: Seccion; app?: string } => {
    const vista = search["vista"];
    const seccion = search["seccion"];
    const app = search["app"];
    return {
      ...(esVista(vista) ? { vista } : {}),
      ...(esSeccion(seccion) ? { seccion } : {}),
      ...(app === "1" || app === "true" ? { app: "1" } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "SIGO — Alianza 46 | Despacho y Transporte Seguro" },
      {
        name: "description",
        content:
          "Plataforma de monitoreo, despacho seguro con PIN y solicitud de ruta o taxi.",
      },
    ],
  }),
  component: Index,
});

type SesionStaff = {
  id: string;
  nombre: string;
  usuario: string;
  rol: string;
};

const STORAGE_SESION = "sigo_staff_sesion_v1";

function leerSesionGuardada(): SesionStaff | null {
  try {
    const raw = localStorage.getItem(STORAGE_SESION);
    return raw ? (JSON.parse(raw) as SesionStaff) : null;
  } catch {
    return null;
  }
}

function PantallaAcceso({
  vista,
  onLogin,
}: {
  vista: Vista;
  onLogin: (sesion: SesionStaff) => void;
}) {
  const { estado } = useDespacho();
  const navigate = Route.useNavigate();
  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const manejarIngreso = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const usr = usuario.trim().toLowerCase();
    const pwd = clave.trim();
    if (!usr || !pwd) {
      setError("Ingresa tu usuario y contraseña.");
      return;
    }

    setCargando(true);
    try {
      let encontrado: SesionStaff | null = null;

      if (supabase) {
        const { data, error: sbError } = await supabase
          .from("usuarios")
          .select("*")
          .ilike("usuario", usr)
          .maybeSingle();

        if (!sbError && data && String(data.clave ?? "").trim() === pwd) {
          encontrado = {
            id: String(data.id),
            nombre: String(data.nombre ?? data.usuario),
            usuario: String(data.usuario),
            rol: String(data.rol ?? "").toLowerCase(),
          };
        }
      }

      if (!encontrado && Array.isArray(estado.usuarios)) {
        const local = estado.usuarios.find(
          (u) =>
            u.usuario.trim().toLowerCase() === usr &&
            String(u.clave ?? "").trim() === pwd,
        );
        if (local) {
          encontrado = {
            id: local.id,
            nombre: local.nombre,
            usuario: local.usuario,
            rol: String(local.rol ?? "").toLowerCase(),
          };
        }
      }

      if (!encontrado) {
        setError("Usuario o contraseña incorrectos.");
        return;
      }

     const esAdminOSup =
        encontrado.rol === "administrador" ||
        encontrado.rol === "admin" ||
        encontrado.rol === "supervisor";
      localStorage.setItem(STORAGE_SESION, JSON.stringify(encontrado));
      onLogin(encontrado);

      if (encontrado.rol === "supervisor") {
        void navigate({ search: { vista: "administrador" } });
      } else if (!esAdminOSup && vista === "administrador") {
        void navigate({ search: { vista: "central" } });
      }
    } catch {
      setError("No se pudo verificar el acceso. Revisa tu conexión.");
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-950 p-4 text-slate-100">
      <form
        onSubmit={manejarIngreso}
        className="w-full max-w-sm space-y-5 rounded-2xl border border-slate-800 bg-slate-900/90 p-6 shadow-2xl"
      >
        <div className="flex flex-col items-center text-center">
          <img
            src={estado.logoSistema || "/logo-sigo.png"}
            alt="SIGO"
            className="mb-3 h-16 w-16 rounded-xl object-contain"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Acceso al Sistema — {estado.nombreApp || "SIGO"}
          </div>
          <h1 className="mt-2 text-xl font-bold text-white">
            Iniciar Sesión
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Ingresa tus credenciales de Administrador o Central
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Usuario
            </label>
            <Input
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              placeholder="Ej. admin o central"
              autoComplete="username"
              className="border-slate-700 bg-slate-950 text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Contraseña
            </label>
            <Input
              type="password"
              value={clave}
              onChange={(e) => setClave(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              className="border-slate-700 bg-slate-950 text-white"
            />
          </div>
        </div>

        {error ? (
          <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-center text-xs font-medium text-red-300">
            {error}
          </p>
        ) : null}

        <Button
          type="submit"
          disabled={cargando}
          className="w-full bg-amber-500 font-bold text-slate-950 hover:bg-amber-400"
        >
          <Lock className="mr-2 h-4 w-4" />
          {cargando ? "Verificando..." : "Ingresar al Sistema"}
        </Button>
      </form>
    </div>
  );
}

function Contenido({ vista, seccion, modoApp }: { vista: Vista; seccion: Seccion; modoApp: boolean }) {
  const { estado } = useDespacho();
  const navigate = Route.useNavigate();
  useTema(estado.tema);
  const [sesion, setSesion] = useState<SesionStaff | null>(() => leerSesionGuardada());

  const requiereLogin = vista === "administrador" || vista === "central";
  const esAdminOSup =
    sesion?.rol === "administrador" ||
    sesion?.rol === "admin" ||
    sesion?.rol === "supervisor";
  const sinPermisoAdmin = vista === "administrador" && sesion && !esAdminOSup;
  const rolAdminActual: "administrador" | "supervisor" =
    sesion?.rol === "supervisor" ? "supervisor" : "administrador";

  const cerrarSesion = () => {
    localStorage.removeItem(STORAGE_SESION);
    setSesion(null);
    void navigate({ search: { vista: "central" } });
  };

  if (requiereLogin && (!sesion || sinPermisoAdmin)) {
    return <PantallaAcceso vista={vista} onLogin={setSesion} />;
  }

  if (sesion?.rol === "supervisor" && vista === "central") {
    void navigate({ search: { vista: "administrador" } });
    return null;
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      {!modoApp ? <TopBar vista={vista} onCerrarSesion={cerrarSesion} /> : null}
      {vista === "administrador" ? (
        <AdminView seccion={seccion} rolActual={rolAdminActual} />
      ) : null}
      {vista === "central" ? <CentralView /> : null}
      {vista === "charly" ? <CharlyView /> : null}
      {vista === "conductor" ? <ConductorView /> : null}
      {vista === "pasajero" ? <PasajeroView /> : null}
    </div>
  );
}

function Index() {
  const { vista = "central", seccion = "mapa", app } = Route.useSearch();
  const modoApp = app === "1";
  return (
    <DespachoProvider>
      <Contenido vista={vista} seccion={seccion} modoApp={modoApp} />
    </DespachoProvider>
  );
}