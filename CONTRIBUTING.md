# Contributing

Thanks for stopping by! You don't need to be a programmer to help. If you notice a wrong course, date or typo, that's already a useful contribution, and first-time contributors are very welcome.

Not sure where to start? Have a look at the [good first issues](https://github.com/mamun-abdu/uopeople-student-toolkit/labels/good%20first%20issue), or ask in [Discussions](https://github.com/mamun-abdu/uopeople-student-toolkit/discussions).

By taking part you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Ground rules

1. **Never guess university data.** Every course, rule, fee or date must come from an official UoPeople source (the catalog PDF at catalog.uopeople.edu, uopeople.edu, or official UoPeople guides). Put the link in your pull request.
2. **Academic integrity first.** Features may help with planning, organizing and formatting. They must never write, rewrite or answer coursework.
3. **Privacy.** No accounts, and no tracking turned on by default. Student data stays in localStorage.
4. **Keep it light.** Plain HTML, CSS and ES modules, with no framework and no build step.

## Updating course data (most valuable contribution)

All data lives in `/data/*.json`:

| File | Contents |
|---|---|
| `courses.json` | Course code → title, credits, prerequisites, proctored flag |
| `programs.json` | Programs, the catalog's learning pathway (40 slots for a bachelor's), major electives, notes |
| `general-education.json` | Gen-ed groups (Humanities, Social & Behavioral Sciences, …) and their course options |
| `fees.json` | Application and assessment fees, catalog totals |
| `calendar.json` | Academic calendar (term start, registration, drop and withdrawal dates) and the learning week |
| `grading.json` | Grading scale, honors, course-load rules |
| `transfer.json` | Transfer credit rules and the Sophia equivalency list |

Steps:

1. Find the change in the official source and note the page number.
2. Edit the JSON and update `lastVerified` (YYYY-MM-DD) and `source` if the document changed.
3. A pathway slot is either `{"course": "CS 1101"}` or `{"group": "humanities"}`. Groups are the gen-ed keys, plus `"major"` (major electives) and `"general"` (any course).
4. Run `npm test`. The data test checks that every referenced course and prerequisite exists.
5. Open a pull request titled like `data: update 2027-28 calendar` with the source link.

No time for a PR? Open a **Course data correction** issue instead.

## Code changes

```bash
python3 -m http.server 5173   # run the site
npm test                      # unit tests (Node 18+)
node tests/browser/controls.mjs  # optional browser checks, needs playwright-core
```

- Logic goes in `js/lib/` as pure functions with tests in `tests/`.
- UI goes in `js/views/<tool>.js`, which exports `render(el)` (it may return a cleanup function).
- Register new tools in `TOOLS` in `js/app.js` and add new files to `FILES` in `sw.js`.
- Keep pages accessible: labels for inputs, keyboard support, good contrast in both themes.

## Commit messages

Short, imperative and specific, for example `Add Health Science program data` or `Fix et al. check for group authors`.
