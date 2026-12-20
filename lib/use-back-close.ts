"use client";

import { useCallback, useEffect, useRef } from "react";

// Para capas que se abren encima de la página (menú, paneles): el botón "atrás" del celular y Escape las cierran,
// en vez de salir de la página. Mientras están abiertas se bloquea el scroll de lo que hay debajo.
export function useBackClose(active: boolean, onClose: () => void) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!active) return;
    history.pushState({ yuiLayer: true }, "");
    const onPop = () => closeRef.current();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") history.back();
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [active]);

  return useCallback(() => {
    if (history.state?.yuiLayer) history.back();
    else closeRef.current();
  }, []);
}
