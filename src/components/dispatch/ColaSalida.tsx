import { CircleSlash, ListOrdered, ShieldPlus, Megaphone, Play, Timer, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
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
import { cn } from "@/lib/utils";
import { ETIQUETA_ESTADO, estadoDeUnidad } from "@/lib/dispatch/acciones";
import { useDespacho } from "@/lib/dispatch/store";
import type { Rol, Unidad } from "@/lib/dispatch/types";

import { TituloPanel } from "./comunes";

/* ---------- Refuerzos (sin cambios funcionales) ---------- */

function DialogoRefuerzo({ abierto, onCerrar }: { abierto: boolean; onCerrar: () => void }) {
  const { acciones } = useDespacho();
  const [f, setF] = useState({
    alias: "",
    conductorNombre: "",
    conductorTelefono: "",
    placa: "",
    marca: "",
    modelo: "",
  });
  const valido =
    f.conductorNombre.trim() && f.placa.trim() && f.marca.trim() && f.modelo.trim();

  return (
    <Dialog open={abierto} onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent>
        <form
          className="space-y-4"
          onSubmit={(ev) => {
            ev.preventDefault();
            if (!valido) return;
            acciones.registrarRefuerzo(f);
            toast.success("Unidad de refuerzo registrada");
            setF({
              alias: "",
              conductorNombre: "",
              conductorTelefono: "",
              placa: "",
              marca: "",
              modelo: "",
            });
            onCerrar();
          }}
        >
          <DialogHeader>
            <DialogTitle>Registrar unidad de refuerzo</DialogTitle>
            <DialogDescription>
              Vehículo externo de apoyo. Se le asignará un Alias con la etiqueta Refuerzo.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ref-alias">Alias (opcional)</Label>
              <Input
                id="ref-alias"
                value={f.alias}
                maxLength={6}
                placeholder="Automático si se deja vacío"
                onChange={(ev) => setF({ ...f, alias: ev.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ref-conductor">Nombre del conductor *</Label>
              <Input
                id="ref-conductor"
                value={f.conductorNombre}
                required
                maxLength={100}
                onChange={(ev) => setF({ ...f, conductorNombre: ev.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ref-telefono">Teléfono</Label>
              <Input
                id="ref-telefono"
                type="tel"
                value={f.conductorTelefono}
                maxLength={15}
                onChange={(ev) => setF({ ...f, conductorTelefono: ev.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ref-placa">Placa *</Label>
              <Input
                id="ref-placa"
                value={f.placa}
                required
                maxLength={10}
                onChange={(ev) => setF({ ...f, placa: ev.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ref-marca">Marca *</Label>
              <Input
                id="ref-marca"
                value={f.marca}
                required
                maxLength={30}
                onChange={(ev) => setF({ ...f, marca: ev.target.value })}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="ref-modelo">Modelo *</Label>
              <Input
                id="ref-modelo"
                value={f.modelo}
                required
                maxLength={60}
                onChange={(ev) => setF({ ...f, modelo: ev.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onCerrar}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!valido}>
              Registrar refuerzo
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DialogoComunicado({
  abierto,
  onCerrar,
}: {
  abierto: boolean;
  onCerrar: () => void;
}) {
  const { estado, acciones } = useDespacho();
  const [texto, setTexto] = useState("");
  const [destino, setDestino] = useState<"todos" | "conductores" | "usuarios" | "individual">(
    "todos",
  );
  const [destinoId, setDestinoId] = useState("");
  const operador =
    estado.usuarios.find((u) => u.rol === "central") ??
    estado.usuarios.find((u) => u.rol === "administrador");

  const enviar = () => {
    if (!texto.trim() || !operador) return;
    const destinoRol: Rol | null = destino === "conductores" ? "conductor" : null;
    const destinoIds =
      destino === "individual" && destinoId
        ? [destinoId]
        : destino === "conductores"
          ? estado.conductores.filter((c) => !c.bloqueado).map((c) => c.id)
          : [];
    acciones.enviarComunicado({
      canal: "operaciones",
      autorId: operador.id,
      autor: operador.nombre,
      rol: operador.rol,
      texto,
      destinoRol,
      destinoIds,
    });
    toast.success(destino === "individual" ? "Comunicado enviado" : "Comunicado masivo enviado");
    setTexto("");
    onCerrar();
  };

  return (
    <Dialog open={abierto} onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent>
        <form
          className="space-y-4"
          onSubmit={(ev) => {
            ev.preventDefault();
            enviar();
          }}
        >
          <DialogHeader>
            <DialogTitle>Enviar comunicado</DialogTitle>
            <DialogDescription>
              Mensaje individual o masivo a conductores y usuarios.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="com-destino">Destino</Label>
            <select
              id="com-destino"
              className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
              value={destino}
              onChange={(ev) => setDestino(ev.target.value as typeof destino)}
            >
              <option value="todos">Masivo · todos</option>
              <option value="conductores">Masivo · conductores activos</option>
              <option value="usuarios">Masivo · usuarios (Central, Charly)</option>
              <option value="individual">Individual</option>
            </select>
          </div>
          {destino === "individual" ? (
            <div className="space-y-1.5">
              <Label htmlFor="com-persona">Destinatario</Label>
              <select
                id="com-persona"
                className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                value={destinoId}
                required
                onChange={(ev) => setDestinoId(ev.target.value)}
              >
                <option value="">Elegir…</option>
                {estado.conductores.map((c) => (
                  <option key={c.id} value={c.id}>
                    Conductor: {c.nombre}
                  </option>
                ))}
                {estado.usuarios.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nombre}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <div className="space-y-1.5">
            <Label htmlFor="com-texto">Mensaje</Label>
            <textarea
              id="com-texto"
              className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={texto}
              required
              maxLength={500}
              placeholder="Escribir comunicado…"
              onChange={(ev) => setTexto(ev.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onCerrar}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!texto.trim() || (destino === "individual" && !destinoId)}>
              Enviar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function HistorialAudios() {
  const { estado } = useDespacho();
  const [abierto, setAbierto] = useState(false);
  return (
    <section
      aria-label="Historial de audios de radio"
      className="space-y-1.5 rounded-lg border bg-card p-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <TituloPanel>Historial de audios</TituloPanel>
        <Button size="sm" variant="secondary" onClick={() => setAbierto(true)}>
          <Megaphone aria-hidden /> Comunicado
        </Button>
      </div>
      {estado.audios.length === 0 ? (
        <p className="text-xs text-muted-foreground">Sin transmisiones registradas.</p>
      ) : (
        <ul className="max-h-32 space-y-1 overflow-y-auto text-xs">
          {estado.audios.map((a) => (
            <li
              key={a.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border px-2 py-1"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">{a.autor}</p>
                <p className="font-mono text-[10px] text-muted-foreground">
                  {a.fecha} {a.hora} · {a.duracion} s
                </p>
              </div>
              {a.audioUrl ? (
                <audio controls src={a.audioUrl} className="h-7 w-32" />
              ) : (
                <Play className="size-3.5 text-muted-foreground" aria-label="Audio no disponible" />
              )}
            </li>
          ))}
        </ul>
      )}
      <DialogoComunicado abierto={abierto} onCerrar={() => setAbierto(false)} />
    </section>
  );
}

/* ---------- Asignación rápida con temporizador ---------- */

interface SalidaTemporizada {
  unidadId: string;
  alias: string;
  /** Segundos restantes; se recalcula con finEn */
  finEn: number;
  inicioMs: number;
}

function mmss(seg: number): string {
  const m = Math.floor(seg / 60);
  const s = seg % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** Módulo compacto: digitar alias + hora + minutos y asignar con cuenta regresiva. */
export function AsignacionRapida() {
  const { estado, acciones } = useDespacho();
  const [refuerzoAbierto, setRefuerzoAbierto] = useState(false);
  const [alias, setAlias] = useState("");
  const [hora, setHora] = useState("");
  const [minutos, setMinutos] = useState("5");
  const [salidas, setSalidas] = useState<SalidaTemporizada[]>([]);
  const [alarma, setAlarma] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [, forzar] = useState(0);

  // Reloj de las cuentas regresivas.
  useEffect(() => {
    if (salidas.length === 0) return;
    const t = window.setInterval(() => forzar((n) => n + 1), 1000);
    return () => window.clearInterval(t);
  }, [salidas.length]);

  // Disparo de alarmas al llegar a 00:00.
  useEffect(() => {
    const ahoraMs = Date.now();
    for (const s of salidas) {
      const restante = Math.ceil((s.finEn * 1000 - (ahoraMs - s.inicioMs)) / 1000);
      if (restante <= 0 && !alarma) {
        setAlarma(`Salida de la unidad ${s.alias}`);
        if (!audioRef.current) {
          audioRef.current = new Audio(
            "data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=",
          );
        }
        audioRef.current.play().catch(() => {
          // Sin audio disponible: la alerta visual ya está en pantalla.
        });
      }
    }
  }, [salidas, alarma]);

  const asignar = () => {
    const buscada = estado.unidades.find(
      (u) => u.alias.trim() === alias.trim() && !u.desconectada,
    );
    if (!buscada) {
      toast.error(`No hay unidad activa con el alias ${alias.trim()}`);
      return;
    }
    if (salidas.some((s) => s.unidadId === buscada.id)) {
      toast.warning(`La unidad ${buscada.alias} ya tiene salida asignada`);
      return;
    }
    const seg = Math.max(1, (parseInt(minutos, 10) || 5) * 60);
    const horaSalida =
      hora || new Date().toLocaleTimeString("es-EC", { hour12: false }).slice(0, 5);
    acciones.programarDespacho(buscada.id, horaSalida);
    setSalidas((xs) => [
      ...xs,
      {
        unidadId: buscada.id,
        alias: buscada.alias,
        finEn: seg,
        inicioMs: Date.now(),
      },
    ]);
    toast.success(`Salida asignada a la unidad ${buscada.alias}, en ${seg / 60} min`);
    setAlias("");
    setHora("");
  };

  const desconectar = (u: Unidad | undefined) => {
    if (!u) return;
    if (window.confirm(`¿Desconectar unidad ${u.alias}?`)) {
      acciones.desconectarUnidad(u.id, "Retirada por Central");
    }
  };

  return (
    <section
      aria-label="Asignación rápida de salida"
      className="space-y-2 rounded-lg border bg-card p-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <TituloPanel>Asignación rápida de salida</TituloPanel>
        <Button size="sm" variant="secondary" onClick={() => setRefuerzoAbierto(true)}>
          <ShieldPlus aria-hidden /> Refuerzo
        </Button>
      </div>

      <form
        className="grid grid-cols-2 gap-2"
        onSubmit={(ev) => {
          ev.preventDefault();
          asignar();
        }}
      >
        <div className="space-y-1">
          <Label htmlFor="ar-alias" className="text-xs">
            Alias
          </Label>
          <Input
            id="ar-alias"
            inputMode="numeric"
            required
            maxLength={6}
            placeholder="012"
            value={alias}
            onChange={(ev) => setAlias(ev.target.value)}
            className="h-8 font-mono"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="ar-hora" className="text-xs">
            Hora
          </Label>
          <Input
            id="ar-hora"
            type="time"
            value={hora}
            onChange={(ev) => setHora(ev.target.value)}
            className="h-8"
          />
        </div>
        <div className="col-span-2 space-y-1">
          <Label htmlFor="ar-minutos" className="text-xs">
            Temporizador (min)
          </Label>
          <div className="flex gap-1.5">
            <Input
              id="ar-minutos"
              type="number"
              min={1}
              max={60}
              value={minutos}
              onChange={(ev) => setMinutos(ev.target.value)}
              className="h-8 w-20"
            />
            <Button type="submit" className="h-8 flex-1">
              <Timer aria-hidden /> Asignar
            </Button>
          </div>
        </div>
      </form>

      {alarma ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-md border-2 border-destructive bg-destructive/15 px-2 py-1.5 pulso-alerta"
        >
          <p className="text-xs font-bold uppercase text-destructive">{alarma}</p>
          <Button
            size="sm"
            variant="ghost"
            aria-label="Silenciar alarma"
            onClick={() => {
              audioRef.current?.pause();
              setAlarma(null);
            }}
          >
            <X aria-hidden />
          </Button>
        </div>
      ) : null}

      {salidas.length === 0 ? (
        <p className="flex items-center gap-2 rounded-md border border-dashed px-2 py-1.5 text-xs text-muted-foreground">
          <ListOrdered className="size-3.5" aria-hidden />
          Sin salidas programadas. Digita el alias y asigna.
        </p>
      ) : (
        <ul className="space-y-1">
          {salidas.map((s) => {
            const restante = Math.max(
              0,
              Math.ceil((s.finEn * 1000 - (Date.now() - s.inicioMs)) / 1000),
            );
            const criticando = restante <= 30;
            return (
              <li
                key={s.unidadId}
                className={cn(
                  "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-md border px-2 py-1 text-xs",
                  criticando ? "border-warning bg-warning/10" : "",
                )}
              >
                <span className="font-mono font-bold">{s.alias}</span>
                <span
                  className={cn(
                    "font-mono text-sm font-bold",
                    restante === 0
                      ? "text-destructive"
                      : criticando
                        ? "text-warning"
                        : "text-foreground",
                  )}
                >
                  {mmss(restante)}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`Cancelar salida de ${s.alias}`}
                  onClick={() => setSalidas((xs) => xs.filter((x) => x.unidadId !== s.unidadId))}
                >
                  <X aria-hidden />
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      <ul className="flex flex-wrap gap-1">
        {estado.unidades
          .filter((u) => !u.desconectada)
          .map((u) => (
            <li key={u.id} className="flex items-center gap-0.5 rounded-md border px-1.5 py-0.5">
              <span className="font-mono text-[11px] font-bold">{u.alias}</span>
              <span className="text-[10px] text-muted-foreground">
                {ETIQUETA_ESTADO[estadoDeUnidad(u)]}
              </span>
              {u.despacho ? null : (
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-4"
                  aria-label={`Desconectar unidad ${u.alias}`}
                  onClick={() => desconectar(u)}
                >
                  <CircleSlash className="size-3 text-warning" aria-hidden />
                </Button>
              )}
            </li>
          ))}
      </ul>

      <DialogoRefuerzo abierto={refuerzoAbierto} onCerrar={() => setRefuerzoAbierto(false)} />
    </section>
  );
}
export { AsignacionRapida as ColaSalida };