// Keeps the whole app on the phone, so it opens without internet. The names of the build's files carry their hash, so a
// file once kept never changes; a new build is a new cache, fetched in the background and used from the next start.
const VERSION = "9f1bfe72759c";
const FILES = ["./","assets/Settings-BJREPNp4.js","assets/index-B3ALZFc5.js","assets/index-wFEJbKIv.css","icons/180.png","icons/192.png","icons/512.png","icons/maskable-512.png","manifest.webmanifest"];
const CACHE = `aitudesk-${VERSION}`;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("aitudesk-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (e) => {
  if (e.data === "use-new") self.skipWaiting();
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  const wanted = e.request.mode === "navigate" ? new URL("./", self.registration.scope).href : e.request;
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(wanted, { ignoreSearch: true });
      if (hit) return hit;
      // A font or the icons, left out of the list above: kept from the first time they are asked for.
      const answer = await fetch(e.request);
      if (answer.ok && url.pathname.includes("/assets/")) await cache.put(e.request, answer.clone()).catch(() => undefined);
      return answer;
    }),
  );
});
