import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const read = (path) => readFileSync(resolve(root, path), "utf8");

test("la nueva portada usa el catálogo real de proyectos", () => {
  const page = read("app/page.tsx");
  const data = read("data/projects.ts");
  assert.match(page, /projects\.map/);
  assert.match(page, /statusLabels/);
  assert.match(data, /AMILCAR-AI/);
  assert.match(data, /YuiBot-MD/);
  assert.match(data, /FamilyBot-MD1/);
});

test("se conserva el endpoint local de AMILCAR-AI", () => {
  assert.ok(existsSync(resolve(root, "app/api/chat/route.ts")));
  const route = read("app/api/chat/route.ts");
  assert.match(route, /amilcar-ai\/native/);
  assert.doesNotMatch(route, /api\.openai\.com|openrouter\.ai|anthropic\.com/);
  assert.match(read("app/page.tsx"), /fetch\("\/api\/chat"/);
});

test("se conservan los elementos básicos de Next.js y PWA", () => {
  for (const path of ["app/layout.tsx", "app/page.tsx", "app/not-found.tsx", "app/manifest.ts", "app/robots.ts", "app/sitemap.ts", "public/sw.js", "public/offline.html", "public/icon.svg"]) {
    assert.ok(existsSync(resolve(root, path)), path + " missing");
  }
});

test("la portada tiene navegación, proyectos y contacto con GitHub", () => {
  const page = read("app/page.tsx");
  assert.match(page, /id="proyectos"/);
  assert.match(page, /id="sobre-mi"/);
  assert.match(page, /id="asistente"/);
  assert.match(page, /https:\/\/github\.com\/AmilcarGit/);
});
