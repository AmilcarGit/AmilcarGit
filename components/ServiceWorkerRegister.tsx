"use client";

import { useEffect } from "react";
import { OFFLINE_IMAGES, OFFLINE_MEDIA } from "@/data/offline-assets";

export default function ServiceWorkerRegister() {
  useEffect(() => {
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

        // Con "ahorro de datos" activado no se descargan los videos y audios pesados.
        const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
        const saveData = connection?.saveData === true;

        worker.postMessage({
          type: "CACHE_URLS",
          urls: [...loaded, ...OFFLINE_IMAGES, ...(saveData ? [] : OFFLINE_MEDIA)],
        });
      } catch {
        // Sin service worker la página sigue funcionando con conexión.
      }
    };

    if (document.readyState === "complete") {
      void start();
      return;
    }
    window.addEventListener("load", start, { once: true });
    return () => window.removeEventListener("load", start);
  }, []);

  return null;
}
