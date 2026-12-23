import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { progressRing, breakdownBar } from "../js/lib/visuals.js";
import { activePlannerCourses, mergeActiveCourses, ensureStandardTasks } from "../js/lib/weekgen.js";
import { neededFor, targetsTable } from "../js/lib/gradeplanner.js";

test("progressRing: clamps percent and encodes dashoffset", () => {
  const svg = progressRing(50, { size: 100, stroke: 10, label: "50%" });
  const c = 2 * Math.PI * 45;
  assert.match(svg, new RegExp('stroke-dashoffset="' + (c / 2).toFixed(2) + '"'));
  assert.match(svg, /role="img"/);
  assert.match(progressRing(140), /stroke-dashoffset="0.00"/);
  assert.match(progressRing(-5, { aria: '<x>' }), /aria-label="&lt;x&gt;"/);
});

test("breakdownBar: widths proportional to total, zero parts hidden from bar", () => {
  const html = breakdownBar([{ key: "done", label: "Completed", value: 30 }, { key: "progress", label: "In progress", value: 6 }, { key: "left", label: "Remaining", value: 84 }], 120);
  assert.match(html, /width:25\.00%/);
  assert.match(html, /width:5\.00%/);
  assert.match(html, /width:70\.00%/);
  const noTransfer = breakdownBar([{ key: "transfer", label: "Transfer", value: 0 }, { key: "left", label: "Remaining", value: 10 }], 10);
  assert.doesNotMatch(noTransfer, /<span class="cbar-transfer"/);
  assert.match(noTransfer, /Transfer/);
});

test("weekgen: active planner courses include titles and custom in-progress courses", () => {
  const planner = { statuses: { "CS 2205": "progress", "CS 1101": "done", "MATH 1201": "progress" }, custom: [{ code: "Sophia Intro", credits: 3, status: "progress" }, { code: "Old", status: "done" }] };
  assert.deepEqual(activePlannerCourses(planner, { "CS 2205": { title: "Web Programming 1" } }), ["CS 2205 Web Programming 1", "MATH 1201", "Sophia Intro"]);
  assert.deepEqual(activePlannerCourses(null), []);
});

test("weekgen: merge replaces placeholder, skips duplicates by code, respects limit", () => {
  const r1 = mergeActiveCourses(["My course"], ["CS 2205 Web Programming 1", "MATH 1201"]);
  assert.deepEqual(r1.courses, ["CS 2205 Web Programming 1", "MATH 1201"]);
  assert.equal(r1.added.length, 2);
  const r2 = mergeActiveCourses(["cs2205", "ENGL 1102"], ["CS 2205 Web Programming 1", "ENGL 1102"]);
  assert.deepEqual(r2.added, []);
  assert.deepEqual(mergeActiveCourses([], []).courses, ["My course"]);
  assert.equal(mergeActiveCourses(["A1", "A2", "A3", "A4", "A5"], ["B1", "B2"]).courses.length, 6);
});

test("weekgen: ensureStandardTasks adds only missing tasks", () => {
  const t = ensureStandardTasks(["learning journal", "Discussion: initial post"]);
  assert.equal(t.length, 7);
  assert.equal(ensureStandardTasks(t).length, 7);
});

test("target-grade solver: locked in, possible and out of reach", () => {
  const items = [{ weight: 60, score: 95, status: "graded" }, { weight: 40, score: null, status: "future" }];
  assert.equal(neededFor(items, 50).status, "guaranteed");
  const b = neededFor(items, 83);
  assert.equal(b.status, "possible");
  assert.ok(Math.abs(b.need - 65) < 1e-9);
  assert.equal(neededFor(items, 98).status, "impossible");
  const rows = targetsTable(items, [{ letter: "A", min: 93 }, { letter: "C", min: 73 }]);
  assert.equal(rows.length, 2);
});

test("verify-site guardrail passes on the repository", () => {
  const out = execFileSync(process.execPath, [new URL("../scripts/verify-site.mjs", import.meta.url).pathname], { encoding: "utf8" });
  assert.match(out, /verify-site: OK/);
});
