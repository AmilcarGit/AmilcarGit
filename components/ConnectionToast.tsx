"use client";

import { useEffect, useRef, useState } from "react";

type Status = "offline" | "online" | null;

const messages = {
  offline: { kicker: "SIN CONEXIÓN", text: "Sin conexión, pero sigues viendo la página" },
  online: { kicker: "CONECTADO", text: "Ya estás de vuelta" },
} as const;

// Avisa cuando se pierde y cuando vuelve el internet, con una animación distinta para cada caso.
export default function ConnectionToast() {
  const [status, setStatus] = useState<Status>(null);
  const [leaving, setLeaving] = useState(false);
  const wasOffline = useRef(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const clear = () => {
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
    };
    const hide = () => {
      setLeaving(true);
      timers.current.push(
        window.setTimeout(() => {
          setStatus(null);
          setLeaving(false);
        }, 450),
      );
    };
    const goOffline = () => {
      clear();
      wasOffline.current = true;
      setLeaving(false);
      setStatus("offline");
      timers.current.push(window.setTimeout(hide, 6000));
    };
    const goOnline = () => {
      if (!wasOffline.current) return;
      clear();
      wasOffline.current = false;
      setLeaving(false);
      setStatus("online");
      timers.current.push(window.setTimeout(hide, 3800));
    };

    if (!navigator.onLine) goOffline();
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      clear();
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  if (!status) return null;
  const { kicker, text } = messages[status];

  return (
    <div
      className={`conn-toast conn-toast-${status} ${leaving ? "conn-toast-leave" : ""}`}
      role="status"
      aria-live="polite"
    >
      <span className="conn-toast-icon" aria-hidden="true">
        <i className="conn-toast-ring" />
        <svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round">
          <path className="conn-arc conn-arc-3" d="M2 8.8a15 15 0 0 1 20 0" />
          <path className="conn-arc conn-arc-2" d="M5 12.5a10 10 0 0 1 14 0" />
          <path className="conn-arc conn-arc-1" d="M8.5 16a5 5 0 0 1 7 0" />
          <circle className="conn-dot" cx="12" cy="19.5" r="1.2" />
          {status === "offline" && <path className="conn-slash" d="M3 3l18 18" />}
        </svg>
      </span>
      <span className="conn-toast-text">
        <small>{kicker}</small>
        <strong>{text}</strong>
      </span>
      {status === "online" && (
        <span className="conn-sparks" aria-hidden="true">
          <i /><i /><i /><i /><i /><i />
        </span>
      )}
    </div>
  );
}
