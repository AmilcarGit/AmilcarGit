// Jamendo: música gratis con licencia libre, que suena COMPLETA. Aquí solo se arma la búsqueda y se limpia lo que responde.

export type JamendoTrack = { id: string; title: string; artist: string; duration: number; cover: string; audio: string; page: string };

const HOST = /^https:\/\/[a-z0-9.-]+\.jamendo\.com\//i;

export function cleanQuery(value: unknown): string {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) : "";
}

export function buildSearchUrl(query: string, clientId: string, limit = 12): string {
  const params = new URLSearchParams({ client_id: clientId, format: "json", limit: String(limit), audioformat: "mp32", imagesize: "100", search: query });
  return `https://api.jamendo.com/v3.0/tracks/?${params.toString()}`;
}

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export function normalizeTracks(raw: unknown, limit = 12): JamendoTrack[] {
  const list = (raw as { results?: unknown } | null)?.results;
  if (!Array.isArray(list)) return [];
  const out: JamendoTrack[] = [];
  const seen = new Set<string>();
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const entry = item as Record<string, unknown>;
    const id = typeof entry.id === "string" || typeof entry.id === "number" ? String(entry.id) : "";
    const audio = typeof entry.audio === "string" && HOST.test(entry.audio) ? entry.audio : "";
    const title = text(entry.name, 120);
    if (!/^\d{1,12}$/.test(id) || !audio || !title || seen.has(id)) continue;
    seen.add(id);
    const image = typeof entry.image === "string" && HOST.test(entry.image) ? entry.image : "";
    const seconds = Number(entry.duration);
    out.push({
      id,
      title,
      artist: text(entry.artist_name, 80),
      duration: Number.isFinite(seconds) && seconds > 0 && seconds < 36000 ? Math.round(seconds) : 0,
      cover: image,
      audio,
      page: `https://www.jamendo.com/track/${id}`,
    });
    if (out.length >= limit) break;
  }
  return out;
}
