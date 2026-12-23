import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { checkApa } from "../js/lib/apa.js";
import { store } from "../js/store.js";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const exists = (p) => existsSync(new URL("../" + p, import.meta.url));

test("APA checker: detects secondary source (as cited in) and verifies secondary reference", () => {
  const ref = "Smith, J. (2020). Modern psychology. Academic Press.";
  const body = "Early work explored this concept (Freud, 1923, as cited in Smith, 2020).";
  const issues = checkApa(body, ref);
  assert.ok(issues.some((i) => i.rule === "secondary-source" && i.level === "info"));
  assert.ok(!issues.some((i) => i.rule === "missing-reference"), "should not flag primary author as missing");
  assert.ok(!issues.some((i) => i.rule === "uncited"), "secondary source should count as cited");
});

test("APA checker: flags missing secondary reference and wrongly listed primary reference", () => {
  const refs = "Freud, S. (1923). The ego and the id. Hogarth Press.\nLee, K. (2021). Other book. Press.";
  const body = "Freud (as cited in Smith, 2020) argued this point.";
  const issues = checkApa(body, refs);
  assert.ok(issues.some((i) => i.rule === "secondary-source" && i.level === "error" && /Smith, 2020/.test(i.message)));
  assert.ok(issues.some((i) => i.rule === "secondary-source" && i.level === "warn" && /Freud/.test(i.message)));
});

test("store.importAll validates input and rejects prototype pollution keys", () => {
  const mem = new Map();
  globalThis.localStorage = {
    get length() { return mem.size; },
    key: (i) => [...mem.keys()][i] ?? null,
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };
  assert.throws(() => store.importAll(null), TypeError);
  assert.throws(() => store.importAll(["bad"]), TypeError);
  const payload = JSON.parse('{"theme":"dark","__proto__":{"polluted":true},"bad key!":1,"program":"bs-cs"}');
  const res = store.importAll(payload);
  assert.equal(res.imported, 2);
  assert.equal(res.skipped, 2);
  assert.equal(store.get("theme", ""), "dark");
  assert.equal(store.get("program", ""), "bs-cs");
  assert.equal(mem.has("upt:__proto__"), false);
  delete globalThis.localStorage;
});

test("release hygiene: package.json, sw.js versions match and SECURITY.md exists", () => {
  const pkg = JSON.parse(read("package.json"));
  const swVer = read("sw.js").match(/const VERSION = "v([^"]+)"/)?.[1];
  assert.equal(pkg.version, swVer, "package.json and sw.js versions should match");
  assert.ok(exists("SECURITY.md"), "SECURITY.md should exist");
  assert.ok(exists("LICENSE"), "LICENSE should exist");
  assert.ok(exists("CONTRIBUTING.md"), "CONTRIBUTING.md should exist");
  assert.ok(exists("CODE_OF_CONDUCT.md"), "CODE_OF_CONDUCT.md should exist");
  assert.match(read("index.html"), /name="referrer" content="no-referrer"/);
});
