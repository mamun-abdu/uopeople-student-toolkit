// Pure search & ranking helper for the Termwise Quick-Jump Command Palette.
// Searches tools, UoPeople catalog courses (by code or title), and quick actions.

const norm = (s) => String(s || "").toLowerCase().replace(/\s+/g, " ").trim();
const compact = (s) => norm(s).replace(/\s+/g, "");

function scoreText(q, qc, primary, secondary = "") {
  const p = norm(primary), pc = compact(primary);
  const s = norm(secondary);
  if (p === q || pc === qc) return 100;
  if (p.startsWith(q) || pc.startsWith(qc)) return 85;
  if (p.includes(q) || (qc.length >= 2 && pc.includes(qc))) return 65;
  const words = q.split(" ").filter(Boolean);
  if (words.length > 1 && words.every((w) => p.includes(w) || s.includes(w))) return 55;
  if (s.includes(q)) return 40;
  return 0;
}

/**
 * Return ranked palette entries across tools, actions, and catalog courses.
 * Each item: { kind: "tool" | "course" | "action", id, title, desc, ico, badge, action? }
 */
export function searchPalette(query, { tools = [], courses = {}, actions = [] } = {}, limit = 14) {
  const q = norm(query);
  const qc = compact(query);

  if (!q) {
    const topTools = tools.filter((t) => !t.hidden).slice(0, 8).map((t) => ({
      kind: "tool", id: t.id, title: t.title, desc: t.desc, ico: t.ico, badge: t.group || "Home",
    }));
    const topActions = actions.map((a) => ({
      kind: "action", id: a.id, title: a.title, desc: a.desc, ico: a.ico, badge: "Action",
    }));
    return [...topTools, ...topActions].slice(0, limit);
  }

  const hits = [];

  for (const t of tools) {
    if (t.hidden) continue;
    const sc = scoreText(q, qc, t.title, (t.desc || "") + " " + (t.group || "") + " " + (t.id || "") + " " + (t.keywords || ""));
    if (sc > 0) hits.push({ score: sc + 5, kind: "tool", id: t.id, title: t.title, desc: t.desc, ico: t.ico, badge: t.group || "Tool" });
  }

  for (const a of actions) {
    const sc = scoreText(q, qc, a.title, (a.desc || "") + " " + (a.keywords || ""));
    if (sc > 0) hits.push({ score: sc + 3, kind: "action", id: a.id, title: a.title, desc: a.desc, ico: a.ico, badge: "Action" });
  }

  for (const [code, c] of Object.entries(courses || {})) {
    const title = c?.title || "";
    const meta = (c?.credits ? c.credits + " credits" : "") + (c?.proctored ? ", proctored" : "");
    const codeScore = scoreText(q, qc, code, title + " " + meta);
    const titleScore = scoreText(q, qc, title, code + " " + meta);
    const sc = Math.max(codeScore, titleScore);
    if (sc > 0) {
      hits.push({
        score: sc,
        kind: "course",
        id: "courses/" + encodeURIComponent(code),
        title: code + " " + title,
        desc: meta || "Course details & prerequisites",
        ico: "book-open",
        badge: "Course",
      });
    }
  }

  hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  return hits.slice(0, limit).map(({ score, ...item }) => item);
}
