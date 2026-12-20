"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { qrMatrix } from "@/lib/qr";

const SITE_URL = "https://amilcargit-web.vercel.app";
const stagger = (value: number) => ({ "--d": value }) as CSSProperties;

// Código QR de la página: los cuadritos aparecen en ola desde una esquina, una luz lo barre y se puede
// descargar como imagen o copiar el enlace. Los módulos siempre son oscuros sobre fondo blanco para que cualquier cámara lo lea.
export default function QrCard() {
  const matrix = useMemo(() => qrMatrix(SITE_URL), []);
  const size = matrix.length;
  const ref = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setSeen(true);
        observer.disconnect();
      }
    }, { threshold: 0.3 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const download = () => {
    const scale = 12;
    const margin = 4;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = (size + margin * 2) * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#07091a";
    matrix.forEach((row, r) => row.forEach((dark, c) => dark && ctx.fillRect((c + margin) * scale, (r + margin) * scale, scale, scale)));
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "qr-amilcargit.png";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SITE_URL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* sin portapapeles */
    }
  };

  return (
    <section ref={ref} className={`qr-section ${seen ? "is-visible" : ""}`} id="qr" aria-labelledby="qr-title">
      <div className="projects-head">
        <span>ESCANÉAME</span>
        <h2 id="qr-title">Mi página en tu cámara</h2>
      </div>
      <div className="qr-stage">
        <span className="qr-ring" aria-hidden="true" />
        <div className="qr-plate">
          <svg viewBox={`-2 -2 ${size + 4} ${size + 4}`} role="img" aria-label={`Código QR que abre ${SITE_URL}`} shapeRendering="crispEdges">
            <rect x="-2" y="-2" width={size + 4} height={size + 4} fill="#fff" />
            {matrix.map((row, r) =>
              row.map((dark, c) => dark && <rect key={`${r}-${c}`} className="qr-dot" x={c} y={r} width="1.02" height="1.02" fill="#07091a" style={stagger(r + c)} />),
            )}
          </svg>
          <span className="qr-scan" aria-hidden="true" />
        </div>
      </div>
      <p className="qr-text">Apunta la cámara del celular y abre la página al instante.</p>
      <div className="qr-actions">
        <button type="button" onClick={download}>DESCARGAR QR <b aria-hidden="true">↓</b></button>
        <button type="button" className={copied ? "is-copied" : ""} onClick={copy}>{copied ? "ENLACE COPIADO ✓" : "COPIAR ENLACE"}</button>
      </div>
    </section>
  );
}
