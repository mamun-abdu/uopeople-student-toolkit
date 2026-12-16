// Degree progress summary shared by Home and the planner. Pure functions, no DOM.

import { assignSlots, creditSummary, openRequirements, scheduleTerms, termLabel, isTaken, programCourses } from "./planner.js";

const DAY = 864e5;

/** The planner's default start: the next term that has not started yet. */
export function defaultStart(ts, year = 2026) {
  const next = ts ? (ts.inTerm ? ts.term.term + 1 : ts.term.term) : 1;
  return next > 5 ? { year: year + 1, term: 1 } : { year, term: next };
}

/** Credits, percent, terms left and the expected final term for a saved planner state. */
export function progressOf(D, st, ts) {
  const program = D.programs.programs.find((p) => p.id === st.programId) || D.programs.programs[0];
  const C = D.courses.courses, custom = st.custom || [], statuses = st.statuses || {};
  const a = assignSlots(program, D.genEd, statuses, custom);
  const sum = creditSummary(a, C, statuses, custom, program);
  const open = openRequirements(a, {}, statuses);
  const taken = new Set(Object.keys(statuses).filter((k) => isTaken(statuses[k])));
  custom.forEach((c) => isTaken(c.status) && taken.add(c.code));
  const breaks = String(st.breaks || "").split(/[ ,]+/).map(Number).filter((n) => n > 0).map((n) => n - 1);
  const plan = scheduleTerms(open, programCourses(C, program), taken, { perTerm: st.perTerm, breaks });
  const start = st.start || defaultStart(ts);
  const terms = plan.terms.length;
  const last = terms ? termLabel(start.year, start.term, terms - 1) : null;
  const doneCourses = Object.values(statuses).filter((s) => s === "done").length + custom.filter((c) => c.status === "done").length;
  const pct = Math.min(100, Math.round(((sum.earned + sum.progress) / sum.total) * 100));
  const started = Object.values(statuses).some(isTaken) || custom.some((c) => isTaken(c.status)) || !!program.priorCredits;
  return { program, sum, terms, last, start, doneCourses, pct, perTerm: st.perTerm || 2, started };
}

/** Approximate weeks until the end of the final planned term (terms are 9 weeks, about 5 terms a year). */
export function weeksLeft(p, calendar, now = Date.now()) {
  if (!p.last) return 0;
  const first = calendar.terms[0];
  const at = (iso) => { const [y, m, d] = iso.split("-").map(Number); return Date.UTC(y, m - 1, d) / DAY; };
  const starts = calendar.terms.map((t) => at(t.start));
  const spacing = starts.length > 1 ? (starts[starts.length - 1] - starts[0]) / (starts.length - 1) : 73;
  const offset = (p.last.year * 5 + p.last.term) - (2026 * 5 + first.term);
  const end = at(first.start) + offset * spacing + 9 * 7;
  return Math.max(0, Math.ceil((end - now / DAY) / 7));
}

/** Milestones reached: 25/50/75/100% of credits, and the first completed term. */
export function milestones(p) {
  const out = [];
  for (const m of [25, 50, 75, 100]) if (p.pct >= m) out.push({ id: "p" + m, label: m + "% of your credits" });
  if (p.doneCourses >= p.perTerm) out.push({ id: "first-term", label: "your first term" });
  return out;
}
