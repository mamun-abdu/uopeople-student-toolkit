// Browser checks for the open and close controls. Not part of npm test.
// Run: npm i --no-save playwright-core && CHROME=/path/to/chrome node tests/browser/controls.mjs
// Set BASE to check a deployed copy instead.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
let server, base = process.env.BASE;
if (!base) {
  server = http.createServer(async (req, res) => {
    let p = decodeURIComponent(req.url.split("?")[0]);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(ROOT, p);
    try { const body = await readFile(f); res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); res.end(body); }
    catch { res.writeHead(404); res.end(); }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = "http://127.0.0.1:" + server.address().port + "/";
}

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let passed = 0, failed = 0;

for (const [name, opts] of [["phone", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ["desktop", { viewport: { width: 1440, height: 900 } }]]) {
  const ctx = await browser.newContext({ ...opts, colorScheme: "light" });
  const p = await ctx.newPage();
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  const tap = (s) => (opts.hasTouch ? p.tap(s) : p.click(s));
  const at = (hash, text) => p.waitForFunction(([h, t]) => (location.hash || "#/") === h && document.querySelector("main h1")?.textContent.includes(t), [hash, text]);
  const pressed = (s) => p.getAttribute(s, "aria-pressed");
  const closed = () => p.waitForFunction(() => !document.querySelector("#palette").open && !history.state?.search);
  const check = async (title, fn) => {
    try { await fn(); passed++; } catch (e) { failed++; console.log("FAIL", name, title, "\n ", e.message.split("\n").slice(0, 4).join(" ")); }
  };

  await p.goto(base + "#/grades");
  await at("#/grades", "Course grade");

  await check("settings toggles", async () => {
    assert.equal(await pressed("#settingsBtn"), "false");
    await tap("#settingsBtn"); await at("#/about", "Settings");
    assert.equal(await pressed("#settingsBtn"), "true");
    await tap("#settingsBtn"); await at("#/grades", "Course grade");
    assert.equal(await pressed("#settingsBtn"), "false");
    assert.equal(await p.getAttribute('[data-nav="grades"]', "aria-current"), "page");
    await tap("#settingsBtn"); await at("#/about", "Settings");
    await p.reload(); await at("#/about", "Settings");
    await tap("[data-close-settings]"); await at("#/grades", "Course grade");
    await tap("#settingsBtn"); await at("#/about", "Settings");
    await p.goBack(); await at("#/grades", "Course grade");
    assert.equal(await pressed("#settingsBtn"), "false");
    await p.goForward(); await at("#/about", "Settings");
    assert.equal(await pressed("#settingsBtn"), "true");
  });

  await check("theme button and menu agree", async () => {
    await tap("#themeBtn");
    assert.equal(await pressed("#themeBtn"), "true");
    assert.equal(await p.inputValue("#theme"), "dark");
    await p.selectOption("#theme", "light");
    assert.equal(await pressed("#themeBtn"), "false");
  });

  await check("cancel keeps data", async () => {
    p.once("dialog", (d) => d.dismiss());
    await tap("#wipe");
    assert.equal(await p.evaluate(() => localStorage.getItem("upt:theme")), '"light"');
  });

  await check("search closes every way", async () => {
    await tap('[data-nav="deadlines"]'); await at("#/deadlines", "Calendar");
    await tap("#paletteBtn");
    assert.equal(await p.getAttribute("#paletteBtn", "aria-expanded"), "true");
    await tap("#paletteX"); await closed();
    assert.equal(await p.getAttribute("#paletteBtn", "aria-expanded"), "false");
    await tap("#paletteBtn"); await p.keyboard.press("Escape"); await closed();
    await tap("#paletteBtn");
    const b = await p.locator("#paletteBtn").boundingBox();
    const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
    await (opts.hasTouch ? p.touchscreen.tap(x, y) : p.mouse.click(x, y)); await closed();
    await tap("#paletteBtn"); await p.goBack(); await closed();
    assert.equal(await p.evaluate(() => location.hash), "#/deadlines");
    await tap("#paletteBtn"); await p.fill("#paletteInput", "cgpa");
    await tap("#opt-0"); await at("#/cgpa", "CGPA");
    await p.goBack(); await at("#/deadlines", "Calendar");
  });

  await check("old links explain themselves", async () => {
    await p.evaluate(() => { location.hash = "#/timer"; });
    await p.waitForSelector("main > .note");
    await p.evaluate(() => { location.hash = "#/lists"; });
    await at("#/check", "Check a draft");
    assert.ok(await await p.$eval("details", (d) => d.open));
  });

  await check("checklist ticks persist", async () => {
    await tap("[data-tick]"); await p.reload(); await at("#/check", "Check a draft");
    await tap("summary");
    assert.ok(await p.isChecked("[data-tick]"));
  });

  await check("course search survives Back", async () => {
    await p.evaluate(() => { location.hash = "#/courses"; });
    await p.fill("#cq", "cs22");
    await tap(".courses a"); await p.waitForFunction(() => location.hash.startsWith("#/courses/"));
    await p.goBack(); await p.waitForSelector("#cq");
    assert.equal(await p.inputValue("#cq"), "cs22");
  });

  await check("re-tapping a tab scrolls up", async () => {
    await p.evaluate(() => window.scrollTo(0, 200));
    await tap(".subnav a[aria-current]");
    assert.equal(await p.evaluate(() => window.scrollY), 0);
  });

  await check("no console errors", async () => assert.deepEqual(errors, []));

  await check("deep-linked settings closes to this week", async () => {
    const q = await ctx.newPage();
    await q.goto(base + "#/about"); await q.waitForSelector("#exp");
    await q.click("#settingsBtn"); await q.waitForSelector(".now-head");
    await q.close();
  });
  await ctx.close();
}
await browser.close();
server?.close();
console.log(passed + " passed, " + failed + " failed");
process.exitCode = failed ? 1 : 0;
