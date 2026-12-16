import { store } from "../store.js";
import { esc } from "../ui.js";
import { icon } from "../icons.js";
import { parseCitations } from "../lib/apa.js";

const MODES = {
  post: { label: "Initial post", target: 300, items: [
    ["Answers every part of the question, in the order it was asked", null],
    ["Opens with your main point instead of restating the prompt", null],
    ["Uses this unit's reading and cites it in the text", "cites"],
    ["Ends with a reference list in APA 7", "refs"],
    ["Quotes are short, in quotation marks, with a page or paragraph number", "quotes"],
    ["Meets the word count in the instructions", "words"],
    ["Split into short paragraphs (one idea each)", "paras"],
    ["Ends with a question or an angle classmates can respond to", "question"],
    ["Proofread once out loud", null]] },
  reply: { label: "Reply to a classmate", target: 100, items: [
    ["Greets the classmate by name", null],
    ["Acknowledge: names one specific thing they said", null],
    ["Add: brings something new (an example, a source, a different view), not just “I agree”", null],
    ["Cites any source you bring in", "cites"],
    ["Ask: ends with a genuine question to keep the thread going", "question"],
    ["Respectful even where you disagree", null],
    ["Meets the length your syllabus asks for replies", "words"]] },
};

export async function render(el) {
  const st = { mode: "post", text: "", target: { post: 300, reply: 100 }, manual: {}, ...store.get("reply", {}) };
  const save = () => store.set("reply", st);
  function signals() {
    const t = st.text.trim();
    const refsAt = t.search(/^\s*references?\s*$/im);
    const body = refsAt >= 0 ? t.slice(0, refsAt) : t;
    const words = (body.match(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu) || []).length;
    const quotes = [...body.matchAll(/[“"]([^”"]{25,})[”"]\s*(\([^)]*\))?/g)];
    return {
      words, has: !!t,
      cites: parseCitations(body).length > 0,
      refs: refsAt >= 0 && t.slice(refsAt).split("\n").filter((l) => l.trim()).length > 1,
      quotes: quotes.every((q) => q[2] && /(p|pp|para)\.\s*\d|\d+:\d\d/.test(q[2])),
      paras: body.split(/\n\s*\n/).filter((p) => p.trim()).length >= (st.mode === "post" ? 2 : 1),
      question: /\?\s*$/.test(body.trim().split(/\n/).filter(Boolean).slice(-2).join(" ")) || /\?[^?]{0,140}$/.test(body.trim()),
      wordsOk: words >= (+st.target[st.mode] || 0),
    };
  }
  function list() {
    const s = signals(), m = MODES[st.mode];
    const done = m.items.filter(([, k], i) => (k && s.has ? (k === "words" ? s.wordsOk : s[k]) : st.manual[st.mode + i])).length;
    return '<div class="sect" style="margin:0 0 8px"><h2>' + esc(m.label) + ' checklist</h2><span class="badge ' + (done === m.items.length ? "ok" : "") + '">' + done + " / " + m.items.length + "</span></div>" +
      m.items.map(([txt, k], i) => {
        if (k && s.has) {
          const ok = k === "words" ? s.wordsOk : s[k];
          return '<div class="check"><span aria-hidden="true" style="color:var(--' + (ok ? "ok" : "warn") + ')">' + icon(ok ? "circle-check" : "circle-alert", { size: 20 }) + "</span><span>" + esc(txt) + ' <span class="small muted">· ' + (k === "words" ? s.words + " words (excluding references)" : ok ? "spotted in your draft" : "not spotted yet") + "</span></span></div>";
        }
        const c = !!st.manual[st.mode + i];
        return '<label class="check' + (c ? " done" : "") + '"><input type="checkbox" data-m="' + st.mode + i + '"' + (c ? " checked" : "") + "><span>" + esc(txt) + "</span></label>";
      }).join("");
  }
  function draw() {
    el.innerHTML = '<div class="note">' + icon("shield-check", { size: 16 }) + " This checklist never writes or rewrites anything. It only checks structure, so your post stays your own work. Your draft stays on this device.</div>" +
      '<div class="grid g2"><div class="card"><div class="field"><div class="seg" role="group" aria-label="Type of post">' + Object.entries(MODES).map(([k, v]) => '<button type="button" data-mode="' + k + '" aria-pressed="' + (st.mode === k) + '">' + v.label + "</button>").join("") + "</div></div>" +
      '<div class="field"><label for="tg">Word target <span class="hint">check your instructions</span></label><input id="tg" type="number" min="0" step="10" value="' + esc(st.target[st.mode]) + '" style="max-width:140px"></div>' +
      '<label for="tx">Your draft <span class="hint">optional: paste it to auto-check the items with a marker</span></label><textarea id="tx" style="min-height:280px" placeholder="Paste your draft here, including the References section">' + esc(st.text) + "</textarea></div>" +
      '<div class="card" id="cl">' + list() + "</div></div>";
  }
  draw();
  el.addEventListener("input", (e) => {
    if (e.target.id === "tx") { st.text = e.target.value; save(); el.querySelector("#cl").innerHTML = list(); }
    if (e.target.id === "tg") { st.target[st.mode] = e.target.value; save(); el.querySelector("#cl").innerHTML = list(); }
  });
  el.addEventListener("change", (e) => { const k = e.target.dataset.m; if (k) { st.manual[k] = e.target.checked; save(); el.querySelector("#cl").innerHTML = list(); } });
  el.addEventListener("click", (e) => { const b = e.target.closest("[data-mode]"); if (b) { st.mode = b.dataset.mode; save(); draw(); } });
}
