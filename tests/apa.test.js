import { test } from "node:test";
import assert from "node:assert/strict";
import { formatReference as ref, citation, formatAuthors, formatEditors, initials, sentenceCase, titleCase, normalizeDoi, checkApa, parseCitations, parseReference, formatReferenceList, fromCrossref } from "../js/lib/apa.js";

// Expected strings are copied from APA Style reference examples (apastyle.apa.org), verified 2026-12-16.
const P = (family, given) => ({ family, given });

test("journal article: 5 authors, issue, page range, DOI (APA example 1)", () => {
  const r = ref("journal", { authors: [P("Grady", "J. S."), P("Her", "M."), P("Moreno", "G."), P("Perez", "C."), P("Yelinek", "J.")], year: 2019, title: "Emotions in storybooks: A comparison of storybooks that represent ethnic and racial groups in the United States", keep: ["United", "States"], journal: "Psychology of Popular Media Culture", volume: 8, issue: 3, pages: "207-217", doi: "10.1037/ppm0000185" });
  assert.equal(r.text, "Grady, J. S., Her, M., Moreno, G., Perez, C., & Yelinek, J. (2019). Emotions in storybooks: A comparison of storybooks that represent ethnic and racial groups in the United States. Psychology of Popular Media Culture, 8(3), 207–217. https://doi.org/10.1037/ppm0000185");
  assert.match(r.html, /<i>Psychology of Popular Media Culture<\/i>, <i>8<\/i>\(3\), 207–217/);
  assert.doesNotMatch(r.html, /<i>Emotions/); // article titles are not italic
});

test("journal article: two authors, DOI case kept (APA example)", () => {
  const r = ref("journal", { authors: [P("Rybaczewska", "M."), P("Sparks", "L.")], year: 2022, title: "Ageing consumers and e-commerce activities", journal: "Ageing and Society", volume: 42, issue: 8, pages: "1879–1898", doi: "https://doi.org/10.1017/S0144686X20001932" });
  assert.equal(r.text, "Rybaczewska, M., & Sparks, L. (2022). Ageing consumers and e-commerce activities. Ageing and Society, 42(8), 1879–1898. https://doi.org/10.1017/S0144686X20001932");
});

test("journal article with article number and no pages", () => {
  const r = ref("journal", { authors: [P("Jerrentrup", "A.")], year: 2018, title: "Teaching medical students", journal: "PLOS ONE", volume: 13, issue: 1, article: "e0190966", doi: "10.1371/journal.pone.0190966" });
  assert.equal(r.text, "Jerrentrup, A. (2018). Teaching medical students. PLOS ONE, 13(1), Article e0190966. https://doi.org/10.1371/journal.pone.0190966");
});

test("authored book with edition and DOI (APA example)", () => {
  const r = ref("book", { authors: [P("Jackson", "L. M.")], year: 2019, title: "The psychology of prejudice: From attitudes to social action", edition: 2, publisher: "American Psychological Association", doi: "10.1037/0000168-000" });
  assert.equal(r.text, "Jackson, L. M. (2019). The psychology of prejudice: From attitudes to social action (2nd ed.). American Psychological Association. https://doi.org/10.1037/0000168-000");
  assert.match(r.html, /^Jackson, L\. M\. \(2019\)\. <i>The psychology of prejudice: From attitudes to social action<\/i> \(2nd ed\.\)\./);
});

test("print book without DOI (APA example)", () => {
  assert.equal(ref("book", { authors: [P("Sapolsky", "R. M.")], year: 2017, title: "Behave: The biology of humans at our best and worst", publisher: "Penguin Books" }).text, "Sapolsky, R. M. (2017). Behave: The biology of humans at our best and worst. Penguin Books.");
});

test("edited book: (Ed.) and (Eds.) (APA examples)", () => {
  assert.equal(ref("book", { authors: [P("Kesharwani", "P.")], editorsAsAuthors: true, year: 2020, title: "Nanotechnology based approaches for tuberculosis treatment", publisher: "Academic Press" }).text, "Kesharwani, P. (Ed.). (2020). Nanotechnology based approaches for tuberculosis treatment. Academic Press.");
  assert.equal(ref("book", { authors: [P("Hygum", "E."), P("Pedersen", "P. M.")], editorsAsAuthors: true, year: 2010, title: "Early childhood education: Values and practices in Denmark", keep: ["Denmark"], publisher: "Hans Reitzels Forlag", url: "https://earlychildhoodeducation.digi.hansreitzel.dk/" }).text, "Hygum, E., & Pedersen, P. M. (Eds.). (2010). Early childhood education: Values and practices in Denmark. Hans Reitzels Forlag. https://earlychildhoodeducation.digi.hansreitzel.dk/");
});

test("chapter in an edited book (APA examples)", () => {
  const a = ref("chapter", { authors: [P("Aron", "L."), P("Botella", "M."), P("Lubart", "T.")], year: 2019, title: "Culinary arts: Talent and their development", editors: [P("Subotnik", "R. F."), P("Olszewski-Kubilius", "P."), P("Worrell", "F. C.")], bookTitle: "The psychology of high performance: Developing human potential into domain-specific talent", pages: "345-359", publisher: "American Psychological Association", doi: "10.1037/0000120-016" });
  assert.equal(a.text, "Aron, L., Botella, M., & Lubart, T. (2019). Culinary arts: Talent and their development. In R. F. Subotnik, P. Olszewski-Kubilius, & F. C. Worrell (Eds.), The psychology of high performance: Developing human potential into domain-specific talent (pp. 345–359). American Psychological Association. https://doi.org/10.1037/0000120-016");
  const d = ref("chapter", { authors: [P("Dillard", "J. P.")], year: 2020, title: "Currents in the study of persuasion", editors: [P("Oliver", "M. B."), P("Raney", "A. A."), P("Bryant", "J.")], bookTitle: "Media effects: Advances in theory and research", edition: 4, pages: "115–129", publisher: "Routledge" });
  assert.equal(d.text, "Dillard, J. P. (2020). Currents in the study of persuasion. In M. B. Oliver, A. A. Raney, & J. Bryant (Eds.), Media effects: Advances in theory and research (4th ed., pp. 115–129). Routledge.");
  const th = ref("chapter", { authors: [P("Thestrup", "K.")], year: 2010, title: "To transform, to communicate, to play—The experimenting community in action", editors: [P("Hygum", "E."), P("Pedersen", "P. M.")], bookTitle: "Early childhood education: Values and practices in Denmark", keep: ["Denmark"], publisher: "Hans Reitzels Forlag" });
  assert.match(th.text, /to play—The experimenting community in action\. In E\. Hygum & P\. M\. Pedersen \(Eds\.\), Early childhood/);
});

test("webpage: group author equal to site name omits the site (APA example)", () => {
  assert.equal(ref("webpage", { authors: [{ group: "World Health Organization" }], year: 2018, month: 5, day: 24, title: "The top 10 causes of death", site: "World Health Organization", url: "https://www.who.int/news-room/fact-sheets/detail/the-top-10-causes-of-death" }).text, "World Health Organization. (2018, May 24). The top 10 causes of death. https://www.who.int/news-room/fact-sheets/detail/the-top-10-causes-of-death");
});

test("webpage: individual author with site name (APA example)", () => {
  const r = ref("webpage", { authors: [P("Schaeffer", "K.")], year: 2021, month: 10, day: 1, title: "What we know about online learning and the homework gap amid the pandemic", site: "Pew Research Center", url: "https://www.pewresearch.org/fact-tank/2021/10/01/what-we-know-about-online-learning-and-the-homework-gap-amid-the-pandemic/" });
  assert.equal(r.text, "Schaeffer, K. (2021, October 1). What we know about online learning and the homework gap amid the pandemic. Pew Research Center. https://www.pewresearch.org/fact-tank/2021/10/01/what-we-know-about-online-learning-and-the-homework-gap-amid-the-pandemic/");
  assert.match(r.html, /<i>What we know/);
});

test("webpage: month-only date and parent agency as site (APA example)", () => {
  assert.equal(ref("webpage", { authors: [{ group: "National Institute of Mental Health" }], year: 2018, month: 7, title: "Anxiety disorders", site: "U.S. Department of Health and Human Services, National Institutes of Health", url: "https://www.nimh.nih.gov/health/topics/anxiety-disorders/index.shtml" }).text, "National Institute of Mental Health. (2018, July). Anxiety disorders. U.S. Department of Health and Human Services, National Institutes of Health. https://www.nimh.nih.gov/health/topics/anxiety-disorders/index.shtml");
});

test("webpage: n.d. with retrieval date for changing content (APA example)", () => {
  assert.equal(ref("webpage", { authors: [{ group: "U.S. Census Bureau" }], title: "U.S. and world population clock", keepTitle: true, site: "U.S. Department of Commerce", url: "https://www.census.gov/popclock/", retrieved: "January 9, 2020" }).text, "U.S. Census Bureau. (n.d.). U.S. and world population clock. U.S. Department of Commerce. Retrieved January 9, 2020, from https://www.census.gov/popclock/");
});

test("webpage without author: title moves to the author position (APA missing-information table)", () => {
  const r = ref("webpage", { year: 2019, month: 3, day: 5, title: "Study tips for online learners", site: "Example Site", url: "https://example.org/tips" });
  assert.equal(r.text, "Study tips for online learners. (2019, March 5). Example Site. https://example.org/tips");
  assert.equal(citation([], 2019, { type: "webpage", title: "Study tips for online learners" }).html, "(<i>Study Tips for Online Learners</i>, 2019)");
  assert.equal(citation([], 2019, { type: "journal", title: "Study tips" }).text, "(“Study Tips,” 2019)");
  assert.equal(citation([], 2019, { type: "journal", title: "Study tips", narrative: true }).text, "“Study Tips” (2019)");
});

test("report by a government agency with report number (APA example)", () => {
  assert.equal(ref("report", { authors: [{ group: "National Cancer Institute" }], year: 2019, title: "Taking time: Support for people with cancer", number: "NIH Publication No. 18-2059", publisher: "U.S. Department of Health and Human Services, National Institutes of Health", url: "https://www.cancer.gov/publications/patient-education/takingtime.pdf" }).text, "National Cancer Institute. (2019). Taking time: Support for people with cancer (NIH Publication No. 18-2059). U.S. Department of Health and Human Services, National Institutes of Health. https://www.cancer.gov/publications/patient-education/takingtime.pdf");
});

test("YouTube video (APA example)", () => {
  const r = ref("video", { authors: [{ group: "Harvard University" }], year: 2019, month: 8, day: 28, title: "Soft robotic gripper for jellyfish", url: "https://www.youtube.com/watch?v=guRoWTYfxMs" });
  assert.equal(r.text, "Harvard University. (2019, August 28). Soft robotic gripper for jellyfish [Video]. YouTube. https://www.youtube.com/watch?v=guRoWTYfxMs");
  assert.match(r.html, /<i>Soft robotic gripper for jellyfish<\/i> \[Video\]\. YouTube\./);
});

test("slides / course material from an LMS (APA classroom sources example)", () => {
  assert.equal(ref("slides", { authors: [P("Mack", "R."), P("Spake", "G.")], year: 2018, title: "Citing open source images and formatting references for presentations", site: "Canvas@FNU", url: "https://fnu.onelogin.com/login" }).text, "Mack, R., & Spake, G. (2018). Citing open source images and formatting references for presentations [PowerPoint slides]. Canvas@FNU. https://fnu.onelogin.com/login");
  assert.equal(ref("slides", { authors: [P("Jones", "J.")], year: 2016, month: 3, day: 23, title: "Guided reading: Making the most of it", site: "SlideShare", url: "https://www.slideshare.net/hellojenjones/guided-reading-making-the-most-of-it" }).text, "Jones, J. (2016, March 23). Guided reading: Making the most of it [PowerPoint slides]. SlideShare. https://www.slideshare.net/hellojenjones/guided-reading-making-the-most-of-it");
  assert.match(ref("slides", { authors: [P("Lee", "K.")], year: 2024, title: "Unit 3 notes", description: "Lecture notes", site: "Example LMS", url: "https://lms.example.edu/login" }).text, /\[Lecture notes\]\. Example LMS\./);
});

test("author lists: 1, 2, 3-20 and 21+ (APA author rules)", () => {
  assert.equal(formatAuthors([P("Author", "A. A.")]), "Author, A. A.");
  assert.equal(formatAuthors([P("Author", "A. A."), P("Author", "B. B.")]), "Author, A. A., & Author, B. B.");
  assert.equal(formatAuthors([P("Author", "A. A."), P("Author", "B. B."), P("Author", "C. C.")]), "Author, A. A., Author, B. B., & Author, C. C.");
  const L = "ABCDEFGHIJKLMNOPQRS".split("").map((c) => P("Author", c + ". " + c + "."));
  const twenty = [...L, P("Author", "T. T.")];
  assert.match(formatAuthors(twenty), /Author, S\. S\., & Author, T\. T\.$/);
  const many = [...L, P("Author", "T. T."), P("Author", "U. U."), P("Author", "Z. Z.")];
  assert.equal(formatAuthors(many), "Author, A. A., Author, B. B., Author, C. C., Author, D. D., Author, E. E., Author, F. F., Author, G. G., Author, H. H., Author, I. I., Author, J. J., Author, K. K., Author, L. L., Author, M. M., Author, N. N., Author, O. O., Author, P. P., Author, Q. Q., Author, R. R., Author, S. S., . . . Author, Z. Z.");
  assert.equal(formatAuthors([P("Santos-García", "Sara"), P("Velasco Rodríguez", "María Luisa")]), "Santos-García, S., & Velasco Rodríguez, M. L.");
  assert.equal(formatAuthors([P("van der Waal", "P. N.")]), "van der Waal, P. N.");
  assert.equal(initials("Jean-Paul"), "J.-P.");
  assert.equal(formatEditors([P("Hygum", "E."), P("Pedersen", "P. M.")]), "E. Hygum & P. M. Pedersen");
});

test("in-text citations: 1, 2, 3+ authors, narrative vs parenthetical, locators (APA author-date table)", () => {
  assert.equal(citation([P("Luna", "A")], 2020).text, "(Luna, 2020)");
  assert.equal(citation([P("Luna", "A")], 2020, { narrative: true }).text, "Luna (2020)");
  assert.equal(citation([P("Salas", "A"), P("D’Agostino", "B")], 2020).text, "(Salas & D’Agostino, 2020)");
  assert.equal(citation([P("Salas", "A"), P("D’Agostino", "B")], 2020, { narrative: true }).text, "Salas and D’Agostino (2020)");
  assert.equal(citation([P("Martin", "A"), P("B", "B"), P("C", "C")], 2020).text, "(Martin et al., 2020)");
  assert.equal(citation([P("Martin", "A"), P("B", "B"), P("C", "C")], 2020, { narrative: true }).text, "Martin et al. (2020)");
  assert.equal(citation([P("Ervin", "A"), P("B", "B"), P("C", "C")], 2018, { page: "p. 470" }).text, "(Ervin et al., 2018, p. 470)");
  assert.equal(citation([P("Luna", "A")], null).text, "(Luna, n.d.)");
  assert.equal(citation([{ group: "Stanford University" }], 2020).text, "(Stanford University, 2020)");
});

test("group author abbreviations (APA author-date table)", () => {
  const g = [{ group: "National Institute of Mental Health", abbr: "NIMH" }];
  assert.equal(citation(g, 2020, { first: true }).text, "(National Institute of Mental Health [NIMH], 2020)");
  assert.equal(citation(g, 2020, { first: true, narrative: true }).text, "National Institute of Mental Health (NIMH, 2020)");
  assert.equal(citation(g, 2020).text, "(NIMH, 2020)");
  assert.equal(citation(g, 2020, { narrative: true }).text, "NIMH (2020)");
});

test("sentence case keeps acronyms, proper nouns, numbered nouns; title case for journals", () => {
  assert.equal(sentenceCase("Using SQL In The Cloud: Best Practices"), "Using SQL in the cloud: Best practices");
  assert.equal(sentenceCase("Learning Online In Bangladesh During Phase 2", { keep: ["Bangladesh"] }), "Learning online in Bangladesh during Phase 2");
  assert.equal(sentenceCase("emotions in storybooks: a comparison"), "Emotions in storybooks: A comparison");
  assert.equal(sentenceCase("Effects of the iPhone on sleep"), "Effects of the iPhone on sleep"); // already sentence case: kept
  assert.equal(titleCase("journal of online learning"), "Journal of Online Learning");
  assert.equal(titleCase("ageing and society"), "Ageing and Society");
  assert.equal(normalizeDoi("doi:10.1037/xyz"), "https://doi.org/10.1037/xyz");
  assert.equal(normalizeDoi("http://dx.doi.org/10.1037/xyz"), "https://doi.org/10.1037/xyz");
});

test("Crossref mapping for articles, chapters and edited books", () => {
  const a = fromCrossref({ type: "journal-article", author: [{ family: "Doe", given: "Jane" }], issued: { "date-parts": [[2021, 5]] }, title: ["X"], "container-title": ["Y"], volume: "2", DOI: "10.1/z" });
  assert.equal(a.year, "2021"); assert.equal(a.journal, "Y"); assert.equal(a.type, "journal");
  const c = fromCrossref({ type: "book-chapter", author: [{ family: "A", given: "B" }], editor: [{ family: "E", given: "F" }], issued: { "date-parts": [[2019]] }, title: ["Ch"], "container-title": ["Book"], page: "1-9" });
  assert.equal(c.type, "chapter"); assert.equal(c.bookTitle, "Book"); assert.equal(c.editors[0].family, "E");
  const b = fromCrossref({ type: "edited-book", editor: [{ family: "K", given: "P" }], issued: { "date-parts": [[2020]] }, title: ["Nano"] });
  assert.equal(b.editorsAsAuthors, true);
});

/* ---------- Checker ---------- */

const rules = (body, refs) => checkApa(body, refs, { now: new Date("2026-12-16") }).map((i) => i.rule);

test("checker: a correct post produces no errors or warnings", () => {
  const body = "Routines matter in online study (Grady et al., 2019). Rybaczewska and Sparks (2022) describe older shoppers, and the WHO lists leading causes of death (World Health Organization [WHO], 2018). Later work agrees (WHO, 2018). As Jackson (2019) wrote, \"prejudice is learned early in life\" (p. 12).";
  const refs = "References\nGrady, J. S., Her, M., Moreno, G., Perez, C., & Yelinek, J. (2019). Emotions in storybooks: A comparison of storybooks that represent ethnic and racial groups in the United States. Psychology of Popular Media Culture, 8(3), 207–217. https://doi.org/10.1037/ppm0000185\nJackson, L. M. (2019). The psychology of prejudice: From attitudes to social action (2nd ed.). American Psychological Association. https://doi.org/10.1037/0000168-000\nRybaczewska, M., & Sparks, L. (2022). Ageing consumers and e-commerce activities. Ageing and Society, 42(8), 1879–1898. https://doi.org/10.1017/S0144686X20001932\nWorld Health Organization. (2018, May 24). The top 10 causes of death. https://www.who.int/news-room/fact-sheets/detail/the-top-10-causes-of-death";
  const found = checkApa(body, refs, { now: new Date("2026-12-16") }).filter((i) => i.level !== "info");
  assert.deepEqual(found, []);
});

test("checker: catches the common mistakes", () => {
  const body = "Smith & Lee (2020) argue this. Others agree (Brown, Green, & White, 2018). One study (Khan et al., 2021) differs. \"Learning online needs real discipline\" (Patel, 2019). See also Jones et. al. (2017).";
  const refs = "Smith, J., & Lee, A. (2020). A title here. Journal, 1(1), 1–2. https://doi.org/1\nBrown, A., Green, B., & White, C. (2018). Another Great Title About Online Learning. Pub.\nKhan, R. (2021). Solo work. Pub. Retrieved from https://x.org\nAdams, Z., Baker, Y. (2017). Old. Pub.\nPatel, Q. (2019). Discipline. Pub. doi:10.1/abc\nJones, A., Ray, B., & Cole, C. (2017). T. Pub.";
  const r = rules(body, refs);
  for (const x of ["ampersand", "et-al", "et-al-format", "order", "quote-page", "uncited", "sentence-case", "retrieved", "doi-format", "hanging-indent"]) assert.ok(r.includes(x), x);
  assert.ok(rules("A claim (Nobody, 2020).", "Smith, J. (2020). T. Pub.").includes("missing-reference"));
});

test("checker: avoids false positives", () => {
  // Capitalised words before a year that are not citations, scare quotes, 21+ authors, years list.
  const body = "In March (2020) classes moved online. This \"new normal\" stayed. Research (2021) shows little. Lee (2019, 2020) agrees (Lee, 2019, 2020; Ochoa et al., 2021).";
  const many = Array.from({ length: 19 }, (_, i) => "Ochoa" + (i ? String.fromCharCode(65 + i) : "") + ", A.").join(", ") + ", . . . Zed, Z. (2021). Big team. Pub.";
  const refs = "Lee, K. (2019). One. Pub.\nLee, K. (2020). Two. Pub.\n" + many;
  const found = checkApa(body, refs, { now: new Date("2026-12-16") }).filter((i) => i.level !== "info").map((i) => i.rule + ": " + i.message);
  assert.deepEqual(found, []);
});

test("checker: 40+ word quotations are flagged as block quotes", () => {
  const long = Array.from({ length: 42 }, (_, i) => "word" + i).join(" ");
  assert.ok(rules("\"" + long + "\" (Lee, 2019, p. 3).", "Lee, K. (2019). One. Pub.").includes("block-quote"));
});

test("citation parser handles prefixes, page locators and multiple works", () => {
  const c = parseCitations("(e.g., Smith, 2020, p. 4; see also Lee & Park, 2019a)");
  assert.deepEqual(c.map((x) => [x.names, x.year]), [["Smith", "2020"], ["Lee & Park", "2019a"]]);
  assert.deepEqual(parseReference("Kesharwani, P. (Ed.). (2020). Nano. Academic Press.").authors, ["Kesharwani"]);
  assert.deepEqual(parseReference("Santos-García, S., & Velasco Rodríguez, M. L. (2020). T.").authors, ["Santos-García", "Velasco Rodríguez"]);
});

test("reference formatter: cleans, de-duplicates and sorts letter by letter", () => {
  const out = formatReferenceList("References\n2. Browning, A. (2020). T. doi:10.1/abc\n1. Brown, J. (2019). Retrieved from https://x.org\n1. Brown, J. (2019). Retrieved from https://x.org\nBrown, J. (2018). Earlier. Pub.");
  assert.deepEqual(out, ["Brown, J. (2018). Earlier. Pub.", "Brown, J. (2019). https://x.org", "Browning, A. (2020). T. https://doi.org/10.1/abc"]);
});

test("sentence case: colon followed by A, multi-word proper nouns, labelled nouns", () => {
  assert.equal(sentenceCase("Emotions in Storybooks: A Comparison of Storybooks That Represent Ethnic and Racial Groups in the United States", { keep: ["United States"] }),
    "Emotions in storybooks: A comparison of storybooks that represent ethnic and racial groups in the United States");
  assert.equal(sentenceCase("Results of Experiment 2 and Group B Outcomes"), "Results of Experiment 2 and Group B outcomes");
  assert.equal(sentenceCase("Toward a Theory of Learning"), "Toward a theory of learning");
});

test("checker: narrative author lists and sentence adverbs", () => {
  const refs = "Brown, E., Diaz, F., & Chen, G. (2020). Self-regulation online. Online Learning, 24(1), 1–15. https://doi.org/10.0000/x\nSmith, A., & Jones, B. (2019). Deadlines and completion. Journal of Distance Education, 4(2), 10–20. https://doi.org/10.0000/y";
  const a = checkApa("Brown, Diaz, and Chen (2020) disagree with Smith and Jones (2019).", refs);
  assert.ok(!a.some((i) => i.rule === "missing-reference"), "the three-author list matches Brown et al.");
  assert.ok(a.some((i) => i.rule === "et-al" && /Brown et al\./.test(i.fix)), "suggests et al. from the first citation");
  const b = checkApa("However, Smith and Jones (2019) found it. Moreover, Brown et al. (2020) agreed.", refs);
  assert.ok(!b.some((i) => i.rule === "missing-reference" || i.rule === "et-al"), JSON.stringify(b.filter((i) => i.level !== "info")));
  const c = checkApa("Moreover, Smith and Jones (2019) found it, as did Brown et al. (2020).", refs);
  assert.ok(!c.some((i) => i.rule === "missing-reference"));
});
