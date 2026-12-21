// Utilidades puras del chat (sin React): sugerencias, lectura en voz alta, exportar y guardar la conversación.

export type StoredMessage = {
  id: number;
  role: "user" | "ai";
  text: string;
  engine?: string;
  error?: boolean;
  idea?: string; // lo que se pidió si fue una imagen
  hadImage?: boolean; // la imagen no se guarda; solo se recuerda que existió
};

export const STORAGE_KEY = "amilcargit-yui-chat";
export const MAX_STORED = 60;

// Botones de "seguir con…" según lo que acaba de responder Yui.
export function followUps(text: string): string[] {
  const clean = text.trim();
  if (clean.length < 140) return [];
  if (/```/.test(clean)) return ["Explícame el código línea por línea", "Agrégale comentarios", "¿Cómo lo pruebo?"];
  if (/^\s*\|.*\|\s*$/m.test(clean)) return ["Resúmelo en 3 puntos", "Dame un ejemplo"];
  if (clean.length > 700) return ["Resúmelo en 3 líneas", "Dame un ejemplo", "Explícamelo más simple"];
  return ["Cuéntame más", "Dame un ejemplo", "Explícamelo más simple"];
}

// Texto para leer en voz alta: sin código, sin símbolos de Markdown y sin direcciones largas.
export function speechText(text: string): string {
  return text
    .replace(/```[\s\S]*?(?:```|$)/g, " (aquí va un bloque de código) ")
    .replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/g, "$1")
    .replace(/https?:\/\/\S+/g, " enlace ")
    .replace(/[*_`#>|~]/g, "")
    .replace(/^\s*[-•]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 3000);
}

export function transcript(messages: StoredMessage[], title = "Conversación con Yui (AmilcarGit)"): string {
  const lines = messages
    .filter((message) => message.id !== 0 && (message.text || message.hadImage))
    .map((message) => `${message.role === "user" ? "Tú" : "Yui"}: ${message.text || "(imagen creada)"}`);
  return `${title}\n\n${lines.join("\n\n")}\n`;
}

export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text.slice(0, 3500))}`;
}

// Valida lo que se lee del celular: si algo no tiene la forma esperada, se descarta.
export function sanitizeStored(raw: unknown): StoredMessage[] {
  if (!Array.isArray(raw)) return [];
  const out: StoredMessage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const m = item as Record<string, unknown>;
    if (typeof m.id !== "number" || !Number.isFinite(m.id) || (m.role !== "user" && m.role !== "ai") || typeof m.text !== "string") continue;
    out.push({
      id: m.id,
      role: m.role,
      text: m.text.slice(0, 12000),
      engine: typeof m.engine === "string" ? m.engine.slice(0, 20) : undefined,
      error: m.error === true ? true : undefined,
      idea: typeof m.idea === "string" ? m.idea.slice(0, 300) : undefined,
      hadImage: m.hadImage === true ? true : undefined,
    });
  }
  return out.slice(-MAX_STORED);
}
