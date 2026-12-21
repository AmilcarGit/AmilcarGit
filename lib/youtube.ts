// YouTube solo para ESCUCHAR con el reproductor oficial incrustado. Se buscan datos públicos (título,
// canal, miniatura); no se descarga ni se guarda audio.

export type YoutubeVideo = { id: string; title: string; channel: string; duration: string; thumb: string };

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

export function cleanQuery(value: unknown): string {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) : "";
}

export const isVideoId = (value: unknown): value is string => typeof value === "string" && VIDEO_ID.test(value);

export function embedUrl(id: string): string {
  return isVideoId(id) ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1&modestbranding=1` : "";
}

export function watchUrl(id: string): string {
  return isVideoId(id) ? `https://www.youtube.com/watch?v=${id}` : "";
}

// La miniatura se arma con el id validado (no se usa la dirección que venga del servicio).
export function thumbUrl(id: string): string {
  return isVideoId(id) ? `https://i.ytimg.com/vi/${id}/mqdefault.jpg` : "";
}

export function normalizeVideos(raw: unknown, limit = 12): YoutubeVideo[] {
  const root = raw as { data?: unknown; results?: unknown } | null;
  const list = Array.isArray(raw) ? raw : Array.isArray(root?.data) ? root.data : Array.isArray(root?.results) ? root.results : [];
  const out: YoutubeVideo[] = [];
  const seen = new Set<string>();
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const entry = item as Record<string, unknown>;
    const id = entry.videoId;
    if (!isVideoId(id) || seen.has(id) || typeof entry.titulo !== "string") continue;
    seen.add(id);
    out.push({
      id,
      title: entry.titulo.trim().slice(0, 140),
      channel: typeof entry.canal === "string" ? entry.canal.trim().slice(0, 60) : "",
      duration: typeof entry.duracion === "string" && /^(\d{1,2}:)?\d{1,2}:\d{2}$/.test(entry.duracion) ? entry.duracion : "",
      thumb: thumbUrl(id),
    });
    if (out.length >= limit) break;
  }
  return out;
}
