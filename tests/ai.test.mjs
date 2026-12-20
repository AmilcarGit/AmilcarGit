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
  assert.equal(parseReply({ status: true, data: { message: "a".repeat(9000) } }).length, 4000);
});

test("buildPrompt recorta el mensaje y solo usa los últimos turnos", { skip: loaded.skip }, async () => {
  const { buildPrompt, MAX_INPUT } = await import(loaded.url);
  const history = Array.from({ length: 10 }, (_, i) => ({ role: i % 2 ? "ai" : "user", text: `turno${i}` }));
  const prompt = buildPrompt("x".repeat(MAX_INPUT + 100), history);
  assert.ok(!prompt.includes("turno5") && prompt.includes("turno6") && prompt.includes("turno9"));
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
