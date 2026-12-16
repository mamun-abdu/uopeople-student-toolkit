import { esc, loadData, toast } from "../ui.js";
import { store } from "../store.js";
import { decodePlan } from "../lib/share.js";
import { assignSlots, creditSummary, isTaken } from "../lib/planner.js";

const LABEL = { done: "Completed", progress: "In progress", transfer: "Transferred" };

export async function render(el, arg) {
  const D = await loadData();
  let plan;
  try { plan = await decodePlan(arg || ""); } catch { el.innerHTML = '<div class="card"><p>This plan link is incomplete or damaged. Ask for the link again, or <a href="#/planner">open your own planner</a>.</p></div>'; return; }
  const program = D.programs.programs.find((p) => p.id === plan.programId);
  if (!program) { el.innerHTML = '<div class="card"><p>This plan uses a program Termwise doesn\'t know. <a href="#/planner">Open your planner</a></p></div>'; return; }
  const C = D.courses.courses;
  const sum = creditSummary(assignSlots(program, D.genEd, plan.statuses), C, plan.statuses, [], program);
  const groups = { done: [], progress: [], transfer: [] };
  for (const [c, s] of Object.entries(plan.statuses)) if (groups[s]) groups[s].push(c);
  el.innerHTML = '<div class="note">Read-only view of a shared plan. Nothing here is saved unless you copy it.</div>' +
    '<div class="card"><h2>' + esc(program.name) + '</h2><div class="grid g3"><div class="stat"><div class="v">' + sum.earned + '</div><div class="l">credits earned</div></div><div class="stat"><div class="v">' + sum.progress + '</div><div class="l">in progress</div></div><div class="stat"><div class="v">' + sum.remaining + '</div><div class="l">left of ' + sum.total + "</div></div></div>" +
    Object.entries(groups).filter(([, l]) => l.length).map(([k, l]) => "<h3>" + LABEL[k] + " (" + l.length + ')</h3><ul class="plain">' + l.sort().map((c) => '<li><a class="mono" href="#/courses/' + encodeURIComponent(c) + '">' + esc(c) + "</a> " + esc(C[c]?.title ?? "") + "</li>").join("") + "</ul>").join("") +
    (Object.values(plan.statuses).some(isTaken) ? "" : '<p class="muted">No courses marked yet.</p>') +
    '<div class="inline" style="margin-top:16px"><button class="btn primary" id="copy">Copy to my planner</button><a class="btn" href="#/planner">Open my planner</a></div></div>';
  el.querySelector("#copy").addEventListener("click", () => {
    const mine = store.get("planner", null);
    if (mine && Object.keys(mine.statuses || {}).length && !confirm("Replace the courses in your own planner with this plan?")) return;
    store.set("planner", { custom: [], feeOverride: null, ...(mine || {}), ...plan });
    toast("Copied to your planner"); location.hash = "#/planner";
  });
}
