"use client";

import YoutubeMini from "@/components/YoutubeMini";

// YouTube en su propia pestaña del menú: buscar y escuchar con el reproductor oficial.
export default function YoutubePanel({ onClose }: { onClose: () => void }) {
  return (
    <div className="chat-overlay spotify-overlay" role="dialog" aria-modal="true" aria-label="YouTube">
      <header className="chat-top">
        <button type="button" className="wall-overlay-back" onClick={onClose}>← VOLVER</button>
        <div className="chat-title"><div><strong>YOUTUBE</strong><small>solo escuchar</small></div></div>
      </header>
      <div className="spotify-list"><YoutubeMini /></div>
      <p className="chat-note">Si cierras esta pestaña la canción se detiene. Para seguir escuchando mientras recorres la página, búscala en el círculo de música ♪.</p>
    </div>
  );
}
