// Mini lector de Markdown para las respuestas de la IA. No usa HTML: devuelve datos que React dibuja como texto,
// así una respuesta nunca puede insertar código en la página. Los enlaces solo pueden ser http(s).

export type Inline = { kind: "text" | "bold" | "italic" | "code" | "link"; text: string; href?: string };
export type Line = { bullet: boolean; inline: Inline[] };
export type Block =
  | { type: "code"; lang: string; text: string }
  | { type: "text"; lines: Line[] }
  | { type: "table"; head: Inline[][]; rows: Inline[][][] };

const INLINE = /(\*\*[^*\n]+\*\*|`[^`\n]+`|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<>()]+|\*[^*\s][^*\n]*\*)/g;

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    const index = match.index ?? 0;
    let token = match[0];
    if (index > last) out.push({ kind: "text", text: text.slice(last, index) });
    if (token.startsWith("**")) out.push({ kind: "bold", text: token.slice(2, -2) });
    else if (token.startsWith("`")) out.push({ kind: "code", text: token.slice(1, -1) });
    else if (token.startsWith("[")) {
      const split = token.indexOf("](");
      out.push({ kind: "link", text: token.slice(1, split), href: token.slice(split + 2, -1) });
    } else if (token.startsWith("http")) {
      // La puntuación final no es parte del enlace.
      const trailing = /[.,;:!?]+$/.exec(token)?.[0] ?? "";
      token = token.slice(0, token.length - trailing.length);
      out.push({ kind: "link", text: token, href: token });
      if (trailing) out.push({ kind: "text", text: trailing });
    } else out.push({ kind: "italic", text: token.slice(1, -1) });
    last = index + match[0].length;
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

const cells = (line: string) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
const isSeparator = (line: string) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line) && line.includes("-");
const isRow = (line: string) => line.trim().startsWith("|") && line.trim().length > 1;

// Separa un trozo de texto en párrafos/listas y tablas.
function textBlocks(text: string): Block[] {
  const lines = text.split("\n");
  const blocks: Block[] = [];
  let buffer: string[] = [];
  const flush = () => {
    const joined = buffer.join("\n");
    if (joined.trim()) blocks.push({ type: "text", lines: parseLines(joined.trim()) });
    buffer = [];
  };
  for (let i = 0; i < lines.length; i += 1) {
    if (isRow(lines[i]) && i + 1 < lines.length && isSeparator(lines[i + 1])) {
      flush();
      const head = cells(lines[i]).map(parseInline);
      const rows: Inline[][][] = [];
      i += 2;
      while (i < lines.length && isRow(lines[i])) {
        rows.push(cells(lines[i]).map(parseInline));
        i += 1;
      }
      i -= 1;
      blocks.push({ type: "table", head, rows });
    } else buffer.push(lines[i]);
  }
  flush();
  return blocks;
}

export function parseBlocks(source: string): Block[] {
  const blocks: Block[] = [];
  const fence = /```([\w+#.-]*)[ \t]*\n?([\s\S]*?)(?:```|$)/g;
  let last = 0;
  for (const match of source.matchAll(fence)) {
    const index = match.index ?? 0;
    blocks.push(...textBlocks(source.slice(last, index)));
    blocks.push({ type: "code", lang: match[1] || "", text: match[2].replace(/\n$/, "") });
    last = index + match[0].length;
  }
  blocks.push(...textBlocks(source.slice(last)));
  return blocks;
}
