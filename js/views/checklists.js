import { store } from "../store.js";
import { esc } from "../ui.js";

const LISTS = {
  submit: { title: "Before you submit an assignment", items: [
    "Re-read the assignment instructions and the rubric", "Answered every part that was asked, in the order asked", "Met the word count or page length in the instructions", "Every source is cited in-text and in the reference list (APA 7)", "Ran the draft through Citation Check", "File type and name match what the instructions ask for", "Opened the uploaded file to make sure it isn't blank or broken", "Submitted before Wednesday 11:55 PM UoPeople Time" ] },
  peer: { title: "Peer assessment", items: [
    "Read the assignment instructions and the rubric first", "Read the whole submission before grading", "Scored each rubric criterion honestly and consistently", "Wrote specific feedback: what works and one concrete improvement", "Kept comments kind, constructive and professional", "Finished all required peer assessments before the deadline" ] },
  exam: { title: "Final / proctored exam prep", items: [
    "Checked the syllabus and announcements for the exam window and rules", "Know whether the exam is proctored and what that requires", "Tested my device, internet connection, webcam and microphone (if proctored)", "Prepared a quiet, well-lit space and allowed ID / setup time", "Reviewed all unit self-quizzes and graded quizzes", "Re-read my learning journals and reading notes", "Made a summary sheet of key terms per unit for revision", "Planned the exam time in my own time zone (UoPeople Time is GMT-5)", "Slept well and started early, not at the last minute" ] },
};

export async function render(el) {
  const st = store.get("checklists", {});
  const draw = () => {
    el.innerHTML = '<div class="note">These lists come from good study habits, not from an official UoPeople rulebook. Your course instructions always come first. For discussion posts, use the <a href="#/reply">Reply Guide</a>.</div><div class="grid g3">' +
      Object.entries(LISTS).map(([id, l]) => { const done = l.items.filter((_, i) => st[id + i]).length; return '<div class="card"><h2>' + esc(l.title) + ' <span class="badge ' + (done === l.items.length ? "ok" : "") + '">' + done + "/" + l.items.length + "</span></h2>" + l.items.map((it, i) => '<label class="check' + (st[id + i] ? " done" : "") + '"><input type="checkbox" data-k="' + id + i + '"' + (st[id + i] ? " checked" : "") + "><span>" + esc(it) + "</span></label>").join("") + '<button class="btn small" data-reset="' + id + '" style="margin-top:10px">Reset</button></div>'; }).join("") + "</div>";
  };
  draw();
  el.addEventListener("change", (e) => { if (e.target.dataset.k) { st[e.target.dataset.k] = e.target.checked; store.set("checklists", st); draw(); } });
  el.addEventListener("click", (e) => { const r = e.target.dataset.reset; if (r) { LISTS[r].items.forEach((_, i) => delete st[r + i]); store.set("checklists", st); draw(); } });
}
