import { esc, loadData, download, toast } from "../ui.js";
import { store } from "../store.js";

export async function render(el) {
  const D = await loadData();
  const rows = [
    ["Programs, learning pathways, course codes, titles, credits, prerequisites", D.programs.source, D.programs.lastVerified, "Verified"],
    ["General education requirements (bachelor's)", D.genEd.source, D.genEd.lastVerified, "Verified"],
    ["Fees: $60 application, $180 assessment fee per undergraduate course, catalog totals", D.fees.source, D.fees.lastVerified, "Verified"],
    ["Academic calendar 2026–27, 9-week terms, learning week (Thu 12:05 am – Wed 11:55 pm GMT-5), learning journal deadline", D.calendar.source, D.calendar.lastVerified, "Verified"],
    ["Grading scale, CGPA method, honors, course-load rules", D.grading.source, D.grading.lastVerified, "Verified"],
    ["Transfer credit rules and accepted sources", D.transfer.sources[0], D.transfer.lastVerified, "Verified"],
    ["Sophia → UoPeople course equivalencies", D.transfer.sources[1], D.transfer.lastVerified, "Verified (list published by UoPeople in 2023)"],
  ];
  const unverified = [
    "Grade weights in the Grade Calculator are a made-up example. Every course sets its own weights: copy yours from the syllabus or grades page.",
    "Course cap for degree students with CGPA 2.00–2.99: the catalog says \"up to 2–4\" without an exact number. Default 2, editable.",
    "Terms after AY 2026–27 in the Degree Planner are estimates (5 terms per year) until UoPeople publishes the next calendar.",
    "The term plan follows the catalog's example pathway; your official Learning Pathway may order courses differently.",
    "Weekly Checklist tasks and the Checklists page are suggestions, not official requirements.",
    "Remaining-fee estimates ignore scholarships, transfer credits not yet entered and repeated courses. The fee field is editable.",
    "All 8 undergraduate programs are included; graduate programs are not yet (contributions welcome).",
  ];
  const saved = store.exportAll();
  const courseCount = Object.keys(saved.planner?.statuses || {}).length + (saved.planner?.custom?.length || 0);
  const refCount = (saved.refs || []).length;
  const noteCount = (saved.notes || []).length;
  const backupSummary = (courseCount || refCount || noteCount)
    ? '<p class="small"><b>Saved on this device:</b> ' + courseCount + ' tracked course' + (courseCount === 1 ? '' : 's') + ' · ' + refCount + ' reference' + (refCount === 1 ? '' : 's') + ' · ' + noteCount + ' note' + (noteCount === 1 ? '' : 's') + '.</p>'
    : '<p class="small muted">Nothing saved yet on this device.</p>';
  el.innerHTML =
    '<div class="card"><h2>About Termwise</h2><p>Termwise is a free, open-source toolkit made by a UoPeople student for UoPeople students around the world. <b>Unofficial: not affiliated with or endorsed by University of the People.</b></p>' +
    '<h3>Academic integrity</h3><p>Termwise’s tools help you plan, organize, and format. They never write, rewrite, or answer your coursework. The APA tools only format the details you enter and point out possible mistakes. Follow the UoPeople academic integrity policy and your instructors\' guidance.</p>' +
    '<h3>Privacy</h3><p>No account, no tracking, no analytics. Everything you enter is saved only in this browser (localStorage). The only network request with your input is the optional DOI lookup, which sends just the DOI to the public Crossref API.</p></div>' +
    '<div class="card"><h2>Data sources</h2><div class="table-wrap"><table><thead><tr><th>Data</th><th>Status</th><th>Verified on</th><th>Source</th></tr></thead><tbody>' + rows.map(([d, src, v, s]) => "<tr><td>" + esc(d) + '</td><td><span class="badge ok">' + esc(s) + "</span></td><td>" + esc(v) + '</td><td><a href="' + esc(src) + '" target="_blank" rel="noopener noreferrer">' + esc(new URL(src).hostname + "/…/" + new URL(src).pathname.split("/").filter(Boolean).pop()) + "</a></td></tr>").join("") + "</tbody></table></div>" +
    '<h3>Not officially verified (editable)</h3><ul>' + unverified.map((u) => '<li><span class="badge warn">Unverified</span> ' + esc(u) + "</li>").join("") + "</ul>" +
    '<p class="small muted">Found something outdated? All data lives in <span class="mono">/data/*.json</span>. Open a "Course data correction" issue or a pull request with the official source link.</p></div>' +
    '<div class="card"><h2>Backup</h2>' + backupSummary + '<p class="small muted">Your plans, grades, references, and notes live only in this browser. Clearing site data or switching phones wipes them, so download a backup now and then. Restoring replaces what’s here.</p><div class="inline" style="flex-wrap:wrap"><button class="btn" id="exp">Download backup (.json)</button><label class="btn" for="imp" style="margin:0">Restore backup</label><input type="file" id="imp" accept="application/json" class="hide"><button class="btn" id="wipe">Delete all my data</button></div></div>';
  el.querySelector("#exp").addEventListener("click", () => download("termwise-backup-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(store.exportAll(), null, 2), "application/json"));
  el.querySelector("#imp").addEventListener("change", async (e) => { const f = e.target.files[0]; if (!f) return; try { const { imported, skipped } = store.importAll(JSON.parse(await f.text())); toast("Restored " + imported + " item" + (imported === 1 ? "" : "s") + (skipped ? " (" + skipped + " skipped)" : "")); } catch { toast("Could not read that backup file"); } });
  el.querySelector("#wipe").addEventListener("click", () => { if (confirm("Delete all toolkit data saved in this browser?")) { Object.keys(store.exportAll()).forEach((k) => store.remove(k)); toast("All data deleted"); } });
}
