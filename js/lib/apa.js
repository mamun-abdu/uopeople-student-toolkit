// APA 7 reference and citation helpers (student papers).
// Formats follow the APA Style website (apastyle.apa.org) reference examples and the
// Publication Manual sections they cite. Rule-based: always review the output.

const MINOR = new Set(["a", "an", "and", "as", "at", "but", "by", "for", "if", "in", "nor", "of", "off", "on", "or", "per", "so", "the", "to", "up", "via", "yet"]);
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function escapeHtml(s) { return String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]); }

/* ---------------- Names ---------------- */

/** "Mary-Jane Anne" -> "M.-J. A."; already-initialled input is kept. */
export function initials(given) {
  return String(given || "").trim().split(/[\s.]+/).filter(Boolean)
    .map((part) => part.split("-").filter(Boolean).map((p) => p[0].toLocaleUpperCase() + ".").join("-"))
    .join(" ");
}

const hasName = (a) => a && ((a.group && a.group.trim()) || (a.family && a.family.trim()));

/** "Surname, A. A." (surname kept exactly as typed, e.g. "van der Waal") or a group name. */
export function formatAuthor(a) {
  if (!a) return "";
  if (a.group) return a.group.trim();
  const ini = initials(a.given);
  return ini ? a.family.trim() + ", " + ini : a.family.trim();
}

/** APA 7: 1-20 authors with "&" before the last; 21+ = first 19, ". . .", final author (no "&"). */
export function formatAuthors(authors) {
  const list = (authors || []).filter(hasName).map(formatAuthor);
  if (list.length <= 1) return list[0] || "";
  if (list.length === 2) return list[0] + ", & " + list[1];
  if (list.length <= 20) return list.slice(0, -1).join(", ") + ", & " + list[list.length - 1];
  return list.slice(0, 19).join(", ") + ", . . . " + list[list.length - 1];
}

/** Editors in a chapter reference: initials first. "E. Hygum & P. M. Pedersen", "A, B, & C". */
export function formatEditors(editors) {
  const list = (editors || []).filter(hasName).map((e) => (e.group ? e.group.trim() : (initials(e.given) ? initials(e.given) + " " : "") + e.family.trim()));
  if (list.length <= 1) return list[0] || "";
  if (list.length === 2) return list[0] + " & " + list[1];
  return list.slice(0, -1).join(", ") + ", & " + list[list.length - 1];
}

const surname = (a) => (a.group ? a.group.trim() : a.family.trim());

/* ---------------- Capitalisation ---------------- */

const isAcronym = (w) => /^[A-Z0-9][A-Z0-9&\-]*[A-Z0-9]s?$/.test(w) && /[A-Z]/.test(w) && w.length > 1 || /[a-z][A-Z]/.test(w);
const core = (w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

/** True when most major words (4+ letters, not first) start with a capital: the title is in Title Case. */
export function looksTitleCase(title) {
  const words = String(title || "").split(/\s+/).slice(1).map(core).filter((w) => w.length >= 4 && /^\p{L}/u.test(w) && !isAcronym(w));
  if (words.length < 2) return false;
  return words.filter((w) => /^\p{Lu}/u.test(w)).length / words.length >= 0.6;
}

/**
 * Sentence case (APA 6.17): capitalise the first word, the first word after a colon, em dash or
 * end punctuation, nouns followed by numerals/letters, acronyms, and proper nouns.
 * Proper nouns can't be detected automatically: pass them in keep. If the title is not in
 * Title Case it is assumed to be sentence case already and only the first-word rules apply.
 */
export function sentenceCase(title, { keep = [] } = {}) {
  const t = String(title || "").trim().replace(/\s+/g, " ");
  if (!t) return "";
  // Multi-word proper nouns ("United States") are kept word by word.
  const keepSet = new Set(keep.flatMap((k) => k.trim().toLowerCase().split(/\s+/)).map(core).filter(Boolean));
  const convert = looksTitleCase(t);
  const tokens = t.split(" ");
  let capNext = true, labelNext = false;
  return tokens.map((w, i) => {
    const c = core(w);
    const next = core(tokens[i + 1] || "");
    let out = w;
    const nounLabel = /^\p{Lu}/u.test(c) && !/[:?!.—,;]$/.test(w) && /^(\d+[\p{L}]?|[A-Z])$/u.test(next) && !(next === "A" && i + 2 < tokens.length && /^\p{Ll}/u.test(tokens[i + 2]));
    const keepWord = isAcronym(c) || keepSet.has(c.toLowerCase()) || nounLabel || (labelNext && /^[A-Z]$/.test(c));
    labelNext = nounLabel;
    if (convert && !keepWord) out = w.toLocaleLowerCase();
    if (capNext) out = out.replace(/\p{L}/u, (ch) => ch.toLocaleUpperCase());
    out = out.replace(/([—–]|:)(\p{L})/gu, (m, d, ch) => d + ch.toLocaleUpperCase()); // "play—The"
    capNext = /[:?!.—]$/.test(w);
    return out;
  }).join(" ");
}

/** Title case (APA 6.17): capitalise major words and words of four letters or more. */
export function titleCase(title) {
  const words = String(title || "").trim().replace(/\s+/g, " ").split(" ");
  return words.map((w, i) => {
    if (isAcronym(core(w))) return w;
    const lower = w.toLocaleLowerCase();
    const first = i === 0 || /[:?!—]$/.test(words[i - 1] || "");
    if (!first && MINOR.has(core(lower)) && core(lower).length <= 3) return lower;
    return lower.split("-").map((p) => p.replace(/\p{L}/u, (c) => c.toLocaleUpperCase())).join("-");
  }).join(" ");
}

/* ---------------- Elements ---------------- */

export function normalizeDoi(doi) {
  const d = String(doi || "").trim().replace(/^doi:\s*/i, "").replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");
  return d ? "https://doi.org/" + d : "";
}

function dateText(d) {
  if (!d) return "n.d.";
  if (d.inPress) return "in press";
  if (!d.year) return "n.d.";
  let s = String(d.year);
  if (d.month) s += ", " + MONTHS[d.month - 1] + (d.day ? " " + d.day : "");
  return s;
}

const endsPunct = (s) => /[.?!]$/.test(String(s).trim());
const dot = (s) => { s = String(s || "").trim(); return s && !endsPunct(s) ? s + "." : s; };
const pagesFmt = (p) => String(p || "").trim().replace(/\s*[-–—]+\s*/g, "–");

function ordinal(n) {
  const v = parseInt(n, 10);
  if (!v || String(v) !== String(n).trim()) return String(n).trim();
  const s = ["th", "st", "nd", "rd"], m = v % 100;
  return v + (s[(m - 20) % 10] || s[m] || s[0]);
}

const TYPES = ["journal", "book", "chapter", "webpage", "report", "video", "slides"];
export const ITALIC_TITLE = new Set(["book", "webpage", "report", "video", "slides"]);

/**
 * Build one reference list entry. Returns {text, html}; html uses <i> for italics.
 * d: {authors[], editorsAsAuthors, year, month, day, inPress, title, keep[], keepTitle,
 *     journal, volume, issue, pages, article, edition, publisher, site, url, doi, retrieved,
 *     editors[], bookTitle, number, description, platform}
 */
export function formatReference(type, d) {
  if (!TYPES.includes(type)) throw new Error("Unknown type " + type);
  const parts = [];
  const add = (t, italic = false) => { if (t) parts.push([t, italic]); };
  const rawTitle = String(d.title || "").trim();
  const title = d.keepTitle ? rawTitle : sentenceCase(rawTitle, { keep: d.keep || [] });
  const withTime = type === "webpage" || type === "video" || type === "slides";
  const date = "(" + dateText(withTime ? d : { year: d.year, inPress: d.inPress }) + ")";
  const authors = (d.authors || []).filter(hasName);
  let authorText = formatAuthors(authors);
  if (authorText && type === "book" && d.editorsAsAuthors) authorText += authors.length > 1 ? " (Eds.)" : " (Ed.)";
  const link = d.doi ? normalizeDoi(d.doi) : String(d.url || "").trim();

  // Title element with its bracketed/parenthetical extras, e.g. "*Title* (2nd ed.)" or "*Title* [Video]".
  const extras = [];
  if (type === "book" && d.edition && String(d.edition).trim() !== "1") extras.push("(" + ordinal(d.edition) + " ed.)");
  if (type === "report" && d.number) extras.push("(" + String(d.number).trim() + ")");
  if (type === "video") extras.push("[" + (d.description || "Video") + "]");
  if (type === "slides") extras.push("[" + (d.description || "PowerPoint slides") + "]");
  const titleEl = () => {
    if (!title) { if (extras.length) add(extras.join(" ") + ". "); return; }
    const italic = ITALIC_TITLE.has(type);
    if (extras.length) { add(title, italic); add(" " + extras.join(" ") + ". "); }
    else { add(endsPunct(title) ? title : title, italic); add(endsPunct(title) ? " " : ". "); }
  };

  if (authorText) { add(dot(authorText) + " "); add(date + ". "); titleEl(); }
  else { titleEl(); add(date + ". "); } // no author: title moves to the author position

  const groupName = authors.length === 1 && authors[0].group ? authors[0].group.trim() : "";
  const source = (name) => { const n = String(name || "").trim(); if (n && n !== groupName) add(dot(n) + " "); };

  if (type === "journal") {
    if (d.journal) {
      add(String(d.journal).trim(), true);
      if (d.volume) { add(", "); add(String(d.volume).trim(), true); }
      if (d.issue) add("(" + String(d.issue).trim() + ")");
      if (d.pages) add(", " + pagesFmt(d.pages));
      else if (d.article) add(", Article " + String(d.article).trim());
      add(". ");
    }
  } else if (type === "chapter") {
    const eds = (d.editors || []).filter(hasName);
    const inner = [];
    if (d.edition && String(d.edition).trim() !== "1") inner.push(ordinal(d.edition) + " ed.");
    if (d.pages) inner.push("pp. " + pagesFmt(d.pages));
    add("In ");
    if (eds.length) add(formatEditors(eds) + (eds.length > 1 ? " (Eds.), " : " (Ed.), "));
    add(sentenceCase(d.bookTitle || "", { keep: d.keep || [] }), true);
    add((inner.length ? " (" + inner.join(", ") + ")" : "") + ". ");
    source(d.publisher);
  } else if (type === "book" || type === "report") source(d.publisher);
  else if (type === "webpage") source(d.site);
  else if (type === "video") source(d.platform || "YouTube");
  else if (type === "slides") source(d.site);

  if (type === "webpage" && d.retrieved && link) add("Retrieved " + String(d.retrieved).trim() + ", from " + link);
  else add(link);

  const text = parts.map((p) => p[0]).join("").replace(/\s+/g, " ").trim();
  const html = parts.map(([t, it]) => (it ? "<i>" + escapeHtml(t) + "</i>" : escapeHtml(t))).join("").replace(/\s+/g, " ").trim();
  return { text, html };
}

/* ---------------- In-text citations ---------------- */

/**
 * opts: {narrative, page ("p. 4", "para. 2", "1:24"), first (group abbreviation), type, title}
 * Returns {text, html}. With no author the (shortened) title is used in Title Case:
 * italic for works with italic titles, in quotation marks for articles and chapters.
 */
export function citation(authors, year, opts = {}) {
  const list = (authors || []).filter(hasName);
  const y = opts.inPress ? "in press" : year ? String(year) : "n.d.";
  const loc = opts.page ? ", " + String(opts.page).trim() : "";
  const amp = opts.narrative ? " and " : " & ";
  let name, nameHtml, abbrNote = "";
  if (!list.length) {
    const t = titleCase(String(opts.title || "").trim());
    const italic = ITALIC_TITLE.has(opts.type);
    name = italic ? t : "“" + t + "”"; nameHtml = italic ? "<i>" + escapeHtml(t) + "</i>" : escapeHtml(name);
  } else {
    if (list.length === 1) {
      const a = list[0];
      if (a.group && a.abbr) {
        if (opts.first) { name = a.group.trim(); abbrNote = a.abbr.trim(); }
        else name = a.abbr.trim();
      } else name = surname(a);
    } else if (list.length === 2) name = surname(list[0]) + amp + surname(list[1]);
    else name = surname(list[0]) + " et al.";
    nameHtml = escapeHtml(name);
  }
  let text, html;
  if (opts.narrative) {
    const inner = (abbrNote ? abbrNote + ", " : "") + y + loc;
    text = name + " (" + inner + ")"; html = nameHtml + " (" + escapeHtml(inner) + ")";
  } else {
    const ab = abbrNote ? " [" + abbrNote + "]" : "";
    if (!list.length && !ITALIC_TITLE.has(opts.type)) { // American punctuation: comma inside the quotation marks
      const q = name.replace(/”$/, ",”");
      text = "(" + q + " " + y + loc + ")"; html = "(" + escapeHtml(q) + " " + escapeHtml(y + loc) + ")";
    } else { text = "(" + name + ab + ", " + y + loc + ")"; html = "(" + nameHtml + escapeHtml(ab + ", " + y + loc) + ")"; }
  }
  return { text, html };
}

/** Back-compatible shortcut returning plain text. */
export function inText(authors, year, opts = {}) { return citation(authors, year, opts).text; }

/** Convert a Crossref /works/{doi} "message" into form fields. */
export function fromCrossref(m) {
  const dp = (m.issued || m["published-print"] || m["published-online"] || {})["date-parts"]?.[0] || [];
  const person = (a) => (a.family ? { family: a.family, given: a.given || "" } : { group: a.name || "" });
  const authors = (m.author || []).map(person);
  const t = m.type || "";
  const type = t === "journal-article" ? "journal" : t === "book-chapter" ? "chapter" : /book|monograph/.test(t) ? "book" : t === "report" ? "report" : "journal";
  const out = {
    type, authors, year: dp[0] ? String(dp[0]) : "", title: (m.title || [""])[0] || "",
    volume: m.volume || "", issue: m.issue || "", pages: m.page || "", article: m["article-number"] || "",
    publisher: m.publisher || "", doi: m.DOI || "", edition: m["edition-number"] || "",
  };
  if (type === "journal") out.journal = (m["container-title"] || [""])[0] || "";
  if (type === "chapter") { out.bookTitle = (m["container-title"] || [""])[0] || ""; out.editors = (m.editor || []).map(person); }
  if (type === "book" && !authors.length && (m.editor || []).length) { out.authors = m.editor.map(person); out.editorsAsAuthors = true; }
  return out;
}

/* ---------------- Reference list formatter ---------------- */

export function cleanReference(line) {
  return String(line)
    .replace(/^\s*(\[\d+\]|\d+[.)]|[-*•])\s+/, "")
    .replace(/\s+/g, " ")
    .replace(/\bRetrieved from\s+(?=https?:)/i, "")
    .replace(/\bdoi:\s*(10\.\S+)/i, "https://doi.org/$1")
    .replace(/https?:\/\/dx\.doi\.org\//i, "https://doi.org/")
    .replace(/http:\/\/doi\.org\//i, "https://doi.org/")
    .trim();
}

/** Letter-by-letter key: "nothing precedes something", so "Brown, J." sorts before "Browning, A.". */
export function sortKey(ref) {
  const m = String(ref).match(/^(.+?)\s*\((\d{4}[a-z]?|n\.d\.|in press)[^)]*\)/i);
  const authorPart = (m ? m[1] : String(ref)).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const yearPart = m ? (m[2].toLowerCase() === "n.d." ? "0000" : m[2].toLowerCase() === "in press" ? "9999" : m[2]) : "";
  return authorPart.replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim() + " \u0000" + yearPart;
}

export function formatReferenceList(text) {
  const lines = String(text || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).filter((l) => !/^references?$/i.test(l)).map(cleanReference);
  const seen = new Set(); const out = [];
  for (const l of lines) { const k = l.toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push(l); } }
  return out.sort((a, b) => (sortKey(a) < sortKey(b) ? -1 : sortKey(a) > sortKey(b) ? 1 : 0));
}

/* ---------------- Checker ---------------- */

const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/g, "");

/** Parse a reference entry into author surnames (or the title for no-author works) and year. */
export function parseReference(ref) {
  const m = ref.match(/^(.+?)\s*\((\d{4}[a-z]?|n\.d\.|in press)(?:[^)]*)\)\.?/i);
  if (!m) return { ref, authors: [], year: null };
  let authorPart = m[1].replace(/\s*\((Eds?\.)\)\.?\s*$/, "").trim();
  const ellipsis = /\.\s\.\s\./.test(authorPart);
  const indiv = [...authorPart.matchAll(/(?:^|,\s*(?:&\s*)?|&\s*|\.\s\.\s\.\s*)([\p{L}'’][\p{L}'’\- ]*?),\s*(?:\p{Lu}\.[\s-]*)+/gu)].map((x) => x[1].trim());
  const authors = indiv.length ? indiv : [authorPart.replace(/\.\s*$/, "").trim()];
  return { ref, authors, year: m[2].toLowerCase(), ellipsis, group: !indiv.length, rest: ref.slice(m.index + m[0].length).trim() };
}

const COMMON = new Set(["the", "this", "that", "these", "those", "in", "on", "since", "during", "from", "by", "until", "before", "after", "research", "study", "studies", "data", "report", "survey", "census", "year", "years", "today", "now", "then", "but", "and", "also", "however", "covid", "january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december", "spring", "summer", "fall", "autumn", "winter", "term", "unit", "week", "page", "chapter", "figure", "table", "section"]);

/** Find in-text citations in body text. */
export function parseCitations(body) {
  const text = String(body || "");
  const out = [];
  const paren = /\(([^()]*?(?:\d{4}[a-z]?|n\.d\.|in press)[^()]*)\)/gi;
  let m;
  const taken = [];
  while ((m = paren.exec(text))) {
    let ok = false;
    for (const part of m[1].split(";")) {
      const pm = part.trim().match(/^(?:e\.g\.,?\s*|see(?: also)?\s+|cf\.\s+|as cited in\s+)?(.+?),\s*((?:\d{4}[a-z]?|n\.d\.|in press)(?:,\s*(?:\d{4}[a-z]?|n\.d\.))*)(.*)$/i);
      if (!pm || !/\p{L}/u.test(pm[1]) || /^(p|pp|para)\./.test(pm[1])) continue;
      ok = true;
      const names = pm[1].trim();
      const abbr = names.match(/\[([^\]]+)\]/);
      for (const y of pm[2].split(/,\s*/)) out.push({ kind: "parenthetical", names: names.replace(/\s*\[[^\]]+\]/, ""), abbr: abbr ? abbr[1] : null, year: y.toLowerCase(), rest: pm[3], index: m.index, raw: m[0] });
    }
    if (ok) taken.push([m.index, m.index + m[0].length]);
  }
  const narr = /((?:\p{Lu}[\p{L}'’\-]+)(?:,\s+\p{Lu}[\p{L}'’\-]+)*(?:,?\s+(?:and|&)\s+\p{Lu}[\p{L}'’\-]+|\s+et\.?\s+al\.?)?)\s+\((\d{4}[a-z]?|n\.d\.|in press)((?:,\s*(?:p|pp|para)\.[^)]*)?)\)/gu;
  while ((m = narr.exec(text))) {
    const idx = m.index + m[0].indexOf("(");
    if (taken.some(([a, b]) => idx >= a && idx < b)) continue;
    let names = m[1].trim(), start = m.index;
    // "However, Smith (2019)": a comma list without "and" is not an author list; keep the last name.
    if (names.includes(",") && !/\s(?:and|&)\s|et\.?\s+al/.test(names)) { const cut = names.lastIndexOf(",") + 1; start += m[0].indexOf(names) + cut; names = names.slice(cut).trim(); while (text[start] === " ") start++; }
    out.push({ kind: "narrative", names, year: m[2].toLowerCase(), rest: m[3], index: start, raw: text.slice(start, m.index + m[0].length) });
  }
  return out.sort((a, b) => a.index - b.index);
}

const firstName = (names) => names.split(/\s+(?:&|and)\s+|\s+et\.?\s+al|,/)[0].trim();

/**
 * Rule-based APA 7 checks. Returns [{level:"error"|"warn"|"info", rule, message, fix}].
 * Designed to avoid false alarms: uncertain findings are "warn" or "info", never "error".
 */
export function checkApa(body, refsText, { now = new Date() } = {}) {
  const issues = [];
  const add = (level, rule, message, fix = "") => issues.push({ level, rule, message, fix });
  const text = String(body || "");
  const refLines = String(refsText || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (refLines.length && /^(works cited|bibliography|reference list)$/i.test(refLines[0])) add("warn", "heading", "APA uses the label \"References\" (or \"Reference\" for a single entry).", "Rename the heading to References, bold and centered.");
  const refs = refLines.filter((l) => !/^(references?|works cited|bibliography|reference list)$/i.test(l)).map(parseReference);
  const cites = parseCitations(text);
  const maxYear = now.getFullYear() + 1;

  // Secondary sources (APA 7 §8.6): e.g. (Freud, 1923, as cited in Smith, 2020) or Freud (as cited in Smith, 2020).
  const secondaryRx = /(?:\(([^()]+?),\s*as cited in\s+([^()]+?,\s*(?:\d{4}[a-z]?|n\.d\.|in press))\)|(\p{Lu}[\p{L}'’\-]+(?:\s+(?:&|and)\s+\p{Lu}[\p{L}'’\-]+|\s+et al\.)?)\s*\((?:\d{4}[a-z]?,\s*)?as cited in\s+([^()]+?,\s*(?:\d{4}[a-z]?|n\.d\.|in press))\))/gu;
  const secondaryPrimaryNames = new Set();
  const secondaryCites = [];
  let sm;
  while ((sm = secondaryRx.exec(text))) {
    const primaryRaw = (sm[1] || sm[3] || "").trim();
    const secRaw = (sm[2] || sm[4] || "").trim();
    const primaryAuthor = firstName(primaryRaw.replace(/,\s*(?:\d{4}[a-z]?|n\.d\.|in press).*$/i, ""));
    const secMatch = secRaw.match(/^(.+?),\s*(\d{4}[a-z]?|n\.d\.|in press)$/i);
    if (primaryAuthor) secondaryPrimaryNames.add(norm(primaryAuthor));
    if (secMatch) secondaryCites.push({ raw: sm[0], primary: primaryAuthor, names: secMatch[1].trim(), year: secMatch[2].toLowerCase() });
  }

  // Abbreviations defined in first citations, e.g. (World Health Organization [WHO], 2020).
  const abbrMap = {};
  for (const c of cites) if (c.abbr) abbrMap[norm(c.abbr)] = c.names;
  const matchRef = (c) => {
    const first = norm(abbrMap[norm(firstName(c.names))] || firstName(c.names));
    if (!first) return null;
    return refs.find((r) => r.year === c.year && r.authors.length && (norm(r.authors[0]) === first || (r.group && norm(r.authors[0]).startsWith(first)) || (r.group && norm(firstName(c.names).replace(/[“”"]/g, "")).length > 3 && norm(r.authors[0]).startsWith(norm(firstName(c.names).replace(/[“”"]/g, ""))))));
  };

  const cited = new Set();
  for (const c of cites) {
    let r = matchRef(c);
    // "Moreover, Smith and Jones (2019)": drop leading words of a narrative list until it matches.
    if (!r && c.kind === "narrative" && c.names.includes(",")) {
      const parts = c.names.split(/,\s*/);
      for (let k = 1; k < parts.length && !r; k++) { const v = { ...c, names: parts.slice(k).join(", ").replace(/^(?:and|&)\s+/, "") }; r = matchRef(v); if (r) { c.names = v.names; c.raw = c.raw.slice(c.raw.indexOf(parts[k])); } }
    }
    if (!r) {
      const word = firstName(c.names).toLowerCase();
      if (c.kind === "narrative" && (COMMON.has(word) || !refs.length)) continue; // "In March (2020)" etc.
      if (secondaryPrimaryNames.has(norm(firstName(c.names))) && /as cited in/i.test(text)) continue;
      if (refs.length) add(c.kind === "parenthetical" ? "error" : "warn", "missing-reference", "No reference list entry matches " + c.raw + ".", "Add the reference, or check the author spelling and year (both must match).");
      continue;
    }
    cited.add(r);
    const n = r.authors.length + (r.ellipsis ? 1 : 0);
    const etal = /et\.?\s+al/.test(c.names);
    if (!r.group && n >= 3 && !etal) add("warn", "et-al", c.raw + " names several authors, but the source has " + (r.ellipsis ? "21+" : n) + ".", "From the first citation, use \"" + r.authors[0] + " et al.\"");
    if (!r.group && n <= 2 && etal) add("warn", "et-al", c.raw + " uses et al., but the source has " + n + " author" + (n === 1 ? "" : "s") + ".", n === 2 ? "Name both authors every time." : "Name the author.");
    if (c.kind === "narrative" && /\s&\s/.test(c.names)) add("warn", "ampersand", "Narrative citation " + c.raw + " uses \"&\".", "Outside parentheses write \"and\": " + c.names.replace(/\s&\s/, " and ") + " (" + c.year + ")");
    if (c.kind === "parenthetical" && /\sand\s/.test(c.names) && !r.group) add("warn", "ampersand", "Parenthetical citation " + c.raw + " uses \"and\".", "Inside parentheses use \"&\".");
  }
  for (const sc of secondaryCites) {
    const secRef = matchRef({ names: sc.names, year: sc.year });
    if (secRef) cited.add(secRef);
    else if (refs.length) add("error", "secondary-source", "Secondary citation " + sc.raw + " needs the secondary source (" + sc.names + ", " + sc.year + ") in your References.", "List only the source you actually read (" + sc.names + ", " + sc.year + "), not the original author.");
    const primRef = sc.primary ? refs.find((r) => r.authors.length && norm(r.authors[0]) === norm(sc.primary)) : null;
    if (primRef && !cited.has(primRef)) add("warn", "secondary-source", 'Secondary source rule (APA 7 §8.6): "' + short(primRef.ref, 55) + '" looks like the original work cited via "' + sc.names + '".', "In APA 7, include only the secondary source you read in References (unless you also read and cited the original work directly).");
    add("info", "secondary-source", "Secondary citation detected: " + sc.raw + ".", "Use secondary sources sparingly—when possible, find and cite the original source directly.");
  }
  for (const c of cites) if (/et\.\s+al|et\s+al(?!\.)/.test(c.names)) add("warn", "et-al-format", "\"" + c.names + "\": the abbreviation is \"et al.\" (period after al only).", "Write et al.");
  for (const c of cites) if (/^\d{4}/.test(c.year) && +c.year.slice(0, 4) > maxYear) add("warn", "year", "The year in " + c.raw + " is in the future.", "Check the publication year.");
  if (cites.length) for (const r of refs) if (!cited.has(r) && r.year) add("warn", "uncited", "Not cited in your text: " + short(r.ref), "Every reference must be cited at least once (and every citation needs a reference).");

  // Direct quotations: need a page/paragraph/time locator; 40+ words = block quotation.
  const quote = /(?:"|“)([^"“”]+)(?:"|”)/g; let q;
  while ((q = quote.exec(text))) {
    const words = q[1].trim().split(/\s+/).length;
    if (words < 4) continue; // scare quotes and terms
    const after = text.slice(q.index + q[0].length, q.index + q[0].length + 160).split(/(?<=[.!?])\s+(?=\p{Lu})/u)[0];
    const before = text.slice(Math.max(0, q.index - 160), q.index).split(/(?<=[.!?])\s+(?=\p{Lu})/u).pop();
    const scope = before + " " + after;
    if (!/\b(p|pp|para|paras)\.\s*\d|\bslide\s*\d|\bchapter\s*\d|\d{1,2}:\d{2}/i.test(scope)) add("warn", "quote-page", "Quotation \"" + q[1].slice(0, 45) + (q[1].length > 45 ? "…" : "") + "\" has no page or paragraph number.", "Add a locator in the citation, e.g. (Author, 2020, p. 14), (Author, 2020, para. 3) or a time stamp for videos.");
    if (words >= 40) add("info", "block-quote", "Quotation of " + words + " words: APA formats quotes of 40+ words as an indented block without quotation marks.", "Indent the whole quote 0.5 in and put the citation after the final punctuation.");
  }

  // Reference list.
  for (let i = 1; i < refs.length; i++) if (refs[i].year && refs[i - 1].year && sortKey(refs[i].ref) < sortKey(refs[i - 1].ref)) { add("error", "order", "References are not in alphabetical order: \"" + short(refs[i].ref, 40) + "\" should come before \"" + short(refs[i - 1].ref, 40) + "\".", "Sort by the first author's surname (letter by letter). The Tidy tab can sort it for you."); break; }
  let noLink = 0;
  for (const r of refs) {
    if (!r.year) { add("error", "year", "No date in parentheses after the author: " + short(r.ref), "Use (2020), (2020, March 5), (n.d.) or (in press)."); continue; }
    if (/^\d{4}/.test(r.year) && +r.year.slice(0, 4) > maxYear) add("warn", "year", "Future year in: " + short(r.ref), "Check the year.");
    if (!/https?:\/\/|doi\.org/i.test(r.ref)) noLink++;
    if (/\bdoi:\s*10\./i.test(r.ref) || /dx\.doi\.org/i.test(r.ref)) add("warn", "doi-format", "Old DOI format in: " + short(r.ref), "Write DOIs as https://doi.org/10.xxxx/...");
    if (/Retrieved from\s+https?:/i.test(r.ref)) add("warn", "retrieved", "\"Retrieved from\" is not used in APA 7: " + short(r.ref), "End with the URL. Use \"Retrieved Month Day, Year, from URL\" only for pages designed to change.");
    const authorZone = r.ref.split(/\(\d{4}|\(n\.d\./)[0];
    if (!r.group && !r.ellipsis && r.authors.length >= 2 && !/&/.test(authorZone)) add("warn", "ampersand", "No \"&\" before the last author: " + short(r.ref), "Use \", &\" before the final author in the reference list.");
    if (r.rest) {
      const title = r.rest.split(/\.\s|\?\s|\[/)[0];
      if (looksTitleCase(title)) add("info", "sentence-case", "Title looks like Title Case: \"" + short(title, 60) + "\"", "Use sentence case for article, book and webpage titles (keep proper nouns capitalised). Journal names stay in Title Case.");
    }
  }
  if (noLink) add("info", "doi-url", noLink + " reference" + (noLink === 1 ? " has" : "s have") + " no DOI or URL.", "Add a DOI (https://doi.org/...) whenever the work has one, and a URL for web sources. Print books and database articles without DOIs need neither.");
  if (refs.length) add("info", "hanging-indent", "Format: \"References\" bold and centered on a new page, double-spaced, 0.5 in hanging indent.", "Word: Paragraph → Special: Hanging. Google Docs: Format → Align & indent → Indentation options → Hanging.");
  if (!cites.length && text.trim().split(/\s+/).length > 30) add("warn", "no-citations", "No in-text citations found.", "If you used sources (including the unit reading), cite them as (Author, Year).");
  return issues;
}

function short(s, n = 70) { s = String(s); return s.length > n ? s.slice(0, n) + "…" : s; }
