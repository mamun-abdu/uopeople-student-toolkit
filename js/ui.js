export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

let toastTimer;
export function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
}

export async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast("Copied"); }
  catch { const ta = document.createElement("textarea"); ta.value = text; document.body.append(ta); ta.select(); document.execCommand("copy"); ta.remove(); toast("Copied"); }
}

/** Copy rich text (keeps italics) with a plain-text fallback. */
export async function copyRich(html, text) {
  try {
    if (window.ClipboardItem) {
      await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([text], { type: "text/plain" }) })]);
      toast("Copied with formatting"); return;
    }
  } catch {}
  return copy(text);
}

export function download(name, content, type = "text/plain") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name; document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/** Round a requirement UP so "you need X" is never an underestimate (81.75 -> 81.8). */
export const fmtUp = (n, d = 2) => (n === null || n === undefined || isNaN(n) ? "–" : (Math.ceil(n * 10 ** d - 1e-9) / 10 ** d).toFixed(d));
export const fmt = (n, d = 2) => (n === null || n === undefined || isNaN(n) ? "–" : Number(n).toFixed(d));
export const seg = (name, options, value) => '<div class="seg" role="group" data-seg="' + esc(name) + '">' + options.map(([v, l]) => '<button type="button" data-v="' + esc(v) + '" aria-pressed="' + (String(v) === String(value)) + '">' + esc(l) + "</button>").join("") + "</div>";

let dataCache = null;
export async function loadData() {
  if (dataCache) return dataCache;
  const names = ["courses", "general-education", "programs", "fees", "calendar", "grading", "transfer"];
  const all = await Promise.all(names.map((n) => fetch("data/" + n + ".json").then((r) => r.json())));
  const [courses, genEd, programs, fees, calendar, grading, transfer] = all;
  dataCache = { courses, genEd, programs, fees, calendar, grading, transfer };
  return dataCache;
}

/** Small "source" line for data-backed numbers. */
export const sourceNote = (d, label = "Source") => '<p class="small muted">' + label + ': <a href="' + esc(d.source || (d.sources || [])[0]) + '" target="_blank" rel="noopener noreferrer">UoPeople official document</a> · verified ' + esc(d.lastVerified) + ' · <a href="#/about">About the data</a></p>';
