import { store } from "../store.js";
import { esc, download, toast, loadFile, fmtDay, redraw, redrawSoon, checklist } from "../ui.js";
import { nextDeadline, examWindow, uoDay } from "../lib/deadlines.js";
import { planCourse, planAll, daysLeft, revisionIcs, todayIso, dayNum } from "../lib/revision.js";

const fmtDate = (iso) => fmtDay(iso, { weekday: "short", month: "short", day: "numeric" });
const leftText = (n) => n === null ? "Set an exam date" : n < 0 ? "Exam passed" : n === 0 ? "Exam today" : n === 1 ? "1 day left" : n + " days left";

const READY = ["I checked the syllabus and announcements for the exam window and rules", "I know whether the exam is proctored and what it requires", "I tested my device, connection, webcam and microphone", "I have a quiet space and any ID ready", "I reviewed the quizzes from each unit", "I picked an exam time in my own time zone"];

export async function render(el) {
  const cal = await loadFile("calendar");
  const st = { courses: [], done: {}, ...store.get("revision", {}) };
  const save = () => store.set("revision", st);
  const today = todayIso();
  const next = nextDeadline(Date.now(), cal);
  const finals = next ? uoDay(examWindow(next.start).open) : "";
  st.courses.forEach((c) => { c.from ||= today; });
  const ready = checklist(store, "exam", "Before the exam", READY);
  function draw() {
    const dated = st.courses.filter((c) => daysLeft(c.exam, today) !== null);
    const upcoming = dated.map((c) => daysLeft(c.exam, today)).filter((n) => n >= 0).sort((a, b) => a - b);
    const plan = planAll(dated, today);
    const all = plan.flatMap((d) => d.items);
    const done = all.filter((s) => st.done[s.key]).length;
    el.innerHTML =
      '<p>' + (finals ? "Term " + next.term.term + " finals open " + fmtDate(finals) + ". " : "") + 'Pick the day you plan to sit each exam and your review is spread over the days before it.</p>' +
      '<div class="card"><div class="table-wrap"><table class="formt"><thead><tr><th>Course</th><th style="width:170px">Exam date</th><th style="width:150px">Units or topics</th><th>Time left</th><th><span class="sr-only">Remove</span></th></tr></thead><tbody>' +
      (st.courses.length ? st.courses.map((c, i) => { const p = planCourse(c, today); const n = p.sessions.length; const d = p.sessions.filter((s) => st.done[s.key]).length; return '<tr><td data-l="Course"><input aria-label="Course name" data-i="' + i + '" data-f="name" value="' + esc(c.name) + '" placeholder="e.g. CS 1101"></td><td data-l="Exam date"><input aria-label="Exam date" type="date" data-i="' + i + '" data-f="exam" value="' + esc(c.exam) + '"></td><td data-l="Units or topics"><input aria-label="Units to review (a number, or topics separated by commas)" data-i="' + i + '" data-f="units" value="' + esc(c.units) + '"></td><td><span><b>' + leftText(p.daysLeft) + '</b>' + (n ? '<div class="small muted">' + d + " / " + n + ' reviewed</div>' : "") + '</span></td><td><button class="btn small" data-rm="' + i + '" aria-label="Remove course">✕</button></td></tr>'; }).join("") : '<tr><td colspan="5" class="muted">No exams added yet.</td></tr>') +
      '</tbody></table></div><p class="small muted">Enter a number of units, or list your own topics separated by commas.</p><div class="inline"><button class="btn primary" id="addC">Add course</button>' + (dated.length ? '<button class="btn" id="ics">Download for my calendar</button>' : "") + "</div></div>" +
      (dated.length ? '<div class="card"><h2>Review plan ' + (upcoming.length ? '<span class="badge brand">Next exam: ' + leftText(upcoming[0]).toLowerCase() + "</span>" : "") + '</h2><div class="progress"><span style="width:' + (all.length ? (done / all.length) * 100 : 0) + '%"></span></div><p class="small muted">' + done + " / " + all.length + ' done.</p>' + (all.some((s) => s.date < today && !st.done[s.key]) ? '<p><button class="btn small" id="replan">Spread everything again from today</button></p>' : "") +
        plan.map((d) => '<div class="day" style="margin-top:16px"><h3 style="margin:0 0 6px">' + esc(fmtDate(d.date)) + (d.date === today ? ' <span class="badge">Today</span>' : dayNum(d.date) < dayNum(today) ? ' <span class="badge warn">Earlier</span>' : "") + "</h3>" +
          d.items.map((s) => '<label class="check' + (st.done[s.key] ? " done" : "") + '"><input type="checkbox" data-k="' + esc(s.key) + '"' + (st.done[s.key] ? " checked" : "") + "><span><b>" + esc(s.course) + "</b>, " + esc(s.unit) + "</span></label>").join("") + "</div>").join("") + "</div>" : "");
    el.append(ready);
  }
  draw();
  el.addEventListener("input", (e) => { const d = e.target.dataset; if (d.f && d.f !== "exam") { st.courses[+d.i][d.f] = e.target.value; save(); } });
  el.addEventListener("change", (e) => {
    const d = e.target.dataset;
    if (d.k) { st.done[d.k] = e.target.checked; save(); redrawSoon(el, draw); }
    else if (d.f) { st.courses[+d.i][d.f] = d.f === "units" && !e.target.value.trim() ? "8" : e.target.value; save(); redrawSoon(el, draw); }
  });
  el.addEventListener("click", (e) => {
    const rm = e.target.closest("[data-rm]");
    if (rm) {
      const c0 = st.courses[+rm.dataset.rm];
      if (Object.keys(st.done).some((k) => st.done[k] && k.startsWith(c0.id + "|")) && !confirm("Remove " + (c0.name || "this course") + " and its review progress?")) return;
      const [c] = st.courses.splice(+rm.dataset.rm, 1); for (const k of Object.keys(st.done)) if (k.startsWith(c.id + "|")) delete st.done[k]; save(); redraw(el, draw); }
    else if (e.target.id === "addC") {
      const mine = (store.get("week", null)?.courses || []).find((c) => c !== "My course" && !st.courses.some((x) => x.name === c)) || "";
      st.courses.push({ id: "c" + Date.now().toString(36) + st.courses.length, name: mine, exam: finals >= today ? finals : "", units: "8", from: today });
      save(); draw();
      el.querySelector('[data-i="' + (st.courses.length - 1) + '"][data-f="name"]').focus();
    } else if (e.target.id === "replan") { st.courses.forEach((c) => { c.from = today; }); save(); redraw(el, draw); }
    else if (e.target.id === "ics") { download("termwise-revision-plan.ics", revisionIcs(st.courses.filter((c) => daysLeft(c.exam, today) !== null), today), "text/calendar"); toast("Calendar file downloaded"); }
  });
}
