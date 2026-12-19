import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COUNTER_URL = "https://counterapi.com/api/amilcargit-web.vercel.app/view/total-visits";

export async function GET(request: Request) {
  const track = new URL(request.url).searchParams.get("track") !== "0";
  const url = new URL(COUNTER_URL);
  if (!track) url.searchParams.set("readOnly", "true");

  try {
    const response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error("Counter provider returned an error");

    const data = (await response.json()) as { value?: number };
    if (typeof data.value !== "number" || !Number.isFinite(data.value)) {
      throw new Error("Counter provider returned an invalid value");
    }

    return NextResponse.json(
      { visits: data.value },
      { headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  } catch {
    return NextResponse.json(
      { error: "El contador de visitas no está disponible temporalmente." },
      { status: 503, headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  }
}
