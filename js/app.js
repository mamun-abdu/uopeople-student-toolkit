import { store } from "./store.js";
import { GOATCOUNTER } from "./config.js";
import { $, esc, toast, hideToast, loadFile, download } from "./ui.js";
import { parseHash, leaveSettings, sameRoute } from "./lib/nav.js";

const TOOLS = [
  { id: "", nav: "", title: "This week", desc: "Deadlines and this unit's checklist", keywords: "home week peer assessment learning journal discussion replies", load: () => import("./views/dashboard.js") },
  { id: "deadlines", nav: "deadlines", tab: "Deadlines", title: "Calendar", desc: "Unit deadlines in your time zone and term dates", keywords: "deadline clock timezone registration ics", load: () => import("./views/deadlines.js") },
  { id: "revision", nav: "deadlines", tab: "Exam prep", title: "Exam prep", desc: "Spread unit review over the days before finals", keywords: "final exam revision study plan proctored checklist", load: () => import("./views/revision.js") },
  { id: "grades", nav: "grades", tab: "Course grade", title: "Course grade", desc: "What you need on the rest of a course", keywords: "grade calculator final score", load: () => import("./views/gradeplanner.js") },
  { id: "cgpa", nav: "grades", tab: "CGPA", title: "CGPA calculator", desc: "Term GPA, projected CGPA and honors", keywords: "gpa calculator cum laude course load", load: () => import("./views/cgpa.js") },
  { id: "planner", nav: "planner", tab: "Plan", title: "Degree planner", desc: "Credits left, term plan and graduation estimate", keywords: "pathway fees sophia transfer", load: () => import("./views/planner.js") },
  { id: "courses", nav: "planner", tab: "Courses", title: "Courses", desc: "Credits, prerequisites and proctored exams", keywords: "catalog directory prerequisite", load: () => import("./views/courses.js") },
  { id: "check", nav: "check", tab: "Check draft", title: "Check a draft", desc: "Word count and APA citation check", keywords: "apa checker word counter discussion references checklist peer assessment", load: () => import("./views/check.js") },
  { id: "cite", nav: "check", tab: "Cite", title: "Cite a source", desc: "APA 7 references and in-text citations", keywords: "citation generator doi", load: () => import("./views/cite.js") },
  { id: "refs", nav: "check", tab: "References", title: "Sort references", desc: "Clean up and alphabetize a reference list", keywords: "tidy apa", load: () => import("./views/refs.js") },
  { id: "paper", nav: "check", tab: "Title page", title: "Title page", desc: "APA 7 student title page and formatting", keywords: "paper format cover headings", load: () => import("./views/paper.js") },
  { id: "about", nav: "about", title: "Settings and about", desc: "Backup, time zone and data sources", keywords: "settings restore export install", load: () => import("./views/about.js") },
  { id: "plan", nav: "planner", title: "Shared degree plan", desc: "", hidden: true, load: () => import("./views/shared.js") },
];
for (const t of TOOLS) t.group = "Page";

// Hash targets that should open a folded section on the page they now redirect to.
const OPEN = { lists: "checklist", checklists: "checklist", reply: "checklist" };

let cleanup = null, seq = 0, current = null, stale = false, focusGear = false;
const settingsBtn = $("#settingsBtn");
const setState = (patch) => history.replaceState({ ...history.state, ...patch }, "");
history.scrollRestoration = "manual";
async function route() {
  closing = false;
  if (stale) { location.reload(); return; }
  const turn = ++seq;
  const { raw, id, arg, moved, gone } = parseHash(location.hash);
  if (moved) history.replaceState(history.state, "", "#/" + id);
  // Kept in history so it survives a reload.
  if (id === "about" && current !== null && !history.state?.from) setState({ from: current });
  current = location.hash || "#/";
  settingsBtn.setAttribute("aria-pressed", String(id === "about"));
  settingsBtn.title = id === "about" ? "Close settings" : "Settings and about";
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
    el.innerHTML = (gone ? '<p class="note">' + gone + "</p>" : "") + (tool.tab ? '<nav class="subnav" aria-label="Pages in this section">' + tabs.map((t) => '<a href="#/' + t.id + '"' + (t === tool ? ' aria-current="page"' : "") + ">" + t.tab + "</a>").join("") + "</nav>" : "") + '<header class="page-head' + (id === "about" ? ' with-action"><h1>' + tool.title + '</h1><button class="btn" type="button" data-close-settings>Close</button>' : '"><h1>' + tool.title + "</h1>") + '</header><div class="view"></div>';
  }
  try {
    if (error) throw error;
    if (!tool) el.innerHTML = '<header class="page-head"><h1>Page not found</h1></header><p>This link doesn\'t lead anywhere. <a href="#/">Go to this week</a></p>';
    else {
      const done = await mod.render(tool.id ? el.querySelector(".view") : el, arg || OPEN[raw] || "");
      if (turn !== seq) { if (typeof done === "function") done(); return; }
      cleanup = done;
    }
  } catch (e) {
    console.error(e);
    el.innerHTML = '<header class="page-head"><h1>This page didn\'t load</h1></header><p>' + esc(e.message) + '</p><p>Check your connection and reload. If it started after restoring a backup, your saved data is still in <a href="#/about">settings</a>.</p>';
  }
  if (!tool?.id && tool && gone) el.insertAdjacentHTML("afterbegin", '<p class="note">' + gone + "</p>");
  if (turn !== seq) return;
  $("#content").replaceWith(el);
  if (focusGear) settingsBtn.focus({ preventScroll: true });
  else if (turn > 1) el.focus({ preventScroll: true });
  focusGear = false;
  window.scrollTo(0, turn > 1 ? history.state?.y || 0 : 0);
  if (OPEN[raw]) el.querySelector("details[open]")?.scrollIntoView();
  if (raw === "notes") el.querySelector(":scope > .note")?.append($("#notes") ? " You can download yours under Your data." : " None are saved in this browser.");
}

let closing = false;
function toggleSettings() {
  if (closing) return;
  if (parseHash(location.hash).id !== "about") { setState({ y: window.scrollY }); location.hash = "#/about"; return; }
  const to = leaveSettings(history.state);
  focusGear = closing = true;
  if (to.back) history.back(); else location.replace(to.to);
}
settingsBtn.addEventListener("click", toggleSettings);
document.addEventListener("click", (e) => {
  if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  if (e.target.closest("[data-close-settings]")) { toggleSettings(); return; }
  const a = e.target.closest('a[href^="#/"]');
  if (!a) return;
  // Tapping the tab you're already on goes back to the top.
  if (sameRoute(a.getAttribute("href"), location.hash)) { e.preventDefault(); window.scrollTo(0, 0); return; }
  setState({ y: window.scrollY });
});

$(".skip").addEventListener("click", (e) => { e.preventDefault(); $("#content").focus(); });

// Theme
const root = document.documentElement, themeBtn = $("#themeBtn"), media = matchMedia("(prefers-color-scheme: dark)");
const isDark = () => (root.dataset.theme ? root.dataset.theme === "dark" : media.matches);
const syncTheme = () => themeBtn.setAttribute("aria-pressed", String(isDark()));
function toggleTheme() { const t = isDark() ? "light" : "dark"; root.dataset.theme = t; store.set("theme", t); window.dispatchEvent(new Event("themechange")); }
document.querySelector("#toast").addEventListener("click", hideToast);
themeBtn.addEventListener("click", toggleTheme);
media.addEventListener("change", syncTheme);
window.addEventListener("themechange", syncTheme);
window.addEventListener("storage", (e) => {
  if (e.key !== "upt:theme" && e.key !== null) return;
  const t = store.get("theme", "");
  if (t === "dark" || t === "light") root.dataset.theme = t; else delete root.dataset.theme;
  window.dispatchEvent(new Event("themechange"));
});
syncTheme();

// Search, loaded on first use.
const pal = $("#palette"), palBtn = $("#paletteBtn"), pin = $("#paletteInput"), plist = $("#paletteList");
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
// Search takes one history entry so the phone's Back button closes it.
if (history.state?.search) history.replaceState({ ...history.state, search: false, y: window.scrollY }, "");
let afterClose = null;
function closePalette(then) {
  if (!pal.open) return;
  afterClose = then || null;
  pal.close();
}
pal.addEventListener("close", () => {
  palBtn.setAttribute("aria-expanded", "false");
  const finish = () => { const f = afterClose; afterClose = null; if (f) f(); };
  if (!history.state?.search) return finish();
  window.addEventListener("popstate", () => setTimeout(finish, 0), { once: true });
  history.back();
});
window.addEventListener("popstate", () => { if (pal.open && !history.state?.search) pal.close(); });
async function openPalette() {
  if (pal.open) return;
  pin.value = ""; sel = 0; pal.showModal(); pin.focus(); drawPalette();
  palBtn.setAttribute("aria-expanded", "true");
  setState({ y: window.scrollY, search: false });
  history.pushState({ ...history.state, search: true }, "");
  if (!search) { try { search = (await import("./lib/search.js")).searchPalette; } catch { closePalette(); toast("Search didn't load. Check your connection."); return; } drawPalette(); }
  if (!Object.keys(courses).length) loadFile("courses").then((c) => { courses = c.courses; if (pal.open) drawPalette(); }).catch(() => {});
}
function run(item) { if (item) closePalette(() => act(item)); }
async function act(item) {
  if (item.kind !== "action") { if (sameRoute("#/" + item.id, location.hash)) window.scrollTo(0, 0); else location.hash = "#/" + item.id; return; }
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
palBtn.addEventListener("click", () => (pal.open ? closePalette() : openPalette()));
$("#paletteX").addEventListener("click", () => closePalette());
pin.addEventListener("input", () => { sel = 0; drawPalette(); });
pin.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") { sel++; drawPalette(); e.preventDefault(); }
  else if (e.key === "ArrowUp") { sel--; drawPalette(); e.preventDefault(); }
  else if (e.key === "Enter") { e.preventDefault(); run(matches[sel]); }
});
plist.addEventListener("click", (e) => { const li = e.target.closest("[data-idx]"); if (li) run(matches[+li.dataset.idx]); });
// Only a press that starts on the backdrop closes search, so selecting text doesn't.
let downOutside = false;
pal.addEventListener("pointerdown", (e) => { downOutside = e.target === pal; });
pal.addEventListener("click", (e) => { if (e.target === pal && downOutside) closePalette(); });
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key?.toLowerCase() === "k") { e.preventDefault(); pal.open ? closePalette() : openPalette(); }
  else if (e.key === "Escape" && !pal.open && !e.defaultPrevented) {
    if ($("#toast").classList.contains("show")) hideToast();
    else if (e.target === settingsBtn && settingsBtn.getAttribute("aria-pressed") === "true") toggleSettings();
  }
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

window.addEventListener("hashchange", () => { if (pal.open) pal.close(); route(); });
route();

if ("serviceWorker" in navigator && location.protocol === "https:") {
  const sw = navigator.serviceWorker;
  const banner = $("#updateBanner"), reloadBtn = $("#reloadApp");
  let waitingWorker = null;
  const showUpdate = (w) => {
    waitingWorker = w || waitingWorker;
    if (banner) banner.hidden = false;
  };
  if (reloadBtn) {
    reloadBtn.addEventListener("click", () => {
      if (waitingWorker) waitingWorker.postMessage({ type: "SKIP_WAITING" });
      else location.reload();
    });
  }
  let had = !!sw.controller;
  sw.addEventListener("controllerchange", () => {
    if (!had) { had = true; return; }
    location.reload();
  });
  sw.register("sw.js").then((reg) => {
    if (reg.waiting && sw.controller) showUpdate(reg.waiting);
    reg.addEventListener("updatefound", () => {
      const installing = reg.installing;
      if (!installing) return;
      installing.addEventListener("statechange", () => {
        if (installing.state === "installed" && sw.controller) showUpdate(installing);
      });
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) reg.update().catch(() => {});
    });
  }).catch(() => {});
}
