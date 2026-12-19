import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

test("/inicio enlaza al canal de WhatsApp y abre en pestaña nueva de forma segura", () => {
  const page = readFileSync(resolve(process.cwd(), "app/inicio/page.tsx"), "utf8");
  assert.match(page, /https:\/\/whatsapp\.com\/channel\/0029Vb9kbI0K5cDKvcf4qq3w/);
  assert.match(page, /target="_blank" rel="noopener noreferrer"/);
});
