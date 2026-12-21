"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import WallpaperGallery from "@/components/WallpaperGallery";
import ChatPanel from "@/components/ChatPanel";
import SpotifyPanel from "@/components/SpotifyPanel";
import YoutubePanel from "@/components/YoutubePanel";

export type Layer = null | "menu" | "wall" | "chat" | "spotify" | "youtube";
type Props = { layer: Layer; onClose: () => void; onOpenWall: () => void; onOpenChat: () => void; onOpenSpotify: () => void; onOpenYoutube: () => void; onGo: (id: string) => void };

const stagger = (index: number) => ({ "--i": index }) as CSSProperties;

const items: { id: string; icon: string; label: string; hint: string }[] = [
  { id: "sobre-mi", icon: "◉", label: "Sobre mí", hint: "Quién soy y lo que sé hacer" },
  { id: "proyectos", icon: "✦", label: "Proyectos", hint: "YuiBot-MD y la guía de instalación" },
  { id: "qr", icon: "▦", label: "Mi código QR", hint: "Escanéalo o descárgalo" },
];

// Menú lateral (las 3 rayitas) y panel de fondos animados. Se dibujan dentro de la página (no en un portal)
// para quedar por debajo del círculo de música y que la música se pueda controlar siempre.
export default function MenuDrawer({ layer, onClose, onOpenWall, onOpenChat, onOpenSpotify, onOpenYoutube, onGo }: Props) {
  const panelRef = useRef<HTMLElement>(null);
  const wallRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (layer === "menu") panelRef.current?.focus();
    if (layer === "wall") wallRef.current?.focus();
  }, [layer]);

  if (!layer) return null;

  if (layer === "chat") return <ChatPanel onClose={onClose} />;
  if (layer === "spotify") return <SpotifyPanel onClose={onClose} />;
  if (layer === "youtube") return <YoutubePanel onClose={onClose} />;

  if (layer === "wall") {
    return (
      <div className="wall-overlay" role="dialog" aria-modal="true" aria-label="Fondos animados">
        <div className="wall-overlay-scroll" ref={wallRef} tabIndex={-1}>
          <button type="button" className="wall-overlay-back" onClick={onClose}>← VOLVER</button>
          <WallpaperGallery />
        </div>
      </div>
    );
  }

  return (
    <div className="menu-layer">
      <button type="button" className="menu-backdrop" aria-label="Cerrar menú" onClick={onClose} />
      <nav ref={panelRef} className="menu-panel" role="dialog" aria-modal="true" aria-label="Menú" tabIndex={-1}>
        <div className="menu-head">
          <strong>MENÚ</strong>
          <button type="button" className="menu-close" onClick={onClose} aria-label="Cerrar menú"><i /><i /></button>
        </div>
        <ul>
          <li style={stagger(0)}>
            <button type="button" className="menu-item menu-item-hot menu-item-chat" onClick={onOpenChat}>
              <span className="menu-item-icon" aria-hidden="true">✺</span>
              <span><strong>Chat con IA</strong><small>Habla con Yui: pregunta lo que quieras</small></span>
              <b aria-hidden="true">→</b>
            </button>
          </li>
          <li style={stagger(1)}>
            <button type="button" className="menu-item menu-item-hot" onClick={onOpenSpotify}>
              <span className="menu-item-icon" aria-hidden="true">♫</span>
              <span><strong>Spotify</strong><small>Busca y escucha canciones (sin descargar)</small></span>
              <b aria-hidden="true">→</b>
            </button>
          </li>
          <li style={stagger(2)}>
            <button type="button" className="menu-item menu-item-hot" onClick={onOpenYoutube}>
              <span className="menu-item-icon" aria-hidden="true">▶</span>
              <span><strong>YouTube</strong><small>Busca y escucha canciones completas</small></span>
              <b aria-hidden="true">→</b>
            </button>
          </li>
          <li style={stagger(3)}>
            <button type="button" className="menu-item menu-item-hot" onClick={onOpenWall}>
              <span className="menu-item-icon" aria-hidden="true">❖</span>
              <span><strong>Fotos y fondos animados</strong><small>Descárgalos para tu celular o PC</small></span>
              <b aria-hidden="true">→</b>
            </button>
          </li>
          {items.map((item, index) => (
            <li key={item.id} style={stagger(index + 4)}>
              <button type="button" className="menu-item" onClick={() => onGo(item.id)}>
                <span className="menu-item-icon" aria-hidden="true">{item.icon}</span>
                <span><strong>{item.label}</strong><small>{item.hint}</small></span>
                <b aria-hidden="true">→</b>
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
