# Termwise

An unofficial toolkit for University of the People students. I'm a UoPeople student and made it to keep track of my own terms.

**[Open Termwise](https://mamun-abdu.github.io/uopeople-student-toolkit/)** · [Report a wrong course or date](https://github.com/mamun-abdu/uopeople-student-toolkit/issues/new?template=course_data_correction.yml)

![The home page in Unit 7, with the deadline countdown and a checklist for each course](docs/screenshots/week.png)

## What's in it

- **This week.** Unit countdown in your time zone and checklists for each course, including discussions, peer assessments and Learning Journals.
- **Calendar.** Deadlines, final exam windows and registration dates, with .ics export and an exam review plan.
- **Grades.** Course grade targets and a CGPA calculator using UoPeople's grading scale.
- **Degree.** A shareable planner for 8 undergraduate programs that orders courses by prerequisite and estimates your final term.
- **Writing.** Word count and citation checks, APA 7 citations, a reference sorter and a student title page.

Press `/` or `Ctrl K` to search. The site can be installed and works offline after the first visit.

<img src="docs/screenshots/grades.png" width="620" alt="Course grade calculator"> <img src="docs/screenshots/phone-dark.png" width="196" alt="The home page on a phone in dark mode">

## Data and privacy

Data comes from the [Undergraduate Catalog 2026-27](https://catalog.uopeople.edu/wp-content/uploads/2026/09/UG-Catalog-AY2026-2027-September-Updates.pdf) and public course pages on uopeople.edu. Each file in `data/` lists its source. Termwise isn't affiliated with University of the People; confirm important details with your syllabus and the portal.

There's no account and no tracking. What you enter stays in your browser and can be backed up, restored or deleted from settings. The only thing sent out is a DOI, to Crossref, when you look one up. See [SECURITY.md](SECURITY.md) for security reports.

## Run it locally

Plain HTML, CSS and JavaScript modules, with no build step.

```bash
git clone https://github.com/mamun-abdu/uopeople-student-toolkit.git
cd uopeople-student-toolkit
python3 -m http.server 5173   # open http://localhost:5173
npm test
```

For corrections, include an official source. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). The Archivo typeface is under the [SIL Open Font License](https://openfontlicense.org).
