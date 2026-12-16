<div align="center">

<img src="assets/logo.svg" width="72" alt="Termwise logo">

# Termwise

### Plan your degree. Know your grades. Cite with confidence.

Free tools for University of the People students. No sign-up, works offline, and your data stays on your device.

[**Open Termwise →**](https://mamun-abdu.github.io/uopeople-student-toolkit/)

[![Live site](https://img.shields.io/badge/live-site-b83a24)](https://mamun-abdu.github.io/uopeople-student-toolkit/)
[![Deploy](https://github.com/mamun-abdu/uopeople-student-toolkit/actions/workflows/pages.yml/badge.svg)](https://github.com/mamun-abdu/uopeople-student-toolkit/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-b83a24.svg)](LICENSE)

<img src="docs/screenshots/home-desktop.png" width="860" alt="Termwise home page: the next weekly deadline, your graduation countdown, key dates and quick links to the planner, grades, citations and weekly checklist">

</div>

## Why I built this

I'm a Computer Science student at UoPeople, and every term I found myself jumping between the catalog, my grades page, APA guides and a calendar just to answer simple questions. I wanted planning, grades and APA help in one place, so I built Termwise, and I hope it saves you some time too.

## What's inside

| | Tool | What it does |
|---|---|---|
| **Plan** | Degree Planner | Mark what you've finished or transferred and get a term-by-term plan in prerequisite order, plus your likely graduation term. Share it as a link, a progress card image, or print it. Covers all 8 current undergraduate programs. |
| | Course Directory | Every course with its credits, prerequisites, what it unlocks and which programs use it. |
| | GPA Calculator | Term GPA, new CGPA, the grades you need to reach a target CGPA, Latin honors and course-load limits. |
| **Grades** | Grade Calculator | Paste your grades page or type in your items. See your current grade and what you need on the remaining work for each letter. |
| **Write** | APA Citation Generator | APA 7 references and in-text citations, with DOI autofill through Crossref and a References page you can paste into Word or Google Docs. |
| | APA Checker | Checks that your citations and references match, flags common APA 7 mistakes, and tidies a pasted reference list. |
| | Discussion Post Helper | Checks your word count, citations and references, and gives you starters for replying to classmates. |
| | Title Page & Format | An APA 7 student title page and the basic formatting rules. |
| | Word Counter | Counts words against your target, with or without the reference list. |
| **Week** | Final Exam Countdown | Spreads revision over the days before each exam. Tick sessions off or add them to your calendar. |
| | Peer Assessment Helper | Score a classmate's work against your course rubric and get a total, a percentage and a kind feedback draft you can edit. |
| | Deadline Clock | Weekly and learning-journal deadlines in your own time zone, plus an `.ics` calendar file. |
| | Weekly Checklist | A checklist for each course that resets every learning week. |
| | Study Timer | Focus sessions and breaks, with daily and weekly totals. |
| | Notes | Notes by course and unit, with search, tags and export. |
| **More** | Checklists | Short checklists for discussion posts, assignments, peer assessment and exams. |
| | Community | Questions, study partners and tips from other students. |
| | About & Backup | Where the data comes from, privacy, and backup or restore. |

Press `Ctrl K` or `/` to jump to any tool. There's a light and a dark mode, and it works on phones too.

<p align="center">
<img src="docs/screenshots/peer-assessment.png" width="620" alt="Peer Assessment Helper">
<img src="docs/screenshots/home-mobile.png" width="200" alt="Termwise home page on a phone">
</p>

## Your data stays with you

Everything you enter is saved only in your browser. There's no account to create and no cookies. The one exception is the DOI lookup in the Citation Generator: if you use it, only that DOI is sent to the public [Crossref](https://www.crossref.org/) API. You can download a backup from **About & Backup** whenever you like.

## Install it as an app

Termwise works offline once it has loaded. To keep it on your home screen or desktop:

- **Computer or Android:** open the site and click **Install app**, or use your browser's "Install" option.
- **iPhone or iPad (Safari):** tap **Share**, then **Add to Home Screen**.

## Contributing

I'd love help from other students. Good places to start:

- [Good first issues](https://github.com/mamun-abdu/uopeople-student-toolkit/labels/good%20first%20issue)
- Spotted a wrong course, prerequisite or date? Open a [course data correction](https://github.com/mamun-abdu/uopeople-student-toolkit/issues/new?template=course_data_correction.yml) with the official source.
- Have an idea? Open a [feature request](https://github.com/mamun-abdu/uopeople-student-toolkit/issues/new?template=feature_request.yml) or start a [Discussion](https://github.com/mamun-abdu/uopeople-student-toolkit/discussions).

The setup and ground rules are in [CONTRIBUTING.md](CONTRIBUTING.md). No build step: it's plain HTML, CSS and JavaScript.

```bash
git clone https://github.com/mamun-abdu/uopeople-student-toolkit.git
cd uopeople-student-toolkit
python3 -m http.server 5173   # open http://localhost:5173
npm test
```

If Termwise helps you, a star or a share with your classmates means a lot.

## Unofficial

Termwise is a student project. It isn't affiliated with or endorsed by University of the People. The program, grade and calendar data come from the [Undergraduate Catalog 2026–27](https://catalog.uopeople.edu/wp-content/uploads/2026/09/UG-Catalog-AY2026-2027-September-Updates.pdf), but catalogs change, so please check anything important against the official catalog, your syllabus and your Learning Pathway.

## License and credits

[MIT](LICENSE) © 2026 Md. Abdullah Al Mamun.

- Fonts: [Inter](https://rsms.me/inter/) and [Fraunces](https://fonts.google.com/specimen/Fraunces).
- Icons: [Lucide](https://lucide.dev).
- University of the People and UoPeople are names of their owner. They're used here only to say who the tool is for.
