import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const page = readFileSync(resolve(process.cwd(), "app/inicio/page.tsx"), "utf8");

test("/inicio enlaza a WhatsApp, TikTok y GitHub", () => {
  assert.match(page, /https:\/\/whatsapp\.com\/channel\/0029Vb9kbI0K5cDKvcf4qq3w/);
  assert.match(page, /https:\/\/www\.tiktok\.com\/@amilkargit1"/);
  assert.match(page, /https:\/\/github\.com\/AmilcarGit"/);
});

test("los enlaces externos abren en pestaña nueva de forma segura", () => {
  assert.match(page, /target="_blank"/);
  assert.match(page, /rel="noopener noreferrer"/);
});

test("el botón de compartir usa el menú del celular y WhatsApp como respaldo", () => {
  const share = readFileSync(resolve(process.cwd(), "components/ShareButton.tsx"), "utf8");
  assert.match(share, /navigator\.share\(/);
  assert.match(share, /https:\/\/wa\.me\/\?text=/);
  assert.match(share, /AbortError/);
  assert.match(page, /<ShareButton/);
});

test("los avisos de conexión tienen los dos mensajes y están en el layout", () => {
  const toast = readFileSync(resolve(process.cwd(), "components/ConnectionToast.tsx"), "utf8");
  assert.match(toast, /Sin conexión, pero sigues viendo la página/);
  assert.match(toast, /Ya estás de vuelta/);
  assert.match(toast, /addEventListener\("offline"/);
  assert.match(toast, /addEventListener\("online"/);
  assert.match(readFileSync(resolve(process.cwd(), "app/layout.tsx"), "utf8"), /<ConnectionToast \/>/);
});

test("el volumen usa el video de efecto como barra de relleno", () => {
  assert.match(page, /music-volume-fill/);
  assert.match(page, /"--vol"/);
  assert.equal((page.match(/8mkz9x\.mp4/g) || []).length, 2);
});

test("el círculo de música se puede arrastrar y recuerda su posición", () => {
  const hook = readFileSync(resolve(process.cwd(), "lib/use-draggable-dock.ts"), "utf8");
  assert.match(hook, /setPointerCapture/);
  assert.match(hook, /localStorage\.setItem\(STORAGE_KEY/);
  assert.match(hook, /suppressClick/);
  assert.match(page, /useDraggableDock\(/);
  assert.match(page, /\{\.\.\.handlers\}/);
  const css = readFileSync(resolve(process.cwd(), "app/globals.css"), "utf8");
  assert.match(css, /touch-action:none/);
});

test("/inicio muestra la tarjeta animada de YuiBot-MD con el video de fondo", () => {
  assert.match(page, /slug === "yuibot-md"/);
  assert.match(page, /https:\/\/files\.catbox\.moe\/68qtbw\.mp4/);
  assert.match(page, /id="proyectos"/);
  const card = readFileSync(resolve(process.cwd(), "components/ProjectCard.tsx"), "utf8");
  assert.match(card, /IntersectionObserver/);
  assert.match(card, /rel="noopener noreferrer"/);
  assert.match(readFileSync(resolve(process.cwd(), "data/projects.ts"), "utf8"), /https:\/\/github\.com\/AmilcarGit\/YuiBot-MD/);
});

test("el fondo de /inicio queda fijo a la pantalla y no se estira con la página", () => {
  const css = readFileSync(resolve(process.cwd(), "app/globals.css"), "utf8");
  assert.match(css, /\.landing-background,\.landing-overlay,\.landing-noise\{position:fixed/);
});

test("vista de detalle de YuiBot: fondo propio, no toca el audio y queda debajo del círculo de música", () => {
  const detail = readFileSync(resolve(process.cwd(), "components/ProjectDetail.tsx"), "utf8");
  const page = readFileSync(resolve(process.cwd(), "app/inicio/page.tsx"), "utf8");
  const css = readFileSync(resolve(process.cwd(), "app/globals.css"), "utf8");
  assert.match(page, /files\.catbox\.moe\/njy2zl\.mp4/);
  assert.match(page, /<ProjectDetail/);
  assert.doesNotMatch(detail, /playTrack|getWelcomeAudio|lib\/audio|getElementById|\.pause\(/);
  assert.match(css, /\.yd\{[^}]*z-index:25/);
  const guide = readFileSync(resolve(process.cwd(), "data/yuibot-guide.ts"), "utf8");
  for (const cmd of ["play", "serbot", "gacha", "kick"]) assert.ok(guide.includes(`"${cmd}"`), cmd);
  assert.match(guide, /git clone https:\/\/github\.com\/AmilcarGit\/YuiBot-MD/);
});

test("efecto de chispas al tocar: no bloquea toques, queda debajo del círculo de música y respeta reduced-motion", () => {
  const sparks = readFileSync(resolve(process.cwd(), "components/TouchSparks.tsx"), "utf8");
  const css = readFileSync(resolve(process.cwd(), "app/globals.css"), "utf8");
  assert.match(page, /<TouchSparks \/>/);
  assert.match(sparks, /prefers-reduced-motion: reduce/);
  assert.match(sparks, /cancelAnimationFrame/);
  assert.match(sparks, /removeEventListener\("pointerdown"/);
  assert.match(css, /\.touch-sparks\{[^}]*z-index:2[0-9][^}]*pointer-events:none/);
});
