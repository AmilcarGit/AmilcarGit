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
  "Eres Yui, la asistente de la página de AmilcarGit (bots de WhatsApp, YuiBot-MD y herramientas web, desde Perú). " +
  "Responde en español, con tono amable y breve (máximo 6 líneas). Si no sabes algo, dilo.";

// El servicio solo recibe un texto (?q=), así que el contexto se arma en una sola pregunta con los últimos mensajes.
export function buildPrompt(message: string, history: ChatTurn[] = []): string {
  const recent = history
    .slice(-4)
    .map((turn) => `${turn.role === "user" ? "Usuario" : "Yui"}: ${String(turn.text).slice(0, 300)}`)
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
