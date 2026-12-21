// Resaltado de código sencillo (sin librerías): devuelve trozos con su tipo para pintarlos como texto, nunca como HTML.

export type TokenType = "comment" | "string" | "number" | "keyword" | "plain";
export type Token = { type: TokenType; text: string };

const JS_WORDS =
  "const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|class|extends|import|export|from|default|async|await|try|catch|finally|throw|typeof|instanceof|in|of|this|null|undefined|true|false|interface|type|enum|public|private|static|void|yield";
const PY_WORDS =
  "def|class|return|if|elif|else|for|while|in|not|and|or|import|from|as|try|except|finally|raise|with|pass|break|continue|lambda|None|True|False|self|async|await|yield|print|global";
const SH_WORDS =
  "sudo|apt|pkg|npm|npx|yarn|pnpm|git|cd|ls|echo|cp|mv|rm|mkdir|cat|export|if|then|else|fi|for|do|done|while|node|python|python3|pip|curl|wget|bash|sh|chmod|docker|source|exit";
const CSS_WORDS = "important|inherit|auto|none|block|flex|grid|absolute|relative|fixed|solid|var|calc";

type Rules = { comment?: string; string: string; number: string; keyword?: string; flags?: string };

const STRING_COMMON = "`(?:\\\\[\\s\\S]|[^`\\\\])*`|\"(?:\\\\.|[^\"\\\\\\n])*\"|'(?:\\\\.|[^'\\\\\\n])*'";
const NUMBER = "\\b\\d[\\d_]*(?:\\.\\d+)?\\b";

const FAMILIES: Record<string, Rules> = {
  js: { comment: "\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/", string: STRING_COMMON, number: NUMBER, keyword: `\\b(?:${JS_WORDS})\\b` },
  py: { comment: "#[^\\n]*", string: "\"\"\"[\\s\\S]*?\"\"\"|'''[\\s\\S]*?'''|\"(?:\\\\.|[^\"\\\\\\n])*\"|'(?:\\\\.|[^'\\\\\\n])*'", number: NUMBER, keyword: `\\b(?:${PY_WORDS})\\b` },
  sh: { comment: "(?<![^\\s])#[^\\n]*", string: "\"(?:\\\\.|[^\"\\\\\\n])*\"|'[^'\\n]*'", number: NUMBER, keyword: `\\b(?:${SH_WORDS})\\b` },
  css: { comment: "\\/\\*[\\s\\S]*?\\*\\/", string: "\"(?:\\\\.|[^\"\\\\\\n])*\"|'(?:\\\\.|[^'\\\\\\n])*'", number: "#[0-9a-fA-F]{3,8}\\b|\\b\\d+(?:\\.\\d+)?(?:px|em|rem|vh|vw|ms|s|%)?", keyword: `@[a-zA-Z-]+|\\b(?:${CSS_WORDS})\\b` },
  html: { comment: "<!--[\\s\\S]*?-->", string: "\"(?:[^\"\\n])*\"|'(?:[^'\\n])*'", number: "(?!)", keyword: "<\\/?[a-zA-Z][\\w-]*|\\/?>" },
  json: { string: "\"(?:\\\\.|[^\"\\\\\\n])*\"", number: "-?\\b\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?\\b", keyword: "\\b(?:true|false|null)\\b" },
};

const ALIASES: Record<string, string> = {
  js: "js", javascript: "js", jsx: "js", ts: "js", typescript: "js", tsx: "js", node: "js", mjs: "js", java: "js", c: "js", cpp: "js", "c++": "js", cs: "js", csharp: "js", go: "js", rust: "js", php: "js",
  py: "py", python: "py",
  sh: "sh", bash: "sh", shell: "sh", zsh: "sh", termux: "sh", console: "sh", cmd: "sh",
  css: "css", scss: "css",
  html: "html", xml: "html", svg: "html",
  json: "json",
};

const MAX_HIGHLIGHT = 20000;
const cache = new Map<string, RegExp>();

function compile(family: string): RegExp {
  let regex = cache.get(family);
  if (!regex) {
    const rules = FAMILIES[family];
    const parts = [rules.comment ? `(?<comment>${rules.comment})` : "(?<comment>(?!))", `(?<string>${rules.string})`, `(?<number>${rules.number})`, rules.keyword ? `(?<keyword>${rules.keyword})` : "(?<keyword>(?!))"];
    regex = new RegExp(parts.join("|"), "g");
    cache.set(family, regex);
  }
  return regex;
}

export function highlight(code: string, lang: string): Token[] {
  const family = ALIASES[lang.trim().toLowerCase()];
  if (!family || code.length > MAX_HIGHLIGHT) return [{ type: "plain", text: code }];
  const regex = compile(family);
  const tokens: Token[] = [];
  let last = 0;
  for (const match of code.matchAll(regex)) {
    const index = match.index ?? 0;
    if (match[0] === "") continue;
    if (index > last) tokens.push({ type: "plain", text: code.slice(last, index) });
    const groups = match.groups ?? {};
    const type: TokenType = groups.comment ? "comment" : groups.string ? "string" : groups.number ? "number" : "keyword";
    tokens.push({ type, text: match[0] });
    last = index + match[0].length;
  }
  if (last < code.length) tokens.push({ type: "plain", text: code.slice(last) });
  return tokens;
}
