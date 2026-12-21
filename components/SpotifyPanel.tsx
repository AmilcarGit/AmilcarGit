"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import SpotifyHelp from "@/components/SpotifyHelp";
import { TRENDING_CHIPS, TRENDING_QUERY } from "@/data/trending";
import { onPageAudioPlay, pausePageAudio } from "@/lib/audio";
import { embedUrl, spotifyUrl, type SpotifyTrack } from "@/lib/spotify";

// Buscar y escuchar con el reproductor oficial de Spotify. Aquí no se descarga nada.
export default function SpotifyPanel({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [tracks, setTracks] = useState<SpotifyTrack[]>([]);
  const [current, setCurrent] = useState<SpotifyTrack | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "empty" | "error" | "offline">("idle");
  const [trending, setTrending] = useState<SpotifyTrack[]>([]);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);
  // "Éxitos del momento": se cargan solos al abrir la pestaña y desaparecen en cuanto la persona escribe.
  useEffect(() => {
    if (!navigator.onLine) return;
    const ctl = new AbortController();
    fetch(`/api/spotify?q=${encodeURIComponent(TRENDING_QUERY)}`, { signal: ctl.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { tracks?: SpotifyTrack[] } | null) => setTrending(data?.tracks ?? []))
      .catch(() => {});
    return () => ctl.abort();
  }, []);
  // Si vuelve a sonar la música de la página, se quita el reproductor para que no se mezclen.
  useEffect(() => onPageAudioPlay(() => setCurrent(null)), []);

  const run = async (text: string) => {
    if (text.length < 2) return;
    if (!navigator.onLine) {
      setState("offline");
      return;
    }
    controller.current?.abort();
    const ctl = new AbortController();
    controller.current = ctl;
    setState("loading");
    try {
      const response = await fetch(`/api/spotify?q=${encodeURIComponent(text)}`, { signal: ctl.signal });
      const data = (await response.json()) as { tracks?: SpotifyTrack[] };
      if (!response.ok) throw new Error("fallo");
      const list = data.tracks ?? [];
      setTracks(list);
      setState(list.length ? "idle" : "empty");
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setState("error");
    }
  };
  const search = (event: FormEvent) => {
    event.preventDefault();
    void run(query.trim());
  };


  const trendingOn = !query.trim() && tracks.length === 0;
  const shown = tracks.length > 0 ? tracks : trendingOn ? trending : [];
  const chips = trendingOn && (
    <div className="trend-chips" aria-label="Lo más buscado">
      <span>LO MÁS BUSCADO</span>
      {TRENDING_CHIPS.map((chip) => (
        <button key={chip} type="button" onClick={() => { setQuery(chip); void run(chip); }}>{chip}</button>
      ))}
    </div>
  );

  return (
    <div className="chat-overlay spotify-overlay" role="dialog" aria-modal="true" aria-label="Spotify">
      <header className="chat-top">
        <button type="button" className="wall-overlay-back" onClick={onClose}>← VOLVER</button>
        <div className="chat-title"><div><strong>SPOTIFY</strong><small>solo escuchar</small></div></div>
      </header>

      <form className="chat-form spotify-form" onSubmit={search}>
        <input value={query} onChange={(event) => setQuery(event.target.value)} maxLength={80} placeholder="Canción o artista…" aria-label="Buscar en Spotify" autoComplete="off" enterKeyHint="search" />
        <button type="submit" className="chat-send" disabled={state === "loading" || query.trim().length < 2} aria-label="Buscar">⌕</button>
      </form>
      {chips}

      {current && embedUrl(current.id) && (
        <div className="spotify-player">
          <iframe key={current.id} title={`Reproductor de ${current.title}`} src={embedUrl(current.id)} width="100%" height="152" loading="lazy" allow="encrypted-media; clipboard-write" referrerPolicy="strict-origin-when-cross-origin" />
          <a href={spotifyUrl(current.id)} target="_blank" rel="noopener noreferrer">ABRIR EN SPOTIFY ↗</a>
        </div>
      )}

      <SpotifyHelp />
      <div className="spotify-list" aria-live="polite">
        {trendingOn && trending.length > 0 && <p className="trend-title">ÉXITOS DEL MOMENTO</p>}
        {state === "loading" && <p className="spotify-msg">Buscando…</p>}
        {state === "empty" && <p className="spotify-msg">No encontré nada. Prueba con otro nombre 🎧</p>}
        {state === "error" && <p className="spotify-msg">La búsqueda no está disponible ahora. Inténtalo en un rato.</p>}
        {state === "offline" && <p className="spotify-msg">Sin internet no se puede buscar 📶</p>}
        {shown.map((track) => (
          <button key={track.id} type="button" className={`spotify-item ${current?.id === track.id ? "is-on" : ""}`} onClick={() => { pausePageAudio(); setCurrent(track); }}>
            {track.cover ? <img src={track.cover} alt="" width={48} height={48} loading="lazy" /> : <span className="spotify-nocover" aria-hidden="true">♪</span>}
            <span><strong>{track.title}</strong><small>{track.artist}{track.duration ? ` · ${track.duration}` : ""}</small></span>
            <b aria-hidden="true">{current?.id === track.id ? "▶" : "›"}</b>
          </button>
        ))}
        {shown.length === 0 && state === "idle" && <p className="spotify-msg">Busca una canción y escúchala aquí mismo con el reproductor oficial de Spotify.</p>}
      </div>
      <p className="chat-note">Sin iniciar sesión en Spotify suenan fragmentos de 30 segundos; con tu cuenta en el navegador suena completa. La música de la página se pausa sola al elegir una canción.</p>
    </div>
  );
}
