import { store } from "../store.js";
import { esc, loadData, seg, fmt, sourceNote, toast } from "../ui.js";
import { assignSlots, creditSummary, openRequirements, scheduleTerms, termLabel, transferMatches, slotLabel, isTaken, programCourses } from "../lib/planner.js";
import { termStatus } from "../lib/deadlines.js";
import { encodePlan } from "../lib/share.js";
import { openShareCard } from "./sharecard.js";
import { progressRing, breakdownBar } from "../lib/visuals.js";

const STATUS = { done: "Done", progress: "In progress", transfer: "Transfer" };
const DEF = { programId: "bs-cs", statuses: {}, custom: [], perTerm: 2, breaks: "", start: null, feeOverride: null };

export async function render(el) {
  const D = await loadData();
  const st = store.get("planner", DEF);
  const C = D.courses.courses;
  st.statuses ||= {};
  const save = () => store.set("planner", st);

  // Default start: the next term that has not started yet.
  if (!st.start) {
    const ts = termStatus(Date.now(), D.calendar);
    const year = 2026, next = ts ? (ts.inTerm ? ts.term.term + 1 : ts.term.term) : 1;
    // After the published calendar ends, plan from the following year instead of Term 1 of a finished year.
    st.start = !ts ? { year: year + 1, term: 1 } : next > 5 ? { year: year + 1, term: 1 } : { year, term: next };
  }

  function courseRow(code) {
    const c = C[code]; const s = st.statuses[code] || "";
    return '<div class="course"><div><span class="c">' + esc(code) + '</span> <span class="t">' + esc(c?.title || "") + "</span>" + (c?.proctored ? ' <span class="badge">proctored</span>' : "") + (c?.prereqs?.length ? ' <span class="small muted">· needs ' + esc(c.prereqs.join(", ")) + "</span>" : "") + "</div>" + seg("st:" + code, [["", "–"], ["done", "Done"], ["progress", "In progress"], ["transfer", "Transfer"]], s) + "</div>";
  }

  function draw() {
    const openDetails = [...el.querySelectorAll("details[open] > summary")].map((s) => s.textContent);
    const y = window.scrollY;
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
    const pct = Math.round(((sum.earned + sum.progress) / sum.total) * 100);

    // what-if comparison
    const whatIf = [1, 2, 3, 4].map((n) => { const p = scheduleTerms(open, PC, taken, { perTerm: n, breaks }); return { n, terms: p.terms.length, label: p.terms.length ? lbl(p.terms.length - 1).label : "Done" }; });

    // relevant course lists
    const fixed = [...new Set(program.pathway.filter((s) => s.course).map((s) => s.course))];
    const groups = [...new Set(program.pathway.filter((s) => s.group && s.group !== "major" && s.group !== "general").map((s) => s.group))];
    const needCount = (g) => program.pathway.filter((s) => s.group === g).length;
    const matches = transferMatches(D.transfer, a, open);

    el.innerHTML =
      '<div class="note warn">Unofficial planning aid. Your official Learning Pathway and degree audit in the UoPeople portal always take precedence. Course data: UoPeople Undergraduate Catalog 2026–27.</div>' +
      '<div class="card"><div class="row">' +
        '<div class="field" style="flex:1.7 1 240px"><label for="prog">Program</label><select id="prog">' + D.programs.programs.map((p) => '<option value="' + p.id + '"' + (p.id === program.id ? " selected" : "") + ">" + esc(p.name) + "</option>").join("") + "</select></div>" +
        '<div class="field"><label for="sy">First planned term</label><div class="inline"><select id="sy" aria-label="Academic year start">' + [2026, 2027, 2028].map((y) => '<option value="' + y + '"' + (y === st.start.year ? " selected" : "") + ">" + y + "–" + String(y + 1).slice(2) + "</option>").join("") + '</select><select id="stt" aria-label="Term">' + [1, 2, 3, 4, 5].map((t) => '<option value="' + t + '"' + (t === st.start.term ? " selected" : "") + ">Term " + t + "</option>").join("") + "</select></div></div>" +
        '<div class="field"><label for="pt">Courses per term</label><select id="pt">' + [1, 2, 3, 4].map((n) => '<option' + (n === st.perTerm ? " selected" : "") + ">" + n + "</option>").join("") + "</select></div>" +
        '<div class="field"><label for="br">Break terms (e.g. 3, 7)</label><input id="br" inputmode="numeric" value="' + esc(st.breaks) + '" placeholder="none"></div>' +
      "</div>" +
      '<p class="small muted">Course load rules (catalog): up to 4 courses/term needs CGPA ≥ 3.00; CGPA below 2.00 or academic warning/probation allows 1; part-time students take 1. Break terms count from your first planned term.</p></div>' +

      '<div class="grid g4">' +
        '<div class="stat"><div class="v">' + sum.earned + '</div><div class="l">credits earned (incl. ' + sum.transfer + " transfer)</div></div>" +
        '<div class="stat"><div class="v">' + sum.progress + '</div><div class="l">credits in progress</div></div>' +
        '<div class="stat"><div class="v">' + sum.remaining + '</div><div class="l">credits left of ' + sum.total + "</div></div>" +
        '<div class="stat"><div class="v">' + (last ? esc(last.label.replace("AY ", "")) : "Done") + '</div><div class="l">expected final term' + (lastKnown ? " (starts " + esc(lastKnown.start) + ")" : last ? " (estimate)" : "") + "</div></div>" +
      "</div>" +
      '<div class="card deg-progress" style="margin-top:16px"><div class="deg-ring">' + progressRing(pct, { size: 104, stroke: 10, label: pct + "%", sub: "complete", aria: pct + "% of " + program.name + " complete" }) + '</div><div class="deg-detail"><p class="deg-title"><b>' + pct + "% of " + esc(program.name) + '</b> <span class="muted small">(' + open.length + " courses to go)</span></p>" +
        breakdownBar([{ key: "done", label: "Completed", value: sum.done }, { key: "transfer", label: "Transfer", value: sum.transfer }, { key: "progress", label: "In progress", value: sum.progress }, { key: "left", label: "Remaining", value: sum.remaining }], sum.total) +
        "</div></div>" +

      '<div class="card"><div class="sect" style="margin:0 0 12px"><h2>Term-by-term plan</h2><span class="inline no-print"><button class="btn small" id="shareCard" type="button">Share my progress</button><button class="btn small" id="sharePlan" type="button">Share plan link</button><button class="btn small" id="printPlan" type="button">Print or save as PDF</button></span></div><p class="print-only small">Termwise degree plan, printed ' + esc(new Date().toLocaleDateString()) + '. Unofficial; confirm with your Program Advisor.</p>' +
        (plan.warnings.length ? '<div class="note warn">' + plan.warnings.map(esc).join("<br>") + "</div>" : "") +
        '<div class="terms">' + plan.terms.map((t) => { const l = lbl(t.offset); const k = knownTerm(l); return '<div class="term"><h3><span>' + esc(l.label) + "</span>" + (k ? '<span class="badge">' + esc(k.start) + "</span>" : "") + "</h3>" + (t.break ? '<p class="muted small">Break term</p>' : "<ul>" + t.items.map((it) => "<li>" + (it.code ? "<b class=mono>" + esc(it.code) + "</b> " + esc(C[it.code]?.title || "") + (it.slot.group && it.slot.group !== "major" ? ' <span class="small muted">(' + esc(slotLabel(it.slot, D.genEd)) + ", or another option)</span>" : it.slot.group === "major" ? ' <span class="small muted">(major elective)</span>' : "") : '<span class="muted">General elective (any course)</span>') + "</li>").join("") + "</ul>") + "</div>"; }).join("") + "</div>" +
        (plan.terms.length ? "" : '<p>All requirements are covered. Nice work: you’re on the home stretch.</p>') +
        '<h3>What-if: courses per term</h3><div class="table-wrap"><table><thead><tr><th>Courses / term</th><th>Terms needed</th><th>Final term</th></tr></thead><tbody>' + whatIf.map((w) => "<tr" + (w.n === st.perTerm ? ' style="font-weight:700"' : "") + "><td>" + w.n + "</td><td>" + w.terms + "</td><td>" + esc(w.label) + "</td></tr>").join("") + "</tbody></table></div>" +
        '<p class="small muted">Plans follow the catalog\'s example learning pathway order and course prerequisites. Dates are shown only for terms published in the 2026–27 academic calendar; later terms are estimates (5 terms per year).</p>' +
      "</div>" +

      '<div class="grid g2" style="align-items:start">' +
        '<details class="card"><summary>Remaining fees (estimate)</summary><div class="row"><div class="field"><label for="fee">Assessment fee per course (USD)</label><input id="fee" type="number" min="0" step="1" value="' + fee + '"></div></div>' +
        '<div class="stat"><div class="v">$' + (open.length * fee).toLocaleString() + '</div><div class="l">' + open.length + " remaining courses × $" + fee + "</div></div>" +
        '<p class="small muted">Official: $' + D.fees.applicationFee + " one-time application fee; $" + D.fees.assessmentFeePerCourse + " assessment fee per undergraduate course (catalog total for this degree: $" + (D.fees.catalogTotals[program.id] ?? "–").toLocaleString() + "). Transfer credits and scholarships can lower this; repeating a course costs another fee.</p>" + sourceNote(D.fees) + "</details>" +
        '<details class="card"><summary>Transfer-credit ideas (Sophia)</summary>' + (matches.length ? '<div class="table-wrap"><table><thead><tr><th>Sophia course</th><th>Could cover</th></tr></thead><tbody>' + matches.map((m) => "<tr><td>" + esc(m.sophia) + "</td><td class=mono>" + esc(m.covers.join(" / ")) + (m.note ? '<br><span class="small muted">' + esc(m.note) + "</span>" : "") + "</td></tr>").join("") + "</tbody></table></div>" : '<p class="muted">No listed Sophia course matches your open requirements.</p>') +
        '<p class="small muted">From UoPeople\'s published Sophia recommended course list (' + esc(D.transfer.sophia.listDate) + "). " + esc(D.transfer.disclaimer) + " Max transfer: " + D.transfer.maxCredits.Bachelor + " credits (bachelor's), " + D.transfer.maxCredits.Associate + " (associate). UNIV 1001 must be taken at UoPeople. Other accepted sources include " + esc(D.transfer.acceptedSources.slice(1).join("; ")) + '.</p><p class="small muted">Sources: <a href="' + esc(D.transfer.sources[0]) + '" target="_blank" rel="noopener noreferrer">transfer credit guide</a>, <a href="' + esc(D.transfer.sources[1]) + '" target="_blank" rel="noopener noreferrer">Sophia list</a> · verified ' + esc(D.transfer.lastVerified) + "</p></details>" +
      "</div>" +

      '<div class="card"><h2>Your courses</h2><p class="small muted">Mark what you have finished, are taking now, or transferred. Saved on this device only.</p>' +
        "<h3>Required &amp; pathway courses</h3><div class=course-list>" + fixed.map(courseRow).join("") + "</div>" +
        groups.map((g) => "<h3>" + esc(D.genEd.groups[g]?.label || "General education, any area") + ' <span class="small muted">(' + needCount(g) + " needed)</span></h3><div class=course-list>" + (D.genEd.groups[g]?.options || [...new Set(Object.values(D.genEd.groups).flatMap((x) => x.options))]).filter((c) => !fixed.includes(c)).map(courseRow).join("") + "</div>").join("") +
        (program.majorElectives.length ? '<h3>Major electives <span class="small muted">(' + needCount("major") + " needed)</span></h3><div class=course-list>" + program.majorElectives.map(courseRow).join("") + "</div>" : "") +
        '<h3>Other courses (general electives, transfers)</h3><div id="customList" class="course-list">' + custom.map((c, i) => '<div class="course"><div><span class="c">' + esc(c.code) + '</span> <span class="t">' + esc(c.credits) + " credits, " + esc(STATUS[c.status] || c.status) + '</span></div><button class="btn small" data-del="' + i + '">Remove</button></div>').join("") + "</div>" +
        '<div class="row" style="margin-top:8px"><div><label for="cc">Course name or code</label><input id="cc" placeholder="e.g. MATH 1281 or Sophia Intro to IT"></div><div><label for="ccr">Credits</label><input id="ccr" type="number" value="3" min="1" max="12"></div><div><label for="cst">Status</label><select id="cst"><option value="done">Done</option><option value="progress">In progress</option><option value="transfer">Transfer</option></select></div><div style="flex:0 0 auto"><button class="btn" id="addc">Add</button></div></div>' +
        (a.unassigned.length ? '<div class="note">Not counted toward this program (no open slot): ' + esc(a.unassigned.join(", ")) + "</div>" : "") +
        "<h3>Program notes</h3><ul class=small>" + program.notes.map((n) => "<li>" + esc(n) + "</li>").join("") + "</ul>" + sourceNote(D.programs) +
        '<button class="btn small" id="reset">Reset planner</button>' +
      "</div>";
    el.querySelectorAll("details > summary").forEach((s) => { if (openDetails.includes(s.textContent)) s.parentElement.open = true; });
    if (openDetails.length) window.scrollTo(0, y);
  }

  draw();
  el.addEventListener("click", async (e) => {
    if (e.target.closest && e.target.closest("#sharePlan")) {
      const url = location.origin + location.pathname + "#/plan/" + (await encodePlan(st));
      try { await navigator.clipboard.writeText(url); toast("Link copied. It holds only your program and course statuses."); } catch { prompt("Copy this link", url); }
      return;
    }
    if (e.target.closest && e.target.closest("#shareCard")) {
      openShareCard(() => {
        const program = D.programs.programs.find((p) => p.id === st.programId) || D.programs.programs[0];
        const custom = st.custom || [];
        const sum = creditSummary(assignSlots(program, D.genEd, st.statuses, custom), C, st.statuses, custom, program);
        const taken = new Set(Object.keys(st.statuses).filter((k) => isTaken(st.statuses[k]))); custom.forEach((c) => isTaken(c.status) && taken.add(c.code));
        const breaks = String(st.breaks || "").split(/[ ,]+/).map(Number).filter((n) => n > 0).map((n) => n - 1);
        const plan = scheduleTerms(openRequirements(assignSlots(program, D.genEd, st.statuses, custom), {}, st.statuses), programCourses(C, program), taken, { perTerm: st.perTerm, breaks });
        const last = plan.terms.length ? termLabel(st.start.year, st.start.term, plan.terms.length - 1).label : null;
        const g = store.get("cgpa", null);
        return { program: program.name, earned: sum.earned + sum.progress, total: sum.total, pct: Math.min(100, Math.round(((sum.earned + sum.progress) / sum.total) * 100)), finalTerm: last, gpa: g && g.cgpa !== "" && !isNaN(+g.cgpa) ? (+g.cgpa).toFixed(2) : "" };
      });
      return;
    }
    if (e.target.closest && e.target.closest("#printPlan")) { window.print(); return; }
    const b = e.target.closest("[data-seg] button");
    if (b) { const code = b.parentElement.dataset.seg.slice(3); if (b.dataset.v) st.statuses[code] = b.dataset.v; else delete st.statuses[code]; save(); draw(); return; }
    const del = e.target.closest("[data-del]");
    if (del) { st.custom.splice(+del.dataset.del, 1); save(); draw(); return; }
    if (e.target.id === "addc") { const code = el.querySelector("#cc").value.trim(); if (!code) return; st.custom = st.custom || []; st.custom.push({ code, credits: Math.min(12, Math.max(1, Math.round(+el.querySelector("#ccr").value) || 3)), status: el.querySelector("#cst").value }); save(); draw(); return; }
    if (e.target.id === "reset" && confirm("Clear all planner data on this device?")) { Object.assign(st, structuredClone(DEF)); st.start = null; store.remove("planner"); location.reload(); }
  });
  el.addEventListener("change", (e) => {
    const id = e.target.id;
    if (id === "prog") st.programId = e.target.value;
    else if (id === "pt") st.perTerm = +e.target.value;
    else if (id === "br") st.breaks = e.target.value;
    else if (id === "sy") st.start.year = +e.target.value;
    else if (id === "stt") st.start.term = +e.target.value;
    else if (id === "fee") st.feeOverride = e.target.value === "" ? null : Math.max(0, +e.target.value || 0);
    else return;
    save(); draw();
  });
}
