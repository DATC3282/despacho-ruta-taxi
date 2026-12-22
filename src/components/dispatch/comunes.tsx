import { Siren } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { Modalidad } from "@/lib/dispatch/types";

export function Foto({
  src,
  nombre,
  className,
}: {
  src: string | null;
  nombre: string;
  className?: string;
}) {
  const iniciales = nombre
    .split(" ")
    .slice(0, 2)
    .map((p) => p.charAt(0))
    .join("")
    .toUpperCase();
  return (
    <Avatar className={cn("size-10 rounded-md border", className)}>
      {src ? <AvatarImage src={src} alt={`Foto de ${nombre}`} className="object-cover" /> : null}
      <AvatarFallback className="rounded-md bg-secondary font-mono text-xs text-muted-foreground">
        {iniciales || "—"}
      </AvatarFallback>
    </Avatar>
  );
}

export function ModalidadBadge({ modalidad }: { modalidad: Modalidad }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wide",
        modalidad === "ruta" ? "bg-ruta text-ruta-foreground" : "bg-taxi text-taxi-foreground",
      )}
    >
      {modalidad === "ruta" ? "Ruta" : "Taxi"}
    </span>
  );
}

export function BotonPanico({ onActivar, className }: { onActivar: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={() => {
        onActivar();
        toast.error("Alerta de pánico enviada a Central");
      }}
      className={cn(
        "flex w-full items-center justify-center gap-3 rounded-xl bg-destructive px-6 py-5 font-display text-2xl font-bold uppercase tracking-wider text-destructive-foreground shadow-(--shadow-panic) transition-transform active:scale-95",
        className,
      )}
    >
      <Siren className="size-7" aria-hidden />
      Botón de Pánico
    </button>
  );
}

export function TituloPanel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-display text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">
      {children}
    </h2>
  );
}

export function Selector({
  className,
  ...props
}: React.ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-9 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
