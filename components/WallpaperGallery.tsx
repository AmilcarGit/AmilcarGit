"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { wallpapers, type Wallpaper } from "@/data/wallpapers";

const stagger = (index: number) => ({ "--i": index }) as CSSProperties;

function WallpaperCard({ item, index }: { item: Wallpaper; index: number }) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");

  // El video solo se descarga y se mueve mientras la tarjeta se ve en pantalla.
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "120px", threshold: 0.15 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const player = video.current;
    if (!player) return;
    if (visible) player.play().catch(() => {});
    else player.pause();
  }, [visible]);

  const download = async () => {
    if (state === "loading") return;
    setState("loading");
    try {
      // Si el servidor lo permite, se guarda directo como archivo; si no, se abre el video para guardarlo manualmente.
      const response = await fetch(item.src);
      if (!response.ok) throw new Error("download failed");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `amilcargit-${item.id}.mp4`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch {
      window.open(item.src, "_blank", "noopener,noreferrer");
    }
    setState("done");
    window.setTimeout(() => setState("idle"), 2200);
  };

  return (
    <article ref={ref} className={`wall-card wall-${item.shape}`} style={stagger(index)}>
      <div className="wall-media">
        {visible && (
          <video ref={video} muted loop playsInline autoPlay preload="metadata" aria-label={`Vista previa: ${item.name}`}>
            <source src={item.src} type="video/mp4" />
          </video>
        )}
        <span className="wall-shade" aria-hidden="true" />
        <span className="wall-tag">{item.shape === "vertical" ? "CELULAR" : "PC"} · MP4</span>
      </div>
      <div className="wall-info">
        <strong>{item.name}</strong>
        <button type="button" className={state === "done" ? "is-done" : ""} onClick={download} disabled={state === "loading"}>
          {state === "loading" ? "DESCARGANDO…" : state === "done" ? "LISTO ✓" : "DESCARGAR ↓"}
        </button>
      </div>
    </article>
  );
}

export default function WallpaperGallery() {
  return (
    <section className="wall-section" id="fondos" aria-labelledby="wall-title">
      <div className="projects-head">
        <span>FONDOS ANIMADOS</span>
        <h2 id="wall-title">Llévate el movimiento</h2>
      </div>
      <p className="wall-intro">Descarga los fondos animados de esta página para ponerlos en tu celular o tu PC.</p>
      <div className="wall-grid">
        {wallpapers.map((item, index) => (
          <WallpaperCard key={item.id} item={item} index={index} />
        ))}
      </div>
    </section>
  );
}
