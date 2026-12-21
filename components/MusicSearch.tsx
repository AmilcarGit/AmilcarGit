"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type FormEvent } from "react";
import {
  backToPageTrack,
  currentTrack,
  getMusicState,
  playResult,
  setResults,
  subscribeMusic,
} from "@/lib/music-queue";
import type { MusicTrack } from "@/lib/audius";

const SpotifyMini = dynamic(() => import("@/components/SpotifyMini"));
const YoutubeMini = dynamic(() => import("@/components/YoutubeMini"));
const JamendoMini = dynamic(() => import("@/components/JamendoMini"));

type Status = "idle" | "loading" | "empty" | "error" | "offline";

const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

export default function MusicSearch() {
  const [source, setSource] = useState<"audius" | "spotify" | "youtube" | "jamendo">("audius");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [snapshot, setSnapshot] = useState(getMusicState());

  useEffect(() => {
    const update = () => setSnapshot({ ...getMusicState() });
    update();
    return subscribeMusic(update);
  }, []);

  const search = async (event: FormEvent) => {
    event.preventDefault();
    const text = query.trim();
    if (text.length < 2) return;
    if (!navigator.onLine) {
      setStatus("offline");
      return;
    }
    setStatus("loading");
    try {
      const response = await fetch(`/api/music/search?q=${encodeURIComponent(text)}`);
      if (!response.ok) throw new Error("search failed");
      const data = (await response.json()) as { tracks?: MusicTrack[] };
      const tracks = data.tracks ?? [];
      setResults(tracks);
      setStatus(tracks.length ? "idle" : "empty");
    } catch {
      setStatus("error");
    }
  };

  const playing = currentTrack();
  const messages: Partial<Record<Status, string>> = {
    loading: "Buscando…",
    empty: "No encontré canciones con ese nombre.",
    error: "La búsqueda no está disponible ahora. Intenta más tarde.",
    offline: "Necesitas internet para buscar música.",
  };

  return (
    <div className="music-search">
      <p className="music-search-title">BUSCAR MÚSICA</p>
      <div className="music-source" role="radiogroup" aria-label="Dónde buscar">
        <button type="button" role="radio" aria-checked={source === "audius"} className={source === "audius" ? "is-on" : undefined} onClick={() => setSource("audius")}>PÁGINA</button>
        <button type="button" role="radio" aria-checked={source === "spotify"} className={source === "spotify" ? "is-on" : undefined} onClick={() => setSource("spotify")}>SPOTIFY</button>
        <button type="button" role="radio" aria-checked={source === "youtube"} className={source === "youtube" ? "is-on" : undefined} onClick={() => setSource("youtube")}>YOUTUBE</button>
        <button type="button" role="radio" aria-checked={source === "jamendo"} className={source === "jamendo" ? "is-on" : undefined} onClick={() => setSource("jamendo")}>JAMENDO</button>
      </div>
      {source === "spotify" ? <SpotifyMini /> : source === "youtube" ? <YoutubeMini /> : source === "jamendo" ? <JamendoMini /> : (
        <>
      <form className="music-search-form" onSubmit={search}>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Canción o artista"
          maxLength={80}
          enterKeyHint="search"
          aria-label="Buscar música"
        />
        <button type="submit" disabled={status === "loading"} aria-label="Buscar">⌕</button>
      </form>
      {messages[status] && <p className="music-search-status" role="status">{messages[status]}</p>}

      {playing && (
        <div className="music-now" role="status">
          <span className="music-now-eq" aria-hidden="true"><i /><i /><i /></span>
          <span className="music-now-text"><small>SUENA AHORA</small><strong>{playing.title}</strong><em>{playing.artist}</em></span>
          <button type="button" onClick={backToPageTrack}>VOLVER</button>
        </div>
      )}

      {snapshot.results.length > 0 && (
        <ul className="music-results">
          {snapshot.results.map((track, index) => (
            <li key={track.id}>
              <button
                type="button"
                className={playing?.id === track.id ? "is-current" : undefined}
                onClick={() => playResult(index)}
              >
                {track.artwork ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={track.artwork} alt="" width={36} height={36} loading="lazy" referrerPolicy="no-referrer" />
                ) : (
                  <span className="music-results-noart" aria-hidden="true">♪</span>
                )}
                <span className="music-results-text"><strong>{track.title}</strong><small>{track.artist}</small></span>
                {track.duration > 0 && <time>{formatTime(track.duration)}</time>}
              </button>
            </li>
          ))}
        </ul>
      )}
        </>
      )}
    </div>
  );
}
