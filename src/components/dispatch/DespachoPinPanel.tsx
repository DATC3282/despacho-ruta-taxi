import {
  ArrowRight,
  Car,
  CheckCircle2,
  KeyRound,
  Mic,
  Plus,
  ShieldCheck,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { puedeDespachar } from "@/lib/dispatch/acciones";
import { useDespacho } from "@/lib/dispatch/store";
import type { Modalidad, Solicitud, Unidad } from "@/lib/dispatch/types";

import { Foto, ModalidadBadge, Selector, TituloPanel } from "./comunes";

function TarjetaSolicitudPendiente({
  solicitud,
  unidadesDisponibles,
}: {
  solicitud: Solicitud;
  unidadesDisponibles: Unidad[];
}) {
  const { estado, acciones } = useDespacho();
  const [unidadId, setUnidadId] = useState("");
  const pasajero = estado.clientes.find((c) => c.id === solicitud.pasajeroId);
  if (!pasajero) return null;

  const asignar = () => {
    if (!unidadId) return;
    const r = acciones.asignarSolicitudConPin(solicitud.id, unidadId);
    if (!r.ok) {
      toast.error(r.error ?? "No se pudo asignar la solicitud");
      return;
    }
    const u = estado.unidades.find((x) => x.id === unidadId);
    toast.success(`PIN ${r.pin} generado · Unidad ${u?.alias ?? ""} asignada`);
    setUnidadId("");
  };

  return (
    <div className="space-y-2 rounded-lg border bg-card p-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-bold">
            {pasajero.nombre} <span className="font-mono text-muted-foreground">(#{pasajero.codigoUsuario})</span>
          </p>
          <p className="font-mono text-[10px] text-muted-foreground">
            {pasajero.telefono} · {solicitud.hora}
          </p>
        </div>
        <ModalidadBadge modalidad={solicitud.modalidad} />
      </div>

      <div className="space-y-0.5 rounded bg-background px-2 py-1 text-[11px]">
        <p className="truncate">
          <span className="font-semibold text-muted-foreground">Origen:</span> {solicitud.origen}
        </p>
        <p className="flex items-center gap-1 truncate">
          <ArrowRight className="size-3 shrink-0 text-primary" aria-hidden />
          <span className="font-semibold text-muted-foreground">Destino:</span>{" "}
          <span className="truncate">{solicitud.destino}</span>
        </p>
      </div>

      <div className="flex gap-1.5">
        <Selector
          aria-label={`Unidad para ${pasajero.nombre}`}
          className="h-8 flex-1 text-xs"
          value={unidadId}
          onChange={(ev) => setUnidadId(ev.target.value)}
        >
          <option value="">Elegir Alias…</option>
          {unidadesDisponibles.map((u) => (
            <option key={u.id} value={u.id}>
              Alias {u.alias} · {u.placa} ({u.modalidad === "ruta" ? "Ruta" : "Taxi"})
            </option>
          ))}
        </Selector>
        <Button size="sm" className="h-8 shrink-0 px-2.5 text-xs" disabled={!unidadId} onClick={asignar}>
          <Car className="size-3.5" aria-hidden /> Asignar
        </Button>
      </div>
    </div>
  );
}
function TarjetaConfirmacionPin({
  unidad,
  solicitud,
}: {
  unidad: Unidad;
  solicitud?: Solicitud | undefined;
}) {
  const { estado, acciones } = useDespacho();
  const [pinIngresado, setPinIngresado] = useState("");
  const pasajero = estado.clientes.find((c) => c.id === unidad.pasajeroId);
  const conductor = estado.conductores.find((c) => c.id === unidad.conductorId);

  if (!pasajero) return null;

  const esRuta = (solicitud?.modalidad ?? unidad.modalidad) === "ruta";
  const faltaVozZello = esRuta && solicitud && !solicitud.confirmadoVozZello;

  const confirmar = () => {
    if (faltaVozZello) {
      toast.error("En servicio de Ruta debes confirmar primero el reporte por Voz Zello");
      return;
    }
    const r = acciones.confirmarAbordoConPin(unidad.id, pinIngresado);
    if (!r.ok) {
      toast.error(r.error ?? "No se pudo confirmar el abordaje");
      return;
    }
    toast.success(`Abordaje confirmado para ${pasajero.nombre} (Alias ${unidad.alias})`);
    setPinIngresado("");
  };

  const cancelar = () => {
    if (solicitud) {
      acciones.cancelarAsignacionSolicitud(solicitud.id);
    } else {
      acciones.asignarPasajero(unidad.id, null);
    }
  };

  return (
    <div className="space-y-2 rounded-lg border-2 border-primary/40 bg-card p-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-primary">
            <ShieldCheck className="size-3.5" aria-hidden />
            Tarjeta que recibe el pasajero · {esRuta ? "RUTA" : "TAXI"}
          </p>
          <p className="truncate text-xs font-bold">
            {pasajero.nombre}{" "}
            <span className="font-mono text-muted-foreground">(#{pasajero.codigoUsuario})</span>
          </p>
          {solicitud ? (
            <p className="truncate text-[11px] text-muted-foreground">
              {solicitud.origen} → {solicitud.destino}
            </p>
          ) : (
            <p className="font-mono text-[10px] text-muted-foreground">{pasajero.telefono}</p>
          )}
        </div>
        {unidad.carrera === "asignada" ? (
          <Button
            size="icon"
            variant="ghost"
            className="size-6 shrink-0"
            aria-label={`Cancelar despacho de ${pasajero.nombre}`}
            onClick={cancelar}
          >
            <X className="size-3.5" aria-hidden />
          </Button>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-1.5 rounded-md border bg-background p-1.5">
        <div className="flex items-center gap-1.5">
          <Foto src={unidad.foto} nombre={unidad.alias} className="size-10 shrink-0" />
          <div className="min-w-0 leading-tight">
            <p className="text-[9px] uppercase text-muted-foreground">Placa</p>
            <p className="truncate font-mono text-xs font-bold">{unidad.placa}</p>
            <p className="truncate text-[10px] text-muted-foreground">Alias {unidad.alias}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Foto
            src={conductor?.foto ?? null}
            nombre={conductor?.nombre ?? "SC"}
            className="size-10 shrink-0"
          />
          <div className="min-w-0 leading-tight">
            <p className="text-[9px] uppercase text-muted-foreground">Conductor</p>
            <p className="truncate text-[11px] font-semibold">
              {conductor?.nombre ?? "Sin conductor"}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 rounded-md border border-dashed border-primary/60 bg-primary/10 px-2.5 py-1">
        <span className="flex items-center gap-1 text-[10px] font-semibold uppercase text-primary">
          <KeyRound className="size-3.5" aria-hidden />
          PIN de abordaje
        </span>
        <span className="font-mono text-lg font-extrabold tracking-[0.22em] text-primary">
          {unidad.pinAbordaje ?? "----"}
        </span>
      </div>

      {esRuta && solicitud && unidad.carrera === "asignada" ? (
        <div className="flex items-center justify-between gap-2 rounded-md border bg-muted/50 px-2 py-1.5">
          <span className="flex items-center gap-1 text-[11px] font-medium">
            <Mic className="size-3.5 text-primary" />
            {solicitud.confirmadoVozZello ? "Voz Zello confirmada" : "Falta reporte Voz Zello"}
          </span>
          {!solicitud.confirmadoVozZello ? (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="h-6 px-2 text-[10px]"
              onClick={() => {
                acciones.confirmarVozZelloSolicitud(solicitud.id);
                toast.success("Reporte por Voz Zello validado en Central");
              }}
            >
              Validar Voz Zello
            </Button>
          ) : (
            <CheckCircle2 className="size-4 text-success" />
          )}
        </div>
      ) : null}

      {unidad.carrera === "abordo" ? (
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1 text-xs font-semibold text-success">
            <CheckCircle2 className="size-3.5" aria-hidden />
            Abordaje confirmado
          </p>
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-[11px]"
            onClick={() => acciones.finalizarCarrera(unidad.id)}
          >
            Finalizar carrera
          </Button>
        </div>
      ) : (
        <form
          className="flex gap-1.5"
          onSubmit={(ev) => {
            ev.preventDefault();
            confirmar();
          }}
        >
          <Input
            value={pinIngresado}
            onChange={(ev) => setPinIngresado(ev.target.value.replace(/\D/g, "").slice(0, 4))}
            inputMode="numeric"
            maxLength={4}
            placeholder="0000"
            aria-label={`PIN para confirmar abordaje de ${pasajero.nombre}`}
            className="h-8 w-20 shrink-0 text-center font-mono tracking-widest"
          />
          <Button
            type="submit"
            size="sm"
            className="h-8 flex-1 text-[11px]"
            disabled={
              (unidad.pinAbordaje !== null && pinIngresado.length !== 4) || Boolean(faltaVozZello)
            }
          >
            {faltaVozZello ? "Requiere Voz Zello + PIN" : "Confirmar Abordaje"}
          </Button>
        </form>
      )}
    </div>
  );
}
/** Panel compacto de Central: "Pedidos & PIN" (solicitudes verificadas + tarjeta de abordaje con PIN). */
export function DespachoPinPanel() {
  const { estado, acciones } = useDespacho();
  const [mostrarForm, setMostrarForm] = useState(false);
  const [pasajeroId, setPasajeroId] = useState("");
  const [origen, setOrigen] = useState("");
  const [destino, setDestino] = useState("");
  const [modalidad, setModalidad] = useState<Modalidad>("taxi");

  const pasajerosVerificados = estado.clientes.filter((c) => c.verificacion === "verificado");
  const unidadesDisponibles = estado.unidades.filter(
    (u) => !u.desconectada && puedeDespachar(u).permitido && !u.carrera,
  );
  const pendientes = estado.solicitudes.filter((s) => s.estado === "pendiente");
  const despachosActivos = estado.unidades.filter((u) => u.pasajeroId && u.carrera);

  const crear = () => {
    const r = acciones.crearSolicitud({ pasajeroId, origen, destino, modalidad });
    if (!r.ok) {
      toast.error(r.error ?? "No se pudo registrar la solicitud");
      return;
    }
    toast.success("Solicitud agregada a la cola de Pedidos & PIN");
    setPasajeroId("");
    setOrigen("");
    setDestino("");
    setMostrarForm(false);
  };

  return (
    <div className="space-y-2.5" aria-label="Solicitudes y Despacho con PIN">
      <div className="flex items-center justify-between gap-2">
        <TituloPanel>Pedidos &amp; PIN</TituloPanel>
        <Button
          size="sm"
          variant="secondary"
          className="h-7 px-2 text-[11px]"
          onClick={() => setMostrarForm((v) => !v)}
        >
          {mostrarForm ? <X className="size-3.5" aria-hidden /> : <Plus className="size-3.5" aria-hidden />}
          {mostrarForm ? "Cerrar" : "Nuevo pedido"}
        </Button>
      </div>

      {mostrarForm ? (
        <form
          className="space-y-2 rounded-lg border bg-card p-2.5"
          onSubmit={(ev) => {
            ev.preventDefault();
            crear();
          }}
        >
          <div className="space-y-1">
            <Label htmlFor="np-pasajero" className="text-[11px]">
              Pasajero verificado
            </Label>
            <Selector
              id="np-pasajero"
              className="h-8 text-xs"
              value={pasajeroId}
              required
              onChange={(ev) => setPasajeroId(ev.target.value)}
            >
              <option value="">Seleccionar…</option>
              {pasajerosVerificados.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre} (#{p.codigoUsuario})
                </option>
              ))}
            </Selector>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <Input
              placeholder="Origen"
              aria-label="Origen"
              className="h-8 text-xs"
              value={origen}
              required
              onChange={(ev) => setOrigen(ev.target.value)}
            />
            <Input
              placeholder="Destino"
              aria-label="Destino"
              className="h-8 text-xs"
              value={destino}
              required
              onChange={(ev) => setDestino(ev.target.value)}
            />
          </div>
          <div className="flex gap-1.5">
            <Selector
              aria-label="Tipo de servicio"
              className="h-8 w-28 text-xs"
              value={modalidad}
              onChange={(ev) => setModalidad(ev.target.value as Modalidad)}
            >
              <option value="taxi">Taxi</option>
              <option value="ruta">Ruta</option>
            </Selector>
            <Button type="submit" size="sm" className="h-8 flex-1 text-xs">
              Registrar solicitud
            </Button>
          </div>
        </form>
      ) : null}

      <div className="space-y-1.5">
        <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
          Solicitudes pendientes ({pendientes.length})
        </p>
        {pendientes.length === 0 ? (
          <p className="rounded-md border border-dashed px-2 py-2 text-center text-xs text-muted-foreground">
            Sin solicitudes pendientes.
          </p>
        ) : (
          pendientes.map((s) => (
            <TarjetaSolicitudPendiente
              key={s.id}
              solicitud={s}
              unidadesDisponibles={unidadesDisponibles}
            />
          ))
        )}
      </div>

      <div className="space-y-1.5">
        <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
          En curso con PIN ({despachosActivos.length})
        </p>
        {despachosActivos.length === 0 ? (
          <p className="rounded-md border border-dashed px-2 py-2 text-center text-xs text-muted-foreground">
            Sin despachos activos con PIN.
          </p>
        ) : (
          despachosActivos.map((u) => {
            const sol = estado.solicitudes.find(
              (s) => s.unidadId === u.id && (s.estado === "asignada" || s.estado === "abordo"),
            );
            return <TarjetaConfirmacionPin key={u.id} unidad={u} solicitud={sol} />;
          })
        )}
      </div>
    </div>
  );
}
