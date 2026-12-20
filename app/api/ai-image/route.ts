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

  const final = buildImagePrompt(english);
  // 1) El servicio de tu bot (waifudiff). 2) Respaldo: Pollinations (generador gratuito de imágenes por URL).
  const sources: { name: string; get: () => Promise<{ bytes: ArrayBuffer; type: string } | null> }[] = [
    { name: "waifudiff", get: () => fromWaifu(final) },
    { name: "pollinations", get: () => fromPollinations(final) },
  ];
  for (const source of sources) {
    try {
      const result = await source.get();
      if (result && result.bytes.byteLength > 0 && result.bytes.byteLength <= MAX_BYTES) {
        return new Response(result.bytes, {
          headers: { "Content-Type": result.type, "X-Image-Source": source.name, "X-Prompt-Used": encodeURIComponent(english.slice(0, 200)), ...NO_STORE },
        });
      }
    } catch (error) {
      console.error(`[ai-image] ${source.name} falló:`, error instanceof Error ? error.message : error);
    }
  }
  return fail("No pude crear la imagen ahora. Inténtalo de nuevo en un rato.", 503);
}

const IMAGE_TYPE = /^image\/(png|jpe?g|webp|gif)/i;

async function fromWaifu(prompt: string) {
  const upstream = await fetch(`${BASE}/waifudiff?q=${encodeURIComponent(prompt)}`, { cache: "no-store", signal: AbortSignal.timeout(25_000) });
  const type = upstream.headers.get("content-type") || "";
  if (IMAGE_TYPE.test(type)) return { bytes: await upstream.arrayBuffer(), type: type.split(";")[0] };
  const payload = (await upstream.json().catch(() => null)) as { status?: unknown; message?: unknown } | null;
  const found = findImage(payload);
  if (found.base64) return { bytes: Buffer.from(found.base64, "base64").buffer.slice(0) as ArrayBuffer, type: "image/png" };
  if (found.url) {
    const image = await fetch(found.url, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
    const imageType = image.headers.get("content-type") || "";
    if (image.ok && IMAGE_TYPE.test(imageType)) return { bytes: await image.arrayBuffer(), type: imageType.split(";")[0] };
  }
  throw new Error(`respuesta sin imagen (${upstream.status}) ${typeof payload?.message === "string" ? payload.message : ""}`);
}

async function fromPollinations(prompt: string) {
  const base = process.env.IMAGE_FALLBACK_BASE || "https://image.pollinations.ai/prompt";
  const url = `${base}/${encodeURIComponent(prompt)}?width=768&height=768&nologo=true&safe=true&seed=${Math.floor(Math.random() * 1_000_000)}`;
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(30_000) });
  const type = response.headers.get("content-type") || "";
  if (!response.ok || !IMAGE_TYPE.test(type)) throw new Error(`HTTP ${response.status} ${type}`);
  return { bytes: await response.arrayBuffer(), type: type.split(";")[0] };
}
