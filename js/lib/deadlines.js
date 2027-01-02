// UoPeople time is fixed GMT-5 (no daylight saving). All maths is done in UTC milliseconds.

export const OFFSET_MS = 5 * 3600 * 1000;
export const UO_OFFSET = "-05:00";
export const UO_ZONE = "Etc/GMT+5";
const DAY = 86400000;
const pad2 = (n) => String(n).padStart(2, "0");

/** Explicit ISO-8601 timestamp anchored to UoPeople Time (fixed UTC-5, no DST). Month m is 0-indexed. */
export function uoIso(y, m, d, hh = 0, mm = 0) {
  const norm = new Date(Date.UTC(y, m, d, hh, mm));
  return norm.getUTCFullYear() + "-" + pad2(norm.getUTCMonth() + 1) + "-" + pad2(norm.getUTCDate()) +
    "T" + pad2(norm.getUTCHours()) + ":" + pad2(norm.getUTCMinutes()) + ":00" + UO_OFFSET;
}

/** Parse an explicit UTC-5 ISO-8601 timestamp to epoch milliseconds. */
export function parseUoIso(iso) {
  if (typeof iso !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?-05:00$/.test(iso)) {
    throw new RangeError("Expected ISO timestamp with explicit -05:00 offset: " + iso);
  }
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) throw new RangeError("Invalid UTC-5 timestamp: " + iso);
  return ms;
}

/** Date object whose UTC fields equal the wall-clock time in UoPeople Time. */
function toUo(ms) { return new Date(ms - OFFSET_MS); }
/** UTC ms for a UoPeople wall-clock time, anchored to an explicit -05:00 ISO instant. */
export function fromUo(y, m, d, hh = 0, mm = 0) { return parseUoIso(uoIso(y, m, d, hh, mm)); }

/** Next weekday occurrence (0=Sun..6=Sat) at hh:mm UoPeople Time, strictly after now. */
export function nextAt(nowMs, weekday, hh, mm) {
  const u = toUo(nowMs);
  let ms = fromUo(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), hh, mm);
  let diff = (weekday - u.getUTCDay() + 7) % 7;
  ms += diff * DAY;
  if (ms <= nowMs) ms += 7 * DAY;
  return ms;
}

export function weeklyDeadline(nowMs) { return nextAt(nowMs, 3, 23, 55); }
export function learningJournalDeadline(nowMs) { return nextAt(nowMs, 4, 23, 55); }

export function parseDay(iso) { const [y, m, d] = iso.split("-").map(Number); return { y, m: m - 1, d }; }

/** Term start = Thursday 00:05 UoPeople Time on the calendar's first day. */
export function termStartMs(term) { const { y, m, d } = parseDay(term.start); return fromUo(y, m, d, 0, 5); }

/** Which term/week we are in (week 1-9), or the next term if between terms. */
export function termStatus(nowMs, calendar) {
  const weeks = calendar.termWeeks || 9;
  for (const t of calendar.terms) {
    const start = termStartMs(t);
    const end = start + weeks * 7 * DAY;
    if (nowMs >= start && nowMs < end) return { term: t, week: Math.floor((nowMs - start) / (7 * DAY)) + 1, inTerm: true, start, end };
  }
  const next = calendar.terms.find((t) => termStartMs(t) > nowMs);
  return next ? { term: next, week: 0, inTerm: false, start: termStartMs(next), end: termStartMs(next) + weeks * 7 * DAY } : null;
}

export function countdown(ms) {
  if (ms < 0) ms = 0;
  const d = Math.floor(ms / DAY), h = Math.floor((ms % DAY) / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000);
  return { d, h, m, s, text: (d ? d + "d " : "") + h + "h " + String(m).padStart(2, "0") + "m " + String(s).padStart(2, "0") + "s" };
}

function icsDate(ms) { return new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); }
/** Format an instant as wall-clock text in an IANA time zone (DST handled by Intl). */
export function formatInZone(ms, timeZone, opts = { weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }) {
  const tz = timeZone || "UTC";
  return new Intl.DateTimeFormat("en-US", { timeZone: tz, ...opts }).format(ms);
}

/** Format an instant in an explicit IANA zone with a clear zone label. */
export function formatDeadline(ms, timeZone, opts = { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) {
  const tz = timeZone || "UTC";
  const text = formatInZone(ms, tz, opts);
  return { text, zone: tz, label: text + " (" + tz + ")" };
}

/** RFC 5545 line folding: lines longer than 75 octets continue on the next line after a space. */
export function foldLine(line) {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out = []; let cur = "", limit = 75;
  for (const ch of line) {
    if (enc.encode(cur + ch).length > limit) { out.push(cur); cur = ch; limit = 74; }
    else cur += ch;
  }
  out.push(cur);
  return out.join("\r\n ");
}

function esc(s) { return String(s).replace(/[\\,;]/g, (c) => "\\" + c).replace(/\n/g, "\\n"); }

/** iCalendar file with the unit deadlines (and journal deadlines) of one term. */
export function termIcs(term, calendar, { journals = true, exams = true, stamp = Date.now() } = {}) {
  const start = termStartMs(term);
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//uopeople-student-toolkit//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:UoPeople Term " + term.term + " deadlines"];
  const ev = (uid, ms, title, desc) => lines.push("BEGIN:VEVENT", "UID:" + uid + "@uopeople-student-toolkit", "DTSTAMP:" + icsDate(stamp), "DTSTART:" + icsDate(ms - 30 * 60000), "DTEND:" + icsDate(ms), "SUMMARY:" + esc(title), "DESCRIPTION:" + esc(desc), "BEGIN:VALARM", "TRIGGER:-PT12H", "ACTION:DISPLAY", "DESCRIPTION:" + esc(title), "END:VALARM", "END:VEVENT");
  for (let w = 1; w <= 8; w++) {
    const due = start + (w * 7 - 1) * DAY + (23 * 60 + 50) * 60000; // Wednesday 23:55 (start is Thu 00:05)
    ev("t" + term.term + "-" + term.start + "-u" + w, due, "Unit " + w + " deadline (UoPeople)", "Unit " + w + " work due 11:55 pm UoPeople Time (GMT-5). Check your syllabus.");
    if (journals) ev("t" + term.term + "-" + term.start + "-lj" + w, due + DAY, "Learning Journal " + w + " due", "Learning Journal for Unit " + w + " due Thursday 11:55 pm UoPeople Time (GMT-5).");
  }
  if (exams) {
    const examStart = start + 8 * 7 * DAY; // Thursday 00:05 Week 9
    const examEnd = start + (8 * 7 + 3) * DAY + (23 * 60 + 50) * 60000; // Sunday 23:55 Week 9
    ev("t" + term.term + "-" + term.start + "-exam-open", examStart + 30 * 60000, "Final Exam period opens (UoPeople)", "Week 9 Final Exam window opens Thursday 12:05 am UoPeople Time (GMT-5). Check your course syllabus for exact exam hours.");
    ev("t" + term.term + "-" + term.start + "-exam-close", examEnd, "Final Exam period closes (UoPeople)", "Week 9 Final Exam window closes Sunday 11:55 pm UoPeople Time (GMT-5). Submit before the cutoff.");
  }
  lines.push("END:VCALENDAR");
  return lines.map(foldLine).join("\r\n") + "\r\n";
}

const DUE_OFFSET = (6 * 24 * 60 + 23 * 60 + 50) * 60000; // Thursday 00:05 to Wednesday 23:55

/** Deadlines for one unit (1-8): the unit itself and its Learning Journal a day later. */
export function unitDue(start, unit) { return start + (unit - 1) * 7 * DAY + DUE_OFFSET; }
export function journalDue(start, unit) { return unitDue(start, unit) + DAY; }
/** Final exam window: Thursday 00:05 to Sunday 23:55 of week 9. */
export function examWindow(start) { const open = start + 56 * DAY; return { open, close: open + 4 * DAY - 10 * 60000 }; }

/**
 * The next real deadline on the academic calendar, unlike weeklyDeadline which
 * keeps counting down to Wednesdays in exam week and between terms.
 */
export function nextDeadline(nowMs, calendar) {
  for (const term of calendar.terms) {
    const start = termStartMs(term);
    for (let u = 1; u <= 8; u++) {
      const due = unitDue(start, u);
      if (due > nowMs) return { kind: "unit", term, unit: u, due, from: start + (u - 1) * 7 * DAY, start };
    }
    const ex = examWindow(start);
    if (ex.close > nowMs) return { kind: "exam", term, unit: 9, due: ex.close, from: ex.open, start };
  }
  return null;
}

/** The next Learning Journal deadline, or null when none is left on the calendar. */
export function nextJournal(nowMs, calendar) {
  for (const term of calendar.terms) {
    const start = termStartMs(term);
    for (let u = 1; u <= 8; u++) {
      const due = journalDue(start, u);
      if (due > nowMs) return { term, unit: u, due };
    }
  }
  return null;
}

/** Calendar date (YYYY-MM-DD) in UoPeople Time. */
export function uoDay(ms) { return toUo(ms).toISOString().slice(0, 10); }

export const CAL_EVENTS = [["regOpens", "Registration opens"], ["regCloses", "Registration closes"], ["lateRegOpens", "Late registration opens"], ["lateRegCloses", "Late registration closes"], ["start", "Term starts"], ["lastDrop", "Last day to drop a course"], ["lastWithdraw", "Last day to withdraw"], ["exams", "Final exams open"], ["gradesBy", "Grades published by"]];

/** Upcoming academic calendar dates. "Today" follows UoPeople Time, not UTC. */
export function upcomingDates(calendar, nowMs, n = 4) {
  const today = uoDay(nowMs), out = [];
  for (const t of calendar.terms) {
    const all = { ...t, exams: uoDay(examWindow(termStartMs(t)).open) };
    for (const [k, label] of CAL_EVENTS) if (all[k] && all[k] >= today) out.push({ date: all[k], label, term: t.term });
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : 1)).slice(0, n);
}

/** Short countdown without seconds: "2d 6h" or "40m". */
export function timeLeft(ms) {
  const { d, h, m } = countdown(ms);
  if (ms < 60000) return "under 1m";
  return d ? d + "d " + h + "h" : h ? h + "h " + m + "m" : m + "m";
}
