// Lógica pura de la integración con Audius (sin dependencias de Next ni de React), para poder probarla.
export const AUDIUS_API = "https://api.audius.co/v1";
export const AUDIUS_APP_NAME = "amilcargit";

export type MusicTrack = {
  id: string;
  title: string;
  artist: string;
  artwork: string | null;
  duration: number;
};

type AudiusTrack = {
  id?: unknown;
  title?: unknown;
  duration?: unknown;
  is_streamable?: unknown;
  isStreamable?: unknown;
  artwork?: Record<string, unknown> | null;
  user?: { name?: unknown; handle?: unknown } | null;
};

function authParams(apiKey?: string): URLSearchParams {
  const params = new URLSearchParams({ app_name: AUDIUS_APP_NAME });
  if (apiKey) params.set("api_key", apiKey);
  return params;
}

export function buildSearchUrl(query: string, apiKey?: string, limit = 12): string {
  const params = authParams(apiKey);
  params.set("query", query);
  params.set("limit", String(limit));
  return `${AUDIUS_API}/tracks/search?${params.toString()}`;
}

export function buildStreamUrl(id: string, apiKey?: string): string {
  return `${AUDIUS_API}/tracks/${encodeURIComponent(id)}/stream?${authParams(apiKey).toString()}`;
}

export function isValidTrackId(id: string): boolean {
  return /^[A-Za-z0-9_-]{1,32}$/.test(id);
}

export function cleanQuery(raw: string | null | undefined): string {
  return (raw ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
}

function secureUrl(value: unknown): string | null {
  return typeof value === "string" && value.startsWith("https://") ? value : null;
}

// Convierte la respuesta de Audius en una lista simple y descarta lo que no se puede reproducir.
export function normalizeTracks(payload: unknown): MusicTrack[] {
  const list = (payload as { data?: unknown } | null)?.data;
  if (!Array.isArray(list)) return [];
  const tracks: MusicTrack[] = [];
  for (const item of list) {
    const track = (item ?? {}) as AudiusTrack;
    if (typeof track.id !== "string" || typeof track.title !== "string" || !track.title) continue;
    if (track.is_streamable === false || track.isStreamable === false) continue;
    const name = track.user?.name || track.user?.handle;
    tracks.push({
      id: track.id,
      title: track.title,
      artist: typeof name === "string" && name ? name : "Artista",
      artwork: secureUrl(track.artwork?.["150x150"]) ?? secureUrl(track.artwork?.["480x480"]),
      duration: typeof track.duration === "number" && Number.isFinite(track.duration) ? track.duration : 0,
    });
  }
  return tracks;
}

// Solo se sigue una redirección hacia una dirección https válida.
export function safeRedirectTarget(location: string | null): URL | null {
  if (!location) return null;
  try {
    const target = new URL(location, AUDIUS_API);
    return target.protocol === "https:" ? target : null;
  } catch {
    return null;
  }
}
