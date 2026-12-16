// Peer Assessment Helper: rubric totals and kind, specific feedback drafts.
// Rubrics are always entered by the student; nothing here is an official UoPeople rubric.

export const EXAMPLE_RUBRIC = [
  { name: "Content and understanding", max: 30 },
  { name: "Use of course materials and sources", max: 25 },
  { name: "Organization and clarity", max: 20 },
  { name: "APA citations and references", max: 15 },
  { name: "Writing mechanics", max: 10 },
];

const num = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0; };
const round1 = (n) => Math.round(n * 10) / 10;

/** Total, possible points and percentage. Scores are clamped to 0..max. */
export function rubricTotals(rows) {
  let total = 0, max = 0, scored = 0;
  for (const r of rows || []) {
    const m = num(r.max);
    max += m;
    if (r.score === "" || r.score === null || r.score === undefined) continue;
    scored++;
    total += Math.min(m, Math.max(0, Number(r.score) || 0));
  }
  return { total: round1(total), max: round1(max), pct: max ? Math.round((total / max) * 1000) / 10 : null, scored, count: (rows || []).length };
}

export function band(score, max) {
  const m = num(max);
  if (!m || score === "" || score === null || score === undefined) return null;
  const p = Math.min(m, Math.max(0, Number(score) || 0)) / m;
  return p >= 0.9 ? "strong" : p >= 0.75 ? "good" : p >= 0.5 ? "partial" : "weak";
}

const SENT = {
  strong: (n, s, m) => cap(n) + " is strong (" + s + "/" + m + "): the work meets this criterion well.",
  good: (n, s, m) => "You did well on " + n + " (" + s + "/" + m + "); a little more detail would make it even stronger.",
  partial: (n, s, m) => n[0].toUpperCase() + n.slice(1) + " is partly developed (" + s + "/" + m + "). Adding examples or linking your points to the assignment instructions could strengthen it.",
  weak: (n, s, m) => n[0].toUpperCase() + n.slice(1) + " could use more development (" + s + "/" + m + "). Revisiting this part of the rubric and the unit materials may help.",
};
const cap = (s) => s[0].toUpperCase() + s.slice(1);

/** Draft feedback: an opening line, one sentence per scored criterion (plus any note), and a closing line. */
export function draftFeedback(rows, peer = "") {
  const t = rubricTotals(rows);
  const name = String(peer || "").trim();
  const out = ["Hi" + (name ? " " + name : "") + ", thank you for sharing your work." + (t.pct !== null && t.scored ? " Your total is " + t.total + "/" + t.max + " (" + t.pct + "%)." : "")];
  for (const r of rows || []) {
    const b = band(r.score, r.max);
    const label = String(r.name || "").trim();
    if (!b || !label) continue;
    const s = round1(Math.min(num(r.max), Math.max(0, Number(r.score) || 0)));
    let line = SENT[b](label, s, round1(num(r.max)));
    const note = String(r.note || "").trim();
    if (note) line += " " + (/[.!?]$/.test(note) ? note : note + ".");
    out.push(line);
  }
  const bands = (rows || []).map((r) => band(r.score, r.max)).filter(Boolean);
  if (bands.length) out.push(bands.every((b) => b === "strong") ? "Great job overall. Keep up the good work!" : bands.includes("weak") || bands.includes("partial") ? "I hope this feedback helps you improve your next submission. Good luck!" : "Overall, a solid submission. Keep it up!");
  return out.join("\n\n");
}
