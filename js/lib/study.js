// Pure helpers for the Study Timer and Notes. No DOM, so they can be unit tested.

const escHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function inline(s) {
  // s is already HTML-escaped
  return s
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/(^|\s)#([\p{L}\p{N}_-]+)/gu, '$1<span class="tag">#$2</span>');
}

/** Minimal, safe Markdown: headings, bold, italic, code, links, bullet and numbered lists, quotes. */
export function mdToHtml(md) {
  const lines = escHtml(md || "").split(/\r?\n/);
  let out = "", list = null;
  const close = () => { if (list) { out += "</" + list + ">"; list = null; } };
  for (const raw of lines) {
    const l = raw.trimEnd();
    let m;
    if ((m = l.match(/^(#{1,3})\s+(.*)$/))) { close(); const n = m[1].length + 2; out += "<h" + n + ">" + inline(m[2]) + "</h" + n + ">"; }
    else if ((m = l.match(/^\s*[-*]\s+(.*)$/))) { if (list !== "ul") { close(); out += "<ul>"; list = "ul"; } out += "<li>" + inline(m[1]) + "</li>"; }
    else if ((m = l.match(/^\s*\d+[.)]\s+(.*)$/))) { if (list !== "ol") { close(); out += "<ol>"; list = "ol"; } out += "<li>" + inline(m[1]) + "</li>"; }
    else if ((m = l.match(/^&gt;\s?(.*)$/))) { close(); out += "<blockquote>" + inline(m[1]) + "</blockquote>"; }
    else if (!l.trim()) close();
    else { close(); out += "<p>" + inline(l) + "</p>"; }
  }
  close();
  return out;
}

/** Hashtags in a note, lower-cased and unique. Headings ("# Title") are not tags. */
export function extractTags(text) {
  const set = new Set();
  for (const m of String(text || "").matchAll(/(^|\s)#([\p{L}\p{N}_-]+)/gu)) set.add(m[2].toLowerCase());
  return [...set];
}

/** Search notes {courses:[name], data:{"course:unit": text}}; returns matches with a short excerpt. */
export function searchNotes(st, query, tag) {
  const q = String(query || "").trim().toLowerCase();
  const res = [];
  for (const [k, text] of Object.entries(st.data || {})) {
    if (!text || !text.trim()) continue;
    const [ci, unit] = k.split(":").map(Number);
    if (tag && !extractTags(text).includes(tag)) continue;
    const course = st.courses[ci] ?? "";
    const hay = (course + "\n" + text).toLowerCase();
    if (q && !hay.includes(q)) continue;
    const i = q ? text.toLowerCase().indexOf(q) : 0;
    const from = Math.max(0, i - 40);
    res.push({ key: k, course: ci, unit, excerpt: (from ? "…" : "") + text.slice(from, from + 120).replace(/\s+/g, " ").trim() });
  }
  return res.sort((a, b) => a.course - b.course || a.unit - b.unit);
}

/** Export notes as Markdown or plain text. */
export function exportNotes(st, format = "md") {
  const md = format === "md";
  let out = md ? "# Reading notes\n" : "READING NOTES\n";
  st.courses.forEach((c, ci) => {
    const units = Object.keys(st.data || {}).filter((k) => k.startsWith(ci + ":") && st.data[k].trim()).map((k) => +k.split(":")[1]).sort((a, b) => a - b);
    if (!units.length) return;
    out += md ? "\n## " + c + "\n" : "\n" + c.toUpperCase() + "\n" + "=".repeat(c.length) + "\n";
    for (const u of units) out += (md ? "\n### Unit " + u + "\n\n" : "\nUnit " + u + "\n\n") + st.data[ci + ":" + u].trim() + "\n";
  });
  return out;
}

function dayKey(t) { const d = new Date(t); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }

/** Totals of focus minutes: today, the last 7 days, per course this week, and per day for the last 7 days. */
export function sessionTotals(sessions, now = Date.now()) {
  const today = dayKey(now);
  const start = new Date(now); start.setHours(0, 0, 0, 0); const weekFrom = start.getTime() - 6 * 864e5;
  let todayMin = 0, weekMin = 0; const byCourse = {}; const days = [];
  for (let i = 6; i >= 0; i--) { const t = start.getTime() - i * 864e5; days.push({ key: dayKey(t), t, min: 0 }); }
  for (const s of sessions || []) {
    if (dayKey(s.t) === today) todayMin += s.min;
    if (s.t >= weekFrom && s.t <= now + 864e5) {
      weekMin += s.min;
      const c = s.course || "No course"; byCourse[c] = (byCourse[c] || 0) + s.min;
      const d = days.find((x) => x.key === dayKey(s.t)); if (d) d.min += s.min;
    }
  }
  return { todayMin, weekMin, byCourse, days };
}

export function fmtMin(m) { const h = Math.floor(m / 60), r = Math.round(m % 60); return h ? h + "h " + r + "m" : r + "m"; }
