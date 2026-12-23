// UoPeople time is fixed GMT-5 (no daylight saving). All maths is done in UTC milliseconds.

export const OFFSET_MS = 5 * 3600 * 1000;
const DAY = 86400000;

/** Date object whose UTC fields equal the wall-clock time in UoPeople Time. */
function toUo(ms) { return new Date(ms - OFFSET_MS); }
/** UTC ms for a UoPeople wall-clock time. */
export function fromUo(y, m, d, hh = 0, mm = 0) { return Date.UTC(y, m, d, hh, mm) + OFFSET_MS; }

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
  return new Intl.DateTimeFormat("en-US", { timeZone, ...opts }).format(ms);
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
