import { LogIn } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Pantalla de ingreso con usuario y contraseña para un rol operativo. */
export function LoginAcceso({
  titulo,
  detalle,
  ejemplo,
  onEntrar,
}: {
  titulo: string;
  detalle: string;
  ejemplo: string;
  onEntrar: (usuario: string, clave: string) => string | null;
}) {
  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="w-full max-w-sm space-y-4 rounded-xl border bg-card p-6 shadow-sm"
      onSubmit={(ev) => {
        ev.preventDefault();
        const fallo = onEntrar(usuario, clave);
        setError(fallo);
      }}
    >
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide">{titulo}</h1>
        <p className="text-sm text-muted-foreground">{detalle}</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="login-usuario">Usuario</Label>
        <Input
          id="login-usuario"
          autoComplete="username"
          required
          maxLength={40}
          value={usuario}
          onChange={(ev) => setUsuario(ev.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="login-clave">Contraseña</Label>
        <Input
          id="login-clave"
          type="password"
          autoComplete="current-password"
          required
          maxLength={40}
          value={clave}
          onChange={(ev) => setClave(ev.target.value)}
        />
      </div>
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
      <Button type="submit" className="w-full">
        <LogIn aria-hidden /> Ingresar
      </Button>
      <p className="text-xs text-muted-foreground">Ejemplo de prueba: {ejemplo}</p>
    </form>
  );
}
