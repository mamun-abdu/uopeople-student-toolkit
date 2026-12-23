# Security Policy

## Architecture & Privacy Model

Termwise is a 100% client-side, static web application with zero backend, zero user accounts, and zero telemetry by default:

- All student data (degree plans, course statuses, grades, APA references, checklists, notes) stays in your browser's `localStorage`.
- No personal data is transmitted to any server.
- The only optional outbound network requests are:
  - User-initiated DOI lookups to the public Crossref API (`api.crossref.org`) in the APA Citation Generator.
  - Optional cookie-free page counts if a self-hosted fork sets `GOATCOUNTER` in `js/config.js` (disabled by default).
- `<meta name="referrer" content="no-referrer">` and a strict `Content-Security-Policy` (no `unsafe-inline` scripts, no `unsafe-eval`, `object-src 'none'`) are enforced in `index.html`.
- All external `target="_blank"` links use `rel="noopener noreferrer"`.
- Shared plan links (`js/lib/share.js`) and JSON backups (`js/store.js`) enforce size caps, schema validation, and prototype-pollution guards.

## Supported Versions

Only the latest release on the `main` branch is supported with security updates.

## Reporting a Vulnerability

If you discover a security issue (for example, an XSS vector in markdown/HTML rendering, unsafe backup import handling, or a supply-chain issue in GitHub Actions):

1. Please **do not** open a public issue with exploit details.
2. Report it privately using [GitHub Security Advisories](https://github.com/mamun-abdu/uopeople-student-toolkit/security/advisories/new) on this repository.
3. Include steps to reproduce and the affected file(s).

You can expect an acknowledgment within 7 days and a fix or mitigation plan as soon as verified.
