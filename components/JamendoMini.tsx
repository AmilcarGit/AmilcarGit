"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { PAGE_TRACK, playTrack } from "@/lib/audio";
import type { JamendoTrack } from "@/lib/jamendo";

const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

// Música libre de Jamendo: suena completa por el mismo reproductor del círculo (volumen y pausa incluidos).
export default function JamendoMini() {
  const [query, setQuery] = useState("");
  const [tracks, setTracks] = useState<JamendoTrack[]>([]);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "empty" | "error" | "offline">("idle");
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  const search = async (event: FormEvent) => {
    event.preventDefault();
    const text = query.trim();
    if (text.length < 2) return;
    if (!navigator.onLine) {
      setStatus("offline");
      return;
    }
    controller.current?.abort();
    const ctl = new AbortController();
    controller.current = ctl;
    setStatus("loading");
    try {
      const response = await fetch(`/api/jamendo?q=${encodeURIComponent(text)}`, { signal: ctl.signal });
      if (!response.ok) throw new Error("fallo");
      const data = (await response.json()) as { tracks?: JamendoTrack[] };
      const list = data.tracks ?? [];
      setTracks(list);
      setStatus(list.length ? "idle" : "empty");
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setStatus("error");
    }
  };

  const messages = { loading: "Buscando…", empty: "No encontré nada con ese nombre.", error: "La búsqueda no está disponible ahora.", offline: "Necesitas internet para buscar." } as const;
  const playing = tracks.find((track) => track.id === playingId) ?? null;

  return (
    <div className="spotify-mini">
      <form className="music-search-form" onSubmit={search}>
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Canción, artista o estilo" maxLength={80} enterKeyHint="search" aria-label="Buscar en Jamendo" />
        <button type="submit" disabled={status === "loading"} aria-label="Buscar">⌕</button>
      </form>
      {status !== "idle" && <p className="music-search-status" role="status">{messages[status]}</p>}

      {playing && (
        <div className="music-now" role="status">
          <span className="music-now-eq" aria-hidden="true"><i /><i /><i /></span>
          <span className="music-now-text"><small>SUENA AHORA</small><strong>{playing.title}</strong><em>{playing.artist}</em></span>
          <button type="button" onClick={() => { playTrack(PAGE_TRACK, { loop: true }); setPlayingId(null); }}>VOLVER</button>
        </div>
      )}

      {tracks.length > 0 && (
        <ul className="music-results">
          {tracks.map((track) => (
            <li key={track.id}>
              <button type="button" className={playingId === track.id ? "is-current" : undefined} onClick={() => { playTrack(track.audio, { loop: false }); setPlayingId(track.id); }}>
                {track.cover ? <img src={track.cover} alt="" width={36} height={36} loading="lazy" referrerPolicy="no-referrer" /> : <span className="music-results-noart" aria-hidden="true">♪</span>}
                <span className="music-results-text"><strong>{track.title}</strong><small>{track.artist}</small></span>
                {track.duration > 0 && <time>{formatTime(track.duration)}</time>}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="spotify-mini-note">Música libre de <a href="https://www.jamendo.com" target="_blank" rel="noopener noreferrer">Jamendo</a>: suena completa, sin cuenta. Cada canción tiene la licencia de su artista.</p>
    </div>
  );
}
