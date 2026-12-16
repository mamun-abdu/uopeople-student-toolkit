import { esc, loadData } from "../ui.js";
import { TOOLS } from "../app.js";
import { store } from "../store.js";
import { icon } from "../icons.js";
import { weeklyDeadline, termStatus, countdown } from "../lib/deadlines.js";

const PLANNER_DEFAULT = { statuses: {}, custom: [], perTerm: 2, breaks: "", start: null, feeOverride: null };

export async function render(el) {
  const D = await loadData();
  const programs = D.programs.programs;
  const now = Date.now();
  const due = weeklyDeadline(now);
  const ts = termStatus(now, D.calendar);
  const wk = store.get("week", null);
  const week = wk && wk.weekKey === String(due) ? wk : null;
  const f = (ms) => new Intl.DateTimeFormat(undefined, { weekday: "long", hour: "numeric", minute: "2-digit" }).format(ms);
  const fd = (iso) => new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(iso + "T12:00:00"));
  const termLine = ts ? (ts.inTerm ? "Term " + ts.term.term + " · " + (ts.week === 9 ? "exam week" : "Unit " + ts.week + " of 8") : "Term " + ts.term.term + " starts " + fd(ts.term.start)) : "";
  const elapsed = Math.max(0, Math.min(1, 1 - (due - now) / (7 * 864e5)));

  function onboarding() {
    if (store.get("program", null) !== null) return "";
    return '<form class="onboard" id="onb"><label for="prog">Welcome! What’s your program?</label><select id="prog"><option value="">Choose your program</option>' +
      programs.map((p) => '<option value="' + esc(p.id) + '">' + esc(p.name) + "</option>").join("") + '<option value="other">Another program</option></select>' +
      '<button class="btn primary" type="submit">Save</button><button class="btn ghost" type="button" id="skip">Skip</button>' +
      '<span class="small muted" style="flex-basis:100%">Optional. It sets up the Degree Planner for you and stays on this device.</span></form>';
  }
  function entries() {
    const prog = programs.find((p) => p.id === store.get("program", ""));
    const done = week ? Object.values(week.done).filter(Boolean).length : 0, total = week ? week.courses.length * week.tasks.length : 0;
    const cards = [
      ["planner", "route", "Plan my degree", prog ? prog.name + ": credits left and your term-by-term plan" : "Credits left, your term-by-term plan and graduation term"],
      ["grades", "target", "Check my grades", "See what you need on the rest of a course"],
      ["cite", "quote", "Cite a source", "APA 7 references and in-text citations in seconds"],
      ["week", "calendar-check", "Plan my week", week ? done + " of " + total + " tasks done this week" : "A simple checklist for each course, every week"],
    ];
    return '<div class="entries">' + cards.map(([id, ico, t, d]) => '<a class="entry" href="#/' + id + '"><span class="ico">' + icon(ico, { size: 22 }) + '</span><span class="txt"><b>' + esc(t) + "</b><br><span>" + esc(d) + '</span></span><span class="go">Open →</span></a>').join("") + "</div>";
  }
  function draw() {
    el.innerHTML = onboarding() +
      '<section class="home-hero"><div><h1>Plan your degree. Know your grades. Cite with confidence.</h1>' +
      "<p>Free, unofficial tools for University of the People students. No sign-up, and everything stays on your device.</p></div>" +
      '<a class="due" href="#/deadlines" style="text-decoration:none;color:inherit"><div class="l">Weekly work is due in</div><div class="clock" id="dcd">–</div>' +
      '<div class="when">' + esc(f(due)) + " your time</div>" +
      '<div class="progress" aria-hidden="true"><span style="width:' + (elapsed * 100).toFixed(1) + '%"></span></div>' +
      '<div class="small muted" style="margin-top:8px">' + esc(termLine ? termLine + " · " : "") + "Wednesday 11:55 PM UoPeople Time</div></a></section>" +
      entries() +
      '<div class="quiet"><div><h2 class="small muted" style="margin:0 0 8px;font-weight:600">All tools</h2><ul class="links">' +
        TOOLS.filter((t) => t.id).map((t) => '<li><a href="#/' + t.id + '">' + icon(t.ico, { size: 18 }) + esc(t.title) + "</a></li>").join("") + "</ul></div>" +
      '<div><h2 class="small muted" style="margin:0 0 8px;font-weight:600">Good to know</h2><p class="small" style="margin:0 0 8px">Termwise is a student project, not an official UoPeople service. Your syllabus and the UoPeople Catalog always come first.</p>' +
      '<p class="small" style="margin:0">Everything you enter is saved only in this browser. Back it up anytime from <a href="#/about">About &amp; Backup</a>. Press <span class="kbd">/</span> to search tools.</p></div></div>';
    tick();
  }
  const tick = () => { const n = el.querySelector("#dcd"); if (n) n.textContent = countdown(weeklyDeadline(Date.now()) - Date.now()).text; };
  draw();
  el.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = el.querySelector("#prog").value;
    if (!v) return el.querySelector("#prog").focus();
    store.set("program", v);
    if (programs.some((p) => p.id === v)) { const pl = store.get("planner", null); store.set("planner", pl ? { ...pl, programId: v } : { ...PLANNER_DEFAULT, programId: v }); }
    draw();
  });
  el.addEventListener("click", (e) => { if (e.target.id === "skip") { store.set("program", ""); draw(); } });
  const iv = setInterval(tick, 1000);
  return () => clearInterval(iv);
}
