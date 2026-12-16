import { esc, loadData } from "../ui.js";
import { TOOLS } from "../app.js";
import { store } from "../store.js";
import { icon } from "../icons.js";
import { weeklyDeadline, learningJournalDeadline, termStatus, countdown } from "../lib/deadlines.js";

const ticks = '<svg class="ticks" viewBox="0 0 100 100" aria-hidden="true">' + Array.from({ length: 60 }, (_, i) => { const a = (i * 6 * Math.PI) / 180, r1 = i % 5 ? 44 : 38; return '<line x1="' + (50 + Math.sin(a) * r1).toFixed(2) + '" y1="' + (50 - Math.cos(a) * r1).toFixed(2) + '" x2="' + (50 + Math.sin(a) * 48).toFixed(2) + '" y2="' + (50 - Math.cos(a) * 48).toFixed(2) + '" stroke="currentColor" stroke-width="' + (i % 5 ? 0.8 : 2) + '"/>'; }).join("") + '<line x1="50" y1="50" x2="44" y2="30" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><line x1="50" y1="50" x2="50" y2="22" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

function greeting(h) { return h < 5 ? "Up late?" : h < 12 ? "Good morning." : h < 17 ? "Good afternoon." : "Good evening."; }

export async function render(el) {
  const D = await loadData();
  const now = Date.now();
  const due = weeklyDeadline(now);
  const lj = learningJournalDeadline(now);
  const ts = termStatus(now, D.calendar);
  const weekKey = String(due);
  const wk = store.get("week", null);
  const st = wk && wk.weekKey === weekKey ? wk : wk ? { ...wk, weekKey, done: {} } : null;
  const f = (ms) => new Intl.DateTimeFormat(undefined, { weekday: "long", hour: "numeric", minute: "2-digit" }).format(ms);
  const fd = (iso) => new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(iso + "T12:00:00"));
  const termChip = ts ? (ts.inTerm ? "Term " + ts.term.term + " · " + (ts.week === 9 ? "exam week" : "unit " + ts.week + " of 8") : "Term " + ts.term.term + " starts " + fd(ts.term.start)) : "";
  const refs = store.get("refs", []).length, gp = (store.get("gradeplanner", null)?.courses || []).length;

  function weekCard() {
    if (!st) return '<div class="card"><h2>This week</h2><div class="empty">' + icon("calendar-check", { size: 28 }) + '<b>Nothing tracked yet</b>Add your courses once and get a fresh checklist every Thursday.<p><a class="btn primary" href="#/week">Set up This Week</a></p></div></div>';
    const total = st.courses.length * st.tasks.length;
    const done = Object.values(st.done).filter(Boolean).length;
    const next = [];
    st.courses.forEach((c, ci) => st.tasks.forEach((t, ti) => { if (!st.done[ci + ":" + ti] && next.length < 5) next.push({ k: ci + ":" + ti, c, t }); }));
    return '<div class="card"><div class="sect" style="margin:0 0 8px"><h2>This week</h2><a class="small" href="#/week">Open</a></div>' +
      '<div class="progress" role="progressbar" aria-label="Tasks done this week" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + done + '"><span style="width:' + (total ? (done / total) * 100 : 0) + '%"></span></div><p class="small muted" style="margin:6px 0 4px">' + done + " of " + total + " done</p>" +
      (next.length ? next.map((n) => '<label class="check"><input type="checkbox" data-k="' + n.k + '"><span>' + esc(n.t) + (st.courses.length > 1 ? ' <span class="small muted">· ' + esc(n.c) + "</span>" : "") + "</span></label>").join("") : '<p><b>All done for this week.</b> Rest, or get ahead on next week\'s reading.</p>') + "</div>";
  }

  const pick = (ids) => ids.map((id) => TOOLS.find((t) => t.id === id)).filter(Boolean);
  const row = (t, extra = "") => '<li><a href="#/' + t.id + '">' + icon(t.ico) + "<span>" + esc(t.title) + "<small>" + esc(extra || t.desc) + "</small></span>" + icon("arrow-right", { size: 16 }).replace('class="i"', 'class="i go"') + "</a></li>";

  function draw() {
    el.innerHTML =
      '<div class="dash">' +
        '<section class="hero" aria-labelledby="dueH">' + ticks +
          '<h1 id="dueH">' + greeting(new Date().getHours()) + " Weekly work is due in</h1>" +
          '<div class="clock" id="dcd" aria-live="off">–</div>' +
          '<div class="when">' + esc(f(due)) + " your time · <span style=\"white-space:nowrap\">Wednesday 11:55 PM UoPeople Time (GMT-5)</span></div>" +
          '<div class="row-meta">' + (termChip ? '<a class="chip gold" href="#/deadlines">' + esc(termChip) + "</a>" : "") + '<a class="chip" href="#/deadlines">Learning journal: ' + esc(f(lj)) + "</a></div>" +
          '<div class="wkbar" aria-hidden="true"><span style="width:' + (100 * (1 - (due - now) / (7 * 864e5))).toFixed(1) + '%"></span></div><div class="small" style="margin-top:6px">Day ' + Math.min(7, Math.floor((7 * 864e5 - (due - now)) / 864e5) + 1) + " of 7 in this learning week</div>" +
        "</section>" + weekCard() +
      "</div>" +
      '<div class="sect"><h2>Pick up where you left off</h2><span class="small muted">Press <span class="kbd">/</span> to find any tool</span></div>' +
      '<div class="grid g3">' +
        '<div class="card"><h2>' + icon("graduation-cap", { size: 18 }) + " Plan</h2><ul class=\"quick\">" + pick(["planner", "grades", "cgpa"]).map((t) => row(t, t.id === "grades" && gp ? gp + " course" + (gp > 1 ? "s" : "") + " saved" : "")).join("") + "</ul></div>" +
        '<div class="card"><h2>' + icon("pen-line", { size: 18 }) + " Write</h2><ul class=\"quick\">" + pick(["cite", "check", "paper", "reply"]).map((t) => row(t, t.id === "cite" && refs ? refs + " reference" + (refs > 1 ? "s" : "") + " in your list" : "")).join("") + "</ul></div>" +
        '<div class="card"><h2>' + icon("alarm-clock", { size: 18 }) + " Week</h2><ul class=\"quick\">" + pick(["timer", "notes", "checklists", "words"]).map((t) => row(t)).join("") + "</ul></div>" +
      "</div>" +
      '<p class="small muted" style="margin-top:var(--s5)">' + icon("shield-check", { size: 16 }) + " Everything you type stays in this browser. Kalam has no accounts, no tracking and no server. Back up from <a href=\"#/about\">Sources &amp; Backup</a>.</p>";
    tick();
  }
  const tick = () => { const n = el.querySelector("#dcd"); if (n) n.textContent = countdown(weeklyDeadline(Date.now()) - Date.now()).text; };
  draw();
  el.addEventListener("change", (e) => { const k = e.target.dataset.k; if (k && st) { st.done[k] = e.target.checked; store.set("week", st); draw(); } });
  const iv = setInterval(tick, 1000);
  return () => clearInterval(iv);
}
