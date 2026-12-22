import { ClientOnly } from "@tanstack/react-router";
import { Layers } from "lucide-react";
import { lazy, Suspense } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useDespacho } from "@/lib/dispatch/store";
import { ESTILOS_MAPA, type EstiloMapa } from "@/lib/dispatch/types";

import { cn } from "@/lib/utils";

import type { AutorVoz } from "./BotonZello";

const LiveMap = lazy(() => import("./LiveMap"));

function Cargando() {
  return (
    <div className="flex size-full items-center justify-center bg-panel text-sm text-muted-foreground">
      Cargando mapa…
    </div>
  );
}

export function MapPanel({
  className,
  autorVoz,
}: {
  className?: string | undefined;
  autorVoz?: AutorVoz | undefined;
}) {
  const { estado, acciones } = useDespacho();
  return (
    <div className={cn("relative isolate overflow-hidden", className)}>
      <ClientOnly fallback={<Cargando />}>
        <Suspense fallback={<Cargando />}>
          <LiveMap autorVoz={autorVoz} />
        </Suspense>
      </ClientOnly>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            size="icon"
            variant="secondary"
            aria-label="Estilo del mapa"
            className="absolute right-2 top-2 z-[1000] border shadow-sm"
          >
            <Layers aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Estilo del mapa</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={estado.estiloMapa}
            onValueChange={(v) => acciones.estiloMapa(v as EstiloMapa)}
          >
            {ESTILOS_MAPA.map((e) => (
              <DropdownMenuRadioItem key={e.id} value={e.id}>
                {e.nombre}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <ul className="pointer-events-none absolute bottom-6 left-2 z-[1000] flex flex-wrap gap-x-3 gap-y-1 rounded-md border bg-background/85 px-2 py-1 text-[11px]">
        <li className="flex items-center gap-1">
          <span className="size-2.5 rounded-full bg-ruta" aria-hidden /> Ruta
        </li>
        <li className="flex items-center gap-1">
          <span className="size-2.5 rounded-full bg-taxi" aria-hidden /> Taxi
        </li>
        <li className="flex items-center gap-1">
          <span className="size-2.5 rounded-full border border-dashed border-warning" aria-hidden />
          Sin señal
        </li>
        <li className="flex items-center gap-1">
          <span className="size-2.5 rounded-full bg-destructive" aria-hidden /> Pánico
        </li>
      </ul>
    </div>
  );
}
