"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import SiteVisitCounter from "@/components/SiteVisitCounter";
import ShareButton from "@/components/ShareButton";
import ProjectCard from "@/components/ProjectCard";
import TouchSparks from "@/components/TouchSparks";
import AboutSection from "@/components/AboutSection";
import { commandGroups } from "@/data/yuibot-guide";
import { projects } from "@/data/projects";
import { useDraggableDock } from "@/lib/use-draggable-dock";
import { useBackClose } from "@/lib/use-back-close";
import type { Layer } from "@/components/MenuDrawer";


// Se cargan solo cuando hacen falta (buscador de música al abrir el panel, guía de YuiBot al tocar VER, QR al bajar).
const MusicSearch = dynamic(() => import("@/components/MusicSearch"));
const ProjectDetail = dynamic(() => import("@/components/ProjectDetail"));
const QrCard = dynamic(() => import("@/components/QrCard"));
const MenuDrawer = dynamic(() => import("@/components/MenuDrawer"));

type DirectLink = { id: "whatsapp" | "tiktok" | "github"; href: string; label: string; title: string; icon: string };

const directLinks: DirectLink[] = [
  {
    id: "whatsapp",
    href: "https://whatsapp.com/channel/0029Vb9kbI0K5cDKvcf4qq3w",
    label: "CANAL DE WHATSAPP",
    title: "Únete al canal",
    icon: "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z",
  },
  {
    id: "tiktok",
    href: "https://www.tiktok.com/@amilkargit1",
    label: "TIKTOK · @amilkargit1",
    title: "Mira mis videos",
    icon: "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z",
  },
  {
    id: "github",
    href: "https://github.com/AmilcarGit",
    label: "GITHUB · AmilcarGit",
    title: "Mira mis proyectos",
    icon: "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12",
  },
];

const featuredProject = projects.find((project) => project.slug === "yuibot-md");
const PROJECT_VIDEO = "https://files.catbox.moe/68qtbw.mp4";
const COMMAND_COUNT = commandGroups.reduce((sum, group) => sum + group.commands.length, 0);
const PROJECT_DETAIL_VIDEO = "https://files.catbox.moe/njy2zl.mp4";

const welcomeText =
  "Sé bienvenid@ a mi página, donde encontrarás links directos y cosas que te pueden sorprender.";

export default function InicioPage() {
  const letters = useMemo(() => Array.from(welcomeText), []);
  const [musicOpen, setMusicOpen] = useState(false);
  // Una vez abierto, el panel se queda montado (oculto) para que Spotify/YouTube sigan sonando al cerrarlo.
  const [musicMounted, setMusicMounted] = useState(false);
  useEffect(() => {
    if (musicOpen) setMusicMounted(true);
  }, [musicOpen]);
  const [detailOpen, setDetailOpen] = useState(false);
  const [layer, setLayer] = useState<Layer>(null);
  const closeLayer = useBackClose(layer !== null, () => setLayer(null));
  const goTo = (id: string) => {
    closeLayer();
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
  };
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [volume, setVolume] = useState(35);
  const { dockStyle, dragging, handlers, consumeClick } = useDraggableDock(() => setMusicOpen(false));
  // Solo se carga el video de fondo que corresponde a la pantalla (antes se descargaban los dos).
  const [compact, setCompact] = useState<boolean | null>(null);
  // Con "ahorro de datos" o conexión 2G no se descarga el video de fondo (queda el degradado).
  const [saveData, setSaveData] = useState(false);

  // Cuando la página ya cargó y el celular está libre, se bajan en segundo plano las piezas diferidas:
  // así abren al instante y el modo sin conexión las encuentra guardadas (el service worker las guarda al bajarlas).
  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;
    const timer = window.setTimeout(() => {
      void import("@/components/ProjectDetail");
      void import("@/components/MusicSearch");
      void import("@/components/MenuDrawer");
      void import("@/components/QrCard");
      void import("@/components/SpotifyMini");
      void import("@/components/YoutubeMini");
      void import("@/components/JamendoMini");
    }, 4000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 760px)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    setSaveData(Boolean(connection?.saveData) || connection?.effectiveType === "slow-2g" || connection?.effectiveType === "2g");
    const update = () => setCompact(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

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
      {compact !== null && !saveData && (
        <video
          key={compact ? "mobile" : "desktop"}
          className={`landing-background ${compact ? "landing-background-mobile" : "landing-background-desktop"}`}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
        >
          <source
            src={compact ? "https://files.catbox.moe/yhj8g7.mp4" : "https://files.catbox.moe/drfqkj.mp4"}
            type="video/mp4"
          />
        </video>
      )}
      <div className="landing-overlay" aria-hidden="true" />
      <div className="landing-noise" aria-hidden="true" />

      <header className="landing-header">
        <a className="landing-logo" href="/" aria-label="Volver al inicio">
          <span>A<span>.</span></span>
          <b>AMILCARGIT</b>
        </a>
        <div className="landing-header-right">
          <SiteVisitCounter />
          <button type="button" className="menu-button" aria-label="Abrir menú" aria-haspopup="dialog" onClick={() => setLayer("menu")}>
            <i /><i /><i />
          </button>
        </div>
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
          {directLinks.map((link, index) => (
            <a
              key={link.id}
              className={`channel-link channel-link-${link.id}`}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              style={{ animationDelay: `${5.2 + index * 0.45}s, ${6.4 + index * 0.45}s` }}
            >
              <span className="channel-link-glow" aria-hidden="true" />
              <svg className="channel-link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d={link.icon} />
              </svg>
              <span className="channel-link-text">
                <small>{link.label}</small>
                <strong>{link.title}</strong>
              </span>
              <b aria-hidden="true">↗</b>
            </a>
          ))}
          <ShareButton animationDelay={`${5.2 + directLinks.length * 0.45}s, ${6.4 + directLinks.length * 0.45}s`} />
        </nav>
        <a className="projects-hint" href="#sobre-mi">SOBRE MÍ Y PROYECTOS <b aria-hidden="true">↓</b></a>
        <span className="landing-bottom-mark" aria-hidden="true">✦</span>
      </section>

      <AboutSection links={directLinks} projectCount={projects.length} commandCount={COMMAND_COUNT} />

      {featuredProject && (
        <section className="projects-section" id="proyectos" aria-labelledby="projects-title">
          <div className="projects-head">
            <span>PROYECTOS</span>
            <h2 id="projects-title">Lo que estoy construyendo</h2>
          </div>
          <ProjectCard project={featuredProject} video={PROJECT_VIDEO} onOpen={() => setDetailOpen(true)} />
        </section>
      )}

      <QrCard />

      {layer && <MenuDrawer layer={layer} onClose={closeLayer} onOpenWall={() => setLayer("wall")} onOpenChat={() => setLayer("chat")} onOpenSpotify={() => setLayer("spotify")} onOpenYoutube={() => setLayer("youtube")} onGo={goTo} />}

      {detailOpen && featuredProject && (
        <ProjectDetail project={featuredProject} video={PROJECT_DETAIL_VIDEO} onClose={() => setDetailOpen(false)} />
      )}

      <TouchSparks />

      <footer className="landing-footer">
        <span>AMILCARGIT © 2026</span>
        <span>PERÚ</span>
      </footer>

      <div className={`music-dock ${musicOpen ? "music-dock-open" : ""} ${dragging ? "music-dock-dragging" : ""}`} style={dockStyle}>
        {(musicOpen || musicMounted) && (
          <section className={`music-panel ${musicOpen ? "" : "music-panel-hidden"}`} aria-label="Controles de música" aria-hidden={!musicOpen} {...(musicOpen ? {} : { inert: true })}>
            <div className="music-panel-content">
              <div className="music-panel-heading">
                <span className="music-live-dot" />
                <div><strong>AMBIENTE SONORO</strong><small>{musicPlaying ? "REPRODUCIENDO" : "EN PAUSA"}</small></div>
                <span className="music-equalizer" aria-hidden="true"><i /><i /><i /><i /><i /></span>
              </div>
              <button className="music-toggle" type="button" onClick={toggleMusic}>
                <video className="music-toggle-video" autoPlay muted loop playsInline preload="metadata" aria-hidden="true">
                  <source src="https://files.catbox.moe/8mkz9x.mp4" type="video/mp4" />
                </video>
                <span className="music-toggle-shade" aria-hidden="true" />
                <span className="music-toggle-content"><span>{musicPlaying ? "Ⅱ" : "▶"}</span>{musicPlaying ? "PAUSAR MÚSICA" : "ACTIVAR MÚSICA"}</span>
              </button>
              <div className="music-volume-row">
                <label htmlFor="music-volume">VOLUMEN</label>
                <output htmlFor="music-volume">{volume}%</output>
              </div>
              <div className="music-volume-wrap" style={{ "--vol": `${volume}%` } as CSSProperties}>
                <div className="music-volume-fill" aria-hidden="true">
                  <video className="music-volume-video" autoPlay muted loop playsInline preload="metadata">
                    <source src="https://files.catbox.moe/8mkz9x.mp4" type="video/mp4" />
                  </video>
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
              </div>
              <div className="music-volume-scale"><span>SILENCIO</span><span>MÁXIMO</span></div>
              <MusicSearch />
            </div>
          </section>
        )}
        <button
          className="music-float-button"
          type="button"
          {...handlers}
          onClick={() => {
            if (consumeClick()) return;
            setMusicOpen((open) => !open);
          }}
          title="Toca para abrir · arrastra para mover"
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
