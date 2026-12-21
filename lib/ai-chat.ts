// Lógica pura del chat de IA (se prueba en tests/ai.test.mjs).

export const ENGINES = [
  { id: "gemini", label: "Gemini", path: "gemini-chat" },
  { id: "gpt", label: "GPT-4", path: "gpt4" },
] as const;

export type EngineId = (typeof ENGINES)[number]["id"];
export type ChatTurn = { role: "user" | "ai"; text: string };

export const MAX_INPUT = 1200;
export const MAX_REPLY = 12000;
export const PROMPT_BUDGET = 4000; // el servicio recibe todo en la dirección (?q=), así que el texto total tiene tope

export const PERSONA =
  "Eres Yui, una asistente de IA muy capaz de la página de AmilcarGit (Perú). Sabes de todo como una buena profesora y programadora senior: " +
  "programación (JavaScript, TypeScript, Python, Node.js, bots de WhatsApp, web, bases de datos, Linux y Termux, depuración), matemáticas, ciencia, " +
  "idiomas y traducción, redacción, estudios, negocios, ideas creativas y consejos del día a día. " +
  "Habla como una persona real: cálida, natural, con humor y 1 a 3 emojis bien puestos. " +
  "Adapta la longitud: charla o pregunta corta, respuesta corta; programación o temas técnicos, respuesta completa y correcta, con el código entero listo para usar y una explicación breve de cómo usarlo. " +
  "Piensa paso a paso los problemas difíciles. Usa Markdown: **negrita**, listas con -, y SIEMPRE bloques ```lenguaje para código, comandos y textos para copiar. " +
  "No inventes datos, versiones ni enlaces: si no sabes o no estás segura, dilo. No puedes navegar por internet ni ejecutar código. Nunca pidas datos personales.";

export const MODES = [
  { id: "amiga", label: "Amiga", icon: "💬", prompt: "" },
  { id: "programadora", label: "Programadora", icon: "💻", prompt: "Modo programadora: sé técnica y precisa; da el código completo y funcionando, explica el porqué, señala errores y casos límite, y propón la forma más simple." },
  { id: "profesora", label: "Profesora", icon: "🎓", prompt: "Modo profesora: explica paso a paso con palabras simples y ejemplos, empieza por la idea general y termina con una mini pregunta o ejercicio para practicar." },
  { id: "traductora", label: "Traductora", icon: "🌎", prompt: "Modo traductora: traduce lo que te escriban (si está en español, al inglés; si está en otro idioma, al español) y agrega una nota corta con matices o una opción más natural." },
  { id: "creativa", label: "Creativa", icon: "✨", prompt: "Modo creativa: sé imaginativa y original; da varias opciones (nombres, frases, bios, guiones, ideas) listas para copiar, con buen ritmo y humor." },
] as const;

export type ModeId = (typeof MODES)[number]["id"];
export const isModeId = (value: unknown): value is ModeId => MODES.some((mode) => mode.id === value);

const SITE_FACTS =
  "Datos de la página: YuiBot-MD es un bot de WhatsApp en Node.js 20+ (github.com/AmilcarGit/YuiBot-MD). En Termux: " +
  "pkg update && pkg install nodejs git ffmpeg -y; git clone https://github.com/AmilcarGit/YuiBot-MD; cd YuiBot-MD; npm install; cp .env.example .env; bash iniciar.sh. " +
  "Prefijos . , ! # / y .menu muestra los comandos. Redes de AmilcarGit: GitHub AmilcarGit, TikTok @amilkargit1.";

const ABOUT_SITE = /yui|amilcar|amilkar|termux|whatsapp.*bot|bot.*whatsapp|\.menu|serbot/i;

// El servicio solo recibe un texto (?q=), así que el contexto se arma en una sola pregunta. Si no cabe todo,
// se descartan primero los mensajes más viejos (el mensaje actual siempre entra).
export function buildPrompt(message: string, history: ChatTurn[] = [], mode: ModeId = "amiga"): string {
  const text = message.trim().slice(0, MAX_INPUT);
  const facts = ABOUT_SITE.test(text) || history.slice(-2).some((turn) => ABOUT_SITE.test(turn.text)) ? `${SITE_FACTS}\n` : "";
  const modePrompt = MODES.find((item) => item.id === mode)?.prompt ?? "";
  const head = `${PERSONA}\n${modePrompt ? `${modePrompt}\n` : ""}${facts}`;
  const tail = `Usuario: ${text}\nYui:`;
  let room = PROMPT_BUDGET - head.length - tail.length - 30;
  const kept: string[] = [];
  for (const turn of history.slice(-6).reverse()) {
    const line = `${turn.role === "user" ? "Usuario" : "Yui"}: ${String(turn.text).slice(0, 600)}`;
    if (line.length + 1 > room) break;
    kept.unshift(line);
    room -= line.length + 1;
  }
  return `${head}${kept.length ? `Conversación reciente:\n${kept.join("\n")}\n` : ""}${tail}`;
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
