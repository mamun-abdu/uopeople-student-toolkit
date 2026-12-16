import { store } from "./store.js";
import { $, esc } from "./ui.js";
import { icon } from "./icons.js";

export const APP = "Kalam";

export const TOOLS = [
  { group: "", id: "", ico: "home", title: "Today", desc: "Deadline, this week and shortcuts" },
  { group: "Plan", id: "planner", ico: "route", title: "Pathway", desc: "Degree plan, graduation term, fees, transfer credit",
    lede: "Tick what you've finished and Kalam lays out the rest of your degree term by term, in prerequisite order.", load: () => import("./views/planner.js") },
  { group: "Plan", id: "grades", ico: "target", title: "Grade Compass", desc: "What you need on what's left of a course",
    lede: "Paste your grades page, pick the letter you want, and see exactly what the remaining work needs.", load: () => import("./views/gradeplanner.js") },
  { group: "Plan", id: "cgpa", ico: "chart-line", title: "CGPA Lab", desc: "Projection, target CGPA, honors, course load",
    lede: "See where this term leaves your CGPA, or work backwards from the CGPA you're aiming for.", load: () => import("./views/cgpa.js") },
  { group: "Write", id: "cite", ico: "quote", title: "Cite Kit", desc: "APA 7 references and in-text citations, DOI lookup",
    lede: "Build APA 7 references for journals, books, chapters, webpages, reports, videos and course materials.", load: () => import("./views/cite.js") },
  { group: "Write", id: "check", ico: "spell-check", title: "Citation Check", desc: "Match in-text citations to your reference list",
    lede: "Paste a draft with its references. Kalam flags citations with no reference, references never cited, and common APA slips.", load: () => import("./views/check.js") },
  { group: "Write", id: "refs", ico: "list-ordered", title: "Ref Tidy", desc: "Sort, de-duplicate and indent a reference list",
    lede: "Drop in a messy reference list and get it alphabetised, de-duplicated and ready to paste with hanging indents.", load: () => import("./views/refs.js") },
  { group: "Write", id: "paper", ico: "file-text", title: "Paper Setup", desc: "APA 7 student title page and format guide",
    lede: "Fill in your details for a correct APA 7 student title page, plus the formatting rules you'll be asked about.", load: () => import("./views/paper.js") },
  { group: "Write", id: "words", ico: "ruler", title: "Word Meter", desc: "Word counts for posts and assignments",
    lede: "Count words the way most instructors do, with or without the reference list, against your target.", load: () => import("./views/words.js") },
  { group: "Write", id: "reply", ico: "messages-square", title: "Reply Guide", desc: "Structure checklist for discussion replies",
    lede: "A checklist for strong discussion posts and peer replies. It checks structure; the words stay yours.", load: () => import("./views/reply.js") },
  { group: "Week", id: "deadlines", ico: "alarm-clock", title: "11:55 Clock", desc: "Weekly deadlines in your time zone, calendar file",
    lede: "UoPeople runs on fixed GMT-5. Here is when Wednesday 11:55 PM actually lands where you live.", load: () => import("./views/deadlines.js") },
  { group: "Week", id: "week", ico: "calendar-check", title: "This Week", desc: "Per-course task list that resets each learning week",
    lede: "One row per course, one tick per task. It clears itself when the next learning week starts.", load: () => import("./views/week.js") },
  { group: "Week", id: "timer", ico: "timer", title: "Focus Timer", desc: "Pomodoro-style study sessions",
    lede: "Work in focused blocks with short breaks. Keep this tab open; it chimes when time is up.", load: () => import("./views/timer.js") },
  { group: "Week", id: "notes", ico: "notebook-pen", title: "Unit Notes", desc: "Reading notes per course and unit",
    lede: "Keep your reading notes by course and unit. They're saved on this device only.", load: () => import("./views/notes.js") },
  { group: "Week", id: "checklists", ico: "clipboard-check", title: "Ready Lists", desc: "Before you submit, peer assess or sit an exam",
    lede: "Quick checklists for the moments that cost marks when rushed.", load: () => import("./views/checklists.js") },
  { group: "Kalam", id: "about", ico: "info", title: "Sources & Backup", desc: "Where every rule comes from; export your data",
    lede: "Every number in Kalam comes from an official UoPeople page. Here are the links, the dates they were checked, and your backup tools.", load: () => import("./views/about.js") },
];

function renderNav(active) {
  let html = "", last = null;
  for (const t of TOOLS) {
    if (t.group !== last) { if (t.group) html += '<div class="nav-group">' + esc(t.group) + "</div>"; last = t.group; }
    html += '<a href="#/' + t.id + '"' + (t.id === active ? ' aria-current="page"' : "") + ">" + icon(t.ico, { size: 18 }) + esc(t.title) + "</a>";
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
  $("#crumb").textContent = tool.id ? (tool.group + " / " + tool.title) : APP + " · unofficial UoPeople toolkit";
  document.title = tool.id ? tool.title + " · " + APP : APP + " · Unofficial UoPeople Student Toolkit";
  try {
    const mod = tool.load ? await tool.load() : await import("./views/dashboard.js");
    el.innerHTML = "";
    let target = el;
    if (tool.id) {
      el.innerHTML = '<header class="page-head"><div class="eyebrow">' + icon(tool.ico, { size: 14 }) + esc(tool.group) + '</div><h1>' + esc(tool.title) + "</h1><p>" + esc(tool.lede) + '</p></header><div class="view"></div>';
      target = el.querySelector(".view");
    }
    cleanup = await mod.render(target);
  } catch (e) {
    console.error(e);
    el.innerHTML = '<div class="empty">' + icon("circle-alert", { size: 28 }) + "<b>That didn't load</b>" + esc(e.message) + ' <p><a class="btn" href="#/">Back to Today</a></p></div>';
  }
  el.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

const themeBtn = $("#themeBtn");
themeBtn.innerHTML = icon("sun-moon", { size: 18 });
$("#menuBtn").innerHTML = icon("menu", { size: 20 });
$("#paletteBtn").innerHTML = icon("search", { size: 16 }) + '<span class="hide-sm">Find a tool</span> <span class="kbd hide-sm">Ctrl K</span>';
function setTheme(t) { document.documentElement.dataset.theme = t; store.set("theme", t); }
themeBtn.addEventListener("click", () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));

const sidebar = $("#sidebar"), menuBtn = $("#menuBtn");
function closeMenu() { sidebar.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }
menuBtn.addEventListener("click", () => { const o = sidebar.classList.toggle("open"); menuBtn.setAttribute("aria-expanded", String(o)); if (o) sidebar.querySelector("a")?.focus(); });
document.addEventListener("click", (e) => { if (sidebar.classList.contains("open") && !sidebar.contains(e.target) && !menuBtn.contains(e.target)) closeMenu(); });

// Command palette
const pal = $("#palette"), pin = $("#paletteInput"), plist = $("#paletteList");
let sel = 0, matches = [], lastFocus = null;
function drawPalette() {
  const q = pin.value.toLowerCase().trim();
  matches = TOOLS.filter((t) => !q || (t.title + " " + t.desc + " " + t.group).toLowerCase().includes(q));
  sel = Math.min(sel, Math.max(0, matches.length - 1));
  plist.innerHTML = matches.map((t, i) => '<li role="option" id="opt-' + i + '" data-id="' + t.id + '" aria-selected="' + (i === sel) + '">' + icon(t.ico) + "<span><b>" + esc(t.title) + '</b><br><span class="small muted">' + esc(t.desc) + "</span></span></li>").join("") || '<li class="muted">Nothing matches. Try “apa”, “deadline” or “gpa”.</li>';
  pin.setAttribute("aria-activedescendant", matches.length ? "opt-" + sel : "");
  plist.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
}
function openPalette() { lastFocus = document.activeElement; pal.classList.add("open"); pin.value = ""; sel = 0; drawPalette(); pin.focus(); }
function closePalette() { pal.classList.remove("open"); lastFocus?.focus?.(); }
function go(id) { pal.classList.remove("open"); location.hash = "#/" + id; }
$("#paletteBtn").addEventListener("click", openPalette);
pin.addEventListener("input", () => { sel = 0; drawPalette(); });
pin.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") { sel = Math.min(sel + 1, matches.length - 1); drawPalette(); e.preventDefault(); }
  else if (e.key === "ArrowUp") { sel = Math.max(sel - 1, 0); drawPalette(); e.preventDefault(); }
  else if (e.key === "Enter" && matches[sel]) go(matches[sel].id);
  else if (e.key === "Escape") closePalette();
  else if (e.key === "Tab") e.preventDefault();
});
plist.addEventListener("click", (e) => { const li = e.target.closest("li[data-id]"); if (li) go(li.dataset.id); });
pal.addEventListener("click", (e) => { if (e.target === pal) closePalette(); });
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); pal.classList.contains("open") ? closePalette() : openPalette(); }
  else if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement.tagName) && !document.activeElement.isContentEditable && !pal.classList.contains("open")) { e.preventDefault(); openPalette(); }
  else if (e.key === "Escape" && sidebar.classList.contains("open")) { closeMenu(); menuBtn.focus(); }
});

window.addEventListener("hashchange", route);
route();

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
