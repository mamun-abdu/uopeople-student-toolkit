# Termwise

An unofficial toolkit for University of the People students, built to track terms, deadlines, grades, and degree progress offline.

**[Open Termwise](https://mamun-abdu.github.io/uopeople-student-toolkit/)** · [Report a wrong course or date](https://github.com/mamun-abdu/uopeople-student-toolkit/issues/new?template=course_data_correction.yml)

| This week (GMT-5 to local zone) | Degree planner: prerequisite map & credit timeline |
| --- | --- |
| ![Termwise home page showing unit deadline in local time zone](docs/screenshots/week.png) | ![Termwise prerequisite course map and credit timeline](docs/screenshots/planner-dag.png) |

## What's in it

- **This week.** Unit countdown anchored to fixed UoPeople Time (UTC-5) and formatted in your IANA time zone with a clear zone label, plus per-course checklists.
- **Calendar.** Unit deadlines, Learning Journals, final exam windows, and registration dates with .ics export.
- **Grades.** Course grade targets and a CGPA calculator using UoPeople's grading scale.
- **Degree.** Planner for 8 undergraduate programs with an interactive **prerequisite course map** (tap any course to highlight its dependency path), a **term-by-term credit timeline** with Honors CGPA markers, and Markdown/TSV export.
- **Writing.** Word count, APA 7 citations, reference sorting, and a student title page.

Press `/` or `Ctrl K` to search. Installs as a PWA and works offline after the first visit.

## Data and disclaimer

Data comes from the [Undergraduate Catalog 2026-27](https://catalog.uopeople.edu/wp-content/uploads/2026/09/UG-Catalog-AY2026-2027-September-Updates.pdf) and public uopeople.edu course pages. Termwise is unofficial and not affiliated with University of the People; always confirm deadlines and degree audits in the official portal and syllabus.

No account and no tracking. Data stays in your browser and can be exported or cleared in settings.

## Run locally and test

Plain HTML, CSS, and ES modules with no build step:

```bash
git clone https://github.com/mamun-abdu/uopeople-student-toolkit.git
cd uopeople-student-toolkit
python3 -m http.server 5173   # open http://localhost:5173
npm test
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for data corrections and [SECURITY.md](SECURITY.md) for security reports.

## License

[MIT](LICENSE). Archivo font under the [SIL Open Font License](https://openfontlicense.org).
