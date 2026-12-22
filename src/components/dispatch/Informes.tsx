import {
  AlertTriangle,
  Car,
  DatabaseBackup,
  HardDriveDownload,
  History,
  UserCheck,
  Users,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useDespacho } from "@/lib/dispatch/store";
import { supabase } from "@/lib/supabase";

import { TituloPanel } from "./comunes";

export function Informes() {
  const { estado } = useDespacho();
  const { conductores, unidades, clientes, asistencias, alertas, mensajes, solicitudes } = estado;
  const [limpiandoNube, setLimpiandoNube] = useState(false);

  const enRuta = unidades.filter((u) => u.modalidad === "ruta").length;
  const enTaxi = unidades.filter((u) => u.modalidad === "taxi").length;
  const desconectadas = unidades.filter((u) => u.desconectada).length;
  const pendientes = clientes.filter((c) => c.verificacion === "pendiente").length;
  const alertasActivas = alertas.filter((a) => !a.atendida).length;

  const tarjetas = [
    { etiqueta: "Conductores", valor: conductores.length, icono: Users, detalle: "Registrados" },
    {
      etiqueta: "Unidades",
      valor: unidades.length,
      icono: Car,
      detalle: `${enRuta} ruta · ${enTaxi} taxi · ${desconectadas} desc.`,
    },
    {
      etiqueta: "Pasajeros",
      valor: clientes.length,
      icono: UserCheck,
      detalle: pendientes ? `${pendientes} por verificar` : "Al día",
    },
    { etiqueta: "Turnos", valor: asistencias.length, icono: History, detalle: "En bitácora" },
    {
      etiqueta: "Alertas",
      valor: alertas.length,
      icono: AlertTriangle,
      detalle: alertasActivas ? `${alertasActivas} sin atender` : "Sin pendientes",
    },
  ];

  const descargarRespaldoDiscoDuro = () => {
    const fecha = new Date().toISOString().slice(0, 10);
    const paqueteRespaldo = {
      sistema: estado.nombreApp,
      fechaRespaldo: new Date().toLocaleString("es-EC"),
      resumen: {
        conductores: conductores.length,
        unidades: unidades.length,
        pasajeros: clientes.length,
        solicitudes: solicitudes.length,
        turnosBitacora: asistencias.length,
        alertas: alertas.length,
        mensajes: mensajes.length,
      },
      datos: {
        conductores,
        unidades,
        pasajeros: clientes,
        solicitudes,
        usuarios: estado.usuarios,
        asistencias,
        alertas,
        mensajes,
        rutasMapa: estado.rutasMapa,
      },
    };

    const blob = new Blob([JSON.stringify(paqueteRespaldo, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = `Respaldo_${estado.nombreApp.replace(/\s+/g, "_")}_${fecha}.json`;
    enlace.click();
    URL.revokeObjectURL(url);
    toast.success("Respaldo descargado al disco duro de Central");
  };

  const liberarEspacioNube = async () => {
    descargarRespaldoDiscoDuro();
    if (!supabase) {
      toast.info("Respaldo local guardado. Conecta Supabase para limpiar registros en la nube.");
      return;
    }
    const confirmar = window.confirm(
      "Ya se descargó el respaldo completo a tu disco duro. ¿Deseas borrar de la nube las alertas atendidas, solicitudes finalizadas y mensajes antiguos para liberar espacio?",
    );
    if (!confirmar) return;

    setLimpiandoNube(true);
    try {
      await Promise.all([
        supabase.from("alertas").delete().eq("atendida", true),
        supabase.from("solicitudes").delete().eq("estado", "finalizada"),
        supabase.from("mensajes").delete().neq("id", ""),
      ]);
      toast.success("Espacio liberado en Supabase. Tu respaldo quedó seguro en el disco duro de Central.");
    } catch {
      toast.error("No se pudo limpiar la nube en este momento");
    } finally {
      setLimpiandoNube(false);
    }
  };
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold uppercase tracking-wide">
          Informes y Respaldos
        </h1>
        <p className="text-sm text-muted-foreground">
          Resumen general, exportación de datos y respaldo en el disco duro de Central.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {tarjetas.map((t) => {
          const Icono = t.icono;
          return (
            <div key={t.etiqueta} className="rounded-lg border bg-card p-3">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-xs uppercase tracking-widest">{t.etiqueta}</span>
                <Icono className="size-4" aria-hidden />
              </div>
              <p className="mt-1 font-mono text-2xl font-bold">{t.valor}</p>
              <p className="text-xs text-muted-foreground">{t.detalle}</p>
            </div>
          );
        })}
      </div>

      <div className="space-y-3 rounded-lg border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <TituloPanel>Respaldo al Disco Duro de Central y Limpieza de Nube</TituloPanel>
            <p className="text-xs text-muted-foreground">
              Descarga una copia completa de conductores, unidades, pasajeros con referidos, bitácoras y solicitudes directamente a tu PC antes de liberar espacio en Supabase.
            </p>
          </div>
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
              supabase
                ? "bg-success/15 text-success"
                : "bg-amber-500/15 text-amber-600"
            }`}
          >
            {supabase ? "Nube Supabase Conectada" : "Modo Local"}
          </span>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <Button type="button" onClick={descargarRespaldoDiscoDuro}>
            <HardDriveDownload className="mr-2 size-4" />
            Descargar Respaldo Completo al Disco Duro (.JSON)
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={limpiandoNube}
            onClick={() => void liberarEspacioNube()}
          >
            <DatabaseBackup className="mr-2 size-4" />
            {limpiandoNube
              ? "Liberando espacio..."
              : "Respaldar en PC y Liberar Espacio en Nube"}
          </Button>
        </div>
      </div>

      <div className="space-y-2 rounded-lg border bg-card p-4">
        <TituloPanel>Últimos Turnos Registrados en Bitácora</TituloPanel>
        {asistencias.length === 0 ? (
          <p className="text-xs text-muted-foreground">Aún no hay turnos registrados.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="py-2">Fecha</th>
                  <th className="py-2">Nombre</th>
                  <th className="py-2">Rol / Alias</th>
                  <th className="py-2">Ingreso</th>
                  <th className="py-2">Salida</th>
                  <th className="py-2">Punto / Ubicación</th>
                </tr>
              </thead>
              <tbody>
                {asistencias.slice(0, 15).map((a) => (
                  <tr key={a.id} className="border-b last:border-0">
                    <td className="py-2 font-mono">{a.fecha}</td>
                    <td className="py-2 font-semibold">{a.nombre}</td>
                    <td className="py-2 uppercase">
                      {a.rol} {a.alias ? `(${a.alias})` : ""}
                    </td>
                    <td className="py-2 font-mono">{a.ingreso}</td>
                    <td className="py-2 font-mono">{a.salida ?? "En turno"}</td>
                    <td className="py-2 text-muted-foreground">{a.punto || a.ubicacion}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}