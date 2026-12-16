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
    "Grade weights in the What Do I Need? planner are a made-up example. Every course sets its own weights: copy yours from the syllabus or grades page.",
    "Course cap for degree students with CGPA 2.00–2.99: the catalog says \"up to 2–4\" without an exact number. Default 2, editable.",
    "Terms after AY 2026–27 in the Degree Planner are estimates (5 terms per year) until UoPeople publishes the next calendar.",
    "The term plan follows the catalog's example pathway; your official Learning Pathway may order courses differently.",
    "Weekly tracker tasks and checklists are suggestions, not official requirements.",
    "Remaining-fee estimates ignore scholarships, transfer credits not yet entered and repeated courses. The fee field is editable.",
    "Health Science, General Studies and Arabic programs are not included yet (contributions welcome).",
  ];
  el.innerHTML =
    '<div class="card"><h2>About this toolkit</h2><p>A free, open-source toolkit made by a UoPeople student for UoPeople students. <b>Unofficial: not affiliated with or endorsed by University of the People.</b></p>' +
    '<h3>Academic integrity</h3><p>These tools help you plan, organise and format. They never write, rewrite or answer your coursework. The APA tools only format the details you enter and point out possible mistakes. Follow the UoPeople academic integrity policy and your instructors\' guidance.</p>' +
    '<h3>Privacy</h3><p>No account, no tracking, no analytics. Everything you enter is saved only in this browser (localStorage). The only network request with your input is the optional DOI lookup, which sends just the DOI to the public Crossref API.</p></div>' +
    '<div class="card"><h2>Data sources</h2><div class="table-wrap"><table><thead><tr><th>Data</th><th>Status</th><th>Verified on</th><th>Source</th></tr></thead><tbody>' + rows.map(([d, src, v, s]) => "<tr><td>" + esc(d) + '</td><td><span class="badge ok">' + esc(s) + "</span></td><td>" + esc(v) + '</td><td><a href="' + esc(src) + '" target="_blank" rel="noopener">' + esc(new URL(src).hostname + "/…/" + new URL(src).pathname.split("/").filter(Boolean).pop()) + "</a></td></tr>").join("") + "</tbody></table></div>" +
    '<h3>Not officially verified (editable)</h3><ul>' + unverified.map((u) => '<li><span class="badge warn">Unverified</span> ' + esc(u) + "</li>").join("") + "</ul>" +
    '<p class="small muted">Found something outdated? All data lives in <span class="mono">/data/*.json</span>. Open a "Course data correction" issue or a pull request with the official source link.</p></div>' +
    '<div class="card"><h2>Your data</h2><p class="small muted">Back up everything you saved here, or move it to another device.</p><div class="inline" style="flex-wrap:wrap"><button class="btn" id="exp">Download backup (.json)</button><label class="btn" for="imp" style="margin:0">Restore backup</label><input type="file" id="imp" accept="application/json" class="hide"><button class="btn" id="wipe">Delete all my data</button></div></div>';
  el.querySelector("#exp").addEventListener("click", () => download("uopeople-toolkit-backup.json", JSON.stringify(store.exportAll(), null, 2), "application/json"));
  el.querySelector("#imp").addEventListener("change", async (e) => { const f = e.target.files[0]; if (!f) return; try { store.importAll(JSON.parse(await f.text())); toast("Backup restored"); } catch { toast("Could not read that file"); } });
  el.querySelector("#wipe").addEventListener("click", () => { if (confirm("Delete all toolkit data saved in this browser?")) { Object.keys(store.exportAll()).forEach((k) => store.remove(k)); toast("All data deleted"); } });
}
