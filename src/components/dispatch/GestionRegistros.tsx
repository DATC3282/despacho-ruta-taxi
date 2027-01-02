import {
  Bus,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  IdCard,
  MapPin,
  Megaphone,
  Pencil,
  Plus,
  Share2,
  Trash2,
  UserCheck,
  XCircle,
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
import { nuevoId, useDespacho } from "@/lib/dispatch/store";
import {
  CENTRO_GUAYAQUIL,
  ETIQUETA_VERIFICACION,
  type Cliente,
  type Conductor,
  type EstadoVerificacion,
  type Modalidad,
  type Unidad,
  type Usuario,
} from "@/lib/dispatch/types";

import { Foto, ModalidadBadge, Selector } from "./comunes";

export type PestanaRegistro = "conductores" | "unidades" | "charlys" | "pasajeros" | "usuarios";

const PESTANAS: {
  id: PestanaRegistro;
  etiqueta: string;
  icono: typeof IdCard;
  soloAdmin?: boolean;
}[] = [
  { id: "conductores", etiqueta: "Conductores", icono: IdCard },
  { id: "unidades", etiqueta: "Unidades", icono: Bus },
  { id: "charlys", etiqueta: "Charlys", icono: MapPin },
  { id: "pasajeros", etiqueta: "Pasajeros (App Usuario)", icono: UserCheck },
  { id: "usuarios", etiqueta: "Claves Admin / Sup / Central", icono: UserCheck, soloAdmin: true },
];

function Campo({
  id,
  etiqueta,
  valor,
  onChange,
  requerido = true,
  max = 100,
  tipo = "text",
  placeholder,
  lista,
}: {
  id: string;
  etiqueta: string;
  valor: string;
  onChange: (v: string) => void;
  requerido?: boolean;
  max?: number;
  tipo?: string;
  placeholder?: string;
  lista?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{etiqueta}</Label>
      <Input
        id={id}
        type={tipo}
        value={valor}
        required={requerido}
        maxLength={max}
        placeholder={placeholder}
        list={lista}
        onChange={(ev) => onChange(ev.target.value)}
      />
    </div>
  );
}

function CampoArchivoImagen({
  id,
  etiqueta,
  src,
  nombre,
  onChange,
  onVer,
}: {
  id: string;
  etiqueta: string;
  src: string | null;
  nombre: string;
  onChange: (url: string | null) => void;
  onVer: (titulo: string, url: string) => void;
}) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-md border bg-background/60 p-2">
      <button
        type="button"
        disabled={!src}
        onClick={() => src && onVer(`${etiqueta} · ${nombre || "Vista previa"}`, src)}
        className="group relative shrink-0 disabled:cursor-default"
        title={src ? "Click para ampliar" : "Sin imagen"}
      >
        <Foto src={src} nombre={nombre || etiqueta} className="size-14" />
        {src ? (
          <span className="absolute inset-0 flex items-center justify-center rounded-md bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
            <Eye className="size-4 text-white" aria-hidden />
          </span>
        ) : null}
      </button>
      <div className="min-w-0 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={id} className="text-xs font-semibold">
            {etiqueta}
          </Label>
          {src ? (
            <button
              type="button"
              className="text-[11px] font-medium text-destructive hover:underline"
              onClick={() => onChange(null)}
            >
              Quitar
            </button>
          ) : null}
        </div>
        <Input
          id={id}
          type="file"
          accept="image/*"
          className="h-8 text-xs"
          onChange={(ev) => {
            const archivo = ev.target.files?.[0];
            if (!archivo) return;
            if (archivo.size > 3 * 1024 * 1024) {
              toast.error("La imagen no debe superar 3 MB");
              ev.target.value = "";
              return;
            }
            const reader = new FileReader();
            reader.onload = () => {
              if (typeof reader.result === "string") onChange(reader.result);
            };
            reader.readAsDataURL(archivo);
          }}
        />
      </div>
    </div>
  );
}

function MiniaturaDoc({
  src,
  titulo,
  etiqueta,
  onVer,
}: {
  src: string | null | undefined;
  titulo: string;
  etiqueta: string;
  onVer: (titulo: string, url: string) => void;
}) {
  if (!src) {
    return <span className="text-xs text-muted-foreground">Sin carga</span>;
  }
  return (
    <button
      type="button"
      onClick={() => onVer(titulo, src)}
      className="group relative inline-flex items-center gap-1.5 rounded border p-0.5 text-xs hover:border-primary"
      aria-label={`Ver ${etiqueta}`}
    >
      <img src={src} alt={etiqueta} className="size-8 rounded object-cover" />
      <Eye className="mr-1 size-3.5 text-muted-foreground group-hover:text-primary" aria-hidden />
    </button>
  );
}
interface CredencialesAcceso {
  rol: "Conductor" | "Charly";
  nombre: string;
  usuario: string;
  clave: string;
  telefono?: string;
}

function ModalAccesoGenerado({
  datos,
  onCerrar,
}: {
  datos: CredencialesAcceso | null;
  onCerrar: () => void;
}) {
  if (!datos) return null;
  const urlApp = typeof window !== "undefined" ? window.location.origin : "";
  const mensaje =
    `🚕 *SIGO ALIANZA 46 — Acceso ${datos.rol}*\n\n` +
    `Hola *${datos.nombre}*, ya estás registrado en nuestra plataforma.\n\n` +
    `🔗 *Enlace de ingreso:* ${urlApp}\n` +
    `👤 *${datos.rol === "Conductor" ? "Cédula / Usuario" : "Usuario"}:* ${datos.usuario}\n` +
    `🔑 *Contraseña:* ${datos.clave}\n\n` +
    `📲 *Tip:* Abre el enlace en Chrome/Safari, entra a la pestaña *${datos.rol}*, inicia sesión y toca *"Agregar a pantalla de inicio"* para usarlo como App.`;

  const telLimpio = (datos.telefono ?? "").replace(/\D/g, "");
  const telIntl = telLimpio.startsWith("0")
    ? "593" + telLimpio.slice(1)
    : telLimpio.startsWith("593")
      ? telLimpio
      : "";
  const baseWa = "https://whatsapp.com" + "/send?";
  const urlWhatsapp = telIntl
    ? baseWa + "phone=" + telIntl + "&text=" + encodeURIComponent(mensaje)
    : baseWa + "text=" + encodeURIComponent(mensaje);

  return (
    <Dialog open={true} onOpenChange={(abierto) => !abierto && onCerrar()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-emerald-500">
            <CheckCircle2 className="size-5" /> {datos.rol} guardado con éxito
          </DialogTitle>
          <DialogDescription>
            Copia o envía directamente por WhatsApp el enlace y las credenciales de acceso:
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 rounded-xl border border-amber-400/40 bg-muted/40 p-3 text-xs">
          <p>
            <strong>Nombre:</strong> {datos.nombre}
          </p>
          <p>
            <strong>Enlace:</strong>{" "}
            <span className="font-mono text-primary underline">{urlApp}</span>
          </p>
          <p>
            <strong>Usuario / Cédula:</strong>{" "}
            <span className="font-mono font-bold">{datos.usuario}</span>
          </p>
          <p>
            <strong>Contraseña:</strong>{" "}
            <span className="font-mono font-bold">{datos.clave}</span>
          </p>
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            className="w-full sm:w-auto"
            onClick={() => {
              void navigator.clipboard?.writeText(mensaje);
              toast.success("Mensaje y enlace copiados al portapapeles");
            }}
          >
            <Copy className="mr-1.5 size-4" /> Copiar enlace y clave
          </Button>
          <Button
            type="button"
            className="w-full bg-emerald-600 font-bold text-white hover:bg-emerald-500 sm:w-auto"
            onClick={() => window.open(urlWhatsapp, "_blank", "noopener,noreferrer")}
          >
            <Share2 className="mr-1.5 size-4" /> Enviar por WhatsApp
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ModalFormulario({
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
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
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
            <DialogDescription>Completa los datos, carga los documentos y guarda.</DialogDescription>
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

function BotonesFila({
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

function BadgeVerificacion({ estado }: { estado: EstadoVerificacion }) {
  const Icono = estado === "verificado" ? CheckCircle2 : estado === "rechazado" ? XCircle : Clock;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
        estado === "verificado"
          ? "bg-success/15 text-success"
          : estado === "rechazado"
            ? "bg-destructive/15 text-destructive"
            : "bg-warning/15 text-warning",
      )}
    >
      <Icono className="size-3.5" aria-hidden />
      {ETIQUETA_VERIFICACION[estado]}
    </span>
  );
}

function BadgeCaducidadLicencia({ fecha }: { fecha?: string }) {
  if (!fecha) return <span className="text-xs text-muted-foreground">Sin fecha</span>;
  const hoy = new Date().toISOString().slice(0, 10);
  const vencida = fecha < hoy;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 font-mono text-xs font-semibold",
        vencida ? "bg-destructive/15 text-destructive" : "bg-success/15 text-success",
      )}
    >
      {fecha} {vencida ? "(Vencida)" : ""}
    </span>
  );
}
function TabConductores({ onVer }: { onVer: (titulo: string, url: string) => void }) {
  const { estado, acciones } = useDespacho();
  const [edit, setEdit] = useState<{ datos: Conductor; unidadId: string } | null>(null);
   const [accesoListo, setAccesoListo] = useState<CredencialesAcceso | null>(null);
  const nuevo = () =>
    setEdit({
      datos: {
        id: nuevoId(),
        nombre: "",
        cedula: "",
        telefono: "",
        direccion: "",
        licencia: "",
        licenciaCaducidad: "",
        foto: null,
        copiaCedula: null,
        fotoLicencia: null,
        bloqueado: false,
        usuario: "",
        clave: "",
        enTurno: false,
      },
      unidadId: "",
    });

  const editar = (c: Conductor) => {
    const asignada = estado.unidades.find((u) => u.conductorId === c.id);
    setEdit({ datos: c, unidadId: asignada?.id ?? "" });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{estado.conductores.length} conductores registrados</p>
        <Button onClick={nuevo}>
          <Plus aria-hidden /> Nuevo conductor
        </Button>
      </div>
      <div className="overflow-x-auto rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Rostro</TableHead>
              <TableHead>Cédula (Doc)</TableHead>
              <TableHead>Licencia (Doc)</TableHead>
              <TableHead>Nombres</TableHead>
              <TableHead>Cédula</TableHead>
              <TableHead>Teléfono</TableHead>
              <TableHead>Dirección domiciliaria</TableHead>
              <TableHead>Licencia</TableHead>
              <TableHead>Caducidad</TableHead>
              <TableHead>Unidad asignada</TableHead>
              <TableHead>Acceso</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {estado.conductores.map((c) => {
              const unidad = estado.unidades.find((u) => u.conductorId === c.id);
              return (
                <TableRow key={c.id}>
                  <TableCell>
                    {c.foto ? (
                      <MiniaturaDoc
                        src={c.foto}
                        titulo={`Foto del rostro · ${c.nombre}`}
                        etiqueta={`Foto de ${c.nombre}`}
                        onVer={onVer}
                      />
                    ) : (
                      <Foto src={null} nombre={c.nombre} />
                    )}
                  </TableCell>
                  <TableCell>
                    <MiniaturaDoc
                      src={c.copiaCedula}
                      titulo={`Copia de cédula · ${c.nombre}`}
                      etiqueta={`Cédula de ${c.nombre}`}
                      onVer={onVer}
                    />
                  </TableCell>
                  <TableCell>
                    <MiniaturaDoc
                      src={c.fotoLicencia}
                      titulo={`Foto de licencia · ${c.nombre}`}
                      etiqueta={`Licencia de ${c.nombre}`}
                      onVer={onVer}
                    />
                  </TableCell>
                  <TableCell className="font-medium">{c.nombre}</TableCell>
                  <TableCell className="font-mono">{c.cedula}</TableCell>
                  <TableCell className="font-mono">{c.telefono}</TableCell>
                  <TableCell className="max-w-[180px] truncate">{c.direccion || "—"}</TableCell>
                  <TableCell>{c.licencia}</TableCell>
                  <TableCell>
                    <BadgeCaducidadLicencia fecha={c.licenciaCaducidad} />
                  </TableCell>
                  <TableCell>
                    {unidad ? (
                      <span className="inline-flex items-center gap-1 rounded bg-secondary px-2 py-0.5 font-mono text-xs font-semibold">
                        #{unidad.alias} · {unidad.placa}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">Sin asignar</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={!c.bloqueado}
                        aria-label={`Acceso de ${c.nombre}`}
                        onCheckedChange={(v) => acciones.bloquearConductor(c.id, !v)}
                      />
                      <span className={cn("text-xs font-semibold", c.bloqueado ? "text-destructive" : "text-success")}>
                        {c.bloqueado ? "Bloqueado" : "Habilitado"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <BotonesFila
                      nombre={c.nombre}
                      onEditar={() => editar(c)}
                      onEliminar={() => acciones.eliminarConductor(c.id)}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

           <ModalAccesoGenerado datos={accesoListo} onCerrar={() => setAccesoListo(null)} />
      <ModalFormulario
        titulo="Conductor"
        abierto={edit !== null}
        onCerrar={() => setEdit(null)}
        onGuardar={() => {
          if (!edit) return;
          const usuarioFinal = edit.datos.cedula.trim();
          const claveFinal = edit.datos.clave.trim() || "1234";
          acciones.guardarConductor(
            {
              ...edit.datos,
              usuario: usuarioFinal,
              clave: claveFinal,
            },
            edit.unidadId || null,
          );
          setAccesoListo({
            rol: "Conductor",
            nombre: edit.datos.nombre,
            usuario: usuarioFinal,
            clave: claveFinal,
            telefono: edit.datos.telefono,
          });
        }}
      >
        {edit ? (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <CampoArchivoImagen
                id="cond-foto"
                etiqueta="Foto del Rostro"
                src={edit.datos.foto}
                nombre={edit.datos.nombre}
                onVer={onVer}
                onChange={(foto) => setEdit({ ...edit, datos: { ...edit.datos, foto } })}
              />
              <CampoArchivoImagen
                id="cond-cedula-doc"
                etiqueta="Copia de Cédula"
                src={edit.datos.copiaCedula}
                nombre={edit.datos.nombre}
                onVer={onVer}
                onChange={(copiaCedula) => setEdit({ ...edit, datos: { ...edit.datos, copiaCedula } })}
              />
              <CampoArchivoImagen
                id="cond-licencia-doc"
                etiqueta="Foto de Licencia"
                src={edit.datos.fotoLicencia ?? null}
                nombre={edit.datos.nombre}
                onVer={onVer}
                onChange={(fotoLicencia) =>
                  setEdit({ ...edit, datos: { ...edit.datos, fotoLicencia } })
                }
              />
            </div>
            <Campo
              id="cond-nombre"
              etiqueta="Nombres"
              valor={edit.datos.nombre}
              onChange={(nombre) => setEdit({ ...edit, datos: { ...edit.datos, nombre } })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo
                id="cond-cedula"
                etiqueta="Cédula (Usuario de acceso) *"
                valor={edit.datos.cedula}
                max={13}
                onChange={(cedula) => setEdit({ ...edit, datos: { ...edit.datos, cedula } })}
              />
              <Campo
                id="cond-clave"
                etiqueta="Contraseña de acceso *"
                valor={edit.datos.clave}
                max={30}
                placeholder="Ej. 1234"
                onChange={(clave) => setEdit({ ...edit, datos: { ...edit.datos, clave } })}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo
                id="cond-tel"
                etiqueta="Teléfono"
                tipo="tel"
                valor={edit.datos.telefono}
                max={15}
                onChange={(telefono) => setEdit({ ...edit, datos: { ...edit.datos, telefono } })}
              />
              <Campo
                id="cond-lic"
                etiqueta="Tipo de Licencia"
                valor={edit.datos.licencia}
                max={30}
                placeholder="Tipo C / D / E"
                onChange={(licencia) => setEdit({ ...edit, datos: { ...edit.datos, licencia } })}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo
                id="cond-direccion"
                etiqueta="Dirección domiciliaria"
                valor={edit.datos.direccion ?? ""}
                max={200}
                requerido={false}
                placeholder="Sector, manzana, villa o calle"
                onChange={(direccion) => setEdit({ ...edit, datos: { ...edit.datos, direccion } })}
              />
              <Campo
                id="cond-lic-cad"
                etiqueta="Fecha de caducidad de licencia"
                tipo="date"
                valor={edit.datos.licenciaCaducidad ?? ""}
                requerido={false}
                onChange={(licenciaCaducidad) =>
                  setEdit({ ...edit, datos: { ...edit.datos, licenciaCaducidad } })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cond-unidad">Unidad Asignada</Label>
              <Selector
                id="cond-unidad"
                value={edit.unidadId}
                onChange={(ev) => setEdit({ ...edit, unidadId: ev.target.value })}
              >
                <option value="">Sin asignar</option>
                {estado.unidades.map((u) => (
                  <option key={u.id} value={u.id}>
                    Alias {u.alias} · {u.placa} ({u.modalidad === "ruta" ? "Ruta" : "Taxi"})
                  </option>
                ))}
              </Selector>
            </div>
          </div>
        ) : null}
      </ModalFormulario>
    </div>
  );
}
function TabUnidades({ onVer }: { onVer: (titulo: string, url: string) => void }) {
  const { estado, acciones } = useDespacho();
  const [f, setF] = useState<Unidad | null>(null);

  const nueva = (): Unidad => ({
    id: nuevoId(),
    alias: "",
    disco: "",
    placa: "",
    marca: "",
    modelo: "",
    color: "",
    anio: "",
    foto: null,
    conductorId: null,
    modalidad: "taxi",
    refuerzo: false,
    desconectada: false,
    motivoDesconexion: "",
    llegada: null,
    lat: CENTRO_GUAYAQUIL[0],
    lng: CENTRO_GUAYAQUIL[1],
    gps: true,
    despacho: null,
    pasajeroId: null,
    carrera: null,
    pinAbordaje: null,
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{estado.unidades.length} unidades registradas</p>
        <Button onClick={() => setF(nueva())}>
          <Plus aria-hidden /> Nueva unidad
        </Button>
      </div>
      <div className="overflow-x-auto rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Vehículo</TableHead>
              <TableHead>Alias</TableHead>
              <TableHead>Placa</TableHead>
              <TableHead>Marca / Modelo</TableHead>
              <TableHead>Color</TableHead>
              <TableHead>Año</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Conductor</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {estado.unidades.map((u) => (
              <TableRow key={u.id}>
                <TableCell>
                  {u.foto ? (
                    <MiniaturaDoc
                      src={u.foto}
                      titulo={`Foto del vehículo · Alias ${u.alias} (${u.placa})`}
                      etiqueta={`Vehículo ${u.alias}`}
                      onVer={onVer}
                    />
                  ) : (
                    <Foto src={null} nombre={u.alias || "U"} />
                  )}
                </TableCell>
                <TableCell className="font-mono font-bold">{u.alias}</TableCell>
                <TableCell className="font-mono">{u.placa}</TableCell>
                <TableCell>{[u.marca, u.modelo].filter(Boolean).join(" ") || "—"}</TableCell>
                <TableCell>{u.color || "—"}</TableCell>
                <TableCell className="font-mono">{u.anio || "—"}</TableCell>
                <TableCell>
                  <ModalidadBadge modalidad={u.modalidad} />
                </TableCell>
                <TableCell>
                  {estado.conductores.find((c) => c.id === u.conductorId)?.nombre ?? (
                    <span className="text-xs text-muted-foreground">Sin asignar</span>
                  )}
                </TableCell>
                <TableCell>
                  <BotonesFila
                    nombre={`unidad ${u.alias}`}
                    onEditar={() => setF(u)}
                    onEliminar={() => acciones.eliminarUnidad(u.id)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ModalFormulario
        titulo="Unidad (Vehículo)"
        abierto={f !== null}
        onCerrar={() => setF(null)}
        onGuardar={() => f && acciones.guardarUnidad({ ...f, disco: f.disco || f.alias })}
      >
        {f ? (
          <div className="space-y-3">
            <CampoArchivoImagen
              id="uni-foto"
              etiqueta="Foto del Vehículo"
              src={f.foto}
              nombre={`Alias ${f.alias}`}
              onVer={onVer}
              onChange={(foto) => setF({ ...f, foto })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo
                id="uni-alias"
                etiqueta="Alias numérico"
                valor={f.alias}
                max={6}
                placeholder="012"
                onChange={(alias) => setF({ ...f, alias })}
              />
              <Campo
                id="uni-placa"
                etiqueta="Placa"
                valor={f.placa}
                max={10}
                placeholder="GBA-1234"
                onChange={(placa) => setF({ ...f, placa: placa.toUpperCase() })}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo
                id="uni-marca"
                etiqueta="Marca"
                valor={f.marca}
                max={30}
                placeholder="Chevrolet"
                onChange={(marca) => setF({ ...f, marca })}
              />
              <Campo
                id="uni-modelo"
                etiqueta="Modelo"
                valor={f.modelo}
                max={60}
                placeholder="Aveo"
                onChange={(modelo) => setF({ ...f, modelo })}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Campo
                id="uni-color"
                etiqueta="Color"
                valor={f.color}
                max={30}
                placeholder="Amarillo"
                onChange={(color) => setF({ ...f, color })}
              />
              <Campo
                id="uni-anio"
                etiqueta="Año"
                valor={f.anio}
                max={4}
                placeholder="2023"
                onChange={(anio) => setF({ ...f, anio })}
              />
              <div className="space-y-1.5">
                <Label htmlFor="uni-tipo">Tipo</Label>
                <Selector
                  id="uni-tipo"
                  value={f.modalidad}
                  onChange={(ev) => setF({ ...f, modalidad: ev.target.value as Modalidad })}
                >
                  <option value="taxi">Taxi</option>
                  <option value="ruta">Ruta</option>
                </Selector>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="uni-conductor">Conductor asignado</Label>
              <Selector
                id="uni-conductor"
                value={f.conductorId ?? ""}
                onChange={(ev) => setF({ ...f, conductorId: ev.target.value || null })}
              >
                <option value="">Sin asignar</option>
                {estado.conductores.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </Selector>
            </div>
          </div>
        ) : null}
      </ModalFormulario>
    </div>
  );
}

function TabCharlys() {
  const { estado, acciones } = useDespacho();
  const charlys = estado.usuarios.filter((u) => u.rol === "charly");
  const [f, setF] = useState<Usuario | null>(null);
  const [accesoListo, setAccesoListo] = useState<CredencialesAcceso | null>(null);

  const nuevo = (): Usuario => ({
    id: nuevoId(),
    nombre: "",
    cedula: "",
    telefono: "",
    direccion: "",
    usuario: "",
    clave: "",
    rol: "charly",
    punto: "",
    lat: CENTRO_GUAYAQUIL[0],
    lng: CENTRO_GUAYAQUIL[1],
    comunicacion: true,
    ingresado: false,
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{charlys.length} Charlys registrados</p>
        <Button onClick={() => setF(nuevo())}>
          <Plus aria-hidden /> Nuevo Charly
        </Button>
      </div>
      <div className="overflow-x-auto rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombres</TableHead>
              <TableHead>Cédula</TableHead>
              <TableHead>Teléfono</TableHead>
              <TableHead>Dirección domiciliaria</TableHead>
              <TableHead>Estación / Punto asignado</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Comunicación</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {charlys.map((ch) => (
              <TableRow key={ch.id}>
                <TableCell className="font-medium">{ch.nombre}</TableCell>
                <TableCell className="font-mono">{ch.cedula || "—"}</TableCell>
                <TableCell className="font-mono">{ch.telefono || "—"}</TableCell>
                <TableCell className="max-w-[180px] truncate">{ch.direccion || "—"}</TableCell>
                <TableCell>{ch.punto || "—"}</TableCell>
                <TableCell>
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold",
                      ch.ingresado ? "bg-success/15 text-success" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {ch.ingresado ? "En turno" : "Fuera de turno"}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={ch.comunicacion}
                      aria-label={`Comunicación de ${ch.nombre}`}
                      onCheckedChange={(v) => acciones.comunicacionCharly(ch.id, v)}
                    />
                    <span className="text-xs">{ch.comunicacion ? "Habilitada" : "Bloqueada"}</span>
                  </div>
                </TableCell>
                               <TableCell>
                  <BotonesFila
                    nombre={ch.nombre}
                    onEditar={() => setF(ch)}
                    onEliminar={() => acciones.eliminarUsuario(ch.id)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

    <ModalAccesoGenerado datos={accesoListo} onCerrar={() => setAccesoListo(null)} />
      <ModalFormulario
        titulo="Charly (Punto de Control)"
        abierto={f !== null}
        onCerrar={() => setF(null)}
        onGuardar={() => {
          if (!f) return;
          const usuarioFinal =
            f.usuario.trim() || f.nombre.toLowerCase().replace(/\s+/g, ".").slice(0, 20);
          const claveFinal = f.clave.trim() || "1234";
          acciones.guardarUsuario({
            ...f,
            rol: "charly",
            usuario: usuarioFinal,
            clave: claveFinal,
          });
          setAccesoListo({
            rol: "Charly",
            nombre: f.nombre,
            usuario: usuarioFinal,
            clave: claveFinal,
            telefono: f.telefono,
          });
        }}
      >
        {f ? (
          <div className="space-y-3">
            <Campo
              id="ch-nombre"
              etiqueta="Nombres"
              valor={f.nombre}
              onChange={(nombre) => setF({ ...f, nombre })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo
                id="ch-cedula"
                etiqueta="Cédula"
                valor={f.cedula}
                max={13}
                onChange={(cedula) => setF({ ...f, cedula })}
              />
              <Campo
                id="ch-tel"
                etiqueta="Teléfono"
                tipo="tel"
                valor={f.telefono}
                max={15}
                onChange={(telefono) => setF({ ...f, telefono })}
              />
            </div>
            <Campo
              id="ch-direccion"
              etiqueta="Dirección domiciliaria"
              valor={f.direccion ?? ""}
              max={200}
              requerido={false}
              placeholder="Sector, manzana, villa o calle"
              onChange={(direccion) => setF({ ...f, direccion })}
            />
            <Campo
              id="ch-punto"
              etiqueta="Punto de control asignado"
              valor={f.punto}
              placeholder="Ej. Av. 9 de Octubre / Terminal"
              onChange={(punto) => setF({ ...f, punto })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo
                id="ch-usuario"
                etiqueta="Usuario de acceso *"
                valor={f.usuario}
                requerido={true}
                max={40}
                placeholder="Ej. charly.puerta10"
                onChange={(usuario) => setF({ ...f, usuario })}
              />
              <Campo
                id="ch-clave"
                etiqueta="Contraseña de acceso *"
                valor={f.clave}
                requerido={true}
                max={30}
                placeholder="Ej. 1234"
                onChange={(clave) => setF({ ...f, clave })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ch-estado">Estado</Label>
              <Selector
                id="ch-estado"
                value={f.ingresado ? "en-turno" : "fuera"}
                onChange={(ev) => setF({ ...f, ingresado: ev.target.value === "en-turno" })}
              >
                <option value="en-turno">En turno (marcado en mapa)</option>
                <option value="fuera">Fuera de turno</option>
              </Selector>
          </div>
        </div>
      ) : null}
      </ModalFormulario>
    </div>
  );
}
function TabPasajeros({ onVer }: { onVer: (titulo: string, url: string) => void }) {
  const { estado, acciones } = useDespacho();
  const [f, setF] = useState<Cliente | null>(null);
  const [avisoTitulo, setAvisoTitulo] = useState("");
  const [avisoTexto, setAvisoTexto] = useState("");
  const [avisoVideo, setAvisoVideo] = useState("");
  const [avisoActivo, setAvisoActivo] = useState<{
    id: string;
    titulo: string;
    texto: string;
    videoUrl?: string;
  } | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const guardado = window.localStorage.getItem("sigo_comunicado_pasajeros_v1");
      return guardado ? JSON.parse(guardado) : null;
    } catch {
      return null;
    }
  });

  const publicarAvisoPasajeros = () => {
    if (!avisoTitulo.trim() || !avisoTexto.trim()) {
      toast.error("Escribe un título y el mensaje del comunicado");
      return;
    }
    const nuevoAviso = {
      id: String(Date.now()),
      titulo: avisoTitulo.trim(),
      texto: avisoTexto.trim(),
      videoUrl: avisoVideo.trim() || undefined,
    };
    window.localStorage.setItem("sigo_comunicado_pasajeros_v1", JSON.stringify(nuevoAviso));
    setAvisoActivo(nuevoAviso);
    setAvisoTitulo("");
    setAvisoTexto("");
    setAvisoVideo("");
    toast.success("Comunicado publicado para todos los pasajeros");
  };
  
  const nuevo = (): Cliente => ({
    id: nuevoId(),
    codigoUsuario: "",
    codigoReferido: "",
    nombre: "",
    cedula: "",
    telefono: "",
    correo: "",
    direccion: "",
    foto: null,
    copiaCedula: null,
    verificacion: "pendiente",
  });

   return (
    <div className="space-y-3">
      <div className="rounded-xl border border-amber-400/40 bg-card p-3.5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-amber-500">
            <Megaphone className="size-4" />
            <h2 className="text-sm font-bold uppercase tracking-wide">
              Comunicado / Publicidad a Todos los Pasajeros
            </h2>
          </div>
          {avisoActivo ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 text-xs text-destructive"
              onClick={() => {
                window.localStorage.removeItem("sigo_comunicado_pasajeros_v1");
                setAvisoActivo(null);
                toast.info("Comunicado retirado de la App");
              }}
            >
              Quitar aviso activo
            </Button>
          ) : null}
        </div>
        <div className="mt-2.5 grid gap-2 sm:grid-cols-[1fr_1.5fr_1.2fr_auto]">
          <Input
            placeholder="Título (Ej. Tráfico en Av. Américas)"
            value={avisoTitulo}
            onChange={(e) => setAvisoTitulo(e.target.value)}
          />
          <Input
            placeholder="Mensaje para todos los usuarios..."
            value={avisoTexto}
            onChange={(e) => setAvisoTexto(e.target.value)}
          />
          <Input
            placeholder="Link video YouTube / MP4 (opcional)"
            value={avisoVideo}
            onChange={(e) => setAvisoVideo(e.target.value)}
          />
          <Button
            type="button"
            className="bg-amber-400 font-bold text-slate-950 hover:bg-amber-300"
            onClick={publicarAvisoPasajeros}
          >
            Publicar a todos
          </Button>
        </div>
        {avisoActivo ? (
          <p className="mt-2 text-xs text-muted-foreground">
            <strong>Activo ahora en App:</strong> {avisoActivo.titulo} — {avisoActivo.texto}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {estado.clientes.length} pasajeros registrados
        </p>
        <Button onClick={() => setF(nuevo())}>
          <Plus aria-hidden /> Nuevo pasajero
        </Button>
      </div>
      <div className="overflow-x-auto rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Selfie</TableHead>
              <TableHead>Cédula (Doc)</TableHead>
              <TableHead>Nombres</TableHead>
              <TableHead>Cédula</TableHead>
              <TableHead>Teléfono / WhatsApp</TableHead>
              <TableHead>Correo</TableHead>
              <TableHead>Verificación</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {estado.clientes.map((p) => (
              <TableRow key={p.id}>
                <TableCell>
                  {p.foto ? (
                    <MiniaturaDoc
                      src={p.foto}
                      titulo={`Selfie · ${p.nombre}`}
                      etiqueta={`Selfie de ${p.nombre}`}
                      onVer={onVer}
                    />
                  ) : (
                    <Foto src={null} nombre={p.nombre} />
                  )}
                </TableCell>
                <TableCell>
                  <MiniaturaDoc
                    src={p.copiaCedula}
                    titulo={`Copia de cédula · ${p.nombre}`}
                    etiqueta={`Cédula de ${p.nombre}`}
                    onVer={onVer}
                  />
                </TableCell>
                <TableCell className="font-medium">
                  <div>
                    <p>{p.nombre}</p>
                    <p className="text-[11px] font-normal text-muted-foreground">
                      Cód. {p.codigoUsuario} · Ref. {p.codigoReferido}
                      {p.fechaRegistro ? ` · Reg: ${p.fechaRegistro}` : ""}
                    </p>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col items-start gap-1">
                    <BadgeVerificacion estado={p.verificacion} />
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant={p.verificacion === "verificado" ? "default" : "outline"}
                        className="h-6 px-2 text-[11px]"
                        aria-label={`Aprobar verificación de ${p.nombre}`}
                        onClick={() => {
                          acciones.guardarCliente({ ...p, verificacion: "verificado" });
                          toast.success(`${p.nombre} verificado`);
                        }}
                      >
                        <CheckCircle2 className="size-3" aria-hidden /> Aprobar
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={p.verificacion === "rechazado" ? "destructive" : "outline"}
                        className="h-6 px-2 text-[11px]"
                        aria-label={`Rechazar verificación de ${p.nombre}`}
                        onClick={() => {
                          acciones.guardarCliente({ ...p, verificacion: "rechazado" });
                          toast.warning(`${p.nombre} rechazado`);
                        }}
                      >
                        <XCircle className="size-3" aria-hidden /> Rechazar
                      </Button>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <BotonesFila
                    nombre={p.nombre}
                    onEditar={() => setF(p)}
                    onEliminar={() => acciones.eliminarCliente(p.id)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ModalFormulario
        titulo="Pasajero / Usuario"
        abierto={f !== null}
        onCerrar={() => setF(null)}
        onGuardar={() => f && acciones.guardarCliente(f)}
      >
        {f ? (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <CampoArchivoImagen
                id="pas-foto"
                etiqueta="Foto del Rostro (Selfie)"
                src={f.foto}
                nombre={f.nombre}
                onVer={onVer}
                onChange={(foto) => setF({ ...f, foto })}
              />
              <CampoArchivoImagen
                id="pas-cedula-doc"
                etiqueta="Copia de Cédula"
                src={f.copiaCedula}
                nombre={f.nombre}
                onVer={onVer}
                onChange={(copiaCedula) => setF({ ...f, copiaCedula })}
              />
            </div>
            <Campo
              id="pas-nombre"
              etiqueta="Nombres"
              valor={f.nombre}
              onChange={(nombre) => setF({ ...f, nombre })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo
                id="pas-cedula"
                etiqueta="Cédula"
                valor={f.cedula}
                max={13}
                onChange={(cedula) => setF({ ...f, cedula })}
              />
              <Campo
                id="pas-tel"
                etiqueta="Teléfono / WhatsApp"
                tipo="tel"
                valor={f.telefono}
                max={15}
                onChange={(telefono) => setF({ ...f, telefono })}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo
                id="pas-correo"
                etiqueta="Correo"
                tipo="email"
                valor={f.correo}
                max={120}
                requerido={false}
                placeholder="usuario@correo.ec"
                onChange={(correo) => setF({ ...f, correo })}
              />
              <div className="space-y-1.5">
                <Label htmlFor="pas-verif">Estado de verificación</Label>
                <Selector
                  id="pas-verif"
                  value={f.verificacion}
                  onChange={(ev) =>
                    setF({ ...f, verificacion: ev.target.value as EstadoVerificacion })
                  }
                >
                  <option value="pendiente">Pendiente</option>
                  <option value="verificado">Verificado</option>
                  <option value="rechazado">Rechazado</option>
                </Selector>
              </div>
            </div>
            <Campo
              id="pas-dir"
              etiqueta="Dirección habitual (opcional)"
              valor={f.direccion}
              max={200}
              requerido={false}
              onChange={(direccion) => setF({ ...f, direccion })}
            />
          </div>
        ) : null}
      </ModalFormulario>
    </div>
  );
}
function TabUsuariosSistema() {
  const { estado, acciones } = useDespacho();
  const usuariosSistema = estado.usuarios.filter(
    (u) => u.rol === "administrador" || u.rol === "supervisor" || u.rol === "central" || u.rol === "charly",
  );
  const [f, setF] = useState<Usuario | null>(null);

  const nuevo = (): Usuario => ({
    id: nuevoId(),
    nombre: "",
    cedula: "",
    telefono: "",
    direccion: "",
    usuario: "",
    clave: "",
    rol: "supervisor",
    punto: "",
    lat: CENTRO_GUAYAQUIL[0],
    lng: CENTRO_GUAYAQUIL[1],
    comunicacion: true,
    ingresado: false,
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Solo el <strong>Administrador</strong> puede crear o cambiar claves de Administrador, Supervisor, Central y Charly.
        </p>
        <Button onClick={() => setF(nuevo())}>
          <Plus aria-hidden /> Nuevo usuario / clave
        </Button>
      </div>
      <div className="overflow-x-auto rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Rol</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Usuario</TableHead>
              <TableHead>Contraseña</TableHead>
              <TableHead>Punto (Charly)</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {usuariosSistema.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="font-bold uppercase">{u.rol}</TableCell>
                <TableCell className="font-medium">{u.nombre}</TableCell>
                <TableCell className="font-mono">{u.usuario}</TableCell>
                <TableCell className="font-mono">{u.clave}</TableCell>
                <TableCell>{u.punto || "—"}</TableCell>
                <TableCell>
                  <BotonesFila
                    nombre={u.nombre}
                    onEditar={() => setF(u)}
                    onEliminar={() => {
                      if (u.id === "a1") {
                        toast.error("El Administrador principal no puede ser eliminado");
                        return;
                      }
                      acciones.eliminarUsuario(u.id);
                    }}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ModalFormulario
        titulo="Credenciales de Sistema"
        abierto={f !== null}
        onCerrar={() => setF(null)}
        onGuardar={() => {
          if (!f) return;
          const res = acciones.guardarUsuario({
            ...f,
            usuario: f.usuario.trim(),
            clave: f.clave.trim() || "1234",
          });
          if (!res.ok && res.error) toast.error(res.error);
        }}
      >
        {f ? (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="usr-rol">Rol del usuario *</Label>
              <Selector
                id="usr-rol"
                value={f.rol}
                onChange={(ev) => setF({ ...f, rol: ev.target.value as Usuario["rol"] })}
              >
                <option value="administrador">Administrador (Control Total)</option>
                <option value="supervisor">Supervisor (Operación y Configuración)</option>
                <option value="central">Central (Despacho)</option>
                <option value="charly">Charly (Punto de Control)</option>
              </Selector>
            </div>
            <Campo
              id="usr-nombre"
              etiqueta="Nombre completo *"
              valor={f.nombre}
              onChange={(nombre) => setF({ ...f, nombre })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo
                id="usr-cedula"
                etiqueta="Cédula *"
                valor={f.cedula}
                max={13}
                onChange={(cedula) => setF({ ...f, cedula })}
              />
              <Campo
                id="usr-tel"
                etiqueta="Teléfono *"
                valor={f.telefono}
                max={15}
                onChange={(telefono) => setF({ ...f, telefono })}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo
                id="usr-login"
                etiqueta="Usuario de acceso *"
                valor={f.usuario}
                max={40}
                onChange={(usuario) => setF({ ...f, usuario })}
              />
              <Campo
                id="usr-pass"
                etiqueta="Contraseña *"
                valor={f.clave}
                max={30}
                onChange={(clave) => setF({ ...f, clave })}
              />
            </div>
            {f.rol === "charly" ? (
              <Campo
                id="usr-punto"
                etiqueta="Ubicación / Punto de control *"
                valor={f.punto}
                placeholder="Ej. Parada Norte / Terminal"
                onChange={(punto) => setF({ ...f, punto })}
              />
            ) : null}
          </div>
        ) : null}
      </ModalFormulario>
    </div>
  );
}
export function GestionRegistros({
  pestanaInicial = "conductores",
  rolActual = "supervisor",
}: {
  pestanaInicial?: PestanaRegistro;
  rolActual?: "administrador" | "supervisor";
}) {
  const [pestana, setPestana] = useState<PestanaRegistro>(pestanaInicial);
  const [vistaPrevia, setVistaPrevia] = useState<{ titulo: string; url: string } | null>(null);
  const esAdmin = rolActual === "administrador";
  const pestanasVisibles = PESTANAS.filter((p) => !p.soloAdmin || esAdmin);

  const abrirVistaPrevia = (titulo: string, url: string) => setVistaPrevia({ titulo, url });

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-bold uppercase tracking-wide">
          Gestión de Registros
        </h1>
        <p className="text-sm text-muted-foreground">
          Registra, edita y previsualiza documentos de Conductores, Unidades, Charlys y Pasajeros.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Categorías de registros"
        className="flex gap-1 overflow-x-auto rounded-lg border bg-card p-1"
      >
        {pestanasVisibles.map((p) => {
          const Icono = p.icono;
          const activa = pestana === p.id;
          return (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={activa}
              onClick={() => setPestana(p.id)}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold transition-colors",
                activa
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              <Icono className="size-4" aria-hidden />
              {p.etiqueta}
            </button>
          );
        })}
      </div>

      {pestana === "conductores" ? <TabConductores onVer={abrirVistaPrevia} /> : null}
      {pestana === "unidades" ? <TabUnidades onVer={abrirVistaPrevia} /> : null}
      {pestana === "charlys" ? <TabCharlys /> : null}
      {pestana === "pasajeros" ? <TabPasajeros onVer={abrirVistaPrevia} /> : null}
      {pestana === "usuarios" && esAdmin ? <TabUsuariosSistema /> : null}

      <Dialog open={vistaPrevia !== null} onOpenChange={(o) => !o && setVistaPrevia(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{vistaPrevia?.titulo}</DialogTitle>
            <DialogDescription>Vista previa del documento cargado.</DialogDescription>
          </DialogHeader>
          {vistaPrevia ? (
            <img
              src={vistaPrevia.url}
              alt={vistaPrevia.titulo}
              className="max-h-[65vh] w-full rounded-md border object-contain"
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}