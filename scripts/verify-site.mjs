// Repo hygiene and security guardrails. Run with: node scripts/verify-site.mjs
import { readFileSync, existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(ROOT, p), "utf8");
const problems = [];
const fail = (m) => problems.push(m);

// 1. No inline <script> in index.html (strict CSP: script-src 'self').
const html = read("index.html");
for (const m of html.matchAll(/<script\b([^>]*)>/gi)) if (!/\bsrc\s*=/.test(m[1])) fail("index.html has an inline <script> tag");
const csp = html.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i)?.[1] || "";
if (!csp) fail("index.html has no Content-Security-Policy meta tag");
if (/script-src[^;]*'unsafe-inline'/.test(csp)) fail("CSP allows 'unsafe-inline' scripts");
if (/unsafe-eval/.test(csp)) fail("CSP allows 'unsafe-eval'");

// 2. Every target="_blank" link has rel="noopener noreferrer".
const jsFiles = [];
const walk = (d) => { for (const f of readdirSync(path.join(ROOT, d))) { const rel = path.posix.join(d, f); if (!f.endsWith(".js") && !existsSync(path.join(ROOT, rel))) continue; if (readdirSync(path.join(ROOT, d), { withFileTypes: true }).find((e) => e.name === f)?.isDirectory()) walk(rel); else if (f.endsWith(".js")) jsFiles.push(rel); } };
walk("js");
for (const f of ["index.html", ...jsFiles]) {
  const text = read(f);
  for (const m of text.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) {
    const rel = m[0].match(/\brel="([^"]*)"/)?.[1] || "";
    if (!/\bnoopener\b/.test(rel) || !/\bnoreferrer\b/.test(rel)) fail(f + ': target="_blank" without rel="noopener noreferrer": ' + m[0].slice(0, 120));
  }
}

// 3. _headers has the required security headers.
if (!existsSync(path.join(ROOT, "_headers"))) fail("_headers is missing");
else {
  const h = read("_headers");
  for (const need of ["Content-Security-Policy:", "frame-ancestors 'none'", "X-Content-Type-Options: nosniff", "X-Frame-Options: DENY", "Referrer-Policy: no-referrer", "Permissions-Policy:"]) if (!h.includes(need)) fail("_headers is missing " + need);
  const hcsp = h.match(/Content-Security-Policy:([^\n]*)/)?.[1] || "";
  if (/script-src[^;]*'unsafe-inline'/.test(hcsp) || /unsafe-eval/.test(hcsp)) fail("_headers CSP allows unsafe scripts");
}

// 4. data/courses.json structure.
try {
  const c = JSON.parse(read("data/courses.json"));
  if (!c.courses || typeof c.courses !== "object") fail("data/courses.json has no courses object");
  else for (const [code, v] of Object.entries(c.courses)) {
    if (!/^[A-Z]{2,5} \d{4}$/.test(code)) fail("courses.json: odd course code " + code);
    if (typeof v.title !== "string" || !v.title.trim()) fail("courses.json: " + code + " has no title");
    if (!(Number(v.credits) > 0)) fail("courses.json: " + code + " has invalid credits");
    if (v.prereqs && !Array.isArray(v.prereqs)) fail("courses.json: " + code + " prereqs must be an array");
  }
} catch (e) { fail("data/courses.json is not valid JSON: " + e.message); }

// 5. Versions agree: package.json, sw.js, newest CHANGELOG.md heading.
const pkgV = JSON.parse(read("package.json")).version;
const swV = read("sw.js").match(/const VERSION = "v([^"]+)"/)?.[1];
const clV = read("CHANGELOG.md").match(/^## v(\d+\.\d+\.\d+)/m)?.[1];
if (pkgV !== swV) fail("sw.js version " + swV + " != package.json " + pkgV);
if (pkgV !== clV) fail("CHANGELOG.md latest " + clV + " != package.json " + pkgV);

// 6. Service worker precaches every file it lists, and every view module.
const files = JSON.parse(read("sw.js").match(/const FILES = (\[[\s\S]*?\]);/)[1]);
for (const f of files) if (f !== "./" && !existsSync(path.join(ROOT, f))) fail("sw.js precaches missing file " + f);
for (const f of jsFiles) if (!files.includes(f)) fail("sw.js does not precache " + f);

if (problems.length) {
  console.error("verify-site: " + problems.length + " problem(s)");
  for (const p of problems) console.error(" - " + p);
  process.exit(1);
}
console.log("verify-site: OK (" + jsFiles.length + " JS files, version " + pkgV + ")");
