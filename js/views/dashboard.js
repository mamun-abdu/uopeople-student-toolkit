import { progressRing } from "../lib/visuals.js";
import { esc, loadData, download, toast } from "../ui.js";
import { store } from "../store.js";
import { weeklyDeadline, termStatus, countdown, termIcs } from "../lib/deadlines.js";
import { progressOf, weeksLeft, milestones } from "../lib/progress.js";
import { isTaken } from "../lib/planner.js";

const PLANNER_DEFAULT = { statuses: {}, custom: [], perTerm: 2, breaks: "", start: null, feeOverride: null };
const EVENTS = [["regOpens", "Registration opens"], ["regCloses", "Registration closes"], ["lateRegOpens", "Late registration opens"], ["lateRegCloses", "Late registration closes"], ["start", "Term starts"], ["lastDrop", "Last day to drop a course"], ["lastWithdraw", "Last day to withdraw"]];

/** Upcoming dates from the verified academic calendar (data/calendar.json). */
export function keyDates(calendar, now, n = 4) {
  const today = new Date(now).toISOString().slice(0, 10);
  const out = [];
  for (const t of calendar.terms) for (const [k, label] of EVENTS) if (t[k] && t[k] >= today) out.push({ date: t[k], label, term: t.term });
  return out.sort((a, b) => (a.date < b.date ? -1 : 1)).slice(0, n);
}

export async function render(el) {
  const D = await loadData();
  const programs = D.programs.programs;
  const courses = D.courses.courses;
  const now = Date.now();
  const due = weeklyDeadline(now);
  const ts = termStatus(now, D.calendar);
  const wk = store.get("week", null);
  const week = wk && wk.weekKey === String(due) ? wk : null;
  const f = (ms) => new Intl.DateTimeFormat(undefined, { weekday: "long", hour: "numeric", minute: "2-digit" }).format(ms);
  const fd = (iso, o) => new Intl.DateTimeFormat(undefined, o || { month: "short", day: "numeric" }).format(new Date(iso + "T12:00:00"));
  const termLine = ts ? (ts.inTerm ? "Term " + ts.term.term + " · " + (ts.week === 9 ? "Final exam week" : "Unit " + ts.week + " of 8") : "Term " + ts.term.term + " starts " + fd(ts.term.start)) : "";
  const elapsed = Math.max(0, Math.min(1, 1 - (due - now) / (7 * 864e5)));
  const elapsedPct = Math.round(elapsed * 100);
  const ringCirc = 138.23; // 2 * PI * 22
  const ringOff = (ringCirc * (1 - elapsed)).toFixed(1);

  function onboarding() {
    if (store.get("program", null) !== null) return "";
    return '<form class="onboard" id="onb"><label for="prog">Your program</label><select id="prog"><option value="">Choose your program</option>' +
      programs.map((p) => '<option value="' + esc(p.id) + '">' + esc(p.name) + "</option>").join("") + '<option value="other">Another program</option></select>' +
      '<div class="onboard-actions"><button class="btn primary" type="submit">Save</button><button class="btn ghost" type="button" id="skip">Skip</button></div>' +
      '<span class="onboard-note">Optional · stays on this device</span></form>';
  }
  function plannerMini() {
    const pl = store.get("planner", null);
    const prog = programs.find((p) => p.id === (pl?.programId || store.get("program", "")));
    const taken = pl ? Object.keys(pl.statuses || {}).filter((c) => isTaken(pl.statuses[c])) : [];
    if (prog && taken.length) {
      const cr = taken.reduce((s, c) => s + (courses[c]?.credits ?? 3), 0) + (pl.custom || []).filter((c) => isTaken(c.status)).reduce((s, c) => s + (+c.credits || 0), 0);
      const pct = Math.min(100, (cr / prog.totalCredits) * 100);
      return '<div class="mini"><div class="small muted">' + esc(prog.name) + '</div><div class="bar"><span style="width:' + pct.toFixed(0) + '%"></span></div><div class="small muted">' + cr + " / " + prog.totalCredits + " credits (" + pct.toFixed(0) + "%)</div></div>";
    }
    return '<div class="mini"><div class="mini-r"><span>Term 1</span><b>UNIV 1001 · ENGL 1102</b></div><div class="mini-r"><span>Term 2</span><b>MATH 1201 · CS 1101</b></div><div class="mini-r"><span>Term 3</span><b>PHIL 1404 · CS 1102</b></div><div class="bar"><span style="width:32%"></span></div><div class="small muted">Sample pathway</div></div>';
  }
  function weekMini() {
    if (!week || !week.courses?.length) return "";
    const tasks = Array.isArray(week.tasks) ? week.tasks : [];
    const marks = week.done && typeof week.done === "object" ? week.done : {};
    const all = week.courses.length * tasks.length;
    const done = Object.entries(marks).filter(([k, v]) => v && Number(k.split(":")[0]) < week.courses.length && Number(k.split(":")[1]) < tasks.length).length;
    return '<p class="small muted" style="margin:0">' + done + " of " + all + ' weekly tasks done · <a href="#/week">open checklist</a></p>';
  }
  function gradLine() {
    const pl = store.get("planner", null);
    if (!pl) return "";
    const prog = programs.find((p) => p.id === (pl.programId || store.get("program", "")));
    if (!prog) return "";
    const p = progressOf(D, pl, termStatus(now, D.calendar));
    const s = p.sum;
    if (!s.earned && !s.progress) return "";
    const weeks = weeksLeft(p, D.calendar, now);
    const miles = milestones(p);
    const when = weeks && p.terms ? " · ~" + p.terms + " term" + (p.terms === 1 ? "" : "s") + " (" + weeks + " study weeks) left" : "";
    return '<div class="card grad-card grad-with-ring">' + progressRing(p.pct, { size: 64, stroke: 7, label: p.pct + "%", aria: p.pct + "% of " + prog.name + " complete" }) + '<div><p class="grad-line"><b>' + p.pct + "% through " + esc(prog.name) + "</b> (" + (s.earned + s.progress) + " / " + s.total + " credits)" + when + ' · <a href="#/planner">Open planner</a></p>' +
      (miles.length ? '<div class="miles">' + miles.map((m) => '<span class="mile">' + esc(m.label) + "</span>").join(" ") + "</div>" : "") + "</div></div>";
  }

  const dates = keyDates(D.calendar, now, 3);
  const datesBlock = dates.length ? '<section class="dates"><h3>Key academic dates</h3><ul>' + dates.map((d) =>
    '<li><span class="dt"><b>' + fd(d.date, { day: "numeric" }) + "</b>" + fd(d.date, { month: "short" }) + '</span><span><b>' + esc(d.label) + '</b><span class="small muted">Term ' + d.term + " · AY 2026–2027</span></span></li>").join("") +
    '</ul><p class="small muted">Official UoPeople calendar · <a href="#/deadlines">View all dates</a></p></section>' : "";

  el.innerHTML =
    onboarding() +
    gradLine() +
    '<div class="desk">' +
      '<div class="main-col">' +
        '<section class="hero">' +
          '<div class="hero-meta">' + (termLine ? '<span class="hero-pill">' + esc(termLine) + "</span>" : "") + '<span class="small muted">Works offline · saved on this device</span></div>' +
          '<h1>Your UoPeople study workspace</h1>' +
          '<p class="lede">Plan your degree, calculate grades and CGPA, check weekly deadlines, and format APA&nbsp;7 references without an account.</p>' +
        "</section>" +
        '<section class="spread" aria-label="Main tools">' +
          '<a class="tile wide" href="#/planner"><div class="tile-body"><span class="tile-kicker">Plan</span><h2>Degree Planner</h2><p>Prerequisite-ordered term plan, credit breakdown, fee estimate, and expected graduation term.</p><span class="go">Open planner</span></div>' + plannerMini() + "</a>" +
          '<a class="tile" href="#/grades"><span class="tile-kicker">Grades</span><h2>Grade Calculator</h2><p>Paste Brightspace grades to see what score you need on remaining coursework.</p><span class="go">Calculate grades</span></a>' +
          '<a class="tile" href="#/cite"><span class="tile-kicker">Write</span><h2>APA 7 Citations</h2><p>Generate APA 7 references and in-text citations with automatic DOI lookup.</p><span class="go">Cite a source</span></a>' +
        "</section>" +
      "</div>" +
      '<aside class="side">' +
        '<div class="deadline-card" id="dueCard">' +
          '<div class="dc-head"><span class="dc-label">Weekly deadline</span>' + (termLine ? '<span class="dc-term">' + esc(termLine) + "</span>" : "") + "</div>" +
          '<div class="dc-body">' +
            '<div>' +
              '<div class="dc-clock" id="clk">' + countdown(due - now).text + "</div>" +
              '<div class="dc-when">' + esc(f(due)) + ' <span class="muted">local</span></div>' +
              '<div class="dc-sub">Wed 11:55 PM GMT-5</div>' +
            "</div>" +
            '<div class="dc-ring" aria-label="Learning week ' + elapsedPct + '% elapsed">' +
              '<svg viewBox="0 0 52 52" aria-hidden="true"><circle class="ring-bg" cx="26" cy="26" r="22"/><circle class="ring-fg" cx="26" cy="26" r="22" stroke-dasharray="' + ringCirc + '" stroke-dashoffset="' + ringOff + '"/></svg>' +
              "<span>" + elapsedPct + "%</span>" +
            "</div>" +
          "</div>" +
          '<div class="dc-actions">' +
            '<a class="btn small" href="#/deadlines">Deadline clock</a>' +
            (ts ? '<button class="btn small" id="homeIcs" type="button">Add term (.ics)</button>' : "") +
          "</div>" +
        "</div>" +
        datesBlock +
        weekMini() +
      "</aside>" +
    "</div>" +
    '<div class="all-tools">' +
      '<span>Quick access</span>' +
      '<a href="#/cgpa">GPA Calculator</a>' +
      '<a href="#/check">APA Checker</a>' +
      '<a href="#/discussion">Discussion Helper</a>' +
      '<a href="#/peer">Peer Assessment</a>' +
      '<a href="#/about">Backup &amp; Data</a>' +
    "</div>";

  const onb = el.querySelector("#onb");
  if (onb) {
    onb.addEventListener("submit", (e) => {
      e.preventDefault();
      const id = onb.querySelector("#prog").value;
      if (!id) return;
      store.set("program", id);
      if (id !== "other" && !store.get("planner", null)) store.set("planner", { ...PLANNER_DEFAULT, programId: id });
      onb.remove();
    });
    onb.querySelector("#skip").addEventListener("click", () => { store.set("program", ""); onb.remove(); });
  }
  const icsBtn = el.querySelector("#homeIcs");
  if (icsBtn && ts) {
    icsBtn.addEventListener("click", () => {
      download("uopeople-term-" + ts.term.term + "-deadlines.ics", termIcs(ts.term, D.calendar), "text/calendar");
      toast("Term " + ts.term.term + " calendar (.ics) downloaded");
    });
  }
  const clk = el.querySelector("#clk");
  const tick = () => { const left = due - Date.now(); if (clk) clk.textContent = left > 0 ? countdown(left).text : "Due now"; };
  const iv = setInterval(tick, 1000);
  return () => clearInterval(iv);
}
