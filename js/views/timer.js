import { store } from "../store.js";
import { esc, toast } from "../ui.js";
import { sessionTotals, fmtMin } from "../lib/study.js";
import { activePlannerCourses } from "../lib/weekgen.js";

let state = null; // survives navigation within the session

function courseList() {
  const set = new Set();
  const w = store.get("week", null); (w?.courses || []).forEach((c) => c && set.add(c));
  const n = store.get("notes", null); (n?.courses || []).forEach((c) => c && c !== "My course" && set.add(c));
  activePlannerCourses(store.get("planner", null)).forEach((c) => set.add(c));
  return [...set];
}

export async function render(el) {
  const cfg = { focus: 25, short: 5, long: 15, every: 4, sound: true, notify: false, course: "", ...store.get("timer", {}) };
  const sessions = store.get("timer:sessions", []);
  state ??= { mode: "focus", endAt: null, left: cfg.focus * 60000, cycle: 0 };
  const label = { focus: "Focus", short: "Short break", long: "Long break" };
  const save = () => store.set("timer", cfg);

  el.innerHTML = '<div class="grid g2" style="align-items:start"><div class="card" style="text-align:center"><div class="seg" role="group" aria-label="Mode" id="modes">' + Object.entries(label).map(([k, l]) => '<button type="button" data-m="' + k + '">' + l + "</button>").join("") + "</div>" +
    '<div class="timer" id="t" aria-live="off"></div><p class="small muted" id="cyc" style="margin:-6px 0 12px"></p>' +
    '<div class="inline" style="justify-content:center"><button class="btn primary" id="go"></button><button class="btn" id="rs">Reset</button><button class="btn ghost" id="sk">Skip</button></div>' +
    '<div style="text-align:left;margin-top:16px"><label for="crs">Studying for <span class="hint">Optional. Sessions are logged under this course.</span></label><input id="crs" list="crsl" value="' + esc(cfg.course) + '" placeholder="e.g. CS 2205"><datalist id="crsl">' + courseList().map((c) => '<option value="' + esc(c) + '">').join("") + "</datalist></div></div>" +
    '<div class="card"><h2>Your focus time</h2><div class="row" id="tot"></div><div class="bars" id="bars" aria-hidden="true"></div><div id="byc"></div><details class="more" style="margin-top:12px"><summary>Session log</summary><div id="log"></div><button class="btn small" id="clr" style="margin-top:8px">Clear log</button></details></div></div>' +
    '<details class="card"><summary><b>Settings</b></summary><div class="row" style="margin-top:12px">' + [["focus", "Focus (minutes)"], ["short", "Short break"], ["long", "Long break"], ["every", "Long break after N sessions"]].map(([k, l]) => '<div><label for="c' + k + '">' + l + '</label><input id="c' + k + '" data-c="' + k + '" type="number" min="1" max="180" value="' + esc(cfg[k]) + '"></div>').join("") + "</div>" +
    '<label class="check"><input type="checkbox" id="snd"' + (cfg.sound ? " checked" : "") + '><span>Play a soft sound when a session ends</span></label><label class="check"><input type="checkbox" id="ntf"' + (cfg.notify ? " checked" : "") + "><span>Show a notification when a session ends</span></label></details>";

  const beep = () => {
    if (!cfg.sound) return;
    try {
      const a = new AudioContext();
      // Gentle two-note chime (E5 then B5), synthesized so no audio file is needed.
      [[659.25, 0], [987.77, 0.28]].forEach(([f, t]) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = "sine"; o.frequency.value = f;
        o.connect(g); g.connect(a.destination);
        const t0 = a.currentTime + t;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.3);
        o.start(t0); o.stop(t0 + 1.35);
      });
      setTimeout(() => a.close().catch(() => {}), 2200);
    } catch {}
  };
  const remaining = () => (state.endAt ? Math.max(0, state.endAt - Date.now()) : state.left);
  const setMode = (m) => { state.mode = m; state.endAt = null; state.left = cfg[m] * 60000; draw(); };
  function stats() {
    const s = sessionTotals(sessions);
    el.querySelector("#tot").innerHTML = '<div><div class="small muted">Today</div><div class="big-num">' + fmtMin(s.todayMin) + '</div></div><div><div class="small muted">Last 7 days</div><div class="big-num">' + fmtMin(s.weekMin) + "</div></div>";
    const max = Math.max(30, ...s.days.map((d) => d.min));
    el.querySelector("#bars").innerHTML = s.days.map((d) => '<span title="' + d.min + ' min"><i style="height:' + Math.round((d.min / max) * 100) + '%"></i><b>' + new Intl.DateTimeFormat(undefined, { weekday: "narrow" }).format(d.t) + "</b></span>").join("");
    const bc = Object.entries(s.byCourse).sort((a, b) => b[1] - a[1]);
    el.querySelector("#byc").innerHTML = bc.length ? '<ul class="plain small">' + bc.map(([c, m]) => "<li>" + esc(c) + ": <b>" + fmtMin(m) + "</b></li>").join("") + "</ul>" : '<p class="small muted">Finish a focus session to see it here.</p>';
    el.querySelector("#log").innerHTML = sessions.length ? '<ul class="plain small">' + sessions.slice(-30).reverse().map((x) => "<li>" + esc(new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(x.t)) + " · " + x.min + " min" + (x.course ? " · " + esc(x.course) : "") + "</li>").join("") + "</ul>" : '<p class="small muted">No sessions yet.</p>';
  }
  function draw() {
    const ms = remaining(); const m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000);
    const txt = String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
    el.querySelector("#t").textContent = txt;
    document.title = (state.endAt ? txt + " · " : "") + "Study Timer";
    el.querySelector("#go").textContent = state.endAt ? "Pause" : "Start";
    el.querySelector("#cyc").textContent = "Session " + ((state.cycle % cfg.every) + 1) + " of " + cfg.every + " before a long break";
    el.querySelectorAll("#modes button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.m === state.mode)));
  }
  function finish(logIt) {
    if (state.mode === "focus") {
      if (logIt) { sessions.push({ t: Date.now(), min: cfg.focus, course: cfg.course.trim() }); if (sessions.length > 500) sessions.splice(0, sessions.length - 500); store.set("timer:sessions", sessions); stats(); }
      state.cycle++; setMode(state.cycle % cfg.every === 0 ? "long" : "short");
    } else setMode("focus");
  }
  function tick() {
    if (state.endAt && Date.now() >= state.endAt) {
      beep();
      if (cfg.notify && "Notification" in window && Notification.permission === "granted") new Notification(label[state.mode] + " finished", { body: state.mode === "focus" ? "Time for a break." : "Ready for the next session?" });
      finish(true); return;
    }
    draw();
  }
  el.addEventListener("click", (e) => {
    const t = e.target;
    if (t.dataset.m) setMode(t.dataset.m);
    else if (t.id === "go") { if (state.endAt) { state.left = remaining(); state.endAt = null; } else state.endAt = Date.now() + state.left; draw(); }
    else if (t.id === "rs") setMode(state.mode);
    else if (t.id === "sk") finish(false);
    else if (t.id === "clr" && confirm("Clear the whole session log?")) { sessions.length = 0; store.set("timer:sessions", sessions); stats(); }
  });
  el.addEventListener("change", async (e) => {
    const t = e.target, k = t.dataset.c;
    if (k) { cfg[k] = Math.max(1, Math.min(180, +t.value || 1)); save(); if (!state.endAt) setMode(state.mode); }
    else if (t.id === "crs") { cfg.course = t.value; save(); }
    else if (t.id === "snd") { cfg.sound = t.checked; save(); }
    else if (t.id === "ntf") {
      if (t.checked && "Notification" in window && Notification.permission !== "granted") { const p = await Notification.requestPermission(); if (p !== "granted") { t.checked = false; toast("Notifications are blocked in this browser"); } }
      if (t.checked && !("Notification" in window)) { t.checked = false; toast("This browser does not support notifications"); }
      cfg.notify = t.checked; save();
    }
  });
  draw(); stats();
  const iv = setInterval(tick, 500);
  return () => { clearInterval(iv); };
}
