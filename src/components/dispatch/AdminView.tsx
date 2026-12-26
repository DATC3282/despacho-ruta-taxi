import { Link } from "@tanstack/react-router";
import {
  ClipboardList,
  Clock,
  Map as MapIcon,
  Pencil,
  Plus,
  Printer,
  Settings,
  ShieldCheck,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import { nuevoId, useDespacho } from "@/lib/dispatch/store";
import {
  CENTRO_GUAYAQUIL,
  ETIQUETA_ROL,
  type RolUsuario,
  type Usuario,
} from "@/lib/dispatch/types";
import { SECCIONES, type Seccion } from "@/lib/dispatch/vistas";

import { AlertsPanel } from "./AlertsPanel";
import { BitacoraTurnos } from "./BitacoraTurnos";
import { ColaSalida } from "./ColaSalida";
import { CommsPanel } from "./CommsPanel";
import { Configuracion } from "./Configuracion";
import { ControlComunicacion } from "./ControlComunicacion";
import { GestionRegistros } from "./GestionRegistros";
import { Informes } from "./Informes";
import { MapPanel } from "./MapPanel";
import { Selector } from "./comunes";

const ICONOS: Record<Seccion, LucideIcon> = {
  mapa: MapIcon,
  registros: ClipboardList,
  bitacora: Clock,
  usuarios: ShieldCheck,
  configuracion: Settings,
  informes: Printer,
};

function Campo({
  etiqueta,
  valor,
  onChange,
  requerido = true,
  max = 100,
  tipo = "text",
}: {
  etiqueta: string;
  valor: string;
  onChange: (v: string) => void;
  requerido?: boolean;
  max?: number;
  tipo?: string;
}) {
  const id = `campo-${etiqueta.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{etiqueta}</Label>
      <Input
        id={id}
        type={tipo}
        value={valor}
        required={requerido}
        maxLength={max}
        onChange={(ev) => onChange(ev.target.value)}
      />
    </div>
  );
}

function CampoSelector({
  etiqueta,
  valor,
  onChange,
  children,
}: {
  etiqueta: string;
  valor: string;
  onChange: (v: string) => void;
  children: ReactNode;
}) {
  const id = `campo-${etiqueta.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{etiqueta}</Label>
      <Selector id={id} value={valor} onChange={(ev) => onChange(ev.target.value)}>
        {children}
      </Selector>
    </div>
  );
}

function Formulario({
  titulo,
  abierto,
  onCerrar,
  onGuardar,
  children,
}: {
  titulo: string;
  abierto: boolean;
  onCerrar: () => void;
  onGuardar: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog open={abierto} onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <form
          className="space-y-4"
          onSubmit={(ev) => {
            ev.preventDefault();
            onGuardar();
            onCerrar();
            toast.success("Registro guardado");
          }}
        >
          <DialogHeader>
            <DialogTitle>{titulo}</DialogTitle>
            <DialogDescription>Completa los datos y guarda.</DialogDescription>
          </DialogHeader>
          {children}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onCerrar}>
              Cancelar
            </Button>
            <Button type="submit">Guardar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Acciones({
  nombre,
  onEditar,
  onEliminar,
}: {
  nombre: string;
  onEditar: () => void;
  onEliminar: () => void;
}) {
  return (
    <div className="flex justify-end gap-1">
      <Button size="icon" variant="ghost" aria-label={`Editar ${nombre}`} onClick={onEditar}>
        <Pencil aria-hidden />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        aria-label={`Eliminar ${nombre}`}
        onClick={() => {
          if (window.confirm(`¿Eliminar ${nombre}?`)) onEliminar();
        }}
      >
        <Trash2 className="text-destructive" aria-hidden />
      </Button>
    </div>
  );
}

type UsuarioConClave = Usuario & { clave?: string };

const usuarioVacio = (): UsuarioConClave => ({
  id: nuevoId(),
  nombre: "",
  cedula: "",
  telefono: "",
  usuario: "",
  clave: "",
  rol: "central",
  punto: "",
  lat: CENTRO_GUAYAQUIL[0],
  lng: CENTRO_GUAYAQUIL[1],
  comunicacion: true,
  ingresado: false,
});
function Usuarios() {
  const { estado, acciones } = useDespacho();
  const [f, setF] = useState<UsuarioConClave | null>(null);
  const [listaNube, setListaNube] = useState<UsuarioConClave[] | null>(null);

  const recargarNube = async () => {
    if (!supabase) return;
    const { data } = await supabase.from("usuarios").select("*").order("nombre");
    if (Array.isArray(data)) {
      setListaNube(
        data.map((r) => ({
          id: String(r.id),
          nombre: String(r.nombre ?? ""),
          cedula: String(r.cedula ?? ""),
          telefono: String(r.telefono ?? ""),
          usuario: String(r.usuario ?? ""),
          clave: String(r.clave ?? ""),
          rol: (r.rol as RolUsuario) || "central",
          punto: String(r.punto ?? ""),
          lat: Number(r.lat ?? CENTRO_GUAYAQUIL[0]),
          lng: Number(r.lng ?? CENTRO_GUAYAQUIL[1]),
          comunicacion: r.comunicacion !== false,
          ingresado: Boolean(r.ingresado),
        })),
      );
    }
  };

  useState(() => {
    void recargarNube();
  });

  const usuariosMostrados: UsuarioConClave[] = listaNube ?? estado.usuarios;

  const guardarEnNube = async (u: UsuarioConClave) => {
    acciones.guardarUsuario(u);
    if (!supabase) return;
    const fila: Record<string, unknown> = {
      id: u.id,
      nombre: u.nombre.trim(),
      cedula: u.cedula.trim(),
      telefono: u.telefono.trim(),
      usuario: u.usuario.trim().toLowerCase(),
      rol: u.rol,
      punto: u.punto?.trim() ?? "",
      lat: u.lat,
      lng: u.lng,
      comunicacion: u.comunicacion,
      ingresado: u.ingresado,
    };
    if (u.clave && u.clave.trim()) {
      fila.clave = u.clave.trim();
    }
    const { error } = await supabase.from("usuarios").upsert(fila);
    if (error) {
      toast.error(`Error al guardar en Supabase: ${error.message}`);
    } else {
      await recargarNube();
    }
  };

  const eliminarEnNube = async (id: string) => {
    acciones.eliminarUsuario(id);
    if (!supabase) return;
    await supabase.from("usuarios").delete().eq("id", id);
    await recargarNube();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <h1 className="truncate font-display text-3xl font-bold uppercase tracking-wide">
            Usuarios del Sistema
          </h1>
          <p className="text-sm text-muted-foreground">{usuariosMostrados.length} registrados</p>
        </div>
        <Button onClick={() => setF(usuarioVacio())}>
          <Plus aria-hidden /> Nuevo usuario
        </Button>
      </div>
      <div className="overflow-x-auto rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Cédula</TableHead>
              <TableHead>Teléfono</TableHead>
              <TableHead>Usuario</TableHead>
              <TableHead>Contraseña</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Punto de control</TableHead>
              <TableHead>Comunicación</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {usuariosMostrados.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="font-medium">{u.nombre}</TableCell>
                <TableCell className="font-mono">{u.cedula || "—"}</TableCell>
                <TableCell className="font-mono">{u.telefono || "—"}</TableCell>
                <TableCell className="font-mono">{u.usuario}</TableCell>
                <TableCell className="font-mono">{u.clave ? "••••••" : "Sin clave"}</TableCell>
                <TableCell>{ETIQUETA_ROL[u.rol]}</TableCell>
                <TableCell>{u.rol === "charly" ? u.punto : "—"}</TableCell>
                <TableCell>
                  {u.rol === "charly" ? (
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={u.comunicacion}
                        aria-label={`Comunicación de ${u.nombre}`}
                        onCheckedChange={(v) => acciones.comunicacionCharly(u.id, v)}
                      />
                      <span className="text-sm">{u.comunicacion ? "Habilitada" : "Bloqueada"}</span>
                    </div>
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell>
                  <Acciones
                    nombre={u.nombre}
                    onEditar={() => setF(u)}
                    onEliminar={() => void eliminarEnNube(u.id)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Formulario
        titulo="Usuario del Sistema"
        abierto={f !== null}
        onCerrar={() => setF(null)}
        onGuardar={() => f && void guardarEnNube(f)}
      >
        {f ? (
          <>
            <Campo etiqueta="Nombre" valor={f.nombre} onChange={(nombre) => setF({ ...f, nombre })} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo
                etiqueta="Cédula"
                valor={f.cedula}
                max={13}
                requerido={false}
                onChange={(cedula) => setF({ ...f, cedula })}
              />
              <Campo
                etiqueta="Teléfono"
                valor={f.telefono}
                max={15}
                tipo="tel"
                requerido={false}
                onChange={(telefono) => setF({ ...f, telefono })}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo
                etiqueta="Usuario"
                valor={f.usuario}
                max={40}
                onChange={(usuario) => setF({ ...f, usuario })}
              />
              <Campo
                etiqueta="Contraseña"
                valor={f.clave ?? ""}
                max={50}
                tipo="text"
                requerido={!f.clave}
                onChange={(clave) => setF({ ...f, clave })}
              />
            </div>
            <CampoSelector
              etiqueta="Rol"
              valor={f.rol}
              onChange={(v) => setF({ ...f, rol: v as RolUsuario })}
            >
              <option value="administrador">Administrador</option>
              <option value="central">Central</option>
              <option value="charly">Charly</option>
            </CampoSelector>
            {f.rol === "charly" ? (
              <Campo
                etiqueta="Punto de control"
                valor={f.punto}
                onChange={(punto) => setF({ ...f, punto })}
              />
            ) : null}
          </>
        ) : null}
      </Formulario>
    </div>
  );
}
function Monitoreo() {
  const { estado } = useDespacho();
  const [tab, setTab] = useState<"despacho" | "mensajes" | "control">("despacho");
  const admin = estado.usuarios.find((u) => u.rol === "administrador");
  const autor = {
    id: admin?.id ?? null,
    nombre: admin?.nombre ?? "Administrador",
    rol: "administrador" as const,
  };
  return (
    <div className="grid min-h-0 flex-1 grid-cols-[72%_28%] overflow-hidden">
      <MapPanel className="h-full min-h-0" autorVoz={autor} />
      <aside
        aria-label="Monitoreo"
        className="flex h-full min-h-0 flex-col overflow-hidden border-l bg-panel p-2.5"
      >
        <div className="mb-2 grid shrink-0 grid-cols-3 gap-1 rounded-lg bg-muted p-1">
          <button
            type="button"
            onClick={() => setTab("despacho")}
            className={cn(
              "rounded-md px-2 py-1 text-xs font-semibold transition-colors",
              tab === "despacho"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Despacho
          </button>
          <button
            type="button"
            onClick={() => setTab("mensajes")}
            className={cn(
              "rounded-md px-2 py-1 text-xs font-semibold transition-colors",
              tab === "mensajes"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Mensajes
          </button>
          <button
            type="button"
            onClick={() => setTab("control")}
            className={cn(
              "rounded-md px-2 py-1 text-xs font-semibold transition-colors",
              tab === "control"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Radio / Red
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto space-y-3 pr-0.5">
          {tab === "despacho" ? (
            <>
              <AlertsPanel />
              <ColaSalida />
            </>
          ) : null}
          {tab === "mensajes" ? (
            <CommsPanel className="h-full min-h-0" autor={autor} />
          ) : null}
          {tab === "control" ? <ControlComunicacion conRadio /> : null}
        </div>
      </aside>
    </div>
  );
}

export function AdminView({ seccion }: { seccion: Seccion }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <nav
        aria-label="Menú de administración"
        className="flex shrink-0 gap-1 overflow-x-auto border-b bg-sidebar p-2 md:w-52 md:flex-col md:border-b-0 md:border-r"
      >
        {SECCIONES.map((s) => {
          const Icono = ICONOS[s.id];
          return (
            <Link
              key={s.id}
              to="/"
              search={{ vista: "administrador", seccion: s.id }}
              aria-current={s.id === seccion ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium",
                s.id === seccion
                  ? "bg-sidebar-accent text-primary"
                  : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              )}
            >
              <Icono className="size-4 shrink-0" aria-hidden />
              {s.nombre}
            </Link>
          );
        })}
      </nav>
      {seccion === "mapa" ? (
        <Monitoreo />
      ) : (
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto p-4 md:p-6">
          {seccion === "registros" ? <GestionRegistros key="reg" pestanaInicial="conductores" /> : null}
          {seccion === "bitacora" ? <BitacoraTurnos /> : null}
          {seccion === "usuarios" ? <Usuarios /> : null}
          {seccion === "configuracion" ? <Configuracion /> : null}
          {seccion === "informes" ? <Informes /> : null}
        </main>
      )}
    </div>
  );
}
