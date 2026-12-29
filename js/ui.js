export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const $ = (sel, root = document) => root.querySelector(sel);

let toastTimer;
export function hideToast() { clearTimeout(toastTimer); document.getElementById("toast").classList.remove("show"); }
export function toast(msg, ms = 2600) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(hideToast, ms);
}

export async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast("Copied"); }
  catch { const prev = document.activeElement, ta = document.createElement("textarea"); ta.value = text; ta.readOnly = true; ta.style.cssText = "position:fixed;left:0;top:0;opacity:0"; document.body.append(ta); ta.select(); let ok = false; try { ok = document.execCommand("copy"); } catch {} ta.remove(); prev?.focus?.({ preventScroll: true }); toast(ok ? "Copied" : "Couldn't copy. Select the text and copy it yourself.", ok ? 2600 : 4000); }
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
  a.download = name; a.hidden = true; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

/** Redraw a view without losing keyboard focus, so Tab keeps moving through a form. */
const focusKey = (el, n) => {
  if (!n || n === el || !el.contains(n)) return "";
  if (n.id) return "#" + CSS.escape(n.id);
  const own = [...n.attributes].filter((x) => x.name.startsWith("data-")).map((x) => "[" + x.name + '="' + CSS.escape(x.value) + '"]').join("");
  return own;
};
export function redraw(el, draw) {
  const sel = focusKey(el, document.activeElement);
  draw();
  const next = sel && el.querySelector(sel);
  if (next) next.focus({ preventScroll: true });
}
let pressing = false;
if (typeof document !== "undefined") {
  document.addEventListener("pointerdown", () => { pressing = true; }, true);
  for (const t of ["pointerup", "pointercancel"]) document.addEventListener(t, () => { pressing = false; }, true);
}
/** Redraw after a form change: wait until focus has moved and any click has landed. */
export function redrawSoon(el, draw) {
  const go = () => setTimeout(() => redraw(el, draw), 0);
  if (!pressing) return go();
  const done = () => { document.removeEventListener("pointerup", done); document.removeEventListener("pointercancel", done); go(); };
  document.addEventListener("pointerup", done);
  document.addEventListener("pointercancel", done);
}

/** Round a requirement UP so "you need X" is never an underestimate (81.75 -> 81.8). */
export const fmtUp = (n, d = 2) => (n === null || n === undefined || isNaN(n) ? "–" : (Math.ceil(n * 10 ** d - 1e-9) / 10 ** d).toFixed(d));
export const fmt = (n, d = 2) => (n === null || n === undefined || isNaN(n) ? "–" : Number(n).toFixed(d));

const cache = {};
/** Fetch one data file. A failed request isn't cached, so the next visit retries. */
export function loadFile(name) {
  cache[name] ||= fetch("data/" + name + ".json").then((r) => { if (!r.ok) throw new Error("Couldn't load " + name + " data"); return r.json(); }).catch((e) => { delete cache[name]; throw e; });
  return cache[name];
}
export async function loadData() {
  const [courses, genEd, programs, fees, calendar, grading, transfer] = await Promise.all(["courses", "general-education", "programs", "fees", "calendar", "grading", "transfer"].map(loadFile));
  return { courses, genEd, programs, fees, calendar, grading, transfer };
}

/** One date format for everyone, so a page doesn't mix 31/12 and Dec 31. */
export const fmtDay = (iso, opts = { month: "short", day: "numeric" }) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...opts }).format(new Date(iso + "T00:00:00Z"));
export const fmtTime = (ms, timeZone, opts = { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) => new Intl.DateTimeFormat("en-US", { timeZone, ...opts }).format(ms);
export function userZone(saved) {
  const local = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  try { new Intl.DateTimeFormat("en-US", { timeZone: saved || local }); return saved || local; } catch { return local; }
}
export const plural = (n, word, many = word + "s") => n + " " + (n === 1 ? word : many);

/** A folded list of reminders. Ticks are saved under "checklists" with the given prefix. */
export function checklist(store, id, title, items, open = false) {
  const read = () => { const s = store.get("checklists", {}); return s && typeof s === "object" && !Array.isArray(s) ? s : {}; };
  const d = document.createElement("details");
  d.open = open; d.dataset.list = id;
  d.innerHTML = '<summary>' + esc(title) + ' <span class="muted num"></span></summary>' + items.map((t, i) => '<label class="check"><input type="checkbox" data-tick="' + id + ":" + i + '"><span>' + esc(t) + "</span></label>").join("") + '<button class="btn small" type="button">Clear ticks</button>';
  const boxes = [...d.querySelectorAll("input")], count = d.querySelector("summary .muted"), clear = d.querySelector("button");
  const sync = (s) => {
    let n = 0;
    for (const b of boxes) { b.checked = !!s[b.dataset.tick]; b.parentElement.classList.toggle("done", b.checked); if (b.checked) n++; }
    count.textContent = n ? n + " of " + items.length : ""; clear.hidden = !n;
  };
  d.addEventListener("change", (e) => { e.stopPropagation(); const s = read(); if (e.target.checked) s[e.target.dataset.tick] = true; else delete s[e.target.dataset.tick]; store.set("checklists", s); sync(s); });
  d.addEventListener("input", (e) => e.stopPropagation());
  clear.addEventListener("click", (e) => { e.stopPropagation(); const s = read(); for (const b of boxes) delete s[b.dataset.tick]; store.set("checklists", s); sync(s); boxes[0].focus(); });
  sync(read());
  return d;
}

/** Small "source" line for data-backed numbers. */
export const sourceNote = (d, label = "Source") => '<p class="small muted source">' + label + ': <a href="' + esc(d.source || (d.sources || [])[0]) + '" target="_blank" rel="noopener noreferrer">UoPeople catalog</a>, checked ' + esc(fmtDay(d.lastVerified, { month: "short", day: "numeric", year: "numeric" })) + '.</p>';
