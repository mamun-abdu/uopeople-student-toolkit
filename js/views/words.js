import { store } from "../store.js";
import { esc } from "../ui.js";

export function stats(text) {
  const t = String(text || "");
  const words = (t.match(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu) || []).length;
  const sentences = (t.match(/[^.!?]+[.!?]+/g) || []).length;
  const paragraphs = t.split(/\n\s*\n/).filter((p) => p.trim()).length;
  return { words, chars: t.length, charsNoSpace: t.replace(/\s/g, "").length, sentences, paragraphs, minutes: Math.max(1, Math.round(words / 200)) };
}

export async function render(el) {
  const st = store.get("words", { text: "", target: 500, excludeRefs: true });
  el.innerHTML = '<div class="card"><div class="row"><div style="flex:0 1 200px"><label for="tgt">Target words</label><input id="tgt" type="number" min="0" value="' + esc(st.target) + '"></div><div><label class="inline" style="font-weight:400"><input type="checkbox" id="ex"' + (st.excludeRefs ? " checked" : "") + '> Don\'t count the "References" section</label></div></div>' +
    '<textarea id="txt" style="min-height:280px" placeholder="Write or paste your post here">' + esc(st.text) + '</textarea><div class="progress" style="margin-top:10px"><span id="bar"></span></div><p id="msg" class="small"></p><div class="grid g4" id="st"></div><p class="small muted">Word targets vary by course and assignment; check the instructions in your syllabus.</p></div>';
  const run = () => {
    st.text = el.querySelector("#txt").value; st.target = +el.querySelector("#tgt").value || 0; st.excludeRefs = el.querySelector("#ex").checked; store.set("words", st);
    const body = st.excludeRefs ? st.text.split(/\n\s*references\s*\n/i)[0] : st.text;
    const s = stats(body);
    const pct = st.target ? Math.min(100, (s.words / st.target) * 100) : 0;
    el.querySelector("#bar").style.width = pct + "%";
    el.querySelector("#msg").textContent = st.target ? (s.words >= st.target ? "Target reached (" + s.words + " / " + st.target + ")" : st.target - s.words + " words to go") : "";
    el.querySelector("#st").innerHTML = [["Words", s.words], ["Characters", s.chars], ["Sentences", s.sentences], ["Paragraphs", s.paragraphs]].map(([l, v]) => '<div class="stat"><div class="v">' + v + '</div><div class="l">' + l + "</div></div>").join("");
  };
  el.addEventListener("input", run); el.addEventListener("change", run); run();
}
