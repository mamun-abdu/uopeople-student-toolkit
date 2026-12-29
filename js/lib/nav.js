// Route helpers, kept free of the DOM so they can be tested.

// Links from older versions.
export const MOVED = { week: "", peer: "", timer: "", words: "check", discussion: "check", lists: "check", reply: "check", checklists: "check", community: "about", notes: "about" };
export const GONE = {
  timer: "The study timer was removed in version 6.",
  peer: "The peer feedback writer was removed in version 6. You can still count your peer assessments here.",
  notes: "Notes were removed in version 6.",
  community: "The community page was removed in version 6. You can still send feedback at the bottom of this page.",
};

export function parseHash(hash) {
  const [head, ...rest] = String(hash || "").replace(/^#\/?/, "").split("?")[0].split("/");
  const raw = head.toLowerCase();
  const moved = Object.hasOwn(MOVED, raw);
  return { raw, id: moved ? MOVED[raw] : raw, arg: moved ? "" : rest.join("/"), moved, gone: Object.hasOwn(GONE, raw) ? GONE[raw] : "" };
}

/** How to leave settings: back through history when it was opened from another page, otherwise home. */
export function leaveSettings(state) {
  const from = state && typeof state.from === "string" ? state.from : "";
  return from && parseHash(from).id !== "about" ? { back: true, to: from } : { back: false, to: "#/" };
}

export const sameRoute = (a, b) => { const x = parseHash(a), y = parseHash(b); return x.id === y.id && x.arg === y.arg; };
