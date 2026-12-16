import { store } from "../store.js";
import { esc, download, toast } from "../ui.js";
import { planCourse, planAll, daysLeft, revisionIcs, todayIso, unitList, dayNum } from "../lib/revision.js";

const fmtDate = (iso) => new Intl.DateTimeFormat(undefined, { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" }).format(new Date(iso + "T00:00:00Z"));
const leftText = (n) => n === null ? "Set an exam date" : n < 0 ? "Exam passed" : n === 0 ? "Exam today" : n === 1 ? "1 day left" : n + " days left";

export async function render(el) {
  const st = store.get("revision", { courses: [], done: {} });
  const save = () => store.set("revision", st);
  const today = todayIso();
  function draw() {
    const dated = st.courses.filter((c) => daysLeft(c.exam, today) !== null);
    const upcoming = dated.map((c) => daysLeft(c.exam, today)).filter((n) => n >= 0).sort((a, b) => a - b);
    const plan = planAll(dated, today);
    const all = plan.flatMap((d) => d.items);
    const done = all.filter((s) => st.done[s.key]).length;
    el.innerHTML =
      '<div class="note">Enter the exam date shown in each course. UoPeople final exams are held in the last week of the term, but exact days and times vary, so check your course.</div>' +
      '<div class="card"><h2>Your exams</h2><div class="table-wrap"><table><thead><tr><th>Course</th><th style="width:170px">Exam date</th><th style="width:150px">Units to revise</th><th>Countdown</th><th></th></tr></thead><tbody>' +
      (st.courses.length ? st.courses.map((c, i) => { const p = planCourse(c, today); const n = p.sessions.length; const d = p.sessions.filter((s) => st.done[s.key]).length; return '<tr><td><input aria-label="Course name" data-i="' + i + '" data-f="name" value="' + esc(c.name) + '" placeholder="e.g. CS 1101"></td><td><input aria-label="Exam date" type="date" data-i="' + i + '" data-f="exam" value="' + esc(c.exam) + '"></td><td><input aria-label="Units to revise (a number, or topics separated by commas)" data-i="' + i + '" data-f="units" value="' + esc(c.units) + '"></td><td><b>' + leftText(p.daysLeft) + '</b>' + (n ? '<div class="small muted">' + d + " / " + n + ' revised</div>' : "") + '</td><td><button class="btn small" data-rm="' + i + '" aria-label="Remove course">✕</button></td></tr>'; }).join("") : '<tr><td colspan="5" class="muted">Add a course to start planning.</td></tr>') +
      '</tbody></table></div><p class="small muted">Units: a number (e.g. 8) or your own topics separated by commas.</p><div class="inline"><button class="btn primary" id="addC">Add course</button>' + (dated.length ? '<button class="btn" id="ics">Download .ics</button>' : "") + "</div></div>" +
      (dated.length ? '<div class="card"><h2>Revision plan ' + (upcoming.length ? '<span class="badge brand">Next exam: ' + leftText(upcoming[0]).toLowerCase() + "</span>" : "") + '</h2><div class="progress"><span style="width:' + (all.length ? (done / all.length) * 100 : 0) + '%"></span></div><p class="small muted">' + done + " / " + all.length + ' sessions done. Sessions are spread evenly from today to the day before each exam.</p>' +
        plan.map((d) => '<div class="sect" style="margin-top:12px"><h3 style="margin:0 0 6px">' + esc(fmtDate(d.date)) + (d.date === today ? ' <span class="badge">Today</span>' : dayNum(d.date) < dayNum(today) ? ' <span class="badge warn">Past</span>' : "") + "</h3>" +
          d.items.map((s) => '<label class="check' + (st.done[s.key] ? " done" : "") + '"><input type="checkbox" data-k="' + esc(s.key) + '"' + (st.done[s.key] ? " checked" : "") + "><span><b>" + esc(s.course) + "</b> · " + esc(s.unit) + "</span></label>").join("") + "</div>").join("") + "</div>" : "");
  }
  draw();
  el.addEventListener("input", (e) => { const d = e.target.dataset; if (d.f && d.f !== "exam") { st.courses[+d.i][d.f] = e.target.value; save(); } });
  el.addEventListener("change", (e) => {
    const d = e.target.dataset;
    if (d.k) { st.done[d.k] = e.target.checked; save(); draw(); }
    else if (d.f) { st.courses[+d.i][d.f] = d.f === "units" && !e.target.value.trim() ? "8" : e.target.value; save(); draw(); }
  });
  el.addEventListener("click", (e) => {
    const rm = e.target.closest("[data-rm]");
    if (rm) { const [c] = st.courses.splice(+rm.dataset.rm, 1); for (const k of Object.keys(st.done)) if (k.startsWith(c.id + "|")) delete st.done[k]; save(); draw(); }
    else if (e.target.id === "addC") { st.courses.push({ id: "c" + Date.now().toString(36), name: "", exam: "", units: "8" }); save(); draw(); }
    else if (e.target.id === "ics") { download("termwise-revision-plan.ics", revisionIcs(st.courses.filter((c) => daysLeft(c.exam, today) !== null), today), "text/calendar"); toast("Calendar file downloaded"); }
  });
}
