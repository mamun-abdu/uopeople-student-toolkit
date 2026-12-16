<div align="center">

<img src="assets/icon.svg" width="72" alt="">

# UoPeople Student Toolkit

**A free, open-source, all-in-one toolkit for University of the People students.**<br>
Plan your degree, find out what grade you need, cite in APA 7 and keep track of the weekly deadline, all in one place.

[**Open the toolkit →**](https://mamun-abdu.github.io/uopeople-student-toolkit/)

[![Tests](https://github.com/mamun-abdu/uopeople-student-toolkit/actions/workflows/test.yml/badge.svg)](https://github.com/mamun-abdu/uopeople-student-toolkit/actions/workflows/test.yml)
[![Deploy](https://github.com/mamun-abdu/uopeople-student-toolkit/actions/workflows/pages.yml/badge.svg)](https://github.com/mamun-abdu/uopeople-student-toolkit/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![No tracking](https://img.shields.io/badge/tracking-none-brightgreen)
![Works offline](https://img.shields.io/badge/PWA-works%20offline-5a2fea)

</div>

> [!IMPORTANT]
> **Unofficial.** This is a student project. It is not affiliated with, endorsed by, or connected to University of the People. Your official Learning Pathway, degree audit, syllabus and the UoPeople Catalog always take priority.

![Dashboard](docs/screenshots/dashboard.png)

## Why

Every UoPeople term brings the same questions: *How many credits do I have left? When will I graduate? What do I need on the final? Is my APA right? When exactly is the Wednesday deadline in my time zone?* The answers are spread across the catalog, the portal and many forum threads. This toolkit puts them in one fast, private web app built on data checked against official UoPeople documents.

## Features

### Plan
- **🎓 Degree Planner:** pick your program (B.S. or A.S. Computer Science, B.S. Business Administration), tick finished, in-progress and transferred courses, and see credits earned and left. It builds an **automatic term-by-term plan that respects prerequisites** and your course load, gives your **expected final term**, and includes a **what-if simulator** (1–4 courses per term, break terms), a **Sophia transfer-credit mapper** (official list only) and a **remaining fee estimate** (official $180 assessment fee per course, editable).
- **🎯 What Do I Need? (mid-term grade planner):** paste your Brightspace grades page or enter items. It shows your **real current grade** (graded work only, unlike the grades page, which counts ungraded work as 0), the **maximum still possible**, and the **average you need on the remaining work for every letter grade** on the official scale. It also flags targets that are impossible or already guaranteed.
- **📈 CGPA & Honors:** project your term GPA and new CGPA, use **reverse mode** to find the grade each course needs for a target CGPA (lock some courses), see your **course-load limit** from the catalog rules, and check the **Latin honors outlook**.

### Write (APA 7)
- **📚 Citation generator:** journal articles, books, webpages and reports, with reference entries (copied with italics) plus **parenthetical and narrative in-text citations**. **DOI autofill** uses the public Crossref API, and you can keep a saved reference list.
- **✅ APA checker:** paste your post and reference list. It flags citations missing from the reference list and the reverse, alphabetical order, *et al.* use, “&” vs “and”, direct quotes without page numbers, missing DOI/URL, old `doi:` format, “Retrieved from”, Title Case titles, year format and the hanging indent.
- **🧹 Reference list formatter:** cleans numbering and bullets, fixes DOI links, removes duplicates and sorts alphabetically. It uses heuristics and never invents details.
- **🔢 Word counter** with a word target that can leave out your References section.

### Your week
- **⏰ Deadline Clock:** live countdown to the weekly deadline (Wednesday 11:55 pm UoPeople Time, GMT-5) **in your time zone**, the week-by-week term schedule, the 2026–27 academic calendar, and **.ics export** for Google Calendar, Outlook and Apple Calendar.
- **🗓️ Weekly tracker** that resets itself every learning week, **⏱️ Pomodoro study timer**, **📝 reading notes** per course and unit (export to Markdown), and **☑️ checklists** for discussion posts and replies, peer assessment and final/proctored exam prep.
- **🔎 Command palette** (`Ctrl K` or `/`), dark and light mode, mobile-first layout, keyboard and screen-reader friendly.

### Private by design
No login, no analytics, no cookies. Everything is saved **only in your browser** (localStorage), and you can export or delete it at any time. It installs as an app and **works offline**.

### Academic integrity
The toolkit helps you **plan, organise and format**. It never writes, rewrites or answers coursework.

## Screenshots

| Degree planner | What do I need? |
|---|---|
| ![Degree planner](docs/screenshots/degree-planner.png) | ![Grade planner](docs/screenshots/grade-planner.png) |
| **APA checker** | **Citation generator** |
| ![APA checker](docs/screenshots/apa-checker.png) | ![Citation generator](docs/screenshots/citation-generator.png) |

<p align="center"><img src="docs/screenshots/dashboard-mobile-dark.png" width="260" alt="Mobile, dark mode"> <img src="docs/screenshots/deadlines-mobile-dark.png" width="260" alt="Deadline clock on mobile"></p>

## Where the data comes from

All university data lives in [`/data`](data) as plain JSON. Each file records its **source URL** and **last-verified date**:

| Data | Source | Verified |
|---|---|---|
| Programs, learning pathways, courses, credits, prerequisites, gen-ed requirements | [UoPeople Undergraduate Catalog AY2026–2027 (Sept. update)](https://catalog.uopeople.edu/wp-content/uploads/2026/09/UG-Catalog-AY2026-2027-September-Updates.pdf) | 2026-12-16 |
| Fees, grading scale, honors, course-load rules, academic calendar 2026–27, learning week | Same catalog | 2026-12-16 |
| Transfer credit rules | [UoPeople transfer credit guide](https://files.uopeople.edu/guide/transfer_credit_ENG.pdf) | 2026-12-16 |
| Sophia equivalencies | [UoPeople Sophia recommended course list](https://www.uopeople.edu/wp-content/uploads/2023/07/Sophia-Recommended-Course-List.pdf) | 2026-12-16 |

Anything not confirmed by an official source, such as the example grade weights, the course cap for CGPA 2.00–2.99, terms after 2026–27 and the suggested checklists, is **labelled “unverified” and editable** in the app. See the in-app **About the Data** page.

## Run locally

No build step. It is plain HTML, CSS and ES modules.

```bash
git clone https://github.com/mamun-abdu/uopeople-student-toolkit.git
cd uopeople-student-toolkit
python3 -m http.server 5173   # or: npx serve .
# open http://localhost:5173
npm test                      # Node 18+; runs the planner, APA, grade and deadline tests
```

## Project structure

```
data/            Official data (JSON) with sources and verification dates
js/lib/          Pure logic: planner, APA, grades, grade planner, deadlines (unit tested)
js/views/        One file per tool
tests/           node:test unit tests
sw.js            Offline cache (PWA)
```

## Contributing

Contributions from UoPeople students and anyone else are very welcome, whether that's fixing course data, adding a program (Health Science is next!), translating, or improving the APA checker. Start with [CONTRIBUTING.md](CONTRIBUTING.md) and look for issues labelled [`good first issue`](https://github.com/mamun-abdu/uopeople-student-toolkit/labels/good%20first%20issue).

If this toolkit helps you, please ⭐ **star the repo** and share it with classmates.

## License

[MIT](LICENSE) © 2026 Md. Abdullah Al Mamun. University of the People and UoPeople are names of their respective owner and are used here only to describe who the tool is for.
