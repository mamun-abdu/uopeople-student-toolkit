import { store } from "../store.js";
import { esc, copyRich, toast } from "../ui.js";
import { icon } from "../icons.js";

const SRC = "https://apastyle.apa.org/style-grammar-guidelines/paper-format/";
const DEF = { title: "", authors: "", dept: "", uni: "University of the People", course: "", instructor: "", due: "" };

export async function render(el) {
  const st = { ...DEF, ...store.get("paper", {}) };
  const save = () => store.set("paper", st);
  const lines = () => [st.authors, [st.dept, st.uni].filter(Boolean).join(", "), st.course, st.instructor, st.due].filter((x) => String(x).trim());
  function preview() {
    const t = st.title.trim() || "Title of Your Paper";
    return '<div class="ref-page" style="aspect-ratio:8.5/11;position:relative;text-align:center" aria-label="Title page preview"><div style="position:absolute;top:.5in;right:1in">1</div><div style="height:4em"></div><p style="margin:0;font-weight:700">' + esc(t) + '</p><p style="margin:0">&nbsp;</p>' + lines().map((l) => '<p style="margin:0">' + esc(l) + "</p>").join("") + "</div>";
  }
  const f = (k, l, ph, hint = "") => '<div class="field"><label for="p_' + k + '">' + l + (hint ? ' <span class="hint">' + hint + "</span>" : "") + '</label><input id="p_' + k + '" data-k="' + k + '" value="' + esc(st[k]) + '" placeholder="' + esc(ph) + '"></div>';
  el.innerHTML =
    '<div class="grid g2"><div class="card"><h2>Your title page</h2>' +
      f("title", "Paper title", "Effects of Sleep on Online Learning", "bold, Title Case; 1–2 lines is plenty") +
      f("authors", "Your name", "Amina Rahman", "no titles (Dr.) or degrees") +
      f("dept", "Department", "Department of Computer Science") + f("uni", "University", "University of the People") +
      f("course", "Course number and name", "CS 2205: Web Programming 1", "as shown on course materials") +
      f("instructor", "Instructor", "Dr. Jane Smith", "use the name and title your instructor prefers") +
      f("due", "Due date", "December 23, 2026", "in the format your instructor expects") +
      '<div class="inline"><button class="btn primary" id="cp">' + icon("copy", { size: 16 }) + ' Copy title page</button><button class="btn" id="pr">' + icon("printer", { size: 16 }) + " Print preview</button></div>" +
      '<p class="small muted">Paste into a document already set to the font and margins below. Your instructor\'s or course\'s instructions override APA defaults.</p></div>' +
    '<div class="card"><h2>Preview</h2><div id="pv">' + preview() + "</div></div></div>" +
    '<div class="card"><h2>APA 7 student paper format</h2><div class="table-wrap"><table><tbody>' +
      [["Font", "One font throughout, e.g. 11 pt Calibri, Arial or Georgia; 12 pt Times New Roman or Aptos; 10 pt Lucida Sans Unicode", "font"],
       ["Margins", "1 inch (2.54 cm) on every side", "margins"],
       ["Line spacing", "Double-spaced everywhere, including the title page and reference list (tables and figures may differ)", "line-spacing"],
       ["Paragraphs", "Indent the first line 0.5 inch; left-aligned with a ragged right edge, no justified text", "paragraph-format"],
       ["Page numbers", "Top right on every page, starting with 1 on the title page", "page-header"],
       ["Running head", "Not needed for student papers unless your instructor asks", "page-header"],
       ["Title page", "Title (bold, centered, 3–4 lines down), then name, affiliation, course, instructor, due date", "title-page"],
       ["First page of text", "Repeat the paper title in bold, centered, then start the introduction (no \"Introduction\" heading)", "headings"],
       ["References", "New page, \"References\" bold and centered, entries alphabetical with a 0.5-inch hanging indent", "reference-list"]]
        .map(([a, b, s]) => '<tr><th scope="row" style="width:160px">' + a + "</th><td>" + b + ' <a class="small" href="' + SRC + s + '" target="_blank" rel="noopener noreferrer">APA&nbsp;' + icon("external-link", { size: 12 }) + "</a></td></tr>").join("") +
    "</tbody></table></div>" +
    '<h3>Headings</h3><div class="output" style="font-family:\'Times New Roman\',serif">' +
      '<p style="text-align:center;font-weight:700;margin:4px 0">Level 1: Centered, Bold, Title Case</p>' +
      '<p style="font-weight:700;margin:4px 0">Level 2: Flush Left, Bold, Title Case</p>' +
      '<p style="font-weight:700;font-style:italic;margin:4px 0">Level 3: Flush Left, Bold Italic, Title Case</p>' +
      '<p style="font-weight:700;margin:4px 0;padding-left:.5in">Level 4: Indented, Bold, Title Case, Ending With a Period. <span style="font-weight:400">Text starts on the same line.</span></p>' +
      '<p style="font-weight:700;font-style:italic;margin:4px 0;padding-left:.5in">Level 5: Indented, Bold Italic, Title Case, Ending With a Period. <span style="font-weight:400;font-style:normal">Text starts on the same line.</span></p></div>' +
    '<p class="small muted">Source: <a href="' + SRC + '" target="_blank" rel="noopener noreferrer">APA Style, Paper format</a> (checked December 16, 2026).</p></div>';
  el.addEventListener("input", (e) => { const k = e.target.dataset.k; if (k) { st[k] = e.target.value; save(); el.querySelector("#pv").innerHTML = preview(); } });
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.id === "cp") {
      const t = st.title.trim() || "Title of Your Paper";
      const p = (s, bold) => '<p style="text-align:center;line-height:2;margin:0' + (bold ? ";font-weight:bold" : "") + '">' + esc(s) + "</p>";
      const html = p("\u00a0") + p("\u00a0") + p("\u00a0") + p(t, true) + p("\u00a0") + lines().map((l) => p(l)).join("");
      copyRich(html, ["", "", "", t, "", ...lines()].join("\n"));
    }
    if (b.id === "pr") { toast("Use your browser's print dialog"); window.print(); }
  });
}
