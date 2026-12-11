// Service worker: lets the app open offline after the first visit.
// To publish an update, change CACHE_VERSION (for example to "v2") when you upload the new files.
var CACHE_VERSION = "v12";
var CACHE = "container-records-" + CACHE_VERSION;
var FILES = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png",
  "icons/favicon-32.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.indexOf("container-records-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (new URL(req.url).pathname.slice(-10) === "/data.json") {
    // the saved data file is always fetched fresh and never kept in the cache
    e.respondWith(fetch(req, { cache: "no-store" }));
    return;
  }
  if (req.mode === "navigate") {
    // pages: use the network when online (so updates arrive), the saved copy when offline
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put("index.html", copy); }); return res;
      }).catch(function () { return caches.match("index.html"); })
    );
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) { return hit || fetch(req); }));
});
