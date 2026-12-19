"use client";

import { useEffect, useRef, useState } from "react";

const SHARE_TEXT = "Mira la página de AmilcarGit: ideas, creatividad y tecnología en un solo lugar.";
const SHARE_ICON =
  "M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z";

// Abre el menú de compartir del celular (para mandar la página por WhatsApp u otra app).
// Si el navegador no lo permite, abre WhatsApp directamente con el mensaje listo.
export default function ShareButton({ animationDelay }: { animationDelay?: string }) {
  const [sent, setSent] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const share = async () => {
    const url = `${location.origin}/`;
    let done = false;
    if (navigator.share) {
      try {
        await navigator.share({ title: "AMILCARGIT", text: SHARE_TEXT, url });
        done = true;
      } catch (error) {
        if ((error as DOMException).name === "AbortError") return; // la persona cerró el menú
      }
    }
    if (!done) {
      window.open(`https://wa.me/?text=${encodeURIComponent(`${SHARE_TEXT} ${url}`)}`, "_blank", "noopener,noreferrer");
    }
    setSent(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSent(false), 2800);
  };

  return (
    <button
      type="button"
      className={`channel-link channel-link-share ${sent ? "is-sent" : ""}`}
      onClick={share}
      style={animationDelay ? { animationDelay } : undefined}
    >
      <span className="channel-link-glow" aria-hidden="true" />
      <svg className="channel-link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d={SHARE_ICON} />
      </svg>
      <span className="channel-link-text">
        <small>{sent ? "GRACIAS" : "COMPARTIR"}</small>
        <strong>{sent ? "¡Compartido!" : "Pásala por WhatsApp"}</strong>
      </span>
      <b aria-hidden="true">↗</b>
      <span className="share-burst" aria-hidden="true">
        <i /><i /><i /><i /><i /><i /><i /><i />
      </span>
    </button>
  );
}
