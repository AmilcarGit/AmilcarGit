// Lógica pura del chat de IA (se prueba en tests/ai.test.mjs).

export const ENGINES = [
  { id: "gemini", label: "Gemini", path: "gemini-chat" },
  { id: "gpt", label: "GPT-4", path: "gpt4" },
] as const;

export type EngineId = (typeof ENGINES)[number]["id"];
export type ChatTurn = { role: "user" | "ai"; text: string };

export const MAX_INPUT = 400;
export const MAX_REPLY = 4000;

const PERSONA =
  "Eres Yui, la asistente cercana de la página de AmilcarGit (Perú). Habla como una persona real: cálida, natural y con humor, en español, " +
  "con 1 a 3 emojis bien puestos (sin exagerar). Responde claro y al grano; si la pregunta es corta, responde corto. " +
  "Usa Markdown simple: **negrita** y listas con -. Cuando des código, comandos o un texto para copiar (mensajes, bios, descripciones), " +
  "ponlo SIEMPRE dentro de un bloque ```lenguaje. No inventes datos: si no sabes, dilo. Nunca pidas datos personales. " +
  "Datos: YuiBot-MD es un bot de WhatsApp en Node.js 20+ (repo github.com/AmilcarGit/YuiBot-MD); en Termux: " +
  "pkg update && pkg install nodejs git ffmpeg -y, git clone https://github.com/AmilcarGit/YuiBot-MD, cd YuiBot-MD, npm install, cp .env.example .env, bash iniciar.sh. " +
  "Prefijos . , ! # / y .menu muestra los comandos. Redes de AmilcarGit: GitHub AmilcarGit, TikTok @amilkargit1.";

// El servicio solo recibe un texto (?q=), así que el contexto se arma en una sola pregunta con los últimos mensajes.
export function buildPrompt(message: string, history: ChatTurn[] = []): string {
  const recent = history
    .slice(-4)
    .map((turn) => `${turn.role === "user" ? "Usuario" : "Yui"}: ${String(turn.text).slice(0, 250)}`)
    .join("\n");
  const text = message.trim().slice(0, MAX_INPUT);
  return `${PERSONA}\n${recent ? `Conversación reciente:\n${recent}\n` : ""}Usuario: ${text}\nYui:`;
}

// Acepta solo el formato { status: true, data: { message: string } } y limpia el texto (se muestra como texto plano).
export function parseReply(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const body = payload as { status?: unknown; data?: { message?: unknown } };
  if (body.status !== true || typeof body.data?.message !== "string") return null;
  const text = body.data.message.replace(/\u0000/g, "").trim().slice(0, MAX_REPLY);
  return text || null;
}

// Límite simple por visitante (en memoria): evita que alguien gaste el servicio de terceros o lo sature.
export function createRateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (key: string, now = Date.now()): boolean => {
    const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 2000) for (const [name, times] of hits) if (!times.some((time) => now - time < windowMs)) hits.delete(name);
    return true;
  };
}

// ---- Imágenes ----

export const MAX_IMAGE_PROMPT = 300;

// "crea una imagen de un gato", "dibuja un dragón", "genera una waifu con cabello azul", "/imagen un castillo"
const IMAGE_REQUEST =
  /^\s*(?:\/(?:imagen|img)\s+|dibuj(?:a|á|ame|ame|ar)\s+(?:una?\s+)?|dib[uú]jame\s+(?:una?\s+)?|(?:crea(?:me)?|crear|genera(?:me)?|generar|haz(?:me)?|hacer|quiero|dame)\s+(?:una?\s+)?(?:imagen|foto|ilustraci[oó]n|dibujo|arte|waifu|fondo de pantalla|wallpaper)\s*(?:de|del|con|donde|que)?\s+)(.{2,})$/i;

export function detectImageRequest(text: string): string | null {
  const match = IMAGE_REQUEST.exec(text.trim());
  return match ? match[1].trim().slice(0, MAX_IMAGE_PROMPT) : null;
}

// Filtro básico: no se generan imágenes sexuales, con menores en contextos sexuales ni violencia explícita.
const BLOCKED = /\b(nsfw|porn\w*|hentai|ecchi|sexo|sexual\w*|sex|nud[oa]s?|desnud\w*|nude|naked|topless|erotic\w*|er[oó]tic\w*|fetish\w*|fetiche|lingerie|loli\w*|shota|cum|orgasm\w*|gore|sangrient\w*|mutilad\w*|viol(?:aci[oó]n|ar|ation)|rape|suicid\w*)\b/i;

export function isBlockedImagePrompt(text: string): boolean {
  return BLOCKED.test(text.normalize("NFD").replace(/[\u0300-\u036f]/g, "")) || BLOCKED.test(text);
}

export function buildImagePrompt(english: string): string {
  return `${english.trim().slice(0, MAX_IMAGE_PROMPT)}, safe for work, fully clothed, high quality`;
}
