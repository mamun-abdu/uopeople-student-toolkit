// Offline support: precache the app shell, then serve stale-while-revalidate.
const VERSION = "v5.3.0";
const CACHE = "termwise-" + VERSION;
const FILES = [
  "./",
  "assets/apple-touch-icon.png",
  "assets/fonts/instrument-serif.woff2",
  "assets/fonts/jetbrains-mono.woff2",
  "assets/fonts/inter.woff2",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "assets/icon-maskable-512.png",
  "assets/logo.svg",
  "css/styles.css",
  "data/calendar.json",
  "data/courses.json",
  "data/fees.json",
  "data/general-education.json",
  "data/grading.json",
  "data/programs.json",
  "data/transfer.json",
  "favicon.ico",
  "index.html",
  "js/app.js",
  "js/config.js",
  "js/icons.js",
  "js/lib/apa.js",
  "js/lib/card.js",
  "js/lib/deadlines.js",
  "js/lib/gradeplanner.js",
  "js/lib/grades.js",
  "js/lib/planner.js",
  "js/lib/progress.js",
  "js/lib/search.js",
  "js/lib/visuals.js",
  "js/lib/weekgen.js",
  "js/lib/share.js",
  "js/lib/study.js",
  "js/store.js",
  "js/theme.js",
  "js/ui.js",
  "js/views/about.js",
  "js/views/apacheck.js",
  "js/views/cgpa.js",
  "js/views/check.js",
  "js/views/checklists.js",
  "js/views/cite.js",
  "js/views/community.js",
  "js/views/courses.js",
  "js/views/dashboard.js",
  "js/views/deadlines.js",
  "js/views/gradeplanner.js",
  "js/views/lists.js",
  "js/views/notes.js",
  "js/views/paper.js",
  "js/views/planner.js",
  "js/views/refs.js",
  "js/views/reply.js",
  "js/views/sharecard.js",
  "js/views/shared.js",
  "js/views/timer.js",
  "js/views/week.js",
  "js/views/words.js",
  "js/lib/discussion.js",
  "js/lib/peer.js",
  "js/lib/revision.js",
  "js/views/discussion.js",
  "js/views/peer.js",
  "js/views/revision.js",
  "manifest.webmanifest"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // never cache Crossref lookups
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const cached = await cache.match(e.request, { ignoreSearch: true });
    const network = fetch(e.request).then((res) => { if (res.ok) cache.put(e.request, res.clone()); return res; }).catch(() => cached);
    return cached || network;
  }));
});
