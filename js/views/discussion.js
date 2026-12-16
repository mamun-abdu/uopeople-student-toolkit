import { store } from "../store.js";
import { esc, copy } from "../ui.js";
import { analyzePost, REPLY_STARTERS, fillStarter } from "../lib/discussion.js";

const SAMPLE = "Routines help online learners stay on track (Lee & Park, 2021). Smith and Jones (2019) found that weekly deadlines improve completion. Garcia (2022) disagrees.\n\nReferences\n\nLee, C., & Park, D. (2021). Routines for online learners. Learning Press.\nSmith, A., & Jones, B. (2019). Deadlines and completion in online courses. Journal of Distance Education, 4(2), 10–20.";

export async function render(el) {
  const st = store.get("discussion", { text: "", target: 250, peer: "", topic: "" });
  const save = () => store.set("discussion", st);
  const badge = (ok, yes, no) => '<span class="badge ' + (ok ? "ok" : "warn") + '">' + (ok ? yes : no) + "</span>";
  el.innerHTML =
    '<div class="card"><div class="row" style="align-items:flex-end"><div style="flex:0 1 200px"><label for="dTgt">Target words</label><input id="dTgt" type="number" min="0" value="' + esc(st.target) + '"></div><div class="inline" style="flex:0 0 auto"><button class="btn small" id="dSample">Try a sample</button></div></div>' +
    '<label for="dTxt">Your discussion post (include the References list at the end)</label><textarea id="dTxt" style="min-height:240px" placeholder="Paste your post here, with its references below a \'References\' heading">' + esc(st.text) + "</textarea>" +
    '<p class="small muted">Word targets and citation rules differ by course; check your syllabus and the discussion instructions.</p><div id="dRes"></div></div>' +
    '<div class="card"><h2>Reply starters</h2><p class="small muted">Openings for replying to classmates. Add the starter, then write the rest in your own words.</p>' +
    '<div class="row"><div><label for="rPeer">Classmate\'s name (optional)</label><input id="rPeer" value="' + esc(st.peer) + '"></div><div><label for="rTopic">Topic they raised (optional)</label><input id="rTopic" value="' + esc(st.topic) + '"></div></div>' +
    '<div id="starters" style="margin-top:10px">' + REPLY_STARTERS.map(([k], i) => '<div class="issue"><span class="badge brand">' + esc(k) + '</span><div style="flex:1"><p data-starter="' + i + '"></p></div><button class="btn small" data-copy="' + i + '">Copy</button></div>').join("") + "</div></div>";
  const run = () => {
    st.text = el.querySelector("#dTxt").value; st.target = +el.querySelector("#dTgt").value || 0; save();
    const a = analyzePost(st.text, st.target);
    const pct = a.target ? Math.min(100, (a.words / a.target) * 100) : 0;
    const li = (arr) => '<ul class="small" style="margin:4px 0 0">' + arr.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>";
    el.querySelector("#dRes").innerHTML = !st.text.trim() ? '<p class="muted">Paste your post to see the checks.</p>' :
      '<div class="progress" style="margin-top:6px"><span style="width:' + pct + '%"></span></div>' +
      '<p>' + (a.target ? (a.reached ? "<b>Target reached</b> (" + a.words + " / " + a.target + " words)" : "<b>" + a.toGo + " words to go</b> (" + a.words + " / " + a.target + ")") : "<b>" + a.words + " words</b>") + ' <span class="small muted">not counting the references</span></p>' +
      '<div class="issue"><div>' + badge(a.hasCitations, "Found", "None found") + '</div><div><p>In-text citations: ' + a.citations + (a.hasCitations ? "" : ". Cite sources as (Author, year) or Author (year).") + "</p></div></div>" +
      '<div class="issue"><div>' + badge(a.hasRefsHeading && a.references > 0, "Found", "Missing") + '</div><div><p>References list: ' + (a.hasRefsHeading ? a.references + " entr" + (a.references === 1 ? "y" : "ies") : "no \'References\' heading found") + "</p></div></div>" +
      (a.citations || a.references ? '<div class="issue"><div>' + badge(a.allMatch, "Match", "Check") + '</div><div><p>Citations and references ' + (a.allMatch ? "match both ways." : "to review:") + "</p>" +
        (a.unmatchedCitations.length ? '<p class="small">Cited but not in the reference list:</p>' + li(a.unmatchedCitations) : "") +
        (a.uncitedRefs.length ? '<p class="small">In the reference list but not cited:</p>' + li(a.uncitedRefs) : "") +
        (!a.allMatch && !a.unmatchedCitations.length && !a.uncitedRefs.length ? '<p class="small">Add ' + (a.citations ? "a reference list" : "in-text citations") + " to compare them.</p>" : "") +
        '</div></div>' : "") +
      '<p class="small muted">For APA style details (et al., &, order, DOIs), use the <a href="#/check">APA Checker</a>.</p>';
  };
  const starters = () => {
    st.peer = el.querySelector("#rPeer").value; st.topic = el.querySelector("#rTopic").value; save();
    el.querySelectorAll("[data-starter]").forEach((p) => { p.textContent = fillStarter(REPLY_STARTERS[+p.dataset.starter][1], { peer: st.peer, topic: st.topic }); });
  };
  el.addEventListener("input", (e) => { if (e.target.id === "dTxt" || e.target.id === "dTgt") run(); else if (/^r(Peer|Topic)$/.test(e.target.id)) starters(); });
  el.addEventListener("click", (e) => {
    if (e.target.id === "dSample") { el.querySelector("#dTxt").value = SAMPLE; run(); }
    const c = e.target.closest("[data-copy]");
    if (c) copy(el.querySelector('[data-starter="' + c.dataset.copy + '"]').textContent);
  });
  run(); starters();
}
