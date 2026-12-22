import {
  ClipboardList,
  KeyRound,
  Map as MapIcon,
  MessageSquare,
  Send,
} from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";
import { useDespacho } from "@/lib/dispatch/store";

import { AlertsPanel } from "./AlertsPanel";
import { AsignacionRapida } from "./ColaSalida";
import { CommsPanel } from "./CommsPanel";
import { DespachoPinPanel } from "./DespachoPinPanel";
import { GestionRegistros } from "./GestionRegistros";
import { MapPanel } from "./MapPanel";

type PestanaDerecha = "despacho" | "pedidos" | "mensajes";

function BadgeContador({
  cantidad,
  urgente = false,
}: {
  cantidad: number;
  urgente?: boolean;
}) {
  if (cantidad <= 0) return null;
  return (
    <span
      className={cn(
        "inline-flex min-w-4 items-center justify-center rounded-full px-1 font-mono text-[10px] font-bold leading-4",
        urgente
          ? "bg-warning text-warning-foreground"
          : "bg-secondary text-secondary-foreground",
      )}
    >
      {cantidad}
    </span>
  );
}

export function CentralView() {
  const { estado } = useDespacho();
  const [modoVista, setModoVista] = useState<"monitoreo" | "registros">("monitoreo");
  const [pestana, setPestana] = useState<PestanaDerecha>("despacho");

  const operador = estado.usuarios.find((u) => u.rol === "central");
  const autor = {
    id: operador?.id ?? null,
    nombre: operador?.nombre ?? "Central",
    rol: "central" as const,
  };

  const alertasActivas = estado.alertas.filter((a) => !a.atendida).length;
  const pedidosActivos =
    estado.solicitudes.filter((s) => s.estado === "pendiente" || s.estado === "asignada").length;
  const totalMensajes = estado.mensajes.filter((m) => m.canal === "operaciones").length;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div
        role="tablist"
        aria-label="Módulos de Central"
        className="flex shrink-0 gap-1 border-b bg-sidebar px-3 py-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={modoVista === "monitoreo"}
          onClick={() => setModoVista("monitoreo")}
          className={cn(
            "flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold uppercase tracking-wide transition-colors",
            modoVista === "monitoreo"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-secondary hover:text-foreground",
          )}
        >
          <MapIcon className="size-3.5" aria-hidden />
          Monitoreo y Despacho
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={modoVista === "registros"}
          onClick={() => setModoVista("registros")}
          className={cn(
            "flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold uppercase tracking-wide transition-colors",
            modoVista === "registros"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-secondary hover:text-foreground",
          )}
        >
          <ClipboardList className="size-3.5" aria-hidden />
          Gestión de Registros
        </button>
      </div>

      {modoVista === "registros" ? (
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto p-4 md:p-5">
          <GestionRegistros />
        </main>
      ) : (
        <div className="grid h-[calc(100vh-115px)] min-h-0 flex-1 grid-cols-[72%_1fr] gap-3 overflow-hidden md:grid-cols-[72%_1fr]">
          <MapPanel className="h-full min-h-0 w-full" autorVoz={autor} />

          <aside
            aria-label="Panel operativo"
            className="flex h-full min-h-0 flex-col overflow-y-auto border-l bg-panel"
          >
            <div
              role="tablist"
              aria-label="Secciones del panel operativo"
              className="sticky top-0 z-10 grid shrink-0 grid-cols-3 gap-1 border-b bg-card p-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={pestana === "despacho"}
                onClick={() => setPestana("despacho")}
                className={cn(
                  "flex items-center justify-center gap-1 rounded-md px-1.5 py-1.5 text-[11px] font-semibold transition-colors",
                  pestana === "despacho"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <Send className="size-3 shrink-0" aria-hidden />
                <span>Despacho</span>
                <BadgeContador cantidad={alertasActivas} urgente={pestana !== "despacho"} />
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={pestana === "pedidos"}
                onClick={() => setPestana("pedidos")}
                className={cn(
                  "flex items-center justify-center gap-1 rounded-md px-1.5 py-1.5 text-[11px] font-semibold transition-colors",
                  pestana === "pedidos"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <KeyRound className="size-3 shrink-0" aria-hidden />
                <span className="truncate">Pedidos &amp; PIN</span>
                <BadgeContador cantidad={pedidosActivos} urgente={pestana !== "pedidos"} />
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={pestana === "mensajes"}
                onClick={() => setPestana("mensajes")}
                className={cn(
                  "flex items-center justify-center gap-1 rounded-md px-1.5 py-1.5 text-[11px] font-semibold transition-colors",
                  pestana === "mensajes"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <MessageSquare className="size-3 shrink-0" aria-hidden />
                <span>Mensajes</span>
                <BadgeContador cantidad={totalMensajes} />
              </button>
            </div>

            {pestana === "despacho" ? (
              <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-2.5">
                <AlertsPanel compacto />
                <AsignacionRapida />
              </div>
            ) : pestana === "pedidos" ? (
              <div className="min-h-0 flex-1 overflow-y-auto p-2.5">
                <DespachoPinPanel />
              </div>
            ) : (
              <div className="flex min-h-0 flex-1 flex-col p-2.5">
                <CommsPanel className="min-h-0 flex-1" autor={autor} />
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
