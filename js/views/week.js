import { store } from "../store.js";
import { esc, toast } from "../ui.js";
import { weeklyDeadline, countdown } from "../lib/deadlines.js";
import { activePlannerCourses, mergeActiveCourses, ensureStandardTasks } from "../lib/weekgen.js";
import { loadData } from "../ui.js";

const DEFAULT_TASKS = ["Read the learning guide and resources", "Discussion: initial post", "Discussion: replies to classmates", "Assignment (written or programming)", "Peer assessments of last week's work", "Learning journal", "Self-quiz"];

export async function render(el) {
  const D = await loadData();
  const now = Date.now();
  const weekKey = String(weeklyDeadline(now)); // unique per learning week
  const st = store.get("week", { courses: ["My course"], tasks: DEFAULT_TASKS, weekKey, done: {} });
  if (st.weekKey !== weekKey) { st.weekKey = weekKey; st.done = {}; toast("New learning week: tracker reset"); }
  const save = () => store.set("week", st);
  save();
  function draw() {
    const total = st.courses.length * st.tasks.length;
    const done = Object.values(st.done).filter(Boolean).length;
    el.innerHTML = '<div class="card"><div class="row" style="align-items:center"><div><h2 style="margin:0">This learning week</h2><p class="small muted" style="margin:4px 0 0">Resets automatically when the next UoPeople week starts (Thursday 12:05 am GMT-5). Due in <b id="cd"></b>.</p></div><div style="flex:0 0 160px"><div class="progress"><span style="width:' + (total ? (done / total) * 100 : 0) + '%"></span></div><div class="small muted">' + done + " / " + total + " done</div></div></div></div>" +
      '<div class="grid g2">' + st.courses.map((c, ci) => '<div class="card"><h2>' + esc(c) + "</h2>" + st.tasks.map((t, ti) => { const k = ci + ":" + ti; return '<label class="check' + (st.done[k] ? " done" : "") + '"><input type="checkbox" data-k="' + k + '"' + (st.done[k] ? " checked" : "") + "><span>" + esc(t) + "</span></label>"; }).join("") + "</div>").join("") + "</div>" +
      '<div class="card"><h2>Customize</h2><div class="grid g2"><div><label for="cs">Courses (one per line)</label><textarea id="cs">' + esc(st.courses.join("\n")) + '</textarea></div><div><label for="ts">Weekly tasks (one per line)</label><textarea id="ts">' + esc(st.tasks.join("\n")) + '</textarea></div></div><p class="small muted">The default tasks are a typical UoPeople week, not an official list. Requirements differ by course (for example how many discussion replies are needed), so match this list to your syllabus.</p><div class="inline"><button class="btn primary" id="saveC">Save</button><button class="btn" id="autoFill">Auto-fill from active term</button><button class="btn" id="resetW">Uncheck all</button></div><p class="small muted" style="margin:8px 0 0">Auto-fill adds the courses you marked <b>In progress</b> in the Degree Planner and any missing standard weekly tasks. Existing courses and checkmarks stay as they are.</p></div>';
    tick();
  }
  const tick = () => { const c = el.querySelector("#cd"); if (c) c.textContent = countdown(weeklyDeadline(Date.now()) - Date.now()).text; };
  draw();
  const iv = setInterval(tick, 1000);
  el.addEventListener("change", (e) => { if (e.target.dataset.k) { st.done[e.target.dataset.k] = e.target.checked; save(); draw(); } });
  el.addEventListener("click", (e) => {
    if (e.target.id === "saveC") { st.courses = el.querySelector("#cs").value.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 6); st.tasks = el.querySelector("#ts").value.split("\n").map((s) => s.trim()).filter(Boolean); if (!st.courses.length) st.courses = ["My course"]; if (!st.tasks.length) st.tasks = DEFAULT_TASKS; st.done = {}; save(); draw(); toast("Saved"); }
    if (e.target.id === "resetW") { st.done = {}; save(); draw(); }
    if (e.target.id === "autoFill") {
      const active = activePlannerCourses(store.get("planner", null), D.courses.courses);
      if (!active.length) { toast("No courses are marked In progress in the Degree Planner yet."); return; }
      const { courses, added } = mergeActiveCourses(st.courses, active);
      const tasksBefore = st.tasks.length;
      st.tasks = ensureStandardTasks(st.tasks);
      st.courses = courses; save(); draw();
      const extraTasks = st.tasks.length - tasksBefore;
      toast(added.length || extraTasks ? "Added " + added.length + " course" + (added.length === 1 ? "" : "s") + (extraTasks ? " and " + extraTasks + " standard task" + (extraTasks === 1 ? "" : "s") : "") : "Your active courses are already on the checklist");
    }
  });
  return () => clearInterval(iv);
}
