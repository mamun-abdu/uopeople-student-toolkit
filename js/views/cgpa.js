import { store } from "../store.js";
import { esc, loadFile, fmt, fmtUp, sourceNote, redraw, redrawSoon } from "../ui.js";
import { projectCgpa, requiredForTarget, maxCourses, standing } from "../lib/gradeplanner.js";
import { honorFor, requiredAverage, letterFor } from "../lib/grades.js";

const DEF = { type: "degree-full-time", cgpa: "", credits: "", probation: false, midCap: 2, degree: "Bachelor", total: 120, target: 3.5, courses: [{ name: "Course 1", credits: 3, source: "A", locked: false }] };
const clamp = (v, hi) => (v === "" || isNaN(+v) ? "" : String(Math.min(hi, Math.max(0, +v))));

export async function render(el) {
  const grading = await loadFile("grading");
  const scale = grading.scale;
  const st = { ...structuredClone(DEF), ...store.get("cgpa", {}) };
  const save = () => store.set("cgpa", st);
  const gp = (store.get("gradeplanner", {}).courses || []).map((g) => { const s = standing(g.items || []); return { ...g, now: s.current, grade: s.current === null ? null : letterFor(s.current, scale) }; });
  for (const c of st.courses) if (String(c.source).startsWith("gp:") && !gp.some((g) => "gp:" + g.id === c.source)) c.source = "";
  const pointsOf = (c) => String(c.source).startsWith("gp:") ? gp.find((g) => "gp:" + g.id === c.source)?.grade?.points ?? null : scale.find((g) => g.letter === c.source)?.points ?? null;
  const opt = (v, l, sel) => '<option value="' + esc(v) + '"' + (v === sel ? " selected" : "") + ">" + esc(l) + "</option>";

  function draw() {
    const cap = maxCourses(st.type, st.cgpa, { probation: st.probation, midCap: +st.midCap || 2 });
    const cgpa = +st.cgpa || 0, credits = +st.credits || 0;
    const hasG = st.cgpa !== "", partial = (hasG && !credits) || (!hasG && credits > 0);
    const courses = st.courses.map((c) => ({ ...c, credits: +c.credits || 0, points: pointsOf(c) })).map((c) => ({ ...c, locked: c.locked && c.points !== null }));
    const p = projectCgpa(cgpa, credits, courses);
    const newG = partial ? null : p.newCgpa;
    const target = +st.target || 0;
    const rev = partial || !target ? null : requiredForTarget(cgpa, credits, courses, target, scale);
    const left = Math.max(0, (+st.total || 0) - credits);
    const after = newG !== null ? honorFor(newG + 1e-9, st.degree, grading.honors) : null;
    const opts = (sel) => opt("", "Not counted (W, P)", sel) + scale.map((g) => opt(g.letter, g.letter + " (" + g.points.toFixed(2) + ")", sel)).join("") + gp.map((g) => opt("gp:" + g.id, g.name + ": " + (g.grade ? g.grade.letter + " now (" + fmt(g.now, 1) + "%)" : "no grades yet"), sel)).join("");
    const mid = st.type === "degree-full-time" && !st.probation && (!hasG || (cgpa >= 2 && cgpa < 3));

    el.innerHTML =
      '<section class="card"><h2>Before this term</h2><div class="row">' +
        '<div><label for="cg">Current CGPA</label><input id="cg" type="number" inputmode="decimal" step="0.01" min="0" max="4" value="' + esc(st.cgpa) + '" placeholder="e.g. 3.45"></div>' +
        '<div><label for="cr">Credits counted in it</label><input id="cr" type="number" inputmode="numeric" min="0" max="200" value="' + esc(st.credits) + '" placeholder="e.g. 42"></div>' +
        '<div><label for="deg">Degree</label><select id="deg">' + opt("Bachelor", "Bachelor's", st.degree) + opt("Associate", "Associate", st.degree) + "</select></div></div>" +
        (partial ? '<p class="note warn">Enter both your CGPA and the credits counted in it. Leave both empty if this is your first term.</p>' : '<p class="small muted">Leave both empty if this is your first term. Transfer and Pass/Fail credits don\'t count toward CGPA.</p>') +
      "</section>" +

      '<section class="card"><h2>This term</h2><div class="table-wrap"><table class="formt"><thead><tr><th>Course</th><th style="width:84px">Credits</th><th style="width:34%">Expected grade</th><th title="Keep this grade fixed in the target calculation">Fixed</th><th><span class="sr-only">Remove</span></th></tr></thead><tbody>' +
        st.courses.map((c, i) => '<tr><td data-l="Course"><input aria-label="Course name" data-i="' + i + '" data-f="name" value="' + esc(c.name) + '"></td><td data-l="Credits"><input aria-label="Credits" type="number" min="1" max="12" data-i="' + i + '" data-f="credits" value="' + esc(c.credits) + '"></td><td data-l="Grade"><select aria-label="Expected grade" data-i="' + i + '" data-f="source">' + opts(c.source) + '</select></td><td data-l="Fixed"><label class="tick"><input type="checkbox" aria-label="Keep this grade fixed when calculating a target" data-i="' + i + '" data-f="locked"' + (c.locked ? " checked" : "") + '></label></td><td><button class="btn small ghost" data-rm="' + i + '" aria-label="Remove ' + esc(c.name) + '">×</button></td></tr>').join("") +
      "</tbody></table></div>" + (st.courses.length < 4 ? '<p class="gap"><button class="btn" id="add">Add course</button></p>' : "") +
      (st.courses.length > cap ? '<p class="note warn">That\'s more than the limit of ' + cap + " for the student type below.</p>" : "") +
      '<div class="grid g3 stats"><div class="stat"><div class="v">' + fmt(p.termGpa) + '</div><div class="l">Term GPA</div></div><div class="stat"><div class="v">' + fmt(newG) + '</div><div class="l">New CGPA' + (newG !== null ? " over " + (credits + p.termCredits) + " credits" : "") + '</div></div><div class="stat"><div class="v txt">' + (newG === null ? "–" : after ? esc(after.label) : "None") + '</div><div class="l">Honors range</div></div></div></section>' +

      '<section class="card"><h2>Reach a target CGPA</h2><div class="row"><div style="flex:0 0 170px"><label for="tg">CGPA after this term</label><input id="tg" type="number" inputmode="decimal" step="0.01" min="0" max="4" value="' + esc(st.target) + '"></div><p>' +
        (!rev ? '<span class="muted">' + (partial ? "Fill in your current standing first." : "Enter a target and have at least one course that isn't fixed.") + "</span>" : rev.status === "guaranteed" ? "You'll stay at or above " + target.toFixed(2) + " whatever happens this term." : rev.status === "impossible" ? "That isn't reachable in one term, even with straight A's. The best you can do is " + fmt(projectCgpa(cgpa, credits, courses.map((c) => (c.locked ? c : { ...c, points: 4 }))).newCgpa) + "." : "You need at least <b>" + esc(rev.letter.letter) + "</b> (" + rev.letter.min + "%) in each course" + (courses.some((c) => c.locked) ? " that isn't fixed." : ".")) +
      '</p></div><p class="small muted">Tick Fixed on a course to keep the grade you chose for it.</p></section>' +

      '<section class="card"><h2>Honors at graduation</h2><div class="row"><div style="flex:0 0 220px"><label for="tot">GPA credits by graduation</label><input id="tot" type="number" min="1" max="200" value="' + esc(st.total) + '"></div><p class="small muted">Subtract any transfer credits from the usual ' + (st.degree === "Associate" ? 60 : 120) + ".</p></div>" +
        '<table class="tight"><thead><tr><th>Honor</th><th>Final CGPA</th><th>Average needed' + (left ? " over " + left + " credits" : "") + "</th></tr></thead><tbody>" +
        (grading.honors[st.degree] || []).map((h) => { const n = partial ? null : requiredAverage(cgpa, credits, h.min, left); return "<tr><td>" + esc(h.label) + "</td><td>" + h.min.toFixed(2) + "</td><td>" + (n === null ? "–" : n <= 0 ? '<span class="badge ok">Secured</span>' : n > 4 + 1e-9 ? '<span class="badge err">Out of reach</span>' : "<b>" + fmtUp(n) + "</b>") + "</td></tr>"; }).join("") +
      "</tbody></table></section>" +

      '<section class="card"><h2>Course load limit: ' + cap + (cap === 1 ? " course" : " courses") + '</h2><div class="row"><div style="flex:0 1 280px"><label for="type">Student type</label><select id="type">' + opt("degree-full-time", "Degree student, full-time", st.type) + opt("part-time", "Degree student, part-time", st.type) + opt("foundations", "UoPeople Foundations", st.type) + "</select></div>" +
        (mid ? '<div style="flex:0 1 200px"><label for="midcap">Your limit</label><select id="midcap">' + [1, 2, 3, 4].map((n) => opt(String(n), String(n), String(st.midCap))).join("") + "</select></div>" : "") + "</div>" +
        '<label class="check"><input type="checkbox" id="prob"' + (st.probation ? " checked" : "") + "><span>I'm on academic warning or probation</span></label>" +
        '<p class="small muted">Four courses need a CGPA of 3.00 or higher. Below 2.00, on warning or probation, or part-time, the limit is one. Foundations students can take two with a 2.00 or higher.' + (mid ? " Between 2.00 and 2.99 the catalog only says \"up to 2-4\", so set the limit your portal shows." : "") + "</p>" + sourceNote(grading) + "</section>";
  }
  draw();
  el.addEventListener("change", (e) => {
    const t = e.target, f = t.dataset.f;
    const map = { type: "type", cg: "cgpa", cr: "credits", deg: "degree", tg: "target", tot: "total", midcap: "midCap" };
    if (map[t.id]) st[map[t.id]] = t.type !== "number" ? t.value : clamp(t.value, +t.max);
    else if (t.id === "prob") st.probation = t.checked;
    else if (f) { st.courses[+t.dataset.i][f] = t.type === "checkbox" ? t.checked : f === "credits" ? Math.min(12, Math.max(1, +t.value || 3)) : t.value; if (f === "name") { save(); return; } }
    else return;
    if (t.id === "deg") st.total = st.degree === "Associate" ? 60 : 120;
    save(); redrawSoon(el, draw);
  });
  el.addEventListener("click", (e) => {
    const t = e.target;
    if (t.id === "add") st.courses.push({ name: "Course " + (st.courses.length + 1), credits: 3, source: "A", locked: false });
    else if (t.dataset.rm !== undefined) st.courses.splice(+t.dataset.rm, 1);
    else return;
    save(); redraw(el, draw);
  });
}
