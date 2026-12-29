import { store } from "../store.js";
import { esc, copy, copyRich, plural } from "../ui.js";
import { formatReferenceList } from "../lib/apa.js";

export async function render(el) {
  el.innerHTML = '<p>Paste a reference list with one entry per line. This sorts it, removes duplicates and numbering, fixes doi: links and drops "Retrieved from". It won\'t add missing details or italics.</p>' +
    '<div class="grid g2"><div class="field"><label for="in">Your references</label><textarea id="in" rows="12">' + esc(store.get("refs:fmt", "")) + '</textarea></div><div><h2 id="n"></h2><div id="out"></div><div class="inline"><button class="btn primary" id="cp">Copy with hanging indent</button><button class="btn" id="cpt">Plain text</button></div></div></div>';
  let out = [];
  const run = () => {
    const v = el.querySelector("#in").value; store.set("refs:fmt", v); out = formatReferenceList(v);
    el.querySelector("#n").textContent = out.length ? plural(out.length, "reference") : "Sorted list";
    el.querySelector("#out").innerHTML = out.map((r) => '<p class="ref">' + esc(r) + "</p>").join("") || '<p class="muted">Nothing to sort yet.</p>';
    el.querySelectorAll("button").forEach((b) => { b.disabled = !out.length; });
  };
  el.addEventListener("input", run);
  el.addEventListener("click", (e) => {
    if (e.target.id === "cp") copyRich(out.map((r) => '<p style="margin:0;padding-left:0.5in;text-indent:-0.5in;line-height:2">' + esc(r) + "</p>").join(""), out.join("\n"));
    if (e.target.id === "cpt") copy(out.join("\n"));
  });
  run();
}
