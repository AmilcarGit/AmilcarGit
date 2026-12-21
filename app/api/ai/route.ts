import { NextResponse } from "next/server";
import { ENGINES, MAX_INPUT, buildPrompt, createRateLimiter, isModeId, parseReply, type ChatTurn } from "@/lib/ai-chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Servicio de terceros (Zorvyn). Se puede cambiar con la variable de entorno AI_API_BASE sin tocar el código.
const BASE = (process.env.AI_API_BASE || "https://www.zorvyn.duckdns.org/api").replace(/\/$/, "");
const NO_STORE = { "Cache-Control": "no-store, max-age=0" };
const allow = createRateLimiter(10, 60_000);

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anon";
  if (!allow(ip)) return NextResponse.json({ error: "Vas muy rápido. Espera un momento e inténtalo de nuevo." }, { status: 429, headers: NO_STORE });

  let body: { message?: unknown; history?: unknown; mode?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Mensaje inválido." }, { status: 400, headers: NO_STORE });
  }
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (message.length < 1 || message.length > MAX_INPUT) {
    return NextResponse.json({ error: `Escribe un mensaje de hasta ${MAX_INPUT} caracteres.` }, { status: 400, headers: NO_STORE });
  }
  const history: ChatTurn[] = Array.isArray(body.history)
    ? body.history
        .filter((turn): turn is ChatTurn => !!turn && (turn.role === "user" || turn.role === "ai") && typeof turn.text === "string")
        .slice(-6)
    : [];
  const prompt = buildPrompt(message, history, isModeId(body.mode) ? body.mode : "amiga");

  // Primero Gemini; si no responde a tiempo o falla, se prueba con GPT-4.
  for (const engine of ENGINES) {
    try {
      const response = await fetch(`${BASE}/${engine.path}?q=${encodeURIComponent(prompt)}`, {
        cache: "no-store",
        signal: AbortSignal.timeout(28_000),
        headers: { Accept: "application/json" },
      });
      if (!response.ok) continue;
      const reply = parseReply(await response.json());
      if (reply) return NextResponse.json({ reply, engine: engine.label }, { headers: NO_STORE });
    } catch {
      // Se intenta con el siguiente motor.
    }
  }
  return NextResponse.json({ error: "La IA no está disponible en este momento. Inténtalo de nuevo en un rato." }, { status: 503, headers: NO_STORE });
}
