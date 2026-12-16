import { store } from "../store.js";
import { esc, loadData, fmt, fmtUp, toast, sourceNote } from "../ui.js";
import { standing, neededFor, targetsTable, parseGradesText } from "../lib/gradeplanner.js";
import { letterFor } from "../lib/grades.js";
import { icon } from "../icons.js";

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

const newCourse = (n) => ({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: "Course " + n, credits: 3, week: 1, items: exampleItems() });

export async function render(el) {
  const D = await loadData();
  const scale = D.grading.scale;
  let st = store.get("gradeplanner", { courses: [], active: null, custom: 85 });
  if (!st.courses.length) { st.courses.push(newCourse(1)); st.active = st.courses[0].id; }
  const save = () => store.set("gradeplanner", st);
  const cur = () => st.courses.find((c) => c.id === st.active) || st.courses[0];

  function results(c) {
    const s = standing(c.items);
    const tt = targetsTable(c.items, scale);
    const badge = (r) => r.status === "guaranteed" || r.status === "achieved" ? '<span class="badge ok">Guaranteed</span>' : r.status === "impossible" ? '<span class="badge err">Not possible</span>' : '<span class="badge brand">Need ' + fmtUp(r.need, 1) + "%</span>";
    const custom = neededFor(c.items, +st.custom || 0);
    const remaining = c.items.filter((i) => i.status !== "graded");
    return '<div class="grid g4">' +
      '<div class="stat"><div class="v">' + (s.current === null ? "–" : fmt(s.current, 1) + "%") + '</div><div class="l">current grade (graded work only)' + (s.current !== null ? " · " + letterFor(s.current, scale).letter : "") + "</div></div>" +
      '<div class="stat"><div class="v">' + fmt(s.asShown, 1) + '%</div><div class="l">what the grades page shows (ungraded = 0)</div></div>' +
      '<div class="stat"><div class="v">' + fmt(s.earned, 2) + " / " + fmt(s.totalWeight, 0) + '</div><div class="l">weighted points earned so far</div></div>' +
      '<div class="stat"><div class="v">' + fmt(s.maxPossible, 1) + '%</div><div class="l">maximum still possible</div></div></div>' +
      (Math.abs(s.totalWeight - 100) > 0.5 ? '<div class="note warn">Item weights add up to ' + fmt(s.totalWeight, 2) + "%, not 100%. Check them against your grades page.</div>" : "") +
      '<h3>What do I need?</h3><div class="row"><div style="flex:0 1 200px"><label for="ctarget">Custom target %</label><input id="ctarget" type="number" min="0" max="100" value="' + esc(st.custom) + '"></div><div>' + (custom ? badge(custom) + (custom.status === "possible" ? " average on the remaining " + fmt(s.remainingWeight, 2) + "% of the course" : "") : "") + "</div></div>" +
      '<div class="table-wrap"><table><thead><tr><th>Grade</th><th>Min %</th><th>Average needed on remaining work</th></tr></thead><tbody>' + tt.map((r) => "<tr><td><b>" + r.letter + "</b></td><td>" + r.min + "</td><td>" + badge(r) + "</td></tr>").join("") + "</tbody></table></div>" +
      (remaining.length && custom && custom.status === "possible" ? "<h3>Breakdown for " + esc(st.custom) + '%</h3><p class="small">Score at least <b>' + fmtUp(custom.need, 1) + "%</b> on each remaining item:</p><ul class=small>" + remaining.map((i) => "<li>" + esc(i.name) + " — ≥ " + fmtUp(custom.need, 1) + "% (" + fmt((i.weight * custom.need) / 100, 2) + " of " + fmt(i.weight, 2) + " weighted points)" + (i.status === "pending" ? ' <span class="badge warn">submitted, awaiting grade</span>' : "") + "</li>").join("") + "</ul>" : "") +
      '<p class="small muted">Letter minimums from the official UoPeople grading scale (A ≥ 93, A− ≥ 90, B+ ≥ 88 …). A pass in most courses is a D− (60%); some courses need more, check your syllabus.</p>' + sourceNote(D.grading);
  }

  function draw() {
    const c = cur();
    el.innerHTML =
      '<div class="card no-print"><div class="row" style="align-items:center"><div><label for="csel">Course</label><select id="csel">' + st.courses.map((x) => '<option value="' + x.id + '"' + (x.id === c.id ? " selected" : "") + ">" + esc(x.name) + "</option>").join("") + '</select></div><div style="flex:0 0 auto" class="inline"><button class="btn" id="addCourse">+ Course</button><button class="btn" id="delCourse">Delete</button></div></div>' +
      '<div class="row"><div><label for="cname">Course name</label><input id="cname" value="' + esc(c.name) + '"></div><div style="flex:0 1 110px"><label for="ccred">Credits</label><input id="ccred" type="number" min="1" value="' + c.credits + '"></div><div style="flex:0 1 140px"><label for="cweek">Current unit (1–9)</label><input id="cweek" type="number" min="1" max="9" value="' + c.week + '"></div></div>' +
      '<p class="small muted">The starting items are an <b>example structure with made-up weights</b>. Weights differ by course: edit them to match your syllabus or paste your grades page below.</p></div>' +
      '<div class="card"><div class="sect" style="margin:0 0 12px"><h2>Results</h2><button class="btn small no-print" id="printSum" type="button">' + icon("printer", { size: 16 }) + ' Print or save summary</button></div><p class="print-only"><b>Grade summary: ' + esc(c.name) + "</b> · " + esc(new Date().toLocaleDateString()) + " · made with Termwise (unofficial)</p>" + results(c) + "</div>" +
      '<div class="card"><h2>Items</h2><div class="table-wrap"><table><thead><tr><th>Item</th><th style="width:90px">Weight %</th><th style="width:150px">Status</th><th style="width:100px">Score %</th><th><span class="sr-only">Remove</span></th></tr></thead><tbody>' +
      c.items.map((it, i) => '<tr><td><input aria-label="Item name" data-i="' + i + '" data-f="name" value="' + esc(it.name) + '"></td><td><input aria-label="Weight" type="number" step="0.01" min="0" data-i="' + i + '" data-f="weight" value="' + it.weight + '"></td><td><select aria-label="Status" data-i="' + i + '" data-f="status"><option value="graded"' + (it.status === "graded" ? " selected" : "") + '>Graded</option><option value="pending"' + (it.status === "pending" ? " selected" : "") + '>Submitted</option><option value="future"' + (it.status === "future" ? " selected" : "") + '>Not yet due</option></select></td><td><input aria-label="Score percent" type="number" step="0.1" min="0" max="100" data-i="' + i + '" data-f="score" value="' + (it.score ?? "") + '"' + (it.status === "graded" ? "" : " disabled") + '></td><td><button class="btn small" data-rm="' + i + '" aria-label="Remove item">✕</button></td></tr>').join("") +
      '</tbody></table></div><div class="inline" style="margin-top:10px;flex-wrap:wrap"><button class="btn" id="addItem">+ Item</button><button class="btn" id="example">Reset to example</button></div></div>' +
      '<div class="card no-print"><h2>Paste your grades page</h2><p class="small muted">Open Grades in your course, select the table, copy, and paste here. Lines like <span class="mono">Discussion Forum Unit 1 … 94 / 100 6.27 / 6.67</span> become items. Items showing 0 are treated as not yet graded (change them if you really got 0). Nothing leaves your device.</p><textarea id="paste" placeholder="Paste grades here"></textarea><button class="btn primary" id="parse" style="margin-top:8px">Import items</button></div>';
  }

  draw();
  el.addEventListener("change", (e) => {
    const t = e.target, c = cur();
    if (t.id === "csel") st.active = t.value;
    else if (t.id === "cname") c.name = t.value || "Course";
    else if (t.id === "ccred") c.credits = Math.max(1, +t.value || 3);
    else if (t.id === "cweek") c.week = Math.min(9, Math.max(1, +t.value || 1));
    else if (t.id === "ctarget") st.custom = t.value;
    else if (t.dataset.f) {
      const it = c.items[+t.dataset.i];
      if (t.dataset.f === "weight") it.weight = +t.value || 0;
      else if (t.dataset.f === "score") it.score = t.value === "" ? null : Math.min(100, Math.max(0, +t.value));
      else it[t.dataset.f] = t.value;
    } else return;
    save(); draw();
  });
  el.addEventListener("click", (e) => { if (e.target.closest("#printSum")) { window.print(); return; }
    const c = cur(), t = e.target;
    if (t.id === "addCourse") { const n = newCourse(st.courses.length + 1); st.courses.push(n); st.active = n.id; }
    else if (t.id === "delCourse") { if (st.courses.length === 1 || !confirm("Delete " + c.name + "?")) return; st.courses = st.courses.filter((x) => x !== c); st.active = st.courses[0].id; }
    else if (t.id === "addItem") c.items.push({ name: "New item", category: "", weight: 0, status: "future", score: null });
    else if (t.id === "example") { if (!confirm("Replace items with the example structure?")) return; c.items = exampleItems(); }
    else if (t.dataset.rm !== undefined) c.items.splice(+t.dataset.rm, 1);
    else if (t.id === "parse") { const items = parseGradesText(el.querySelector("#paste").value); if (!items.length) { toast("No grade lines found"); return; } c.items = items; toast("Imported " + items.length + " items"); }
    else return;
    save(); draw();
  });
}
