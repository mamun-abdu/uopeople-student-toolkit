import { esc, loadData } from "../ui.js";
import { TOOLS } from "../app.js";
import { store } from "../store.js";
import { weeklyDeadline, termStatus, countdown } from "../lib/deadlines.js";

export async function render(el) {
  const D = await loadData();
  const now = Date.now();
  const ts = termStatus(now, D.calendar);
  const wk = store.get("week", null);
  const total = wk ? wk.courses.length * wk.tasks.length : 0;
  const done = wk && wk.weekKey === String(weeklyDeadline(now)) ? Object.values(wk.done).filter(Boolean).length : 0;
  const fmt = (ms) => new Intl.DateTimeFormat(undefined, { weekday: "long", hour: "numeric", minute: "2-digit" }).format(ms);
  const groups = {};
  for (const t of TOOLS) if (t.id && t.id !== "about") (groups[t.group] ||= []).push(t);
  const names = { Plan: "Plan your degree & grades", Write: "Write & cite (APA 7)", Week: "Your week" };
  el.innerHTML =
    '<div class="card" style="background:linear-gradient(135deg,var(--brand-soft),var(--surface))"><h2 style="font-size:24px">Everything a UoPeople student needs each week, in one place.</h2><p class="muted" style="margin:0 0 8px">Plan your degree, see what grade you need, cite in APA 7 and keep track of the Wednesday deadline. Free, open source and works offline. Your data stays on this device.</p><p class="small" style="margin:0"><b>Unofficial</b> student project · helps with planning and formatting, never does your coursework · <a href="#/about">About the data</a></p></div>' +
    '<div class="grid g3" style="margin-bottom:16px">' +
      '<a class="tile" href="#/deadlines"><span class="ico">⏰</span><b id="dcd">–</b><span>until the weekly deadline (' + esc(fmt(weeklyDeadline(now))) + ", your time)</span></a>" +
      '<a class="tile" href="#/deadlines"><span class="ico">📅</span><b>' + (ts ? (ts.inTerm ? "Term " + ts.term.term + " · Week " + ts.week : "Term " + ts.term.term + " starts " + esc(ts.term.start)) : "Academic calendar") + "</b><span>" + (ts && ts.inTerm ? (ts.week === 9 ? "Final exam week" : "Unit " + ts.week + " of 8") : "Academic calendar 2026–27") + "</span></a>" +
      '<a class="tile" href="#/week"><span class="ico">🗓️</span><b>' + (total ? done + " / " + total + " tasks" : "Start tracking") + "</b><span>this learning week</span></a>" +
    "</div>" +
    Object.entries(groups).map(([g, list]) => '<h2 style="font-size:17px;margin:18px 0 10px">' + esc(names[g] || g) + '</h2><div class="tiles">' + list.map((t) => '<a class="tile" href="#/' + t.id + '"><span class="ico" aria-hidden="true">' + t.ico + "</span><b>" + esc(t.title) + "</b><span>" + esc(t.desc) + "</span></a>").join("") + "</div>").join("") +
    '<p class="small muted" style="margin-top:20px">Tip: press <span class="kbd">Ctrl K</span> or <span class="kbd">/</span> to jump to any tool.</p>';
  const tick = () => { const n = el.querySelector("#dcd"); if (n) n.textContent = countdown(weeklyDeadline(Date.now()) - Date.now()).text; };
  tick();
  const iv = setInterval(tick, 1000);
  return () => clearInterval(iv);
}
