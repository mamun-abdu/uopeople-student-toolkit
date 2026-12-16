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
