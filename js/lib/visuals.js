// Small inline SVG data visuals. Pure string builders, no DOM, so they can be unit tested.

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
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
