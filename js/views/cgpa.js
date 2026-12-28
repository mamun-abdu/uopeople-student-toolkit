import { store } from "../store.js";
import { esc, loadData, fmt, fmtUp, sourceNote } from "../ui.js";
import { projectCgpa, requiredForTarget, maxCourses, standing } from "../lib/gradeplanner.js";
import { honorFor, requiredAverage, letterFor } from "../lib/grades.js";

const DEF = { type: "degree-full-time", cgpa: "", credits: "", probation: false, midCap: 2, degree: "Bachelor", total: 120, target: 3.5, courses: [{ name: "Course 1", credits: 3, source: "B", locked: false }] };

export async function render(el) {
  const D = await loadData();
  const scale = D.grading.scale;
  const st = store.get("cgpa", DEF);
  const save = () => store.set("cgpa", st);
  const gp = store.get("gradeplanner", { courses: [] });

  const pointsOf = (c) => {
    if (c.source?.startsWith("gp:")) { const g = gp.courses.find((x) => x.id === c.source.slice(3)); const s = g && standing(g.items); return s && s.current !== null ? letterFor(s.current, scale).points : null; }
    return scale.find((g) => g.letter === c.source)?.points ?? null;
  };
  const srcLabel = (c) => { if (c.source?.startsWith("gp:")) { const g = gp.courses.find((x) => x.id === c.source.slice(3)); const s = g && standing(g.items); return s && s.current !== null ? letterFor(s.current, scale).letter + " (current " + fmt(s.current, 1) + "%)" : "no graded items yet"; } return ""; };

  function draw() {
    const cap = maxCourses(st.type, st.cgpa, { probation: st.probation, midCap: +st.midCap });
    const cgpa = +st.cgpa || 0, credits = +st.credits || 0;
    const courses = st.courses.map((c) => ({ ...c, points: pointsOf(c) }));
    const p = projectCgpa(cgpa, credits, courses);
    const rev = requiredForTarget(cgpa, credits, courses.map((c) => ({ credits: +c.credits, locked: c.locked, points: c.points })), +st.target, scale);
    const left = Math.max(0, (+st.total || 0) - credits);
    const hon = D.grading.honors[st.degree] || [];
    const now = st.cgpa !== "" ? honorFor(cgpa, st.degree, D.grading.honors) : null;
    const after = p.newCgpa !== null ? honorFor(p.newCgpa, st.degree, D.grading.honors) : null;
    const opts = (sel) => scale.map((g) => '<option value="' + g.letter + '"' + (sel === g.letter ? " selected" : "") + ">Projected: " + g.letter + " (" + g.points.toFixed(2) + ")</option>").join("") + gp.courses.map((g) => '<option value="gp:' + g.id + '"' + (sel === "gp:" + g.id ? " selected" : "") + ">From grade planner: " + esc(g.name) + "</option>").join("");

    el.innerHTML =
      '<div class="card"><h2>Current standing</h2><div class="row">' +
        '<div><label for="type">Student type</label><select id="type"><option value="degree-full-time"' + (st.type === "degree-full-time" ? " selected" : "") + '>Degree student (full-time)</option><option value="part-time"' + (st.type === "part-time" ? " selected" : "") + '>Degree student (part-time)</option><option value="foundations"' + (st.type === "foundations" ? " selected" : "") + ">UoPeople Foundations</option></select></div>" +
        '<div><label for="cg">Current CGPA</label><input id="cg" type="number" step="0.01" min="0" max="4" value="' + esc(st.cgpa) + '" placeholder="e.g. 3.45"></div>' +
        '<div><label for="cr">Credits in your CGPA</label><input id="cr" type="number" min="0" value="' + esc(st.credits) + '" placeholder="e.g. 42"></div>' +
        '<div><label for="deg">Degree</label><select id="deg"><option' + (st.degree === "Bachelor" ? " selected" : "") + '>Bachelor</option><option' + (st.degree === "Associate" ? " selected" : "") + ">Associate</option></select></div>" +
      '</div><label class="inline" style="font-weight:400"><input type="checkbox" id="prob"' + (st.probation ? " checked" : "") + "> On academic warning or probation</label>" +
      '<div class="note"><b>Max courses this term: ' + cap + "</b>. " + D.grading.courseLoad.rules.map((r) => esc(r.text)).join(" ") + '<br><span class="small">Unverified: ' + esc(D.grading.courseLoad.unverified) + ' Cap used for CGPA 2.00–2.99: <input id="midcap" type="number" min="1" max="4" value="' + esc(st.midCap) + '" style="width:70px;min-height:30px;padding:2px 6px" aria-label="Cap for CGPA 2.00 to 2.99"></span></div>' + sourceNote(D.grading) + "</div>" +

      '<div class="card"><h2>This term</h2><div class="table-wrap"><table><thead><tr><th>Course</th><th style="width:90px">Credits</th><th>Grade</th><th>Lock</th><th><span class="sr-only">Remove</span></th></tr></thead><tbody>' +
        st.courses.map((c, i) => '<tr><td><input aria-label="Course name" data-i="' + i + '" data-f="name" value="' + esc(c.name) + '"></td><td><input aria-label="Credits" type="number" min="1" data-i="' + i + '" data-f="credits" value="' + c.credits + '"></td><td><select aria-label="Grade source" data-i="' + i + '" data-f="source">' + opts(c.source) + "</select>" + (srcLabel(c) ? '<div class="small muted">' + esc(srcLabel(c)) + "</div>" : "") + '</td><td><input type="checkbox" aria-label="Lock this grade in reverse mode" data-i="' + i + '" data-f="locked"' + (c.locked ? " checked" : "") + '></td><td><button class="btn small" data-rm="' + i + '" aria-label="Remove">✕</button></td></tr>').join("") +
      "</tbody></table></div>" + (st.courses.length < cap ? '<button class="btn" id="add" style="margin-top:8px">+ Course</button>' : '<p class="small muted">You have reached the course limit for your status (' + cap + ").</p>") +
      (st.courses.length > cap ? '<div class="note warn">You listed more courses than your course-load limit (' + cap + ").</div>" : "") +
      '<div class="grid g3" style="margin-top:12px"><div class="stat"><div class="v">' + fmt(p.termGpa) + '</div><div class="l">projected term GPA</div></div><div class="stat"><div class="v">' + fmt(p.newCgpa) + '</div><div class="l">projected new CGPA (' + (credits + p.termCredits) + ' credits)</div></div><div class="stat"><div class="v">' + esc(after ? after.label : "–") + '</div><div class="l">honors level at that CGPA' + (now ? " (now: " + esc(now.label) + ")" : "") + "</div></div></div></div>" +

      '<div class="card"><h2>Target CGPA calculator</h2><div class="row"><div style="flex:0 1 200px"><label for="tg">Target CGPA after this term</label><input id="tg" type="number" step="0.01" min="0" max="4" value="' + esc(st.target) + '"></div><div>' +
        (!rev ? '<p class="muted">Unlock at least one course.</p>' : rev.status === "guaranteed" ? '<span class="badge ok">Already guaranteed</span> any passing grade keeps you at or above ' + esc(st.target) : rev.status === "impossible" ? '<span class="badge err">Not possible this term</span> it would need ' + fmtUp(rev.needPoints) + " grade points per course (max 4.00)." : '<p>Each unlocked course needs about <b>' + fmtUp(rev.needPoints) + "</b> grade points: at least <b>" + esc(rev.letter.letter) + "</b> (" + rev.letter.min + "%+).</p>") +
      '</div></div><p class="small muted">Equal split across unlocked courses; locked courses keep their grade above.</p></div>' +

      '<div class="card"><h2>Honors outlook</h2><div class="row"><div style="flex:0 1 220px"><label for="tot">Credits required for degree</label><input id="tot" type="number" min="1" value="' + esc(st.total) + '"></div></div>' +
        '<div class="table-wrap"><table><thead><tr><th>Honor</th><th>Final CGPA</th><th>Average needed on remaining ' + left + " credits</th></tr></thead><tbody>" +
        hon.map((h) => { const n = st.cgpa === "" ? null : requiredAverage(cgpa, credits, h.min, left); return "<tr><td>" + esc(h.label) + "</td><td>≥ " + h.min.toFixed(2) + "</td><td>" + (n === null ? "–" : n <= 0 ? '<span class="badge ok">secured if you keep passing</span>' : n > 4 ? '<span class="badge err">not reachable</span>' : fmtUp(n)) + "</td></tr>"; }).join("") +
      "</tbody></table></div>" + sourceNote(D.grading, "Honors & scale") + "</div>";
  }

  draw();
  el.addEventListener("change", (e) => {
    const t = e.target;
    const map = { type: "type", cg: "cgpa", cr: "credits", deg: "degree", tg: "target", tot: "total", midcap: "midCap" };
    if (map[t.id]) st[map[t.id]] = t.value;
    else if (t.id === "prob") st.probation = t.checked;
    else if (t.dataset.f) { const c = st.courses[+t.dataset.i]; c[t.dataset.f] = t.type === "checkbox" ? t.checked : t.dataset.f === "credits" ? Math.max(1, +t.value || 3) : t.value; }
    else return;
    if (t.id === "deg") st.total = st.degree === "Associate" ? 60 : 120;
    save(); draw();
  });
  el.addEventListener("click", (e) => {
    const t = e.target;
    if (t.id === "add") st.courses.push({ name: "Course " + (st.courses.length + 1), credits: 3, source: "B", locked: false });
    else if (t.dataset.rm !== undefined) st.courses.splice(+t.dataset.rm, 1);
    else return;
    save(); draw();
  });
}
