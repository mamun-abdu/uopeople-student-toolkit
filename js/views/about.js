import { esc, loadData, download, toast, fmtDay, userZone, plural } from "../ui.js";
import { store } from "../store.js";
import { zoneSelect } from "./deadlines.js";

const GH = "https://github.com/mamun-abdu/uopeople-student-toolkit";
const ext = (href, text) => '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + text + "</a>";
const day = (iso) => fmtDay(iso, { month: "short", day: "numeric", year: "numeric" });

/** Notes from the retired notes tool, as Markdown. */
function oldNotes(n) {
  if (!n || !Array.isArray(n.courses)) return "";
  let out = "";
  n.courses.forEach((c, ci) => {
    const units = Object.keys(n.data || {}).filter((k) => k.startsWith(ci + ":") && String(n.data[k] || "").trim()).sort((a, b) => a.split(":")[1] - b.split(":")[1]);
    if (units.length) out += "## " + c + "\n\n" + units.map((k) => "### Unit " + k.split(":")[1] + "\n\n" + String(n.data[k]).trim() + "\n").join("\n") + "\n";
  });
  return out;
}

export async function render(el) {
  const D = await loadData();
  const saved = store.exportAll();
  const nCourses = Object.keys(saved.planner?.statuses || {}).length + (saved.planner?.custom?.length || 0);
  const nRefs = Array.isArray(saved.refs) ? saved.refs.length : 0;
  const nGrades = saved.gradeplanner?.courses?.length || 0;
  const summary = [[nCourses, "course marked in the planner", "courses marked in the planner"], [nGrades, "course in the grade calculator", "courses in the grade calculator"], [nRefs, "saved reference"]].filter((x) => x[0]).map((x) => plural(...x));
  const notes = oldNotes(saved.notes);
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);

  el.innerHTML = '<div class="narrow">' +
    '<section class="card"><h2>Preferences</h2><div class="row"><div><label for="tz">Time zone for deadlines</label>' + zoneSelect(userZone(saved.tz)) + '</div><div style="flex:0 1 200px"><label for="theme">Theme</label><select id="theme">' + [["", "Match device"], ["light", "Light"], ["dark", "Dark"]].map(([v, l]) => '<option value="' + v + '"' + ((saved.theme || "") === v ? " selected" : "") + ">" + l + "</option>").join("") + "</select></div></div>" +
    (standalone ? "" : '<div id="inst"></div>') + "</section>" +
    '<section class="card"><h2>Your data</h2><p>' + (summary.length ? "Saved in this browser: " + summary.join(", ") + "." : Object.keys(saved).some((k) => !["theme", "tz"].includes(k)) ? "Your entries are saved in this browser." : "Nothing important is saved in this browser yet.") + ' Clearing site data or switching devices loses it, so keep a backup.</p>' +
    '<div class="inline"><button class="btn primary" id="exp">Download backup</button><button class="btn" id="impBtn">Restore backup</button><input type="file" id="imp" accept=".json,application/json" hidden><button class="btn danger" id="wipe">Delete everything</button></div>' +
    (notes ? '<p class="gap">You have notes from an earlier version. <button class="linkbtn" id="notes">Download them as Markdown</button></p>' : "") + "</section>" +
    '<section class="card"><h2>About</h2><p>I made Termwise as a UoPeople student to keep track of my own term. It has no connection to University of the People and the university hasn\'t endorsed it. It\'s free and ' + ext(GH, "open source") + ".</p>" +
    "<p>There's no account and no tracking. Everything you type stays in this browser. The one exception is a DOI lookup, which sends only the DOI to Crossref.</p>" +
    "<p>Termwise plans and checks formatting. It doesn't write coursework or peer feedback for you.</p></section>" +
    '<section class="card"><h2>Where the numbers come from</h2><ul class="ledger wide">' +
    [["Programs, courses and prerequisites", D.courses.source, D.courses.lastVerified, "2026–27 catalog"], ["Credit requirements and pathways", D.programs.source, D.programs.lastVerified, "2026–27 catalog"], ["Term dates and deadlines", D.calendar.source, D.calendar.lastVerified, "2026–27 catalog"], ["Grades, honors and course load", D.grading.source, D.grading.lastVerified, "2026–27 catalog"], ["Fees", D.fees.source, D.fees.lastVerified, "2026–27 catalog"], ["Transfer credit rules", D.transfer.sources[0], D.transfer.lastVerified, "Transfer guide"], ["Sophia equivalencies", D.transfer.sources[1], D.transfer.lastVerified, "2023 list"]].map(([l, u, d, n]) => "<li><span>" + l + "<small>Checked " + day(d) + "</small></span>" + ext(u, n) + "</li>").join("") + "</ul>" +
    "<h3>What's estimated</h3><ul><li>Starting weights in the grade calculator are an example. Use your syllabus.</li><li>The catalog gives no exact course limit for a CGPA between 2.00 and 2.99.</li><li>Terms after 2026–27 assume five terms a year.</li><li>Fee estimates leave out scholarships and repeated courses.</li><li>Only the eight undergraduate programs are included.</li></ul>" +
    "<p>" + ext(GH + "/issues/new/choose", "Report a mistake or suggest a change") + ' on GitHub.</p><p class="small muted">Keyboard: press / or Ctrl K to search.</p></section></div>';

  const q = (s) => el.querySelector(s);
  const inst = () => { const b = q("#inst"); if (b) b.innerHTML = window.installPrompt ? '<p><button class="btn" id="install">Install Termwise on this device</button></p>' : ios ? '<p class="small muted">To install, tap Share in Safari, then Add to Home Screen.</p>' : ""; };
  inst();
  window.addEventListener("installable", inst);
  const syncTheme = () => { q("#theme").value = document.documentElement.dataset.theme || ""; };
  window.addEventListener("themechange", syncTheme);
  el.addEventListener("click", async (e) => {
    const id = e.target.id;
    if (id === "exp") download("termwise-backup-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(store.exportAll(), null, 2), "application/json");
    if (id === "exp") toast("Backup downloaded");
    if (id === "impBtn") q("#imp").click();
    if (id === "notes") download("termwise-notes.md", oldNotes(store.get("notes", null)), "text/markdown");
    if (id === "install") { const p = window.installPrompt; window.installPrompt = null; try { await p.prompt(); } catch {} inst(); }
    if (id === "wipe" && confirm("Delete everything Termwise has saved in this browser?")) { Object.keys(store.exportAll()).forEach((k) => store.remove(k)); location.reload(); }
  });
  el.addEventListener("change", async (e) => {
    const t = e.target;
    if (t.id === "tz") { store.set("tz", t.value); toast("Time zone saved"); }
    if (t.id === "theme") {
      if (t.value) { store.set("theme", t.value); document.documentElement.dataset.theme = t.value; } else { store.remove("theme"); delete document.documentElement.dataset.theme; }
      window.dispatchEvent(new Event("themechange"));
    }
    if (t.id === "imp" && t.files[0]) {
      try {
        const data = JSON.parse(await t.files[0].text());
        if (!data || typeof data !== "object" || Array.isArray(data) || !Object.keys(data).length || ["planner", "cgpa", "gradeplanner", "week", "revision"].some((k) => k in data && (typeof data[k] !== "object" || !data[k] || Array.isArray(data[k])))) throw new Error("shape");
        if (!["week", "planner", "cgpa", "gradeplanner", "refs", "check", "paper", "theme", "tz", "program", "cite:draft2", "revision", "refs:fmt", "discussion", "words", "notes", "timer", "peer", "reply", "checklists", "tab:check", "tab:lists", "whatsnew:seen", "install:dismissed"].some((k) => k in data)) throw new Error("unknown");
        if (!confirm("Replace the data in this browser with this backup?")) { t.value = ""; return; }
        Object.keys(store.exportAll()).forEach((k) => store.remove(k));
        store.importAll(data);
        location.reload();
      } catch { toast("That file isn't a Termwise backup"); t.value = ""; }
    }
  });
  return () => { window.removeEventListener("installable", inst); window.removeEventListener("themechange", syncTheme); };
}
