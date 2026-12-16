import { store } from "../store.js";
import { esc, copy } from "../ui.js";
import { formatReferenceList } from "../lib/apa.js";

export async function render(el) {
  const st = store.get("refs:fmt", "");
  el.innerHTML = '<div class="note">Paste references (one per line). The formatter removes numbering and bullets, fixes "doi:" links to https://doi.org/, drops "Retrieved from" before URLs, removes duplicates and sorts alphabetically. It uses simple heuristics: it does not invent missing details, so review every entry.</div>' +
    '<div class="grid g2"><div class="card"><label for="in">Your references</label><textarea id="in" style="min-height:260px">' + esc(st) + '</textarea></div><div class="card"><h2>Cleaned &amp; sorted <span id="n" class="badge"></span></h2><div id="out" class="output"></div><button class="btn small" id="cp" style="margin-top:8px">Copy</button></div></div>';
  let out = [];
  const run = () => { const v = el.querySelector("#in").value; store.set("refs:fmt", v); out = formatReferenceList(v); el.querySelector("#n").textContent = out.length + " references"; el.querySelector("#out").innerHTML = out.map((r) => '<p class="ref">' + esc(r) + "</p>").join("") || '<span class="muted">Nothing yet</span>'; };
  el.addEventListener("input", run);
  el.querySelector("#cp").addEventListener("click", () => copy(out.join("\n")));
  run();
}
