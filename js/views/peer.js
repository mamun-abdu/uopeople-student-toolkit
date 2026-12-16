import { store } from "../store.js";
import { esc, copy } from "../ui.js";
import { EXAMPLE_RUBRIC, rubricTotals, draftFeedback, band } from "../lib/peer.js";

const fresh = () => ({ peer: "", rows: EXAMPLE_RUBRIC.map((r) => ({ ...r, score: "", note: "" })), feedback: "", edited: false });

export async function render(el) {
  const st = store.get("peer", fresh());
  const save = () => store.set("peer", st);
  function draw() {
    const t = rubricTotals(st.rows);
    el.innerHTML =
      '<div class="note">Enter the rubric from your course instructions. The example rubric below is generic, not an official UoPeople rubric. Everything stays on this device.</div>' +
      '<div class="card"><div class="row" style="align-items:flex-end"><div style="flex:0 1 260px"><label for="peerName">Peer\'s name (optional)</label><input id="peerName" value="' + esc(st.peer) + '" placeholder="e.g. Alex"></div>' +
      '<div class="inline" style="flex:0 0 auto"><button class="btn small" id="exRubric">Example rubric</button><button class="btn small" id="clearScores">Clear scores</button></div></div>' +
      '<div class="table-wrap" style="margin-top:12px"><table><thead><tr><th>Criterion</th><th style="width:90px">Points</th><th style="width:90px">Score</th><th>Note (optional)</th><th></th></tr></thead><tbody>' +
      st.rows.map((r, i) => { const b = band(r.score, r.max); return '<tr><td><input aria-label="Criterion ' + (i + 1) + '" data-i="' + i + '" data-f="name" value="' + esc(r.name) + '">' + (b ? '<div class="small muted">' + ({ strong: "Strong", good: "Good", partial: "Partly developed", weak: "Needs development" })[b] + "</div>" : "") + '</td><td><input aria-label="Points for criterion ' + (i + 1) + '" type="number" min="0" step="0.5" data-i="' + i + '" data-f="max" value="' + esc(r.max) + '"></td><td><input aria-label="Score for criterion ' + (i + 1) + '" type="number" min="0" step="0.5" data-i="' + i + '" data-f="score" value="' + esc(r.score) + '"></td><td><input aria-label="Note for criterion ' + (i + 1) + '" data-i="' + i + '" data-f="note" value="' + esc(r.note) + '" placeholder="Something specific you noticed"></td><td><button class="btn small" data-rm="' + i + '" aria-label="Remove criterion ' + (i + 1) + '">✕</button></td></tr>'; }).join("") +
      '</tbody></table></div><div class="inline" style="margin-top:10px"><button class="btn small" id="addRow">Add criterion</button></div></div>' +
      '<div class="card"><h2>Result</h2><div class="grid g4"><div class="stat"><div class="v" id="tot">' + t.total + " / " + t.max + '</div><div class="l">Total points</div></div><div class="stat"><div class="v" id="pct">' + (t.pct === null ? "–" : t.pct + "%") + '</div><div class="l">Percentage</div></div></div>' +
      '<div class="progress" style="margin-top:10px"><span id="bar" style="width:' + (t.pct || 0) + '%"></span></div><p class="small muted" id="sc">' + t.scored + " of " + t.count + " criteria scored</p></div>" +
      '<div class="card"><h2>Feedback draft</h2><p class="small muted">Built from your scores and notes. Edit it freely before you post it; it is a starting point, not a grade decision.</p><label class="sr-only" for="fb">Feedback</label><textarea id="fb" style="min-height:220px">' + esc(st.feedback) + '</textarea>' +
      '<div class="inline" style="margin-top:10px"><button class="btn primary" id="copyFb">Copy feedback</button><button class="btn" id="rebuild">Rebuild from scores</button></div></div>';
  }
  function refresh() {
    const t = rubricTotals(st.rows);
    if (!st.edited) st.feedback = draftFeedback(st.rows, st.peer);
    save();
    el.querySelector("#tot").textContent = t.total + " / " + t.max;
    el.querySelector("#pct").textContent = t.pct === null ? "–" : t.pct + "%";
    el.querySelector("#bar").style.width = (t.pct || 0) + "%";
    el.querySelector("#sc").textContent = t.scored + " of " + t.count + " criteria scored";
    if (!st.edited) el.querySelector("#fb").value = st.feedback;
  }
  if (!st.edited) st.feedback = draftFeedback(st.rows, st.peer);
  draw();
  el.addEventListener("input", (e) => {
    const d = e.target.dataset;
    if (d.f) { st.rows[+d.i][d.f] = e.target.value; refresh(); }
    else if (e.target.id === "peerName") { st.peer = e.target.value; refresh(); }
    else if (e.target.id === "fb") { st.feedback = e.target.value; st.edited = true; save(); }
  });
  el.addEventListener("change", (e) => { if (e.target.dataset.f || e.target.id === "peerName") draw(); });
  el.addEventListener("click", (e) => {
    const rm = e.target.closest("[data-rm]");
    if (rm) { st.rows.splice(+rm.dataset.rm, 1); save(); refresh(); draw(); }
    else if (e.target.id === "addRow") { st.rows.push({ name: "", max: 10, score: "", note: "" }); save(); draw(); }
    else if (e.target.id === "exRubric") { st.rows = fresh().rows; st.edited = false; save(); refresh(); draw(); }
    else if (e.target.id === "clearScores") { st.rows.forEach((r) => { r.score = ""; r.note = ""; }); st.edited = false; save(); refresh(); draw(); }
    else if (e.target.id === "rebuild") { st.edited = false; refresh(); }
    else if (e.target.id === "copyFb") copy(el.querySelector("#fb").value);
  });
}
