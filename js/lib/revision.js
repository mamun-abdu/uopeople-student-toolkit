// Final Exam Countdown & Revision Planner: spreads revision sessions over the days left.
import { foldLine } from "./deadlines.js";

const DAY = 86400000;
export const dayNum = (iso) => { const [y, m, d] = String(iso).split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / DAY); };
export const isoOf = (n) => new Date(n * DAY).toISOString().slice(0, 10);
export const todayIso = (d = new Date()) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

export function daysLeft(exam, today) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(exam || ""))) return null;
  return dayNum(exam) - dayNum(today);
}

export function unitList(units) {
  if (Array.isArray(units)) return units.map((u) => String(u).trim()).filter(Boolean);
  const s = String(units || "").trim();
  if (/^\d+$/.test(s)) return Array.from({ length: Math.min(30, Math.max(1, +s)) }, (_, i) => "Unit " + (i + 1));
  return s.split(/\n|,/).map((u) => u.trim()).filter(Boolean);
}

/**
 * Spread one course's units across the revision days: from today up to the day before the exam.
 * If the exam is today (or past), sessions fall on the exam day itself. Units are spread evenly;
 * with fewer days than units, several units share a day.
 */
export function planCourse(course, today) {
  const units = unitList(course.units ?? 8);
  const left = daysLeft(course.exam, today);
  if (left === null || !units.length) return { daysLeft: left, sessions: [] };
  // Anchor the plan to the day it was made so sessions don't slide forward every morning.
  const anchored = /^\d{4}-\d{2}-\d{2}$/.test(course.from || "") && course.from < today ? course.from : today;
  const span = dayNum(course.exam) - dayNum(anchored);
  const n = Math.max(1, span); // revision days; exam day only if no days remain
  const start = span > 0 ? dayNum(anchored) : dayNum(course.exam);
  const sessions = units.map((u, i) => ({ unit: u, date: isoOf(start + Math.floor((i * n) / units.length)), key: course.id + "|" + u }));
  return { daysLeft: left, sessions };
}

/** All sessions of all courses grouped by date, sorted. */
export function planAll(courses, today) {
  const byDate = new Map();
  for (const c of courses || []) for (const s of planCourse(c, today).sessions) {
    if (!byDate.has(s.date)) byDate.set(s.date, []);
    byDate.get(s.date).push({ ...s, course: c.name || "Course", courseId: c.id });
  }
  return [...byDate.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, items]) => ({ date, items }));
}

const escIcs = (s) => String(s).replace(/[\\,;]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
const d8 = (n) => isoOf(n).replace(/-/g, "");

/** All-day iCalendar events for each revision session and each exam. */
export function revisionIcs(courses, today, stamp = Date.now()) {
  const dt = new Date(stamp).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//uopeople-student-toolkit//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Final exam revision"];
  const ev = (uid, day, title, desc) => lines.push("BEGIN:VEVENT", "UID:" + uid + "@uopeople-student-toolkit", "DTSTAMP:" + dt, "DTSTART;VALUE=DATE:" + d8(day), "DTEND;VALUE=DATE:" + d8(day + 1), "SUMMARY:" + escIcs(title), "DESCRIPTION:" + escIcs(desc), "END:VEVENT");
  for (const c of courses || []) {
    if (daysLeft(c.exam, today) === null) continue;
    planCourse(c, today).sessions.forEach((s, i) => ev("rev-" + c.id + "-" + i, dayNum(s.date), "Review " + (c.name || "course") + ": " + s.unit, "Revision session from Termwise."));
    ev("exam-" + c.id, dayNum(c.exam), "Final exam: " + (c.name || "course"), "Check the exam time and rules in your course.");
  }
  lines.push("END:VCALENDAR");
  return lines.map(foldLine).join("\r\n") + "\r\n";
}
