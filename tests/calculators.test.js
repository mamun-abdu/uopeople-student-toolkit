import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { standing, neededFor, targetsTable, parseGradesText, requiredForTarget, projectCgpa, maxCourses } from "../js/lib/gradeplanner.js";
import { gpa, honorFor, letterFor, requiredAverage } from "../js/lib/grades.js";

const grading = JSON.parse(readFileSync(new URL("../data/grading.json", import.meta.url)));
const scale = grading.scale;
const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, a + " ≈ " + b);

// Made-up example data in the structure of a Brightspace grades page (no real student data).
const TAB_COPY = [
  "Grade Item\tPoints\tWeight Achieved\tGrade\tComments and Assessments",
  "Discussion Forum\t\t18.80 / 40\t47 %",
  "Discussion Forum Unit 1\t94 / 100\t6.27 / 6.67\t94 %",
  "Discussion Forum Unit 2\t90 / 100\t6 / 6.67\t90 %",
  "Discussion Forum Unit 3\t98 / 100\t6.53 / 6.67\t98 %",
  "Discussion Forum Unit 4\t0 / 100\t0 / 6.67\t0 %",
  "Assignment Activity\t\t10.39 / 40",
  "Written Assignment Unit 1\t92 / 100\t5.25 / 5.71\t92 %",
  "Written Assignment Unit 2\t- / 100\t- / 5.71",
  "Learning Journal Unit 1\t- / 10\t0 / 0",
  "Graded Quiz Unit 3\t8 / 10\t8 / 10\t80 %",
  "Final Exam\t0 / 100\t0 / 10\t0 %",
  "Final Calculated Grade\t\t\t43.9 %",
].join("\n");

test("paste parser: tab-separated Brightspace copy", () => {
  const items = parseGradesText(TAB_COPY);
  assert.deepEqual(items.map((i) => i.name), ["Discussion Forum Unit 1", "Discussion Forum Unit 2", "Discussion Forum Unit 3", "Discussion Forum Unit 4", "Written Assignment Unit 1", "Written Assignment Unit 2", "Graded Quiz Unit 3", "Final Exam"]);
  assert.equal(items[0].category, "Discussion Forum");
  assert.equal(items[4].category, "Assignment Activity");
  assert.deepEqual(items.map((i) => i.status), ["graded", "graded", "graded", "future", "graded", "future", "graded", "future"]);
  assert.equal(items[0].score, 94); assert.equal(items[0].weight, 6.67);
  assert.equal(items[6].score, 80);
});

test("paste parser: one cell per line (mobile copy) and comma decimals", () => {
  const txt = "Discussion Forum Unit 1\n94 / 100\n6,27 / 6,67\n94 %\nFinal Exam\n- / 100\n- / 10\n";
  const items = parseGradesText(txt);
  assert.equal(items.length, 2);
  assert.equal(items[0].weight, 6.67); assert.equal(items[0].score, 94);
  assert.equal(items[1].status, "future");
});

test("paste parser: empty or unrelated text gives no items", () => {
  assert.deepEqual(parseGradesText(""), []);
  assert.deepEqual(parseGradesText("Hello world\nnothing here"), []);
});

test("standing: graded-only average vs. what the grades page shows", () => {
  const s = standing(parseGradesText(TAB_COPY));
  // earned = 6.27 + 6.00 + 6.53 + 5.2532 + 8 = 32.0532 out of graded weight 6.67*3 + 5.71 + 10 = 35.72
  close(s.earned, 0.94 * 6.67 + 0.9 * 6.67 + 0.98 * 6.67 + 0.92 * 5.71 + 8, 1e-9);
  close(s.gradedWeight, 35.72, 1e-9);
  close(s.current, (s.earned / 35.72) * 100, 1e-9);
  close(s.asShown, (s.earned / s.totalWeight) * 100, 1e-9);
  assert.ok(s.current > 89 && s.asShown < 60);
});

test("what do I need: possible, guaranteed, impossible, exact edge", () => {
  const items = [{ weight: 40, score: 90, status: "graded" }, { weight: 40, score: null, status: "future" }, { weight: 20, score: null, status: "pending" }];
  const s = standing(items);
  assert.deepEqual([s.current, s.asShown, s.maxPossible], [90, 36, 96]);
  close(neededFor(items, 90).need, 90);
  assert.equal(neededFor(items, 96).status, "possible"); close(neededFor(items, 96).need, 100);
  assert.equal(neededFor(items, 96.5).status, "impossible");
  assert.equal(neededFor(items, 30).status, "guaranteed");
  const done = [{ weight: 100, score: 72, status: "graded" }];
  assert.equal(neededFor(done, 70).status, "achieved");
  assert.equal(neededFor(done, 73).status, "impossible");
  assert.equal(neededFor([], 70), null);
});

test("targets table uses the official letter minimums", () => {
  const t = targetsTable([{ weight: 50, score: 80, status: "graded" }, { weight: 50, score: null, status: "future" }], scale);
  assert.deepEqual(t.map((r) => r.letter), ["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "D-"]);
  close(t.find((r) => r.letter === "A").need, 106); assert.equal(t.find((r) => r.letter === "A").status, "impossible");
  close(t.find((r) => r.letter === "B").need, 86);
});

test("grading scale matches the catalog (letters, ranges, points)", () => {
  assert.deepEqual(scale.map((g) => [g.letter, g.min, g.points]), [["A+", 98, 4], ["A", 93, 4], ["A-", 90, 3.67], ["B+", 88, 3.33], ["B", 83, 3], ["B-", 80, 2.67], ["C+", 78, 2.33], ["C", 73, 2], ["C-", 70, 1.67], ["D+", 68, 1.33], ["D", 63, 1], ["D-", 60, 0.67], ["F", 0, 0]]);
  assert.equal(letterFor(93, scale).letter, "A");
  assert.equal(letterFor(92.9, scale).letter, "A-"); // no rounding up
  assert.equal(letterFor(59.99, scale).letter, "F");
});

test("CGPA: catalog worked example and honors thresholds", () => {
  assert.equal(gpa([{ grade: "A-", credits: 3 }, { grade: "C+", credits: 3 }, { grade: "F", credits: 3 }], scale).gpa, 2);
  assert.equal(gpa([{ grade: "W", credits: 3 }, { grade: "P", credits: 3 }], scale).gpa, null); // W and P are not computed
  assert.equal(honorFor(3.85, "Bachelor", grading.honors).label, "Summa Cum Laude");
  assert.equal(honorFor(3.849, "Bachelor", grading.honors).label, "Magna Cum Laude");
  assert.equal(honorFor(3.5, "Bachelor", grading.honors).label, "Cum Laude");
  assert.equal(honorFor(3.49, "Bachelor", grading.honors), null);
  assert.equal(honorFor(3.8, "Associate", grading.honors).label, "High Honors");
  close(requiredAverage(3.4, 42, 3.5, 78), (3.5 * 120 - 3.4 * 42) / 78);
});

test("CGPA projection", () => {
  const p = projectCgpa(3.5, 42, [{ credits: 3, points: 4 }, { credits: 3, points: 3 }]);
  close(p.termGpa, 3.5); close(p.newCgpa, (3.5 * 42 + 21) / 48); assert.equal(p.termCredits, 6);
  assert.equal(projectCgpa(0, 0, [{ credits: 3, points: 3.67 }]).newCgpa, 3.67); // first term
  assert.equal(projectCgpa(3, 30, [{ credits: 3, points: null }]).termGpa, null);
});

test("reverse mode: equal split, locks, guaranteed and impossible", () => {
  const r = requiredForTarget(3.0, 30, [{ credits: 3 }, { credits: 3 }], 3.1, scale);
  close(r.needPoints, 3.6); assert.equal(r.letter.letter, "A-");
  const locked = requiredForTarget(3.0, 30, [{ credits: 3, locked: true, points: 4 }, { credits: 3 }], 3.1, scale);
  close(locked.needPoints, 3.2); assert.equal(locked.letter.letter, "B+");
  assert.equal(requiredForTarget(3.0, 30, [{ credits: 3 }], 3.5, scale).status, "impossible");
  assert.equal(requiredForTarget(3.9, 90, [{ credits: 3 }], 3.0, scale).status, "guaranteed");
  assert.equal(requiredForTarget(3.0, 30, [{ credits: 3, locked: true, points: 3 }], 3.1, scale), null);
});

test("course-load limits follow the catalog registration guidelines", () => {
  assert.equal(maxCourses("degree-full-time", 3.0), 4);
  assert.equal(maxCourses("degree-full-time", 2.99), 2);
  assert.equal(maxCourses("degree-full-time", 2.5, { midCap: 3 }), 3);
  assert.equal(maxCourses("degree-full-time", 1.99), 1);
  assert.equal(maxCourses("degree-full-time", 3.5, { probation: true }), 1);
  assert.equal(maxCourses("part-time", 3.9), 1);
  assert.equal(maxCourses("foundations", 2.0), 2);
  assert.equal(maxCourses("foundations", 1.5), 1);
  assert.equal(maxCourses("degree-full-time", ""), 2); // new student, no CGPA yet
});

test("paste parser: ungraded rows with a dash or a lone weight fraction", () => {
  const P = "Discussion Forum\t31.36 / 40\nDiscussion Forum Unit 1\t94 / 100\t6.27 / 6.67\nDiscussion Forum Unit 4\t-\t- / 6.67\nAssignments\t\nWritten Assignment Unit 1\t88 / 100\t5.03 / 5.71\nWritten Assignment Unit 3\t- / 100\t- / 5.71\nFinal Exam\t- / 20\nFinal Exam (proctored)\t- / 100\t- / 20\nFinal Calculated Grade\t80 / 100";
  const items = parseGradesText(P);
  assert.deepEqual(items.map((i) => [i.name, i.category, i.weight, i.status]), [
    ["Discussion Forum Unit 1", "Discussion Forum", 6.67, "graded"],
    ["Discussion Forum Unit 4", "Discussion Forum", 6.67, "future"],
    ["Written Assignment Unit 1", "Assignments", 5.71, "graded"],
    ["Written Assignment Unit 3", "Assignments", 5.71, "future"],
    ["Final Exam (proctored)", "Final Exam", 20, "future"],
  ]);
  assert.equal(parseGradesText("Final Exam\t- / 20").length, 1, "a lone ungraded item at the end is still an item");
});

test("required scores are rounded up, never down", async () => {
  const { fmtUp } = await import("../js/ui.js");
  assert.equal(fmtUp(81.75, 1), "81.8"); // (85 - 52.3) / 40: showing 81.7 would leave the student short
  assert.equal(fmtUp(94.25, 1), "94.3");
  assert.equal(fmtUp(81.7, 1), "81.7"); // exact values are not bumped by float noise
  assert.equal(fmtUp(3.001, 2), "3.01");
});
