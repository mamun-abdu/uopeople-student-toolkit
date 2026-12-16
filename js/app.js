import { store } from "./store.js";
import { $, esc } from "./ui.js";

export const TOOLS = [
  { group: "Start", id: "", ico: "🏠", title: "Dashboard", desc: "All tools and this week at a glance" },
  { group: "Plan", id: "planner", ico: "🎓", title: "Degree Planner", desc: "Credits left, term plan, graduation date, fees, transfer ideas", load: () => import("./views/planner.js") },
  { group: "Plan", id: "grades", ico: "🎯", title: "What Do I Need?", desc: "Mid-term grade planner per course", load: () => import("./views/gradeplanner.js") },
  { group: "Plan", id: "cgpa", ico: "📈", title: "CGPA & Honors", desc: "Projection, target CGPA and honors", load: () => import("./views/cgpa.js") },
  { group: "Write", id: "cite", ico: "📚", title: "APA 7 Citation Generator", desc: "References and in-text citations, DOI autofill", load: () => import("./views/cite.js") },
  { group: "Write", id: "check", ico: "✅", title: "APA Checker", desc: "Check citations against your reference list", load: () => import("./views/check.js") },
  { group: "Write", id: "refs", ico: "🧹", title: "Reference List Formatter", desc: "Clean, de-duplicate and sort references", load: () => import("./views/refs.js") },
  { group: "Write", id: "words", ico: "🔢", title: "Word Counter", desc: "Word targets for posts and assignments", load: () => import("./views/words.js") },
  { group: "Week", id: "deadlines", ico: "⏰", title: "Deadline Clock", desc: "Weekly deadlines in your time zone, .ics export", load: () => import("./views/deadlines.js") },
  { group: "Week", id: "week", ico: "🗓️", title: "Weekly Tracker", desc: "This week's tasks, resets every learning week", load: () => import("./views/week.js") },
  { group: "Week", id: "timer", ico: "⏱️", title: "Study Timer", desc: "Pomodoro focus timer", load: () => import("./views/timer.js") },
  { group: "Week", id: "notes", ico: "📝", title: "Reading Notes", desc: "Notes per course and unit, saved locally", load: () => import("./views/notes.js") },
  { group: "Week", id: "checklists", ico: "☑️", title: "Checklists", desc: "Discussion replies, peer assessment, exam prep", load: () => import("./views/checklists.js") },
  { group: "Info", id: "about", ico: "ℹ️", title: "About the Data", desc: "Sources, verification dates, privacy, integrity", load: () => import("./views/about.js") },
];

function renderNav(active) {
  let html = "", last = "";
  for (const t of TOOLS) {
    if (t.group !== last) { html += '<div class="nav-group">' + esc(t.group) + "</div>"; last = t.group; }
    html += '<a href="#/' + t.id + '"' + (t.id === active ? ' aria-current="page"' : "") + '><span class="ico" aria-hidden="true">' + t.ico + "</span>" + esc(t.title) + "</a>";
  }
  $("#nav").innerHTML = html;
}

let cleanup = null;
async function route() {
  const id = location.hash.replace(/^#\/?/, "").split("?")[0];
  const tool = TOOLS.find((t) => t.id === id) || TOOLS[0];
  renderNav(tool.id);
  closeMenu();
  if (typeof cleanup === "function") { try { cleanup(); } catch {} }
  cleanup = null;
  // Fresh element per view so listeners from the previous tool are dropped.
  const old = $("#content");
  const el = old.cloneNode(false);
  old.replaceWith(el);
  $("#pageTitle").textContent = tool.title;
  document.title = (tool.id ? tool.title + " · " : "") + "UoPeople Student Toolkit";
  try {
    const mod = tool.load ? await tool.load() : await import("./views/dashboard.js");
    el.innerHTML = "";
    cleanup = await mod.render(el);
  } catch (e) {
    console.error(e);
    el.innerHTML = '<div class="card"><h2>Something went wrong</h2><p class="muted">' + esc(e.message) + "</p></div>";
  }
  el.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function setTheme(t) { document.documentElement.dataset.theme = t; store.set("theme", t); }
$("#themeBtn").addEventListener("click", () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));

const sidebar = $("#sidebar"), menuBtn = $("#menuBtn");
function closeMenu() { sidebar.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }
menuBtn.addEventListener("click", () => { const o = sidebar.classList.toggle("open"); menuBtn.setAttribute("aria-expanded", String(o)); });
document.addEventListener("click", (e) => { if (sidebar.classList.contains("open") && !sidebar.contains(e.target) && e.target !== menuBtn) closeMenu(); });

// Command palette
const pal = $("#palette"), pin = $("#paletteInput"), plist = $("#paletteList");
let sel = 0, matches = [];
function drawPalette() {
  const q = pin.value.toLowerCase().trim();
  matches = TOOLS.filter((t) => !q || (t.title + " " + t.desc).toLowerCase().includes(q));
  sel = Math.min(sel, Math.max(0, matches.length - 1));
  plist.innerHTML = matches.map((t, i) => '<li role="option" data-id="' + t.id + '" aria-selected="' + (i === sel) + '"><span>' + t.ico + "</span><span><b>" + esc(t.title) + '</b><br><span class="small muted">' + esc(t.desc) + "</span></span></li>").join("") || '<li class="muted">No tools found</li>';
}
function openPalette() { pal.classList.add("open"); pin.value = ""; sel = 0; drawPalette(); pin.focus(); }
function closePalette() { pal.classList.remove("open"); }
function go(id) { closePalette(); location.hash = "#/" + id; }
$("#paletteBtn").addEventListener("click", openPalette);
pin.addEventListener("input", () => { sel = 0; drawPalette(); });
pin.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") { sel = Math.min(sel + 1, matches.length - 1); drawPalette(); e.preventDefault(); }
  else if (e.key === "ArrowUp") { sel = Math.max(sel - 1, 0); drawPalette(); e.preventDefault(); }
  else if (e.key === "Enter" && matches[sel]) go(matches[sel].id);
  else if (e.key === "Escape") closePalette();
});
plist.addEventListener("click", (e) => { const li = e.target.closest("li[data-id]"); if (li) go(li.dataset.id); });
pal.addEventListener("click", (e) => { if (e.target === pal) closePalette(); });
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); pal.classList.contains("open") ? closePalette() : openPalette(); }
  else if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement.tagName) && !pal.classList.contains("open")) { e.preventDefault(); openPalette(); }
});

window.addEventListener("hashchange", route);
route();

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
