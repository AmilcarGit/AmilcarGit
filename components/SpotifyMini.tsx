"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import SpotifyHelp from "@/components/SpotifyHelp";
import { TRENDING_CHIPS, TRENDING_QUERY } from "@/data/trending";
import { onPageAudioPlay, pausePageAudio } from "@/lib/audio";
import { embedUrl, spotifyUrl, type SpotifyTrack } from "@/lib/spotify";

// Versión pequeña del buscador de Spotify para el panel del círculo de música (solo escuchar).
export default function SpotifyMini() {
  const [query, setQuery] = useState("");
  const [tracks, setTracks] = useState<SpotifyTrack[]>([]);
  const [current, setCurrent] = useState<SpotifyTrack | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "empty" | "error" | "offline">("idle");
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
      setStatus("offline");
      return;
    }
    controller.current?.abort();
    const ctl = new AbortController();
    controller.current = ctl;
    setStatus("loading");
    try {
      const response = await fetch(`/api/spotify?q=${encodeURIComponent(text)}`, { signal: ctl.signal });
      if (!response.ok) throw new Error("fallo");
      const data = (await response.json()) as { tracks?: SpotifyTrack[] };
      const list = data.tracks ?? [];
      setTracks(list);
      setStatus(list.length ? "idle" : "empty");
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setStatus("error");
    }
  };
  const search = (event: FormEvent) => {
    event.preventDefault();
    void run(query.trim());
  };


  const messages = { loading: "Buscando…", empty: "No encontré nada con ese nombre.", error: "La búsqueda no está disponible ahora.", offline: "Necesitas internet para buscar." } as const;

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
    <div className="spotify-mini">
      <form className="music-search-form" onSubmit={search}>
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Canción o artista en Spotify" maxLength={80} enterKeyHint="search" aria-label="Buscar en Spotify" />
        <button type="submit" disabled={status === "loading"} aria-label="Buscar">⌕</button>
      </form>
      {chips}
      {status !== "idle" && <p className="music-search-status" role="status">{messages[status]}</p>}

      {current && embedUrl(current.id) && (
        <div className="spotify-mini-player">
          <iframe key={current.id} title={`Reproductor de ${current.title}`} src={embedUrl(current.id)} width="100%" height="80" loading="lazy" allow="encrypted-media; clipboard-write" referrerPolicy="strict-origin-when-cross-origin" />
          <a href={spotifyUrl(current.id)} target="_blank" rel="noopener noreferrer">ABRIR EN SPOTIFY ↗</a>
        </div>
      )}

      {trendingOn && trending.length > 0 && <p className="trend-title">ÉXITOS DEL MOMENTO</p>}
      {shown.length > 0 && (
        <ul className="music-results">
          {shown.map((track) => (
            <li key={track.id}>
              <button type="button" className={current?.id === track.id ? "is-current" : undefined} onClick={() => { pausePageAudio(); setCurrent(track); }}>
                {track.cover ? <img src={track.cover} alt="" width={36} height={36} loading="lazy" /> : <span className="music-results-noart" aria-hidden="true">♪</span>}
                <span className="music-results-text"><strong>{track.title}</strong><small>{track.artist}</small></span>
                {track.duration && <time>{track.duration}</time>}
              </button>
            </li>
          ))}
        </ul>
      )}
      <SpotifyHelp />
      <p className="spotify-mini-note">Sin sesión de Spotify suenan 30 s. La música de la página se pausa sola.</p>
    </div>
  );
}
