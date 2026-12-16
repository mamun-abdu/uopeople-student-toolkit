import { store } from "../store.js";
import { esc } from "../ui.js";

let state = null; // survives navigation within the session

export async function render(el) {
  const cfg = store.get("timer", { focus: 25, short: 5, long: 15, every: 4 });
  const today = new Date().toDateString();
  const log = store.get("timer:log", { day: today, count: 0 });
  if (log.day !== today) { log.day = today; log.count = 0; store.set("timer:log", log); }
  state ??= { mode: "focus", endAt: null, left: cfg.focus * 60000, cycle: 0 };
  const label = { focus: "Focus", short: "Short break", long: "Long break" };

  el.innerHTML = '<div class="card" style="text-align:center"><div class="seg" role="group" id="modes">' + Object.entries(label).map(([k, l]) => '<button type="button" data-m="' + k + '">' + l + "</button>").join("") + '</div><div class="timer" id="t" aria-live="off"></div><div class="inline" style="justify-content:center"><button class="btn primary" id="go"></button><button class="btn" id="rs">Reset</button></div><p class="muted small" id="lg"></p></div>' +
    '<div class="card"><h2>Settings (minutes)</h2><div class="row">' + [["focus", "Focus"], ["short", "Short break"], ["long", "Long break"], ["every", "Long break every N focus sessions"]].map(([k, l]) => '<div><label for="c' + k + '">' + l + '</label><input id="c' + k + '" data-c="' + k + '" type="number" min="1" max="120" value="' + esc(cfg[k]) + '"></div>').join("") + "</div></div>";

  const beep = () => { try { const a = new AudioContext(), o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.setValueAtTime(0.2, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 1); o.start(); o.stop(a.currentTime + 1); } catch {} };
  const remaining = () => (state.endAt ? Math.max(0, state.endAt - Date.now()) : state.left);
  const setMode = (m) => { state.mode = m; state.endAt = null; state.left = cfg[m] * 60000; draw(); };
  function draw() {
    const ms = remaining(); const m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000);
    const txt = String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
    el.querySelector("#t").textContent = txt;
    document.title = (state.endAt ? txt + " · " : "") + "Study Timer";
    el.querySelector("#go").textContent = state.endAt ? "Pause" : "Start";
    el.querySelectorAll("#modes button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.m === state.mode)));
    el.querySelector("#lg").textContent = log.count + " focus session" + (log.count === 1 ? "" : "s") + " today";
  }
  function tick() {
    if (state.endAt && Date.now() >= state.endAt) {
      beep();
      if ("Notification" in window && Notification.permission === "granted") new Notification(label[state.mode] + " finished");
      if (state.mode === "focus") { log.count++; store.set("timer:log", log); state.cycle++; setMode(state.cycle % cfg.every === 0 ? "long" : "short"); }
      else setMode("focus");
      return;
    }
    draw();
  }
  el.addEventListener("click", (e) => {
    const t = e.target;
    if (t.dataset.m) setMode(t.dataset.m);
    else if (t.id === "go") { if (state.endAt) { state.left = remaining(); state.endAt = null; } else { state.endAt = Date.now() + state.left; if ("Notification" in window && Notification.permission === "default") Notification.requestPermission(); } draw(); }
    else if (t.id === "rs") setMode(state.mode);
  });
  el.addEventListener("change", (e) => { const k = e.target.dataset.c; if (k) { cfg[k] = Math.max(1, +e.target.value || 1); store.set("timer", cfg); if (!state.endAt) setMode(state.mode); } });
  draw();
  const iv = setInterval(tick, 500);
  return () => { clearInterval(iv); };
}
