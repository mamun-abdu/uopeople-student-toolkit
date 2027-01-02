// Offline support: each release is cached whole, so files from two versions never mix.
const VERSION = "v7.0.0";
const CACHE = "termwise-" + VERSION;
const FILES = [
 "./",
 "index.html",
 "favicon.ico",
 "favicon.svg",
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
 "js/lib/nav.js",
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

const ours = (keys) => keys.filter((k) => k.startsWith("termwise-") && k !== CACHE);

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))));
});

self.addEventListener("message", (e) => {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});

// v6.0.0 and older don't know to reload after an update, so do it for them.
const needsReload = (k) => { const [major, minor, patch] = k.slice("termwise-v".length).split(".").map(Number); return major < 6 || (major === 6 && minor === 0 && patch === 0); };

self.addEventListener("activate", (e) => {
  // Other projects share the github.io origin, so only drop our own caches.
  e.waitUntil(caches.keys().then(ours).then(async (old) => {
    const pages = old.some(needsReload) ? await self.clients.matchAll({ type: "window" }) : [];
    await Promise.all(old.map((k) => caches.delete(k)));
    await self.clients.claim();
    // Not awaited: the reload can only finish once activation has.
    for (const p of pages) p.navigate(p.url).catch(() => {});
  }));
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // never cache Crossref lookups
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const hit = await cache.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(e.request); } catch {
      return (e.request.mode === "navigate" && (await cache.match("./"))) || Response.error();
    }
  }));
});
