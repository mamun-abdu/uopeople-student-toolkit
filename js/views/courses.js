import { esc, loadData, fmtDay } from "../ui.js";

const link = (c) => '<a class="mono" href="#/courses/' + encodeURIComponent(c) + '">' + esc(c) + "</a>";

/** Programs that use a course: as a required course, a major elective, or a General Education option. */
export function programsUsing(code, programs, genEd) {
  const out = [];
  for (const p of programs) {
    if (p.pathway.some((s) => s.course === code)) out.push({ p, how: "Required" });
    else if (p.majorElectives.includes(code)) out.push({ p, how: "Major elective" });
    else if (p.pathway.some((s) => s.group && (genEd.groups[s.group]?.options.includes(code) || (s.group === "anygened" && Object.values(genEd.groups).some((g) => g.options.includes(code)))))) out.push({ p, how: "General Education option" });
  }
  return out;
}

// Kept while moving between the list and a course, so Back returns to the same results.
const last = { q: "", p: "" };

export async function render(el, arg) {
  const D = await loadData();
  const C = D.courses.courses, programs = D.programs.programs, genEd = D.genEd;
  let code = arg || "";
  try { code = decodeURIComponent(code); } catch {}
  if (code) return page(el, code, C, programs, genEd, D);
  const codes = Object.keys(C).sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  el.innerHTML = '<div><div class="row"><div><label for="cq">Search courses</label><input id="cq" type="search" placeholder="Code or title" autocomplete="off"></div><div><label for="cp">Program</label><select id="cp"><option value="">All programs</option>' + programs.map((p) => '<option value="' + esc(p.id) + '">' + esc(p.name) + "</option>").join("") + '</select></div></div><p class="small muted" id="cn" style="margin:8px 0 0"></p></div><div class="card"><div class="table-wrap"><table class="courses"><thead><tr><th>Code</th><th>Title</th><th>Credits</th><th>Prerequisites</th></tr></thead><tbody id="cl"></tbody></table></div></div>' + source(D);
  const draw = () => {
    const q = el.querySelector("#cq").value.trim().toLowerCase(), pid = el.querySelector("#cp").value;
    last.q = el.querySelector("#cq").value; last.p = pid;
    const prog = programs.find((p) => p.id === pid);
    const list = codes.filter((c) => (!q || (c + " " + C[c].title).toLowerCase().includes(q) || c.replace(" ", "").toLowerCase().includes(q.replace(/\s+/g, ""))) && (!prog || programsUsing(c, [prog], genEd).length));
    el.querySelector("#cn").textContent = list.length + " of " + codes.length + " courses";
    el.querySelector("#cl").innerHTML = list.map((c) => "<tr><td>" + link(c) + "</td><td>" + esc(C[c].title) + (C[c].proctored ? ' <span class="badge">Proctored</span>' : "") + "</td><td>" + C[c].credits + "</td><td>" + ((C[c].prereqs || []).length ? (C[c].prereqs.length > 3 ? C[c].prereqs.length + " courses" : C[c].prereqs.map((x) => '<span style="white-space:nowrap">' + esc(x) + "</span>").join(", ")) : '<span class="muted">None</span>') + "</td></tr>").join("") || '<tr><td colspan="4" class="muted">No courses match. Try a code like CS 1101 or part of a title.</td></tr>';
  };
  el.addEventListener("input", (e) => { if (e.target.id === "cq") draw(); });
  el.addEventListener("change", (e) => { if (e.target.id === "cp") draw(); });
  // On touch screens the whole row opens the course.
  el.querySelector("#cl").addEventListener("click", (e) => {
    if (e.target.closest("a") || getSelection().toString() || !matchMedia("(pointer:coarse)").matches) return;
    e.target.closest("tr")?.querySelector("a")?.click();
  });
  el.querySelector("#cq").value = last.q; el.querySelector("#cp").value = last.p;
  draw();
}

function source(D) { return '<p class="small muted">From the <a href="' + esc(D.courses.source) + '" target="_blank" rel="noopener noreferrer">UoPeople Undergraduate Catalog 2026–27</a> (checked ' + fmtDay(D.courses.lastVerified, { month: "short", day: "numeric", year: "numeric" }) + ").</p>"; }

function page(el, code, C, programs, genEd, D) {
  // Accept hand-typed links such as cs2205.
  const typed = code.trim().toUpperCase().replace(/^([A-Z]+)[\s_-]*(\d{4})$/, "$1 $2");
  if (Object.hasOwn(C, typed)) code = typed;
  const c = Object.hasOwn(C, code) ? C[code] : null;
  if (c) document.title = code + " | Termwise";
  const h1 = el.closest(".content")?.querySelector(".page-head h1"), head = el.closest(".content")?.querySelector(".page-head");
  if (!c) { el.innerHTML = '<div class="card"><p>' + esc(code) + ' isn\'t in this list. <a href="#/courses">See all courses</a></p></div>'; return; }
  if (h1) h1.textContent = code + " " + c.title;
  if (head) head.insertAdjacentHTML("beforeend", "<p>" + c.credits + " credits" + (c.proctored ? ", proctored final exam" : "") + "</p>");
  const unlocks = Object.keys(C).filter((k) => C[k].prereqs.includes(code)).sort();
  const used = programsUsing(code, programs, genEd);
  el.innerHTML = '<p><a href="#/courses">Back to all courses</a></p><div class="grid g2">' +
    '<div class="card"><h2>Prerequisites</h2>' + (c.prereqs.length ? '<ul class="plain">' + c.prereqs.map((p) => "<li>" + link(p) + " " + esc(C[p]?.title ?? "") + "</li>").join("") + "</ul>" : '<p class="muted">None.</p>') +
      (c.minCredits ? '<p class="small">Also needs at least ' + c.minCredits + " earned credits.</p>" : "") +
      '<h2 class="after">This course is required for</h2>' + (unlocks.length ? '<ul class="plain">' + unlocks.map((p) => "<li>" + link(p) + " " + esc(C[p].title) + "</li>").join("") + "</ul>" : '<p class="muted">No course lists it as a prerequisite.</p>') + "</div>" +
    '<div class="card"><h2>Programs</h2>' + (used.length ? '<ul class="plain">' + used.map((u) => "<li><b>" + esc(u.p.name) + '</b><br><span class="small muted">' + u.how + "</span></li>").join("") + "</ul>" : '<p class="muted">Not part of any program in Termwise. It can still count as a general elective.</p>') +
      (c.note ? '<div class="note">' + esc(c.note) + "</div>" : "") +
      (c.source ? '<p class="small muted">Prerequisites from the <a href="' + esc(c.source) + '" target="_blank" rel="noopener noreferrer">UoPeople course page</a>.</p>' : "") +
      '<p><a class="btn" href="#/planner">Open degree planner</a></p></div></div>' + source(D);
}
