# Changelog

## v4.0.0 — 2026-12-23

- **Editorial UI & responsive overhaul**: refined warm-linen and dark-mode palette, single-line sidebar navigation with subtle scrollbar, clean editorial page headers, aligned Degree Planner controls, single-line stat cards, and zero horizontal overflow on 390px mobile screens.
- **Home Deadline Card**: replaced the sticky-note widget with a tabular-numeral deadline card featuring a one-click **Add term (.ics)** button directly on Home.
- **APA 7 secondary source detection**: APA Checker now detects `"as cited in"` secondary citations (APA 7 §8.6), verifies the secondary source is in References, and warns if the primary source is mistakenly listed.
- **Week 9 Final Exam calendar export**: `termIcs()` now includes Final Exam window open/close events with 12-hour `VALARM` reminders.
- **Backup & security hardening**: schema-validated JSON backup import with prototype-pollution protection, live saved-data summary on the About/Backup page, `no-referrer` policy, `SECURITY.md`, and Node 20/22 CI matrix with full JS syntax checks.

## 3.3.0

- **Peer Assessment Helper** (Week): enter the rubric from your course, score each criterion, and get the total, percentage and an editable feedback draft you can copy. Includes a generic example rubric, not an official UoPeople rubric.
- **Discussion Post Helper** (Write): word count against your own target, checks for in-text citations and a references list, matches citations and references both ways, and reply starters for classmates.
- **Final Exam Countdown** (Week): enter courses and exam dates to get a countdown and revision sessions spread over the days left, with tick-off and .ics export.

## 3.2.1

- Simpler Home page and more reliable Pages deploys.
