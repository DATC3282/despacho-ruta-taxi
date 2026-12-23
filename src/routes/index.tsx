import { createFileRoute } from "@tanstack/react-router";

import { AdminView } from "@/components/dispatch/AdminView";
import { CentralView } from "@/components/dispatch/CentralView";
import { CharlyView } from "@/components/dispatch/CharlyView";
import { ConductorView } from "@/components/dispatch/ConductorView";
import { PasajeroView } from "@/components/dispatch/PasajeroView";
import { TopBar } from "@/components/dispatch/TopBar";
import { DespachoProvider, useDespacho } from "@/lib/dispatch/store";
import { esSeccion, esVista, type Seccion, type Vista } from "@/lib/dispatch/vistas";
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
      { title: "Alianza 46 — Despacho y Transporte Seguro" },
      {
        name: "description",
        content:
          "Plataforma de monitoreo, despacho seguro con PIN y solicitud de ruta o taxi.",
      },
    ],
  }),
  component: Index,
});

function Contenido({ vista, seccion, modoApp }: { vista: Vista; seccion: Seccion; modoApp: boolean }) {
  const { estado } = useDespacho();
  useTema(estado.tema);

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      {!modoApp ? <TopBar vista={vista} /> : null}
      {vista === "administrador" ? <AdminView seccion={seccion} /> : null}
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