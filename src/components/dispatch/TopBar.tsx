import { Link } from "@tanstack/react-router";
import {
  ClipboardList,
  Clock,
  LogOut,
  Map as MapIcon,
  Maximize2,
  Menu,
  Printer,
  Settings,
  ShieldCheck,
  Square,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useDespacho } from "@/lib/dispatch/store";
import { SECCIONES, VISTAS, type Seccion, type Vista } from "@/lib/dispatch/vistas";

type SesionStaff = {
  id: string;
  nombre: string;
  usuario: string;
  rol: string;
};

const ICONOS_ADMIN: Record<Seccion, LucideIcon> = {
  mapa: MapIcon,
  registros: ClipboardList,
  bitacora: Clock,
  usuarios: ShieldCheck,
  configuracion: Settings,
  informes: Printer,
};

function leerSesionStaff(): SesionStaff | null {
  try {
    const raw = localStorage.getItem("sigo_staff_sesion_v1");
    return raw ? (JSON.parse(raw) as SesionStaff) : null;
  } catch {
    return null;
  }
}

/** Nombre mostrado al centro de la cabecera según la vista activa. */
export function TopBar({
  vista,
  onCerrarSesion,
}: {
  vista: Vista;
  onCerrarSesion?: () => void;
}) {
  const { estado } = useDespacho();
  const {
    nombreApp,
    logoSistema,
    sesion,
    usuarios,
    conductores,
    unidades,
    clientes,
    transmisionEnVivo,
  } = estado;
  const [pantallaCompleta, setPantallaCompleta] = useState(false);

  useEffect(() => {
    const alCambiar = () => setPantallaCompleta(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", alCambiar);
    return () => document.removeEventListener("fullscreenchange", alCambiar);
  }, []);

  const alternarPantallaCompleta = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      /* Ignora si el navegador bloquea fullscreen */
    }
  };

 const staff = leerSesionStaff();
  const rolStaff = String(staff?.rol ?? "").toLowerCase();
  const esAdmin = rolStaff === "administrador" || rolStaff === "admin";
  const esSupervisor = rolStaff === "supervisor";
  const vistasVisibles = esAdmin ? VISTAS : VISTAS.filter((v) => v.id === vista);
  const seccionesVisibles = esAdmin
    ? SECCIONES
    : SECCIONES.filter((s) => s.id !== "usuarios");

  let quien = "";
  if (vista === "administrador") {
    quien = esSupervisor
      ? `SUPERVISOR · ${staff?.nombre ?? "Supervisor"}`
      : `ADMINISTRADOR · ${staff?.nombre ?? usuarios.find((u) => u.rol === "administrador")?.nombre ?? ""}`;
  } else if (vista === "central") {
    quien = usuarios.find((u) => u.rol === "central")?.nombre ?? "";
  } else if (vista === "charly") {
    const activo = usuarios.find((u) => u.rol === "charly" && u.id === sesion.charlyId);
    quien = activo?.nombre ?? "";
  } else if (vista === "conductor") {
    const conductor = conductores.find((c) => c.id === sesion.conductorId);
    const unidad = unidades.find((u) => u.conductorId === conductor?.id);
    quien = unidad?.alias ?? conductor?.nombre ?? "";
  } else if (vista === "pasajero") {
    const pasajero = clientes.find((p) => p.id === sesion.pasajeroId);
    quien = pasajero ? `${pasajero.nombre} (#${pasajero.codigoUsuario})` : "";
  }

  return (
    <header className="flex flex-col gap-2 border-b bg-panel px-4 py-2">
      {/* Fila superior: Logotipo + Nombre de usuario centrado */}
      <div className="relative flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img
            src={logoSistema || "/logo-sigo.png"}
            alt="Logotipo del sistema"
            className="size-8 rounded object-contain"
          />
          <div className="leading-tight">
            <p className="font-display text-xl font-bold uppercase tracking-wider">{nombreApp}</p>
            <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-muted-foreground">
              <span className="size-1.5 rounded-full bg-success" aria-hidden />
              Monitoreo en vivo · Ruta y Taxi
            </p>
          </div>
        </div>
         {quien ? (
          <p className="hidden font-display text-lg font-semibold uppercase tracking-wide sm:block md:absolute md:left-1/2 md:-translate-x-1/2">
            {quien}
          </p>
        ) : null}

        {transmisionEnVivo ? (
          <div
            role="status"
            className="animate-pulse rounded-full border border-emerald-400 bg-emerald-600 px-3 py-1 text-xs font-black uppercase tracking-wide text-white shadow-md"
          >
            🎙️ Modulando: {transmisionEnVivo.etiquetaZello || transmisionEnVivo.autor}
          </div>
        ) : null}
      </div>

      {/* Segunda fila: Menú abajo a la izquierda + Vistas + Pantalla completa + Salir */}
      <div className="flex flex-wrap items-center gap-2">
        {vista === "administrador" ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Menú de administración"
                title={esSupervisor ? "Opciones de Supervisor" : "Opciones de Administrador"}
                className="inline-flex shrink-0 items-center gap-2 rounded-lg border bg-background px-3 py-1.5 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
              >
                <Menu className="size-4" aria-hidden />
                <span>Menú</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuLabel>
                {esSupervisor ? "Panel de Supervisor" : "Panel de Administración"}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {seccionesVisibles.map((s) => {
                const Icono = ICONOS_ADMIN[s.id];
                return (
                  <DropdownMenuItem key={s.id} asChild>
                    <Link
                      to="/"
                      search={{ vista: "administrador", seccion: s.id }}
                      className="flex w-full cursor-pointer items-center gap-2"
                    >
                      <Icono className="size-4 text-primary" aria-hidden />
                      <span>{s.nombre}</span>
                    </Link>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}

        <nav
          aria-label="Selector de vista"
          className="ml-auto flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2"
        >
         <div className="flex min-w-0 gap-1 overflow-x-auto rounded-lg border bg-background p-1">
            {vistasVisibles.map((v) => (
              <Link
                key={v.id}
                to="/"
                search={{ vista: v.id }}
                aria-current={v.id === vista ? "page" : undefined}
                className={cn(
                  "whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  v.id === vista
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                )}
              >
                {v.id === "administrador" && esSupervisor ? "Supervisor" : v.nombre}
              </Link>
            ))}
          </div>

          {(vista === "administrador" || vista === "central") ? (
            <button
              type="button"
              onClick={() => void alternarPantallaCompleta()}
              title={pantallaCompleta ? "Volver a pantalla normal" : "Expandir a pantalla completa"}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border bg-background px-2.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-accent"
            >
              {pantallaCompleta ? (
                <>
                  <Square className="size-3.5" />
                  <span className="hidden xl:inline">Pantalla normal</span>
                </>
              ) : (
                <>
                  <Maximize2 className="size-3.5" />
                  <span className="hidden xl:inline">Pantalla completa</span>
                </>
              )}
            </button>
          ) : null}

          {(vista === "administrador" || vista === "central") && staff && onCerrarSesion ? (
            <button
              type="button"
              onClick={onCerrarSesion}
              title={`Cerrar sesión (${staff.nombre})`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-1.5 text-xs font-semibold text-destructive transition-colors hover:bg-destructive hover:text-destructive-foreground"
            >
              <LogOut className="size-3.5" />
              Salir ({staff.usuario})
            </button>
          ) : null}
        </nav>
      </div>
    </header>
  );
}