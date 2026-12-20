"use client";

import { useEffect, useRef } from "react";

type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; hue: number; ring?: boolean };

const MAX_PARTICLES = 140;
const HUES = [330, 190, 265, 150]; // rosa, cian, violeta, menta (los colores de la página)

// Efecto de luz al tocar: cada toque suelta chispas y una onda; al arrastrar el dedo o el mouse deja una estela.
// Es un <canvas> que no recibe toques (pointer-events: none), solo dibuja mientras hay partículas y se apaga si el usuario
// prefiere menos movimiento. No toca el audio ni el scroll.
export default function TouchSparks() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const particles: Particle[] = [];
    let raf = 0;
    let last = 0;
    let lastTrail = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const push = (particle: Particle) => {
      if (particles.length >= MAX_PARTICLES) particles.shift();
      particles.push(particle);
    };

    const burst = (x: number, y: number) => {
      const base = HUES[Math.floor(Math.random() * HUES.length)];
      push({ x, y, vx: 0, vy: 0, life: 0, max: 520, size: 6, hue: base, ring: true });
      for (let i = 0; i < 14; i += 1) {
        const angle = (Math.PI * 2 * i) / 14 + Math.random() * 0.4;
        const speed = 0.08 + Math.random() * 0.22;
        push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 0, max: 520 + Math.random() * 420, size: 1.6 + Math.random() * 2.6, hue: base + (Math.random() * 50 - 25) });
      }
    };

    const trail = (x: number, y: number) => {
      push({ x, y, vx: (Math.random() - 0.5) * 0.04, vy: -0.02 - Math.random() * 0.05, life: 0, max: 520 + Math.random() * 300, size: 1.4 + Math.random() * 2.2, hue: HUES[Math.floor(Math.random() * HUES.length)] });
    };

    const frame = (now: number) => {
      const dt = Math.min(now - (last || now), 40);
      last = now;
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.max) {
          particles.splice(i, 1);
          continue;
        }
        const t = p.life / p.max;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.985;
        p.vy *= 0.985;
        if (p.ring) {
          ctx.strokeStyle = `hsla(${p.hue},95%,72%,${(1 - t) * 0.85})`;
          ctx.lineWidth = 2 * (1 - t) + 0.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size + t * 46, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          const radius = p.size * (1 - t * 0.6);
          const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius * 4);
          glow.addColorStop(0, `hsla(${p.hue},100%,80%,${(1 - t) * 0.95})`);
          glow.addColorStop(1, `hsla(${p.hue},100%,60%,0)`);
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius * 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (particles.length) raf = requestAnimationFrame(frame);
      else {
        raf = 0;
        last = 0;
        ctx.clearRect(0, 0, width, height);
      }
    };

    const wake = () => {
      if (!raf && !document.hidden) raf = requestAnimationFrame(frame);
    };

    const onDown = (event: PointerEvent) => {
      burst(event.clientX, event.clientY);
      wake();
    };
    const onMove = (event: PointerEvent) => {
      // Mouse: siempre. Dedo/lápiz: solo mientras toca (pointermove ya solo llega así).
      const now = performance.now();
      if (now - lastTrail < 28) return;
      lastTrail = now;
      trail(event.clientX, event.clientY);
      wake();
    };
    const onHide = () => {
      if (document.hidden && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
        last = 0;
      } else if (particles.length) wake();
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("visibilitychange", onHide);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);

  return <canvas ref={canvasRef} className="touch-sparks" aria-hidden="true" />;
}
