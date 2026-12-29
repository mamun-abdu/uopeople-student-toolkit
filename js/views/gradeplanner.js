import { store } from "../store.js";
import { esc, loadFile, fmt, fmtUp, toast, sourceNote, redraw, redrawSoon } from "../ui.js";
import { standing, neededFor, targetsTable, parseGradesText } from "../lib/gradeplanner.js";
import { letterFor } from "../lib/grades.js";

// Example structure only (made-up numbers). Weights differ between courses: copy yours from the syllabus or grades page.
function exampleItems() {
  const items = [];
  for (let u = 1; u <= 8; u++) items.push({ name: "Discussion Forum Unit " + u, category: "Discussion Forum", weight: +(40 / 8).toFixed(2), status: "future", score: null });
  for (let u = 1; u <= 7; u++) items.push({ name: "Assignment Unit " + u, category: "Assignment", weight: +(40 / 7).toFixed(2), status: "future", score: null });
  // Rounded weights must still add up to exactly 100.
  const fix = (cat, total) => { const its = items.filter((i) => i.category === cat); its[its.length - 1].weight = +(total - its.slice(0, -1).reduce((s, i) => s + i.weight, 0)).toFixed(2); };
  fix("Discussion Forum", 40); fix("Assignment", 40);
  items.push({ name: "Graded Quizzes", category: "Quizzes", weight: 10, status: "future", score: null });
  items.push({ name: "Final Exam", category: "Final Exam", weight: 10, status: "future", score: null });
  return items;
}

const newCourse = (n, name) => ({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name || "Course " + n, credits: 3, example: true, items: exampleItems() });
const num = (v, lo, hi) => Math.min(hi, Math.max(lo, +v || 0));

export async function render(el, arg) {
  const grading = await loadFile("grading");
  const scale = grading.scale;
  const st = { courses: [], active: null, custom: 93, ...store.get("gradeplanner", {}) };
  const unused = () => (store.get("week", null)?.courses || []).find((c) => c !== "My course" && !st.courses.some((x) => x.name === c));
  if (!st.courses.length) { st.courses.push(newCourse(1, unused())); st.active = st.courses[0].id; }
  if (arg && st.courses.some((c) => c.id === arg)) st.active = arg;
  const save = () => store.set("gradeplanner", st);
  const cur = () => st.courses.find((c) => c.id === st.active) || st.courses[0];
  const badge = (r) => !r?.status ? "–" : r.status === "guaranteed" || r.status === "achieved" ? '<span class="badge ok">Secured</span>' : r.status === "impossible" ? '<span class="badge err">Out of reach</span>' : "<b>" + fmtUp(r.need, 1) + "%</b>";

  function results(c) {
    const s = standing(c.items);
    const target = +st.custom || 0, custom = neededFor(c.items, target);
    const say = !custom ? "Add graded items with weights first." : custom.status === "possible" ? "You need to average <b>" + fmtUp(custom.need, 1) + "%</b> on the other " + fmt(s.remainingWeight, 1) + "% of the course." : custom.status === "impossible" ? "That's out of reach. The most you can finish with is " + fmt(s.maxPossible, 1) + "%." : "You've already secured that grade.";
    return '<div class="grid g2 stats">' +
      '<div class="stat"><div class="v">' + (s.current === null ? "–" : fmt(s.current, 1) + "%") + '</div><div class="l">' + (s.current === null ? "Nothing graded yet" : letterFor(s.current, scale).letter + " on graded work") + "</div></div>" +
      '<div class="stat"><div class="v">' + fmt(s.maxPossible, 1) + '%</div><div class="l">Best possible finish</div></div></div>' +
      '<p class="small muted">Counting ungraded work as zero, like the gradebook does: ' + fmt(s.asShown, 1) + "% (" + fmt(s.earned, 2) + " of " + fmt(s.totalWeight, s.totalWeight % 1 ? 2 : 0) + " points)</p>" +
      (Math.abs(s.totalWeight - 100) > 0.5 ? '<div class="note warn">Weights add up to ' + fmt(s.totalWeight, 2) + "%, not 100%.</div>" : "") +
      '<h3>What do I need?</h3><div class="row"><div style="flex:0 0 110px"><label for="ctarget">Target %</label><input id="ctarget" type="number" min="0" max="100" value="' + esc(st.custom) + '"></div><p aria-live="polite">' + say + "</p></div>" +
      '<table class="tight"><thead><tr><th>Grade</th><th>Minimum</th><th>Needed from here</th></tr></thead><tbody>' + targetsTable(c.items, scale).map((r) => "<tr><td><b>" + r.letter + "</b></td><td>" + r.min + "%</td><td>" + badge(r) + "</td></tr>").join("") + "</tbody></table>" +
      '<p class="small muted">The catalog gives whole-number cutoffs. Most courses pass at D- (60%), but ENGL 0101 needs 73%.</p>' + sourceNote(grading);
  }

  function draw() {
    const c = cur();
    const open = el.querySelector("#imp")?.open ?? !c.items.some((i) => i.status === "graded");
    el.innerHTML =
      '<div class="row no-print"><div><label for="csel">Course</label><select id="csel">' + st.courses.map((x) => '<option value="' + esc(x.id) + '"' + (x.id === c.id ? " selected" : "") + ">" + esc(x.name) + "</option>").join("") + '</select></div><div><label for="cname">Rename</label><input id="cname" value="' + esc(c.name) + '"></div><div style="flex:0 1 90px"><label for="ccred">Credits</label><input id="ccred" type="number" min="1" max="12" value="' + esc(c.credits) + '"></div><div class="inline" style="flex:0 0 auto"><button class="btn" id="addCourse">Add course</button>' + (st.courses.length > 1 ? '<button class="btn" id="delCourse">Delete</button>' : "") + "</div></div>" +
      '<details class="no-print" id="imp"' + (open ? " open" : "") + '><summary>Paste grades from your course</summary><label for="paste">Open Grades in your course, select the whole table, copy it and paste it here.</label><textarea id="paste" rows="5" placeholder="Discussion Forum Unit 1   94 / 100   6.27 / 6.67"></textarea><p class="small muted">Ungraded items show as 0 in the gradebook, so zeros come in as not graded. Change any real zeros yourself, and check the weights.</p><button class="btn primary" id="parse">Fill in from paste</button></details>' +
      '<div class="split"><section class="card no-print"><div class="sect"><h2>Graded items</h2><a class="jump" href="#res" id="jump">' + (standing(c.items).current === null ? "Results" : fmt(standing(c.items).current, 1) + "% so far") + '</a></div>' + (c.example !== false ? '<p class="small muted">New courses start with example weights. Use the ones in your syllabus.</p>' : "") +
      '<table class="items"><thead><tr><th>Item</th><th>Weight %</th><th>Score %</th><th><span class="sr-only">Remove</span></th></tr></thead><tbody>' +
      c.items.map((it, i) => '<tr><td><input aria-label="Item name" data-i="' + i + '" data-f="name" value="' + esc(it.name) + '"></td><td><input aria-label="Weight for ' + esc(it.name) + '" type="number" inputmode="decimal" step="any" min="0" data-i="' + i + '" data-f="weight" value="' + esc(it.weight) + '"></td><td><input aria-label="Score for ' + esc(it.name) + '" type="number" inputmode="decimal" step="any" min="0" max="100" data-i="' + i + '" data-f="score" placeholder="–" value="' + (it.status === "graded" ? esc(it.score ?? "") : "") + '"></td><td><button class="btn small ghost" data-rm="' + i + '" aria-label="Remove ' + esc(it.name) + '">×</button></td></tr>').join("") +
      '</tbody></table><div class="inline gap"><button class="btn" id="addItem">Add item</button><button class="btn" id="clearItems">Clear all</button><button class="btn ghost" id="example">Load example</button></div><p class="small muted">Leave the score empty for anything not graded yet. You can also enter one row per category.</p></section>' +
      '<section class="card result"><p class="print-only"><b>' + esc(c.name) + "</b>, " + esc(new Date().toLocaleDateString("en-US")) + '. Unofficial estimate from Termwise.</p><div id="res">' + results(c) + '</div><button class="btn small no-print" id="printSum" type="button">Print summary</button></section></div>';
  }
  draw();
  el.addEventListener("change", (e) => {
    const t = e.target, c = cur(), f = t.dataset.f;
    if (t.id === "csel") { st.active = t.value; el.querySelector("#imp").remove(); }
    else if (t.id === "cname") c.name = t.value.trim() || "Course";
    else if (t.id === "ccred") { c.credits = num(t.value || 3, 1, 12); save(); return; }
    else if (t.id === "ctarget") st.custom = t.value === "" ? "" : num(t.value, 0, 100);
    else if (f) {
      const it = c.items[+t.dataset.i];
      if (f === "weight") { it.weight = num(t.value, 0, 100); c.example = false; }
      else if (f === "score") { it.score = t.value === "" ? null : num(t.value, 0, 100); it.status = it.score === null ? "future" : "graded"; t.value = it.score ?? ""; }
      else it.name = t.value;
      // Only refresh the results so the next field keeps focus and typed text.
      save(); el.querySelector("#res").innerHTML = results(c); const s = standing(c.items); el.querySelector("#jump").textContent = s.current === null ? "Results" : fmt(s.current, 1) + "% so far"; return;
    } else return;
    save(); redrawSoon(el, draw);
  });
  el.addEventListener("click", (e) => {
    if (e.target.id === "jump") { e.preventDefault(); el.querySelector("#res").scrollIntoView(); return; }
    const c = cur(), t = e.target.closest("button"); if (!t) return;
    if (t.id === "printSum") { window.print(); return; }
    if (t.id === "addCourse") { const n = newCourse(st.courses.length + 1, unused()); st.courses.push(n); st.active = n.id; el.querySelector("#imp").remove(); }
    else if (t.id === "delCourse") { if (!confirm("Delete " + c.name + " and its grades?")) return; st.courses = st.courses.filter((x) => x !== c); st.active = st.courses[0].id; }
    else if (t.id === "addItem") { c.items.push({ name: "", category: "", weight: 0, status: "future", score: null }); save(); draw(); el.querySelector('[data-i="' + (c.items.length - 1) + '"][data-f="name"]').focus(); return; }
    else if (t.id === "clearItems") { if (!confirm("Clear every item in " + c.name + "?")) return; c.items = [{ name: "", category: "", weight: 0, status: "future", score: null }]; c.example = false; }
    else if (t.id === "example") { if (!confirm("Replace these items with the example?")) return; c.items = exampleItems(); c.example = true; }
    else if (t.dataset.rm !== undefined) c.items.splice(+t.dataset.rm, 1);
    else if (t.id === "parse") {
      const items = parseGradesText(el.querySelector("#paste").value);
      if (!items.length) { toast("No grades found. Include the points and weight columns.", 4000); return; }
      if (c.items.some((i) => i.status === "graded") && !confirm("Replace the current items with " + items.length + " pasted ones?")) return;
      c.items = items; c.example = false; el.querySelector("#imp").open = false; toast("Filled in " + items.length + " items");
    } else return;
    save(); redraw(el, draw);
  });
}
