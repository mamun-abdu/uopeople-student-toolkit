// APA 7 reference and citation helpers. Rule-based and heuristic: always review the output.

const MINOR = new Set(["a","an","and","as","at","but","by","for","if","in","nor","of","off","on","or","per","so","the","to","up","via","yet"]);

export function initials(given) {
  return String(given || "").trim().split(/\s+/).filter(Boolean)
    .map((part) => part.split("-").map((p) => p.replace(/\./g, "")).filter(Boolean).map((p) => p[0].toUpperCase() + ".").join("-"))
    .join(" ");
}

/** "Smith, J. A." or a group author name. */
export function formatAuthor(a) {
  if (!a) return "";
  if (a.group) return a.group.trim();
  const fam = String(a.family || "").trim();
  const ini = initials(a.given);
  return ini ? fam + ", " + ini : fam;
}

/** APA 7 author list: up to 20 authors, "&" before the last; 21+ = first 19, ellipsis, last. */
export function formatAuthors(authors) {
  const list = (authors || []).filter((a) => a && (a.group || a.family)).map(formatAuthor);
  if (!list.length) return "";
  if (list.length === 1) return list[0];
  if (list.length === 2) return list[0] + ", & " + list[1];
  if (list.length <= 20) return list.slice(0, -1).join(", ") + ", & " + list[list.length - 1];
  return list.slice(0, 19).join(", ") + ", . . . " + list[list.length - 1];
}

function surname(a) { return a.group ? a.group.trim() : String(a.family || "").trim(); }

/** In-text citation. narrative: "Smith and Lee (2020)"; parenthetical: "(Smith & Lee, 2020)". */
export function inText(authors, year, { narrative = false, page = "" } = {}) {
  const list = (authors || []).filter((a) => a && (a.group || a.family));
  const y = year ? String(year) : "n.d.";
  let names;
  if (!list.length) names = "";
  else if (list.length === 1) names = surname(list[0]);
  else if (list.length === 2) names = surname(list[0]) + (narrative ? " and " : " & ") + surname(list[1]);
  else names = surname(list[0]) + " et al.";
  const loc = page ? ", " + page : "";
  if (narrative) return names + " (" + y + loc + ")";
  return "(" + (names ? names + ", " : "") + y + loc + ")";
}

function isAcronym(w) { return /^[A-Z0-9]{2,}s?$/.test(w) || /[a-z][A-Z]/.test(w); }

/** Sentence case: keep acronyms and words after a colon capitalised. Proper nouns need a manual check. */
export function sentenceCase(title) {
  const t = String(title || "").trim().replace(/\s+/g, " ");
  let capNext = true;
  return t.split(" ").map((w) => {
    const core = w.replace(/^[^A-Za-z0-9]+/, "");
    let out = w;
    if (!isAcronym(core)) out = w.toLowerCase();
    if (capNext) out = out.replace(/[a-z]/, (c) => c.toUpperCase());
    capNext = /[:?!.]$/.test(w) || /—$/.test(w);
    return out;
  }).join(" ");
}

/** Title case for journal names: capitalise major words and any word of 4+ letters. */
export function titleCase(title) {
  const words = String(title || "").trim().replace(/\s+/g, " ").split(" ");
  return words.map((w, i) => {
    if (isAcronym(w)) return w;
    const lower = w.toLowerCase();
    const first = i === 0 || /[:?!]$/.test(words[i - 1] || "");
    if (!first && i !== words.length - 1 && MINOR.has(lower) && lower.length < 4) return lower;
    return lower.split("-").map((p) => p.replace(/[a-z]/, (c) => c.toUpperCase())).join("-");
  }).join(" ");
}

export function normalizeDoi(doi) {
  const d = String(doi || "").trim().replace(/^doi:\s*/i, "").replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");
  return d ? "https://doi.org/" + d : "";
}

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function dateText(d) {
  if (!d || !d.year) return "n.d.";
  let s = String(d.year);
  if (d.month) s += ", " + MONTHS[d.month - 1] + (d.day ? " " + d.day : "");
  return s;
}

function endDot(s) { s = String(s || "").trim(); return s && !/[.?!]$/.test(s) ? s + "." : s; }
function pages(p) { return String(p || "").trim().replace(/\s*-+\s*/g, "–"); }

/**
 * Build a reference entry. Returns {text, html}; html wraps italic parts in <i>.
 * type: "journal" | "book" | "webpage" | "report"
 */
export function formatReference(type, d) {
  const parts = []; // [text, italic]
  const push = (t, it = false) => t && parts.push([t, it]);
  const authors = formatAuthors(d.authors);
  const date = "(" + (type === "webpage" ? dateText(d.date || { year: d.year }) : (d.year || "n.d.")) + ").";
  const link = d.doi ? normalizeDoi(d.doi) : (d.url || "").trim();
  const title = d.keepTitleCase ? String(d.title || "").trim() : sentenceCase(d.title);
  if (authors) { push(endDot(authors) + " "); push(date + " "); }
  if (type === "journal") {
    if (!authors) { push(endDot(title) + " "); push(date + " "); } else push(endDot(title) + " ");
    if (d.journal) {
      push(titleCase(d.journal), true);
      if (d.volume) { push(", "); push(String(d.volume), true); }
      if (d.issue) push("(" + d.issue + ")");
      if (d.pages) push(", " + pages(d.pages));
      else if (d.article) push(", Article " + d.article);
      push(". ");
    }
  } else {
    const ed = d.edition && String(d.edition) !== "1" ? " (" + ordinal(d.edition) + " ed.)" : "";
    const rep = type === "report" && d.number ? " (" + d.number + ")" : "";
    if (!authors) { push(title, true); push(ed + rep + ". "); push(date + " "); }
    else { push(title, true); push(ed + rep + ". "); }
    const pub = type === "webpage" ? d.site : d.publisher;
    const authorName = (d.authors || [])[0]?.group?.trim();
    if (pub && pub.trim() !== authorName) push(endDot(pub.trim()) + " ");
    if (type === "webpage" && d.retrieved) push("Retrieved " + d.retrieved + ", from ");
  }
  if (link) push(link);
  const text = parts.map((p) => p[0]).join("").trim();
  const html = parts.map(([t, it]) => (it ? "<i>" + escapeHtml(t) + "</i>" : escapeHtml(t))).join("").trim();
  return { text, html };
}

function ordinal(n) {
  const v = parseInt(n, 10);
  if (!v) return String(n);
  const s = ["th","st","nd","rd"], m = v % 100;
  return v + (s[(m - 20) % 10] || s[m] || s[0]);
}

export function escapeHtml(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]); }

/** Convert a Crossref /works/{doi} "message" to journal fields. */
export function fromCrossref(m) {
  const dp = (m.issued || m["published-print"] || m["published-online"] || {})["date-parts"]?.[0] || [];
  const authors = (m.author || []).map((a) => (a.family ? { family: a.family, given: a.given || "" } : { group: a.name || "" }));
  const type = m.type === "journal-article" ? "journal" : /book/.test(m.type || "") ? "book" : m.type === "report" ? "report" : "journal";
  return {
    type, authors, year: dp[0] || "", title: (m.title || [""])[0], journal: (m["container-title"] || [""])[0],
    volume: m.volume || "", issue: m.issue || "", pages: m.page || "", article: m["article-number"] || "",
    publisher: m.publisher || "", doi: m.DOI || "",
  };
}

/* ---------------- Reference list cleaning ---------------- */

export function cleanReference(line) {
  return String(line)
    .replace(/^\s*(\[\d+\]|\d+[.)]|[-*•])\s+/, "")
    .replace(/\s+/g, " ")
    .replace(/\bRetrieved from\s+(?=https?:)/i, "")
    .replace(/\bdoi:\s*(10\.\S+)/i, "https://doi.org/$1")
    .replace(/https?:\/\/dx\.doi\.org\//i, "https://doi.org/")
    .trim();
}

function sortKey(ref) {
  return ref.replace(/^(The|A|An)\s+/, "").toLowerCase().replace(/[^a-z0-9 ,]/g, "").replace(/,/g, " ");
}

/** Split pasted text into references (one per line, or blank-line separated), clean, de-duplicate and sort. */
export function formatReferenceList(text) {
  const lines = String(text || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map(cleanReference);
  const seen = new Set(); const out = [];
  for (const l of lines) { const k = l.toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push(l); } }
  return out.sort((a, b) => (sortKey(a) < sortKey(b) ? -1 : sortKey(a) > sortKey(b) ? 1 : 0));
}

/* ---------------- Checker ---------------- */

/** Parse a reference entry: surnames of authors and the year. */
export function parseReference(ref) {
  const m = ref.match(/^(.+?)\s*\((\d{4}[a-z]?|n\.d\.)(?:[^)]*)\)/);
  if (!m) return { ref, authors: [], year: null };
  const authorPart = m[1];
  const indiv = [...authorPart.matchAll(/([A-Z][A-Za-zÀ-ÿ'’\- ]*?),\s*(?:[A-Z]\.[\s-]*)+/g)].map((x) => x[1].trim().replace(/^&\s*/, ""));
  const authors = indiv.length ? indiv : [authorPart.replace(/\.\s*$/, "").trim()];
  return { ref, authors, year: m[2], titleRest: ref.slice(m.index + m[0].length) };
}

/** Find in-text citations in body text. */
export function parseCitations(body) {
  const out = [];
  const paren = /\(([^()]*?(?:\d{4}[a-z]?|n\.d\.)[^()]*)\)/g;
  let m;
  while ((m = paren.exec(body))) {
    for (const part of m[1].split(";")) {
      const pm = part.trim().match(/^(?:e\.g\.,?\s*|see\s+)?(.+?),\s*(\d{4}[a-z]?|n\.d\.)(.*)$/);
      if (pm && /[A-Za-z]/.test(pm[1])) out.push({ kind: "parenthetical", names: pm[1].trim(), year: pm[2], rest: pm[3], index: m.index, raw: m[0] });
    }
  }
  const narr = /([A-Z][A-Za-zÀ-ÿ'’\-]+(?:\s+(?:and|&)\s+[A-Z][A-Za-zÀ-ÿ'’\-]+|\s+et\.?\s+al\.?)?)\s+\((\d{4}[a-z]?|n\.d\.)([^)]*)\)/g;
  while ((m = narr.exec(body))) out.push({ kind: "narrative", names: m[1].trim(), year: m[2], rest: m[3], index: m.index, raw: m[0] });
  return out;
}

function firstName(names) { return names.split(/\s+(?:&|and)\s+|\s+et\.?\s+al|,/)[0].trim(); }
function nameCount(names) { if (/et\.?\s+al/.test(names)) return 3; return names.split(/\s+(?:&|and)\s+|,\s*/).filter(Boolean).length; }
const norm = (s) => s.toLowerCase().replace(/[^a-zà-ÿ]/g, "");

/**
 * Rule-based APA 7 checks. Returns [{level:"error"|"warn"|"info", rule, message, fix}]
 */
export function checkApa(body, refsText, { now = new Date() } = {}) {
  const issues = [];
  const add = (level, rule, message, fix = "") => issues.push({ level, rule, message, fix });
  const refs = String(refsText || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).filter((l) => !/^references$/i.test(l)).map(parseReference);
  const cites = parseCitations(String(body || ""));
  const maxYear = now.getFullYear() + 1;

  const match = (c) => refs.find((r) => r.year && r.year === c.year && r.authors.length && norm(r.authors[0]) === norm(firstName(c.names)));

  const citedRefs = new Set();
  for (const c of cites) {
    const r = match(c);
    if (!r) add("error", "missing-reference", "Citation " + c.raw + " has no matching entry in the reference list.", "Add a reference for " + firstName(c.names) + " (" + c.year + ") or fix the spelling/year.");
    else {
      citedRefs.add(r);
      const n = r.authors.length;
      if (n >= 3 && !/et\.?\s+al/.test(c.names)) add("warn", "et-al", c.raw + " lists names for a source with " + n + " authors.", "APA 7 uses \"" + r.authors[0] + " et al.\" from the first citation for 3+ authors.");
      if (n <= 2 && /et\.?\s+al/.test(c.names)) add("warn", "et-al", c.raw + " uses et al. but the source has " + n + " author(s).", "Name " + (n === 2 ? "both authors" : "the author") + " instead.");
    }
    if (/et\.\s+al|et\s+al(?!\.)/.test(c.names)) add("warn", "et-al-format", "\"" + c.names + "\" should be written \"et al.\" (no period after et).", "Write: et al.");
    if (c.kind === "narrative" && /\s&\s/.test(c.names)) add("warn", "ampersand", "Narrative citation " + c.raw + " uses \"&\".", "Use \"and\" outside parentheses: " + c.names.replace(/\s&\s/, " and ") + " (" + c.year + ")");
    if (c.kind === "parenthetical" && /\sand\s/.test(c.names)) add("warn", "ampersand", "Parenthetical citation " + c.raw + " uses \"and\".", "Use \"&\" inside parentheses.");
    if (/^\d{4}/.test(c.year) && (+c.year.slice(0, 4) > maxYear || +c.year.slice(0, 4) < 1500)) add("warn", "year", "Unusual year in " + c.raw + ".", "Check the publication year.");
  }
  for (const r of refs) if (!citedRefs.has(r) && cites.length) add("warn", "uncited", "Reference not cited in the text: " + r.ref.slice(0, 90) + (r.ref.length > 90 ? "…" : ""), "Cite it in the text or remove it from the list.");

  // Quotes need page or paragraph numbers.
  const quote = /["“]([^"”]{8,})["”]\s*(\([^()]*\))?/g; let q;
  while ((q = quote.exec(String(body || "")))) {
    const after = (q[2] || "") + String(body).slice(q.index + q[0].length, q.index + q[0].length + 3);
    const near = String(body).slice(Math.max(0, q.index - 120), q.index) + (q[2] || "");
    const hasCite = /\(\s*[^()]*\d{4}|\(n\.d\./.test(near + after);
    const hasLoc = /\b(p|pp|para)\.\s*\d+/.test((q[2] || "") + String(body).slice(Math.max(0, q.index - 120), q.index + q[0].length + 40));
    if (!hasLoc) add("warn", "quote-page", "Direct quote \"" + q[1].slice(0, 50) + (q[1].length > 50 ? "…" : "") + "\" has no page or paragraph number.", hasCite ? "Add p. # (or para. #) to the citation, e.g. (Smith, 2020, p. 14)." : "Cite the source with a page number, e.g. (Smith, 2020, p. 14).");
  }

  // Reference list checks.
  const keys = refs.map((r) => sortKey(r.ref));
  for (let i = 1; i < keys.length; i++) if (keys[i] < keys[i - 1]) { add("error", "order", "Reference list is not in alphabetical order (\"" + refs[i].ref.slice(0, 40) + "…\").", "Sort entries by the first author's surname. The Reference Formatter can do this."); break; }
  for (const r of refs) {
    const short = r.ref.slice(0, 60) + (r.ref.length > 60 ? "…" : "");
    if (!r.year) add("error", "year", "No (Year) found after the author in: " + short, "Use (2020), (2020, March 5) or (n.d.).");
    else if (/^\d{4}/.test(r.year) && +r.year.slice(0, 4) > maxYear) add("warn", "year", "Year looks wrong in: " + short, "Check the year.");
    if (!/https?:\/\/|doi\.org/i.test(r.ref)) add("info", "doi-url", "No DOI or URL in: " + short, "Add the DOI as https://doi.org/... (journal articles) or the URL for web sources, if available.");
    if (/\bdoi:\s*10\./i.test(r.ref)) add("warn", "doi-format", "Old DOI format in: " + short, "Write DOIs as https://doi.org/10.xxxx/...");
    if (/Retrieved from\s+https?:/i.test(r.ref)) add("warn", "retrieved", "\"Retrieved from\" is not used in APA 7 (unless a retrieval date is given): " + short, "Just end with the URL.");
    if (r.titleRest) {
      const title = r.titleRest.replace(/^[.\s]+/, "").split(/\.\s/)[0];
      const words = title.split(/\s+/).slice(1).filter((w) => /^[A-Za-z]{4,}$/.test(w));
      const caps = words.filter((w) => /^[A-Z][a-z]/.test(w)).length;
      if (words.length >= 3 && caps / words.length > 0.6) add("info", "sentence-case", "Title may be in Title Case: \"" + title.slice(0, 60) + "\"", "Article, book and web page titles use sentence case (capitalise only the first word, the first word after a colon, and proper nouns). Journal names stay in Title Case.");
    }
    const ampCount = (r.ref.split("(")[0].match(/,\s*[A-Z]\.(?:\s?[A-Z]\.)*/g) || []).length;
    if (ampCount >= 2 && !/&/.test(r.ref.split("(")[0])) add("warn", "ampersand", "Multiple authors without \"&\" before the last author: " + short, "Use \", &\" before the final author in the reference list.");
  }
  if (refs.length) add("info", "hanging-indent", "Reminder: format the reference list with a 0.5 inch hanging indent, double-spaced, under a bold centred \"References\" heading.", "In Word: Paragraph → Indentation → Special: Hanging, 0.5\". In Google Docs: Format → Align & indent → Indentation options → Hanging.");
  if (!cites.length && String(body || "").trim()) add("warn", "no-citations", "No in-text citations found in your text.", "Discussion posts and assignments that use sources need in-text citations like (Author, Year).");
  return issues;
}
