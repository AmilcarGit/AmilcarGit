// Spotify solo para ESCUCHAR: se buscan datos públicos (título, portada, enlace) y se reproduce con el
// reproductor oficial de Spotify (incrustado). No se descarga ni se guarda ningún audio.

export type SpotifyTrack = { id: string; title: string; artist: string; duration: string; cover: string };

const TRACK_URL = /^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?track\/([A-Za-z0-9]{22})(?:[/?#]|$)/;
const COVER_URL = /^https:\/\/i\.scdn\.co\/image\/[A-Za-z0-9]+$/;

export function cleanQuery(value: unknown): string {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) : "";
}

export function trackId(url: unknown): string | null {
  return typeof url === "string" ? (TRACK_URL.exec(url.trim())?.[1] ?? null) : null;
}

// Dirección del reproductor oficial. El id solo puede tener 22 letras/números, nada más entra en la URL.
export function embedUrl(id: string): string {
  return /^[A-Za-z0-9]{22}$/.test(id) ? `https://open.spotify.com/embed/track/${id}?theme=0` : "";
}

export function spotifyUrl(id: string): string {
  return /^[A-Za-z0-9]{22}$/.test(id) ? `https://open.spotify.com/track/${id}` : "";
}

// Acepta la lista directa o dentro de "data"/"results"; descarta lo que no tenga enlace de canción válido.
export function normalizeTracks(raw: unknown, limit = 12): SpotifyTrack[] {
  const root = raw as { data?: unknown; results?: unknown } | null;
  const list = Array.isArray(raw) ? raw : Array.isArray(root?.data) ? root.data : Array.isArray(root?.results) ? root.results : [];
  const out: SpotifyTrack[] = [];
  const seen = new Set<string>();
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const entry = item as Record<string, unknown>;
    const id = trackId(entry.url);
    if (!id || seen.has(id) || typeof entry.title !== "string") continue;
    seen.add(id);
    const full = entry.title.trim().slice(0, 140);
    const cut = full.indexOf(" - ");
    const artist = cut > 0 ? full.slice(0, cut) : "";
    const title = cut > 0 ? full.slice(cut + 3) : full;
    const cover = typeof entry.thumbnail === "string" && COVER_URL.test(entry.thumbnail) ? entry.thumbnail : "";
    const duration = typeof entry.duration === "string" && /^\d{1,2}:\d{2}$/.test(entry.duration) ? entry.duration : "";
    out.push({ id, title, artist, duration, cover });
    if (out.length >= limit) break;
  }
  return out;
}
