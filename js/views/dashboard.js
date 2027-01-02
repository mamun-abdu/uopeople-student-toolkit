import { store } from "../store.js";
import { esc, loadFile, loadData, download, toast, fmtDay, fmtTime, userZone, redraw, plural } from "../ui.js";
import { nextDeadline, nextJournal, termStatus, unitDue, journalDue, examWindow, weeklyDeadline, upcomingDates, timeLeft, termIcs } from "../lib/deadlines.js";
import { openWeek, tasksOf, stepsFor, stepOf, setStep, progress, journalDone, setJournal, editLists, record, isJournal } from "../lib/tracker.js";
import { activePlannerCourses, mergeActiveCourses } from "../lib/weekgen.js";

const DAY = 86400000;
const LONG = { weekday: "long", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" };
const UO = "Etc/GMT+5";

export async function render(el) {
  const cal = await loadFile("calendar");
  const tz = userZone(store.get("tz", ""));
  const planner = store.get("planner", null);
  // Only fetch the rest of the data when someone has a plan or grades to show.
  const hasPlan = planner && (Object.keys(planner.statuses || {}).length || (planner.custom || []).length);
  let D = null, degree = null, grades = [];
  const gp = store.get("gradeplanner", null);
  if (hasPlan) {
    const [{ progressOf }, data] = await Promise.all([import("../lib/progress.js"), loadData()]);
    D = data;
    degree = progressOf(D, planner, termStatus(Date.now(), cal));
  }
  if (gp && Array.isArray(gp.courses)) {
    const [{ standing }, { letterFor }, g] = await Promise.all([import("../lib/gradeplanner.js"), import("../lib/grades.js"), loadFile("grading")]);
    grades = gp.courses.map((c) => ({ c, s: standing(c.items || []) })).filter((x) => x.s.current !== null).map((x) => ({ id: x.c.id, name: x.c.name, pct: x.s.current, letter: letterFor(x.s.current, g.scale).letter }));
  }
  const suggested = () => activePlannerCourses(planner, D?.courses.courses || {});

  const keyFor = (now) => { const n = nextDeadline(now, cal); return !n ? weeklyDeadline(now) : n.kind === "exam" ? unitDue(n.start, 9) : n.due; };
  const saved = store.get("week", null);
  let st = openWeek(saved, Date.now(), keyFor(Date.now()));
  const save = () => store.set("week", st);
  if (saved) { record(st); save(); }

  function header(now, n) {
    const before = n && now < n.start;
    const title = !n ? "This week" : before ? "Term " + n.term.term + " starts " + fmtDay(n.term.start, { month: "long", day: "numeric" }) : n.kind === "exam" ? "Final exam week" : "Unit " + n.unit + " of 8";
    const due = !n ? weeklyDeadline(now) : before ? n.start : n.due;
    const what = before ? "Classes open" : n?.kind === "exam" ? "Exams close" : "Due";
    const strip = n ? '<ol class="strip" aria-label="Term ' + n.term.term + ' weeks">' + Array.from({ length: 9 }, (_, i) => {
      const end = i < 8 ? unitDue(n.start, i + 1) : examWindow(n.start).close;
      const state = end <= now ? "past" : !before && n.unit === i + 1 ? "now" : "";
      const rec = Object.values(st.history[String(end)] || {});
      return '<li class="' + state + '"' + (state === "now" ? ' aria-current="step"' : "") + "><b>" + (i + 1) + '</b><span>' + (i < 8 ? esc(fmtTime(end, tz, { month: "short", day: "numeric" })) : "Finals") + "</span>" + (rec.length && rec.every((r) => r.total && r.done.length >= r.total) ? '<i title="All tasks done"></i>' : "") + "</li>";
    }).join("") + "</ol>" : "";
    return '<section class="now-head"><div class="now-row"><div><h1>' + esc(title) + '</h1><p class="now-sub">' + (n ? (before ? "Break between terms" : "Term " + n.term.term + ", " + esc(cal.academicYear.replace("-", "–"))) : "Term dates for this year aren't added yet") + "</p></div>" +
      '<div class="due' + (!before && due - now < DAY ? " soon" : "") + '"><p class="count"><span data-left="' + due + '">' + timeLeft(due - now) + "</span> " + (before ? "to go" : "left") + "</p><p>" + what + ' <b data-due-local>' + esc(fmtTime(due, tz, LONG)) + '</b> <span class="tz-tag" data-tz="' + esc(tz) + '">' + esc(tz) + '</span></p><p class="now-sub">' + esc(fmtTime(due, UO, { weekday: "short", hour: "numeric", minute: "2-digit" })) + ' UoPeople Time (GMT-5) · <a href="#/deadlines">Change zone</a></p></div></div>' +
      (n ? strip : "") + "</section>";
  }

  function taskRow(ci, t, ti) {
    const max = stepsFor(t), v = stepOf(st, ci, ti), k = ci + ":" + ti;
    if (max === 1) return '<li><label class="check' + (v ? " done" : "") + '"><input type="checkbox" data-k="' + k + '"' + (v ? " checked" : "") + "><span>" + esc(t) + "</span></label></li>";
    return '<li class="multi' + (v === max ? " done" : "") + '"><span id="t' + ci + "-" + ti + '">' + esc(t) + '</span><span class="steps" role="group" aria-labelledby="t' + ci + "-" + ti + '">' +
      Array.from({ length: max }, (_, i) => '<button type="button" data-step="' + k + ":" + (i + 1) + '" aria-pressed="' + (i < v) + '" aria-label="' + (i + 1) + " of " + max + '">' + (i + 1) + "</button>").join("") + "</span></li>";
  }

  function journalRows(c, now, j) {
    const row = (num, due) => { const on = journalDone(st, due, c); return '<li class="journal"><label class="check' + (on ? " done" : "") + '"><input type="checkbox" data-j="' + due + '" data-c="' + esc(c) + '"' + (on ? " checked" : "") + "><span>Unit " + num + ' Learning Journal <small>due ' + esc(fmtTime(due, tz, { weekday: "short", hour: "numeric", minute: "2-digit" })) + "</small></span></label></li>"; };
    if (!j || (st.off[c] || []).includes("journal")) return "";
    const ts = termStatus(now, cal);
    if (!ts || !ts.inTerm) return now < (ts?.start ?? 0) ? row(j.unit, j.due) : "";
    let h = row(j.unit, j.due);
    // On Thursdays last unit's journal is still open; this unit's is due next week.
    if (ts.week <= 8 && j.unit < ts.week) h += row(ts.week, journalDue(ts.start, ts.week));
    return h;
  }

  const addForm = '<form class="add" id="addForm"><label class="sr-only" for="newCourse">Course name</label><input id="newCourse" list="codes" maxlength="80" placeholder="Course, e.g. CS 1101" autocomplete="off" required><button class="btn primary">Add course</button><datalist id="codes"></datalist></form>';

  function rest(now, n) {
    const day = (ms) => esc(fmtTime(ms, tz, { weekday: "short", month: "short", day: "numeric" }));
    const rows = [1, 2, 3, 4, 5, 6, 7, 8].filter((u) => unitDue(n.start, u) > now).slice(0, 4).map((u) => ["Unit " + u, day(unitDue(n.start, u)), day(journalDue(n.start, u))]);
    if (rows.length < 4) rows.push(["Finals close", day(examWindow(n.start).close), "–"]);
    return '<section class="block"><h2>Upcoming deadlines</h2><table class="tight"><thead><tr><th>Unit</th><th>Work due</th><th>Learning Journal</th></tr></thead><tbody>' + rows.map(([l, a, b]) => '<tr><th scope="row">' + l + "</th><td>" + a + "</td><td>" + b + "</td></tr>").join("") + '</tbody></table><p class="small muted">Each is due at ' + esc(fmtTime(n.due, tz, { hour: "numeric", minute: "2-digit" })) + " in " + esc(tz.replace(/_/g, " ")) + '. <a href="#/deadlines">Full calendar</a></p></section>';
  }

  function checklist(now, n) {
    const j = nextJournal(now, cal);
    const imp = suggested().some((s) => mergeActiveCourses(st.courses, [s]).added.length) ? '<p><button class="btn" type="button" data-act="import">Add in-progress courses from my plan</button></p>' : "";
    if (!st.courses.length) {
      return '<section class="block"><h2>Your courses this term</h2><p>Add the courses you\'re taking to get a weekly checklist for each one: readings, discussion post, three replies, assignment, peer assessments, quiz and Learning Journal.</p>' + addForm + imp + "</section>" + (n ? rest(now, n) : "");
    }
     const p = progress(st), exam = n?.kind === "exam";
    return '<section class="block"><div class="sect"><h2>' + (exam ? "This week" : "Checklist") + "</h2>" + (exam ? "" : '<span class="muted num">' + p.done + " of " + p.total + " done</span>") + "</div>" +
      (exam ? '<p>The last assignment window has closed. <a href="#/revision">Open exam prep</a></p>' : "") +
      '<div class="lists">' + st.courses.map((c, ci) => '<div class="clist"><h3>' + esc(c) + "</h3><ul>" + (exam ? "" : tasksOf(st, ci).map(({ t, ti }) => taskRow(ci, t, ti)).join("")) + journalRows(c, now, j) + "</ul></div>").join("") + "</div>" + imp +
      (!exam && n && n.unit === 1 ? '<p class="small muted">Peer assessments cover the previous week\'s assignment, so there usually aren\'t any in Unit 1.</p>' : "") +
      '<details id="edit"><summary>Edit courses and tasks</summary><form id="editForm"><div class="grid g2">' +
      st.courses.map((c, ci) => '<fieldset><legend>' + esc(c) + "</legend>" + [...st.tasks.filter((t) => !isJournal(t)).map((t) => [t, t]), ["journal", "Learning Journal"]].map(([v, l]) => '<label class="check"><input type="checkbox" name="on' + ci + '" value="' + esc(v) + '"' + ((st.off[c] || []).includes(v) ? "" : " checked") + "><span>" + esc(l) + "</span></label>").join("") + '<button class="linkbtn" type="button" data-drop="' + ci + '">Remove course</button></fieldset>').join("") +
      '</div><div class="field"><label for="taskList">Tasks for every course, one per line</label><textarea id="taskList" rows="7">' + esc(st.tasks.filter((t) => !isJournal(t)).join("\n")) + '</textarea><span class="hint">The catalog asks for replies to at least three classmates and three peer assessments. Not every unit has all of these, so follow your syllabus.</span></div><button class="btn primary">Save changes</button></form>' +
      (st.courses.length < 6 ? '<div class="field">' + addForm + "</div>" : "") + "</details></section>";
  }

  function history(now, n) {
    if (!n || !st.courses.length || now < n.start) return "";
    const cell = (c, u) => {
      const h = st.history[String(unitDue(n.start, u))]?.[c];
      const future = u > n.unit, on = !!h?.journal, d = h?.done?.length || 0;
      const label = "Unit " + u + ": " + (h && h.total ? d + " of " + h.total + " tasks, " : "") + (on ? "journal done" : "journal not marked");
      return "<td>" + (future ? "" : '<button type="button" class="hist" data-hj="' + journalDue(n.start, u) + '" data-c="' + esc(c) + '" aria-pressed="' + on + '" aria-label="' + label + '" title="' + label + '">' + (h && h.total && d ? d + "/" + h.total : "–") + "</button>") + "</td>";
    };
    return '<section class="block"><div class="sect"><h2>Term so far</h2></div><div class="table-wrap"><table class="histt"><thead><tr><th scope="col">Course</th>' + [1, 2, 3, 4, 5, 6, 7, 8].map((u) => '<th scope="col">' + u + "</th>").join("") + '<th scope="col">Journals</th></tr></thead><tbody>' +
      st.courses.map((c) => { const units = [1, 2, 3, 4, 5, 6, 7, 8]; return '<tr><th scope="row">' + esc(c) + "</th>" + units.map((u) => cell(c, u)).join("") + "<td>" + units.filter((u) => journalDone(st, journalDue(n.start, u), c)).length + "</td></tr>"; }).join("") +
      '</tbody></table></div><p class="small muted">Each cell counts finished tasks. Tap one to mark that unit\'s Learning Journal as submitted; marked journals are filled in.</p></section>';
  }

  function aside(now, n) {
    const dates = upcomingDates(cal, now, 4);
    let h = '<section class="side"><div class="sect"><h2>Coming up</h2><a href="#/deadlines">Calendar</a></div>' +
      (dates.length ? '<ul class="ledger">' + dates.map((d) => '<li><time datetime="' + d.date + '">' + fmtDay(d.date) + "</time><span>" + d.label + "<small>Term " + d.term + "</small></span></li>").join("") + "</ul>" : '<p class="muted">No more dates in the ' + esc(cal.academicYear) + " calendar.</p>") +
      (n ? '<p><button class="linkbtn" type="button" data-act="ics">Add Term ' + n.term.term + " deadlines to my calendar</button></p>" : "") + "</section>";
    if (grades.length) h += '<section class="side"><div class="sect"><h2>Grades</h2><a href="#/grades">Edit</a></div><ul class="ledger scores">' + grades.map((g) => '<li><a href="#/grades/' + encodeURIComponent(g.id) + '">' + esc(g.name) + '</a><span class="num">' + g.pct.toFixed(1) + "% <b>" + g.letter + "</b></span></li>").join("") + "</ul></section>";
    if (degree && degree.started) {
      const s = degree.sum, pct = Math.round((s.earned / s.total) * 100);
      h += '<section class="side"><div class="sect"><h2>Degree</h2><a href="#/planner">Plan</a></div><p>' + esc(degree.program.name) + '</p><div class="progress"><span style="width:' + Math.min(100, pct) + '%"></span></div><p class="small">' + s.earned + " of " + s.total + " credits" + (s.progress ? ", " + s.progress + " in progress" : "") + "</p>" + (degree.last ? '<p class="small muted">' + plural(degree.terms, "term") + " left, finishing around " + esc(degree.last.label.replace("AY ", "")) + "</p>" : "") + "</section>";
    }
    if (!grades.length || !degree) {
      const links = [["grades", "Course grade", "See what you need on the final"], ["cgpa", "CGPA", "Project this term's effect"], ["planner", "Degree planner", "Estimate when you'll finish"], ["check", "Check a draft", "Word count and citations"]].filter(([id]) => !(id === "grades" && grades.length) && !(id === "planner" && degree));
      h += '<section class="side"><div class="sect"><h2>Tools</h2></div><ul class="ledger tools">' + links.map(([id, t, d]) => '<li><a href="#/' + id + '">' + t + "</a><small>" + d + "</small></li>").join("") + "</ul></section>";
    }
    return '<aside class="aside" aria-label="Overview">' + h + "</aside>";
  }

  function draw() {
    const now = Date.now(), n = nextDeadline(now, cal);
    const open = el.querySelector("#edit")?.open;
    el.innerHTML = header(now, n) + '<div class="cols"><div>' + checklist(now, n) + history(now, n) + "</div>" + aside(now, n) + "</div>";
    if (open && el.querySelector("#edit")) el.querySelector("#edit").open = true;
  }
  const update = () => { save(); redraw(el, draw); };
  draw();

  el.addEventListener("focusin", (e) => {
    if (e.target.id !== "newCourse") return;
    loadFile("courses").then((d) => { const l = el.querySelector("#codes"); if (l && !l.children.length) l.innerHTML = Object.entries(d.courses).map(([c, v]) => '<option value="' + esc(c + " " + v.title) + '">').join(""); }).catch(() => {});
  });
  el.addEventListener("change", (e) => {
    const d = e.target.dataset;
    if (d.k) { const [ci, ti] = d.k.split(":").map(Number); setStep(st, ci, ti, e.target.checked ? 1 : 0); update(); }
    else if (d.j) { setJournal(st, +d.j, d.c, e.target.checked); update(); }
  });
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset;
    if (d.step) { const [ci, ti, v] = d.step.split(":").map(Number); setStep(st, ci, ti, stepOf(st, ci, ti) === v ? v - 1 : v); update(); }
    else if (d.hj) { setJournal(st, +d.hj, d.c, !journalDone(st, +d.hj, d.c)); update(); }
    else if (d.drop) { if (confirm("Remove " + st.courses[+d.drop] + " from the checklist?")) { editLists(st, st.courses.filter((_, i) => i !== +d.drop), st.tasks); update(); } }
    else if (d.act === "import") { editLists(st, mergeActiveCourses(st.courses, suggested()).courses, st.tasks); update(); }
    else if (d.act === "ics") { const t = nextDeadline(Date.now(), cal).term; download("uopeople-term-" + t.term + "-" + t.start + ".ics", termIcs(t, cal), "text/calendar"); toast("Calendar file downloaded"); }
  });
  el.addEventListener("submit", (e) => {
    e.preventDefault();
    if (e.target.id === "addForm") {
      const name = el.querySelector("#newCourse").value.trim(); if (!name) return;
      editLists(st, [...st.courses, name], st.tasks); save();
      const ed = el.querySelector("#edit"); if (ed) ed.open = false;
      draw();
    } else if (e.target.id === "editForm") {
      const all = [...st.tasks.filter((t) => !isJournal(t)), "journal"];
      const keep = st.tasks.filter(isJournal);
      const typed = el.querySelector("#taskList").value.split("\n").map((s) => s.trim()).filter(Boolean);
      st.courses.forEach((c, ci) => { const on = [...e.target.querySelectorAll('[name="on' + ci + '"]:checked')].map((i) => i.value); st.off[c] = all.filter((t) => !on.includes(t)); });
      record(st);
      editLists(st, st.courses, typed.length ? [...typed, ...keep] : []);
      save(); el.querySelector("#edit").open = false; draw(); toast("Checklist saved");
    }
  });

  const iv = setInterval(() => {
    const now = Date.now();
    if (String(keyFor(now)) !== st.weekKey) { st = openWeek(st, now, keyFor(now)); if (st.courses.length) save(); draw(); return; }
    el.querySelectorAll("[data-left]").forEach((s) => { s.textContent = timeLeft(+s.dataset.left - now); });
  }, 20000);
  return () => clearInterval(iv);
}
