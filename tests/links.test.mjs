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
