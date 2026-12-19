"use client";

import { useEffect, useRef, useState } from "react";

const CHECK_EVERY_MS = 5 * 60 * 1000;
const CHUNK_PATTERN = /\/_next\/static\/[^"'()\s\\]+\.js/g;

const pathOf = (value: string) => {
  try {
    return new URL(value, location.origin).pathname;
  } catch {
    return value;
  }
};

// Avisa cuando hay una versión nueva publicada. Compara los archivos JS de la página abierta
// con los que trae la página recién descargada: si hay alguno distinto, hubo un despliegue nuevo.
export default function UpdateNotice() {
  const [available, setAvailable] = useState(false);
  const dismissed = useRef(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;

    const show = () => {
      if (!dismissed.current) setAvailable(true);
    };

    // Si el service worker cambia mientras la app está abierta, también hay versión nueva.
    const hadController = Boolean(navigator.serviceWorker.controller);
    const onControllerChange = () => {
      if (hadController) show();
    };
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

    const check = async () => {
      if (!navigator.onLine || document.visibilityState !== "visible") return;
      try {
        const response = await fetch(location.pathname, { cache: "no-store", headers: { Accept: "text/html" } });
        if (!response.ok || !(response.headers.get("content-type") || "").includes("text/html")) return;
        const fresh = new Set((await response.text()).match(CHUNK_PATTERN) ?? []);
        if (fresh.size === 0) return;
        const known = new Set<string>([
          ...Array.from(document.scripts).map((script) => pathOf(script.src)),
          ...performance.getEntriesByType("resource").map((entry) => pathOf(entry.name)),
        ]);
        for (const chunk of fresh) {
          if (!known.has(chunk)) {
            show();
            return;
          }
        }
      } catch {
        // Sin conexión: se vuelve a comprobar más tarde.
      }
    };

    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    const timer = window.setInterval(check, CHECK_EVERY_MS);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    };
  }, []);

  if (!available) return null;

  return (
    <div className="update-notice" role="status" aria-live="polite">
      <p>
        <strong>Hay una versión nueva</strong>
        <span>Actualiza para ver lo último de AMILCARGIT.</span>
      </p>
      <div className="update-notice-actions">
        <button className="update-notice-primary" type="button" onClick={() => location.reload()}>ACTUALIZAR</button>
        <button
          className="update-notice-later"
          type="button"
          onClick={() => {
            dismissed.current = true;
            setAvailable(false);
          }}
        >
          DESPUÉS
        </button>
      </div>
    </div>
  );
}
