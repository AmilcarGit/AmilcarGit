"use client";

import { useEffect, useState } from "react";

export default function SiteVisitCounter() {
  const [visits, setVisits] = useState<number | null>(null);

  useEffect(() => {
    let shouldTrack = true;
    try {
      shouldTrack = sessionStorage.getItem("amilcargit-visit-counted") !== "1";
      if (shouldTrack) sessionStorage.setItem("amilcargit-visit-counted", "1");
    } catch {
      shouldTrack = true;
    }

    let active = true;
    fetch(`/api/visits?track=${shouldTrack ? "1" : "0"}`, { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error("Counter unavailable");
        return response.json() as Promise<{ visits?: number }>;
      })
      .then((data) => {
        if (active && typeof data.visits === "number") setVisits(data.visits);
      })
      .catch(() => {
        if (active) setVisits(null);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <span className="site-counter" aria-label={visits === null ? "Contador de visitas cargando" : `${visits} visitas totales`}>
      <span className="site-counter-icon" aria-hidden="true">◉</span>
      <span className="site-counter-label">VISITAS</span>
      <strong>{visits === null ? "—" : visits.toLocaleString("es-PE")}</strong>
    </span>
  );
}
