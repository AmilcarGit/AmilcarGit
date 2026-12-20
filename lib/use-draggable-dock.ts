import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";

const STORAGE_KEY = "amilcargit-music-pos";
const RADIUS = 28; // la mitad del botón flotante
const MARGIN = 8;
const DRAG_THRESHOLD = 6;

type Ratio = { fx: number; fy: number };

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

// Permite arrastrar el círculo de música a cualquier parte de la pantalla (táctil o mouse).
// La posición se guarda como proporción de la pantalla, así sigue visible si el celular gira.
// Si el círculo queda en la mitad de abajo el panel se abre hacia arriba, y si queda arriba, hacia abajo;
// del mismo modo se alinea a la izquierda o a la derecha para que el panel no se salga de la pantalla.
export function useDraggableDock(onDragStart?: () => void) {
  const [ratio, setRatio] = useState<Ratio | null>(null);
  const [viewport, setViewport] = useState({ w: 0, h: 0 });
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ id: number; sx: number; sy: number; cx: number; cy: number; moved: boolean } | null>(null);
  const latest = useRef<Ratio | null>(null);
  const suppressClick = useRef(false);

  useEffect(() => {
    const read = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    read();
    window.addEventListener("resize", read);
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<Ratio> | null;
      if (saved && Number.isFinite(saved.fx) && Number.isFinite(saved.fy)) {
        const restored = { fx: clamp(saved.fx as number, 0, 1), fy: clamp(saved.fy as number, 0, 1) };
        latest.current = restored;
        setRatio(restored);
      }
    } catch {
      // Sin almacenamiento disponible: se usa la posición original.
    }
    return () => window.removeEventListener("resize", read);
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    drag.current = {
      id: event.pointerId,
      sx: event.clientX,
      sy: event.clientY,
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    const dx = event.clientX - current.sx;
    const dy = event.clientY - current.sy;
    if (!current.moved) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      current.moved = true;
      setDragging(true);
      onDragStart?.();
    }
    const w = window.innerWidth;
    const h = window.innerHeight;
    const cx = clamp(current.cx + dx, RADIUS + MARGIN, w - RADIUS - MARGIN);
    const cy = clamp(current.cy + dy, RADIUS + MARGIN, h - RADIUS - MARGIN);
    latest.current = { fx: cx / w, fy: cy / h };
    setRatio(latest.current);
  };

  const onPointerEnd = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (!current.moved) return;
    setDragging(false);
    // Tras arrastrar, el navegador dispara un "click" que no debe abrir ni cerrar el panel.
    suppressClick.current = true;
    window.setTimeout(() => {
      suppressClick.current = false;
    }, 60);
    try {
      if (latest.current) localStorage.setItem(STORAGE_KEY, JSON.stringify(latest.current));
    } catch {
      // Sin almacenamiento disponible: la posición dura solo esta visita.
    }
  };

  let dockStyle: CSSProperties | undefined;
  if (ratio && viewport.w > 0) {
    const { w, h } = viewport;
    const cx = clamp(ratio.fx * w, RADIUS + MARGIN, w - RADIUS - MARGIN);
    const cy = clamp(ratio.fy * h, RADIUS + MARGIN, h - RADIUS - MARGIN);
    const openUp = cy > h / 2;
    const alignRight = cx > w / 2;
    dockStyle = {
      left: alignRight ? "auto" : cx - RADIUS,
      right: alignRight ? w - cx - RADIUS : "auto",
      top: openUp ? "auto" : cy - RADIUS,
      bottom: openUp ? h - cy - RADIUS : "auto",
      alignItems: alignRight ? "flex-end" : "flex-start",
      flexDirection: openUp ? "column" : "column-reverse",
    };
  }

  return {
    dockStyle,
    dragging,
    handlers: { onPointerDown, onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd },
    consumeClick: () => {
      const blocked = suppressClick.current;
      suppressClick.current = false;
      return blocked;
    },
  };
}
