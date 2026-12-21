import { NextResponse } from "next/server";
import { createRateLimiter } from "@/lib/ai-chat";
import { buildSearchUrl, cleanQuery, normalizeTracks } from "@/lib/jamendo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const allow = createRateLimiter(30, 60_000);

export async function GET(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anon";
  if (!allow(ip)) return NextResponse.json({ error: "Vas muy rápido. Espera un momento." }, { status: 429, headers: { "Cache-Control": "no-store" } });
  const clientId = process.env.JAMENDO_CLIENT_ID;
  if (!clientId) return NextResponse.json({ error: "Jamendo todavía no está configurado." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  const query = cleanQuery(new URL(request.url).searchParams.get("q"));
  if (query.length < 2) return NextResponse.json({ tracks: [] });
  try {
    const response = await fetch(buildSearchUrl(query, clientId), { cache: "no-store", signal: AbortSignal.timeout(9000) });
    if (!response.ok) throw new Error(`Jamendo respondió ${response.status}`);
    const data = (await response.json()) as { headers?: { status?: string; error_message?: string } };
    // Jamendo responde 200 aunque la clave falle; el error viene dentro del JSON.
    if (data.headers?.status === "failed") throw new Error(data.headers.error_message || "Jamendo devolvió un error");
    const tracks = normalizeTracks(data);
    return NextResponse.json({ tracks }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
  } catch (error) {
    console.error("jamendo falló:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "La búsqueda de Jamendo no está disponible ahora." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
