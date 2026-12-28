# Changelog

## v5.4.0 — 2026-12-29

- **Clean workspace redesign**: Replaced the editorial serif theme with crisp Inter typography, tabular numbers across all GPAs, credits, and countdowns, and a calm neutral light/dark palette with an academic blue accent.
- **Home & mobile ergonomics**: Replaced the marketing hero with a compact live-term workspace header, made the program picker a single-row dismissible bar, fixed two-line countdown wrapping, and placed the Weekly Deadline card first on mobile.
- **Navigation & form fixes**: Grouped GPA Calculator with Grade Calculator under Grades, widened the Degree Planner program selector so program names never truncate, and unified stat card borders.
- **Copy & grammar polish**: Standardized American English spelling and Oxford commas, removed em-dash marketing copy, and clarified headings and disclaimers across views.

## v5.3.0 — 2026-12-23

- **Degree progress visuals**: Degree Planner now shows a circular progress ring with a stacked credit breakdown (completed, transfer, in progress, remaining). Home shows a small progress ring next to your degree progress line.
- **Grade Calculator wording**: the "What do I need?" table now says **Locked in** when a grade is already secured and **Out of reach** when it needs more than 100% on the remaining work.
- **Weekly Checklist auto-fill**: "Auto-fill from active term" adds the courses marked In progress in the Degree Planner and any missing standard weekly tasks, without duplicating courses or clearing checkmarks.
- **Study Timer**: the course list now includes courses in progress from the Degree Planner, and the end-of-session sound is a gentle two-note chime made with the Web Audio API.
- **Fixed**: Home crashed ("That didn't load") once the Degree Planner had saved progress, and again once the Weekly Checklist had been opened. The degree progress card now reads the planner correctly and the weekly-task count uses the checklist's saved format.
- **CI guardrails**: `scripts/verify-site.mjs` runs before the tests and fails if an inline script appears, a `target="_blank"` link lacks `noopener noreferrer`, `_headers` loses a security header, `data/courses.json` is malformed, or versions drift between `package.json`, `sw.js` and `CHANGELOG.md`.

## v5.2.0 — 2026-12-23

- **Quick-Jump Command Palette (`Ctrl/Cmd+K`)**: Upgraded search (`js/lib/search.js`) to jump across all tools, every UoPeople course in `data/courses.json` by code or title (e.g. `CS 2205` or `Operating Systems`), and quick actions (Toggle dark mode, Download term deadlines `.ics`, Export backup `.json`).
- **Sub-tool mobile & print polish**: Prevented crushed editable inputs in Peer Assessment and Grade Calculator tables on 390px screens, simplified mobile topbar breadcrumbs to keep tool titles readable, removed leftover legacy hex rules, and refined `@media print` layouts for clean PDF Degree Planner and Grade summaries.

## v5.1.0 — 2026-12-23

- **Warm, friendly academic visual system**: Soft warm-paper light mode (`#F8F6F1`), calm charcoal-slate late-night dark mode (`#13171E`), Warm Academic Teal accent (`#0F6B6E` / `#4FD1C5`), friendly 12px card radii, and clean paper canvas without dot-matrix noise.
- **Custom Termwise SVG logo & matching icons**: Replaced the generic arc/tick mark with a bespoke Warm Academic Teal geometric bookmark-ribbon "T" monogram across `assets/logo.svg`, `favicon.ico`, `apple-touch-icon.png`, and all PWA icons.

## v5.0.0 — 2026-12-23

- **Bone & Obsidian visual system**: Full anti-AI-slop design overhaul with crisp Bone (`#FAFAFA`) light mode, pitch-sharp Obsidian (`#09090B`) dark mode, Signal Emerald/Mint accent, 1px architectural borders, and subtle dot-matrix canvas.
- **Typography overhaul**: Dropped Fraunces in favor of self-hosted **Instrument Serif** (editorial display), **Inter** (UI & prose with Hind Siliguri / Noto Sans Bengali fallbacks), and **JetBrains Mono** (tabular deadlines, GPA, credits, and course codes).
- **Bespoke SVG brand mark & radial deadline ring**: Redesigned `assets/logo.svg` and added an SVG learning-week progress ring to the Home Deadline Card.
- **Strict security hardening**: Moved theme init to external `js/theme.js` to enforce a strict **Content-Security-Policy** (no `unsafe-inline` scripts, no `unsafe-eval`), hardened `share.js` against prototype pollution and deflate bombs, upgraded all external `target="_blank"` links to `rel="noopener noreferrer"`, and added XSS/security regression tests.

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
