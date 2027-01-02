import { store } from "../store.js";
import { esc, loadData, sourceNote, toast, copy, download, fmtDay, redraw, redrawSoon } from "../ui.js";
import { assignSlots, creditSummary, openRequirements, scheduleTerms, termLabel, transferMatches, slotLabel, isTaken, programCourses, buildPrereqGraph, prereqPath, buildCreditTimeline, timelineToMarkdown, timelineToTsv } from "../lib/planner.js";
import { termStatus } from "../lib/deadlines.js";
import { encodePlan } from "../lib/share.js";
import { defaultStart } from "../lib/progress.js";
import { breakdownBar } from "../lib/visuals.js";

const STATUS = { done: "Done", progress: "In progress", transfer: "Transfer" };
const DEF = { programId: "bs-cs", statuses: {}, custom: [], perTerm: 2, breaks: "", start: null, feeOverride: null };

export async function render(el) {
  const D = await loadData();
  const chosen = store.get("program", "");
  const st = store.get("planner", null) || { ...structuredClone(DEF), programId: D.programs.programs.some((p) => p.id === chosen) ? chosen : DEF.programId };
  st.perTerm ||= 2;
  const C = D.courses.courses;
  st.statuses ||= {};
  const save = () => store.set("planner", st);

  let selectedDag = null;
  let latestTimeline = null;
  let latestProgramName = "";
  // Default start: the next term that has not started yet.
  if (!st.start) st.start = defaultStart(termStatus(Date.now(), D.calendar));

  function courseRow(code) {
    const c = C[code]; const s = st.statuses[code] || "";
    return '<div class="course' + (s ? " is-" + esc(s) : "") + '"><div><a class="c" href="#/courses/' + encodeURIComponent(code) + '">' + esc(code) + '</a> <span class="t">' + esc(c?.title || "") + "</span>" + (c?.proctored ? ' <span class="badge">Proctored</span>' : "") + (c?.prereqs?.length && c.prereqs.length <= 4 ? '<span class="small muted pre">Needs ' + esc(c.prereqs.join(", ")) + "</span>" : "") + '</div><select data-code="' + esc(code) + '" aria-label="Status of ' + esc(code) + '">' + [["", "Not taken"], ...Object.entries(STATUS)].map(([v, l]) => '<option value="' + v + '"' + (v === s ? " selected" : "") + ">" + l + "</option>").join("") + "</select></div>";
  }

  const day = (iso) => fmtDay(iso, { month: "short", day: "numeric", year: "numeric" });
  function draw() {
    const opened = el.childElementCount ? [...el.querySelectorAll("details")].map((d) => d.open) : null;
    const program = D.programs.programs.find((p) => p.id === st.programId) || D.programs.programs[0];
    const custom = st.custom || [];
    const a = assignSlots(program, D.genEd, st.statuses, custom);
    const sum = creditSummary(a, C, st.statuses, custom, program);
    const open = openRequirements(a, {}, st.statuses);
    const taken = new Set(Object.keys(st.statuses).filter((k) => isTaken(st.statuses[k])));
    custom.forEach((c) => isTaken(c.status) && taken.add(c.code));
    const breaks = String(st.breaks || "").split(/[ ,]+/).map(Number).filter((n) => n > 0).map((n) => n - 1);
    const PC = programCourses(C, program);
    const plan = scheduleTerms(open, PC, taken, { perTerm: st.perTerm, breaks });
    const lbl = (off) => termLabel(st.start.year, st.start.term, off);
    const knownTerm = (l) => l.year === 2026 ? D.calendar.terms.find((t) => t.term === l.term) : null;
    const last = plan.terms.length ? lbl(plan.terms.length - 1) : null;
    const lastKnown = last && knownTerm(last);
    const fee = st.feeOverride ?? D.fees.assessmentFeePerCourse;
    const pct = Math.round((sum.earned / sum.total) * 100);

    // what-if comparison
    const whatIf = [1, 2, 3, 4].map((n) => { const p = scheduleTerms(open, PC, taken, { perTerm: n, breaks }); return { n, terms: p.terms.length, label: p.terms.length ? lbl(p.terms.length - 1).label : "Done" }; });

    // relevant course lists
    const fixed = [...new Set(program.pathway.filter((s) => s.course).map((s) => s.course))];
    const groups = [...new Set(program.pathway.filter((s) => s.group && s.group !== "major" && s.group !== "general").map((s) => s.group))];
    const needCount = (g) => program.pathway.filter((s) => s.group === g).length;
    const matches = transferMatches(D.transfer, a, open);

    el.innerHTML =
      '<div><div class="row">' +
        '<div class="field" style="flex:2 1 280px"><label for="prog">Program</label><select id="prog">' + D.programs.programs.map((p) => '<option value="' + p.id + '"' + (p.id === program.id ? " selected" : "") + ">" + esc(p.name) + "</option>").join("") + "</select></div>" +
        '<div class="field" style="flex:1.5 1 230px"><label for="sy">First planned term</label><div class="inline nowrap"><select id="sy" aria-label="Academic year start">' + [2026, 2027, 2028].map((y) => '<option value="' + y + '"' + (y === st.start.year ? " selected" : "") + ">" + y + "–" + String(y + 1).slice(2) + "</option>").join("") + '</select><select id="stt" aria-label="Term">' + [1, 2, 3, 4, 5].map((t) => '<option value="' + t + '"' + (t === st.start.term ? " selected" : "") + ">Term " + t + "</option>").join("") + "</select></div></div>" +
        '<div class="field" style="flex:1 1 130px"><label for="pt">Courses per term</label><select id="pt">' + [1, 2, 3, 4].map((n) => '<option' + (n === st.perTerm ? " selected" : "") + ">" + n + "</option>").join("") + "</select></div>" +
        '<div class="field" style="flex:1 1 140px"><label for="br">Terms off</label><input id="br" value="' + esc(st.breaks) + '" placeholder="e.g. 3, 7"></div>' +
      "</div>" +
      '<p class="small muted">Four courses a term need a CGPA of 3.00 or more. For terms off, count from your first planned term (3 means the third one). Your Learning Pathway and degree audit in the portal are the official record.</p></div>' +

      '<div class="grid g3 stats">' +
        '<div class="stat"><div class="v">' + sum.earned + '</div><div class="l">of ' + sum.total + ' credits earned</div></div>' +
        '<div class="stat"><div class="v">' + plan.terms.length + '</div><div class="l">terms left</div></div>' +
        '<div class="stat"><div class="v txt">' + (last ? esc(last.label.replace("AY ", "")) : "Done") + '</div><div class="l">Final term' + (lastKnown ? ", starts " + day(lastKnown.start) : last ? " (estimate)" : "") + "</div></div>" +
      "</div>" +
      '<div class="deg-progress"><p class="deg-title"><b>' + pct + "%</b> of " + esc(program.name) + " earned. " + (open.length ? open.length + (open.length === 1 ? " course" : " courses") + " to go." : "") + "</p>" + breakdownBar([{ key: "done", label: "Completed", value: sum.done }, { key: "transfer", label: "Transfer", value: sum.transfer }, { key: "progress", label: "In progress", value: sum.progress }, { key: "left", label: "Remaining", value: sum.remaining }], sum.total) + "</div>" +

      '<details class="card no-print" id="mine"><summary>Mark your completed and current courses' + (taken.size ? " (" + taken.size + ")" : "") + "</summary>" +
        "<h3>Required courses</h3><div class=course-list>" + fixed.map(courseRow).join("") + "</div>" +
        groups.map((g) => "<h3>" + esc(D.genEd.groups[g]?.label || "General education, any area") + ' <span class="small muted">(' + needCount(g) + " needed)</span></h3><div class=course-list>" + (D.genEd.groups[g]?.options || [...new Set(Object.values(D.genEd.groups).flatMap((x) => x.options))]).filter((c) => !fixed.includes(c)).map(courseRow).join("") + "</div>").join("") +
        (program.majorElectives.length ? '<h3>Major electives <span class="small muted">(' + needCount("major") + " needed)</span></h3><div class=course-list>" + program.majorElectives.map(courseRow).join("") + "</div>" : "") +
        '<h3>Other courses and transfers</h3><div id="customList" class="course-list">' + custom.map((c, i) => '<div class="course"><div><span class="c">' + esc(c.code) + '</span> <span class="t">' + esc(c.credits) + (+c.credits === 1 ? " credit, " : " credits, ") + esc(STATUS[c.status] || c.status) + '</span></div><button class="btn small" data-del="' + i + '">Remove</button></div>').join("") + "</div>" +
        '<div class="row" style="margin-top:8px"><div><label for="cc">Course name or code</label><input id="cc" placeholder="e.g. MATH 1281 or Sophia Intro to IT"></div><div style="flex:0 1 100px"><label for="ccr">Credits</label><input id="ccr" type="number" value="3" min="1" max="12"></div><div><label for="cst">Status</label><select id="cst"><option value="done">Done</option><option value="progress">In progress</option><option value="transfer">Transfer</option></select></div><div style="flex:0 0 auto"><button class="btn" id="addc">Add</button></div></div>' +
        (a.unassigned.length ? '<div class="note">Not counted, because no requirement is left for it: ' + esc(a.unassigned.join(", ")) + "</div>" : "") +
        "</details>" +

      (() => {
        const graph = buildPrereqGraph(program, C, st.statuses);
        if (selectedDag && !graph.nodes.some((n) => n.code === selectedDag)) selectedDag = null;
        const path = selectedDag ? prereqPath(graph, selectedDag) : null;
        const selNode = selectedDag ? graph.nodes.find((n) => n.code === selectedDag) : null;
        const doneN = graph.nodes.filter((n) => n.state === "done").length;
        const unlockN = graph.nodes.filter((n) => n.state === "unlocked").length;
        const lockN = graph.nodes.filter((n) => n.state === "locked").length;
        const layersHtml = graph.layers.map((layer, idx) =>
          '<div class="dag-col"><div class="dag-col-h">Tier ' + (idx + 1) + '</div>' +
          layer.map((n) => {
            const cls = ["dag-node", "is-" + n.state];
            if (selectedDag) {
              if (n.code === selectedDag) cls.push("is-focus");
              else if (path.ancestors.has(n.code) || path.descendants.has(n.code)) cls.push("is-path");
              else cls.push("is-dim");
            }
            return '<button type="button" class="' + cls.join(" ") + '" data-dag="' + esc(n.code) + '" aria-pressed="' + (n.code === selectedDag) + '" aria-label="' + esc(n.code + " " + n.title + " (" + n.state + ")") + '"><span class="mono">' + esc(n.code) + '</span><small>' + esc(n.title) + "</small></button>";
          }).join("") + "</div>"
        ).join("");
        const selInfo = selNode
          ? '<div class="dag-info" role="status"><b>' + esc(selNode.code) + "</b> " + esc(selNode.title) +
            " · Needs: " + (path.ancestors.size ? esc([...path.ancestors].join(", ")) : "none") +
            " · Unlocks: " + (path.descendants.size ? esc([...path.descendants].join(", ")) : "none") +
            ' <button type="button" class="linkbtn" id="dagClear">Clear highlight</button></div>'
          : '<p class="small muted">Tap any course to highlight its prerequisites and what it unlocks.</p>';
        return '<section class="card" id="prereq-map"><div class="sect" style="margin:0 0 10px"><h2>Prerequisite map</h2><span class="dag-legend"><span class="lg done">Done (' + doneN + ')</span><span class="lg unlocked">Unlocked (' + unlockN + ')</span><span class="lg locked">Locked (' + lockN + ')</span></span></div>' +
          selInfo + '<div class="dag-wrap" role="region" aria-label="Prerequisite course graph">' + layersHtml + "</div></section>";
      })() +

      (() => {
        const tl = buildCreditTimeline(plan, C, sum, st.start, D.grading, program);
        latestTimeline = tl;
        latestProgramName = program.name;
        const honorsHtml = tl.honors.length
          ? '<div class="honors-bar" aria-label="Honors CGPA thresholds"><span class="small muted">Graduation: ' + tl.graduationMinCGPA.toFixed(2) + '+ CGPA</span>' +
            tl.honors.map((h) => '<span class="honors-pill">' + esc(h.label) + " " + h.min.toFixed(2) + "+</span>").join("") + "</div>"
          : "";
        const bars = tl.rows.length
          ? '<ol class="tl-list">' + tl.rows.map((r) =>
              '<li class="tl-row' + (r.break ? " is-break" : "") + '"><div class="tl-meta"><b>' + esc(r.label) + '</b><span class="small muted">' + (r.break ? "Break term" : esc(r.courses.join(", "))) + '</span></div>' +
              '<div class="tl-bar-wrap" aria-label="' + r.cumulative + " of " + tl.total + ' credits"><div class="tl-bar" style="width:' + r.pct + '%"></div></div>' +
              '<div class="tl-num mono">' + r.cumulative + "/" + tl.total + " <small>(" + r.pct + "%)</small></div></li>"
            ).join("") + "</ol>"
          : '<p class="small muted">All ' + tl.total + " credits are already completed or in progress.</p>";
        return '<section class="card" id="credit-timeline"><div class="sect" style="margin:0 0 10px"><h2>Credit timeline</h2><span class="inline no-print">' +
          '<button class="btn small" id="copyTlMd" type="button" aria-label="Copy timeline as Markdown">Copy Markdown</button>' +
          '<button class="btn small" id="dlTlMd" type="button" aria-label="Download timeline as Markdown">Download .md</button>' +
          '<button class="btn small" id="copyTlTsv" type="button" aria-label="Copy timeline as TSV">Copy TSV</button>' +
          '<button class="btn small" id="dlTlTsv" type="button" aria-label="Download timeline as TSV">Download .tsv</button>' +
          "</span></div>" + honorsHtml + bars + "</section>";
      })() +

      '<div class="card" id="termplan"><div class="sect" style="margin:0 0 12px"><h2>Term plan</h2><span class="inline no-print"><button class="btn small" id="sharePlan" type="button">Copy share link</button><button class="btn small" id="printPlan" type="button">Print or PDF</button></span></div><p class="print-only small">Termwise degree plan, printed ' + esc(new Date().toLocaleDateString()) + '. Unofficial. Confirm with your Program Advisor.</p>' +
        (plan.warnings.length ? '<div class="note warn">' + plan.warnings.map(esc).join("<br>") + "</div>" : "") +
        '<div class="terms">' + plan.terms.map((t) => { const l = lbl(t.offset); const k = knownTerm(l); return '<div class="term"><h3><span>' + esc(l.label) + "</span>" + (k ? '<span class="small muted">Starts ' + day(k.start) + "</span>" : "") + "</h3>" + (t.break ? '<p class="muted small">Break term</p>' : "<ul>" + t.items.map((it) => "<li>" + (it.code ? "<b class=mono>" + esc(it.code) + "</b> " + esc(C[it.code]?.title || "") + (it.slot.group && it.slot.group !== "major" ? ' <span class="small muted">(' + esc(slotLabel(it.slot, D.genEd)) + ", or another option)</span>" : it.slot.group === "major" ? ' <span class="small muted">(major elective)</span>' : "") : '<span class="muted">General elective (any course)</span>') + "</li>").join("") + "</ul>") + "</div>"; }).join("") + "</div>" +
        (plan.terms.length ? "" : '<p>Every requirement is covered. Run a Degree Audit Report in the portal to confirm.</p>') +
        '<h3>If you change your load</h3><div class="table-wrap"><table><thead><tr><th>Courses per term</th><th>Terms needed</th><th>Final term</th></tr></thead><tbody>' + whatIf.map((w) => "<tr" + (w.n === st.perTerm ? ' style="font-weight:700"' : "") + "><td>" + w.n + "</td><td>" + w.terms + "</td><td>" + esc(w.label) + "</td></tr>").join("") + "</tbody></table></div>" +
        '<p class="small muted">The order follows the catalog\'s sample pathway and each course\'s prerequisites. Terms after 2026–27 assume five terms a year.</p>' +
      "</div>" +

      '<div>' +
        '<details class="card no-print"><summary>Estimated fees left: $' + (open.length * fee).toLocaleString() + '</summary><div class="row"><div class="field"><label for="fee">Assessment fee per course (USD)</label><input id="fee" type="number" min="0" step="1" value="' + fee + '"></div></div>' +
        '<div class="stat"><div class="v">$' + (open.length * fee).toLocaleString() + '</div><div class="l">' + open.length + " remaining courses × $" + fee + "</div></div>" +
        '<p class="small muted">Official: $' + D.fees.applicationFee + " one-time application fee; $" + D.fees.assessmentFeePerCourse + " assessment fee per undergraduate course (catalog total for this degree: $" + (D.fees.catalogTotals[program.id] ?? "–").toLocaleString() + "). Transfer credits and scholarships can lower this; repeating a course costs another fee.</p>" + sourceNote(D.fees) + "</details>" +
        '<details class="card no-print"><summary>Sophia courses that could transfer</summary>' + (matches.length ? '<div class="table-wrap"><table><thead><tr><th>Sophia course</th><th>Could cover</th></tr></thead><tbody>' + matches.map((m) => "<tr><td>" + esc(m.sophia) + "</td><td class=mono>" + esc(m.covers.join(" / ")) + (m.note ? '<br><span class="small muted">' + esc(m.note) + "</span>" : "") + "</td></tr>").join("") + "</tbody></table></div>" : '<p class="muted">No listed Sophia course matches your open requirements.</p>') +
        '<p class="small muted">From UoPeople\'s published Sophia recommended course list (' + esc(D.transfer.sophia.listDate) + "). " + esc(D.transfer.disclaimer) + " Max transfer: " + D.transfer.maxCredits.Bachelor + " credits (bachelor's), " + D.transfer.maxCredits.Associate + " (associate). UNIV 1001 must be taken at UoPeople. Other accepted sources include " + esc(D.transfer.acceptedSources.slice(1).join("; ")) + '.</p><p class="small muted">Sources: <a href="' + esc(D.transfer.sources[0]) + '" target="_blank" rel="noopener noreferrer">transfer credit guide</a>, <a href="' + esc(D.transfer.sources[1]) + '" target="_blank" rel="noopener noreferrer">Sophia list</a> , checked ' + esc(D.transfer.lastVerified) + "</p></details>" +
      "</div>" +

      '<details class="card no-print"><summary>Program notes</summary>' + "<ul class=small>" + program.notes.map((n) => "<li>" + esc(n) + "</li>").join("") + "</ul>" + sourceNote(D.programs) +
        '<button class="btn small" id="reset">Reset planner</button></details>';
    if (opened) el.querySelectorAll("details").forEach((d, i) => { d.open = !!opened[i]; });
    
  }

  draw();
  el.addEventListener("click", async (e) => {
    if (e.target.closest && e.target.closest("#sharePlan")) {
      const url = location.origin + location.pathname + "#/plan/" + (await encodePlan(st));
      try { await navigator.clipboard.writeText(url); toast("Link copied. Custom courses aren't included in it.", 4000); } catch { prompt("Copy this link", url); }
      return;
    }
    if (e.target.closest && e.target.closest("#printPlan")) { window.print(); return; }
    const dagBtn = e.target.closest && e.target.closest("[data-dag]");
    if (dagBtn) { const c = dagBtn.dataset.dag; selectedDag = selectedDag === c ? null : c; redraw(el, draw); return; }
    if (e.target.closest && e.target.closest("#dagClear")) { selectedDag = null; redraw(el, draw); return; }
    if (e.target.closest && e.target.closest("#copyTlMd") && latestTimeline) { copy(timelineToMarkdown(latestTimeline, latestProgramName)); return; }
    if (e.target.closest && e.target.closest("#dlTlMd") && latestTimeline) { download("termwise-timeline.md", timelineToMarkdown(latestTimeline, latestProgramName), "text/markdown"); toast("Markdown downloaded"); return; }
    if (e.target.closest && e.target.closest("#copyTlTsv") && latestTimeline) { copy(timelineToTsv(latestTimeline)); return; }
    if (e.target.closest && e.target.closest("#dlTlTsv") && latestTimeline) { download("termwise-timeline.tsv", timelineToTsv(latestTimeline), "text/tab-separated-values"); toast("TSV downloaded"); return; }
    const del = e.target.closest("[data-del]");
    if (del) { st.custom.splice(+del.dataset.del, 1); save(); redraw(el, draw); return; }
    if (e.target.id === "addc") { const code = el.querySelector("#cc").value.trim(); if (!code) return; st.custom = st.custom || []; st.custom.push({ code, credits: Math.min(12, Math.max(1, Math.round(+el.querySelector("#ccr").value) || 3)), status: el.querySelector("#cst").value }); save(); redraw(el, draw); return; }
    if (e.target.id === "reset" && confirm("Clear all planner data on this device?")) { Object.assign(st, structuredClone(DEF)); st.start = null; store.remove("planner"); location.reload(); }
  });
  el.addEventListener("change", (e) => {
    const id = e.target.id;
    const code = e.target.dataset.code;
    if (code) { if (e.target.value) st.statuses[code] = e.target.value; else delete st.statuses[code]; }
    else if (id === "prog") st.programId = e.target.value;
    else if (id === "pt") st.perTerm = +e.target.value;
    else if (id === "br") st.breaks = e.target.value;
    else if (id === "sy") st.start.year = +e.target.value;
    else if (id === "stt") st.start.term = +e.target.value;
    else if (id === "fee") st.feeOverride = e.target.value === "" ? null : Math.max(0, +e.target.value || 0);
    else return;
    save(); redrawSoon(el, draw);
  });
}
