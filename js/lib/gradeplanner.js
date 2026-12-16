// Mid-term "What do I need?" planner and CGPA projection.

/** Parse text copied from a Brightspace grades page. Heuristic: review the result. */
export function parseGradesText(text) {
  const items = [];
  let category = "";
  for (const raw of String(text || "").split(/\r?\n/)) {
    const line = raw.replace(/\t+/g, "  ").replace(/\s+/g, " ").trim();
    if (!line) continue;
    const fr = [...line.matchAll(/(-|\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/g)];
    if (!fr.length) continue;
    const name = line.slice(0, fr[0].index).replace(/[\s:–-]+$/, "").trim();
    if (!name || /^final (calculated|adjusted) grade/i.test(name)) continue;
    if (fr.length === 1) { category = name; continue; } // category row: "Discussion Forum 25.40 / 40"
    const [pts, ptsMax] = [fr[0][1], +fr[0][2]];
    const [, weightMax] = [fr[1][1], +fr[1][2]];
    if (!(weightMax > 0)) continue; // zero-weight items (e.g. learning activities) do not count
    const score = pts === "-" ? null : (+pts / ptsMax) * 100;
    items.push({ name, category, weight: weightMax, score: score === null ? null : Math.round(score * 100) / 100, status: score === null || score === 0 ? "future" : "graded" });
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
  for (const c of courses) { if (c.locked) { lockedPts += (c.points || 0) * c.credits; lockedCr += c.credits; } else openCr += c.credits; }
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
