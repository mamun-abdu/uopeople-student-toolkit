import test from "node:test";
import assert from "node:assert/strict";
import { splitPost, analyzePost } from "../js/lib/discussion.js";
import { daysLeft, unitList, planCourse, planAll, revisionIcs } from "../js/lib/revision.js";

test("discussion: splits at References and counts body words", () => {
  const s = splitPost("Hello world.\n\nReferences\nLee, C. (2021). Title.");
  assert.equal(s.hasRefsHeading, true); assert.equal(s.body.trim(), "Hello world.");
  const a = analyzePost("one two three\nReferences\nLee, C. (2021). A long reference title here.", 5);
  assert.equal(a.words, 3); assert.equal(a.toGo, 2); assert.equal(a.reached, false);
});

test("discussion: matches citations and references both ways", () => {
  const ok = analyzePost("Routines help (Lee & Park, 2021). Smith and Jones (2019) agree.\nReferences\nLee, C., & Park, D. (2021). Routines.\nSmith, A., & Jones, B. (2019). Deadlines.", 2);
  assert.equal(ok.hasCitations, true); assert.equal(ok.references, 2); assert.equal(ok.allMatch, true);
  const bad = analyzePost("Garcia (2022) disagrees (Lee & Park, 2021).\nReferences\nLee, C., & Park, D. (2021). Routines.\nBrown, E. (2020). Other.");
  assert.deepEqual(bad.unmatchedCitations.map((s) => s.replace(/\s+/g, " ")), ["Garcia (2022)"]);
  assert.equal(bad.uncitedRefs.length, 1); assert.match(bad.uncitedRefs[0], /^Brown/);
  const none = analyzePost("No sources here at all.");
  assert.equal(none.hasCitations, false); assert.equal(none.hasRefsHeading, false);
});

test("revision: days left and unit lists", () => {
  assert.equal(daysLeft("2026-12-20", "2026-12-16"), 4);
  assert.equal(daysLeft("", "2026-12-16"), null);
  assert.equal(unitList("3").length, 3);
  assert.deepEqual(unitList("Algebra, Graphs"), ["Algebra", "Graphs"]);
});

test("revision: sessions spread evenly before the exam", () => {
  const p = planCourse({ id: "a", units: "8", exam: "2026-12-20" }, "2026-12-16");
  assert.equal(p.sessions.length, 8);
  assert.equal(p.sessions[0].date, "2026-12-16");
  assert.ok(p.sessions.every((s) => s.date < "2026-12-20"));
  assert.deepEqual([...new Set(p.sessions.map((s) => s.date))], ["2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19"]);
  const few = planCourse({ id: "b", units: "2", exam: "2026-12-22" }, "2026-12-16");
  assert.deepEqual(few.sessions.map((s) => s.date), ["2026-12-16", "2026-12-19"]);
  const today = planCourse({ id: "c", units: "2", exam: "2026-12-16" }, "2026-12-16");
  assert.deepEqual(today.sessions.map((s) => s.date), ["2026-12-16", "2026-12-16"]);
});

test("revision: plan groups by date and .ics has sessions and exams", () => {
  const cs = [{ id: "a", name: "CS 1101", units: "2", exam: "2026-12-18" }, { id: "b", name: "MATH", units: "1", exam: "2026-12-17" }];
  const plan = planAll(cs, "2026-12-16");
  assert.equal(plan[0].date, "2026-12-16"); assert.equal(plan[0].items.length, 2);
  const ics = revisionIcs(cs, "2026-12-16", 0);
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 5);
  assert.match(ics, /SUMMARY:Final exam: CS 1101/);
  assert.match(ics, /DTSTART;VALUE=DATE:20261218/);
});
