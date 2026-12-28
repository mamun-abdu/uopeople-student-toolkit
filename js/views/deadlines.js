import { esc, loadData, download, sourceNote } from "../ui.js";
import { weeklyDeadline, learningJournalDeadline, termStatus, termStartMs, countdown, termIcs, OFFSET_MS } from "../lib/deadlines.js";
import { store } from "../store.js";

const DAY = 86400000;
const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone;

export async function render(el) {
  const D = await loadData();
  const cal = D.calendar;
  let tz = store.get("tz", localTz);
  const f = (ms, opts = {}) => new Intl.DateTimeFormat(undefined, { timeZone: tz, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", ...opts }).format(ms);
  const fd = (iso) => new Intl.DateTimeFormat(undefined, { timeZone: "UTC", weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(new Date(iso + "T00:00:00Z"));
  const uo = (ms) => new Intl.DateTimeFormat(undefined, { timeZone: "UTC", weekday: "short", hour: "numeric", minute: "2-digit" }).format(ms - OFFSET_MS);
  const zones = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [localTz, "UTC"];

  function draw() {
    const now = Date.now();
    const ts = termStatus(now, cal);
    const wk = weeklyDeadline(now), lj = learningJournalDeadline(now);
    const weeks = ts ? Array.from({ length: 9 }, (_, i) => { const s = ts.start + i * 7 * DAY; return { n: i + 1, start: s, due: s + 7 * DAY - 10 * 60000 }; }) : [];
    el.innerHTML =
      '<div class="card"><div class="row"><div><label for="tz">Show times in</label><select id="tz">' + zones.map((z) => '<option' + (z === tz ? " selected" : "") + ">" + esc(z) + "</option>").join("") + '</select></div></div><p class="small muted">UoPeople uses UoPeople Time = GMT-5 all year (no daylight saving). Your device time zone: ' + esc(localTz) + ".</p></div>" +
      '<div class="grid g2"><div class="card"><h2>Weekly deadline</h2><div class="clock" id="cd1"></div><p>' + esc(f(wk)) + ' <span class="muted small">(' + esc(uo(wk)) + ' UoPeople Time)</span></p><p class="small muted">The learning week runs Thursday 12:05 am to Wednesday 11:55 pm UoPeople Time; unit work is due by the end of the learning week.</p></div>' +
      '<div class="card"><h2>Next Thursday 11:55 pm</h2><div class="clock" id="cd2"></div><p>' + esc(f(lj)) + '</p><p class="small muted">Learning Journals are due Thursday 11:55 pm UoPeople Time of the week <b>after</b> they are assigned.</p></div></div>' +
      '<div class="card"><h2>' + (ts ? (ts.inTerm ? "Term " + ts.term.term + " · Week " + ts.week + (ts.week === 9 ? " (final exam week)" : " of 8 · plus exam week") : "Next term: Term " + ts.term.term + " starts " + esc(fd(ts.term.start))) : "Term calendar") + "</h2>" +
      (ts ? '<div class="table-wrap"><table><thead><tr><th>Week</th><th>Starts</th><th>Ends / due</th></tr></thead><tbody>' + weeks.map((w) => "<tr" + (ts.inTerm && w.n === ts.week ? ' style="font-weight:700;background:var(--brand-soft)"' : "") + "><td>" + (w.n === 9 ? "9 · Final exam period" : "Unit " + w.n) + "</td><td>" + esc(f(w.start)) + "</td><td>" + esc(w.n === 9 ? "See your syllabus for the exam schedule" : f(w.due)) + "</td></tr>").join("") + "</tbody></table></div>" : "") +
      '<h3>Add deadlines to your calendar</h3><div class="inline" style="flex-wrap:wrap">' + cal.terms.map((t) => '<button class="btn small" data-ics="' + t.term + '">Term ' + t.term + " (" + esc(t.start) + ") .ics</button>").join("") + '</div><p class="small muted">Includes the 8 unit deadlines and learning journal deadlines with a 12-hour reminder. Works with Google Calendar, Outlook, and Apple Calendar.</p></div>' +
      '<div class="card"><h2>Academic calendar ' + esc(cal.academicYear) + '</h2><div class="table-wrap"><table><thead><tr><th></th>' + cal.terms.map((t) => "<th>Term " + t.term + "</th>").join("") + "</tr></thead><tbody>" +
      [["First day of term", "start"], ["Registration opens", "regOpens"], ["Registration closes", "regCloses"], ["Late registration opens", "lateRegOpens"], ["Late registration closes", "lateRegCloses"], ["Last day to drop", "lastDrop"], ["Last day to withdraw", "lastWithdraw"]].map(([l, k]) => "<tr><th>" + l + "</th>" + cal.terms.map((t) => "<td>" + esc(fd(t[k])) + "</td>").join("") + "</tr>").join("") +
      '</tbody></table></div><p class="small muted">Exact registration dates also depend on class standing and program. ' + cal.notes.map(esc).join(" ") + "</p>" + sourceNote(cal) + "</div>";
    tick();
  }
  function tick() {
    const now = Date.now();
    const a = el.querySelector("#cd1"), b = el.querySelector("#cd2");
    if (a) a.textContent = countdown(weeklyDeadline(now) - now).text;
    if (b) b.textContent = countdown(learningJournalDeadline(now) - now).text;
  }
  draw();
  const iv = setInterval(tick, 1000);
  el.addEventListener("change", (e) => { if (e.target.id === "tz") { tz = e.target.value; store.set("tz", tz); draw(); } });
  el.addEventListener("click", (e) => { const b = e.target.closest("[data-ics]"); if (b) { const t = cal.terms.find((x) => x.term === +b.dataset.ics); download("uopeople-term" + t.term + "-" + t.start + ".ics", termIcs(t, cal), "text/calendar"); } });
  return () => clearInterval(iv);
}
