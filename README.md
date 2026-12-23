<div align="center">

<img src="assets/logo.svg" width="72" alt="Termwise logo">

# Termwise

**Degree planning, grades, deadlines and APA 7 for University of the People students.**

[Live site](https://uopeople-student-toolkit.pages.dev) · [GitHub Pages mirror](https://mamun-abdu.github.io/uopeople-student-toolkit/) · [Report a data error](https://github.com/mamun-abdu/uopeople-student-toolkit/issues/new?template=course_data_correction.yml)

[![Deploy](https://github.com/mamun-abdu/uopeople-student-toolkit/actions/workflows/pages.yml/badge.svg)](https://github.com/mamun-abdu/uopeople-student-toolkit/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-b83a24.svg)](LICENSE)

<img src="docs/screenshots/home-desktop.png" width="860" alt="Termwise home page showing the weekly deadline countdown, graduation countdown and key dates">

</div>

Termwise is a set of small tools built around how UoPeople actually runs: the GMT-5 learning week, the catalog's learning pathways and course-load rules, and Brightspace grades pages. Program, fee, grading and calendar data come from the [Undergraduate Catalog 2026–27](https://catalog.uopeople.edu/wp-content/uploads/2026/09/UG-Catalog-AY2026-2027-September-Updates.pdf), and each data file records its source and the date it was checked.

I study Computer Science at UoPeople and built Termwise for my own terms.

## What it handles

- **Deadline clock.** UoPeople deadlines fall at 11:55 pm GMT-5 at the end of a Thursday to Wednesday learning week. The clock converts them to your time zone, handles daylight saving on your side, and exports an `.ics` file.
- **Grade calculator.** Paste the table from a Brightspace grades page. Items shown as 0 are treated as not yet graded, and you can change that. It shows your current grade and the average you need on the remaining weighted work for each letter.
- **CGPA projection.** Project your CGPA from this term's grades, or work backwards to the grades needed for a target. It also shows the catalog's course-load limit for your CGPA and standing, and warns if you list more courses than that.
- **Degree planner.** Covers all 8 current undergraduate programs. It lays out remaining courses term by term in prerequisite order and estimates your final term.
- **Shareable plan link.** The whole plan is compressed into the URL itself. No server stores it, and the person who opens it can copy it into their own planner.
- **APA 7.** A citation generator with DOI lookup through Crossref, a checker that matches in-text citations against the reference list and flags common format errors, and a student title page builder.
- **Peer assessment helper.** Enter the rubric from your course, score each criterion, and get the total, the percentage and a feedback draft you can edit before posting.

## All tools

| Section | Tools |
|---|---|
| Plan | Degree Planner, Course Directory, GPA Calculator |
| Grades | Grade Calculator |
| Write | APA Citation Generator, APA Checker, Discussion Post Helper, Title Page & Format, Word Counter |
| Week | Final Exam Countdown, Peer Assessment Helper, Deadline Clock, Weekly Checklist, Study Timer, Notes |
| More | Checklists, Community, About & Backup |

`Ctrl K` or `/` opens search. Light and dark themes, a mobile layout and offline use are included. To install it as an app, use **Install app** in Chrome or Edge, or Share, then Add to Home Screen on iPhone.

<p align="center">
<img src="docs/screenshots/peer-assessment.png" width="620" alt="Peer Assessment Helper">
<img src="docs/screenshots/home-mobile.png" width="200" alt="Termwise on a phone">
</p>

## Privacy

Plans, grades, notes and everything else you enter stay in your browser's local storage. There is no account and no cookies. The only request that carries your input is the optional DOI lookup, which sends just the DOI to Crossref. **About & Backup** can export or delete all saved data.

## Run locally

No build step. Plain HTML, CSS and ES modules.

```bash
git clone https://github.com/mamun-abdu/uopeople-student-toolkit.git
cd uopeople-student-toolkit
python3 -m http.server 5173   # http://localhost:5173
npm test   # runs 129 automated unit tests (node --test)
```

## Contribute

Course data corrections are the most useful contribution. Include the official UoPeople source. See [CONTRIBUTING.md](CONTRIBUTING.md) and the [good first issues](https://github.com/mamun-abdu/uopeople-student-toolkit/labels/good%20first%20issue).

## Disclaimer

Termwise is unofficial and is not affiliated with or endorsed by University of the People. Catalogs change. Check important decisions against the official catalog, your syllabus and your Learning Pathway. A few values are not stated exactly in the catalog and are marked editable in the app.

## License

[MIT](LICENSE) © 2026 Md. Abdullah Al Mamun. Fonts: Inter, Instrument Serif and JetBrains Mono. Icons: [Lucide](https://lucide.dev).

## Security & Privacy

Everything stays in your browser's `localStorage` with zero accounts and zero tracking by default. See [SECURITY.md](SECURITY.md) for the full privacy model and how to report vulnerabilities.
