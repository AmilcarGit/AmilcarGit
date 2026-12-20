import { NextResponse } from "next/server";
import { MAX_IMAGE_PROMPT, buildImagePrompt, createRateLimiter, isBlockedImagePrompt, parseReply } from "@/lib/ai-chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const BASE = (process.env.AI_API_BASE || "https://www.zorvyn.duckdns.org/api").replace(/\/$/, "");
const NO_STORE = { "Cache-Control": "no-store, max-age=0" };
const MAX_BYTES = 8 * 1024 * 1024;
const allow = createRateLimiter(4, 60_000);

const fail = (error: string, status: number) => NextResponse.json({ error }, { status, headers: NO_STORE });

// Los modelos de imagen entienden mejor el inglés: se traduce la idea con el chat (si falla, se usa el texto original).
async function toEnglish(idea: string): Promise<string> {
  try {
    const q = `Translate to English as a short image-generation prompt (comma-separated visual details). Reply with ONLY the prompt, no quotes: ${idea}`;
    const response = await fetch(`${BASE}/gemini-chat?q=${encodeURIComponent(q)}`, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
    if (!response.ok) return idea;
    const text = parseReply(await response.json());
    return text && text.length <= MAX_IMAGE_PROMPT * 2 ? text.replace(/["\n]/g, " ").trim() : idea;
  } catch {
    return idea;
  }
}

// Busca una dirección de imagen o una imagen en base64 dentro de una respuesta JSON.
function findImage(payload: unknown): { url?: string; base64?: string } {
  const queue: unknown[] = [payload];
  while (queue.length) {
    const item = queue.shift();
    if (typeof item === "string") {
      if (/^https:\/\/\S+$/i.test(item) && /\.(png|jpe?g|webp|gif)(\?|$)|image|img|cdn|storage/i.test(item)) return { url: item };
      const data = /^data:image\/(?:png|jpe?g|webp);base64,([A-Za-z0-9+/=]+)$/.exec(item);
      if (data) return { base64: data[1] };
    } else if (item && typeof item === "object") queue.push(...Object.values(item));
  }
  return {};
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anon";
  if (!allow(ip)) return fail("Estás creando imágenes muy rápido. Espera un minuto.", 429);

  let idea = "";
  try {
    const body = (await request.json()) as { prompt?: unknown };
    idea = typeof body.prompt === "string" ? body.prompt.trim().slice(0, MAX_IMAGE_PROMPT) : "";
  } catch {
    return fail("Mensaje inválido.", 400);
  }
  if (idea.length < 2) return fail("Cuéntame qué imagen quieres.", 400);
  if (isBlockedImagePrompt(idea)) return fail("Esa imagen no la puedo crear. Prueba con otra idea 💜", 422);

  const english = await toEnglish(idea);
  if (isBlockedImagePrompt(english)) return fail("Esa imagen no la puedo crear. Prueba con otra idea 💜", 422);

  try {
    const upstream = await fetch(`${BASE}/waifudiff?q=${encodeURIComponent(buildImagePrompt(english))}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(50_000),
    });
    if (!upstream.ok) throw new Error("upstream");
    const type = upstream.headers.get("content-type") || "";

    let bytes: ArrayBuffer | null = null;
    let contentType = type;
    if (/^image\/(png|jpe?g|webp|gif)/i.test(type)) {
      bytes = await upstream.arrayBuffer();
    } else {
      const found = findImage(await upstream.json());
      if (found.base64) {
        bytes = Buffer.from(found.base64, "base64").buffer.slice(0) as ArrayBuffer;
        contentType = "image/png";
      } else if (found.url) {
        const image = await fetch(found.url, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
        contentType = image.headers.get("content-type") || "";
        if (image.ok && /^image\/(png|jpe?g|webp|gif)/i.test(contentType)) bytes = await image.arrayBuffer();
      }
    }
    if (!bytes || bytes.byteLength === 0 || bytes.byteLength > MAX_BYTES) throw new Error("bad image");
    return new Response(bytes, { headers: { "Content-Type": contentType.split(";")[0], "X-Prompt-Used": encodeURIComponent(english.slice(0, 200)), ...NO_STORE } });
  } catch {
    return fail("No pude crear la imagen ahora. Inténtalo de nuevo en un rato.", 503);
  }
}
