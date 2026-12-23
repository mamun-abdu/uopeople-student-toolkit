// Small inline SVG data visuals. Pure string builders, no DOM, so they can be unit tested.

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const clampPct = (n) => Math.max(0, Math.min(100, Number.isFinite(+n) ? +n : 0));

/** Circular progress ring. pct 0-100; label shown in the middle. */
export function progressRing(pct, { size = 96, stroke = 9, label = "", sub = "", aria = "" } = {}) {
  const p = clampPct(pct);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const off = c * (1 - p / 100);
  const mid = size / 2;
  return '<svg class="pring" viewBox="0 0 ' + size + " " + size + '" width="' + size + '" height="' + size + '" role="img" aria-label="' + esc(aria || Math.round(p) + "% complete") + '">' +
    '<circle class="pring-bg" cx="' + mid + '" cy="' + mid + '" r="' + r.toFixed(2) + '" stroke-width="' + stroke + '"/>' +
    '<circle class="pring-fg" cx="' + mid + '" cy="' + mid + '" r="' + r.toFixed(2) + '" stroke-width="' + stroke + '" stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + off.toFixed(2) + '" transform="rotate(-90 ' + mid + " " + mid + ')"/>' +
    (label ? '<text class="pring-label" x="' + mid + '" y="' + (sub ? mid - 1 : mid + 1) + '" text-anchor="middle" dominant-baseline="middle">' + esc(label) + "</text>" : "") +
    (sub ? '<text class="pring-sub" x="' + mid + '" y="' + (mid + 15) + '" text-anchor="middle" dominant-baseline="middle">' + esc(sub) + "</text>" : "") +
    "</svg>";
}

/**
 * Stacked credit-breakdown bar. parts: [{ key, label, value }]. Zero-value parts are skipped in the bar but kept in the legend.
 */
export function breakdownBar(parts, total) {
  const t = Math.max(1, Number(total) || parts.reduce((s, p) => s + (+p.value || 0), 0));
  const shown = parts.filter((p) => +p.value > 0);
  const aria = parts.map((p) => p.label + " " + (+p.value || 0)).join(", ") + " of " + t + " credits";
  return '<div class="cbar-wrap"><div class="cbar" role="img" aria-label="' + esc(aria) + '">' +
    shown.map((p) => '<span class="cbar-' + esc(p.key) + '" style="width:' + (((+p.value || 0) / t) * 100).toFixed(2) + '%" title="' + esc(p.label + ": " + p.value) + '"></span>').join("") +
    '</div><ul class="cbar-legend">' +
    parts.map((p) => '<li><i class="cbar-' + esc(p.key) + '" aria-hidden="true"></i>' + esc(p.label) + ' <b>' + (+p.value || 0) + "</b></li>").join("") +
    "</ul></div>";
}
