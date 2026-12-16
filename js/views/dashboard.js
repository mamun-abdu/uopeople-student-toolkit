import { esc, loadData } from "../ui.js";
import { TOOLS } from "../app.js";
import { store } from "../store.js";
import { icon } from "../icons.js";
import { weeklyDeadline, termStatus, countdown } from "../lib/deadlines.js";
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

const UL = '<svg viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true"><path d="M2 8 C 40 2, 80 11, 120 6 S 180 3, 198 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';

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
  const termLine = ts ? (ts.inTerm ? "Term " + ts.term.term + " · " + (ts.week === 9 ? "exam week" : "Unit " + ts.week + " of 8") : "Term " + ts.term.term + " starts " + fd(ts.term.start)) : "";
  const elapsed = Math.max(0, Math.min(1, 1 - (due - now) / (7 * 864e5)));

  function onboarding() {
    if (store.get("program", null) !== null) return "";
    return '<form class="onboard" id="onb"><label for="prog">Welcome! What’s your program?</label><select id="prog"><option value="">Choose your program</option>' +
      programs.map((p) => '<option value="' + esc(p.id) + '">' + esc(p.name) + "</option>").join("") + '<option value="other">Another program</option></select>' +
      '<button class="btn primary" type="submit">Save</button><button class="btn ghost" type="button" id="skip">Skip</button>' +
      '<span class="small muted" style="flex-basis:100%">Optional. It sets up the Degree Planner for you and stays on this device.</span></form>';
  }
  function plannerMini() {
    const pl = store.get("planner", null);
    const prog = programs.find((p) => p.id === (pl?.programId || store.get("program", "")));
    const taken = pl ? Object.keys(pl.statuses || {}).filter((c) => isTaken(pl.statuses[c])) : [];
    if (prog && taken.length) {
      const cr = taken.reduce((s, c) => s + (courses[c]?.credits ?? 3), 0) + (pl.custom || []).filter((c) => isTaken(c.status)).reduce((s, c) => s + (+c.credits || 0), 0);
      const pct = Math.min(100, (cr / prog.totalCredits) * 100);
      return '<div class="mini"><div class="small muted">' + esc(prog.name) + '</div><div class="big">' + cr + " <small class=\"muted\" style=\"font-size:.9rem\">of " + prog.totalCredits + ' credits</small></div><div class="bar"><span style="width:' + pct.toFixed(1) + '%"></span></div><div class="small muted">' + Math.round(pct) + "% of the way there</div></div>";
    }
    return '<div class="mini" aria-hidden="true"><div class="mrow"><span>Term 1</span><span><code>UNIV 1001</code> · <code>ENGL 1102</code></span></div><div class="mrow"><span>Term 2</span><span><code>MATH 1201</code> · <code>CS 1101</code></span></div><div class="mrow"><span>Term 3</span><span><code>PHIL 1404</code> · <code>CS 1102</code></span></div><div class="bar"><span style="width:35%"></span></div><div class="small muted">Example plan</div></div>';
  }
  function weekMini() {
    if (week && week.courses.length) {
      const items = week.tasks.slice(0, 3).map((t, i) => ({ t, on: !!week.done["0:" + i] }));
      const done = Object.values(week.done).filter(Boolean).length, total = week.courses.length * week.tasks.length;
      return '<div class="mini">' + items.map((x) => '<div class="chk' + (x.on ? " on" : "") + '"><i>' + (x.on ? "✓" : "") + "</i><span>" + esc(x.t) + "</span></div>").join("") + '<div class="small muted" style="margin-top:4px">' + done + " of " + total + " done this week</div></div>";
    }
    return '<div class="mini" aria-hidden="true"><div class="chk on"><i>✓</i><span>Discussion post</span></div><div class="chk"><i></i><span>Reply to 3 peers</span></div><div class="chk"><i></i><span>Written assignment</span></div></div>';
  }
  function tiles() {
    const t = (id, tab, title, desc, mini, go, wide) => '<a class="tile' + (wide ? " wide" : "") + '" href="#/' + id + '">' + (tab ? '<span class="tab">' + tab + "</span>" : "") + "<h2>" + title + "</h2><p>" + desc + "</p>" + mini + '<span class="go">' + go + " →</span></a>";
    return '<div class="spread">' +
      t("planner", "Plan", "Plan my degree", "Credits left, a term-by-term plan and your likely graduation term.", plannerMini(), "Open the planner", true) +
      t("grades", "", "Check my grades", "What you need on the rest of a course.", '<div class="mini" aria-hidden="true"><div class="small muted">Example: midterm 78%, aiming for a B</div><div class="big">Final: 81%</div></div>', "Work it out") +
      t("cite", "", "Cite a source", "APA 7 references and in-text citations.", '<div class="mini" aria-hidden="true"><div class="ref">Dillard, J. P. (2020). <i>Currents in the study of persuasion.</i> Routledge.</div></div>', "Make a citation") +
      t("week", "Week", "Plan my week", "A small checklist per course, reset every week.", weekMini(), "Open this week", true) +
      "</div>";
  }
  function graduation() {
    const pl = store.get("planner", null);
    if (!pl) return "";
    const p = progressOf(D, pl, ts);
    if (!p.started) return "";
    const reached = milestones(p);
    const wl = weeksLeft(p, D.calendar);
    const big = p.terms ? p.terms + (p.terms === 1 ? " term" : " terms") : "Done!";
    return '<section class="grad" aria-labelledby="gh"><h2 id="gh">Graduation countdown</h2><div class="grad-row"><div><div class="big-num">' + big + '</div><div class="small muted">' + (p.terms ? "left, about " + wl + " weeks" : "All requirements covered") + "</div></div>" +
      '<div><div class="big-num">' + p.pct + '%</div><div class="small muted">' + (p.sum.earned + p.sum.progress) + " of " + p.sum.total + ' credits</div></div></div>' +
      (p.last ? '<p class="small" style="margin:8px 0 0">Expected final term: <b>' + esc(p.last.label) + "</b></p>" : "") +
      (reached.length ? '<ul class="miles" aria-label="Milestones reached">' + reached.map((m) => '<li title="' + esc(m.label) + '"><span aria-hidden="true">★</span> ' + esc(m.label) + "</li>").join("") + "</ul>" : "") +
      '<p class="small muted" style="margin:8px 0 0">' + esc(p.program.name) + ' · <a href="#/planner">Update in the planner</a></p></section>';
  }
  function celebrate() {
    const pl = store.get("planner", null); if (!pl) return;
    const p = progressOf(D, pl, ts); if (!p.started) return;
    const seen = new Set(store.get("milestones", []));
    const fresh = milestones(p).filter((m) => !seen.has(m.id));
    if (!fresh.length) return;
    fresh.forEach((m) => seen.add(m.id)); store.set("milestones", [...seen]);
    const msg = document.createElement("div"); msg.className = "toast show"; msg.setAttribute("role", "status");
    msg.textContent = "Milestone reached: " + fresh.map((m) => m.label).join(" and ") + ". Nice work!";
    document.body.appendChild(msg); setTimeout(() => msg.remove(), 6000);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cv = document.createElement("canvas"); cv.className = "confetti"; cv.setAttribute("aria-hidden", "true");
    cv.width = innerWidth; cv.height = innerHeight; document.body.appendChild(cv);
    const ctx = cv.getContext("2d"), colors = ["#b83a24", "#ffe36e", "#1e1a15", "#f2c500", "#ffffff"];
    const bits = Array.from({ length: 90 }, () => ({ x: cv.width / 2 + (Math.random() - 0.5) * 200, y: cv.height * 0.35, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 12 - 4, s: 5 + Math.random() * 6, r: Math.random() * 6, c: colors[(Math.random() * colors.length) | 0] }));
    const t0 = performance.now();
    (function frame(t) {
      const dt = Math.min(40, t - t0) / 1000; ctx.clearRect(0, 0, cv.width, cv.height);
      for (const b of bits) { b.vy += 0.35; b.x += b.vx; b.y += b.vy; b.r += 0.1; ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r); ctx.fillStyle = b.c; ctx.fillRect(-b.s / 2, -b.s / 2, b.s, b.s * 0.6); ctx.restore(); }
      if (t - t0 < 2600) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }
  function dates() {
    const list = keyDates(D.calendar, now);
    if (!list.length) return "";
    return '<section class="dates" aria-labelledby="kd"><h2 id="kd">Key dates</h2><ol>' + list.map((x) => '<li><span class="d">' + esc(fd(x.date, { day: "numeric" })) + "<small>" + esc(fd(x.date, { month: "short" })) + '</small></span><span class="t">' + esc(x.label) + "<span>Term " + x.term + " · AY " + esc(D.calendar.academicYear) + "</span></span></li>").join("") +
      '</ol><p class="small muted" style="margin:8px 0 0">From the UoPeople academic calendar. <a href="#/deadlines">All dates</a></p></section>';
  }
  function draw() {
    el.innerHTML = onboarding() + '<div class="home"><div>' +
      '<section class="hero"><div class="kicker">For University of the People students</div><h1>Plan your degree. Know your grades. <span class="ul">Cite with confidence.' + UL + "</span></h1>" +
      "<p>Free, unofficial tools for UoPeople. No sign-up, <mark>everything stays on your device</mark>.</p></section>" + tiles() + "</div>" +
      '<aside class="side"><a class="sticky" href="#/deadlines"><div class="l">Weekly work due in</div><div class="clock" id="dcd">–</div>' +
      '<div class="when small">' + esc(f(due)) + " your time</div>" +
      '<div class="progress" aria-hidden="true"><span style="width:' + (elapsed * 100).toFixed(1) + '%"></span></div>' +
      '<div class="small" style="margin-top:8px">' + esc(termLine ? termLine + " · " : "") + "Wed 11:55 PM UoPeople Time</div></a>" +
      graduation() +
      dates() +
      '<p class="note-aside">Termwise is a student project, not an official UoPeople service. Your syllabus and the Catalog come first. Back up your data in <a href="#/about">About &amp; Backup</a>.</p></aside></div>' +
      '<section class="alltools"><h2>All tools</h2><ul class="links">' + TOOLS.filter((t) => t.id && !t.hidden).map((t) => '<li><a href="#/' + t.id + '">' + icon(t.ico, { size: 18 }) + esc(t.title) + "</a></li>").join("") + "</ul></section>";
    tick();
  }
  const tick = () => { const n = el.querySelector("#dcd"); if (n) n.textContent = countdown(weeklyDeadline(Date.now()) - Date.now()).text; };
  draw();
  celebrate();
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
