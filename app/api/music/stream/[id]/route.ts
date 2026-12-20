import { NextResponse } from "next/server";
import { buildStreamUrl, isValidTrackId, safeRedirectTarget } from "@/lib/audius";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PASS_HEADERS = ["content-type", "content-length", "content-range", "accept-ranges"];

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidTrackId(id)) return NextResponse.json({ error: "Canción no válida." }, { status: 400 });

  try {
    const headers: Record<string, string> = {};
    const range = request.headers.get("range");
    if (range) headers.range = range;

    // La clave queda en el servidor: el navegador solo recibe la dirección final del audio.
    const upstream = await fetch(buildStreamUrl(id, process.env.AUDIUS_API_KEY), {
      headers,
      redirect: "manual",
      signal: AbortSignal.timeout(10000),
    });

    if (upstream.status >= 300 && upstream.status < 400) {
      const target = safeRedirectTarget(upstream.headers.get("location"));
      if (!target) throw new Error("Redirección no válida");
      return NextResponse.redirect(target, 302);
    }
    if (!upstream.ok) throw new Error(`Audius respondió ${upstream.status}`);

    const passthrough = new Headers({ "Cache-Control": "no-store" });
    for (const name of PASS_HEADERS) {
      const value = upstream.headers.get(name);
      if (value) passthrough.set(name, value);
    }
    return new Response(upstream.body, { status: upstream.status, headers: passthrough });
  } catch {
    return NextResponse.json({ error: "No se pudo reproducir esta canción." }, { status: 502 });
  }
}
