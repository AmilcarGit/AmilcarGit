import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import vm from "node:vm";

const root = process.cwd();
const ORIGIN = "https://site.test";
const read = (path) => readFileSync(resolve(root, path), "utf8");

function createCaches() {
  const stores = new Map();
  const keyOf = (req) => new URL(typeof req === "string" ? req : req.url, ORIGIN).href;
  const makeCache = (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const map = stores.get(name);
    return {
      async match(req) {
        const hit = map.get(keyOf(req));
        return hit ? hit.clone() : undefined;
      },
      async put(req, res) {
        map.set(keyOf(req), res.clone());
      },
      async keys() {
        return [...map.keys()].map((key) => ({ url: key }));
      },
      async delete(req) {
        return map.delete(typeof req === "string" ? keyOf(req) : req.url);
      },
    };
  };
  return {
    stores,
    open: async (name) => makeCache(name),
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
  };
}

function loadWorker(fetchImpl) {
  const handlers = {};
  const caches = createCaches();
  const sandbox = {
    self: null,
    caches,
    fetch: (...args) => sandbox.fetchImpl(...args),
    fetchImpl: fetchImpl,
    Response, Request, Headers, URL, Blob, AbortController, Promise, console,
    setTimeout, clearTimeout,
  };
  sandbox.self = {
    location: { origin: ORIGIN },
    addEventListener: (type, fn) => { handlers[type] = fn; },
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
  };
  vm.runInNewContext(read("public/sw.js"), sandbox);

  const dispatch = async (type, event) => {
    const pending = [];
    event.waitUntil = (p) => pending.push(p);
    event.respondWith = (p) => { event.response = p; };
    handlers[type](event);
    // Como en el navegador: waitUntil puede llamarse mientras respondWith sigue pendiente.
    if (event.response) await Promise.resolve(event.response).catch(() => {});
    while (pending.length) await Promise.all(pending.splice(0));
    return event;
  };
  const request = (url, { mode = "cors", headers = {}, destination = "" } = {}) => ({
    method: "GET", url, mode, destination, headers: new Headers(headers),
  });
  return { caches, dispatch, request, sandbox };
}

const html = (body, scripts = []) =>
  new Response(`<html>${scripts.map((s) => `<script src="${s}"></script>`).join("")}${body}</html>`, {
    status: 200, headers: { "content-type": "text/html" },
  });

function onlineFetch(url) {
  const { pathname } = new URL(url, ORIGIN);
  if (pathname === "/") return html("home-html", ["/_next/static/chunks/main.js"]);
  if (pathname === "/inicio") return html("inicio-html", ["/_next/static/chunks/inicio.js"]);
  if (pathname === "/offline.html") return html("offline-html");
  if (pathname.startsWith("/_next/static/")) return new Response("js", { status: 200 });
  return new Response("x", { status: 200 });
}
const offlineFetch = async () => { throw new TypeError("offline"); };

test("la instalación guarda las páginas y los chunks que usan", async () => {
  const sw = loadWorker(async (req) => onlineFetch(typeof req === "string" ? req : req.url));
  await sw.dispatch("install", {});
  const shell = await sw.caches.open("amilcargit-shell-v6");
  for (const path of ["/", "/inicio", "/offline.html", "/_next/static/chunks/main.js", "/_next/static/chunks/inicio.js"]) {
    assert.ok(await shell.match(path), `${path} no quedó en caché`);
  }
});

test("sin internet se sirve la página guardada, aunque la URL tenga parámetros", async () => {
  const sw = loadWorker(async (req) => onlineFetch(typeof req === "string" ? req : req.url));
  await sw.dispatch("install", {});
  sw.sandbox.fetchImpl = offlineFetch;
  const event = await sw.dispatch("fetch", { request: sw.request(`${ORIGIN}/inicio?utm=1`, { mode: "navigate", destination: "document" }) });
  assert.match(await (await event.response).text(), /inicio-html/);
});

test("sin internet y sin copia se muestra offline.html", async () => {
  const sw = loadWorker(async (req) => onlineFetch(typeof req === "string" ? req : req.url));
  await sw.dispatch("install", {});
  sw.sandbox.fetchImpl = offlineFetch;
  const event = await sw.dispatch("fetch", { request: sw.request(`${ORIGIN}/no-existe`, { mode: "navigate" }) });
  assert.match(await (await event.response).text(), /offline-html/);
});

test("con internet una página visitada se guarda para después", async () => {
  const sw = loadWorker(async (req) => onlineFetch(typeof req === "string" ? req : req.url));
  const event = await sw.dispatch("fetch", { request: sw.request(`${ORIGIN}/inicio`, { mode: "navigate" }) });
  assert.match(await (await event.response).text(), /inicio-html/);
  const shell = await sw.caches.open("amilcargit-shell-v6");
  assert.ok(await shell.match("/inicio"));
  assert.ok(await shell.match("/_next/static/chunks/inicio.js"));
});

test("/api y dominios ajenos no se interceptan", async () => {
  const sw = loadWorker(offlineFetch);
  const api = await sw.dispatch("fetch", { request: sw.request(`${ORIGIN}/api/visits`) });
  const other = await sw.dispatch("fetch", { request: sw.request("https://example.com/a.js") });
  assert.equal(api.response, undefined);
  assert.equal(other.response, undefined);
});

test("el video guardado responde a peticiones Range (206)", async () => {
  const sw = loadWorker(offlineFetch);
  const media = await sw.caches.open("amilcargit-media-v6");
  const url = "https://files.catbox.moe/ghwouv.mp4";
  await media.put(url, new Response("0123456789", { status: 200, headers: { "content-type": "video/mp4" } }));

  const mid = await (await (await sw.dispatch("fetch", { request: sw.request(url, { destination: "video", headers: { range: "bytes=2-5" } }) })).response);
  assert.equal(mid.status, 206);
  assert.equal(mid.headers.get("content-range"), "bytes 2-5/10");
  assert.equal(await mid.text(), "2345");

  const tail = await (await (await sw.dispatch("fetch", { request: sw.request(url, { destination: "video", headers: { range: "bytes=-3" } }) })).response);
  assert.equal(await tail.text(), "789");

  const open = await (await (await sw.dispatch("fetch", { request: sw.request(url, { destination: "video", headers: { range: "bytes=4-" } }) })).response);
  assert.equal(open.headers.get("content-range"), "bytes 4-9/10");
});

test("un video nuevo no se descarga dos veces mientras la página lo transmite", async () => {
  const url = "https://files.catbox.moe/mdihqa.mp4";
  let fullDownloads = 0;
  const sw = loadWorker(async (req, init) => {
    if (init && init.mode === "cors") { fullDownloads += 1; return new Response("abcdef", { status: 200 }); }
    return new Response("partial", { status: 206 });
  });
  const event = await sw.dispatch("fetch", { request: sw.request(url, { destination: "video", headers: { range: "bytes=0-" } }) });
  assert.equal((await event.response).status, 206);
  assert.equal(fullDownloads, 0);
});

test("el mensaje CACHE_URLS descarga el video completo y lo guarda", async () => {
  const url = "https://files.catbox.moe/mdihqa.mp4";
  const sw = loadWorker(async (req, init) => new Response("abcdef", { status: 200, headers: { "content-type": "video/mp4", "content-length": "6" } }));
  await sw.dispatch("message", { data: { type: "CACHE_URLS", urls: [url] } });
  const media = await sw.caches.open("amilcargit-media-v6");
  assert.equal(await (await media.match(url)).text(), "abcdef");
});

test("un archivo demasiado grande no se guarda", async () => {
  const url = "https://files.catbox.moe/big.mp4";
  const sw = loadWorker(async () => new Response("x", { status: 200, headers: { "content-length": String(500 * 1024 * 1024) } }));
  await sw.dispatch("message", { data: { type: "CACHE_URLS", urls: [url] } });
  const media = await sw.caches.open("amilcargit-media-v6");
  assert.equal(await media.match(url), undefined);
});

test("un audio sin CORS se guarda como respuesta opaca y se sirve completo", async () => {
  const url = "https://www.image2url.com/r2/default/audio/a.mp3";
  const opaque = { type: "opaque", status: 0, headers: new Headers(), clone() { return this; } };
  const sw = loadWorker(async (req, init) => {
    if (init && init.mode === "cors") throw new TypeError("CORS");
    return opaque;
  });
  await sw.dispatch("message", { data: { type: "CACHE_URLS", urls: [url] } });
  sw.sandbox.fetchImpl = offlineFetch;
  const event = await sw.dispatch("fetch", { request: sw.request(url, { destination: "audio", headers: { range: "bytes=0-" } }) });
  assert.equal((await event.response).type, "opaque");
});

test("un video sin CORS no se guarda", async () => {
  const url = "https://files.catbox.moe/nocors.mp4";
  const sw = loadWorker(async (req, init) => { throw new TypeError("CORS"); });
  await sw.dispatch("message", { data: { type: "CACHE_URLS", urls: [url] } });
  const media = await sw.caches.open("amilcargit-media-v6");
  assert.equal(await media.match(url), undefined);
});

test("las comprobaciones de versión (no-store) no se interceptan", async () => {
  const sw = loadWorker(offlineFetch);
  const event = await sw.dispatch("fetch", { request: { ...sw.request(`${ORIGIN}/inicio`), cache: "no-store" } });
  assert.equal(event.response, undefined);
});

test("todos los recursos externos del código están en la lista offline", () => {
  const listed = read("data/offline-assets.ts");
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(tsx?|css)$/.test(name)) files.push(path);
    }
  };
  ["app", "components"].forEach((dir) => walk(resolve(root, dir)));
  const missing = new Set();
  for (const file of files) {
    // La portada para compartir (metadatos del layout) la lee WhatsApp/TikTok, no la página: no hace falta guardarla sin conexión.
    if (file.endsWith(join("app", "layout.tsx"))) continue;
    for (const [url] of readFileSync(file, "utf8").matchAll(/https:\/\/(?:files\.catbox\.moe|www\.image2url\.com)\/[^"'\s)`]+/g)) {
      if (!listed.includes(url)) missing.add(url);
    }
  }
  assert.deepEqual([...missing], [], "Agrega estas URLs a data/offline-assets.ts");
});

test("el service worker se registra solo en producción", () => {
  const register = read("components/ServiceWorkerRegister.tsx");
  assert.match(register, /NODE_ENV !== "production"/);
  assert.match(register, /register\("\/sw\.js"/);
});

test("solo suena una pista y los videos se silencian", () => {
  const audio = read("lib/audio.ts");
  assert.match(audio, /other\.pause\(\)/);
  assert.match(audio, /video\.muted = true/);
  assert.match(read("app/page.tsx"), /playTrack\(/);
});

test("/inicio carga solo un video de fondo", () => {
  const page = read("app/inicio/page.tsx");
  assert.equal((page.match(/className=\{`landing-background /g) || []).length, 1);
  assert.match(page, /compact !== null/);
});

// ---------- Búsqueda de música (Audius) ----------
import { execFileSync } from "node:child_process";
import { mkdtempSync, renameSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";

async function loadAudius() {
  const dir = mkdtempSync(join(tmpdir(), "audius-"));
  execFileSync("tsc", [resolve(root, "lib/audius.ts"), "--outDir", dir, "--target", "es2022", "--module", "esnext", "--skipLibCheck"], { stdio: "ignore", cwd: dir });
  renameSync(join(dir, "audius.js"), join(dir, "audius.mjs"));
  return import(join(dir, "audius.mjs"));
}

let audius = null;
try { audius = await loadAudius(); } catch { /* sin tsc disponible: se omiten las pruebas de lógica */ }

test("audius: normaliza resultados y descarta lo que no se puede reproducir", { skip: !audius }, () => {
  const tracks = audius.normalizeTracks({
    data: [
      { id: "abc", title: "Canción", duration: 185, user: { name: "Artista Uno" }, artwork: { "150x150": "https://cdn.test/a.jpg" } },
      { id: "x2", title: "Sin permiso", is_streamable: false },
      { id: "x3", title: "Sin nombre de artista", artwork: { "150x150": "http://inseguro.test/a.jpg" } },
      { title: "Sin id" },
      null,
    ],
  });
  assert.equal(tracks.length, 2);
  assert.deepEqual(tracks[0], { id: "abc", title: "Canción", artist: "Artista Uno", artwork: "https://cdn.test/a.jpg", duration: 185 });
  assert.equal(tracks[1].artist, "Artista");
  assert.equal(tracks[1].artwork, null);
  assert.deepEqual(audius.normalizeTracks({ error: "x" }), []);
  assert.deepEqual(audius.normalizeTracks(undefined), []);
});

test("audius: la clave solo se añade cuando existe y la búsqueda se codifica", { skip: !audius }, () => {
  const withoutKey = new URL(audius.buildSearchUrl("a&b=c d"));
  assert.equal(withoutKey.searchParams.get("query"), "a&b=c d");
  assert.equal(withoutKey.searchParams.get("app_name"), "amilcargit");
  assert.equal(withoutKey.searchParams.has("api_key"), false);
  assert.equal(new URL(audius.buildSearchUrl("x", "SECRETA")).searchParams.get("api_key"), "SECRETA");
  assert.match(audius.buildStreamUrl("abc"), /\/tracks\/abc\/stream\?/);
});

test("audius: valida ids, limpia la búsqueda y solo sigue redirecciones https", { skip: !audius }, () => {
  assert.equal(audius.isValidTrackId("D7KyD"), true);
  assert.equal(audius.isValidTrackId("../../etc"), false);
  assert.equal(audius.isValidTrackId(""), false);
  assert.equal(audius.cleanQuery("  hola   mundo  "), "hola mundo");
  assert.equal(audius.cleanQuery("x".repeat(200)).length, 80);
  assert.equal(audius.safeRedirectTarget("https://node.test/a.mp3")?.href, "https://node.test/a.mp3");
  assert.equal(audius.safeRedirectTarget("http://node.test/a.mp3"), null);
  assert.equal(audius.safeRedirectTarget("javascript:alert(1)"), null);
  assert.equal(audius.safeRedirectTarget(null), null);
});

test("las rutas de música mantienen la clave en el servidor", () => {
  const search = read("app/api/music/search/route.ts");
  const stream = read("app/api/music/stream/[id]/route.ts");
  assert.match(search, /process\.env\.AUDIUS_API_KEY/);
  assert.match(stream, /process\.env\.AUDIUS_API_KEY/);
  assert.match(stream, /redirect: "manual"/);
  assert.match(stream, /await params/);
  assert.match(stream, /isValidTrackId\(id\)/);
  for (const file of ["components/MusicSearch.tsx", "lib/music-queue.ts"]) assert.doesNotMatch(read(file), /AUDIUS_API_KEY/);
  assert.match(read("app/inicio/page.tsx"), /<MusicSearch \/>/);
});

test("recuperación automática si falta una pieza tras una actualización (una sola vez)", () => {
  const reg = readFileSync(resolve(process.cwd(), "components/ServiceWorkerRegister.tsx"), "utf8");
  assert.match(reg, /ChunkLoadError/);
  assert.match(reg, /amilcargit-chunk-recovery/);
  assert.match(reg, /caches\.delete/);
  assert.match(reg, /location\.reload\(\)/);
});
