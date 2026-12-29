import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { formatReference } from "../js/lib/apa.js";
import { payloadToPlan, decodePlan, encodePlan } from "../js/lib/share.js";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("index.html enforces strict CSP without unsafe-inline scripts and drops Fraunces", () => {
  const html = read("index.html");
  assert.match(html, /http-equiv="Content-Security-Policy"/);
  assert.match(html, /script-src 'self'/);
  assert.doesNotMatch(html, /script-src[^;]*unsafe-inline/);
  assert.doesNotMatch(html, /unsafe-eval/);
  assert.doesNotMatch(html, /<script>[^<]/, "no inline <script> blocks");
  assert.doesNotMatch(html.toLowerCase(), /fraunces/);
  assert.doesNotMatch(read("css/styles.css").toLowerCase(), /fraunces/);
  assert.doesNotMatch(read("sw.js").toLowerCase(), /fraunces/);
});

test("all target=_blank links include rel=noopener noreferrer", () => {
  const files = [
    "index.html",
    ...readdirSync(new URL("../js", import.meta.url)).filter((f) => f.endsWith(".js")).map((f) => "js/" + f),
    ...readdirSync(new URL("../js/lib", import.meta.url)).filter((f) => f.endsWith(".js")).map((f) => "js/lib/" + f),
    ...readdirSync(new URL("../js/views", import.meta.url)).filter((f) => f.endsWith(".js")).map((f) => "js/views/" + f),
  ];
  for (const f of files) {
    const content = read(f);
    for (const m of content.matchAll(/target="_blank"[^>]{0,80}/g)) {
      assert.match(m[0], /noreferrer/, f + " missing noreferrer: " + m[0]);
    }
  }
});

test("XSS payloads are escaped in references and rejected in shared plan links", async () => {
  const { html } = formatReference("book", { authors: [{ family: '<img src=x onerror=alert(1)>', given: "A" }], year: "2020", title: "<script>alert(1)</script>", publisher: "P" });
  assert.doesNotMatch(html, /<(img|script)/i);
  assert.match(html, /&lt;img/);

  assert.throws(() => payloadToPlan({ v: 1, p: '<img src=x>', s: {} }));
  const clean = payloadToPlan({
    v: 1,
    p: "bs-cs",
    s: { d: ["CS 1101", "__proto__", "<script>", "constructor"] },
    n: 2,
    b: "2, <script>",
    a: { year: 2026, term: 3 },
  });
  assert.deepEqual(Object.keys(clean.statuses), ["CS 1101"]);
  assert.equal(clean.breaks, "2, ");
  assert.deepEqual(clean.start, { year: 2026, term: 3 });

  // Oversized encoded plan link is rejected
  await assert.rejects(() => decodePlan("A".repeat(9000)));

  // Valid round-trip still works
  const tok = await encodePlan({ programId: "bs-cs", statuses: { "CS 1101": "done" }, perTerm: 2, breaks: "", start: { year: 2026, term: 3 } });
  const dec = await decodePlan(tok);
  assert.equal(dec.programId, "bs-cs");
  assert.equal(dec.statuses["CS 1101"], "done");
});
