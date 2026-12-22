import { useEffect } from "react";
import type { Tema } from "@/lib/dispatch/types";

/** Aplica el tema elegido (claro/oscuro/sistema) a la interfaz. */
export function useTema(tema: Tema) {
  useEffect(() => {
    const raiz = document.documentElement;
    if (tema !== "sistema") {
      raiz.classList.toggle("dark", tema === "oscuro");
      return;
    }
    const medio = window.matchMedia("(prefers-color-scheme: dark)");
    const aplicar = () => raiz.classList.toggle("dark", medio.matches);
    aplicar();
    medio.addEventListener("change", aplicar);
    return () => medio.removeEventListener("change", aplicar);
  }, [tema]);
}


