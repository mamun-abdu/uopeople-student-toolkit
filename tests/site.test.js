import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const exists = (p) => existsSync(new URL("../" + p, import.meta.url));

test("service worker precaches only files that exist", () => {
  const files = JSON.parse(read("sw.js").match(/const FILES = (\[[\s\S]*?\]);/)[1]);
  for (const f of files) if (f !== "./") assert.ok(exists(f), "missing " + f);
  for (const v of read("js/app.js").matchAll(/import\("\.\/(views\/[\w-]+\.js)"\)/g)) assert.ok(files.includes("js/" + v[1]), "not precached: " + v[1]);
});

test("every tool view exists and exports render", () => {
  const views = [...read("js/app.js").matchAll(/import\("\.\/(views\/[\w-]+\.js)"\)/g)].map((m) => m[1]);
  assert.ok(views.length >= 12);
  for (const v of ["views/apacheck.js", "views/lists.js"]) for (const m of read("js/" + v).matchAll(/from "\.\/([\w-]+\.js)"/g)) assert.match(read("js/views/" + m[1]), /export async function render\(/, m[1]);
  for (const v of views) assert.match(read("js/" + v), /export async function render\(/, v);
});

test("manifest and head reference real icons", () => {
  const m = JSON.parse(read("manifest.webmanifest"));
  assert.ok(m.icons.some((i) => i.purpose === "maskable"));
  for (const i of m.icons) assert.ok(exists(i.src), i.src);
  for (const h of read("index.html").matchAll(/(?:href|src)="((?:assets|css|js)\/[^"]+|favicon\.ico)"/g)) assert.ok(exists(h[1]), h[1]);
});

test("no emoji in the interface", () => {
  for (const f of ["index.html", "js/app.js", ...[...read("js/app.js").matchAll(/import\("\.\/(views\/[\w-]+\.js)"\)/g)].map((m) => "js/" + m[1]), "js/views/dashboard.js"])
    assert.doesNotMatch(read(f), /[\u{1F300}-\u{1FAFF}]/u, f);
});
