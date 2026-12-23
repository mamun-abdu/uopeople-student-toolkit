import test from "node:test";
import assert from "node:assert/strict";
import { mdToHtml, extractTags, searchNotes, exportNotes, sessionTotals, fmtMin } from "../js/lib/study.js";

test("markdown: headings, emphasis, lists, links, and HTML is escaped", () => {
  const h = mdToHtml("# Title\n**bold** and *it*\n- a\n- b\n1. one\n[UoPeople](https://www.uopeople.edu)\n<script>x</script>");
  assert.match(h, /<h3>Title<\/h3>/);
  assert.match(h, /<strong>bold<\/strong> and <em>it<\/em>/);
  assert.match(h, /<ul><li>a<\/li><li>b<\/li><\/ul><ol><li>one<\/li><\/ol>/);
  assert.match(h, /<a href="https:\/\/www.uopeople.edu" target="_blank" rel="noopener noreferrer">UoPeople<\/a>/);
  assert.ok(!h.includes("<script>"));
  assert.ok(!mdToHtml("[x](javascript:alert(1))").includes("href"));
});

test("tags: hashtags only, headings and apostrophes are not tags", () => {
  assert.deepEqual(extractTags("# Heading\nRead this #Exam and #week-3, it's #exam"), ["exam", "week-3"]);
});

test("notes search and export", () => {
  const st = { courses: ["CS 2205", "MATH 1280"], data: { "0:2": "Flexbox notes #css", "1:1": "Mean and median", "0:1": "HTML basics" } };
  assert.equal(searchNotes(st, "median").length, 1);
  assert.equal(searchNotes(st, "", "css")[0].key, "0:2");
  assert.equal(searchNotes(st, "cs 2205").length, 2);
  const md = exportNotes(st, "md");
  assert.ok(md.indexOf("### Unit 1") < md.indexOf("### Unit 2"));
  assert.match(exportNotes(st, "txt"), /MATH 1280\n=========/);
});

test("timer totals: today, last 7 days, per course", () => {
  const now = new Date(2026, 11, 16, 20, 0).getTime();
  const s = [{ t: now - 3600e3, min: 25, course: "CS 2205" }, { t: now - 2 * 864e5, min: 50, course: "" }, { t: now - 10 * 864e5, min: 25, course: "X" }];
  const r = sessionTotals(s, now);
  assert.equal(r.todayMin, 25); assert.equal(r.weekMin, 75);
  assert.deepEqual(r.byCourse, { "CS 2205": 25, "No course": 50 });
  assert.equal(r.days.length, 7); assert.equal(r.days[6].min, 25);
  assert.equal(fmtMin(75), "1h 15m");
});
