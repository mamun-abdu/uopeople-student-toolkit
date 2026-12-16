// Shareable degree-plan links. The plan is compressed into the URL; nothing is sent to a server.
// Only the program, course statuses and planning options are included (no names or grades).

const STATUS = { done: "d", progress: "p", transfer: "t" };
const BACK = { d: "done", p: "progress", t: "transfer" };

function b64url(bytes) { let s = ""; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function unb64url(str) { const s = atob(str.replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(s, (c) => c.charCodeAt(0)); }
async function pipe(bytes, stream) { const out = new Response(new Blob([bytes]).stream().pipeThrough(stream)); return new Uint8Array(await out.arrayBuffer()); }

/** Reduce planner state to what a shared link needs. */
export function planPayload(st) {
  const s = {};
  for (const [code, v] of Object.entries(st.statuses || {})) if (STATUS[v]) (s[STATUS[v]] ||= []).push(code);
  return { v: 1, p: st.programId, s, n: st.perTerm || 2, b: st.breaks || "", a: st.start || null };
}

export function payloadToPlan(o) {
  if (!o || o.v !== 1 || typeof o.p !== "string") throw new Error("This plan link is not valid.");
  const statuses = {};
  for (const [k, codes] of Object.entries(o.s || {})) if (BACK[k] && Array.isArray(codes)) for (const c of codes) if (typeof c === "string" && c.length < 12) statuses[c] = BACK[k];
  return { programId: o.p, statuses, perTerm: Math.max(1, Math.min(4, +o.n || 2)), breaks: String(o.b || "").slice(0, 40), start: o.a ?? null };
}

export async function encodePlan(st) {
  const bytes = new TextEncoder().encode(JSON.stringify(planPayload(st)));
  return b64url(await pipe(bytes, new CompressionStream("deflate-raw")));
}

export async function decodePlan(str) {
  const bytes = await pipe(unb64url(str), new DecompressionStream("deflate-raw"));
  return payloadToPlan(JSON.parse(new TextDecoder().decode(bytes)));
}
