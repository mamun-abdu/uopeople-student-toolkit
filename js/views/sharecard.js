import { drawCard, cardBlob } from "../lib/card.js";
import { download, toast, esc } from "../ui.js";

/** Open the "Share my progress" dialog. data() returns the card fields; gpa is optional. */
export function openShareCard(data) {
  document.querySelector(".sharecard")?.remove();
  const d = data();
  const box = document.createElement("div");
  box.className = "sharecard"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "Share my progress");
  const canShare = !!navigator.canShare;
  box.innerHTML = '<div class="sharecard-box"><div class="sect" style="margin:0 0 12px"><h2 style="margin:0">Share my progress</h2><button class="btn small ghost" type="button" data-close aria-label="Close">✕</button></div>' +
    '<div class="seg" role="group" aria-label="Card size"><button type="button" data-f="square" aria-pressed="true">Square 1080×1080</button><button type="button" data-f="wide" aria-pressed="false">Wide 1200×630</button></div>' +
    (d.gpa ? '<label class="check" style="margin-top:10px"><input type="checkbox" id="scGpa"><span>Show my CGPA (' + esc(d.gpa) + ")</span></label>" : "") +
    '<canvas id="scCanvas" aria-label="Preview of your progress card"></canvas>' +
    '<div class="inline" style="flex-wrap:wrap;margin-top:12px"><button class="btn primary" type="button" id="scDl">Download PNG</button>' + (canShare ? '<button class="btn" type="button" id="scShare">Share…</button>' : "") + "</div>" +
    '<p class="small muted" style="margin:10px 0 0">The image is made in your browser. Nothing is uploaded.</p></div>';
  document.body.appendChild(box);
  let format = "square";
  const canvas = box.querySelector("#scCanvas");
  const fields = () => ({ ...d, gpa: box.querySelector("#scGpa")?.checked ? d.gpa : "" });
  const redraw = () => drawCard(canvas, fields(), format);
  redraw();
  const name = () => "termwise-progress-" + format + ".png";
  const close = () => { box.remove(); document.removeEventListener("keydown", onKey); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", onKey);
  box.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (e.target === box || b?.hasAttribute("data-close")) return close();
    if (b?.dataset.f) { format = b.dataset.f; box.querySelectorAll("[data-f]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); return redraw(); }
    if (b?.id === "scDl") { const blob = await cardBlob(canvas); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = name(); a.click(); setTimeout(() => URL.revokeObjectURL(url), 2000); }
    if (b?.id === "scShare") {
      const file = new File([await cardBlob(canvas)], name(), { type: "image/png" });
      if (navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: "My degree progress" }); } catch {} }
      else toast("Sharing files isn't supported here. Download the PNG instead.");
    }
  });
  box.addEventListener("change", (e) => { if (e.target.id === "scGpa") redraw(); });
  box.querySelector("[data-close]").focus();
}
