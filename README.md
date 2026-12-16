<div align="center">

<img src="assets/logo.svg" width="72" alt="Termwise logo">

# Termwise

### Plan your degree. Know your grades. Cite with confidence.

A free, unofficial toolkit for University of the People (UoPeople) students.<br>
No sign-up. Works offline. Your data stays in your browser.

[**Open Termwise →**](https://mamun-abdu.github.io/uopeople-student-toolkit/)

[![Tests](https://github.com/mamun-abdu/uopeople-student-toolkit/actions/workflows/test.yml/badge.svg)](https://github.com/mamun-abdu/uopeople-student-toolkit/actions/workflows/test.yml)
[![Deploy](https://github.com/mamun-abdu/uopeople-student-toolkit/actions/workflows/pages.yml/badge.svg)](https://github.com/mamun-abdu/uopeople-student-toolkit/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-b83a24.svg)](LICENSE)
![No cookies](https://img.shields.io/badge/cookies-none-b83a24)
![Works offline](https://img.shields.io/badge/PWA-works%20offline-b83a24)

<img src="docs/screenshots/demo.gif" width="860" alt="Termwise demo: home page, searching for the APA Citation Generator, building a reference, the reference page preview, the Grade Calculator and the Deadline Clock">

</div>

> [!IMPORTANT]
> **Unofficial.** Termwise is a student project. It is not affiliated with, endorsed by, or connected to University of the People. Your official Learning Pathway, degree audit, syllabus and the UoPeople Catalog always come first.

## Why Termwise?

Every term, UoPeople students ask the same questions: How many credits do I have left? What do I need on the rest of this course? Is my APA right? When is Wednesday 11:55 PM in my time zone? Termwise answers them in one calm, simple place. Every rule comes from an official UoPeople document or apastyle.apa.org, with the link and the date it was checked. Anything unofficial is labelled and editable.

## Tools

| Section | Tool | What it does |
|---|---|---|
| **Plan** | **Degree Planner** | All current undergraduate programs: A.S. and B.S. in Business Administration, Computer Science and Health Science, and the B.A. in General Studies (Project Management or Organizational Management). Mark finished, in-progress and transferred courses. Get a term-by-term plan in prerequisite order and your expected final term. Share your plan as a link (read-only, with "Copy to my planner"), or print it. |
| | **Course Directory** | Every course with credits, prerequisites, what it unlocks and which programs use it, one page per course. |
| | **GPA Calculator** | Term GPA and new CGPA, target CGPA (reverse mode), Latin honors and the catalog's course-load limits. |
| **Grades** | **Grade Calculator** | Paste your grades page or enter items. See your current grade, the most you can still get, and what you need on the remaining work for each letter. Print or save a grade summary. |
| **Write** | **APA Citation Generator** | APA 7 references and in-text citations for journals, books, chapters, webpages, reports, videos and course materials, with DOI autofill and a References page preview that pastes into Word or Google Docs. |
| | **APA Checker** | Checks that citations and the reference list match and flags common APA slips. A second tab tidies and sorts a pasted reference list. |
| | **Title Page & Format** | APA 7 student title page builder and the core formatting rules. |
| | **Discussion Post Helper** | Word count against your own target, checks for in-text citations and a references list, matches citations and references both ways, and offers reply starters for classmates. |
| | **Word Counter** | Word count against your target, with or without references. |
| **Week** | **Final Exam Countdown** | Enter your courses and exam dates; revision sessions are spread over the days left, can be ticked off, and export to `.ics`. |
| | **Peer Assessment Helper** | Enter your course rubric, score each criterion, and get the total, percentage and an editable, kind feedback draft with a copy button. |
| | **Deadline Clock** | Weekly and learning-journal deadlines in your time zone (DST-aware), the term schedule and an `.ics` calendar file. |
| | **Weekly Checklist** | A per-course checklist that resets every learning week. |
| | **Study Timer** | Custom focus and break lengths, a long break after N sessions, optional sound and notification, sessions linked to a course, and daily and weekly totals. |
| | **Notes** | Notes per course and unit with search, #tags, basic Markdown and export to `.md` or `.txt`. |
| **More** | **Checklists** | Discussion posts (structure only, it never writes text), assignments, peer assessment and exams. |
| | **Community** | Questions, study partners, tips and feedback via GitHub Discussions, with community guidelines. |
| | **About & Backup** | Sources, privacy and JSON backup or restore. |

Press `Ctrl K` or `/` to search. Light and dark mode, a mobile layout, and keyboard and screen-reader support are built in.

## Screenshots

| Home | APA Citation Generator |
|---|---|
| ![Home page with the next deadline and four entry cards](docs/screenshots/home.png) | ![APA Citation Generator](docs/screenshots/apa-citation.png) |
| **Grade Calculator** | **APA Checker** |
| ![Grade Calculator results](docs/screenshots/grade-calculator.png) | ![APA Checker results](docs/screenshots/apa-checker.png) |

<p align="center">
<img src="docs/screenshots/mobile-home-light.png" width="250" alt="Home on mobile">
<img src="docs/screenshots/mobile-cite.png" width="250" alt="APA Citation Generator on mobile">
<img src="docs/screenshots/mobile-home-dark.png" width="250" alt="Dark mode on mobile">
</p>

## Accuracy

- **APA 7:** the formatter and checker have unit tests that use reference examples from [apastyle.apa.org](https://apastyle.apa.org/style-grammar-guidelines/references/examples). They cover author rules (1, 2, 3–20, 21+), group authors, missing information, edited books and chapters, webpages, reports, videos, course materials, in-text citations (narrative and parenthetical, et al. from the first citation, abbreviations, locators) and sentence case.
- **UoPeople rules:** fees, the grading scale, honors, course load, the calendar and the learning week all come from the [Undergraduate Catalog 2026–27](https://catalog.uopeople.edu/wp-content/uploads/2026/09/UG-Catalog-AY2026-2027-September-Updates.pdf). Transfer credit comes from the [official guide](https://files.uopeople.edu/guide/transfer_credit_ENG.pdf). Each file in [`/data`](data) records its source URL and verification date, and so does the in-app **Sources & Backup** page.
- **Calculators:** tested against the catalog tables, including edge cases like impossible or guaranteed targets, deadlines across time zones and daylight saving, and RFC 5545-valid `.ics` files.

## Privacy and the optional visit counter

Everything you enter stays in your browser's local storage. Termwise has no accounts and no cookies, and it never uses Google Analytics.

Visit counting is off by default. To count visits privately with [GoatCounter](https://www.goatcounter.com) (free for non-commercial use, no cookies, no personal data):

1. Sign up at <https://www.goatcounter.com/signup> and choose a code, for example `termwise` (the dashboard is then at `termwise.goatcounter.com`).
2. Put that code in [`js/config.js`](js/config.js): `export const GOATCOUNTER = "termwise";`
3. Commit and push. The site then counts page views per tool (such as `/planner`). Nothing else is sent.

## Run locally

No build step. Termwise is plain HTML, CSS and ES modules.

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

If Termwise saves you time, star the repo and share it with your classmates.

## Credits and license

[MIT](LICENSE) © 2026 Md. Abdullah Al Mamun.

- Font: [Inter](https://rsms.me/inter/) (SIL Open Font License).
- Icons: [Lucide](https://lucide.dev) (ISC).
- University of the People and UoPeople are names of their owner. They are used here only to say who the tool is for, and no UoPeople logos or branding are used.
