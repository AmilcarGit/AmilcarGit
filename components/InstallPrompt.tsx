"use client";

import { useEffect, useState } from "react";

type InstallChoice = { outcome: "accepted" | "dismissed"; platform: string };
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<InstallChoice>;
};

export default function InstallPrompt() {
  const [visible, setVisible] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<InstallPromptEvent | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [platform, setPlatform] = useState<"ios" | "android" | "other">("other");
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const nav = navigator as Navigator & { standalone?: boolean };
    const standalone = window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
    if (standalone) {
      setInstalled(true);
      return;
    }

    const userAgent = navigator.userAgent;
    setPlatform(/iPhone|iPad|iPod/i.test(userAgent) ? "ios" : /Android/i.test(userAgent) ? "android" : "other");

    const dismissed = sessionStorage.getItem("amilcargit-install-dismissed") === "1";
    const timer = window.setTimeout(() => {
      if (!dismissed) setVisible(true);
    }, 1700);

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as InstallPromptEvent);
      if (!dismissed) setVisible(true);
    };

    const handleInstalled = () => {
      setInstalled(true);
      setVisible(false);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const dismiss = () => {
    sessionStorage.setItem("amilcargit-install-dismissed", "1");
    setVisible(false);
  };

  const install = async () => {
    if (!deferredPrompt) {
      setShowHelp(true);
      return;
    }

    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (choice.outcome === "accepted") {
        setInstalled(true);
        setVisible(false);
      } else {
        setShowHelp(true);
      }
    } catch {
      setShowHelp(true);
    }
  };

  if (!visible || installed) return null;

  const installLabel = deferredPrompt ? "INSTALAR AMILCARGIT" : "CÓMO INSTALAR";

  return (
    <div className="install-prompt-layer" role="presentation">
      <section className="install-prompt-card" role="dialog" aria-modal="true" aria-labelledby="install-prompt-title">
        <video className="install-prompt-video" autoPlay muted loop playsInline preload="metadata" aria-hidden="true">
          <source src="https://files.catbox.moe/ghwouv.mp4" type="video/mp4" />
        </video>
        <div className="install-prompt-shade" aria-hidden="true" />
        <div className="install-prompt-content">
          <div className="install-prompt-topline">
            <span className="install-prompt-chip"><i /> EXPERIENCIA APP</span>
            <button className="install-prompt-close" type="button" onClick={dismiss} aria-label="Cerrar aviso">×</button>
          </div>
          <div className="install-prompt-symbol" aria-hidden="true"><span>A.</span></div>
          <p className="install-prompt-eyebrow">TU ESPACIO DIGITAL, SIEMPRE CONTIGO</p>
          <h2 id="install-prompt-title">Lleva <span>AMILCARGIT</span><br />a tu celular.</h2>
          <p className="install-prompt-description">Instálala en tu pantalla de inicio y ábrela como una aplicación, sin buscar el navegador cada vez.</p>

          {showHelp && (
            <div className="install-prompt-help">
              {platform === "ios" ? (
                <>En Safari, toca <b>Compartir</b> y elige <b>Agregar a pantalla de inicio</b>.</>
              ) : platform === "android" ? (
                <>En Chrome, abre el menú <b>⋮</b> y selecciona <b>Instalar aplicación</b> o <b>Agregar a pantalla principal</b>.</>
              ) : (
                <>Abre el menú de tu navegador y busca <b>Instalar AMILCARGIT</b> o <b>Instalar aplicación</b>.</>
              )}
            </div>
          )}

          <div className="install-prompt-actions">
            <button className="install-prompt-primary" type="button" onClick={install}>
              {installLabel}<span>↗</span>
            </button>
            <button className="install-prompt-later" type="button" onClick={dismiss}>AHORA NO</button>
          </div>
          <p className="install-prompt-footnote">INSTALACIÓN GRATUITA · SIN DESCARGAS EXTERNAS</p>
        </div>
      </section>
    </div>
  );
}
