import { store } from "./store.js";
import { GOATCOUNTER } from "./config.js";
import { $, esc, toast, loadFile, download } from "./ui.js";

const TOOLS = [
  { id: "", nav: "", title: "This week", desc: "Deadlines and this unit's checklist", keywords: "home week peer assessment learning journal discussion replies", load: () => import("./views/dashboard.js") },
  { id: "deadlines", nav: "deadlines", tab: "Deadlines", title: "Calendar", desc: "Unit deadlines in your time zone and term dates", keywords: "deadline clock timezone registration ics", load: () => import("./views/deadlines.js") },
  { id: "revision", nav: "deadlines", tab: "Exam prep", title: "Exam prep", desc: "Spread unit review over the days before finals", keywords: "final exam revision study plan", load: () => import("./views/revision.js") },
  { id: "grades", nav: "grades", tab: "Course grade", title: "Course grade", desc: "What you need on the rest of a course", keywords: "grade calculator final score", load: () => import("./views/gradeplanner.js") },
  { id: "cgpa", nav: "grades", tab: "CGPA", title: "CGPA calculator", desc: "Term GPA, projected CGPA and honors", keywords: "gpa calculator cum laude course load", load: () => import("./views/cgpa.js") },
  { id: "planner", nav: "planner", tab: "Plan", title: "Degree planner", desc: "Credits left, term plan and graduation estimate", keywords: "pathway fees sophia transfer", load: () => import("./views/planner.js") },
  { id: "courses", nav: "planner", tab: "Courses", title: "Courses", desc: "Credits, prerequisites and proctored exams", keywords: "catalog directory prerequisite", load: () => import("./views/courses.js") },
  { id: "check", nav: "check", tab: "Check a draft", title: "Check a draft", desc: "Word count and APA citation check", keywords: "apa checker word counter discussion references", load: () => import("./views/check.js") },
  { id: "cite", nav: "check", tab: "Cite a source", title: "Cite a source", desc: "APA 7 references and in-text citations", keywords: "citation generator doi", load: () => import("./views/cite.js") },
  { id: "refs", nav: "check", tab: "Sort references", title: "Sort references", desc: "Clean up and alphabetize a reference list", keywords: "tidy apa", load: () => import("./views/refs.js") },
  { id: "paper", nav: "check", tab: "Title page", title: "Title page", desc: "APA 7 student title page and formatting", keywords: "paper format cover headings", load: () => import("./views/paper.js") },
  { id: "about", nav: "about", title: "Settings and about", desc: "Backup, time zone and data sources", keywords: "settings restore export install", load: () => import("./views/about.js") },
  { id: "plan", nav: "planner", title: "Shared degree plan", desc: "", hidden: true, load: () => import("./views/shared.js") },
];
for (const t of TOOLS) t.group = "Page";

// Links from older versions.
const MOVED = { week: "", peer: "", timer: "", words: "check", discussion: "check", lists: "check", reply: "check", checklists: "check", community: "about", notes: "about" };
const GONE = { timer: "The study timer was removed in version 6.", notes: "Notes were removed in version 6. Anything you wrote can be downloaded below." };

let cleanup = null, seq = 0;
async function route() {
  const turn = ++seq;
  const [raw, ...rest] = location.hash.replace(/^#\/?/, "").split("?")[0].split("/");
  let id = raw;
  if (Object.hasOwn(MOVED, raw)) { id = MOVED[raw]; history.replaceState(null, "", "#/" + id); }
  const tool = TOOLS.find((t) => t.id === id);
  document.querySelectorAll("[data-nav]").forEach((a) => (tool && a.dataset.nav === tool.nav ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  document.title = tool?.id ? tool.title + " | Termwise" : "Termwise: unofficial UoPeople student toolkit";

  let mod, error;
  try { if (tool) mod = await tool.load(); } catch (e) { error = e; }
  if (turn !== seq) return; // a newer navigation won
  if (typeof cleanup === "function") cleanup();
  cleanup = null;
  const old = $("#content"), el = old.cloneNode(false);
  if (tool?.id) {
    const tabs = TOOLS.filter((t) => t.tab && t.nav === tool.nav);
    el.innerHTML = (GONE[raw] ? '<p class="note">' + GONE[raw] + "</p>" : "") + (tool.tab ? '<nav class="subnav" aria-label="Pages in this section">' + tabs.map((t) => '<a href="#/' + t.id + '"' + (t === tool ? ' aria-current="page"' : "") + ">" + t.tab + "</a>").join("") + "</nav>" : "") + '<header class="page-head"><h1>' + tool.title + '</h1></header><div class="view"></div>';
  }
  try {
    if (error) throw error;
    if (!tool) el.innerHTML = '<header class="page-head"><h1>Page not found</h1></header><p>This link doesn\'t lead anywhere. <a href="#/">Go to this week</a></p>';
    else {
      const done = await mod.render(tool.id ? el.querySelector(".view") : el, rest.join("/"));
      if (turn !== seq) { if (typeof done === "function") done(); return; }
      cleanup = done;
    }
  } catch (e) {
    console.error(e);
    el.innerHTML = '<header class="page-head"><h1>This page didn\'t load</h1></header><p>' + esc(e.message) + '</p><p>Check your connection and reload. If it started after restoring a backup, your saved data is still in <a href="#/about">settings</a>.</p>';
  }
  if (turn !== seq) return;
  $("#content").replaceWith(el);
  if (turn > 1) el.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

$(".skip").addEventListener("click", (e) => { e.preventDefault(); $("#content").focus(); });

// Theme
const root = document.documentElement, themeBtn = $("#themeBtn"), media = matchMedia("(prefers-color-scheme: dark)");
const isDark = () => (root.dataset.theme ? root.dataset.theme === "dark" : media.matches);
const syncTheme = () => themeBtn.setAttribute("aria-pressed", String(isDark()));
function toggleTheme() { const t = isDark() ? "light" : "dark"; root.dataset.theme = t; store.set("theme", t); syncTheme(); }
themeBtn.addEventListener("click", toggleTheme);
media.addEventListener("change", syncTheme);
window.addEventListener("themechange", syncTheme);
syncTheme();

// Search, loaded on first use.
const pal = $("#palette"), pin = $("#paletteInput"), plist = $("#paletteList");
const ACTIONS = [
  { id: "theme", title: "Switch light or dark mode", desc: "", keywords: "theme appearance night" },
  { id: "ics", title: "Download term deadlines", desc: "Calendar file (.ics)", keywords: "export google schedule" },
  { id: "backup", title: "Download a backup", desc: "JSON file of your saved data", keywords: "export save" },
];
let sel = 0, matches = [], search = null, courses = {};
function drawPalette() {
  if (!search) return;
  const q = pin.value.trim();
  matches = q ? search(q, { tools: TOOLS, courses, actions: ACTIONS }) : TOOLS.filter((t) => !t.hidden).map((t) => ({ kind: "tool", ...t }));
  sel = Math.max(0, Math.min(sel, matches.length - 1));
  plist.innerHTML = matches.map((m, i) => '<li role="option" id="opt-' + i + '" data-idx="' + i + '" aria-selected="' + (i === sel) + '"><span>' + esc(m.title) + "</span>" + (m.desc ? "<small>" + esc(m.desc) + "</small>" : "") + "</li>").join("") || '<li class="muted" role="presentation">No matches. Try "gpa" or a course code.</li>';
  if (matches.length) pin.setAttribute("aria-activedescendant", "opt-" + sel); else pin.removeAttribute("aria-activedescendant");
  plist.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
}
async function openPalette() {
  if (pal.open) return;
  pin.value = ""; sel = 0; pal.showModal(); pin.focus(); drawPalette();
  if (!search) { search = (await import("./lib/search.js")).searchPalette; drawPalette(); }
  if (!Object.keys(courses).length) loadFile("courses").then((c) => { courses = c.courses; if (pal.open) drawPalette(); }).catch(() => {});
}
async function run(item) {
  if (!item) return;
  pal.close();
  if (item.kind !== "action") { location.hash = "#/" + item.id; return; }
  if (item.id === "theme") toggleTheme();
  else if (item.id === "backup") { download("termwise-backup-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(store.exportAll(), null, 2), "application/json"); toast("Backup downloaded"); }
  else {
    const [cal, d] = await Promise.all([loadFile("calendar"), import("./lib/deadlines.js")]);
    const next = d.nextDeadline(Date.now(), cal);
    if (!next) { location.hash = "#/deadlines"; return; }
    download("uopeople-term-" + next.term.term + "-" + next.term.start + ".ics", d.termIcs(next.term, cal), "text/calendar");
    toast("Term " + next.term.term + " calendar downloaded");
  }
}
$("#paletteBtn").addEventListener("click", openPalette);
$("#paletteX").addEventListener("click", () => pal.close());
pin.addEventListener("input", () => { sel = 0; drawPalette(); });
pin.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") { sel++; drawPalette(); e.preventDefault(); }
  else if (e.key === "ArrowUp") { sel--; drawPalette(); e.preventDefault(); }
  else if (e.key === "Enter") { e.preventDefault(); run(matches[sel]); }
});
plist.addEventListener("click", (e) => { const li = e.target.closest("[data-idx]"); if (li) run(matches[+li.dataset.idx]); });
pal.addEventListener("click", (e) => { if (e.target === pal) pal.close(); });
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key?.toLowerCase() === "k") { e.preventDefault(); pal.open ? pal.close() : openPalette(); }
  else if (e.key === "/" && !e.ctrlKey && !e.metaKey && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); openPalette(); }
});

// Installing is offered in settings instead of the header.
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); window.installPrompt = e; window.dispatchEvent(new Event("installable")); });
window.addEventListener("appinstalled", () => { window.installPrompt = null; });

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

window.addEventListener("hashchange", route);
route();

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
