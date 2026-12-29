// Draft check: word count against a target and citation matching.
import { parseCitations, parseReference } from "./apa.js";

/** Count words the way a word processor roughly does. */
export function countWords(text) { return (String(text || "").match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}'’\-]*/gu) || []).length; }

export function textStats(text) {
  const t = String(text || "").trim();
  if (!t) return { chars: 0, sentences: 0, paragraphs: 0 };
  return { chars: [...t].length, sentences: t.split(/[.!?]+["')”’]*(?:\s+|$)/).filter((s) => /[\p{L}\p{N}]/u.test(s)).length, paragraphs: t.split(/\n\s*\n/).filter((p) => p.trim()).length };
}

const HEAD = /^\s*(references?|reference list|works cited|bibliography)\s*:?\s*$/im;

/** Split a pasted post into body and reference list at a "References" heading line. */
export function splitPost(text) {
  const t = String(text || "");
  const m = t.match(HEAD);
  if (!m) return { body: t, refs: "", hasRefsHeading: false, heading: "" };
  return { body: t.slice(0, m.index), refs: t.slice(m.index + m[0].length), hasRefsHeading: true, heading: m[1] };
}

const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/g, "");
const firstName = (names) => String(names).split(/\s+(?:&|and)\s+|\s+et\.?\s+al|,/)[0].trim();
const COMMON = new Set(["in", "on", "since", "during", "from", "by", "until", "before", "after", "as", "of"]);

export function analyzePost(text, target = 0) {
  const { body, refs, hasRefsHeading } = splitPost(text);
  const words = countWords(body);
  const tgt = Math.max(0, Number(target) || 0);
  const refLines = refs.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !HEAD.test(l));
  const parsed = refLines.map(parseReference);
  let cites = parseCitations(body);
  const abbr = {};
  for (const c of cites) if (c.abbr) abbr[norm(c.abbr)] = c.names;
  const find = (c) => {
    const first = norm(abbr[norm(firstName(c.names))] || firstName(c.names));
    return parsed.find((r) => r.year === c.year && r.authors.length && (norm(r.authors[0]) === first || (r.group && norm(r.authors[0]).startsWith(first) && first.length > 2)));
  };
  const matched = new Set();
  const unmatchedCitations = [];
  const seen = new Set();
  for (const c of cites) {
    let r = find(c);
    if (!r && c.kind === "narrative" && c.names.includes(",")) {
      const parts = c.names.split(/,\s*/);
      for (let k = 1; k < parts.length && !r; k++) r = find({ ...c, names: parts.slice(k).join(", ").replace(/^(?:and|&)\s+/, "") });
    }
    if (r) { matched.add(r); continue; }
    if (c.kind === "narrative" && COMMON.has(firstName(c.names).toLowerCase())) continue;
    const key = norm(firstName(c.names)) + c.year;
    if (!seen.has(key)) { seen.add(key); unmatchedCitations.push(c.raw.trim()); }
  }
  const uncitedRefs = parsed.filter((r) => r.year && !matched.has(r)).map((r) => r.ref);
  return {
    words, target: tgt, toGo: tgt ? Math.max(0, tgt - words) : 0, reached: tgt ? words >= tgt : null,
    citations: cites.length, hasCitations: cites.length > 0,
    hasRefsHeading, references: parsed.length,
    unmatchedCitations, uncitedRefs,
    allMatch: cites.length > 0 && parsed.length > 0 && !unmatchedCitations.length && !uncitedRefs.length,
  };
}
