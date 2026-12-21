"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { TRENDING_CHIPS, TRENDING_QUERY } from "@/data/trending";
import { onPageAudioPlay, pausePageAudio } from "@/lib/audio";
import { embedUrl, watchUrl, type YoutubeVideo } from "@/lib/youtube";

// Buscar y escuchar canciones completas con el reproductor oficial de YouTube (sin descargar nada).
export default function YoutubeMini() {
  const [query, setQuery] = useState("");
  const [videos, setVideos] = useState<YoutubeVideo[]>([]);
  const [current, setCurrent] = useState<YoutubeVideo | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "empty" | "error" | "offline">("idle");
  const [trending, setTrending] = useState<YoutubeVideo[]>([]);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);
  // "Éxitos del momento": se cargan solos al abrir la pestaña y desaparecen en cuanto la persona escribe.
  useEffect(() => {
    if (!navigator.onLine) return;
    const ctl = new AbortController();
    fetch(`/api/yt?q=${encodeURIComponent(TRENDING_QUERY)}`, { signal: ctl.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { videos?: YoutubeVideo[] } | null) => setTrending(data?.videos ?? []))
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
      const response = await fetch(`/api/yt?q=${encodeURIComponent(text)}`, { signal: ctl.signal });
      if (!response.ok) throw new Error("fallo");
      const data = (await response.json()) as { videos?: YoutubeVideo[] };
      const list = data.videos ?? [];
      setVideos(list);
      setStatus(list.length ? "idle" : "empty");
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setStatus("error");
    }
  };
  const search = (event: FormEvent) => {
    event.preventDefault();
    void run(query.trim());
  };


  const play = (video: YoutubeVideo) => {
    pausePageAudio();
    setCurrent(video);
  };

  const messages = { loading: "Buscando…", empty: "No encontré nada con ese nombre.", error: "La búsqueda no está disponible ahora.", offline: "Necesitas internet para buscar." } as const;

  const trendingOn = !query.trim() && videos.length === 0;
  const shown = videos.length > 0 ? videos : trendingOn ? trending : [];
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
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Canción o artista en YouTube" maxLength={80} enterKeyHint="search" aria-label="Buscar en YouTube" />
        <button type="submit" disabled={status === "loading"} aria-label="Buscar">⌕</button>
      </form>
      {chips}
      {status !== "idle" && <p className="music-search-status" role="status">{messages[status]}</p>}

      {current && embedUrl(current.id) && (
        <div className="yt-mini-player">
          <iframe key={current.id} title={`Reproductor de ${current.title}`} src={embedUrl(current.id)} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
          <a href={watchUrl(current.id)} target="_blank" rel="noopener noreferrer">ABRIR EN YOUTUBE ↗</a>
        </div>
      )}

      {trendingOn && trending.length > 0 && <p className="trend-title">ÉXITOS DEL MOMENTO</p>}
      {shown.length > 0 && (
        <ul className="music-results">
          {shown.map((video) => (
            <li key={video.id}>
              <button type="button" className={current?.id === video.id ? "is-current" : undefined} onClick={() => play(video)}>
                <img src={video.thumb} alt="" width={48} height={36} loading="lazy" referrerPolicy="no-referrer" />
                <span className="music-results-text"><strong>{video.title}</strong><small>{video.channel}</small></span>
                {video.duration && <time>{video.duration}</time>}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="spotify-mini-note">Suena completa con el reproductor oficial. Mantén la página abierta mientras escuchas; algunos videos no permiten verse aquí y se abren en YouTube.</p>
    </div>
  );
}
