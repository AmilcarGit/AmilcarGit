"use client";

import { useEffect, useMemo, useState } from "react";
import SiteVisitCounter from "@/components/SiteVisitCounter";

const whatsappChannel = "https://whatsapp.com/channel/0029Vb9kbI0K5cDKvcf4qq3w";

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
        <nav className="landing-links" aria-label="Enlaces directos">
          <a className="channel-link" href={whatsappChannel} target="_blank" rel="noopener noreferrer">
            <span className="channel-link-glow" aria-hidden="true" />
            <svg className="channel-link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
            </svg>
            <span className="channel-link-text">
              <small>CANAL DE WHATSAPP</small>
              <strong>Únete al canal</strong>
            </span>
            <b aria-hidden="true">↗</b>
          </a>
        </nav>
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
