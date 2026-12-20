// Mini lector de Markdown para las respuestas de la IA. No usa HTML: devuelve datos que React dibuja como texto,
// así una respuesta nunca puede insertar código en la página.

export type Inline = { kind: "text" | "bold" | "italic" | "code"; text: string };
export type Line = { bullet: boolean; inline: Inline[] };
export type Block = { type: "code"; lang: string; text: string } | { type: "text"; lines: Line[] };

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  const pattern = /(\*\*[^*\n]+\*\*|`[^`\n]+`|\*[^*\s][^*\n]*\*)/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > last) out.push({ kind: "text", text: text.slice(last, index) });
    const token = match[0];
    out.push(token.startsWith("**") ? { kind: "bold", text: token.slice(2, -2) } : token.startsWith("`") ? { kind: "code", text: token.slice(1, -1) } : { kind: "italic", text: token.slice(1, -1) });
    last = index + token.length;
  }
  if (last < text.length) out.push({ kind: "text", text: text.slice(last) });
  return out;
}

function parseLines(text: string): Line[] {
  return text
    .split("\n")
    .map((raw) => raw.replace(/\s+$/, ""))
    .filter((raw, index, all) => raw !== "" || (index > 0 && index < all.length - 1 && all[index - 1] !== ""))
    .map((raw) => {
      const item = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(raw);
      const heading = /^#{1,6}\s+(.*)$/.exec(raw);
      if (item) return { bullet: true, inline: parseInline(item[1]) };
      if (heading) return { bullet: false, inline: [{ kind: "bold" as const, text: heading[1] }] };
      return { bullet: false, inline: parseInline(raw) };
    });
}

export function parseBlocks(source: string): Block[] {
  const blocks: Block[] = [];
  const fence = /```([\w+#.-]*)[ \t]*\n?([\s\S]*?)(?:```|$)/g;
  let last = 0;
  for (const match of source.matchAll(fence)) {
    const index = match.index ?? 0;
    const before = source.slice(last, index);
    if (before.trim()) blocks.push({ type: "text", lines: parseLines(before.trim()) });
    blocks.push({ type: "code", lang: match[1] || "", text: match[2].replace(/\n$/, "") });
    last = index + match[0].length;
  }
  const rest = source.slice(last);
  if (rest.trim()) blocks.push({ type: "text", lines: parseLines(rest.trim()) });
  return blocks;
}
