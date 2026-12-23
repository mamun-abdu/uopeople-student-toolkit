import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { weeklyDeadline, learningJournalDeadline, termStatus, termIcs, termStartMs, formatInZone, foldLine, nextAt } from "../js/lib/deadlines.js";

const calendar = JSON.parse(readFileSync(new URL("../data/calendar.json", import.meta.url)));

test("catalog term start dates are all Thursdays (learning week starts Thursday)", () => {
  for (const t of calendar.terms) assert.equal(new Date(t.start + "T12:00:00Z").getUTCDay(), 4, t.start);
});

test("weekly deadline is Wednesday 23:55 GMT-5, strictly after now", () => {
  const due = Date.UTC(2026, 11, 17, 4, 55); // Wed Dec 16 23:55 GMT-5
  assert.equal(weeklyDeadline(Date.UTC(2026, 11, 16, 12)), due);
  assert.equal(weeklyDeadline(due - 1), due);
  assert.equal(weeklyDeadline(due), due + 7 * 864e5); // at the deadline the next week starts
  assert.equal(learningJournalDeadline(Date.UTC(2026, 11, 16, 12)), due + 864e5);
  assert.equal(nextAt(Date.UTC(2026, 11, 13, 0), 3, 23, 55), due); // from Sunday
});

test("deadline shown correctly in other time zones, including DST", () => {
  const winter = weeklyDeadline(Date.UTC(2027, 0, 4)); // January
  const summer = weeklyDeadline(Date.UTC(2027, 6, 5)); // July
  assert.equal(formatInZone(winter, "Asia/Dhaka"), "Thu 10:55");
  assert.equal(formatInZone(winter, "America/New_York"), "Wed 23:55"); // EST = GMT-5
  assert.equal(formatInZone(summer, "America/New_York"), "Thu 00:55"); // EDT = GMT-4, UoPeople stays GMT-5
  assert.equal(formatInZone(summer, "Europe/London"), "Thu 05:55");
  assert.equal(formatInZone(winter, "Europe/London"), "Thu 04:55");
  assert.equal(formatInZone(winter, "Asia/Kolkata"), "Thu 10:25");
  assert.equal(formatInZone(winter, "Pacific/Auckland"), "Thu 17:55"); // NZDT
  assert.equal(formatInZone(winter, "America/Los_Angeles"), "Wed 20:55");
});

test("term status: week numbers and gaps between terms", () => {
  const t2 = calendar.terms[1];
  const start = termStartMs(t2);
  assert.equal(new Date(start).toISOString(), "2026-11-12T05:05:00.000Z");
  assert.equal(termStatus(start, calendar).week, 1);
  assert.equal(termStatus(start + 7 * 864e5 - 1, calendar).week, 1);
  assert.equal(termStatus(start + 7 * 864e5, calendar).week, 2);
  assert.equal(termStatus(Date.UTC(2026, 11, 16, 12), calendar).week, 5);
  assert.equal(termStatus(start + 8 * 7 * 864e5 + 1, calendar).week, 9);
  const gap = termStatus(start + 9 * 7 * 864e5 + 1000, calendar);
  assert.equal(gap.inTerm, false); assert.equal(gap.term.term, 3);
});

test(".ics output is valid iCalendar", () => {
  const ics = termIcs(calendar.terms[2], calendar, { stamp: Date.UTC(2026, 11, 16) });
  assert.ok(ics.endsWith("\r\n"));
  assert.ok(!/[^\r]\n/.test(ics), "all line breaks are CRLF");
  const lines = ics.split("\r\n").slice(0, -1);
  for (const l of lines) assert.ok(new TextEncoder().encode(l).length <= 75, "line too long: " + l);
  const unfolded = ics.replace(/\r\n /g, "").split("\r\n").filter(Boolean);
  assert.equal(unfolded[0], "BEGIN:VCALENDAR"); assert.equal(unfolded.at(-1), "END:VCALENDAR");
  assert.ok(unfolded.includes("VERSION:2.0")); assert.ok(unfolded.some((l) => l.startsWith("PRODID:")));
  const count = (k) => unfolded.filter((l) => l === k).length;
  assert.equal(count("BEGIN:VEVENT"), 18); assert.equal(count("END:VEVENT"), 18);
  assert.ok(unfolded.some((l) => l.startsWith("SUMMARY:Final Exam period opens")));
  const noExams = termIcs(calendar.terms[2], calendar, { exams: false, stamp: Date.UTC(2026, 11, 16) });
  assert.equal((noExams.match(/BEGIN:VEVENT/g) || []).length, 16);
  assert.equal(count("BEGIN:VALARM"), count("END:VALARM"));
  const uids = unfolded.filter((l) => l.startsWith("UID:"));
  assert.equal(new Set(uids).size, uids.length);
  for (const l of unfolded.filter((x) => /^(DTSTART|DTEND|DTSTAMP):/.test(x))) assert.match(l, /:\d{8}T\d{6}Z$/);
  assert.ok(unfolded.includes("DTEND:20270204T045500Z")); // Unit 1: Wed Feb 3, 2027 23:55 GMT-5
  assert.ok(unfolded.includes("DTEND:20270325T045500Z")); // Unit 8
  assert.ok(unfolded.some((l) => l.startsWith("SUMMARY:Unit 1 deadline")));
  assert.ok(unfolded.some((l) => /DESCRIPTION:.*GMT-5/.test(l)));
});

test("line folding keeps multi-byte characters intact", () => {
  const long = "DESCRIPTION:" + "সময় ".repeat(30);
  const folded = foldLine(long);
  for (const l of folded.split("\r\n")) assert.ok(new TextEncoder().encode(l).length <= 75);
  assert.equal(folded.replace(/\r\n /g, ""), long);
});
