import { store } from "./store.js";
import { $, esc, toast } from "./ui.js";
import { GOATCOUNTER } from "./config.js";
import { icon } from "./icons.js";

export const APP = "Termwise";

export const TOOLS = [
  { group: "", id: "", ico: "home", title: "Home", desc: "Next deadline and quick start" },
  { group: "Plan", id: "planner", ico: "route", title: "Degree Planner", desc: "Credits left, term-by-term plan, graduation term",
    lede: "Mark the courses you've finished. You'll get the rest of your degree laid out term by term, in prerequisite order.", load: () => import("./views/planner.js") },
  { group: "Plan", id: "courses", ico: "book-open", title: "Course Directory", desc: "Every course: credits, prerequisites, what it unlocks",
    lede: "Search every undergraduate course in the catalog: credits, prerequisites, what each one unlocks and which programs use it.", load: () => import("./views/courses.js") },
  { group: "Plan", id: "cgpa", ico: "chart-line", title: "GPA Calculator", desc: "Term GPA, CGPA, target CGPA and honors",
    lede: "See how this term changes your CGPA, or work out the grades you need to reach a target.", load: () => import("./views/cgpa.js") },
  { group: "Grades", id: "grades", ico: "target", title: "Grade Calculator", desc: "What you need on the rest of a course",
    lede: "Enter or paste your course grades and see what you need on the remaining work for each letter grade.", load: () => import("./views/gradeplanner.js") },
  { group: "Write", id: "cite", ico: "quote", title: "APA Citation Generator", desc: "APA 7 references and in-text citations",
    lede: "Create APA 7 references and in-text citations. Paste a DOI to fill in the details automatically.", load: () => import("./views/cite.js") },
  { group: "Write", id: "check", ico: "spell-check", title: "APA Checker", desc: "Check citations and tidy a reference list",
    lede: "Check that your citations and reference list match, or clean up and sort a reference list.", load: () => import("./views/apacheck.js") },
  { group: "Write", id: "paper", ico: "file-text", title: "Title Page & Format", desc: "APA 7 student title page and paper format",
    lede: "Make an APA 7 student title page and check the basic formatting rules.", load: () => import("./views/paper.js") },
  { group: "Write", id: "words", ico: "ruler", title: "Word Counter", desc: "Word count with or without references",
    lede: "Count words against your target, with or without the reference list.", load: () => import("./views/words.js") },
  { group: "Week", id: "deadlines", ico: "alarm-clock", title: "Deadline Clock", desc: "Weekly deadlines in your time zone",
    lede: "UoPeople deadlines use UoPeople Time (GMT-5). Here they are in your own time zone.", load: () => import("./views/deadlines.js") },
  { group: "Week", id: "week", ico: "calendar-check", title: "Weekly Checklist", desc: "Tasks per course, resets each week",
    lede: "A simple checklist for each course. It resets when a new learning week starts.", load: () => import("./views/week.js") },
  { group: "Week", id: "timer", ico: "timer", title: "Study Timer", desc: "Focus sessions with short breaks",
    lede: "Study in focused blocks with short breaks in between.", load: () => import("./views/timer.js") },
  { group: "Week", id: "notes", ico: "notebook-pen", title: "Notes", desc: "Reading notes by course and unit",
    lede: "Keep reading notes by course and unit, saved on this device.", load: () => import("./views/notes.js") },
  { group: "More", id: "lists", ico: "clipboard-check", title: "Checklists", desc: "Discussion posts, submitting, peer assessment, exams",
    lede: "Short checklists for discussion posts, assignments, peer assessment and exams.", load: () => import("./views/lists.js") },
  { group: "More", id: "community", ico: "messages-square", title: "Community", desc: "Questions, study partners, tips and feedback",
    lede: "Ask questions, find study partners and share tips with other UoPeople students.", load: () => import("./views/community.js") },
  { group: "More", id: "about", ico: "info", title: "About & Backup", desc: "Data sources, privacy, backup",
    lede: "Where the rules and numbers come from, how your data is kept, and backup tools.", load: () => import("./views/about.js") },
  { group: "Plan", id: "plan", ico: "route", title: "Shared Degree Plan", desc: "", hidden: true,
    lede: "Someone shared their degree plan with you.", load: () => import("./views/shared.js") },
];
// Old links keep working.
const ALIASES = { refs: "check", reply: "lists", checklists: "lists" };

function renderNav(active) {
  let html = "", last = null, inMore = false;
  for (const t of TOOLS) {
    if (t.hidden) continue;
    if (t.group !== last) {
      if (t.group === "More") { html += '<details' + (TOOLS.some((x) => x.group === "More" && x.id === active) ? " open" : "") + "><summary>More</summary>"; inMore = true; }
      else if (t.group) html += '<div class="nav-group">' + esc(t.group) + "</div>";
      last = t.group;
    }
    html += '<a href="#/' + t.id + '"' + (t.id === active ? ' aria-current="page"' : "") + ">" + icon(t.ico, { size: 18 }) + esc(t.title) + "</a>";
  }
  if (inMore) html += "</details>";
  $("#nav").innerHTML = html;
}

let cleanup = null;
async function route() {
  const path = location.hash.replace(/^#\/?/, "").split("?")[0];
  let [id, ...rest] = path.split("/");
  const arg = rest.join("/");
  if (ALIASES[id]) { id = ALIASES[id]; history.replaceState(null, "", "#/" + id); }
  const tool = TOOLS.find((t) => t.id === id) || TOOLS[0];
  renderNav(tool.hidden ? "planner" : tool.id);
  closeMenu();
  if (typeof cleanup === "function") { try { cleanup(); } catch {} }
  cleanup = null;
  // Fresh element per view so listeners from the previous tool are dropped.
  const old = $("#content");
  const el = old.cloneNode(false);
  old.replaceWith(el);
  $("#crumb").textContent = tool.id ? (tool.group + " / " + tool.title) : "Unofficial toolkit for UoPeople students";
  document.title = tool.id ? tool.title + " · " + APP : APP + " · Unofficial UoPeople Student Toolkit";
  try {
    const mod = tool.load ? await tool.load() : await import("./views/dashboard.js");
    el.innerHTML = "";
    let target = el;
    if (tool.id) {
      el.innerHTML = '<header class="page-head"><div class="eyebrow">' + icon(tool.ico, { size: 14 }) + esc(tool.group) + '</div><h1>' + esc(tool.title) + "</h1><p>" + esc(tool.lede) + '</p></header><div class="view"></div>';
      target = el.querySelector(".view");
    }
    cleanup = await mod.render(target, arg);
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
  matches = TOOLS.filter((t) => !t.hidden).filter((t) => !q || (t.title + " " + t.desc + " " + t.group).toLowerCase().includes(q));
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

// Visit counter (GoatCounter): only when a site code is set in config.js. No cookies.
if (GOATCOUNTER && location.protocol === "https:") {
  const gc = document.createElement("script");
  gc.async = true; gc.src = "https://gc.zgo.at/count.js";
  gc.dataset.goatcounter = "https://" + GOATCOUNTER + ".goatcounter.com/count";
  gc.dataset.goatcounterSettings = JSON.stringify({ no_onload: true });
  const count = () => window.goatcounter?.count?.({ path: "/" + (location.hash.replace(/^#\/?/, "").split("/")[0] || "") });
  gc.onload = count;
  window.addEventListener("hashchange", () => setTimeout(count, 50));
  document.head.appendChild(gc);
}

// Install prompt: offered once, easy to dismiss for good.
const inst = $("#install");
const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);
let deferred = null;
const offer = () => { if (!standalone && !store.get("install:dismissed", false)) inst.hidden = false; };
const dismiss = () => { inst.hidden = true; store.set("install:dismissed", true); };
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; offer(); });
window.addEventListener("appinstalled", dismiss);
if (isIOS) offer();
$("#installX").addEventListener("click", dismiss);
$("#installBtn").addEventListener("click", async () => {
  if (deferred) { deferred.prompt(); await deferred.userChoice.catch(() => {}); deferred = null; dismiss(); }
  else if (isIOS) { toast("On iPhone or iPad: tap the Share button, then “Add to Home Screen”.", 8000); dismiss(); }
});

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
