// Keeps the whole app on the phone, so it opens without internet. The names of the build's files carry their hash, so a
// file once kept never changes; a new build is a new cache, fetched in the background and used from the next start.
const VERSION = "2bad4c8be9ce";
const FILES = ["./","assets/Settings-DSPT6vgD.js","assets/index-CM-PXp3V.css","assets/index-CXKOX6b2.js","map/","map/manifest-en.webmanifest","map/manifest-kk.webmanifest","map/manifest.webmanifest","schedule/","schedule/manifest-en.webmanifest","schedule/manifest-kk.webmanifest","schedule/manifest.webmanifest","icons/180.png","icons/192.png","icons/512.png","icons/map.png","icons/maskable-512.png","icons/schedule.png","manifest.webmanifest"];
const CACHE = `aitudesk-${VERSION}`;
const HOME = self.registration.scope;
/** The folders with a page of their own: one for each widget (phone/vite.config.ts). */
const FOLDERS = FILES.filter((f) => f.endsWith("/") && f !== "./");
const folderOf = (url) => FOLDERS.find((f) => `${url}/`.startsWith(HOME + f));

self.addEventListener("install", (e) => {
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(FILES.map((f) => new Request(f, { cache: "reload" })));
      await self.skipWaiting();
      came = await withCode();
      if (came.length > 0 || (await lost()).length > 0) await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      const again = came.length > 0 ? came : await lost();
      for (const k of await others()) await caches.delete(k);
      await self.clients.claim();
      // Another address, or a browser would only look for the place after the «#» on the page it has. Not waited for: the
      // page asks this worker for its files, and it answers once this is over.
      for (const w of again) w.navigate?.(w.url.replace(/(\?[^#]*)?(#|$)/, "?again$2"))?.catch(() => undefined);
    })(),
  );
});

const others = async () => (await caches.keys()).filter((k) => k.startsWith("aitudesk-") && k !== CACHE);

/** Safari's pages opened by a code (the address keeps it there, phone/start.ts) on a phone that has a build from before: they
 * show the new one at once, for who comes with a code has only just come. Everywhere else a new build waits. */
let came = [];
async function withCode() {
  if (!self.WindowClient?.prototype.navigate || (await others()).length === 0) return [];
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  return windows.filter((w) => w.url.startsWith(HOME) && /#[bn]./.test(w.url));
}

/** Windows left empty at a widget's address: a worker from before the widgets had pages gave them the app's own page, whose
 * files are not in that folder. */
async function lost() {
  const old = await others();
  if (old.length === 0) return [];
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const at = windows.filter((w) => folderOf(w.url));
  for (const k of old) if (at.length > 0 && (await (await caches.open(k)).match(HOME + folderOf(at[0].url)))) return [];
  return at;
}

self.addEventListener("message", (e) => {
  if (e.data === "use-new") self.skipWaiting();
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  // The map as a site of its own (/c1/) is not a part of the app: the network answers for it.
  if (/^c1(\/|$)/.test(url.pathname.slice(new URL(HOME).pathname.length))) return;
  const page = e.request.mode === "navigate" ? HOME + (folderOf(url.origin + url.pathname) ?? "") : null;
  // «…/map»: its files are named from inside the folder.
  if (page && page === `${url.origin}${url.pathname}/`) {
    e.respondWith(Response.redirect(page + url.search));
    return;
  }
  // The folder of a widget the phone no longer has: its icon opens the app.
  if (page === HOME && url.pathname !== new URL(HOME).pathname && !url.pathname.endsWith(".html")) {
    e.respondWith(Response.redirect(HOME));
    return;
  }
  const wanted = page ?? e.request;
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
