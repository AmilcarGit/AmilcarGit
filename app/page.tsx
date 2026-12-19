"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();
  const eyesVideoRef = useRef<HTMLVideoElement>(null);
  const eyesAudioRef = useRef<HTMLAudioElement>(null);
  const [showEyes, setShowEyes] = useState(false);

  const finishEntrance = () => {
    if (eyesAudioRef.current) {
      eyesAudioRef.current.pause();
      eyesAudioRef.current.currentTime = 0;
    }
    const welcomeAudio = document.getElementById("amilcargit-welcome-audio") as HTMLAudioElement | null;
    welcomeAudio?.play().catch(() => {
      // Si el navegador bloquea la reproducción, el control flotante permitirá activarla.
    });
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
    const welcomeAudio = document.getElementById("amilcargit-welcome-audio") as HTMLAudioElement | null;
    welcomeAudio?.pause();
    setShowEyes(true);
    requestAnimationFrame(async () => {
      try {
        await eyesVideoRef.current?.play();
        await eyesAudioRef.current?.play();
      } catch {
        finishEntrance();
      }
    });
  };

  return (
    <main className="welcome-page">
      <audio
        ref={eyesAudioRef}
        src="https://www.image2url.com/r2/default/audio/1797692745287-5e1da890-42e5-441f-86cd-470c428841f6.mp3"
        loop
        preload="auto"
      />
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
        <source src="https://files.catbox.moe/ghwouv.mp4" type="video/mp4" />
      </video>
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
      <div className="welcome-shade" aria-hidden="true" />
      <div className="welcome-grain" aria-hidden="true" />

      <header className="welcome-top">
        <div className="welcome-brand" aria-label="AMILCARGIT">
          <span className="welcome-brand-mark">A<span>.</span></span>
          <span>AMILCARGIT</span>
        </div>
        <span className="welcome-location"><i /> INDEPENDENT DIGITAL CREATOR</span>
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
          <button
            className="welcome-cta"
            type="button"
            onClick={playEntrance}
            disabled={showEyes}
          >
            <span>ENTRAR</span><b>↗</b>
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
