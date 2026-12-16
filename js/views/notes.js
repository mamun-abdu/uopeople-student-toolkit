import { store } from "../store.js";
import { esc, download, toast } from "../ui.js";

export async function render(el) {
  const st = store.get("notes", { courses: ["My course"], course: 0, unit: 1, data: {} });
  const save = () => store.set("notes", st);
  const key = () => st.course + ":" + st.unit;
  function draw() {
    el.innerHTML = '<div class="card"><div class="row"><div><label for="nc">Course</label><select id="nc">' + st.courses.map((c, i) => '<option value="' + i + '"' + (i === st.course ? " selected" : "") + ">" + esc(c) + "</option>").join("") + '</select></div><div style="flex:0 1 140px"><label for="nu">Unit</label><select id="nu">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map((u) => '<option' + (u === st.unit ? " selected" : "") + ">" + u + "</option>").join("") + '</select></div><div style="flex:0 0 auto" class="inline"><button class="btn" id="addc">+ Course</button><button class="btn" id="ren">Rename</button></div></div>' +
      '<label for="nt">Notes for ' + esc(st.courses[st.course]) + ", unit " + st.unit + '</label><textarea id="nt" style="min-height:320px" placeholder="Key ideas, quotes with page numbers, sources to cite, questions for the discussion…">' + esc(st.data[key()] || "") + '</textarea><p class="small muted" id="saved">Saved automatically on this device.</p><div class="inline" style="flex-wrap:wrap"><button class="btn" id="exp">Export all notes (.md)</button></div></div>';
  }
  draw();
  let t;
  el.addEventListener("input", (e) => { if (e.target.id === "nt") { st.data[key()] = e.target.value; clearTimeout(t); t = setTimeout(save, 300); } });
  el.addEventListener("change", (e) => { if (e.target.id === "nc") st.course = +e.target.value; else if (e.target.id === "nu") st.unit = +e.target.value; else return; save(); draw(); });
  el.addEventListener("click", (e) => {
    if (e.target.id === "addc") { const n = prompt("Course name (e.g. CS 2205 Web Programming 1)"); if (n) { st.courses.push(n.trim()); st.course = st.courses.length - 1; save(); draw(); } }
    if (e.target.id === "ren") { const n = prompt("New name", st.courses[st.course]); if (n) { st.courses[st.course] = n.trim(); save(); draw(); } }
    if (e.target.id === "exp") {
      let md = "# Reading notes\n";
      st.courses.forEach((c, ci) => { const units = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((u) => (st.data[ci + ":" + u] || "").trim()); if (units.length) { md += "\n## " + c + "\n"; units.forEach((u) => (md += "\n### Unit " + u + "\n\n" + st.data[ci + ":" + u].trim() + "\n")); } });
      download("reading-notes.md", md, "text/markdown"); toast("Exported");
    }
  });
  return () => { clearTimeout(t); save(); };
}
