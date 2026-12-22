import { FileDown } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { textoDuracion } from "@/lib/dispatch/acciones";
import { useDespacho } from "@/lib/dispatch/store";
import type { RolTurno } from "@/lib/dispatch/types";

import { Selector } from "./comunes";

function exportarCsv(filas: string[][]) {
  const csv = filas
    .map((fila) => fila.map((c) => `"${c.replaceAll('"', '""')}"`).join(","))
    .join("\r\n");
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "bitacora-turnos.csv";
  a.click();
  URL.revokeObjectURL(url);
}

/** Historial de ingreso y salida de turno, con filtro y exportación. */
export function BitacoraTurnos({ compacto = false }: { compacto?: boolean }) {
  const { estado } = useDespacho();
  const [rol, setRol] = useState<"todos" | RolTurno>("todos");
  const [fecha, setFecha] = useState("");
  const [texto, setTexto] = useState("");

  const filas = useMemo(() => {
    const q = texto.trim().toLowerCase();
    return estado.asistencias.filter((a) => {
      if (rol !== "todos" && a.rol !== rol) return false;
      if (fecha && a.fecha !== fecha) return false;
      if (!q) return true;
      return (
        a.nombre.toLowerCase().includes(q) ||
        a.alias.toLowerCase().includes(q) ||
        a.ubicacion.toLowerCase().includes(q)
      );
    });
  }, [estado.asistencias, rol, fecha, texto]);

  const descargar = () => {
    exportarCsv([
      ["Rol", "Nombre", "Alias", "Fecha", "Ingreso", "Ubicación inicial", "Salida", "Duración"],
      ...filas.map((a) => [
        a.rol === "charly" ? "Charly" : "Conductor",
        a.nombre,
        a.alias || "—",
        a.fecha,
        a.ingreso,
        a.ubicacion,
        a.salida ?? "En turno",
        textoDuracion(a.duracionMin),
      ]),
    ]);
  };

  return (
    <section aria-label="Asistencia y bitácora de turnos" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2
            className={
              compacto
                ? "font-display text-base font-bold uppercase tracking-wide"
                : "font-display text-2xl font-bold uppercase tracking-wide"
            }
          >
            Asistencia / Bitácora de turnos
          </h2>
          <p className="text-xs text-muted-foreground">{filas.length} registros</p>
        </div>
        <Button size="sm" variant="secondary" onClick={descargar}>
          <FileDown aria-hidden /> Exportar
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="bit-rol" className="text-xs">
            Rol
          </Label>
          <Selector id="bit-rol" value={rol} onChange={(ev) => setRol(ev.target.value as typeof rol)}>
            <option value="todos">Todos</option>
            <option value="charly">Charly</option>
            <option value="conductor">Conductor</option>
          </Selector>
        </div>
        <div className="space-y-1">
          <Label htmlFor="bit-fecha" className="text-xs">
            Fecha
          </Label>
          <Input
            id="bit-fecha"
            type="date"
            value={fecha}
            onChange={(ev) => setFecha(ev.target.value)}
            className="h-9"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="bit-texto" className="text-xs">
            Nombre o alias
          </Label>
          <Input
            id="bit-texto"
            value={texto}
            placeholder="Buscar"
            onChange={(ev) => setTexto(ev.target.value)}
            className="h-9"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Rol</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Alias</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Ingreso</TableHead>
              <TableHead>Ubicación inicial</TableHead>
              <TableHead>Salida</TableHead>
              <TableHead>Duración</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-muted-foreground">
                  Sin registros para este filtro.
                </TableCell>
              </TableRow>
            ) : (
              filas.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>{a.rol === "charly" ? "Charly" : "Conductor"}</TableCell>
                  <TableCell className="font-medium">{a.nombre}</TableCell>
                  <TableCell className="font-mono">{a.alias || "—"}</TableCell>
                  <TableCell className="font-mono">{a.fecha}</TableCell>
                  <TableCell className="font-mono">{a.ingreso}</TableCell>
                  <TableCell className="font-mono text-xs">{a.ubicacion}</TableCell>
                  <TableCell className="font-mono">{a.salida ?? "En turno"}</TableCell>
                  <TableCell>{textoDuracion(a.duracionMin)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
