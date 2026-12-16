import test from "node:test";
import assert from "node:assert/strict";
import { rubricTotals, draftFeedback, band, EXAMPLE_RUBRIC } from "../js/lib/peer.js";
import { splitPost, analyzePost, fillStarter } from "../js/lib/discussion.js";
import { daysLeft, unitList, planCourse, planAll, revisionIcs } from "../js/lib/revision.js";

test("peer: totals, percentage and clamping", () => {
  const rows = [{ name: "A", max: 30, score: 27 }, { name: "B", max: 20, score: 25 }, { name: "C", max: 10, score: "" }];
  assert.deepEqual(rubricTotals(rows), { total: 47, max: 60, pct: 78.3, scored: 2, count: 3 });
  assert.equal(rubricTotals([]).pct, null);
  assert.equal(band(9, 10), "strong"); assert.equal(band(8, 10), "good"); assert.equal(band(5, 10), "partial"); assert.equal(band(2, 10), "weak"); assert.equal(band("", 10), null);
});

test("peer: feedback draft is kind, specific and includes notes", () => {
  const rows = EXAMPLE_RUBRIC.map((r, i) => ({ ...r, score: [30, 20, 10, 15, 9][i], note: i === 2 ? "The conclusion repeats the intro" : "" }));
  const fb = draftFeedback(rows, "Alex");
  assert.match(fb, /^Hi Alex, thank you for sharing your work\. Your total is 84\/100 \(84%\)\./);
  assert.match(fb, /Content and understanding is strong \(30\/30\)/);
  assert.match(fb, /Organization and clarity is partly developed \(10\/20\)\. .*conclusion repeats the intro\./);
  assert.match(fb, /I hope this feedback helps/);
  assert.match(draftFeedback([{ name: "content", max: 10, score: 10 }]), /\n\nContent is strong/);
});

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

test("discussion: reply starters fill name and topic", () => {
  assert.equal(fillStarter("One question I have is …", { topic: "time management" }), "One question I have is time management");
  assert.equal(fillStarter("Thank you for sharing, … I especially liked …", { peer: "Sam" }), "Thank you for sharing, Sam, I especially liked …");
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
