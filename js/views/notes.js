import { store } from "../store.js";
import { esc, download, toast } from "../ui.js";
import { mdToHtml, extractTags, searchNotes, exportNotes } from "../lib/study.js";

const UNITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export async function render(el) {
  const st = store.get("notes", { courses: ["My course"], course: 0, unit: 1, data: {} });
  const ui = { q: "", tag: "", preview: false };
  const save = () => store.set("notes", st);
  const key = () => st.course + ":" + st.unit;
  const allTags = () => [...new Set(Object.values(st.data).flatMap(extractTags))].sort();
  function results() {
    if (!ui.q && !ui.tag) return "";
    const r = searchNotes(st, ui.q, ui.tag);
    return '<div class="card"><h2>' + r.length + " note" + (r.length === 1 ? "" : "s") + " found</h2>" + (r.length ? '<ul class="plain">' + r.map((x) => '<li style="margin-bottom:8px"><button class="btn small" data-open="' + esc(x.key) + '">' + esc(st.courses[x.course]) + " · Unit " + x.unit + '</button> <span class="small muted">' + esc(x.excerpt) + "</span></li>").join("") + "</ul>" : '<p class="small muted">Nothing matches yet.</p>') + "</div>";
  }
  function draw() {
    const text = st.data[key()] || "";
    const tags = allTags();
    el.innerHTML = '<div class="card"><div class="row"><div><label for="nq">Search all notes</label><input id="nq" type="search" value="' + esc(ui.q) + '" placeholder="A word, a source, a #tag"></div>' +
      (tags.length ? '<div style="flex:2 1 300px"><span class="small muted" style="display:block;margin-bottom:6px">Tags</span><div class="inline" style="flex-wrap:wrap;gap:6px">' + tags.map((t) => '<button class="chip" data-tag="' + esc(t) + '" aria-pressed="' + (ui.tag === t) + '">#' + esc(t) + "</button>").join("") + "</div></div>" : "") + "</div></div>" +
      '<div id="res">' + results() + "</div>" +
      '<div class="card"><div class="row"><div><label for="nc">Course</label><select id="nc">' + st.courses.map((c, i) => '<option value="' + i + '"' + (i === st.course ? " selected" : "") + ">" + esc(c) + "</option>").join("") + '</select></div><div style="flex:0 1 140px"><label for="nu">Unit</label><select id="nu">' + UNITS.map((u) => "<option" + (u === st.unit ? " selected" : "") + ">" + u + "</option>").join("") + '</select></div><div style="flex:0 0 auto" class="inline"><button class="btn" id="addc">+ Course</button><button class="btn" id="ren">Rename</button></div></div>' +
      '<div class="inline" style="justify-content:space-between;margin:8px 0 6px"><label for="nt" style="margin:0">Notes for ' + esc(st.courses[st.course]) + ", unit " + st.unit + '</label><div class="seg" role="group" aria-label="View"><button type="button" data-v="0" aria-pressed="' + !ui.preview + '">Write</button><button type="button" data-v="1" aria-pressed="' + ui.preview + '">Preview</button></div></div>' +
      (ui.preview ? '<div class="md card" style="min-height:320px;box-shadow:none">' + (mdToHtml(text) || '<p class="muted">Nothing here yet.</p>') + "</div>" :
        '<textarea id="nt" class="ruled" style="min-height:320px" placeholder="Key ideas, quotes with page numbers, sources to cite, questions for the discussion…">' + esc(text) + "</textarea>") +
      '<p class="small muted" id="saved">Saved automatically on this device. Markdown basics work: <code># Heading</code>, <code>**bold**</code>, <code>*italic*</code>, <code>- list</code>, <code>[link](https://…)</code>. Add tags like <code>#exam</code>.</p>' +
      '<div class="inline" style="flex-wrap:wrap"><button class="btn" id="expmd">Export all (.md)</button><button class="btn" id="exptxt">Export all (.txt)</button><button class="btn ghost" id="expone">Export this unit (.md)</button></div></div>';
  }
  draw();
  let t;
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "notes";
  el.addEventListener("input", (e) => {
    if (e.target.id === "nt") { st.data[key()] = e.target.value; clearTimeout(t); t = setTimeout(save, 300); }
    if (e.target.id === "nq") { ui.q = e.target.value; el.querySelector("#res").innerHTML = results(); }
  });
  el.addEventListener("change", (e) => { if (e.target.id === "nc") st.course = +e.target.value; else if (e.target.id === "nu") st.unit = +e.target.value; else return; save(); draw(); });
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.v) { save(); ui.preview = b.dataset.v === "1"; draw(); }
    else if (b.dataset.tag) { ui.tag = ui.tag === b.dataset.tag ? "" : b.dataset.tag; draw(); }
    else if (b.dataset.open) { const [c, u] = b.dataset.open.split(":").map(Number); st.course = c; st.unit = u; ui.preview = false; save(); draw(); el.querySelector("#nt")?.focus(); }
    else if (b.id === "addc") { const n = prompt("Course name (e.g. CS 2205 Web Programming 1)"); if (n && n.trim()) { st.courses.push(n.trim()); st.course = st.courses.length - 1; save(); draw(); } }
    else if (b.id === "ren") { const n = prompt("New name", st.courses[st.course]); if (n && n.trim()) { st.courses[st.course] = n.trim(); save(); draw(); } }
    else if (b.id === "expmd") { download("reading-notes.md", exportNotes(st, "md"), "text/markdown"); toast("Exported"); }
    else if (b.id === "exptxt") { download("reading-notes.txt", exportNotes(st, "txt"), "text/plain"); toast("Exported"); }
    else if (b.id === "expone") { download(slug(st.courses[st.course]) + "-unit-" + st.unit + ".md", "# " + st.courses[st.course] + ", unit " + st.unit + "\n\n" + (st.data[key()] || ""), "text/markdown"); toast("Exported"); }
  });
  return () => { clearTimeout(t); save(); };
}
