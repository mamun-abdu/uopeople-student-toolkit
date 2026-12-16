import { store } from "../store.js";
import { render as r_post } from "./reply.js";
import { render as r_other } from "./checklists.js";

const TABS = [["post","Discussion post"],["other","Assignments, peer review, exams"]];
const R = { post: r_post, other: r_other };

// Checklists: one page, several closely related tools behind tabs.
export async function render(el) {
  let cur = store.get("tab:lists", TABS[0][0]);
  if (!R[cur]) cur = TABS[0][0];
  el.innerHTML = '<div class="seg tabs" role="group" aria-label="Checklists">' + TABS.map(([id, l]) => '<button type="button" data-tab="' + id + '" aria-pressed="' + (id === cur) + '">' + l + "</button>").join("") + '</div><div class="tab"></div>';
  let cleanup = null;
  async function show() {
    if (typeof cleanup === "function") cleanup();
    const old = el.querySelector(".tab"), box = old.cloneNode(false);
    old.replaceWith(box);
    el.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tab === cur)));
    cleanup = await R[cur](box);
  }
  el.querySelector(".tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b && b.dataset.tab !== cur) { cur = b.dataset.tab; store.set("tab:lists", cur); show(); } });
  await show();
  return () => { if (typeof cleanup === "function") cleanup(); };
}
