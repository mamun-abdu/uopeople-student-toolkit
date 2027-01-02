// Degree planning logic. Pure functions, no DOM, so they can be unit tested.

export const DONE = "done";
export const PROGRESS = "progress";
export const TRANSFER = "transfer";

/** Statuses that count as credit already earned (or about to be). */
export function isTaken(status) {
  return status === DONE || status === PROGRESS || status === TRANSFER;
}

function slotOptions(slot, program, genEd) {
  if (slot.course) return [slot.course];
  if (slot.group === "major") return program.majorElectives;
  if (slot.group === "general") return null; // any course
  if (slot.group === "anygened") return [...new Set(Object.values(genEd.groups).flatMap((g) => g.options))];
  const opts = genEd.groups[slot.group]?.options ?? [];
  return slot.prefer && opts.includes(slot.prefer) ? [slot.prefer, ...opts.filter((o) => o !== slot.prefer)] : opts;
}

/** Course data with a program's own prerequisite rules applied (e.g. General Studies). */
export function programCourses(courses, program) {
  const ov = program?.prereqOverrides;
  if (!ov) return courses;
  const out = { ...courses };
  for (const [code, prereqs] of Object.entries(ov)) if (out[code]) out[code] = { ...out[code], prereqs };
  return out;
}

export function slotLabel(slot, genEd) {
  if (slot.course) return slot.course;
  if (slot.group === "major") return "Major elective";
  if (slot.group === "general") return "General elective";
  if (slot.group === "anygened") return "Gen Ed: any area";
  return "Gen Ed: " + (genEd.groups[slot.group]?.label ?? slot.group);
}

/**
 * Match the student's taken courses to the program's requirement slots.
 * Fixed courses first, then restricted choice groups, then general electives.
 * @param {object} program  entry from data/programs.json
 * @param {object} genEd    data/general-education.json
 * @param {Record<string,string>} statuses  course code -> status
 * @param {Array<{code:string,credits:number,status:string}>} [custom]  outside courses not in the catalog
 */
export function assignSlots(program, genEd, statuses, custom = []) {
  const taken = Object.keys(statuses).filter((c) => isTaken(statuses[c]));
  for (const c of custom) if (isTaken(c.status)) taken.push(c.code);
  const used = new Set();
  const slots = program.pathway.map((slot, index) => ({ index, slot, options: slotOptions(slot, program, genEd), assigned: null }));
  const pass = (pred) => {
    for (const s of slots) {
      if (s.assigned || !pred(s)) continue;
      const pick = taken.find((c) => !used.has(c) && (s.options === null || s.options.includes(c)));
      if (pick) { s.assigned = pick; used.add(pick); }
    }
  };
  pass((s) => s.slot.course);
  pass((s) => s.options && s.options.length && !s.slot.course);
  pass((s) => s.options === null);
  const unassigned = taken.filter((c) => !used.has(c));
  return { slots, unassigned };
}

/** Credits earned / in progress / remaining for a slot assignment. */
export function creditSummary(assignment, courses, statuses, custom = [], program) {
  const credit = (code) => courses[code]?.credits ?? custom.find((c) => c.code === code)?.credits ?? 3;
  const status = (code) => statuses[code] ?? custom.find((c) => c.code === code)?.status;
  let done = 0, progress = 0, transfer = program?.priorCredits || 0; // e.g. General Studies admits with 60 transfer credits
  for (const s of assignment.slots) {
    if (!s.assigned) continue;
    const st = status(s.assigned), cr = credit(s.assigned);
    if (st === DONE) done += cr; else if (st === TRANSFER) transfer += cr; else if (st === PROGRESS) progress += cr;
  }
  const earned = done + transfer;
  const total = program.totalCredits;
  return { done, transfer, progress, earned, total, remaining: Math.max(0, total - earned - progress) };
}

/**
 * Pick a concrete course for every open slot.
 * @param {Record<number,string>} [choices]  slot index -> preferred course code
 */
export function openRequirements(assignment, choices = {}, statuses = {}) {
  const reserved = new Set(assignment.slots.map((s) => s.assigned).filter(Boolean));
  for (const code of Object.values(choices)) reserved.add(code);
  const items = [];
  for (const s of assignment.slots) {
    if (s.assigned) continue;
    let code = choices[s.index] ?? null;
    if (!code && s.options) {
      code = s.options.find((c) => !reserved.has(c) && !isTaken(statuses[c])) ?? null;
      if (code) reserved.add(code);
    }
    items.push({ index: s.index, slot: s.slot, code }); // code null => general elective placeholder
  }
  return items;
}

/**
 * Schedule open requirements term by term, respecting prerequisites and load.
 * A course can be scheduled once all of its prerequisites are taken or were
 * scheduled in an earlier term. Order follows the catalog learning pathway.
 * @param {Array} items         from openRequirements
 * @param {object} courses      code -> {prereqs, credits}
 * @param {Set<string>} takenSet  courses already done/transferred/in progress
 * @param {{perTerm:number, breaks?:number[], maxTerms?:number}} opts  breaks are term offsets (0 = first planned term) with no courses
 */
export function scheduleTerms(items, courses, takenSet, opts) {
  const perTerm = Math.max(1, Math.min(4, opts.perTerm | 0 || 2));
  const breaks = new Set(opts.breaks ?? []);
  const maxTerms = opts.maxTerms ?? 80;
  const planned = new Set(items.map((i) => i.code).filter(Boolean));
  const known = (c) => takenSet.has(c) || planned.has(c);
  const finished = new Set(takenSet);
  const remaining = items.map((it) => ({ ...it, missing: (courses[it.code]?.prereqs ?? []).filter((p) => !known(p)) }));
  const terms = [];
  const warnings = [];
  for (const r of remaining) if (r.missing.length) warnings.push(r.code + " needs " + r.missing.join(", ") + ", which is not in your plan.");
  let t = 0;
  while (remaining.length && t < maxTerms) {
    if (breaks.has(t)) { terms.push({ offset: t, break: true, items: [] }); t++; continue; }
    const pick = [];
    for (const r of remaining) {
      if (pick.length >= perTerm) break;
      const pre = courses[r.code]?.prereqs ?? [];
      if (pre.every((p) => finished.has(p) || !known(p))) pick.push(r);
    }
    if (!pick.length) { warnings.push("Could not schedule: " + remaining.map((r) => r.code).join(", ")); break; }
    for (const p of pick) remaining.splice(remaining.indexOf(p), 1);
    for (const p of pick) if (p.code) finished.add(p.code);
    terms.push({ offset: t, break: false, items: pick });
    t++;
  }
  return { terms, warnings, unscheduled: remaining };
}

/** Label for the Nth term after a starting term (5 terms per academic year). */
export function termLabel(startYear, startTerm, offset) {
  const idx = startTerm - 1 + offset;
  const year = startYear + Math.floor(idx / 5);
  const term = (idx % 5) + 1;
  return { year, term, label: "AY " + year + "–" + String(year + 1).slice(2) + " Term " + term };
}

/** Remaining assessment fees: courses not yet paid for (open slots) x fee. */
export function remainingFees(openCount, feePerCourse, applicationFeeDue = 0) {
  return openCount * feePerCourse + applicationFeeDue;
}

/** Map Sophia courses to the program's open requirements (verified list only). */
export function transferMatches(transfer, assignment, openItems) {
  const openCodes = new Set(openItems.map((i) => i.code).filter(Boolean));
  const openOptions = new Set();
  for (const s of assignment.slots) if (!s.assigned && s.options) s.options.forEach((o) => openOptions.add(o));
  return transfer.sophia.map
    .filter((m) => m.courses.length && m.courses.some((c) => openCodes.has(c) || openOptions.has(c)))
    .map((m) => ({ ...m, covers: m.courses.filter((c) => openCodes.has(c) || openOptions.has(c)) }));
}

/**
 * Build a layered prerequisite DAG for a program's fixed courses (plus their prereqs).
 * Each node has state: "done" (completed/in-progress/transfer), "unlocked" (all prereqs taken), or "locked".
 */
export function buildPrereqGraph(program, courses, statuses = {}) {
  const PC = programCourses(courses, program);
  const codes = [];
  const seen = new Set();
  const add = (code) => {
    if (!code || seen.has(code) || !PC[code]) return;
    seen.add(code);
    for (const p of PC[code].prereqs || []) add(p);
    codes.push(code);
  };
  for (const s of program.pathway) if (s.course) add(s.course);

  const depth = new Map();
  const visiting = new Set();
  const layerOf = (code) => {
    if (depth.has(code)) return depth.get(code);
    if (visiting.has(code)) return 0;
    visiting.add(code);
    const pres = (PC[code]?.prereqs || []).filter((p) => seen.has(p));
    const d = pres.length ? 1 + Math.max(...pres.map(layerOf)) : 0;
    visiting.delete(code);
    depth.set(code, d);
    return d;
  };

  const nodes = codes.map((code) => {
    const c = PC[code];
    const pres = (c?.prereqs || []).filter((p) => seen.has(p));
    const taken = isTaken(statuses[code]);
    const state = taken ? "done" : pres.every((p) => isTaken(statuses[p])) ? "unlocked" : "locked";
    return { code, title: c?.title || code, credits: c?.credits || 3, prereqs: pres, state, layer: layerOf(code) };
  });

  const maxLayer = nodes.reduce((m, n) => Math.max(m, n.layer), 0);
  const layers = Array.from({ length: maxLayer + 1 }, () => []);
  for (const n of nodes) layers[n.layer].push(n);

  const edges = [];
  for (const n of nodes) for (const p of n.prereqs) edges.push([p, n.code]);
  return { nodes, layers, edges };
}

/** Return upstream prerequisite codes (ancestors) and downstream unlocked codes (descendants) for a course. */
export function prereqPath(graph, code) {
  const byCode = new Map(graph.nodes.map((n) => [n.code, n]));
  const ancestors = new Set(), descendants = new Set();
  if (!byCode.has(code)) return { ancestors, descendants };
  const walkUp = (c) => {
    for (const p of byCode.get(c)?.prereqs || []) {
      if (!ancestors.has(p)) { ancestors.add(p); walkUp(p); }
    }
  };
  const walkDown = (c) => {
    for (const [from, to] of graph.edges) {
      if (from === c && !descendants.has(to)) { descendants.add(to); walkDown(to); }
    }
  };
  walkUp(code);
  walkDown(code);
  return { ancestors, descendants };
}

/** Program degree level ("Associate" or "Bachelor") for honors lookup in data/grading.json. */
export function programLevel(program) {
  return /^as-/i.test(program?.id || "") ? "Associate" : "Bachelor";
}

/**
 * Build a term-by-term credit progression timeline with Honors thresholds from data/grading.json.
 */
export function buildCreditTimeline(plan, courses, sum, start, grading, program) {
  let cumulative = sum.earned + sum.progress;
  const rows = (plan.terms || []).map((t) => {
    const lbl = termLabel(start.year, start.term, t.offset);
    const added = t.break ? 0 : t.items.reduce((s, it) => s + (courses[it.code]?.credits ?? 3), 0);
    cumulative = Math.min(sum.total, cumulative + added);
    const pct = sum.total ? Math.round((cumulative / sum.total) * 100) : 100;
    return {
      offset: t.offset,
      label: lbl.label,
      break: !!t.break,
      courses: t.break ? [] : t.items.map((it) => it.code || "General elective"),
      added,
      cumulative,
      pct,
    };
  });
  const level = programLevel(program);
  const honors = (grading?.honors?.[level] || []).map((h) => ({ min: h.min, label: h.label }));
  const graduationMinCGPA = grading?.graduationMinCGPA ?? null;
  return { total: sum.total, startingCredits: sum.earned + sum.progress, rows, level, honors, graduationMinCGPA };
}

function safeTsvCell(v) {
  let s = String(v ?? "").replace(/[\t\r\n]+/g, " ");
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

/** Export term-by-term credit timeline as Markdown. */
export function timelineToMarkdown(timeline, programName = "Degree Plan") {
  const lines = [
    "# " + programName + " — Credit Timeline",
    "",
    "Starting credits: " + timeline.startingCredits + " / " + timeline.total + ".",
    timeline.honors.length
      ? "Honors CGPA thresholds (" + timeline.level + "): " + timeline.honors.map((h) => h.label + " >= " + h.min.toFixed(2)).join(", ") + "."
      : "",
    "",
    "| Term | Courses | Credits | Cumulative | Progress |",
    "| --- | --- | ---: | ---: | ---: |",
    ...timeline.rows.map((r) => "| " + r.label + " | " + (r.break ? "Break" : r.courses.join(", ")) + " | +" + r.added + " | " + r.cumulative + "/" + timeline.total + " | " + r.pct + "% |"),
  ].filter((l, i, arr) => l !== "" || (i > 0 && arr[i - 1] !== ""));
  return lines.join("\n") + "\n";
}

/** Export term-by-term credit timeline as TSV (safe for spreadsheets). */
export function timelineToTsv(timeline) {
  const head = ["Term", "Courses", "Credits", "Cumulative", "Total", "Progress%"].join("\t");
  const body = timeline.rows.map((r) => [
    safeTsvCell(r.label),
    safeTsvCell(r.break ? "Break" : r.courses.join(", ")),
    String(r.added),
    String(r.cumulative),
    String(timeline.total),
    r.pct + "%",
  ].join("\t"));
  return [head, ...body].join("\n") + "\n";
}
