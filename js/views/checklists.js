import { store } from "../store.js";
import { esc } from "../ui.js";

const LISTS = {
  discussion: { title: "Discussion post & replies", items: [
    "Answered every part of the discussion question", "Used the unit's reading and cited it in APA 7 (in-text + reference list)", "Added page or paragraph numbers to direct quotes", "Wrote in my own words; quotes are short and in quotation marks", "Checked the word count asked for in the instructions", "Ended with a question or idea that invites replies",
    "Replies: responded to the number of classmates my syllabus requires", "Replies: added something new (example, source, respectful counterpoint), not just \"I agree\"", "Replies: addressed classmates by name and stayed respectful", "Proofread spelling and grammar before posting" ] },
  peer: { title: "Peer assessment", items: [
    "Read the assignment instructions and the rubric first", "Read the whole submission before grading", "Scored each rubric criterion honestly and consistently", "Wrote specific feedback: what works and one concrete improvement", "Kept comments kind, constructive and professional", "Finished all required peer assessments before the deadline" ] },
  exam: { title: "Final / proctored exam prep", items: [
    "Checked the syllabus and announcements for the exam window and rules", "Know whether the exam is proctored and what that requires", "Tested my device, internet connection, webcam and microphone (if proctored)", "Prepared a quiet, well-lit space and allowed ID / setup time", "Reviewed all unit self-quizzes and graded quizzes", "Re-read my learning journals and reading notes", "Made a summary sheet of key terms per unit for revision", "Planned the exam time in my own time zone (UoPeople Time is GMT-5)", "Slept well and started early, not at the last minute" ] },
};

export async function render(el) {
  const st = store.get("checklists", {});
  const draw = () => {
    el.innerHTML = '<div class="note">Suggested checklists based on good study practice, not official UoPeople requirements. Your course instructions always come first.</div><div class="grid g3">' +
      Object.entries(LISTS).map(([id, l]) => { const done = l.items.filter((_, i) => st[id + i]).length; return '<div class="card"><h2>' + esc(l.title) + ' <span class="badge ' + (done === l.items.length ? "ok" : "") + '">' + done + "/" + l.items.length + "</span></h2>" + l.items.map((it, i) => '<label class="check' + (st[id + i] ? " done" : "") + '"><input type="checkbox" data-k="' + id + i + '"' + (st[id + i] ? " checked" : "") + "><span>" + esc(it) + "</span></label>").join("") + '<button class="btn small" data-reset="' + id + '" style="margin-top:10px">Reset</button></div>'; }).join("") + "</div>";
  };
  draw();
  el.addEventListener("change", (e) => { if (e.target.dataset.k) { st[e.target.dataset.k] = e.target.checked; store.set("checklists", st); draw(); } });
  el.addEventListener("click", (e) => { const r = e.target.dataset.reset; if (r) { LISTS[r].items.forEach((_, i) => delete st[r + i]); store.set("checklists", st); draw(); } });
}
