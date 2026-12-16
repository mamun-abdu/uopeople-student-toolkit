import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { assignSlots, openRequirements, scheduleTerms, creditSummary, termLabel, transferMatches } from "../js/lib/planner.js";

const load = (p) => JSON.parse(readFileSync(new URL("../data/" + p, import.meta.url)));
const courses = load("courses.json").courses;
const genEd = load("general-education.json");
const programs = load("programs.json").programs;
const transfer = load("transfer.json");
const fees = load("fees.json");
const prog = (id) => programs.find((p) => p.id === id);

function termIndex(plan) {
  const idx = {};
  plan.terms.forEach((t, i) => t.items.forEach((it) => it.code && (idx[it.code] = i)));
  return idx;
}
function assertPrereqOrder(plan, taken = new Set()) {
  const idx = termIndex(plan);
  for (const [code, t] of Object.entries(idx)) for (const pre of courses[code]?.prereqs ?? []) {
    if (taken.has(pre)) continue;
    assert.ok(pre in idx, code + " needs " + pre + " which is missing");
    assert.ok(idx[pre] < t, pre + " (term " + idx[pre] + ") must come before " + code + " (term " + t + ")");
  }
}

test("data: every referenced course and prerequisite exists; no prerequisite cycles", () => {
  for (const p of programs) {
    for (const s of p.pathway) if (s.course) assert.ok(courses[s.course], s.course);
    for (const c of p.majorElectives) assert.ok(courses[c], c);
  }
  for (const [code, c] of Object.entries(courses)) for (const pre of c.prereqs) assert.ok(courses[pre], code + " -> " + pre);
  const visit = (c, seen = new Set()) => { assert.ok(!seen.has(c), "cycle at " + c); seen.add(c); for (const p of courses[c].prereqs) visit(p, new Set(seen)); };
  Object.keys(courses).forEach((c) => visit(c));
});

test("data: credits per program match the catalog (120 bachelor's, 60 associate)", () => {
  for (const p of programs) {
    const a = assignSlots(p, genEd, {});
    const items = openRequirements(a);
    const credits = items.reduce((s, it) => s + (it.code ? courses[it.code].credits : 3), 0);
    assert.equal(items.length, p.courses, p.id + " course count");
    assert.equal(credits, p.totalCredits, p.id + " credits");
  }
  // Catalog fee table: application fee + assessment fee x number of courses.
  assert.equal(fees.applicationFee + fees.assessmentFeePerCourse * 40, fees.catalogTotals["bs-cs"]);
  assert.equal(fees.applicationFee + fees.assessmentFeePerCourse * 20, fees.catalogTotals["as-cs"]);
});

for (const id of ["bs-cs", "as-cs", "bs-ba"]) for (const n of [1, 2, 3, 4]) {
  test("planner: " + id + " with " + n + " course(s)/term respects prerequisites and load", () => {
    const p = prog(id);
    const plan = scheduleTerms(openRequirements(assignSlots(p, genEd, {})), courses, new Set(), { perTerm: n });
    assert.deepEqual(plan.warnings, []);
    assert.equal(plan.unscheduled.length, 0);
    for (const t of plan.terms) assert.ok(t.items.length <= n);
    assertPrereqOrder(plan);
    assert.ok(plan.terms.length >= Math.ceil(p.courses / n));
  });
}

test("planner: the CS prerequisite chain CS 1101 → 1102 → 1103 → 2301 → 3307 spans 5 terms", () => {
  const plan = scheduleTerms(openRequirements(assignSlots(prog("bs-cs"), genEd, {})), courses, new Set(), { perTerm: 4 });
  const idx = termIndex(plan);
  const chain = ["CS 1101", "CS 1102", "CS 1103", "CS 2301", "CS 3307"].map((c) => idx[c]);
  for (let i = 1; i < chain.length; i++) assert.ok(chain[i] > chain[i - 1]);
  assert.ok(idx["CS 4408"] > idx["CS 4407"]);
});

test("planner: completed, in-progress and transfer courses fill slots", () => {
  const st = { "UNIV 1001": "done", "CS 1101": "done", "CS 1102": "progress", "PSYC 1504": "transfer", "SOC 1502": "done", "POLS 1503": "done" };
  const p = prog("bs-cs");
  const a = assignSlots(p, genEd, st);
  assert.equal(a.slots.filter((s) => s.assigned).length, 6); // third social science course counts as the general elective
  const sum = creditSummary(a, courses, st, [], p);
  assert.deepEqual([sum.earned, sum.transfer, sum.progress, sum.remaining], [15, 3, 3, 102]);
  const taken = new Set(Object.keys(st));
  const plan = scheduleTerms(openRequirements(a, {}, st), courses, taken, { perTerm: 3, breaks: [1, 3] });
  assert.equal(plan.terms[1].break, true); assert.equal(plan.terms[3].break, true);
  assert.equal(plan.terms[0].items.length, 3);
  assertPrereqOrder(plan, taken);
});

test("planner: custom outside courses count as general electives only", () => {
  const p = prog("bs-cs");
  const a = assignSlots(p, genEd, {}, [{ code: "Outside course", credits: 3, status: "transfer" }]);
  const s = a.slots.find((x) => x.assigned === "Outside course");
  assert.equal(s.slot.group, "general");
});

test("planner: term labels roll over 5 terms per academic year", () => {
  assert.equal(termLabel(2026, 5, 1).label, "AY 2027–28 Term 1");
  assert.equal(termLabel(2026, 3, 7).label, "AY 2027–28 Term 5");
  assert.equal(termLabel(2026, 1, 10).label, "AY 2028–29 Term 1");
});

test("planner: Sophia matches use only the official list", () => {
  const a = assignSlots(prog("bs-cs"), genEd, {});
  const m = transferMatches(transfer, a, openRequirements(a));
  assert.ok(m.find((x) => x.sophia === "Introduction to Relational Databases"));
  assert.ok(!m.find((x) => x.sophia === "Business Law"));
  const done = assignSlots(prog("bs-cs"), genEd, { "CS 2203": "done" });
  assert.ok(!transferMatches(transfer, done, openRequirements(done)).find((x) => x.sophia === "Introduction to Relational Databases"));
});
