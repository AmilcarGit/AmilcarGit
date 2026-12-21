import { NextResponse } from "next/server";
import { createRateLimiter } from "@/lib/ai-chat";
import { cleanQuery, normalizeVideos } from "@/lib/youtube";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Solo búsqueda (datos públicos). El audio lo reproduce el reproductor oficial de YouTube en el navegador.
const BASE = (process.env.AI_API_BASE || "https://www.zorvyn.duckdns.org/api").replace(/\/$/, "");
const allow = createRateLimiter(20, 60_000);

export async function GET(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anon";
  if (!allow(ip)) return NextResponse.json({ error: "Vas muy rápido. Espera un momento." }, { status: 429, headers: { "Cache-Control": "no-store" } });
  const query = cleanQuery(new URL(request.url).searchParams.get("q"));
  if (query.length < 2) return NextResponse.json({ videos: [] });
  try {
    const response = await fetch(`${BASE}/yts?q=${encodeURIComponent(query)}`, { cache: "no-store", signal: AbortSignal.timeout(9000) });
    if (!response.ok) throw new Error(`búsqueda ${response.status}`);
    const videos = normalizeVideos(await response.json());
    return NextResponse.json({ videos }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
  } catch (error) {
    console.error("yts falló:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "La búsqueda de YouTube no está disponible ahora." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
