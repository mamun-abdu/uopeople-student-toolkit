import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { assignSlots, openRequirements, scheduleTerms, creditSummary, termLabel, transferMatches } from "../js/lib/planner.js";
import { formatAuthors, inText, formatReference, sentenceCase, checkApa, formatReferenceList, fromCrossref, initials } from "../js/lib/apa.js";
import { standing, neededFor, parseGradesText, requiredForTarget, projectCgpa, maxCourses } from "../js/lib/gradeplanner.js";
import { gpa, honorFor } from "../js/lib/grades.js";
import { weeklyDeadline, termStatus, termIcs } from "../js/lib/deadlines.js";

const load = (p) => JSON.parse(readFileSync(new URL("../data/" + p, import.meta.url)));
const courses = load("courses.json").courses;
const genEd = load("general-education.json");
const programs = load("programs.json").programs;
const grading = load("grading.json");
const calendar = load("calendar.json");
const transfer = load("transfer.json");
const cs = programs.find((p) => p.id === "bs-cs");

test("data: every referenced course exists and prerequisites are known", () => {
  for (const p of programs) {
    for (const s of p.pathway) if (s.course) assert.ok(courses[s.course], s.course);
    for (const c of p.majorElectives) assert.ok(courses[c], c);
  }
  for (const [code, c] of Object.entries(courses)) for (const pre of c.prereqs) assert.ok(courses[pre], code + " -> " + pre);
  assert.equal(cs.pathway.length, 40);
});

test("planner: fresh BS-CS plan respects prerequisites and load", () => {
  const a = assignSlots(cs, genEd, {});
  const items = openRequirements(a);
  assert.equal(items.length, 40);
  const plan = scheduleTerms(items, courses, new Set(), { perTerm: 2 });
  assert.equal(plan.warnings.length, 0);
  assert.ok(plan.terms.length >= 20 && plan.terms.length <= 21);
  const termOf = {};
  plan.terms.forEach((t, i) => t.items.forEach((it) => it.code && (termOf[it.code] = i)));
  for (const [code, t] of Object.entries(termOf)) for (const pre of courses[code]?.prereqs ?? []) if (pre in termOf) assert.ok(termOf[pre] < t, pre + " before " + code);
  for (const t of plan.terms) assert.ok(t.items.length <= 2);
});

test("planner: completed courses fill slots and break terms are skipped", () => {
  const st = { "UNIV 1001": "done", "CS 1101": "done", "CS 1102": "progress", "PSYC 1504": "transfer", "SOC 1502": "done", "POLS 1503": "done" };
  const a = assignSlots(cs, genEd, st);
  const filled = a.slots.filter((s) => s.assigned).map((s) => s.assigned);
  assert.deepEqual(filled.sort(), ["CS 1101", "CS 1102", "POLS 1503", "PSYC 1504", "SOC 1502", "UNIV 1001"].sort()); // third social course -> general elective
  const sum = creditSummary(a, courses, st, [], cs);
  assert.equal(sum.earned, 15); assert.equal(sum.progress, 3); assert.equal(sum.remaining, 102);
  const items = openRequirements(a, {}, st);
  const plan = scheduleTerms(items, courses, new Set(Object.keys(st)), { perTerm: 3, breaks: [1] });
  assert.equal(plan.terms[1].break, true);
  assert.ok(plan.terms[0].items.length === 3);
});

test("planner: term labels roll over the academic year", () => {
  assert.equal(termLabel(2026, 5, 1).label, "AY 2027–28 Term 1");
});

test("planner: Sophia matches only verified mappings", () => {
  const a = assignSlots(cs, genEd, {});
  const m = transferMatches(transfer, a, openRequirements(a));
  assert.ok(m.find((x) => x.sophia === "Introduction to Relational Databases"));
  assert.ok(!m.find((x) => x.sophia === "Business Law"));
});

test("apa: author lists and in-text citations", () => {
  assert.equal(initials("Mary-Jane Anne"), "M.-J. A.");
  const two = [{ family: "Smith", given: "John" }, { family: "Lee", given: "Ann B." }];
  assert.equal(formatAuthors(two), "Smith, J., & Lee, A. B.");
  assert.equal(inText(two, 2020), "(Smith & Lee, 2020)");
  assert.equal(inText(two, 2020, { narrative: true }), "Smith and Lee (2020)");
  const three = [...two, { family: "Khan", given: "R" }];
  assert.equal(inText(three, 2019, { page: "p. 4" }), "(Smith et al., 2019, p. 4)");
  const many = Array.from({ length: 22 }, (_, i) => ({ family: "A" + i, given: "B" }));
  assert.match(formatAuthors(many), /A18, B\., \. \. \. A21, B\.$/);
});

test("apa: journal reference", () => {
  const r = formatReference("journal", { authors: [{ family: "Grady", given: "J. S." }, { family: "Her", given: "M." }], year: 2019, title: "Emotional Intelligence In Online Learning: A Review", journal: "journal of online learning", volume: 12, issue: 3, pages: "45-67", doi: "doi:10.1037/xyz" });
  assert.equal(r.text, "Grady, J. S., & Her, M. (2019). Emotional intelligence in online learning: A review. Journal of Online Learning, 12(3), 45–67. https://doi.org/10.1037/xyz");
  assert.match(r.html, /<i>Journal of Online Learning<\/i>, <i>12<\/i>\(3\)/);
});

test("apa: webpage with group author omits duplicate site name", () => {
  const r = formatReference("webpage", { authors: [{ group: "World Health Organization" }], date: { year: 2023, month: 3, day: 5 }, title: "Mental health", site: "World Health Organization", url: "https://www.who.int/x" });
  assert.equal(r.text, "World Health Organization. (2023, March 5). Mental health. https://www.who.int/x");
});

test("apa: sentence case keeps acronyms", () => {
  assert.equal(sentenceCase("Using SQL In The Cloud: Best Practices"), "Using SQL in the cloud: Best practices");
});

test("apa: checker finds missing refs, et al., ampersand, order and quotes", () => {
  const body = "Smith & Lee (2020) argue this. Others agree (Brown, Green, & White, 2018). \"Learning online needs discipline\" (Khan, 2021).";
  const refs = "Smith, J., & Lee, A. (2020). A title here. Journal, 1(1), 1–2. https://doi.org/1\nBrown, A., Green, B., & White, C. (2018). Another Great Title About Learning. Pub.\nAdams, Z. (2017). Old. Pub.";
  const rules = checkApa(body, refs, { now: new Date("2026-12-16") }).map((i) => i.rule);
  for (const r of ["missing-reference", "et-al", "ampersand", "order", "quote-page", "uncited", "doi-url", "sentence-case", "hanging-indent"]) assert.ok(rules.includes(r), r);
});

test("apa: reference formatter cleans and sorts", () => {
  const out = formatReferenceList("2. Zed, A. (2020). T. doi:10.1/abc\n1. Adams, B. (2019). Retrieved from https://x.org\n1. Adams, B. (2019). Retrieved from https://x.org");
  assert.deepEqual(out, ["Adams, B. (2019). https://x.org", "Zed, A. (2020). T. https://doi.org/10.1/abc"]);
});

test("apa: crossref mapping", () => {
  const d = fromCrossref({ type: "journal-article", author: [{ family: "Doe", given: "Jane" }], issued: { "date-parts": [[2021, 5]] }, title: ["X"], "container-title": ["Y"], volume: "2", DOI: "10.1/z" });
  assert.equal(d.year, 2021); assert.equal(d.journal, "Y"); assert.equal(d.type, "journal");
});

test("grades: CGPA uses catalog points and honors", () => {
  const r = gpa([{ grade: "A-", credits: 3 }, { grade: "C+", credits: 3 }, { grade: "F", credits: 3 }], grading.scale);
  assert.equal(r.gpa, 2); // catalog worked example
  assert.equal(honorFor(3.72, "Bachelor", grading.honors).label, "Magna Cum Laude");
});

test("grade planner: mid-term standing and targets", () => {
  const items = [
    { weight: 40, score: 90, status: "graded" },
    { weight: 40, score: null, status: "future" },
    { weight: 20, score: null, status: "future" },
  ];
  const s = standing(items);
  assert.equal(s.current, 90); assert.equal(s.asShown, 36); assert.equal(s.maxPossible, 96);
  assert.equal(Math.round(neededFor(items, 90).need), 90);
  assert.equal(neededFor(items, 98).status, "impossible");
  assert.equal(neededFor([{ weight: 90, score: 100, status: "graded" }, { weight: 10, score: null, status: "future" }], 60).status, "guaranteed");
});

test("grade planner: parses pasted grades page", () => {
  const txt = "Discussion Forum\t12.94 / 40\nDiscussion Forum Unit 1\t94 / 100\t6.27 / 6.67\nDiscussion Forum Unit 2\t0 / 100\t0 / 6.67\nLearning Activity Unit 1\t- / 10\t0 / 0\nFinal Calculated Grade 43.9 / 100";
  const items = parseGradesText(txt);
  assert.equal(items.length, 2);
  assert.equal(items[0].category, "Discussion Forum");
  assert.equal(items[0].score, 94); assert.equal(items[0].status, "graded");
  assert.equal(items[1].status, "future");
});

test("CGPA projection and reverse mode", () => {
  const p = projectCgpa(3.5, 42, [{ credits: 3, points: 4 }, { credits: 3, points: 3 }]);
  assert.ok(Math.abs(p.newCgpa - (3.5 * 42 + 21) / 48) < 1e-9);
  const r = requiredForTarget(3.0, 30, [{ credits: 3 }, { credits: 3 }], 3.1, grading.scale);
  assert.equal(r.letter.letter, "A-");
  assert.equal(requiredForTarget(3.0, 30, [{ credits: 3 }], 3.5, grading.scale).status, "impossible");
  assert.equal(maxCourses("degree-full-time", 3.1), 4);
  assert.equal(maxCourses("degree-full-time", 1.9), 1);
  assert.equal(maxCourses("foundations", 2.5), 2);
});

test("deadlines: weekly deadline is Wednesday 23:55 GMT-5", () => {
  const now = Date.UTC(2026, 11, 16, 12, 0); // Wed 07:00 GMT-5
  assert.equal(new Date(weeklyDeadline(now)).toISOString(), "2026-12-17T04:55:00.000Z");
  const st = termStatus(now, calendar);
  assert.equal(st.term.term, 2); assert.equal(st.week, 5);
  const ics = termIcs(calendar.terms[2], calendar, { stamp: 0 });
  assert.match(ics, /DTEND:20270204T045500Z/);
});
