import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

function load() {
  const dir = mkdtempSync(join(tmpdir(), "ai-"));
  writeFileSync(join(dir, "ai-chat.ts"), readFileSync(resolve(process.cwd(), "lib/ai-chat.ts"), "utf8"));
  const run = spawnSync("tsc", ["--target", "es2020", "--module", "es2020", "--lib", "es2020,dom", "--strict", "--outDir", dir, join(dir, "ai-chat.ts")], { cwd: dir, encoding: "utf8" });
  if (run.error || run.status !== 0) return { skip: run.error ? "tsc no disponible" : run.stdout };
  writeFileSync(join(dir, "package.json"), '{"type":"module"}');
  return { url: pathToFileURL(join(dir, "ai-chat.js")).href };
}
const loaded = load();

test("parseReply acepta solo el formato esperado y limpia el texto", { skip: loaded.skip }, async () => {
  const { parseReply } = await import(loaded.url);
  assert.equal(parseReply({ status: true, service: "x", data: { message: "  Hola \u0000 " } }), "Hola");
  assert.equal(parseReply({ status: false, data: { message: "x" } }), null);
  assert.equal(parseReply({ status: true, data: { message: 5 } }), null);
  assert.equal(parseReply({ status: true, data: { message: "   " } }), null);
  assert.equal(parseReply(null), null);
  assert.equal(parseReply({ status: true, data: { message: "a".repeat(15000) } }).length, 12000);
});

test("buildPrompt recorta el mensaje y solo usa los últimos turnos", { skip: loaded.skip }, async () => {
  const { buildPrompt, MAX_INPUT } = await import(loaded.url);
  const history = Array.from({ length: 10 }, (_, i) => ({ role: i % 2 ? "ai" : "user", text: `turno${i}` }));
  const prompt = buildPrompt("x".repeat(MAX_INPUT + 100), history);
  assert.ok(!prompt.includes("turno3") && prompt.includes("turno4") && prompt.includes("turno9")); // solo los últimos 6 turnos
  assert.ok(!prompt.includes("x".repeat(MAX_INPUT + 1)));
});

test("el límite por visitante bloquea el exceso y se libera con el tiempo", { skip: loaded.skip }, async () => {
  const { createRateLimiter } = await import(loaded.url);
  const allow = createRateLimiter(3, 1000);
  assert.deepEqual([allow("a", 0), allow("a", 1), allow("a", 2), allow("a", 3)], [true, true, true, false]);
  assert.equal(allow("b", 3), true);
  assert.equal(allow("a", 1500), true);
});

test("la ruta /api/ai prueba Gemini y luego GPT-4, con tiempo límite y sin exponer el servicio al cliente", () => {
  const route = readFileSync(resolve(process.cwd(), "app/api/ai/route.ts"), "utf8");
  const lib = readFileSync(resolve(process.cwd(), "lib/ai-chat.ts"), "utf8");
  assert.ok(lib.indexOf("gemini-chat") < lib.indexOf("gpt4"));
  assert.match(route, /for \(const engine of ENGINES\)/);
  assert.match(route, /AbortSignal\.timeout/);
  assert.match(route, /status: 429/);
  const panel = readFileSync(resolve(process.cwd(), "components/ChatPanel.tsx"), "utf8");
  assert.doesNotMatch(panel, /zorvyn|dangerouslySetInnerHTML/); // el cliente nunca llama al tercero y la respuesta se muestra como texto
  assert.match(panel, /fetch\("\/api\/ai"/);
  assert.match(readFileSync(resolve(process.cwd(), "components/MenuDrawer.tsx"), "utf8"), /Chat con IA/);
});

function loadFile(name) {
  const dir = mkdtempSync(join(tmpdir(), "ai2-"));
  writeFileSync(join(dir, `${name}.ts`), readFileSync(resolve(process.cwd(), `lib/${name}.ts`), "utf8"));
  const run = spawnSync("tsc", ["--target", "es2020", "--module", "es2020", "--lib", "es2020,dom", "--strict", "--outDir", dir, join(dir, `${name}.ts`)], { cwd: dir, encoding: "utf8" });
  if (run.error || run.status !== 0) return { skip: run.error ? "tsc no disponible" : run.stdout };
  writeFileSync(join(dir, "package.json"), '{"type":"module"}');
  return { url: pathToFileURL(join(dir, `${name}.js`)).href };
}
const md = loadFile("markdown-lite");

test("detecta pedidos de imagen en español y por comando", { skip: loaded.skip }, async () => {
  const { detectImageRequest } = await import(loaded.url);
  assert.equal(detectImageRequest("Crea una imagen de un gato astronauta"), "un gato astronauta");
  assert.equal(detectImageRequest("dibújame un dragón azul"), "dragón azul");
  assert.equal(detectImageRequest("dibuja un castillo"), "castillo");
  assert.equal(detectImageRequest("genera una waifu con cabello azul"), "cabello azul");
  assert.equal(detectImageRequest("/imagen un castillo en las nubes"), "un castillo en las nubes");
  assert.equal(detectImageRequest("¿Cómo creo una imagen en Photoshop?"), null);
  assert.equal(detectImageRequest("hola"), null);
});

test("el filtro de imágenes bloquea contenido sexual o violento y deja pasar ideas normales", { skip: loaded.skip }, async () => {
  const { isBlockedImagePrompt, buildImagePrompt } = await import(loaded.url);
  for (const bad of ["chica desnuda", "waifu NSFW", "hentai", "escena de gore", "loli", "naked girl", "erótico"]) assert.equal(isBlockedImagePrompt(bad), true, bad);
  for (const ok of ["un gato astronauta", "paisaje de montañas con neón", "waifu con cabello azul y kimono"]) assert.equal(isBlockedImagePrompt(ok), false, ok);
  assert.match(buildImagePrompt("a cat"), /safe for work/);
});

test("el lector de Markdown separa bloques de código, listas y negritas sin HTML", { skip: md.skip }, async () => {
  const { parseBlocks, parseInline } = await import(md.url);
  const blocks = parseBlocks("Hola **mundo** 👋\n- uno\n- dos\n\n```bash\nnpm install\n```\nListo `ok`");
  assert.equal(blocks.length, 3);
  assert.equal(blocks[0].type, "text");
  assert.deepEqual(blocks[0].lines.map((l) => l.bullet), [false, true, true]);
  assert.deepEqual(blocks[1], { type: "code", lang: "bash", text: "npm install" });
  assert.deepEqual(parseInline("a `b` **c**").map((p) => p.kind), ["text", "code", "text", "bold"]);
  assert.deepEqual(parseInline("Prueba: *crea una imagen*.").map((p) => p.kind), ["text", "italic", "text"]);
  assert.deepEqual(parseInline("2 * 3 * 4").map((p) => p.kind), ["text"]);
  // Bloque sin cerrar (mientras se escribe): se trata como código.
  assert.deepEqual(parseBlocks("```js\nconst a = 1")[0], { type: "code", lang: "js", text: "const a = 1" });
  // Una etiqueta HTML se queda como texto.
  assert.equal(parseInline("<img src=x onerror=alert(1)>")[0].text, "<img src=x onerror=alert(1)>");
});

test("el chat tiene botón de copiar, modo imagen y ruta de imágenes con filtro y límite", () => {
  const panel = readFileSync(resolve(process.cwd(), "components/ChatPanel.tsx"), "utf8");
  assert.match(panel, /COPIAR RESPUESTA/);
  assert.match(panel, /navigator\.clipboard\.writeText/);
  assert.match(panel, /fetch\("\/api\/ai-image"/);
  assert.doesNotMatch(panel, /dangerouslySetInnerHTML|zorvyn/);
  const route = readFileSync(resolve(process.cwd(), "app/api/ai-image/route.ts"), "utf8");
  assert.match(route, /isBlockedImagePrompt/);
  assert.match(route, /MAX_BYTES/);
  assert.match(route, /status: 429|, 429\)/);
  assert.match(route, /waifudiff/);
  assert.match(route, /pollinations/); // respaldo si el servicio del bot falla
  assert.match(route, /safe=true/);
});

test("el prompt respeta el tope de tamaño, quita primero lo más viejo y solo agrega datos de la página si vienen al caso", { skip: loaded.skip }, async () => {
  const { buildPrompt, PROMPT_BUDGET, MAX_INPUT } = await import(loaded.url);
  const long = Array.from({ length: 6 }, (_, i) => ({ role: i % 2 ? "ai" : "user", text: `viejo${i} ` + "z".repeat(590) }));
  const prompt = buildPrompt("y".repeat(MAX_INPUT), long);
  assert.ok(prompt.length <= PROMPT_BUDGET + 10, String(prompt.length));
  assert.ok(prompt.includes("y".repeat(MAX_INPUT))); // el mensaje actual siempre entra completo
  assert.ok(!prompt.includes("viejo0") && prompt.includes("viejo5"));
  assert.ok(!buildPrompt("Explícame qué es una API").includes("YuiBot-MD es un bot"));
  assert.ok(buildPrompt("¿Cómo instalo YuiBot en Termux?").includes("YuiBot-MD es un bot"));
  assert.match(buildPrompt("hola"), /programaci[oó]n/);
});
