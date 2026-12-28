import { store } from "./store.js";
import { $, esc, toast, loadData, download } from "./ui.js";
import { searchPalette } from "./lib/search.js";
import { termStatus, termIcs } from "./lib/deadlines.js";
import { GOATCOUNTER } from "./config.js";
import { icon } from "./icons.js";

export const APP = "Termwise";

export const TOOLS = [
  { group: "", id: "", ico: "home", title: "Home", desc: "Next deadline and quick start" },
  { group: "Plan", id: "planner", ico: "route", title: "Degree Planner", desc: "Credits left, term-by-term plan, graduation term",
    lede: "Mark the courses you've finished. You'll get the rest of your degree laid out term by term, in prerequisite order.", load: () => import("./views/planner.js") },
  { group: "Plan", id: "courses", ico: "book-open", title: "Course Directory", desc: "Every course: credits, prerequisites, and what it unlocks",
    lede: "Search every undergraduate course in the catalog: credits, prerequisites, what each one unlocks, and which programs require it.", load: () => import("./views/courses.js") },
  { group: "Grades", id: "cgpa", ico: "chart-line", title: "GPA Calculator", desc: "Term GPA, CGPA, target CGPA, and honors",
    lede: "See how this term affects your CGPA, or calculate the grades needed to reach a target.", load: () => import("./views/cgpa.js") },
  { group: "Grades", id: "grades", ico: "target", title: "Grade Calculator", desc: "What you need on the rest of a course",
    lede: "Enter or paste your course grades and see what you need on the remaining work for each letter grade.", load: () => import("./views/gradeplanner.js") },
  { group: "Write", id: "cite", ico: "quote", title: "APA Citation Generator", nav: "APA Citations", desc: "APA 7 references and in-text citations",
    lede: "Create APA 7 references and in-text citations. Paste a DOI to fill in the details automatically.", load: () => import("./views/cite.js") },
  { group: "Write", id: "check", ico: "spell-check", title: "APA Checker", desc: "Check citations and tidy a reference list",
    lede: "Check that your citations and reference list match, or clean up and sort a reference list.", load: () => import("./views/apacheck.js") },
  { group: "Write", id: "discussion", ico: "messages-square", title: "Discussion Post Helper", nav: "Discussion Helper", desc: "Word target, citations, references and reply starters",
    lede: "Paste a discussion post to check its word count, citations, and references, and get reply starters for classmates.", load: () => import("./views/discussion.js") },
  { group: "Write", id: "paper", ico: "file-text", title: "Title Page & Format", nav: "Title Page", desc: "APA 7 student title page and paper format",
    lede: "Make an APA 7 student title page and check the basic formatting rules.", load: () => import("./views/paper.js") },
  { group: "Write", id: "words", ico: "ruler", title: "Word Counter", desc: "Word count with or without references",
    lede: "Count words against your target, with or without the reference list.", load: () => import("./views/words.js") },
  { group: "Week", id: "revision", ico: "graduation-cap", title: "Final Exam Countdown", nav: "Final Exam Plan", desc: "Countdown and a day-by-day revision plan",
    lede: "Enter your final exam dates. Your revision sessions are spread over the days left, and you can tick them off or add them to your calendar.", load: () => import("./views/revision.js") },
  { group: "Week", id: "peer", ico: "pen-line", title: "Peer Assessment Helper", nav: "Peer Assessment", desc: "Score a rubric and draft kind, specific feedback",
    lede: "Score a classmate's work against your course rubric and get a total, percentage, and editable feedback draft.", load: () => import("./views/peer.js") },
  { group: "Week", id: "deadlines", ico: "alarm-clock", title: "Deadline Clock", desc: "Weekly deadlines in your time zone",
    lede: "UoPeople deadlines follow UoPeople Time (GMT-5). View every weekly and term deadline in your local time zone.", load: () => import("./views/deadlines.js") },
  { group: "Week", id: "week", ico: "calendar-check", title: "Weekly Checklist", desc: "Tasks per course, resets each week",
    lede: "A simple checklist for each course. It resets when a new learning week starts.", load: () => import("./views/week.js") },
  { group: "Week", id: "timer", ico: "timer", title: "Study Timer", desc: "Focus sessions with short breaks",
    lede: "Study in focused blocks with short breaks in between.", load: () => import("./views/timer.js") },
  { group: "Week", id: "notes", ico: "notebook-pen", title: "Notes", desc: "Reading notes by course and unit",
    lede: "Keep reading notes by course and unit, saved on this device.", load: () => import("./views/notes.js") },
  { group: "More", id: "lists", ico: "clipboard-check", title: "Checklists", desc: "Discussion posts, submitting, peer assessment, exams",
    lede: "Quick checklists for discussion posts, assignments, peer assessments, and final exams.", load: () => import("./views/lists.js") },
  { group: "More", id: "community", ico: "messages-square", title: "Community", desc: "Questions, study partners, tips and feedback",
    lede: "Ask questions, find study partners, and share tips with other UoPeople students.", load: () => import("./views/community.js") },
  { group: "More", id: "about", ico: "info", title: "About & Backup", desc: "Data sources, privacy, backup",
    lede: "Where the rules and numbers come from, how your data is kept, and backup tools.", load: () => import("./views/about.js") },
  { group: "Plan", id: "plan", ico: "route", title: "Shared Degree Plan", desc: "", hidden: true,
    lede: "Someone shared their degree plan with you.", load: () => import("./views/shared.js") },
];
// Old links keep working.
const NOT_FOUND = { group: "Termwise", id: "404", ico: "circle-alert", title: "Page not found", hidden: true,
  lede: "This page doesn't exist. Jump to one of the tools below.", load: async () => ({ render(el) {
    el.innerHTML = '<div class="card nf"><p class="nf-code" aria-hidden="true">404</p><p>The link may be old or mistyped. Try one of these instead:</p><div class="inline" style="flex-wrap:wrap">' +
      [["", "Home"], ["planner", "Degree Planner"], ["grades", "Grade Calculator"], ["cite", "APA Citation Generator"], ["deadlines", "Deadline Clock"]].map(([i, t]) => '<a class="btn' + (i ? "" : " primary") + '" href="#/' + i + '">' + t + "</a>").join("") +
      '</div><p class="small muted" style="margin-top:12px">Or press <span class="kbd">Ctrl K</span> to search every tool. <a href="#/about">Report a broken link</a>.</p></div>';
  } }) };

const CHANGES = [
  ["v5.4 Clean workspace redesign", "Replaced the editorial serif theme with crisp Inter typography, a neutral light/dark academic palette, single-line deadline countdowns, mobile-first deadline placement, and clearer copy across all tools."],
  ["v5.2 Quick-Jump & sub-tool polish", "Ctrl+K now searches all UoPeople courses (e.g. CS 2205) and quick actions; improved mobile tables and clean PDF print styles."],
  ["v5.1 Warm academic palette & new logo", "Soft warm-paper light mode, calm charcoal-slate dark mode, Warm Academic Teal accent, and a custom bookmark-T Termwise mark & favicon."],
  ["v5.0 Bone & Obsidian redesign", "New Instrument Serif, Inter & JetBrains Mono typography, Obsidian dark mode, bespoke SVG logo and radial deadline ring."],
  ["Strict security hardening", "Added strict Content-Security-Policy (no inline scripts), hardened shared-plan links against injection/deflate bombs, and noreferrer on all external links."],
  ["v4.0 Editorial redesign", "Cleaner layout, zero mobile overflow, single-line sidebar, and sharper dark mode."],
  ["APA 7 secondary sources", "APA Checker now detects \"as cited in\" secondary citations and checks APA 7 §8.6 rules."],
  ["Calendar & backup upgrades", "Term .ics export now includes Week 9 Final Exams and works right from Home; JSON backups are schema-validated."],
  ["Peer Assessment Helper", "Score a rubric and draft kind, specific feedback to copy."],
  ["Discussion Post Helper", "Check a post's word target, citations and references, with reply starters."],
  ["Final Exam Countdown", "A day-by-day revision plan for your exams, with .ics export."],
  ["Progress card", "Share a picture of your degree progress from the Degree Planner."],
  ["Graduation countdown", "Home shows the terms and weeks left, and celebrates milestones."],
  ["New look", "A paper-and-ink design with a warmer, calmer feel."],
  ["All programs", "Health Science, A.S. Business Administration and General Studies joined the planner."],
  ["Course Directory", "Search every course and see its prerequisites and programs."],
  ["Share plan link", "Send your degree plan as a read-only link."],
  ["Study Timer & Notes", "Session log and totals; notes with search, tags and Markdown."],
];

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
    html += '<a href="#/' + t.id + '"' + (t.id === active ? ' aria-current="page"' : "") + ">" + icon(t.ico, { size: 17 }) + "<span>" + esc(t.nav || t.title) + "</span></a>";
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
  const found = TOOLS.find((t) => t.id === id);
  const missing = !found && id !== "";
  const tool = missing ? NOT_FOUND : found || TOOLS[0];
  renderNav(tool.hidden ? "planner" : tool.id);
  closeMenu();
  if (typeof cleanup === "function") { try { cleanup(); } catch {} }
  cleanup = null;
  // Fresh element per view so listeners from the previous tool are dropped.
  const old = $("#content");
  const el = old.cloneNode(false);
  old.replaceWith(el);
  $("#crumb").innerHTML = tool.id ? '<span class="hide-sm">' + esc(tool.group) + " / </span>" + esc(tool.title) : '<span class="hide-sm">Unofficial toolkit for UoPeople students</span><span class="show-sm">Termwise</span>';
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
$("#paletteBtn").innerHTML = icon("search", { size: 16 }) + '<span class="hide-sm">Search</span> <span class="kbd hide-sm">Ctrl K</span>';
function setTheme(t) { document.documentElement.dataset.theme = t; store.set("theme", t); }
themeBtn.addEventListener("click", () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));

const sidebar = $("#sidebar"), menuBtn = $("#menuBtn");
function closeMenu() { sidebar.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }
menuBtn.addEventListener("click", () => { const o = sidebar.classList.toggle("open"); menuBtn.setAttribute("aria-expanded", String(o)); if (o) sidebar.querySelector("a")?.focus(); });
document.addEventListener("click", (e) => { if (sidebar.classList.contains("open") && !sidebar.contains(e.target) && !menuBtn.contains(e.target)) closeMenu(); });

// Quick-Jump Command Palette (tools, catalog courses, and quick actions)
const pal = $("#palette"), pin = $("#paletteInput"), plist = $("#paletteList");
const ACTIONS = [
  { id: "action:theme", title: "Toggle dark mode", desc: "Switch between light paper and late-night dark theme", ico: "sun-moon", keywords: "light dark theme night appearance" },
  { id: "action:ics", title: "Download term deadlines (.ics)", desc: "Export current UoPeople term deadlines and finals to your calendar", ico: "alarm-clock", keywords: "calendar ical export schedule gmt-5" },
  { id: "action:backup", title: "Export backup (.json)", desc: "Download all saved plans, grades, references and notes", ico: "download", keywords: "backup json save export data" },
];
let sel = 0, matches = [], lastFocus = null, paletteData = null;
function ensurePaletteData() {
  if (paletteData) return;
  loadData().then((D) => { paletteData = D; if (pal.classList.contains("open")) drawPalette(); }).catch(() => {});
}
function drawPalette() {
  matches = searchPalette(pin.value, { tools: TOOLS, courses: paletteData?.courses?.courses, actions: ACTIONS });
  sel = Math.min(sel, Math.max(0, matches.length - 1));
  plist.innerHTML = matches.map((m, i) =>
    '<li role="option" id="opt-' + i + '" data-idx="' + i + '" aria-selected="' + (i === sel) + '">' +
    icon(m.ico, { size: 17 }) +
    '<span class="pal-txt"><b>' + esc(m.title) + '</b><br><span class="small muted">' + esc(m.desc) + '</span></span>' +
    '<span class="pal-tag">' + esc(m.badge) + "</span></li>"
  ).join("") || '<li class="muted">Nothing matches. Try “CS 2205”, “gpa”, “apa” or “dark mode”.</li>';
  pin.setAttribute("aria-activedescendant", matches.length ? "opt-" + sel : "");
  plist.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
}
function openPalette() { lastFocus = document.activeElement; ensurePaletteData(); pal.classList.add("open"); pin.value = ""; sel = 0; drawPalette(); pin.focus(); }
function closePalette() { pal.classList.remove("open"); lastFocus?.focus?.(); }
async function runItem(item) {
  if (!item) return;
  pal.classList.remove("open");
  if (item.kind === "action") {
    if (item.id === "action:theme") { setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"); toast("Theme updated"); }
    else if (item.id === "action:ics") {
      const D = paletteData || await loadData();
      const ts = termStatus(Date.now(), D.calendar);
      if (ts) { download("uopeople-term-" + ts.term.term + "-deadlines.ics", termIcs(ts.term, D.calendar), "text/calendar"); toast("Term " + ts.term.term + " calendar (.ics) downloaded"); }
      else location.hash = "#/deadlines";
    } else if (item.id === "action:backup") {
      download("termwise-backup-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(store.exportAll(), null, 2), "application/json");
      toast("Backup downloaded");
    }
    return;
  }
  location.hash = "#/" + item.id;
}
$("#paletteBtn").addEventListener("click", openPalette);
pin.addEventListener("input", () => { sel = 0; drawPalette(); });
pin.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") { sel = Math.min(sel + 1, matches.length - 1); drawPalette(); e.preventDefault(); }
  else if (e.key === "ArrowUp") { sel = Math.max(sel - 1, 0); drawPalette(); e.preventDefault(); }
  else if (e.key === "Enter" && matches[sel]) runItem(matches[sel]);
  else if (e.key === "Escape") closePalette();
  else if (e.key === "Tab") e.preventDefault();
});
plist.addEventListener("click", (e) => { const li = e.target.closest("li[data-idx]"); if (li) runItem(matches[+li.dataset.idx]); });
pal.addEventListener("click", (e) => { if (e.target === pal) closePalette(); });
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); pal.classList.contains("open") ? closePalette() : openPalette(); }
  else if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement.tagName) && !document.activeElement.isContentEditable && !pal.classList.contains("open")) { e.preventDefault(); openPalette(); }
  else if (e.key === "Escape" && sidebar.classList.contains("open")) { closeMenu(); menuBtn.focus(); }
});

window.addEventListener("hashchange", route);
route();

// "What's new" popover in the footer, with a dot until it has been opened for this version.
const WHATS_NEW = "5.2";
const foot = document.querySelector("footer p:last-child");
if (foot) {
  const fresh = store.get("whatsnew:seen", "") !== WHATS_NEW;
  foot.insertAdjacentHTML("afterbegin", '<button class="linkbtn" id="whatsNew" type="button" aria-expanded="false" aria-controls="whatsNewBox">What\'s new' + (fresh ? '<span class="dot" aria-label="(new)"></span>' : "") + '</button> · <button class="linkbtn" id="keysBtn" type="button" aria-expanded="false" aria-controls="keysBox">Keyboard shortcuts</button> · ');
  foot.insertAdjacentHTML("beforebegin", '<div class="pop" id="whatsNewBox" role="dialog" aria-label="What\'s new in Termwise" hidden><h2>What\'s new</h2><ul>' + CHANGES.map(([t, d]) => "<li><b>" + esc(t) + "</b> " + esc(d) + "</li>").join("") + '</ul></div>' +
    '<div class="pop" id="keysBox" role="dialog" aria-label="Keyboard shortcuts" hidden><h2>Keyboard shortcuts</h2><dl><dt><span class="kbd">Ctrl K</span> or <span class="kbd">/</span></dt><dd>Find a tool</dd><dt><span class="kbd">↑</span> <span class="kbd">↓</span></dt><dd>Move through results</dd><dt><span class="kbd">Enter</span></dt><dd>Open the selected tool</dd><dt><span class="kbd">Esc</span></dt><dd>Close a dialog or menu</dd><dt><span class="kbd">Tab</span></dt><dd>Move to the next control</dd></dl></div>');
  const toggle = (btn, box, other) => {
    const open = box.hidden; box.hidden = !open; other.box.hidden = true; other.btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-expanded", String(open));
    if (open) { box.style.bottom = (innerHeight - foot.getBoundingClientRect().top + 8) + "px"; box.querySelector("h2").tabIndex = -1; box.querySelector("h2").focus(); }
  };
  const wn = $("#whatsNew"), wb = $("#whatsNewBox"), kb = $("#keysBtn"), kbox = $("#keysBox");
  wn.addEventListener("click", () => { toggle(wn, wb, { btn: kb, box: kbox }); store.set("whatsnew:seen", WHATS_NEW); wn.querySelector(".dot")?.remove(); });
  kb.addEventListener("click", () => toggle(kb, kbox, { btn: wn, box: wb }));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { wb.hidden = true; kbox.hidden = true; wn.setAttribute("aria-expanded", "false"); kb.setAttribute("aria-expanded", "false"); } });
  document.addEventListener("click", (e) => { if (!e.target.closest(".pop") && !e.target.closest(".linkbtn")) { wb.hidden = true; kbox.hidden = true; } });
}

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
