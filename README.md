# Termwise

An unofficial toolkit for University of the People students. I'm a UoPeople student and made it to keep track of my own terms.

**[Open Termwise](https://mamun-abdu.github.io/uopeople-student-toolkit/)** · [Report a wrong course or date](https://github.com/mamun-abdu/uopeople-student-toolkit/issues/new?template=course_data_correction.yml)

![The home page in Unit 7, with the deadline countdown and a checklist for each course](docs/screenshots/week.png)

## What's in it

- **This week.** The time left in the unit, in your own time zone, and a checklist for each course. Discussion replies and peer assessments have 1-2-3 counters. Learning Journals follow their later deadline, and you can see how each past unit went.
- **Calendar.** Unit and Learning Journal deadlines, the final exam window and registration dates. You can download the deadlines as an .ics file. Exam prep spreads your review over the days before finals.
- **Grades.** The score you need on what's left in a course, and a CGPA calculator that uses UoPeople's scale, honors ranges and course-load limits.
- **Degree.** A planner for the 8 undergraduate programs in the 2026–27 catalog. It puts remaining courses in prerequisite order and estimates your final term. You can share a plan as a link. The course list covers 106 courses with credits and prerequisites.
- **Writing.** A draft check for word count and mismatched citations, an APA 7 citation tool that includes course slides, a reference sorter and a student title page.

Press `/` or `Ctrl K` to search. The site works offline after the first visit and can be installed from your browser.

<img src="docs/screenshots/grades.png" width="620" alt="Course grade calculator"> <img src="docs/screenshots/phone-dark.png" width="196" alt="The home page on a phone in dark mode">

## Where the data comes from

Courses, pathways, grades, fees and dates are taken from the [Undergraduate Catalog 2026–27](https://catalog.uopeople.edu/wp-content/uploads/2026/09/UG-Catalog-AY2026-2027-September-Updates.pdf) and a few course pages on uopeople.edu. Each file in `data/` records its source and when it was last checked.

Termwise isn't affiliated with or endorsed by University of the People. Check anything important against your syllabus, the catalog and the portal.

## Privacy

There's no account and no tracking. What you enter stays in your browser. The only thing sent out is a DOI, to Crossref, when you look one up. You can back up, restore or delete your data from settings. See [SECURITY.md](SECURITY.md) to report a security problem.

## Run it locally

It's plain HTML, CSS and JavaScript modules with no build step.

```bash
git clone https://github.com/mamun-abdu/uopeople-student-toolkit.git
cd uopeople-student-toolkit
python3 -m http.server 5173   # open http://localhost:5173
npm test
```

Corrections to course data are welcome if you include the official source. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). The Archivo typeface is under the [SIL Open Font License](https://openfontlicense.org).
