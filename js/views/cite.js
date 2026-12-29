import { store } from "../store.js";
import { esc, copy, copyRich, toast } from "../ui.js";
import { escapeHtml, formatReference, citation, fromCrossref, normalizeDoi, sortKey, MONTHS } from "../lib/apa.js";

// Saved references may come from a restored backup, so allow only italics.
const safe = (r) => String(r.html || escapeHtml(r.text)).replace(/<(?!\/?i>)/g, "&lt;");

const TYPES = [["journal", "Journal article"], ["book", "Book"], ["chapter", "Chapter in edited book"], ["webpage", "Webpage"], ["report", "Report"], ["video", "Video"], ["slides", "Course slides or notes"]];
const F = {
  journal: [["journal", "Journal name", "Journal of Applied Psychology"], ["volume", "Volume", "12"], ["issue", "Issue", "3"], ["pages", "Pages", "45-67"], ["article", "Article number (only if there are no pages)", "e0213"], ["doi", "DOI", "10.1037/xxxx"], ["url", "URL (only if there is no DOI and it isn't from a library database)", ""]],
  book: [["edition", "Edition (leave blank for 1st)", "2"], ["publisher", "Publisher", "Pearson"], ["doi", "DOI", ""], ["url", "URL (if no DOI)", ""]],
  chapter: [["bookTitle", "Book title", "The psychology of high performance"], ["edition", "Edition (leave blank for 1st)", ""], ["pages", "Chapter pages", "115-129"], ["publisher", "Publisher", "American Psychological Association"], ["doi", "DOI", ""], ["url", "URL (if no DOI)", ""]],
  webpage: [["site", "Website name (skip if it's the same as the group author)", "Mayo Clinic"], ["url", "URL", "https://"], ["retrieved", "Retrieval date (only for pages designed to change, e.g. January 9, 2020)", ""]],
  report: [["number", "Report number (optional)", "NIH Publication No. 15-4999"], ["publisher", "Publisher (skip if it's the same as the group author)", ""], ["doi", "DOI", ""], ["url", "URL", ""]],
  video: [["platform", "Platform", "YouTube"], ["description", "Description in brackets", "Video"], ["url", "URL", "https://www.youtube.com/watch?v="]],
  slides: [["description", "Description in brackets", "PowerPoint slides"], ["site", "Where it's posted", "Brightspace"], ["url", "LMS home or login page", "https://my.uopeople.edu/"]],
};
const DATED = new Set(["webpage", "video", "slides"]);
const blank = () => ({ type: "journal", authors: [{ family: "", given: "" }], year: "", month: "", day: "", inPress: false, title: "", keep: "", keepTitle: false, editorsAsAuthors: false, editors: [{ family: "", given: "" }], loc: "", first: true });

function personRows(list, key, labelOne) {
  return list.map((a, i) => '<div class="row person" style="margin-bottom:8px">' +
    (a.group !== undefined
      ? '<div style="flex:3 1 220px"><label for="' + key + 'g' + i + '">Group name</label><input id="' + key + 'g' + i + '" data-p="' + key + '" data-i="' + i + '" data-k="group" value="' + esc(a.group) + '" placeholder="World Health Organization"></div><div style="flex:1 1 90px"><label for="' + key + 'a' + i + '">Abbreviation <span class="hint">optional</span></label><input id="' + key + 'a' + i + '" data-p="' + key + '" data-i="' + i + '" data-k="abbr" value="' + esc(a.abbr || "") + '" placeholder="WHO"></div>'
      : '<div><label for="' + key + 'f' + i + '">' + labelOne + " " + (i + 1) + ' surname</label><input id="' + key + 'f' + i + '" data-p="' + key + '" data-i="' + i + '" data-k="family" value="' + esc(a.family) + '" autocomplete="off"></div><div><label for="' + key + 'n' + i + '">Given names</label><input id="' + key + 'n' + i + '" data-p="' + key + '" data-i="' + i + '" data-k="given" value="' + esc(a.given) + '" placeholder="Jane Ann" autocomplete="off"></div>') +
    '<div style="flex:0 0 auto" class="inline"><button type="button" class="btn small" data-act="toggle" data-p="' + key + '" data-i="' + i + '">' + (a.group !== undefined ? "Use a person" : "Use a group") + '</button><button type="button" class="btn small ghost" data-act="del" data-p="' + key + '" data-i="' + i + '" aria-label="Remove ' + labelOne.toLowerCase() + " " + (i + 1) + '">' + "×" + "</button></div></div>").join("") +
    '<button type="button" class="btn small" data-act="add" data-p="' + key + '">' + "Add " + labelOne.toLowerCase() + "</button>";
}

export async function render(el) {
  let d = { ...blank(), ...store.get("cite:draft2", {}) };
  if (!F[d.type]) d.type = "journal";
  let list = store.get("refs", []);
  const save = () => { store.set("cite:draft2", d); store.set("refs", list); };
  const clean = (arr) => (arr || []).map((a) => (a.group !== undefined ? { group: a.group, abbr: a.abbr } : { family: a.family, given: a.given }));
  const data = () => ({ ...d, authors: clean(d.authors), editors: clean(d.editors), keep: String(d.keep || "").split(",").map((s) => s.trim()).filter(Boolean), month: +d.month || 0, day: +d.day || 0 });
  const build = () => {
    const x = data();
    const ref = formatReference(d.type, x);
    const o = { type: d.type, title: (x.title || "").split(/[:?.!]/)[0], inPress: d.inPress, page: d.loc, first: d.first };
    return { ref, paren: citation(x.authors, d.year, o), narr: citation(x.authors, d.year, { ...o, narrative: true }) };
  };

  const filled = () => !!(d.title || (d.authors || []).some((a) => a.family || a.group));
  function out() {
    const b = build();
    const groupAbbr = (d.authors || []).some((a) => a.group && a.abbr);
    const out = el.querySelector("#out");
    if (!filled()) { out.innerHTML = '<p class="muted">Your reference and in-text citations appear here as you type.</p>'; return; }
    const keep = document.activeElement?.id === "loc" ? document.activeElement.selectionStart : null;
    out.innerHTML =
      '<div class="output ref" id="refOut" aria-live="polite">' + b.ref.html + "</div>" +
      '<div class="inline" style="margin:10px 0 4px"><button class="btn small primary" data-act="addref">' + 'Add to reference list</button><button class="btn small" data-copy="rich">' + ' Copy with italics</button><button class="btn small" data-copy="plain">Plain text</button></div>' +
      '<h3>In-text citation</h3><div class="row"><div style="flex:0 1 240px"><label for="loc">Location, for a direct quote</label><input id="loc" placeholder="p. 12 or para. 4" data-f="loc" value="' + esc(d.loc) + '"></div>' +
      (groupAbbr ? '<div style="flex:0 1 auto"><label class="inline" style="font-weight:400"><input type="checkbox" data-f="first"' + (d.first ? " checked" : "") + "> First mention</label></div>" : "") + "</div>" +
      '<div class="grid g2" style="margin-top:8px"><div><div class="small muted">Parenthetical</div><div class="output">' + b.paren.html + '</div><button class="btn small" data-copy="paren" style="margin-top:6px">Copy</button></div><div><div class="small muted">Narrative</div><div class="output">' + b.narr.html + '</div><button class="btn small" data-copy="narr" style="margin-top:6px">Copy</button></div></div>' +
      ((d.authors.filter((a) => a.family || a.group).length >= 3) ? '<p class="small muted">Three or more authors: APA 7 uses “et al.” from the very first citation.</p>' : "");
    if (keep !== null) { const l = out.querySelector("#loc"); l.focus(); l.setSelectionRange(keep, keep); }
  }

  function sorted() { return [...list].sort((a, b) => (sortKey(a.text) < sortKey(b.text) ? -1 : sortKey(a.text) > sortKey(b.text) ? 1 : 0)); }
  function drawList() {
    const s = sorted(), open = el.querySelector("#rmList")?.open;
    el.querySelector("#list").innerHTML = s.length
      ? '<div class="ref-page" aria-label="Reference page preview"><h3>References</h3>' + s.map((r) => '<p class="ref">' + safe(r) + "</p>").join("") + "</div>" +
        '<div class="inline" style="margin-top:12px"><button class="btn small primary" id="copyAll">' + 'Copy for Word or Docs</button><button class="btn small" id="copyPlain">Plain text</button></div>' +
        '<details id="rmList"' + (open ? " open" : "") + ' style="margin-top:12px"><summary class="small">Remove a reference</summary>' + s.map((r) => '<div class="inline small" style="margin:6px 0;flex-wrap:nowrap"><button class="btn small ghost" data-del="' + esc(r.text) + '" aria-label="Remove ' + esc(r.text.slice(0, 40)) + '">' + "×" + "</button><span>" + esc(r.text.slice(0, 90)) + (r.text.length > 90 ? "…" : "") + "</span></div>").join("") + '<button class="btn small" id="clearAll" style="margin-top:6px">Clear the whole list</button></details>'
      : '<p class="muted">Nothing saved yet. References you add are kept here in alphabetical order.</p>';
  }

  function draw() {
    const f = F[d.type], more = el.querySelector("details.more")?.open, rm = el.querySelector("#rmList")?.open, doi = el.querySelector("#doiIn")?.value;
    el.innerHTML =
      '<div><div class="row"><div><label for="doiIn">Fill in from a DOI</label><input id="doiIn" placeholder="10.1037/0000165-000 or https://doi.org/…" inputmode="url"></div><div style="flex:0 0 auto"><button class="btn primary" id="lookup">' + 'Look up</button></div></div><p class="small muted" style="margin:8px 0 0">Only the DOI is sent to Crossref. Check the names and capitals afterward.</p></div>' +
      '<div class="split"><div class="card"><div class="field"><label for="rtype">Type of source</label><select id="rtype">' + TYPES.map(([v, l]) => '<option value="' + v + '"' + (v === d.type ? " selected" : "") + ">" + l + "</option>").join("") + "</select></div>" +
        '<h3>' + (d.type === "book" && d.editorsAsAuthors ? "Editors" : "Authors") + ' <span class="hint" style="display:inline">Leave empty if there is none</span></h3>' + personRows(d.authors, "authors", d.type === "book" && d.editorsAsAuthors ? "Editor" : "Author") +
        (d.type === "book" ? '<label class="inline" style="font-weight:400;margin-top:10px"><input type="checkbox" data-f="editorsAsAuthors"' + (d.editorsAsAuthors ? " checked" : "") + "> This is an edited book (people listed are editors)</label>" : "") +
        '<h3>Date</h3><div class="row"><div><label for="year">Year <span class="hint">Empty means n.d.</span></label><input id="year" data-f="year" inputmode="numeric" value="' + esc(d.year) + '"></div>' +
        (DATED.has(d.type) ? '<div><label for="month">Month</label><select id="month" data-f="month"><option value="">–</option>' + MONTHS.map((m, i) => '<option value="' + (i + 1) + '"' + (+d.month === i + 1 ? " selected" : "") + ">" + m + "</option>").join("") + '</select></div><div><label for="day">Day</label><input id="day" data-f="day" inputmode="numeric" value="' + esc(d.day) + '"></div>' : "") +
        "</div>" +
        '<div class="field gap"><label for="title">' + (d.type === "chapter" ? "Chapter title" : d.type === "journal" ? "Article title" : "Title") + '</label><input id="title" data-f="title" value="' + esc(d.title) + '"></div>' +
        '<details class="more"' + (more ? " open" : "") + '><summary>More options</summary>' + '<div class="field"><label for="keep">Proper nouns to keep capitalized <span class="hint">comma-separated, e.g. Canada, Python, Freud</span></label><input id="keep" data-f="keep" value="' + esc(d.keep) + '"></div>' +
        '<label class="inline" style="font-weight:400"><input type="checkbox" data-f="keepTitle"' + (d.keepTitle ? " checked" : "") + "> Keep my capitalization</label>" + '<label class="inline" style="font-weight:400;margin-top:10px"><input type="checkbox" data-f="inPress"' + (d.inPress ? " checked" : "") + "> Not published yet (in press)</label></details>" +
        (d.type === "chapter" ? '<h3>Book editors</h3>' + personRows(d.editors, "editors", "Editor") : "") +
        '<h3>Details</h3>' + f.map(([k, l, ph]) => '<div class="field"><label for="f_' + k + '">' + l + '</label><input id="f_' + k + '" data-f="' + k + '" value="' + esc(d[k] || "") + '" placeholder="' + esc(ph) + '"></div>').join("") +
        (d.type === "slides" ? '<p class="small muted">APA treats course materials as classroom sources: cite them only if your readers can open the same course. Use the instructor as author.</p>' : "") +
        '<button class="btn small" id="reset">Clear form</button></div>' +
      '<div class="card result"><h2>Your citation</h2><div id="out"></div></div></div>' +
      '<div class="card"><div class="sect" style="margin:0 0 12px"><h2>My reference list</h2><span class="small muted">' + list.length + " saved</span></div><div id=\"list\"></div></div>";
    if (doi) el.querySelector("#doiIn").value = doi;
    out(); drawList();
    if (rm && el.querySelector("#rmList")) el.querySelector("#rmList").open = true;
  }

  draw();
  el.addEventListener("input", (e) => {
    const t = e.target;
    if (t.dataset.f && t.type !== "checkbox") { d[t.dataset.f] = t.value; save(); out(); }
    else if (t.dataset.p) { d[t.dataset.p][+t.dataset.i][t.dataset.k] = t.value; save(); out(); }
  });
  el.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.f && t.type === "checkbox") { d[t.dataset.f] = t.checked; save(); t.dataset.f === "editorsAsAuthors" ? draw() : out(); }
    if (t.id === "rtype") { d.type = t.value; save(); draw(); el.querySelector("#rtype").focus(); return; }
    if (t.dataset.f === "month") { d.month = t.value; save(); out(); }
  });
  el.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.id === "doiIn") { e.preventDefault(); el.querySelector("#lookup").click(); } });
  el.addEventListener("click", async (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const act = b.dataset.act, p = b.dataset.p, i = +b.dataset.i;
    if (act === "add") { d[p].push({ family: "", given: "" }); save(); draw(); el.querySelector('[data-p="' + p + '"][data-i="' + (d[p].length - 1) + '"]')?.focus(); return; }
    if (act === "del") { d[p].splice(i, 1); if (p === "editors" && !d[p].length) d[p].push({ family: "", given: "" }); save(); draw(); return; }
    if (act === "toggle") { d[p][i] = d[p][i].group !== undefined ? { family: "", given: "" } : { group: "", abbr: "" }; save(); draw(); return; }
    const r = build();
    if (act === "addref") {
      if (!d.title && !d.authors.some((a) => a.family || a.group)) return toast("Add a title or an author first");
      if (!list.some((x) => x.text === r.ref.text)) list.push(r.ref); save(); drawList(); el.querySelector(".sect .muted").textContent = list.length + " saved"; toast("Added to your list"); return;
    }
    const c = b.dataset.copy;
    if (c && !filled()) return;
    if (c === "rich") return copyRich(r.ref.html, r.ref.text);
    if (c === "plain") return copy(r.ref.text);
    if (c === "paren") return copyRich(r.paren.html, r.paren.text);
    if (c === "narr") return copyRich(r.narr.html, r.narr.text);
    if (b.dataset.del) { list = list.filter((x) => x.text !== b.dataset.del); save(); draw(); return; }
    if (b.id === "copyAll") {
      const s = sorted();
      const html = '<p style="text-align:center;font-weight:bold;line-height:2">References</p>' + s.map((x) => '<p style="margin:0;padding-left:0.5in;text-indent:-0.5in;line-height:2">' + safe(x) + "</p>").join("");
      return copyRich(html, "References\n" + s.map((x) => x.text).join("\n"));
    }
    if (b.id === "copyPlain") return copy(sorted().map((x) => x.text).join("\n"));
    if (b.id === "clearAll") { if (confirm("Remove every reference from your list?")) { list = []; save(); draw(); } return; }
    if (b.id === "reset") { if (filled() && !confirm("Clear this form?")) return; d = blank(); el.querySelector("#doiIn").value = ""; save(); draw(); el.querySelector("#reset").focus(); return; }
    if (b.id === "lookup") {
      const doi = normalizeDoi(el.querySelector("#doiIn").value).replace("https://doi.org/", "");
      if (!/^10\.\d{4,9}\//.test(doi)) return toast("That isn't a DOI. DOIs start with 10.");
      b.disabled = true; b.textContent = "Looking up…";
      try {
        const res = await fetch("https://api.crossref.org/works/" + encodeURIComponent(doi));
        if (!res.ok) throw new Error("not found");
        const m = fromCrossref((await res.json()).message);
        d = { ...blank(), ...m, authors: m.authors.length ? m.authors : [], editors: m.editors && m.editors.length ? m.editors : [{ family: "", given: "" }], year: String(m.year || "") };
        save(); draw(); toast("Filled in. Check the names and capitals.");
      } catch { toast("Couldn't find that DOI. Check it, or check your connection."); b.disabled = false; b.textContent = "Look up"; }
    }
  });
}
