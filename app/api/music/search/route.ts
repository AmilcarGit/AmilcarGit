import { NextResponse } from "next/server";
import { buildSearchUrl, cleanQuery, normalizeTracks } from "@/lib/audius";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const query = cleanQuery(new URL(request.url).searchParams.get("q"));
  if (query.length < 2) return NextResponse.json({ tracks: [] });

  try {
    const response = await fetch(buildSearchUrl(query, process.env.AUDIUS_API_KEY), {
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) throw new Error(`Audius respondió ${response.status}`);
    const tracks = normalizeTracks(await response.json());
    return NextResponse.json(
      { tracks },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } },
    );
  } catch {
    return NextResponse.json(
      { error: "La búsqueda de música no está disponible en este momento." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
