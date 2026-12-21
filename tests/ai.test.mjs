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

const hl = loadFile("highlight");
const tools = loadFile("chat-tools");

test("el resaltado reconoce comentarios, textos, números y palabras clave según el lenguaje", { skip: hl.skip }, async () => {
  const { highlight } = await import(hl.url);
  const types = (code, lang) => highlight(code, lang).filter((t) => t.type !== "plain").map((t) => `${t.type}:${t.text}`);
  assert.deepEqual(types('const a = "hola"; // nota\nreturn 42', "javascript"), ["keyword:const", 'string:"hola"', "comment:// nota", "keyword:return", "number:42"]);
  assert.deepEqual(types("def f(): # hola\n  return None", "python"), ["keyword:def", "comment:# hola", "keyword:return", "keyword:None"]);
  assert.deepEqual(types("git clone https://x.y # copia\nnpm install", "bash"), ["keyword:git", "comment:# copia", "keyword:npm"]);
  assert.deepEqual(types('{"a": true, "n": 3}', "json"), ['string:"a"', "keyword:true", 'string:"n"', "number:3"]);
  // Lo que no se reconoce o es enorme se deja como texto, y juntando los trozos siempre se recupera el código exacto.
  assert.deepEqual(highlight("lo que sea", "brainfuck"), [{ type: "plain", text: "lo que sea" }]);
  const sample = 'if (x) { y = `a${b}` } /* c */';
  assert.equal(highlight(sample, "ts").map((t) => t.text).join(""), sample);
  assert.equal(highlight("x".repeat(30000), "js").length, 1);
});

test("el Markdown lee tablas y enlaces (solo http/https) sin generar HTML", { skip: md.skip }, async () => {
  const { parseBlocks, parseInline } = await import(md.url);
  const blocks = parseBlocks("Mira:\n\n| Nombre | Edad |\n|---|---|\n| Ana | **20** |\n| Luis | 31 |\n\nFin");
  assert.deepEqual(blocks.map((b) => b.type), ["text", "table", "text"]);
  assert.equal(blocks[1].head.length, 2);
  assert.equal(blocks[1].rows.length, 2);
  assert.equal(blocks[1].rows[0][1][0].kind, "bold");
  const links = parseInline("Ver [mi GitHub](https://github.com/AmilcarGit) o https://amilcargit-web.vercel.app.");
  assert.deepEqual(links.filter((p) => p.kind === "link").map((p) => p.href), ["https://github.com/AmilcarGit", "https://amilcargit-web.vercel.app"]);
  assert.equal(links.at(-1).text, "."); // el punto final no es parte del enlace
  assert.equal(parseInline("[x](javascript:alert(1))").some((p) => p.kind === "link"), false);
  // Una línea con | pero sin fila de separación no es tabla.
  assert.equal(parseBlocks("| solo una línea |").some((b) => b.type === "table"), false);
});

test("sugerencias, lectura en voz alta, exportar y guardado de la conversación", { skip: tools.skip }, async () => {
  const { followUps, speechText, transcript, whatsappUrl, sanitizeStored, MAX_STORED } = await import(tools.url);
  assert.deepEqual(followUps("¡Hola! 😄"), []);
  assert.ok(followUps("x".repeat(100) + "\n```js\nconst a = 1\n```" + "y".repeat(60)).includes("¿Cómo lo pruebo?"));
  assert.ok(followUps("palabra ".repeat(120)).includes("Resúmelo en 3 líneas"));
  const spoken = speechText("Mira **esto**:\n```js\nconsole.log(1)\n```\nMás en https://a.com/x y [mi sitio](https://b.com).");
  assert.ok(!spoken.includes("console") && !spoken.includes("**") && !spoken.includes("https://") && spoken.includes("mi sitio") && spoken.includes("bloque de código"));
  const text = transcript([{ id: 0, role: "ai", text: "bienvenida" }, { id: 1, role: "user", text: "hola" }, { id: 2, role: "ai", text: "", hadImage: true }]);
  assert.ok(!text.includes("bienvenida") && text.includes("Tú: hola") && text.includes("Yui: (imagen creada)"));
  assert.ok(whatsappUrl("a b").startsWith("https://wa.me/?text=a%20b"));
  const stored = sanitizeStored([{ id: 1, role: "user", text: "ok" }, { id: "x", role: "user", text: "malo" }, { id: 2, role: "robot", text: "malo" }, null, { id: 3, role: "ai", text: "a".repeat(20000), error: "si" }]);
  assert.equal(stored.length, 2);
  assert.equal(stored[1].text.length, 12000);
  assert.equal(stored[1].error, undefined);
  assert.equal(sanitizeStored(Array.from({ length: 100 }, (_, i) => ({ id: i, role: "user", text: "t" }))).length, MAX_STORED);
  assert.deepEqual(sanitizeStored("no es lista"), []);
});

test("los modos cambian la forma de responder y el modo inválido se ignora", { skip: loaded.skip }, async () => {
  const { buildPrompt, isModeId, MODES } = await import(loaded.url);
  assert.equal(MODES.length, 5);
  assert.ok(buildPrompt("hola", [], "programadora").includes("Modo programadora"));
  assert.ok(buildPrompt("hola", [], "traductora").includes("Modo traductora"));
  assert.ok(!buildPrompt("hola").includes("Modo "));
  assert.equal(isModeId("profesora"), true);
  assert.equal(isModeId("hacker"), false);
});

const spot = loadFile("spotify");

test("Spotify: solo se aceptan enlaces de canciones válidos y nada se descarga", { skip: spot.skip }, async () => {
  const { normalizeTracks, trackId, embedUrl, spotifyUrl, cleanQuery } = await import(spot.url);
  const id = "3sK8wGT43QFpWrvNQsrQya";
  assert.equal(trackId(`https://open.spotify.com/track/${id}`), id);
  assert.equal(trackId(`https://open.spotify.com/intl-es/track/${id}?si=x`), id);
  assert.equal(trackId(`https://evil.com/track/${id}`), null);
  assert.equal(trackId(`http://open.spotify.com/track/${id}`), null);
  assert.equal(trackId("https://open.spotify.com/track/corto"), null);
  assert.equal(embedUrl(id), `https://open.spotify.com/embed/track/${id}?theme=0`);
  assert.equal(embedUrl('x"><script>'), "");
  assert.equal(spotifyUrl("no valido"), "");
  const tracks = normalizeTracks([
    { title: "Bad Bunny - DtMF", duration: "3:57", thumbnail: "https://i.scdn.co/image/ab67616d0000b273bbd45c8d", preview: "https://audio.example/x.mp3", url: `https://open.spotify.com/track/${id}` },
    { title: "Repetida", url: `https://open.spotify.com/track/${id}` },
    { title: "Mala", thumbnail: "javascript:alert(1)", url: "https://open.spotify.com/track/5TFD2bmFKGhoCRbX61nXY5", duration: "<b>" },
    { title: "Sin enlace", url: "https://otro.com/a" },
    null,
  ]);
  assert.equal(tracks.length, 2);
  assert.deepEqual(tracks[0], { id, title: "DtMF", artist: "Bad Bunny", duration: "3:57", cover: "https://i.scdn.co/image/ab67616d0000b273bbd45c8d" });
  assert.equal(tracks[1].cover, "");
  assert.equal(tracks[1].duration, "");
  assert.equal("preview" in tracks[0], false);
  assert.equal(normalizeTracks({ data: [{ title: "A - B", url: `https://open.spotify.com/track/${id}` }] }).length, 1);
  assert.deepEqual(normalizeTracks("basura"), []);
  assert.equal(cleanQuery("  hola \n  mundo "), "hola mundo");
  assert.equal(cleanQuery(5), "");
});

const yt = loadFile("youtube");

test("YouTube: solo ids válidos, miniatura armada por nosotros y reproductor oficial", { skip: yt.skip }, async () => {
  const { normalizeVideos, embedUrl, watchUrl, thumbUrl, isVideoId, cleanQuery } = await import(yt.url);
  assert.equal(isVideoId("Cr8K88UcO0s"), true);
  assert.equal(isVideoId("corto"), false);
  assert.equal(isVideoId('x"><script>alert(1)</sc'), false);
  assert.match(embedUrl("Cr8K88UcO0s"), /^https:\/\/www\.youtube-nocookie\.com\/embed\/Cr8K88UcO0s\?/);
  assert.equal(embedUrl("malo"), "");
  assert.equal(watchUrl("Cr8K88UcO0s"), "https://www.youtube.com/watch?v=Cr8K88UcO0s");
  assert.equal(thumbUrl("Cr8K88UcO0s"), "https://i.ytimg.com/vi/Cr8K88UcO0s/mqdefault.jpg");
  const list = normalizeVideos([
    { titulo: "Tití Me Preguntó", videoId: "Cr8K88UcO0s", canal: "Bad Bunny", duracion: "4:51", miniatura: "javascript:alert(1)" },
    { titulo: "Repetido", videoId: "Cr8K88UcO0s" },
    { titulo: "Sin id", videoId: "x" },
    { titulo: "Larga", videoId: "KU5V5WZVcVE", duracion: "1:02:03" },
    { titulo: "Duración rara", videoId: "G6FuWd4wNd8", duracion: "<b>" },
    null,
  ]);
  assert.equal(list.length, 3);
  assert.deepEqual(list[0], { id: "Cr8K88UcO0s", title: "Tití Me Preguntó", channel: "Bad Bunny", duration: "4:51", thumb: "https://i.ytimg.com/vi/Cr8K88UcO0s/mqdefault.jpg" });
  assert.equal(list[1].duration, "1:02:03");
  assert.equal(list[2].duration, "");
  assert.deepEqual(normalizeVideos("basura"), []);
  assert.equal(cleanQuery(" a \n b "), "a b");
});

test("YouTube: entiende la respuesta real del servicio (title, author, timestamp) y también la antigua", { skip: yt.skip }, async () => {
  const { normalizeVideos } = await import(yt.url);
  const real = { status: true, service: "Zorvyn API", data: [
    { type: "video", videoId: "mvYoQpLWXFo", url: "https://youtube.com/watch?v=mvYoQpLWXFo", title: "Daft Punk - Get Lucky ft. Pharrell Williams", image: "x", thumbnail: "x", seconds: 251, timestamp: "4:11", duration: { seconds: 251, timestamp: "4:11" }, ago: "13y ago", views: 43, author: { name: "BruuMusic", url: "u" } },
    { type: "channel", videoId: "AAAAAAAAAAA", title: "No es video" },
  ] };
  const list = normalizeVideos(real);
  assert.deepEqual(list, [{ id: "mvYoQpLWXFo", title: "Daft Punk - Get Lucky ft. Pharrell Williams", channel: "BruuMusic", duration: "4:11", thumb: "https://i.ytimg.com/vi/mvYoQpLWXFo/mqdefault.jpg" }]);
  assert.equal(normalizeVideos([{ titulo: "Viejo", videoId: "Cr8K88UcO0s", canal: "Bad Bunny", duracion: "4:51" }])[0].channel, "Bad Bunny");
  assert.equal(normalizeVideos({ data: [{ title: "T", id: "Cr8K88UcO0s", duration: { timestamp: "1:02:03" } }] })[0].duration, "1:02:03");
});

const jam = loadFile("jamendo");

test("Jamendo: arma la búsqueda y solo acepta audio e imágenes de jamendo.com", { skip: jam.skip }, async () => {
  const { buildSearchUrl, normalizeTracks, cleanQuery } = await import(jam.url);
  const url = new URL(buildSearchUrl("daft punk", "abc123"));
  assert.equal(url.origin + url.pathname, "https://api.jamendo.com/v3.0/tracks/");
  assert.equal(url.searchParams.get("client_id"), "abc123");
  assert.equal(url.searchParams.get("search"), "daft punk");
  assert.equal(url.searchParams.get("audioformat"), "mp32");
  const tracks = normalizeTracks({ headers: { status: "success" }, results: [
    { id: "1204", name: "Canción", duration: 215, artist_name: "Artista", image: "https://usercontent.jamendo.com/?type=album&id=1", audio: "https://prod-1.storage.jamendo.com/?trackid=1204&format=mp31" },
    { id: "1204", name: "Repetida", audio: "https://prod-1.storage.jamendo.com/x" },
    { id: "9", name: "Audio ajeno", audio: "https://evil.example/a.mp3" },
    { id: "x", name: "Id malo", audio: "https://prod-1.storage.jamendo.com/x" },
    { id: "7", name: "Imagen ajena", duration: "oops", image: "javascript:alert(1)", audio: "https://prod-1.storage.jamendo.com/y" },
    null,
  ] });
  assert.equal(tracks.length, 2);
  assert.deepEqual(tracks[0], { id: "1204", title: "Canción", artist: "Artista", duration: 215, cover: "https://usercontent.jamendo.com/?type=album&id=1", audio: "https://prod-1.storage.jamendo.com/?trackid=1204&format=mp31", page: "https://www.jamendo.com/track/1204" });
  assert.equal(tracks[1].cover, "");
  assert.equal(tracks[1].duration, 0);
  assert.deepEqual(normalizeTracks("basura"), []);
  assert.equal(cleanQuery("  a \n b "), "a b");
});
