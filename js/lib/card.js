// Progress card drawn on a canvas, entirely on the device. Paper-and-ink style.

const C = { bg: "#f6f0e4", surface: "#fffcf6", ink: "#1e1a15", muted: "#5d5548", line: "#e0d5c1", accent: "#b83a24", hl: "#ffe36e", rule: "rgba(70,110,160,.14)" };

function wrap(ctx, text, x, y, max, lh) {
  const words = String(text).split(" "); let line = "", yy = y;
  for (const w of words) { const t = line ? line + " " + w : w; if (ctx.measureText(t).width > max && line) { ctx.fillText(line, x, yy); line = w; yy += lh; } else line = t; }
  ctx.fillText(line, x, yy); return yy;
}

function ring(ctx, cx, cy, r, w, pct) {
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.lineWidth = w; ctx.strokeStyle = C.line; ctx.stroke();
  if (pct > 0) { ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, pct / 100)); ctx.strokeStyle = C.accent; ctx.stroke(); }
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = C.ink; ctx.font = "600 " + Math.round(r * 0.62) + "px Fraunces, Georgia, serif"; ctx.fillText(pct + "%", cx, cy - r * 0.04);
  ctx.fillStyle = C.muted; ctx.font = "500 " + Math.round(r * 0.17) + "px Inter, sans-serif"; ctx.fillText("of the way there", cx, cy + r * 0.36);
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
}

function paper(ctx, W, H) {
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = C.rule; ctx.lineWidth = 2;
  for (let y = 70; y < H; y += 56) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke(); }
  ctx.fillStyle = C.accent; ctx.fillRect(70, 0, 150, 18);
}

function brand(ctx, x, y, s) {
  ctx.fillStyle = C.accent; ctx.beginPath(); ctx.roundRect(x, y, s, s, s * 0.24); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = s * 0.08; ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, s * 0.27, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#fff"; ctx.beginPath(); ctx.moveTo(x + s * 0.38, y + s * 0.51); ctx.lineTo(x + s * 0.46, y + s * 0.59); ctx.lineTo(x + s * 0.62, y + s * 0.41); ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke();
  ctx.fillStyle = C.ink; ctx.font = "600 " + Math.round(s * 0.78) + "px Fraunces, Georgia, serif"; ctx.fillText("Termwise", x + s + s * 0.28, y + s * 0.74);
}

function highlighter(ctx, text, x, y) {
  ctx.textAlign = "left";
  const w = ctx.measureText(text).width, m = +(ctx.font.match(/(\d+)px/) || [0, 30])[1];
  ctx.fillStyle = C.hl; ctx.fillRect(x - 6, y - m * 0.62, w + 12, m * 0.82);
  ctx.fillStyle = C.ink; ctx.fillText(text, x, y);
}

function footer(ctx, x, y, right, W) {
  ctx.fillStyle = C.muted; ctx.font = "500 24px Inter, sans-serif";
  if (right) {
    ctx.fillText("mamun-abdu.github.io/uopeople-student-toolkit", x, y);
    ctx.textAlign = "right"; ctx.fillText("Unofficial · not affiliated with UoPeople", right, y); ctx.textAlign = "left";
  } else {
    ctx.textAlign = "center"; ctx.fillText("mamun-abdu.github.io/uopeople-student-toolkit  ·  Unofficial, not affiliated with UoPeople", W / 2, y); ctx.textAlign = "left";
  }
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{program:string, earned:number, total:number, pct:number, finalTerm:string|null, gpa?:string}} d
 * @param {"square"|"wide"} format
 */
export async function drawCard(canvas, d, format = "square") {
  try { await Promise.all([document.fonts.load('600 60px "Fraunces"'), document.fonts.load('500 30px "Inter"')]); } catch {}
  const W = format === "wide" ? 1200 : 1080, H = format === "wide" ? 630 : 1080;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  paper(ctx, W, H);
  const credits = d.earned + " of " + d.total + " credits";
  const grad = d.finalTerm ? "Expected final term: " + d.finalTerm : "All requirements covered";
  if (format === "square") {
    brand(ctx, 70, 64, 64);
    ctx.fillStyle = C.muted; ctx.font = "600 26px Inter, sans-serif"; ctx.fillText("MY DEGREE PROGRESS", 70, 230);
    ctx.fillStyle = C.ink; ctx.font = "600 72px Fraunces, Georgia, serif";
    const yEnd = wrap(ctx, d.program, 70, 310, 940, 82);
    ring(ctx, 540, Math.max(600, yEnd + 270), 190, 34, d.pct);
    ctx.textAlign = "center";
    ctx.font = "600 56px Fraunces, Georgia, serif"; highlighter(ctx, credits, 540 - ctx.measureText(credits).width / 2, 920);
    ctx.fillStyle = C.ink; ctx.font = "500 32px Inter, sans-serif";
    ctx.textAlign = "center"; ctx.fillText(grad + (d.gpa ? "   ·   CGPA " + d.gpa : ""), 540, 978);
    ctx.textAlign = "left";
    footer(ctx, 70, 1040, 0, W);
  } else {
    brand(ctx, 60, 46, 52);
    ctx.fillStyle = C.muted; ctx.font = "600 22px Inter, sans-serif"; ctx.fillText("MY DEGREE PROGRESS", 60, 190);
    ctx.fillStyle = C.ink; ctx.font = "600 62px Fraunces, Georgia, serif";
    wrap(ctx, d.program, 60, 262, 700, 72);
    ring(ctx, 950, 315, 165, 30, d.pct);
    ctx.font = "600 48px Fraunces, Georgia, serif"; highlighter(ctx, credits, 60, 470);
    ctx.fillStyle = C.ink; ctx.font = "500 30px Inter, sans-serif";
    ctx.fillText(grad + (d.gpa ? "   ·   CGPA " + d.gpa : ""), 60, 522);
    footer(ctx, 60, 590, W - 60);
  }
  return canvas;
}

export const cardBlob = (canvas) => new Promise((res) => canvas.toBlob(res, "image/png"));
