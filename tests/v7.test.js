import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { assignSlots, creditSummary, openRequirements, scheduleTerms, buildPrereqGraph, prereqPath, buildCreditTimeline, timelineToMarkdown, timelineToTsv } from "../js/lib/planner.js";
import { store } from "../js/store.js";

const load = (p) => JSON.parse(readFileSync(new URL("../data/" + p + ".json", import.meta.url), "utf8"));

test("prerequisite DAG classifies completed, unlocked, and locked courses and traces paths", () => {
  const programs = load("programs").programs;
  const courses = load("courses").courses;
  const bscs = programs.find((p) => p.id === "bs-cs");
  const statuses = { "UNIV 1001": "done", "CS 1101": "done", "MATH 1201": "done" };
  const graph = buildPrereqGraph(bscs, courses, statuses);
  const byCode = new Map(graph.nodes.map((n) => [n.code, n]));

  assert.equal(byCode.get("CS 1101").state, "done");
  assert.equal(byCode.get("CS 1102").state, "unlocked"); // needs CS 1111
  assert.equal(byCode.get("CS 1103").state, "locked");   // needs CS 1102
  assert.ok(graph.layers.length >= 3);
  assert.ok(graph.edges.some(([a, b]) => a === "CS 1101" && b === "CS 1102"));

  const path = prereqPath(graph, "CS 1103");
  assert.ok(path.ancestors.has("CS 1102"));
  assert.ok(path.ancestors.has("CS 1101"));
  assert.ok(path.descendants.size >= 1);
});

test("credit timeline tracks cumulative credits, honors thresholds, and safe MD/TSV exports", () => {
  const programs = load("programs").programs;
  const courses = load("courses").courses;
  const genEd = load("general-education");
  const grading = load("grading");
  const bscs = programs.find((p) => p.id === "bs-cs");
  const statuses = { "UNIV 1001": "done", "CS 1101": "done" };
  const a = assignSlots(bscs, genEd, statuses, []);
  const sum = creditSummary(a, courses, statuses, [], bscs);
  const open = openRequirements(a, {}, statuses);
  const plan = scheduleTerms(open, courses, new Set(Object.keys(statuses)), { perTerm: 2 });
  const tl = buildCreditTimeline(plan, courses, sum, { year: 2026, term: 3 }, grading, bscs);

  assert.equal(tl.total, 120);
  assert.equal(tl.startingCredits, 6);
  assert.equal(tl.rows[tl.rows.length - 1].cumulative, 120);
  assert.equal(tl.level, "Bachelor");
  assert.equal(tl.honors[0].label, "Summa Cum Laude");
  assert.equal(tl.honors[0].min, 3.85);
  assert.equal(tl.graduationMinCGPA, 2);

  const md = timelineToMarkdown(tl, bscs.name);
  assert.ok(md.includes("# B.S. Computer Science — Credit Timeline"));
  assert.ok(md.includes("Summa Cum Laude >= 3.85"));
  assert.ok(md.includes("120/120"));

  const tsv = timelineToTsv(tl);
  assert.ok(tsv.startsWith("Term\tCourses\tCredits\tCumulative\tTotal\tProgress%\n"));
  assert.ok(tsv.includes("120\t120\t100%"));
});

test("store falls back to memory when localStorage throws", () => {
  const orig = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    get() { throw new Error("SecurityError"); },
    configurable: true,
  });
  try {
    store.set("v7test", { ok: true });
    assert.deepEqual(store.get("v7test", null), { ok: true });
    store.remove("v7test");
    assert.equal(store.get("v7test", "gone"), "gone");
  } finally {
    if (orig) Object.defineProperty(globalThis, "localStorage", orig);
    else delete globalThis.localStorage;
  }
});
