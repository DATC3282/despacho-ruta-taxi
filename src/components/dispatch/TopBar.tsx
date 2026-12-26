import { Link } from "@tanstack/react-router";

import { cn } from "@/lib/utils";
import { useDespacho } from "@/lib/dispatch/store";
import { VISTAS, type Vista } from "@/lib/dispatch/vistas";

function leerRolStaff(): string {
  try {
    const raw = localStorage.getItem("sigo_staff_sesion_v1");
    if (!raw) return "";
    const parsed = JSON.parse(raw) as { rol?: string };
    return String(parsed.rol ?? "").toLowerCase();
  } catch {
    return "";
  }
}

/** Nombre mostrado al centro de la cabecera según la vista activa. */
export function TopBar({ vista }: { vista: Vista }) {
  const { estado } = useDespacho();
  const { nombreApp, logoSistema, sesion, usuarios, conductores, unidades, clientes } = estado;

  const rolStaff = leerRolStaff();
  const esAdmin = rolStaff === "administrador" || rolStaff === "admin";
  const vistasVisibles = esAdmin ? VISTAS : VISTAS.filter((v) => v.id === vista);

  let quien = "";
  if (vista === "administrador") {
    quien = usuarios.find((u) => u.rol === "administrador")?.nombre ?? "";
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
    <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b bg-panel px-4 py-2">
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
        <p className="mx-auto hidden font-display text-lg font-semibold uppercase tracking-wide sm:block">
          {quien}
        </p>
      ) : null}
      <nav
        aria-label="Selector de vista"
        className={cn("flex min-w-0 items-center gap-2", !quien && "flex-1")}
      >
        <span className="hidden text-xs uppercase tracking-widest text-muted-foreground lg:inline">
          Vista
        </span>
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
              {v.nombre}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}