// Offline support: precache the app, then serve from cache and refresh in the background.
const VERSION = "v6.0.0";
const CACHE = "termwise-" + VERSION;
const FILES = [
 "./",
 "index.html",
 "favicon.ico",
 "manifest.webmanifest",
 "assets/apple-touch-icon.png",
 "assets/fonts/archivo.woff2",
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
 "js/app.js",
 "js/config.js",
 "js/lib/apa.js",
 "js/lib/deadlines.js",
 "js/lib/discussion.js",
 "js/lib/gradeplanner.js",
 "js/lib/grades.js",
 "js/lib/planner.js",
 "js/lib/progress.js",
 "js/lib/revision.js",
 "js/lib/search.js",
 "js/lib/share.js",
 "js/lib/tracker.js",
 "js/lib/visuals.js",
 "js/lib/weekgen.js",
 "js/store.js",
 "js/theme.js",
 "js/ui.js",
 "js/views/about.js",
 "js/views/cgpa.js",
 "js/views/check.js",
 "js/views/cite.js",
 "js/views/courses.js",
 "js/views/dashboard.js",
 "js/views/deadlines.js",
 "js/views/gradeplanner.js",
 "js/views/paper.js",
 "js/views/planner.js",
 "js/views/refs.js",
 "js/views/revision.js",
 "js/views/shared.js"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  // Other projects share the github.io origin, so only drop our own caches.
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("termwise-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // never cache Crossref lookups
  const opened = caches.open(CACHE);
  const network = opened.then((cache) => fetch(e.request).then(async (res) => { if (res.ok) await cache.put(e.request, res.clone()); return res; }));
  e.waitUntil(network.catch(() => {}));
  e.respondWith(opened.then(async (cache) => (await cache.match(e.request, { ignoreSearch: true })) || network.catch(() => Response.error())));
});
