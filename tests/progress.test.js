import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { progressOf, weeksLeft, milestones, defaultStart } from "../js/lib/progress.js";
const load = (p) => JSON.parse(readFileSync(new URL("../data/" + p, import.meta.url)));
const D = { programs: load("programs.json"), courses: load("courses.json"), genEd: load("general-education.json"), calendar: load("calendar.json") };

test("progress: credits, percent and final term follow the planner", () => {
  const p = progressOf(D, { programId: "bs-cs", statuses: {}, perTerm: 2 }, null);
  assert.equal(p.sum.total, 120); assert.ok(p.terms >= 20 && p.terms <= 22, "terms " + p.terms); assert.equal(p.started, false);
  const q = progressOf(D, { programId: "bs-cs", statuses: { "UNIV 1001": "done", "CS 1111": "done", "ENGL 1102": "progress" }, perTerm: 2 }, null);
  assert.equal(q.sum.earned + q.sum.progress, 9); assert.equal(q.pct, 8); assert.equal(q.doneCourses, 2); assert.equal(q.started, true);
});

test("progress: weeks left is about 9 per planned term", () => {
  const p = progressOf(D, { programId: "bs-cs", statuses: {}, perTerm: 2, start: { year: 2027, term: 1 } }, null);
  const w = weeksLeft(p, D.calendar, Date.UTC(2026, 11, 16));
  assert.ok(w > p.terms * 7 && w < p.terms * 12 + 20, "weeks " + w);
  assert.equal(defaultStart({ inTerm: true, term: { term: 5 } }).year, 2027);
});

test("milestones: 25/50/75/100 percent and first term", () => {
  assert.deepEqual(milestones({ pct: 10, doneCourses: 1, perTerm: 2 }), []);
  assert.deepEqual(milestones({ pct: 50, doneCourses: 2, perTerm: 2 }).map((m) => m.id), ["p25", "p50", "first-term"]);
  assert.equal(milestones({ pct: 100, doneCourses: 0, perTerm: 2 }).length, 4);
});
