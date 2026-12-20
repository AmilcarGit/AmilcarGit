import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const read = (path) => readFileSync(resolve(root, path), "utf8");

test("el catálogo de proyectos conserva los proyectos principales", () => {
  const data = read("data/projects.ts");
  for (const name of ["AMILCAR-AI", "AmilcarTools", "YuiBot-MD", "S7-Bot-OFC", "YuiBoost", "FamilyBot-MD1"]) assert.match(data, new RegExp(name));
});

test("se conserva el endpoint local de AMILCAR-AI sin proveedores externos de IA", () => {
  assert.ok(existsSync(resolve(root, "app/api/chat/route.ts")));
  const route = read("app/api/chat/route.ts");
  assert.match(route, /amilcar-ai\/native/);
  assert.doesNotMatch(route, /api\.openai\.com|openrouter\.ai|anthropic\.com/);
});

test("existen los archivos básicos de Next.js y PWA", () => {
  for (const path of ["app/layout.tsx", "app/page.tsx", "app/inicio/page.tsx", "app/not-found.tsx", "app/manifest.ts", "app/robots.ts", "app/sitemap.ts", "app/icon.svg", "public/sw.js", "public/offline.html"]) {
    assert.ok(existsSync(resolve(root, path)), path + " falta");
  }
});

test("rendimiento: fuentes sin @import, piezas pesadas con carga diferida y video de fondo con ahorro de datos", () => {
  assert.doesNotMatch(read("app/globals.css"), /@import/);
  const layout = read("app/layout.tsx");
  assert.match(layout, /rel="preconnect" href="https:\/\/fonts\.googleapis\.com"/);
  assert.match(layout, /fonts\.googleapis\.com\/css2\?family=DM\+Mono/);
  const page = read("app/inicio/page.tsx");
  for (const name of ["MusicSearch", "ProjectDetail", "QrCard"]) assert.match(page, new RegExp(`const ${name} = dynamic\\(`));
  assert.match(page, /import\("@\/components\/ProjectDetail"\)/); // se precarga en segundo plano para el modo sin conexión
  assert.match(page, /saveData/);
  assert.match(page, /effectiveType/);
});

test("la carpeta site/ se conserva: otro proyecto de Vercel (amilcargit) la usa como Root Directory", () => {
  assert.ok(existsSync(resolve(root, "site")));
});
