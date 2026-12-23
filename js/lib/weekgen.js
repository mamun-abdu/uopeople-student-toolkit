// Build the Weekly Checklist course list from courses marked "In progress" in the Degree Planner.

export const STANDARD_TASKS = ["Read the learning guide and resources", "Discussion: initial post", "Discussion: replies to classmates", "Assignment (written or programming)", "Peer assessments of last week's work", "Learning journal", "Self-quiz"];

/** Course labels for planner courses currently in progress (planner statuses + custom courses). */
export function activePlannerCourses(planner, courses = {}) {
  if (!planner) return [];
  const out = [];
  for (const [code, st] of Object.entries(planner.statuses || {})) {
    if (st === "progress") out.push(courses[code]?.title ? code + " " + courses[code].title : code);
  }
  for (const c of planner.custom || []) if (c && c.status === "progress" && c.code) out.push(String(c.code));
  return [...new Set(out.map((s) => s.trim()).filter(Boolean))];
}

const key = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const codeOf = (s) => { const m = String(s || "").toUpperCase().match(/\b([A-Z]{2,5})\s*(\d{4})\b/); return m ? m[1] + " " + m[2] : null; };

/**
 * Merge active planner courses into the checklist state.
 * Matches existing entries by course code (or full label) so nothing is duplicated.
 * Drops the untouched placeholder "My course" when real courses are added.
 * Returns { courses, added } where added is the list of newly appended labels.
 */
export function mergeActiveCourses(existing = [], active = [], limit = 6) {
  const list = existing.filter(Boolean);
  const isPlaceholderOnly = list.length === 1 && key(list[0]) === "my course";
  const base = isPlaceholderOnly && active.length ? [] : [...list];
  const added = [];
  for (const a of active) {
    const ac = codeOf(a);
    const dup = base.some((e) => (ac && codeOf(e) === ac) || key(e) === key(a));
    if (dup || base.length >= limit) continue;
    base.push(a);
    added.push(a);
  }
  if (!base.length) base.push("My course");
  return { courses: base, added };
}

/** Add any missing standard weekly tasks to the task list (case/punctuation-insensitive). */
export function ensureStandardTasks(tasks = []) {
  const have = new Set(tasks.map(key));
  const out = [...tasks];
  for (const t of STANDARD_TASKS) if (!have.has(key(t))) out.push(t);
  return out;
}
