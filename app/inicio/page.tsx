"use client";

import { useMemo } from "react";

const welcomeText =
  "Sé bienvenid@ a mi página, donde encontrarás links directos y cosas que te pueden sorprender.";

export default function InicioPage() {
  const letters = useMemo(() => Array.from(welcomeText), []);

  return (
    <main className="landing-page">
      <video
        className="landing-background landing-background-desktop"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
      >
        <source src="https://files.catbox.moe/drfqkj.mp4" type="video/mp4" />
      </video>
      <video
        className="landing-background landing-background-mobile"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
      >
        <source src="https://files.catbox.moe/yhj8g7.mp4" type="video/mp4" />
      </video>
      <div className="landing-overlay" aria-hidden="true" />
      <div className="landing-noise" aria-hidden="true" />

      <header className="landing-header">
        <a className="landing-logo" href="/" aria-label="Volver al inicio">
          <span>A<span>.</span></span>
          <b>AMILCARGIT</b>
        </a>
        <span className="landing-status"><i /> TU NUEVO ESPACIO DIGITAL</span>
      </header>

      <section className="landing-center" aria-labelledby="landing-title">
        <p className="landing-kicker">HAS LLEGADO</p>
        <h1 id="landing-title" className="landing-title">
          Bienvenid<span>@</span>
        </h1>
        <p className="landing-message" aria-label={welcomeText}>
          {letters.map((letter, index) => (
            <span
              className="landing-letter"
              aria-hidden="true"
              key={index}
              style={{
                animationDelay: `${(index / Math.max(letters.length - 1, 1)) * 9500}ms`,
              }}
            >
              {letter === " " ? "\u00a0" : letter}
            </span>
          ))}
        </p>
        <span className="landing-bottom-mark" aria-hidden="true">✦</span>
      </section>

      <footer className="landing-footer">
        <span>AMILCARGIT © 2026</span>
        <span>PERÚ</span>
      </footer>
    </main>
  );
}
