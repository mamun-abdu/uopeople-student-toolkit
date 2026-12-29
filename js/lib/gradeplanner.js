// Mid-term "What do I need?" planner and CGPA projection.

const FRACTION = /(-|\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)/g;
const num = (s) => Number(String(s).replace(",", "."));

/**
 * Parse text copied from a Brightspace (D2L) grades page.
 * Works with one row per line (tab separated) and with one cell per line (mobile copy).
 * Rows with two fractions are items ("94 / 100" points, "6.27 / 6.67" weight achieved);
 * rows with one fraction are category totals; zero-weight items and the final grade are skipped.
 * Items showing 0 or "-" are marked "not yet graded" because the page shows ungraded work as 0.
 * Heuristic: always review the result.
 */
export function parseGradesText(text) {
  const rows = [];
  let cur = null;
  for (const raw of String(text || "").split(/\r?\n/)) {
    const line = raw.replace(/\t+/g, "  ").replace(/\s+/g, " ").trim();
    if (!line) continue;
    if (/^grade item\b/i.test(line) || /^(points|weight achieved|grade|comments( and assessments)?)$/i.test(line)) continue;
    const fr = [...line.matchAll(FRACTION)];
    const head = fr.length ? line.slice(0, fr[0].index) : line;
    const name = head.replace(/[\s:–-]+$/, "").trim();
    const hasName = /\p{L}/u.test(name) && !/^\d+(?:[.,]\d+)?\s*%$/.test(name);
    // A lone "-" before the only fraction is an empty Points column: an ungraded item, not a category.
    if (hasName) { cur = { name, fr: [], dash: /\s[-–]\s*$/.test(head) }; rows.push(cur); }
    else if (cur && /^[-–]$/.test(head.trim())) cur.dash = true;
    if (cur) for (const f of fr) cur.fr.push([f[1], num(f[2])]);
  }
  const items = [];
  let category = "";
  for (const [idx, r] of rows.entries()) {
    if (/^final (calculated|adjusted) grade/i.test(r.name)) continue;
    if (!r.fr.length) { category = r.name; continue; }
    if (r.fr.length === 1) {
      // Category totals are followed by their items; a single "- / w" row at the end of a group is an ungraded item.
      const next = rows.slice(idx + 1).find((x) => !/^final (calculated|adjusted) grade/i.test(x.name));
      const isItem = r.dash || (r.fr[0][0] === "-" && (!next || next.fr.length < 2));
      if (!isItem) { category = r.name; continue; }
      r.fr.unshift(["-", 0]);
    }
    const [[pts, ptsMax], [wa, waMax]] = r.fr;
    if (!(waMax > 0)) continue; // zero-weight items (e.g. ungraded learning activities) do not count
    let score = null;
    if (pts !== "-" && ptsMax > 0) score = (num(pts) / ptsMax) * 100;
    else if (wa !== "-") score = (num(wa) / waMax) * 100;
    const graded = score !== null && score > 0;
    items.push({ name: r.name, category, weight: waMax, score: score === null ? null : Math.round(score * 100) / 100, status: graded ? "graded" : "future" });
  }
  return items;
}

/**
 * @param {Array<{weight:number, score:number|null, status:"graded"|"pending"|"future"}>} items
 */
export function standing(items) {
  let W = 0, Wg = 0, E = 0;
  for (const it of items) {
    const w = Number(it.weight) || 0;
    W += w;
    if (it.status === "graded" && it.score !== null && it.score !== "" && !isNaN(it.score)) { Wg += w; E += (w * Number(it.score)) / 100; }
  }
  const left = W - Wg;
  return {
    totalWeight: W, gradedWeight: Wg, remainingWeight: left, earned: E,
    current: Wg ? (E / Wg) * 100 : null,          // average on graded work only
    asShown: W ? (E / W) * 100 : null,             // what the grades page shows (ungraded = 0)
    maxPossible: W ? ((E + left) / W) * 100 : null // if every remaining item gets 100%
  };
}

/** Average % needed on all remaining items to finish at target %. */
export function neededFor(items, target) {
  const s = standing(items);
  if (!s.totalWeight) return null;
  const needPts = (target * s.totalWeight) / 100 - s.earned;
  if (s.remainingWeight <= 0) return { need: null, status: needPts <= 1e-9 ? "achieved" : "impossible" };
  const need = (needPts / s.remainingWeight) * 100;
  return { need, status: need <= 0 ? "guaranteed" : need > 100 + 1e-9 ? "impossible" : "possible" };
}

/** Table of letter targets using the official scale minimums. */
export function targetsTable(items, scale) {
  return scale.filter((g) => g.min > 0).map((g) => ({ letter: g.letter, min: g.min, ...neededFor(items, g.min) }));
}

/* ---------- Term / CGPA projection ---------- */

export function projectCgpa(currentCgpa, creditsDone, courses) {
  let pts = 0, cr = 0;
  for (const c of courses) if (c.points !== null && c.points !== undefined && c.credits > 0) { pts += c.points * c.credits; cr += c.credits; }
  const termGpa = cr ? pts / cr : null;
  const tot = creditsDone + cr;
  const newCgpa = tot ? ((Number(currentCgpa) || 0) * creditsDone + pts) / tot : null;
  return { termGpa, newCgpa, termCredits: cr };
}

/**
 * Reverse mode: grade points each unlocked course needs (equal split) for a target CGPA.
 * @param {Array<{credits:number, locked?:boolean, points?:number}>} courses
 */
export function requiredForTarget(currentCgpa, creditsDone, courses, target, scale) {
  let lockedPts = 0, lockedCr = 0, openCr = 0;
  for (const c of courses) { if (!(c.credits > 0)) continue; if (c.locked) { lockedPts += (c.points || 0) * c.credits; lockedCr += c.credits; } else openCr += c.credits; }
  if (!openCr) return null;
  const total = creditsDone + lockedCr + openCr;
  const need = (target * total - (Number(currentCgpa) || 0) * creditsDone - lockedPts) / openCr;
  const letters = [...scale].filter((g) => g.points > 0).sort((a, b) => a.points - b.points || a.min - b.min);
  const letter = need <= 0 ? null : letters.find((g) => g.points >= need - 1e-9) || null;
  return { needPoints: need, letter, status: need <= 0 ? "guaranteed" : need > 4 + 1e-9 ? "impossible" : "possible" };
}

/** Max courses per term per the catalog's registration guidelines. */
export function maxCourses(studentType, cgpa, opts = {}) {
  const g = cgpa === "" || cgpa === null || cgpa === undefined ? null : Number(cgpa);
  if (studentType === "part-time") return 1;
  if (studentType === "foundations") return g !== null && g < 2 ? 1 : 2;
  if (opts.probation || (g !== null && g < 2)) return 1;
  if (g !== null && g >= 3) return 4;
  return opts.midCap ?? 2;
}
