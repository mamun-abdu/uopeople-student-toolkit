import { store } from "../store.js";
import { esc } from "../ui.js";
import { checkApa } from "../lib/apa.js";

const SAMPLE_BODY = "Online learners benefit from routines (Lee & Park, 2021). Smith and Jones (2019) found that \"weekly deadlines improve completion rates\" (Smith & Jones, 2019). Brown, Diaz, and Chen (2020) disagree.";
const SAMPLE_REFS = "Smith, A., & Jones, B. (2019). Deadlines And Completion In Online Courses. Journal of Distance Education, 4(2), 10–20. https://doi.org/10.0000/example\nLee, C., & Park, D. (2021). Routines for online learners. Learning Press.\nBrown, E., Diaz, F., & Chen, G. (2020). Self-regulation online. Online Learning, 24(1), 1–15. https://doi.org/10.0000/example2";

export async function render(el) {
  const st = store.get("check", { body: "", refs: "" });
  el.innerHTML =
    '<div class="note">Rule-based checks for common APA 7 mistakes. They are hints, not a guarantee: the tool never rewrites your work. <button class="btn small" id="sample">Try a sample</button></div>' +
    '<div class="grid g2"><div class="card"><label for="body">Your text (discussion post or assignment)</label><textarea id="body" style="min-height:220px">' + esc(st.body) + '</textarea></div>' +
    '<div class="card"><label for="refs">Reference list (one reference per line)</label><textarea id="refs" style="min-height:220px">' + esc(st.refs) + "</textarea></div></div>" +
    '<div class="card"><h2>Results <span id="count" class="badge"></span></h2><div id="res"></div></div>';
  const run = () => {
    st.body = el.querySelector("#body").value; st.refs = el.querySelector("#refs").value; store.set("check", st);
    const issues = checkApa(st.body, st.refs);
    const icon = { error: '<span class="badge err">Fix</span>', warn: '<span class="badge warn">Check</span>', info: '<span class="badge brand">Tip</span>' };
    const order = { error: 0, warn: 1, info: 2 };
    issues.sort((a, b) => order[a.level] - order[b.level]);
    const n = issues.filter((i) => i.level !== "info").length;
    const empty = !st.body.trim() && !st.refs.trim();
    el.querySelector("#count").textContent = empty ? "" : n ? n + " to review" : "no problems found";
    el.querySelector("#count").hidden = empty;
    el.querySelector("#count").className = "badge " + (n ? "warn" : "ok");
    el.querySelector("#res").innerHTML = (!st.body.trim() && !st.refs.trim()) ? '<p class="muted">Paste your text and references to start.</p>' : issues.map((i) => '<div class="issue">' + icon[i.level] + "<div><p>" + esc(i.message) + "</p>" + (i.fix ? '<p class="fix">' + esc(i.fix) + "</p>" : "") + "</div></div>").join("");
  };
  el.addEventListener("input", run);
  el.querySelector("#sample").addEventListener("click", () => { el.querySelector("#body").value = SAMPLE_BODY; el.querySelector("#refs").value = SAMPLE_REFS; run(); });
  run();
}
