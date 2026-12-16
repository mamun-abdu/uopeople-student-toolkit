<div align="center">

<img src="assets/logo.svg" width="84" alt="Kalam logo: a pen nib with a clock hand at 11:55">

# Kalam

### The unofficial UoPeople student toolkit

Plan your degree, find the grade you need, cite in APA 7 and beat the Wednesday 11:55 deadline.<br>
Free, open source, works offline. Your data never leaves your browser.

[**Open Kalam →**](https://mamun-abdu.github.io/uopeople-student-toolkit/)

[![Tests](https://github.com/mamun-abdu/uopeople-student-toolkit/actions/workflows/test.yml/badge.svg)](https://github.com/mamun-abdu/uopeople-student-toolkit/actions/workflows/test.yml)
[![Deploy](https://github.com/mamun-abdu/uopeople-student-toolkit/actions/workflows/pages.yml/badge.svg)](https://github.com/mamun-abdu/uopeople-student-toolkit/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-1e5b47.svg)](LICENSE)
![No tracking](https://img.shields.io/badge/tracking-none-1e5b47)
![Works offline](https://img.shields.io/badge/PWA-works%20offline-e8a317)

<img src="docs/screenshots/demo.gif" width="860" alt="Kalam demo: the Today dashboard, finding Cite Kit with Ctrl K, building an APA 7 reference, the reference page preview, Grade Compass and the 11:55 Clock">

</div>

> [!IMPORTANT]
> **Unofficial.** Kalam is a student project. It is not affiliated with, endorsed by, or connected to University of the People. Your official Learning Pathway, degree audit, syllabus and the UoPeople Catalog always win.

## Why Kalam?

*Kalam* means “pen” in Bangla, Hindi and Urdu (from the Arabic *qalam*). It's what I wished I had in my first UoPeople term: one place that answers the questions every student asks each week.

- How many credits do I have left, and when will I graduate?
- What do I need on the rest of this course to get a B?
- Is my APA right?
- When exactly is Wednesday 11:55 PM where I live?

Every rule and number comes from an official UoPeople document or apastyle.apa.org, with the link and the date it was checked. Anything that isn't official is labelled and can be edited.

## Tools

| | Tool | What it does |
|---|---|---|
| **Plan** | **Pathway** | Tick finished, in-progress and transferred courses. Get a term-by-term plan in prerequisite order, your expected final term, a what-if for 1–4 courses per term and break terms, remaining fees, Sophia transfer matches, and a print or PDF version. |
| | **Grade Compass** | Paste your grades page (desktop or mobile copy). See your real current grade (graded work only), the most you can still get, and the average you need on what's left for every letter. It tells you when a grade is guaranteed or out of reach. |
| | **CGPA Lab** | Project this term's GPA and your new CGPA, work backwards from a target CGPA with locked courses, check Latin honors and the catalog's course-load limits. |
| **Write** | **Cite Kit** | APA 7 references for journal articles, books, edited books, chapters, webpages, reports, YouTube videos and course slides or lecture notes. Handles 1–20 and 21+ authors, group authors and abbreviations, no author, no date, retrieval dates, and DOI autofill via Crossref. Includes a References page preview with hanging indents that pastes into Word or Google Docs with italics intact. |
| | **Citation Check** | Matches in-text citations to your reference list in both directions and flags et al., & vs and, quotes without page numbers, block quotes, ordering, DOI format, “Retrieved from” and Title Case titles. It has been tuned to cut false alarms. |
| | **Ref Tidy** | Cleans, de-duplicates and alphabetises a pasted reference list. |
| | **Paper Setup** | APA 7 student title page builder, plus font, margin, spacing and heading rules with links to APA Style. |
| | **Word Meter** | Word count against your target, with or without the reference list. |
| | **Reply Guide** | A structure checklist for discussion posts and peer replies. It never writes or rewrites anything. |
| **Week** | **11:55 Clock** | The weekly deadline and the learning journal deadline in any time zone (DST-aware), the week-by-week term schedule, the 2026–27 calendar and an `.ics` file for your calendar app. |
| | **This Week** | A per-course checklist that resets itself each learning week. You can tick items off from the dashboard. |
| | **Focus Timer**, **Unit Notes**, **Ready Lists** | A Pomodoro timer, reading notes by unit, and checklists for submitting, peer assessment and exam prep. |

Press `Ctrl K` or `/` anywhere to jump to a tool. There's a dark mode, a mobile layout, and full keyboard and screen-reader support. You can install Kalam as an app and use it offline, and back everything up to a JSON file.

## Screenshots

| Today | Cite Kit |
|---|---|
| ![Today dashboard with deadline countdown and this week's tasks](docs/screenshots/today.png) | ![Cite Kit building an APA 7 journal reference](docs/screenshots/cite-kit.png) |
| **Grade Compass** | **Citation Check** |
| ![Grade Compass showing what is needed for each letter grade](docs/screenshots/grade-compass.png) | ![Citation Check results](docs/screenshots/citation-check.png) |

<p align="center">
<img src="docs/screenshots/mobile-today-light.png" width="250" alt="Today on mobile">
<img src="docs/screenshots/mobile-cite.png" width="250" alt="Cite Kit on mobile">
<img src="docs/screenshots/mobile-today-dark.png" width="250" alt="Dark mode on mobile">
</p>

## Accuracy

- **APA 7:** the formatter and checker have unit tests that use reference examples from [apastyle.apa.org](https://apastyle.apa.org/style-grammar-guidelines/references/examples). They cover author rules (1, 2, 3–20, 21+), group authors, missing information, edited books and chapters, webpages, reports, videos, course materials, in-text citations (narrative and parenthetical, et al. from the first citation, abbreviations, locators) and sentence case.
- **UoPeople rules:** fees, the grading scale, honors, course load, the calendar and the learning week all come from the [Undergraduate Catalog 2026–27](https://catalog.uopeople.edu/wp-content/uploads/2026/09/UG-Catalog-AY2026-2027-September-Updates.pdf). Transfer credit comes from the [official guide](https://files.uopeople.edu/guide/transfer_credit_ENG.pdf). Each file in [`/data`](data) records its source URL and verification date, and so does the in-app **Sources & Backup** page.
- **Calculators:** tested against the catalog tables, including edge cases like impossible or guaranteed targets, deadlines across time zones and daylight saving, and RFC 5545-valid `.ics` files.

## Run locally

No build step. Kalam is plain HTML, CSS and ES modules.

```bash
git clone https://github.com/mamun-abdu/uopeople-student-toolkit.git
cd uopeople-student-toolkit
python3 -m http.server 5173   # then open http://localhost:5173
npm test                      # Node 18+
```

```
data/        Official data (JSON) with sources and verification dates
js/lib/      Pure logic: planner, APA, grades, grade planner, deadlines (unit tested)
js/views/    One file per tool
tests/       node:test suites
```

## Contributing

Course data fixes, new programs (Health Science is next), translations and APA edge cases are all welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and pick a [`good first issue`](https://github.com/mamun-abdu/uopeople-student-toolkit/labels/good%20first%20issue).

If Kalam saves you time, star the repo and share it with your classmates.

## Credits and license

[MIT](LICENSE) © 2026 Md. Abdullah Al Mamun.

- Fonts: [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) and [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/), both under the SIL Open Font License.
- Icons: [Lucide](https://lucide.dev) (ISC).
- University of the People and UoPeople are names of their owner. They are used here only to say who the tool is for, and no UoPeople logos or branding are used.
