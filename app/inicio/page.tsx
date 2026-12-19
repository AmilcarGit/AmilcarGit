"use client";

import { useEffect, useMemo, useState } from "react";
import SiteVisitCounter from "@/components/SiteVisitCounter";

const welcomeText =
  "Sé bienvenid@ a mi página, donde encontrarás links directos y cosas que te pueden sorprender.";

export default function InicioPage() {
  const letters = useMemo(() => Array.from(welcomeText), []);
  const [musicOpen, setMusicOpen] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [volume, setVolume] = useState(35);

  useEffect(() => {
    const audio = document.getElementById("amilcargit-welcome-audio") as HTMLAudioElement | null;
    if (!audio) return;
    audio.volume = volume / 100;
    setMusicPlaying(!audio.paused);
    const update = () => setMusicPlaying(!audio.paused);
    audio.addEventListener("play", update);
    audio.addEventListener("pause", update);
    return () => {
      audio.removeEventListener("play", update);
      audio.removeEventListener("pause", update);
    };
  }, []);

  useEffect(() => {
    const audio = document.getElementById("amilcargit-welcome-audio") as HTMLAudioElement | null;
    if (audio) audio.volume = volume / 100;
  }, [volume]);

  const toggleMusic = async () => {
    const audio = document.getElementById("amilcargit-welcome-audio") as HTMLAudioElement | null;
    if (!audio) return;
    if (audio.paused) {
      try {
        await audio.play();
        setMusicPlaying(true);
      } catch {
        setMusicPlaying(false);
      }
    } else {
      audio.pause();
      setMusicPlaying(false);
    }
  };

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
        <SiteVisitCounter />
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

      <div className={`music-dock ${musicOpen ? "music-dock-open" : ""}`}>
        {musicOpen && (
          <section className="music-panel" aria-label="Controles de música">
            <div className="music-panel-heading">
              <span className="music-live-dot" />
              <div><strong>AMBIENTE SONORO</strong><small>{musicPlaying ? "REPRODUCIENDO" : "EN PAUSA"}</small></div>
              <span className="music-equalizer" aria-hidden="true"><i /><i /><i /><i /><i /></span>
            </div>
            <button className="music-toggle" type="button" onClick={toggleMusic}>
              <span>{musicPlaying ? "Ⅱ" : "▶"}</span>
              {musicPlaying ? "PAUSAR MÚSICA" : "ACTIVAR MÚSICA"}
            </button>
            <div className="music-volume-row">
              <label htmlFor="music-volume">VOLUMEN</label>
              <output htmlFor="music-volume">{volume}%</output>
            </div>
            <input
              id="music-volume"
              className="music-volume"
              type="range"
              min="0"
              max="100"
              step="1"
              value={volume}
              onChange={(event) => setVolume(Number(event.target.value))}
              aria-label="Volumen de la música"
            />
            <div className="music-volume-scale"><span>SILENCIO</span><span>MÁXIMO</span></div>
          </section>
        )}
        <button
          className="music-float-button"
          type="button"
          onClick={() => setMusicOpen((open) => !open)}
          aria-label={musicOpen ? "Cerrar controles de música" : "Abrir controles de música"}
          aria-expanded={musicOpen}
        >
          <span className="music-button-rings" aria-hidden="true" />
          <span className="music-button-icon" aria-hidden="true">{musicPlaying ? "♫" : "♪"}</span>
          <span className="music-button-state" />
        </button>
      </div>
    </main>
  );
}
