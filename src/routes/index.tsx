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
  validateSearch: (search: Record<string, unknown>): { vista?: Vista; seccion?: Seccion } => {
    const vista = search["vista"];
    const seccion = search["seccion"];
    return {
      ...(esVista(vista) ? { vista } : {}),
      ...(esSeccion(seccion) ? { seccion } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "Despacho GYE — Monitoreo y despacho de transporte" },
      {
        name: "description",
        content:
          "Centro de control para monitorear y despachar unidades de ruta y taxi en Guayaquil: mapa en vivo, alertas, radio y app del conductor.",
      },
      { property: "og:title", content: "Despacho GYE — Monitoreo y despacho de transporte" },
      {
        property: "og:description",
        content: "Mapa en vivo, despacho de salidas, alertas y radio para flotas de ruta y taxi.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Contenido({ vista, seccion }: { vista: Vista; seccion: Seccion }) {
  const { estado } = useDespacho();
  useTema(estado.tema);

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <TopBar vista={vista} />
      {vista === "administrador" ? <AdminView seccion={seccion} /> : null}
      {vista === "central" ? <CentralView /> : null}
      {vista === "charly" ? <CharlyView /> : null}
      {vista === "conductor" ? <ConductorView /> : null}
      {vista === "pasajero" ? <PasajeroView /> : null}
    </div>
  );
}

function Index() {
  const { vista = "central", seccion = "mapa" } = Route.useSearch();
  return (
    <DespachoProvider>
      <Contenido vista={vista} seccion={seccion} />
    </DespachoProvider>
  );
}