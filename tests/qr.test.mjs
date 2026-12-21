import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

// Transpila lib/qr.ts con tsc (si no está instalado, el test se omite).
function loadQr() {
  const dir = mkdtempSync(join(tmpdir(), "qr-"));
  writeFileSync(join(dir, "qr.ts"), readFileSync(resolve(process.cwd(), "lib/qr.ts"), "utf8"));
  const run = spawnSync("tsc", ["--target", "es2020", "--module", "es2020", "--lib", "es2020,dom", "--strict", "--outDir", dir, join(dir, "qr.ts")], { cwd: dir, encoding: "utf8" });
  if (run.error || run.status !== 0) return { skip: run.error ? "tsc no disponible" : run.stdout };
  writeFileSync(join(dir, "package.json"), '{"type":"module"}');
  return { dir, url: pathToFileURL(join(dir, "qr.js")).href };
}

const loaded = loadQr();

test("el QR tiene el tamaño y los tres cuadros de esquina correctos", { skip: loaded.skip }, async () => {
  const { qrMatrix } = await import(loaded.url);
  const m = qrMatrix("https://amilcargit-web.vercel.app");
  assert.equal(m.length, 29); // versión 3
  for (const [r, c] of [[0, 0], [0, 22], [22, 0]]) {
    assert.ok(m[r][c] && m[r + 6][c + 6] && m[r + 3][c + 3] && !m[r + 1][c + 1]);
  }
  assert.throws(() => qrMatrix("x".repeat(107)));
});

test("un lector de QR real (OpenCV) decodifica el código generado", { skip: loaded.skip }, async () => {
  const { qrMatrix } = await import(loaded.url);
  const text = "https://amilcargit-web.vercel.app";
  const probe = spawnSync("python3", ["-c", "import cv2,numpy"], { encoding: "utf8" });
  if (probe.status !== 0) return; // sin OpenCV no se puede decodificar aquí
  const script = `
import sys,json,numpy as np,cv2
m=np.array(json.loads(sys.stdin.read()),dtype=np.uint8)
img=np.pad(np.where(m==1,0,255).astype(np.uint8),4,constant_values=255)
img=cv2.resize(img,None,fx=10,fy=10,interpolation=cv2.INTER_NEAREST)
print(cv2.QRCodeDetector().detectAndDecode(img)[0])`;
  const run = spawnSync("python3", ["-I", "-c", script], { input: JSON.stringify(qrMatrix(text)), encoding: "utf8" });
  assert.equal(run.stdout.trim(), text);
});

test("la sección Sobre mí y el QR están en /inicio con las redes y sin datos inventados", () => {
  const page = readFileSync(resolve(process.cwd(), "app/inicio/page.tsx"), "utf8");
  assert.match(page, /<AboutSection links=\{directLinks\}/);
  assert.match(page, /<QrCard \/>/);
  const qr = readFileSync(resolve(process.cwd(), "components/QrCard.tsx"), "utf8");
  assert.match(qr, /https:\/\/amilcargit-web\.vercel\.app/);
  assert.match(qr, /fill="#07091a"/); // módulos oscuros sobre blanco para que cualquier cámara lo lea
  const about = readFileSync(resolve(process.cwd(), "components/AboutSection.tsx"), "utf8");
  assert.match(about, /rel="noopener noreferrer"/);
});

test("SEO: sitemap y robots usan el dominio real y solo páginas que existen", () => {
  const sitemap = readFileSync(resolve(process.cwd(), "app/sitemap.ts"), "utf8");
  const robots = readFileSync(resolve(process.cwd(), "app/robots.ts"), "utf8");
  const site = readFileSync(resolve(process.cwd(), "lib/site.ts"), "utf8");
  assert.match(site, /https:\/\/amilcargit-web\.vercel\.app/);
  assert.match(sitemap, /\/inicio/);
  assert.doesNotMatch(sitemap + robots, /amilcargit\.vercel\.app|\/chat|\/laboratorio/);
  assert.match(robots, /sitemap\.xml/);
  const layout = readFileSync(resolve(process.cwd(), "app/layout.tsx"), "utf8");
  assert.match(layout, /application\/ld\+json/);
  assert.match(layout, /GOOGLE_SITE_VERIFICATION/);
});

test("bienvenida: ENTRAR llamativo, saludo en el reloj y frase del día estable", () => {
  const page = readFileSync(resolve(process.cwd(), "app/page.tsx"), "utf8");
  assert.match(page, /<DailyPhrase \/>/);
  assert.match(page, /welcome-cta-glow/);
  const clock = readFileSync(resolve(process.cwd(), "components/AnimatedClock.tsx"), "utf8");
  assert.match(clock, /greetingFor/);
  assert.match(clock, /clock-greeting/);
  const phrases = readFileSync(resolve(process.cwd(), "data/phrases.ts"), "utf8");
  assert.match(phrases, /America\/Lima/);
});

test("galería de fondos: solo videos propios, carga solo lo visible y no pasa por el modo sin conexión", () => {
  const data = readFileSync(resolve(process.cwd(), "data/wallpapers.ts"), "utf8");
  const urls = data.match(/https:\/\/[^"]+\.mp4/g) ?? [];
  assert.ok(urls.length >= 4);
  assert.ok(urls.every((url) => url.startsWith("https://files.catbox.moe/")));
  const gallery = readFileSync(resolve(process.cwd(), "components/WallpaperGallery.tsx"), "utf8");
  assert.match(gallery, /IntersectionObserver/);
  assert.match(gallery, /\{visible && \(/);
  assert.match(readFileSync(resolve(process.cwd(), "components/MenuDrawer.tsx"), "utf8"), /<WallpaperGallery \/>/);
});

test("menú de 3 rayitas: botón en el encabezado, panel dentro de la página (debajo del círculo de música) y fondos fuera de la página principal", () => {
  const page = readFileSync(resolve(process.cwd(), "app/inicio/page.tsx"), "utf8");
  const css = readFileSync(resolve(process.cwd(), "app/globals.css"), "utf8");
  assert.match(page, /className="menu-button"/);
  assert.match(page, /<MenuDrawer /);
  assert.doesNotMatch(page, /<WallpaperGallery/); // ya no está suelta en la página principal
  assert.match(css, /\.menu-layer\{[^}]*z-index:27/);
  assert.match(css, /\.wall-overlay\{[^}]*z-index:27/);
  const drawer = readFileSync(resolve(process.cwd(), "components/MenuDrawer.tsx"), "utf8");
  assert.match(drawer, /<WallpaperGallery \/>/);
  assert.doesNotMatch(drawer, /createPortal/);
  assert.match(readFileSync(resolve(process.cwd(), "lib/use-back-close.ts"), "utf8"), /popstate/);
});

test("el chat de Yui guarda la conversación, se puede detener, usa voz y comparte sin insertar HTML", () => {
  const panel = readFileSync(new URL("../components/ChatPanel.tsx", import.meta.url), "utf8");
  const route = readFileSync(new URL("../app/api/ai/route.ts", import.meta.url), "utf8");
  assert.doesNotMatch(panel, /dangerouslySetInnerHTML/);
  assert.doesNotMatch(panel, /zorvyn/i);
  for (const piece of ["STORAGE_KEY", "localStorage", "AbortController", "SpeechRecognition", "speechSynthesis", "navigator.share", "whatsappUrl", "conversacion-yui.txt", "REGENERAR", "EDITAR", "highlight(", "chat-table", "followUps("]) {
    assert.ok(panel.includes(piece), `falta ${piece} en ChatPanel`);
  }
  assert.match(panel, /rel="noopener noreferrer"/);
  assert.match(route, /isModeId\(body\.mode\)/);
});

test("Spotify está en el menú, usa el reproductor oficial y no hay rutas de descarga", () => {
  const panel = readFileSync(new URL("../components/SpotifyPanel.tsx", import.meta.url), "utf8");
  const route = readFileSync(new URL("../app/api/spotify/route.ts", import.meta.url), "utf8");
  const menu = readFileSync(new URL("../components/MenuDrawer.tsx", import.meta.url), "utf8");
  assert.match(menu, /SpotifyPanel/);
  assert.match(menu, /"spotify"/);
  assert.match(panel, /embedUrl\(/);
  assert.match(panel, /rel="noopener noreferrer"/);
  assert.doesNotMatch(panel + route, /dangerouslySetInnerHTML|download|\.mp3/i);
  assert.doesNotMatch(panel, /zorvyn/i); // el navegador nunca habla con el servicio de terceros
  assert.match(route, /spotify-search/);
  assert.match(route, /createRateLimiter/);
});

test("el círculo de música permite buscar en Spotify (solo escuchar)", () => {
  const search = readFileSync(new URL("../components/MusicSearch.tsx", import.meta.url), "utf8");
  const mini = readFileSync(new URL("../components/SpotifyMini.tsx", import.meta.url), "utf8");
  assert.match(search, /SpotifyMini/);
  assert.match(search, /SPOTIFY/);
  assert.match(search, /fetch\(`\/api\/music\/search/); // el buscador de la página sigue igual
  assert.match(mini, /embedUrl\(/);
  assert.match(mini, /\/api\/spotify\?q=/);
  assert.doesNotMatch(mini, /dangerouslySetInnerHTML|download|zorvyn/i);
});

test("Spotify y YouTube pausan la música de la página y solo usan reproductores oficiales", () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
  for (const f of ["components/SpotifyMini.tsx", "components/SpotifyPanel.tsx", "components/YoutubeMini.tsx"]) {
    const code = read(f);
    assert.match(code, /pausePageAudio/, `${f} debe pausar la música de la página`);
    assert.match(code, /onPageAudioPlay/, `${f} debe quitarse si vuelve a sonar la página`);
  }
  assert.match(read("components/MusicSearch.tsx"), /YoutubeMini/);
  assert.match(read("app/api/yt/route.ts"), /\/yts\?q=/);
  assert.doesNotMatch(read("components/YoutubeMini.tsx") + read("app/api/yt/route.ts"), /dangerouslySetInnerHTML|download|api\/youtube|\.mp[34]|ytdl/i);
});

test("al cerrar el círculo de música el panel sigue montado para no cortar Spotify/YouTube", () => {
  const page = readFileSync(new URL("../app/inicio/page.tsx", import.meta.url), "utf8");
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(page, /musicOpen \|\| musicMounted/);
  assert.match(page, /music-panel-hidden/);
  assert.match(css, /\.music-panel-hidden\{[^}]*visibility:hidden/);
  assert.doesNotMatch(css.match(/\.music-panel-hidden\{[^}]*\}/)[0], /display:none/);
});

test("hay guía para iniciar sesión en Spotify y YouTube tiene su pestaña en el menú", () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
  assert.match(read("components/SpotifyHelp.tsx"), /Iniciar sesión/);
  assert.match(read("components/SpotifyHelp.tsx"), /nunca se pide tu contraseña/);
  assert.match(read("components/SpotifyMini.tsx"), /<SpotifyHelp \/>/);
  assert.match(read("components/SpotifyPanel.tsx"), /<SpotifyHelp \/>/);
  assert.match(read("components/MenuDrawer.tsx"), /YoutubePanel/);
  assert.match(read("app/inicio/page.tsx"), /onOpenYoutube/);
});

test("Jamendo: la clave solo vive en el servidor y la pestaña está en el círculo de música", () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
  const route = read("app/api/jamendo/route.ts");
  assert.match(route, /process\.env\.JAMENDO_CLIENT_ID/);
  assert.doesNotMatch(read("components/JamendoMini.tsx") + read("lib/jamendo.ts"), /[0-9a-f]{32}|JAMENDO_CLIENT_ID/);
  assert.match(read("components/MusicSearch.tsx"), /JamendoMini/);
  assert.match(read("components/JamendoMini.tsx"), /\/api\/jamendo\?q=/);
});

test("Jamendo: un error dentro del JSON (clave inválida) no se muestra como 'sin resultados'", () => {
  const route = readFileSync(new URL("../app/api/jamendo/route.ts", import.meta.url), "utf8");
  assert.match(route, /status === "failed"/);
});

test("sin internet: se guardan todas las piezas diferidas y un fallo de red no borra lo guardado", () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
  const page = read("app/inicio/page.tsx");
  for (const name of ["ProjectDetail", "MusicSearch", "MenuDrawer", "QrCard", "SpotifyMini", "YoutubeMini", "JamendoMini"]) {
    assert.match(page, new RegExp(`void import\\("@/components/${name}"\\)`), `falta precargar ${name}`);
  }
  assert.match(read("components/ServiceWorkerRegister.tsx"), /if \(!navigator\.onLine\) return;/);
});

test("Spotify y YouTube muestran 'lo más buscado' y se quitan al escribir", () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
  assert.match(read("data/trending.ts"), /TRENDING_CHIPS/);
  for (const f of ["components/SpotifyMini.tsx", "components/SpotifyPanel.tsx", "components/YoutubeMini.tsx"]) {
    const code = read(f);
    assert.match(code, /TRENDING_CHIPS/, f);
    assert.match(code, /const trendingOn = !query\.trim\(\)/, f); // desaparece en cuanto hay texto
    assert.match(code, /LO MÁS BUSCADO/, f);
    assert.equal((code.match(/\{chips\}/g) || []).length, 1, `${f} no debe repetir los botones`);
  }
});

test("la portada para compartir usa la imagen nueva en Open Graph y Twitter", () => {
  const layout = readFileSync(new URL("../app/layout.tsx", import.meta.url), "utf8");
  assert.equal((layout.match(/files\.catbox\.moe\/j5b33v\.png/g) || []).length, 2);
  assert.doesNotMatch(layout, /kfdaqd/);
});
