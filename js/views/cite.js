import { store } from "../store.js";
import { esc, seg, copy, copyRich, toast } from "../ui.js";
import { formatReference, inText, fromCrossref, normalizeDoi } from "../lib/apa.js";

const FIELDS = {
  journal: [["title", "Article title"], ["journal", "Journal name"], ["volume", "Volume"], ["issue", "Issue"], ["pages", "Pages (e.g. 45-67)"], ["article", "Article number (if no pages)"], ["doi", "DOI"], ["url", "URL (if no DOI)"]],
  book: [["title", "Book title"], ["edition", "Edition (e.g. 2)"], ["publisher", "Publisher"], ["doi", "DOI"], ["url", "URL (if no DOI)"]],
  webpage: [["title", "Page title"], ["site", "Website name"], ["url", "URL"], ["retrieved", "Retrieval date (only for pages that change, e.g. March 5, 2025)"]],
  report: [["title", "Report title"], ["number", "Report number (e.g. Report No. 12)"], ["publisher", "Publisher / organisation"], ["doi", "DOI"], ["url", "URL"]],
};
const blank = () => ({ type: "journal", authors: [{ family: "", given: "" }], year: "", month: "", day: "", keepTitleCase: false });

export async function render(el) {
  let d = store.get("cite:draft", blank());
  let list = store.get("refs", []);
  const save = () => { store.set("cite:draft", d); store.set("refs", list); };

  const build = () => {
    const data = { ...d, date: { year: d.year, month: +d.month || 0, day: +d.day || 0 }, authors: d.authors.map((a) => (a.group ? { group: a.group } : a)) };
    return { ref: formatReference(d.type, data), paren: inText(data.authors, d.year), narr: inText(data.authors, d.year, { narrative: true }) };
  };

  function out() {
    const b = build();
    el.querySelector("#out").innerHTML = '<h3>Reference</h3><div class="output ref" id="refOut">' + b.ref.html + '</div><div class="inline" style="margin:8px 0;flex-wrap:wrap"><button class="btn small" data-copy="rich">Copy (with italics)</button><button class="btn small" data-copy="plain">Copy plain text</button><button class="btn small primary" id="addRef">Add to my list</button></div>' +
      '<h3>In-text citations</h3><div class="grid g2"><div><div class="small muted">Parenthetical</div><div class="output mono">' + esc(b.paren) + '</div><button class="btn small" data-copy="paren" style="margin-top:6px">Copy</button></div><div><div class="small muted">Narrative</div><div class="output mono">' + esc(b.narr) + '</div><button class="btn small" data-copy="narr" style="margin-top:6px">Copy</button></div></div><p class="small muted">For quotes add a page: (Author, ' + esc(d.year || "n.d.") + ', p. 12) or para. 4 for web pages.</p>';
  }

  function drawList() {
    const sorted = [...list].sort((a, b) => a.text.localeCompare(b.text));
    el.querySelector("#list").innerHTML = sorted.length ? '<div class="output">' + sorted.map((r) => '<p class="ref">' + r.html + ' <button class="btn small ghost" data-del="' + esc(r.text) + '" aria-label="Remove reference">✕</button></p>').join("") + '</div><div class="inline" style="margin-top:8px;flex-wrap:wrap"><button class="btn small" id="copyAll">Copy list (with italics)</button><button class="btn small" id="clearAll">Clear list</button></div>' : '<p class="muted">No saved references yet.</p>';
  }

  function draw() {
    el.innerHTML =
      '<div class="card"><h2>Look up a DOI</h2><div class="row"><div><label for="doi">DOI or doi.org link</label><input id="doiIn" placeholder="10.1037/0000165-000"></div><div style="flex:0 0 auto"><button class="btn primary" id="lookup">Autofill</button></div></div><p class="small muted">Uses the public Crossref API. Only the DOI is sent; always double-check the result.</p></div>' +
      '<div class="grid g2"><div class="card"><h2>Source details</h2>' + seg("type", [["journal", "Journal"], ["book", "Book"], ["webpage", "Webpage"], ["report", "Report"]], d.type) +
      '<h3>Authors</h3><div id="authors">' + d.authors.map((a, i) => '<div class="row" style="margin-bottom:6px">' + (a.group !== undefined ? '<div><label class="small" for="g' + i + '">Group / organisation</label><input id="g' + i + '" data-a="' + i + '" data-k="group" value="' + esc(a.group) + '"></div>' : '<div><label for="f' + i + '">Last name</label><input id="f' + i + '" data-a="' + i + '" data-k="family" value="' + esc(a.family) + '"></div><div><label for="gv' + i + '">First / middle names</label><input id="gv' + i + '" data-a="' + i + '" data-k="given" value="' + esc(a.given) + '"></div>') + '<div style="flex:0 0 auto"><button class="btn small" data-rma="' + i + '" aria-label="Remove author">✕</button></div></div>').join("") +
      '</div><div class="inline" style="flex-wrap:wrap"><button class="btn small" id="addA">+ Person</button><button class="btn small" id="addG">+ Organisation</button></div>' +
      '<h3>Date</h3><div class="row"><div><label for="year">Year (blank = n.d.)</label><input id="year" data-k="year" inputmode="numeric" value="' + esc(d.year) + '"></div>' + (d.type === "webpage" ? '<div><label for="month">Month (1–12)</label><input id="month" data-k="month" inputmode="numeric" value="' + esc(d.month) + '"></div><div><label for="day">Day</label><input id="day" data-k="day" inputmode="numeric" value="' + esc(d.day) + '"></div>' : "") + "</div>" +
      FIELDS[d.type].map(([k, l]) => '<div class="field"><label for="x' + k + '">' + esc(l) + '</label><input id="x' + k + '" data-k="' + k + '" value="' + esc(d[k] || "") + '"></div>').join("") +
      '<label class="inline" style="font-weight:400"><input type="checkbox" id="keep"' + (d.keepTitleCase ? " checked" : "") + '> Keep title capitalisation exactly as typed</label><p class="small muted">By default titles are put in sentence case. Proper nouns (names, places, brands) must be capitalised by you.</p><button class="btn small" id="clear">Clear form</button></div>' +
      '<div class="card"><h2>Result</h2><div id="out"></div></div></div>' +
      '<div class="card"><h2>My reference list</h2><p class="small muted">Saved on this device, sorted alphabetically. Paste into your document and apply a 0.5" hanging indent.</p><div id="list"></div></div>';
    out(); drawList();
  }
  draw();

  el.addEventListener("input", (e) => {
    const t = e.target;
    if (t.dataset.a !== undefined) d.authors[+t.dataset.a][t.dataset.k] = t.value;
    else if (t.dataset.k) d[t.dataset.k] = t.value;
    else return;
    save(); out();
  });
  el.addEventListener("change", (e) => { if (e.target.id === "keep") { d.keepTitleCase = e.target.checked; save(); out(); } });
  el.addEventListener("click", async (e) => {
    const t = e.target.closest("button"); if (!t) return;
    const b = build();
    if (t.closest("[data-seg]")) { d.type = t.dataset.v; save(); draw(); }
    else if (t.id === "addA") { d.authors.push({ family: "", given: "" }); save(); draw(); }
    else if (t.id === "addG") { d.authors.push({ group: "" }); save(); draw(); }
    else if (t.dataset.rma !== undefined) { d.authors.splice(+t.dataset.rma, 1); if (!d.authors.length) d.authors.push({ family: "", given: "" }); save(); draw(); }
    else if (t.dataset.copy === "rich") copyRich(b.ref.html, b.ref.text);
    else if (t.dataset.copy === "plain") copy(b.ref.text);
    else if (t.dataset.copy === "paren") copy(b.paren);
    else if (t.dataset.copy === "narr") copy(b.narr);
    else if (t.id === "addRef") { if (!list.some((r) => r.text === b.ref.text)) list.push(b.ref); save(); drawList(); toast("Added to your list"); }
    else if (t.dataset.del !== undefined) { list = list.filter((r) => r.text !== t.dataset.del); save(); drawList(); }
    else if (t.id === "copyAll") { const s = [...list].sort((a, c) => a.text.localeCompare(c.text)); copyRich(s.map((r) => '<p style="padding-left:0.5in;text-indent:-0.5in">' + r.html + "</p>").join(""), s.map((r) => r.text).join("\n")); }
    else if (t.id === "clearAll" && confirm("Clear your saved reference list?")) { list = []; save(); drawList(); }
    else if (t.id === "clear") { d = blank(); save(); draw(); }
    else if (t.id === "lookup") {
      const raw = el.querySelector("#doiIn").value.trim();
      const doi = normalizeDoi(raw).replace("https://doi.org/", "");
      if (!/^10\.\S+\/\S+/.test(doi)) { toast("That does not look like a DOI"); return; }
      t.disabled = true; t.textContent = "Looking up…";
      try {
        const r = await fetch("https://api.crossref.org/works/" + encodeURIComponent(doi));
        if (!r.ok) throw new Error("not found");
        const m = fromCrossref((await r.json()).message);
        d = { ...blank(), ...m, authors: m.authors.length ? m.authors : [{ family: "", given: "" }], year: String(m.year || "") };
        save(); draw(); toast("Filled from Crossref. Please check it.");
      } catch { toast("DOI not found (or you are offline)"); t.disabled = false; t.textContent = "Autofill"; }
    }
  });
}
