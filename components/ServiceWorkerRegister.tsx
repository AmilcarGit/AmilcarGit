"use client";

import { useEffect } from "react";
import { OFFLINE_IMAGES, OFFLINE_MEDIA } from "@/data/offline-assets";

const MEDIA_DELAY_MS = 12000;

const CHUNK_ERROR = /ChunkLoadError|Loading chunk|Loading CSS chunk|dynamically imported module|Importing a module script failed/i;

// Si después de una actualización la página guardada pide una pieza que ya no existe, se limpia lo guardado
// y se recarga una sola vez (en vez de dejar la pantalla rota).
function useChunkRecovery() {
  useEffect(() => {
    const recover = async (message: unknown) => {
      if (!CHUNK_ERROR.test(String(message ?? ""))) return;
      // Sin internet una pieza no baja porque no hay red, no porque esté vieja: no se borra nada guardado.
      if (!navigator.onLine) return;
      try {
        if (sessionStorage.getItem("amilcargit-chunk-recovery") === "1") return;
        sessionStorage.setItem("amilcargit-chunk-recovery", "1");
      } catch {
        return;
      }
      try {
        const names = await caches.keys();
        await Promise.all(names.filter((name) => name.startsWith("amilcargit-shell")).map((name) => caches.delete(name)));
      } catch {
        /* sin Cache Storage */
      }
      location.reload();
    };
    const onError = (event: ErrorEvent) => void recover(event.message || event.error?.message);
    const onRejection = (event: PromiseRejectionEvent) => void recover(event.reason?.message ?? event.reason);
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
}

export default function ServiceWorkerRegister() {
  useChunkRecovery();
  useEffect(() => {
    let timer: number | undefined;
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;

    const start = async () => {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
        await navigator.serviceWorker.ready;
        const worker = registration.active;
        if (!worker) return;

        const loaded = performance
          .getEntriesByType("resource")
          .map((entry) => entry.name)
          .filter((name) => name.startsWith(`${location.origin}/_next/static/`));

        // Los videos y audios pesados se guardan después, sin competir con la carga de la página,
        // y solo con buena conexión y sin "ahorro de datos".
        const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
        const fastEnough = !connection || (connection.saveData !== true && (connection.effectiveType ?? "4g") === "4g");

        worker.postMessage({ type: "CACHE_URLS", urls: [...loaded, ...OFFLINE_IMAGES] });
        if (fastEnough) {
          timer = window.setTimeout(() => worker.postMessage({ type: "CACHE_URLS", urls: OFFLINE_MEDIA }), MEDIA_DELAY_MS);
        }
      } catch {
        // Sin service worker la página sigue funcionando con conexión.
      }
    };

    if (document.readyState === "complete") {
      void start();
      return () => window.clearTimeout(timer);
    }
    window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      window.clearTimeout(timer);
    };
  }, []);

  return null;
}
