import { LogOut } from "lucide-react";
import { useMemo } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { buscarUsuarioPorClave } from "@/lib/dispatch/acciones";
import { useDespacho } from "@/lib/dispatch/store";
import type { Rol } from "@/lib/dispatch/types";

import { CommsPanel } from "./CommsPanel";
import { LoginAcceso } from "./LoginAcceso";
import { MapPanel } from "./MapPanel";

function posicionInicial(
  respaldo: { lat: number; lng: number },
  listo: (pos: { lat: number; lng: number }) => void,
) {
  if (!navigator.geolocation) {
    listo(respaldo);
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (p) => listo({ lat: p.coords.latitude, lng: p.coords.longitude }),
    () => listo(respaldo),
    { timeout: 5000 },
  );
}

export function CharlyView() {
  const { estado, acciones } = useDespacho();
  const charly = estado.usuarios.find((u) => u.rol === "charly" && u.id === estado.sesion.charlyId);

  const destinatarios = useMemo(() => {
    if (!charly) return [];
    return estado.usuarios
      .filter((u) => {
        if (u.rol === "central" || u.rol === "administrador") return true;
        return u.rol === "charly" && u.ingresado && u.id !== charly.id;
      })
      .map((u) => ({
        id: u.id,
        nombre: u.nombre,
        rol: u.rol as Rol,
      }));
  }, [estado.usuarios, charly]);

  if (!charly) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center p-4">
        <LoginAcceso
          titulo="Charly"
          detalle="Ingresa tu usuario y contraseña para iniciar el turno y encender tu ubicación."
          ejemplo="charly.sur / sur123"
          onEntrar={(usuario, clave) => {
            const u = buscarUsuarioPorClave(estado, usuario, clave);
            if (!u || u.rol !== "charly") return "Usuario o contraseña incorrectos";
            posicionInicial({ lat: u.lat, lng: u.lng }, (pos) => {
              acciones.iniciarTurnoCharly(u.id, pos);
              toast.success(`${u.nombre} inició turno`);
            });
            return null;
          }}
        />
      </div>
    );
  }

  return (
    <div className="grid min-h-0 flex-1 grid-cols-[72%_1fr] gap-0 overflow-hidden">
      <MapPanel
        className="h-full min-h-0 w-full"
        autorVoz={{ id: charly.id, nombre: charly.nombre, rol: "charly" }}
      />
      <aside
        aria-label="Panel de Charly"
        className="flex h-full min-h-0 flex-col gap-2 overflow-hidden border-l bg-panel p-2.5"
      >
        <div className="shrink-0 space-y-2">
          <p className="truncate text-sm font-semibold">{charly.nombre}</p>
          <p className="text-xs font-semibold uppercase tracking-wide text-success">
            Activo / en turno
          </p>
          <Button
            className="w-full"
            variant="destructive"
            onClick={() => acciones.finalizarTurnoCharly(charly.id)}
          >
            <LogOut aria-hidden /> Finalizar Turno / Registrar Salida
          </Button>
        </div>
        <CommsPanel
          key={charly.id}
          className="min-h-0 flex-1"
          titulo="Mensajería privada (texto y voz)"
          autor={{ id: charly.id, nombre: charly.nombre, rol: "charly" }}
          destinatarios={destinatarios}
        />
      </aside>
    </div>
  );
}
