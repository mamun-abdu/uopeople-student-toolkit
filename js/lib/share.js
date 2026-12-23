// Shareable degree-plan links. The plan is compressed into the URL; nothing is sent to a server.
// Only the program, course statuses and planning options are included (no names or grades).

const STATUS = { done: "d", progress: "p", transfer: "t" };
const BACK = { d: "done", p: "progress", t: "transfer" };
const FORBIDDEN = new Set(["__proto__", "constructor", "prototype"]);
const COURSE_RE = /^[A-Z0-9][A-Z0-9 _-]{1,15}$/i;
const PROG_RE = /^[a-z0-9-]{2,32}$/i;
const MAX_ENCODED_LEN = 8192;
const MAX_DECODED_BYTES = 32768;

function b64url(bytes) { let s = ""; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function unb64url(str) {
  if (typeof str !== "string" || !str.length || str.length > MAX_ENCODED_LEN) throw new Error("Invalid plan link length.");
  const s = atob(str.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}
async function pipe(bytes, stream, maxBytes = MAX_DECODED_BYTES) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const chunks = []; let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) { reader.cancel().catch(() => {}); throw new Error("Plan link payload too large."); }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) { out.set(c, off); off += c.byteLength; }
  return out;
}

/** Reduce planner state to what a shared link needs. */
export function planPayload(st) {
  const s = {};
  for (const [code, v] of Object.entries(st.statuses || {})) if (STATUS[v]) (s[STATUS[v]] ||= []).push(code);
  return { v: 1, p: st.programId, s, n: st.perTerm || 2, b: st.breaks || "", a: st.start || null };
}

export function payloadToPlan(o) {
  if (!o || typeof o !== "object" || Array.isArray(o) || o.v !== 1 || typeof o.p !== "string" || !PROG_RE.test(o.p)) {
    throw new Error("This plan link is not valid.");
  }
  const statuses = Object.create(null);
  if (o.s && typeof o.s === "object" && !Array.isArray(o.s)) {
    for (const [k, codes] of Object.entries(o.s)) {
      if (!BACK[k] || !Array.isArray(codes)) continue;
      for (const c of codes.slice(0, 120)) {
        if (typeof c === "string" && !FORBIDDEN.has(c) && COURSE_RE.test(c)) statuses[c] = BACK[k];
      }
    }
  }
  let start = null;
  if (o.a && typeof o.a === "object" && !Array.isArray(o.a)) {
    const y = Number(o.a.year), t = Number(o.a.term);
    if (Number.isInteger(y) && y >= 2020 && y <= 2040 && Number.isInteger(t) && t >= 1 && t <= 5) start = { year: y, term: t };
  }
  return {
    programId: o.p,
    statuses: { ...statuses },
    perTerm: Math.max(1, Math.min(4, Math.round(Number(o.n)) || 2)),
    breaks: String(o.b || "").replace(/[^0-9, ]/g, "").slice(0, 40),
    start,
  };
}

export async function encodePlan(st) {
  const bytes = new TextEncoder().encode(JSON.stringify(planPayload(st)));
  return b64url(await pipe(bytes, new CompressionStream("deflate-raw")));
}

export async function decodePlan(str) {
  const bytes = await pipe(unb64url(str), new DecompressionStream("deflate-raw"));
  return payloadToPlan(JSON.parse(new TextDecoder().decode(bytes)));
}
