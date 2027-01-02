import { esc, loadFile, download, sourceNote, toast, fmtDay, fmtTime, userZone, redrawSoon } from "../ui.js";
import { weeklyDeadline, nextDeadline, nextJournal, termStatus, termStartMs, unitDue, journalDue, examWindow, uoDay, timeLeft, termIcs, CAL_EVENTS } from "../lib/deadlines.js";
import { store } from "../store.js";

const DAY = 86400000;
const SHORT = { weekday: "short", hour: "numeric", minute: "2-digit" };

export function zoneSelect(tz) {
  const local = userZone("");
  const zones = [...new Set([tz, local, "UTC", ...(Intl.supportedValuesOf ? Intl.supportedValuesOf("timeZone") : [])])];
  return '<select id="tz">' + zones.map((z) => '<option value="' + esc(z) + '"' + (z === tz ? " selected" : "") + ">" + esc(z.replace(/_/g, " ")) + (z === local ? " (this device)" : "") + "</option>").join("") + "</select>";
}

export async function render(el) {
  const cal = await loadFile("calendar");
  let tz = userZone(store.get("tz", ""));
  const now0 = Date.now();
  const first = nextDeadline(now0, cal);
  let pick = first ? first.term.term : cal.terms[cal.terms.length - 1].term;
  let journals = true;

  function draw() {
    const now = Date.now(), today = uoDay(now);
    const n = nextDeadline(now, cal), j = nextJournal(now, cal), ts = termStatus(now, cal);
    const t = cal.terms.find((x) => x.term === pick), start = termStartMs(t), ex = examWindow(start);
    const f = (ms) => esc(fmtTime(ms, tz));
    const item = (label, ms) => "<div><dt>" + label + '</dt><dd><b data-left="' + ms + '">' + timeLeft(ms - now) + "</b> " + f(ms) + "</dd></div>";
    const rows = Array.from({ length: 8 }, (_, i) => {
      const u = i + 1, due = unitDue(start, u);
      const cur = now >= start + i * 7 * DAY && now < due;
      return "<tr" + (cur ? ' class="cur" aria-current="true"' : due < now ? ' class="past"' : "") + '><th scope="row">Unit ' + u + "</th><td>" + f(start + i * 7 * DAY) + "</td><td><b>" + f(due) + "</b></td><td>" + f(journalDue(start, u)) + "</td></tr>";
    }).join("");
    const events = CAL_EVENTS.filter(([k]) => t[k]).sort((a, b) => (t[a[0]] < t[b[0]] ? -1 : 1));
    el.innerHTML =
      '<dl class="facts">' + (n ? item(n.kind === "exam" ? "Final exams close" : "Unit " + n.unit + " (Term " + n.term.term + ")", n.due) + item("Unit " + j.unit + " Learning Journal", j.due) : item("End of the UoPeople week", weeklyDeadline(now))) + '<div><dt>UoPeople Time now</dt><dd data-clock>' + esc(fmtTime(now, "Etc/GMT+5", SHORT)) + "</dd></div></dl>" +
      '<div class="row"><div><label for="tz">Show times in</label>' + zoneSelect(tz) + '</div><div><label for="term">Term</label><select id="term">' + cal.terms.map((x) => '<option value="' + x.term + '"' + (x.term === pick ? " selected" : "") + ">Term " + x.term + ", starts " + fmtDay(x.start, { month: "short", day: "numeric", year: "numeric" }) + (ts?.inTerm && ts.term.term === x.term ? " (now)" : "") + "</option>").join("") + "</select></div></div>" +
      '<section class="card"><h2>Term ' + t.term + ' deadlines <span class="tz-tag" data-tz="' + esc(tz) + '">' + esc(tz) + '</span></h2>' +
      '<div class="inline"><button class="btn primary" type="button" id="ics">Download for my calendar</button><label class="inline"><input type="checkbox" id="lj"' + (journals ? " checked" : "") + "> Include Learning Journals</label></div>" +
      '' +
      '<div class="table-wrap"><table class="sched"><thead><tr><th>Unit</th><th>Opens</th><th>Work due</th><th>Learning Journal due</th></tr></thead><tbody>' + rows +
      '<tr><th scope="row">Finals</th><td>' + f(ex.open) + "</td><td><b>" + f(ex.close) + '</b></td><td class="muted">None</td></tr></tbody></table></div>' +
      '<p class="small muted">Every unit closes Wednesday 11:55 PM UoPeople Time (GMT-5, no daylight saving). Learning Journals get one more day. Final exams run Thursday 12:05 AM to Sunday 11:55 PM of week 9. If your syllabus says something else, go by the syllabus. The download is an .ics file for Google, Apple or Outlook calendar, with a reminder 12 hours before each deadline.</p>' +
      '</section>' +
      '<section class="card"><h2>Term ' + t.term + ' dates</h2><ul class="ledger wide">' + events.map(([k, l]) => '<li' + (t[k] < today ? ' class="past"' : "") + '><time datetime="' + t[k] + '">' + fmtDay(t[k], { weekday: "short", month: "short", day: "numeric", year: "numeric" }) + "</time><span>" + l + "</span></li>").join("") + "</ul>" +
      '<p class="small muted">Dates are in UoPeople Time. Registration opens on different days by class standing and program, and late registration has fewer seats.</p>' + sourceNote(cal) + "</section>";
  }
  draw();
  el.addEventListener("change", (e) => {
    if (e.target.id === "tz") { tz = e.target.value; store.set("tz", tz); }
    else if (e.target.id === "term") pick = +e.target.value;
    else { if (e.target.id === "lj") journals = e.target.checked; return; }
    redrawSoon(el, draw);
  });
  el.addEventListener("click", (e) => {
    if (e.target.id !== "ics") return;
    const t = cal.terms.find((x) => x.term === pick);
    download("uopeople-term-" + t.term + "-" + t.start + ".ics", termIcs(t, cal, { journals }), "text/calendar");
    toast("Calendar file downloaded");
  });
  const iv = setInterval(() => {
    const now = Date.now();
    el.querySelectorAll("[data-left]").forEach((s) => { s.textContent = timeLeft(+s.dataset.left - now); });
    el.querySelector("[data-clock]").textContent = fmtTime(now, "Etc/GMT+5", SHORT);
  }, 20000);
  return () => clearInterval(iv);
}
