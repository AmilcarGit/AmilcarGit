"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import SiteVisitCounter from "@/components/SiteVisitCounter";
import AnimatedClock from "@/components/AnimatedClock";
import DailyPhrase from "@/components/DailyPhrase";
import { playTrack } from "@/lib/audio";

export default function Home() {
  const router = useRouter();
  const eyesVideoRef = useRef<HTMLVideoElement>(null);
  const [showEyes, setShowEyes] = useState(false);
  const [lightning, setLightning] = useState(false);

  // El video de rayos usa mezcla de capas (costosa): solo en pantallas grandes y equipos con suficiente potencia.
  useEffect(() => {
    const small = window.matchMedia("(max-width: 760px)").matches;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cores = navigator.hardwareConcurrency ?? 8;
    setLightning(!small && !calm && cores > 4);
  }, []);

  const finishEntrance = () => {
    // La pista de los ojos permanece en el reproductor global y continúa en /inicio.
    setShowEyes(false);
    router.push("/inicio");
  };

  useEffect(() => {
    const welcomeAudio = document.getElementById("amilcargit-welcome-audio") as HTMLAudioElement | null;
    welcomeAudio?.play().catch(() => {
      // El navegador puede exigir una interacción para iniciar el audio.
    });
  }, []);

  useEffect(() => {
    if (!showEyes) return;
    const timer = window.setTimeout(finishEntrance, 4000);
    return () => window.clearTimeout(timer);
  }, [showEyes]);

  const playEntrance = async () => {
    if (showEyes) return;
    playTrack("https://www.image2url.com/r2/default/audio/1797692745287-5e1da890-42e5-441f-86cd-470c428841f6.mp3");
    setShowEyes(true);
    requestAnimationFrame(() => {
      const eyes = eyesVideoRef.current;
      if (!eyes) return;
      eyes.muted = true;
      eyes.play().catch(finishEntrance);
    });
  };

  return (
    <main className="welcome-page">
      <video
        className="welcome-video"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        poster="https://files.catbox.moe/kfdaqd.jpg"
        aria-hidden="true"
      >
        <source src="https://files.catbox.moe/11d4v6.mp4" type="video/mp4" />
      </video>
      {lightning && (
        <video
          className="lightning-video"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
        >
          <source src="https://files.catbox.moe/mdihqa.mp4" type="video/mp4" />
        </video>
      )}
      <div className="welcome-shade" aria-hidden="true" />
      <div className="welcome-grain" aria-hidden="true" />

      <header className="welcome-top">
        <div className="welcome-brand" aria-label="AMILCARGIT">
          <span className="welcome-brand-mark">A<span>.</span></span>
          <span>AMILCARGIT</span>
        </div>
        <div className="welcome-top-tools">
          <AnimatedClock />
          <SiteVisitCounter />
        </div>
      </header>

      <section className="welcome-content" aria-labelledby="welcome-title">
        <div className="welcome-photo-wrap">
          <span className="photo-orbit photo-orbit-one" />
          <span className="photo-orbit photo-orbit-two" />
          <div className="welcome-photo-frame">
            <img
              className="welcome-photo"
              src="https://files.catbox.moe/kfdaqd.jpg"
              alt="Imagen de portada de AmilcarGit"
              fetchPriority="high"
            />
          </div>
          <span className="photo-spark spark-one">✳</span>
          <span className="photo-spark spark-two">✦</span>
        </div>

        <div className="welcome-copy">
          <p className="welcome-eyebrow"><span /> UN NUEVO ESPACIO DIGITAL</p>
          <h1 id="welcome-title" className="lightning-title">
            Bienvenido a<br /><span>AmilcarGit</span><b>.</b>
          </h1>
          <p className="welcome-description">
            Ideas, creatividad y tecnología en un solo lugar.
          </p>
          <DailyPhrase />
          <button
            className={`welcome-cta ${showEyes ? "is-launching" : ""}`}
            type="button"
            onClick={playEntrance}
            disabled={showEyes}
          >
            <span className="welcome-cta-glow" aria-hidden="true" /><span className="welcome-cta-label">ENTRAR</span><b aria-hidden="true">↗</b>
          </button>
        </div>
      </section>

      <footer className="welcome-footer">
        <span>AMILCARGIT <i>©</i> 2026</span>
        <span className="welcome-footer-center">CREADO CON CURIOSIDAD <b>✳</b></span>
        <span>PERÚ</span>
      </footer>

      {showEyes && (
        <div className="eyes-transition" role="status" aria-label="Animación de entrada">
          <video
            ref={eyesVideoRef}
            className="eyes-transition-video"
            muted
            playsInline
            autoPlay
            preload="auto"
            onError={finishEntrance}
          >
            <source src="https://files.catbox.moe/9v4129.mp4" type="video/mp4" />
          </video>
        </div>
      )}
    </main>
  );
}
