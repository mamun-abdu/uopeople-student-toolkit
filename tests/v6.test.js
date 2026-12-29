import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { nextDeadline, nextJournal, examWindow, upcomingDates, termStartMs, termIcs, timeLeft } from "../js/lib/deadlines.js";
import { planCourse } from "../js/lib/revision.js";
import { defaultStart } from "../js/lib/progress.js";
import { openWeek, setStep, stepOf, progress, journalDone, setJournal, editLists, tasksOf, DEFAULT_TASKS } from "../js/lib/tracker.js";
import { splitPost, countWords } from "../js/lib/discussion.js";
import { journalDue } from "../js/lib/deadlines.js";
import { gpa } from "../js/lib/grades.js";

const load = (p) => JSON.parse(readFileSync(new URL("../data/" + p, import.meta.url)));
const cal = load("calendar.json");
const iso = (ms) => new Date(ms).toISOString();

test("GPA matches the worked example in the catalog", () => {
  const r = gpa(["A-", "C+", "F"].map((grade) => ({ grade, credits: 3 })), load("grading.json").scale);
  assert.equal(r.points.toFixed(2), "18.00");
  assert.equal(r.gpa.toFixed(2), "2.00");
});

test("next deadline follows the term: units, exam window, then the next term", () => {
  const a = nextDeadline(Date.UTC(2026, 11, 29, 6), cal);
  assert.equal(a.unit, 7);
  assert.equal(iso(a.due), "2026-12-31T04:55:00.000Z");
  const exam = nextDeadline(Date.UTC(2027, 0, 8), cal);
  assert.equal(exam.kind, "exam");
  assert.equal(iso(exam.due), "2027-01-11T04:55:00.000Z");
  const after = nextDeadline(Date.UTC(2027, 0, 12), cal);
  assert.equal(after.term.term, 3);
  assert.equal(after.unit, 1);
  assert.equal(nextDeadline(Date.UTC(2028, 0, 1), cal), null);
});

test("next journal skips weeks with no Learning Journal", () => {
  const j = nextJournal(Date.UTC(2027, 0, 9), cal);
  assert.equal(j.term.term, 3);
  assert.equal(j.unit, 1);
});

test("exam window matches the catalog calendar and the .ics export", () => {
  const w = examWindow(termStartMs(cal.terms[0]));
  assert.equal(iso(w.open), "2026-10-29T05:05:00.000Z");
  assert.equal(iso(w.close), "2026-11-02T04:55:00.000Z");
  assert.match(termIcs(cal.terms[0], cal), /DTEND:20261102T045500Z/);
});

test("calendar dates stay listed until the day ends in UoPeople Time", () => {
  assert.equal(upcomingDates(cal, Date.UTC(2026, 11, 31, 2))[0].label, "Registration closes");
});

test("short countdown", () => {
  assert.equal(timeLeft(50 * 3600000), "2d 2h");
  assert.equal(timeLeft(40 * 60000), "40m");
});

test("revision sessions stay on their planned day", () => {
  const c = { id: "a", units: "2", exam: "2027-01-07", from: "2026-12-28" };
  assert.deepEqual(planCourse(c, "2026-12-30").sessions.map((s) => s.date), ["2026-12-28", "2027-01-02"]);
  assert.equal(planCourse(c, "2026-12-30").daysLeft, 8);
});

test("planner starts in the next year once the calendar has run out", () => {
  assert.deepEqual(defaultStart(null), { year: 2027, term: 1 });
});

const NOW = Date.UTC(2026, 11, 29, 6), DUE = Date.UTC(2026, 11, 31, 4, 55);

test("a v5 checklist keeps its ticks and its Learning Journal", () => {
  const old = { courses: ["CS 1101"], tasks: ["Self-quiz", "Learning journal"], weekKey: String(DUE), done: { "0:0": true, "0:1": true } };
  const st = openWeek(old, NOW);
  assert.equal(tasksOf(st, 0).length, 1);
  assert.deepEqual(progress(st), { done: 1, total: 1 });
  assert.ok(journalDone(st, DUE + 864e5, "CS 1101"));
});

test("three-step tasks, rollover and per-course history", () => {
  const st = openWeek(null, NOW);
  editLists(st, ["A", "B"], DEFAULT_TASKS);
  setStep(st, 0, 2, 2);
  assert.equal(progress(st).done, 0);
  setStep(st, 0, 2, 3);
  assert.equal(progress(st).done, 1);
  editLists(st, ["C", "A"], DEFAULT_TASKS);
  assert.equal(stepOf(st, 1, 2), 3);
  st.off.A = [DEFAULT_TASKS[0]];
  assert.equal(tasksOf(st, 1).length, DEFAULT_TASKS.length - 1);
  const next = openWeek(st, NOW + 7 * 864e5);
  assert.equal(progress(next).done, 0);
  assert.equal(next.history[String(DUE)].A.done.length, 1);
  setJournal(next, journalDue(termStartMs(cal.terms[1]), 7), "A", true);
  assert.equal(next.history[String(DUE)].A.done.length, 1);
});

test("word count ignores Reference: headings", () => {
  assert.equal(countWords(splitPost("One two three\nReference:\nSmith, A. (2020). Title.").body), 3);
});
