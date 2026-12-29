// Weekly checklist state. Keeps the v5 shape ({ courses, tasks, weekKey, done }) and adds
// counts for multi-part tasks and a per-unit history for the term.
import { weeklyDeadline } from "./deadlines.js";

const WEEK = 7 * 86400000;
export const DEFAULT_TASKS = ["Read the learning guide", "Post in the discussion forum", "Reply to classmates", "Submit the assignment", "Peer assessments", "Take the quiz"];
const LEGACY_JOURNAL = /^learning journals?$/i;
export const isJournal = (t) => LEGACY_JOURNAL.test(String(t).trim());

/** The catalog asks for replies to at least three peers and three peer assessments. */
export function stepsFor(task) {
  const t = String(task);
  return /repl(y|ies) to (classmates|peers)|peer assess/i.test(t) && !/\d/.test(t) ? 3 : 1;
}
const legacyJournal = (st, ci) => st.tasks.findIndex(isJournal) >= 0 && !!st.done[ci + ":" + st.tasks.findIndex(isJournal)];

/** Load or roll the checklist over to the current week, filing the old week in history. */
export function openWeek(saved, now, due = weeklyDeadline(now)) {
  const weekKey = String(due);
  const st = { courses: [], tasks: [...DEFAULT_TASKS], weekKey, done: {}, steps: {}, history: {}, off: {}, ...(saved || {}) };
  if (!Array.isArray(st.courses)) st.courses = [];
  st.done ||= {}; st.steps ||= {}; st.history ||= {}; st.off ||= {};
  if (!Array.isArray(st.tasks) || !st.tasks.length) st.tasks = [...DEFAULT_TASKS];
  // An untouched v5 placeholder isn't a real course.
  if (st.courses.length === 1 && st.courses[0] === "My course" && !Object.values(st.done).some(Boolean) && !st.kept) st.courses = [];
  if (saved && Number(st.weekKey)) record(st);
  if (st.weekKey !== weekKey) {
    st.weekKey = weekKey; st.done = {}; st.steps = {};
  }
  // Keep about two terms of history.
  for (const k of Object.keys(st.history)) if (Number(weekKey) - Number(k) > 20 * WEEK) delete st.history[k];
  return st;
}

/** Tasks shown for a course this week (journals are tracked separately because they are due a day later). */
export const tasksOf = (st, ci) => st.tasks.map((t, ti) => ({ t, ti })).filter(({ t }) => !isJournal(t) && !(st.off[st.courses[ci]] || []).includes(t));

export function record(st) {
  const wk = (st.history[st.weekKey] ||= {});
  st.courses.forEach((c, ci) => {
    const h = (wk[c] ||= {});
    h.done = st.tasks.filter((t, ti) => !isJournal(t) && st.done[ci + ":" + ti]);
    h.total = tasksOf(st, ci).length;
    if (legacyJournal(st, ci)) h.journal = true;
  });
}

export function setStep(st, ci, ti, n) {
  const k = ci + ":" + ti, max = stepsFor(st.tasks[ti]);
  const v = Math.max(0, Math.min(max, n));
  if (v) { st.steps[k] = v; } else delete st.steps[k];
  if (v === max) st.done[k] = true; else delete st.done[k];
  record(st);
}
export function stepOf(st, ci, ti) { const k = ci + ":" + ti; return st.done[k] ? stepsFor(st.tasks[ti]) : st.steps[k] || 0; }

export function progress(st) {
  let done = 0, total = 0;
  st.courses.forEach((_, ci) => { for (const { ti } of tasksOf(st, ci)) { total++; if (st.done[ci + ":" + ti]) done++; } });
  return { done, total };
}

export const journalDone = (st, due, course) => !!st.history[String(due - 86400000)]?.[course]?.journal;
export function setJournal(st, due, course, on) {
  const k = String(due - 86400000);
  const h = ((st.history[k] ||= {})[course] ||= { done: [], total: 0 });
  h.journal = on;
  if (k === st.weekKey) {
    const ci = st.courses.indexOf(course), ti = st.tasks.findIndex(isJournal);
    if (ci >= 0 && ti >= 0) { if (on) st.done[ci + ":" + ti] = true; else delete st.done[ci + ":" + ti]; }
  }
}

/** Replace the course and task lists, keeping ticks for anything that is still there. */
export function editLists(st, courses, tasks) {
  const uniq = (a) => [...new Set(a.map((s) => s.trim()).filter(Boolean))];
  const nextC = uniq(courses).slice(0, 6), nextT = uniq(tasks).length ? uniq(tasks) : [...DEFAULT_TASKS];
  const done = {}, steps = {};
  nextC.forEach((c, ci) => {
    const oc = st.courses.indexOf(c); if (oc < 0) return;
    nextT.forEach((t, ti) => {
      const ot = st.tasks.indexOf(t); if (ot < 0) return;
      const o = oc + ":" + ot, n = ci + ":" + ti;
      if (st.done[o]) done[n] = true;
      if (st.steps[o]) steps[n] = st.steps[o];
    });
  });
  Object.assign(st, { courses: nextC, tasks: nextT, done, steps, kept: true });
  record(st);
}
