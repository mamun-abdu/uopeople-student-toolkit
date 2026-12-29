import { store } from "../store.js";
import { esc, plural, checklist } from "../ui.js";
import { checkApa } from "../lib/apa.js";
import { splitPost, countWords, analyzePost, textStats } from "../lib/discussion.js";

const SAMPLE_BODY = "Online learners benefit from routines (Lee & Park, 2021). Smith and Jones (2019) found that \"weekly deadlines improve completion rates\" (Smith & Jones, 2019). Brown, Diaz, and Chen (2020) disagree.";
const SAMPLE_REFS = "Smith, A., & Jones, B. (2019). Deadlines And Completion In Online Courses. Journal of Distance Education, 4(2), 10–20. https://doi.org/10.0000/example\nLee, C., & Park, D. (2021). Routines for online learners. Learning Press.\nBrown, E., Diaz, F., & Chen, G. (2020). Self-regulation online. Online Learning, 24(1), 1–15. https://doi.org/10.0000/example2";

const LEVEL = { error: ["err", "Fix"], warn: ["warn", "Check"], info: ["brand", "Note"] };
const ORDER = { error: 0, warn: 1, info: 2 };
const BEFORE = ["Every part of the prompt is answered", "I checked the draft against the rubric", "Direct quotes have quotation marks and a page or paragraph number", "The file type and name match the instructions", "I opened the uploaded file and it looks right"];
const POST = ["My first sentence answers the question", "I used and cited this unit's reading", "Each paragraph covers one idea", "The post ends with something classmates can respond to", "My replies mention a specific point and add something new"];
const PEER = ["I read the instructions and rubric first", "I read the whole submission before scoring", "Each rubric score matches my comments", "I named one thing that works and one specific improvement", "My comments stay respectful"];

/** v5 kept drafts in three tools. Bring over whichever still holds text. */
function earlierDrafts() {
  const d = store.get("discussion", {}), w = store.get("words", {}), r = store.get("reply", {});
  return [["Discussion helper", d?.text, d?.target], ["Word counter", w?.text, w?.target], ["Discussion checklist", r?.text, r?.target?.[r?.mode] ?? r?.target]].filter((x) => typeof x[1] === "string" && x[1].trim()).map(([l, t, n]) => [l, t, +n > 0 ? +n : 0]);
}

export async function render(el, arg) {
  const st = { body: "", refs: "", target: 0, ...store.get("check", {}) };
  let older = earlierDrafts();
  if (!st.body && !st.refs && older.length && !st.adopted) { [, st.body, st.target = 0] = older[0]; st.adopted = true; store.set("check", st); }
  older = older.filter((o) => o[1] !== st.body);
  el.innerHTML =
    (older.length ? '<p class="small" id="older">Drafts saved in the old tools: ' + older.map((o, i) => '<button class="linkbtn" data-old="' + i + '">' + o[0] + "</button>").join(", ") + "</p>" : "") +
    '<div class="split"><div><div class="field"><label for="body">Your draft</label><textarea id="body" rows="14" placeholder="Paste a discussion post or assignment. You can include the references under a References heading.">' + esc(st.body) + "</textarea></div>" +
    '<div class="row"><div style="flex:0 0 150px"><label for="tgt">Minimum words</label><input id="tgt" type="number" inputmode="numeric" min="0" placeholder="Optional" value="' + esc(st.target || "") + '"></div><div class="inline"><button class="btn" id="sample">Try an example</button><button class="btn ghost" id="clr">Clear</button></div></div>' +
    '<div class="field gap" id="refField"><label for="refs">References, one per line</label><textarea id="refs" rows="6">' + esc(st.refs) + "</textarea></div></div>" +
    '<section class="result" id="res"></section></div>';
  const q = (s) => el.querySelector(s);
  el.append(checklist(store, "draft", "Before you submit", BEFORE, arg === "checklist"), checklist(store, "forum", "Discussion posts and replies", POST), checklist(store, "review", "Giving a peer assessment", PEER));
  const run = () => {
    st.body = q("#body").value; st.refs = q("#refs").value; st.target = Math.max(0, Math.round(+q("#tgt").value || 0));
    store.set("check", st);
    const sp = splitPost(st.body);
    const refs = sp.hasRefsHeading ? sp.heading + "\n" + sp.refs : st.refs;
    q("#refField").hidden = sp.hasRefsHeading;
    if (!st.body.trim() && !st.refs.trim()) { q("#res").innerHTML = '<p class="muted">Your word count and any citation problems will show up here. References aren\'t counted as words.</p>'; return; }
    const ts = textStats(sp.body), words = countWords(sp.body), togo = Math.max(0, st.target - words);
    const a = analyzePost(sp.body + "\n\nReferences\n" + (sp.hasRefsHeading ? sp.refs : st.refs));
    const issues = checkApa(sp.body, refs).sort((x, y) => ORDER[x.level] - ORDER[y.level]);
    const n = issues.filter((i) => i.level !== "info").length;
    q("#res").innerHTML = '<div class="grid g3 stats">' + [[words, words === 1 ? "Word" : "Words"], [a.citations, "Citations"], [a.references, "References"]].map(([v, l]) => '<div class="stat"><div class="v">' + v + '</div><div class="l">' + l + "</div></div>").join("") + '</div><p class="small muted">' + plural(ts.chars, "character") + ", " + plural(ts.sentences, "sentence") + ", " + plural(ts.paragraphs, "paragraph") + "</p>" +
      (st.target ? '<div class="progress"><span style="width:' + Math.min(100, (words / st.target) * 100) + '%"></span></div><p>' + (togo ? togo + " more to reach " + st.target : "You've reached " + st.target + " words") + "</p>" : "") +
      '<h3>' + (n ? n + (n === 1 ? " thing" : " things") + " to look at" : a.citations || a.references ? "No problems found" : "No citations found") + "</h3>" +
      (!a.citations && !a.references ? '<p class="small muted">Citations look like (Smith, 2020) or Smith (2020).</p>' : "") +
      issues.map((i) => '<div class="issue"><span class="badge ' + LEVEL[i.level][0] + '">' + LEVEL[i.level][1] + "</span><div><p>" + esc(i.message) + "</p>" + (i.fix ? '<p class="fix">' + esc(i.fix) + "</p>" : "") + (/alphabetical/.test(i.message) ? '<p class="fix"><a href="#/refs" data-sort>Sort these references</a></p>' : "") + "</div></div>").join("") +
      '<p class="small muted">This catches common APA 7 mistakes, not all of them.</p>';
  };
  const fill = (body, refs, target = st.target) => { q("#body").value = body; q("#refs").value = refs; q("#tgt").value = target || ""; run(); };
  const free = () => !(st.body.trim() || st.refs.trim()) || confirm("Replace your current draft?");
  el.addEventListener("input", (e) => { run(); });
  el.addEventListener("click", (e) => {
    const t = e.target;
    if (t.id === "sample" && free()) fill(SAMPLE_BODY + "\n\nReferences\n" + SAMPLE_REFS, "", 250);
    else if (t.id === "clr" && (!(st.body.trim() || st.refs.trim()) || confirm("Clear this draft?"))) fill("", "");
    else if (t.dataset.old && free()) { const o = older[+t.dataset.old]; fill(o[1], "", o[2] || 0); }
    else if (t.hasAttribute("data-sort")) { const sp = splitPost(st.body); store.set("refs:fmt", (sp.hasRefsHeading ? sp.refs : st.refs).trim()); }
  });
  run();
}
