/* Offline support. Built by scripts/build-sw.mjs, which fills in the two constants. */
const VERSION = "__VERSION__";
const FILES = __FILES__;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(VERSION);
      await Promise.all(
        FILES.map(async (url) => {
          // Files in _next/static carry a hash in their name, so an earlier copy is as good.
          const old = url.startsWith("/_next/static/") && (await caches.match(url));
          if (old) return cache.put(url, old);
          return cache.add(new Request(url, { cache: "no-cache" }));
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== VERSION) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

const stored = (request) => caches.match(request, { ignoreSearch: true, ignoreVary: true });

/** The newest page if the network answers soon, otherwise the stored one. */
async function page(request) {
  const network = fetch(request);
  network.catch(() => {});
  const late = new Promise((resolve) => setTimeout(resolve, 2500));
  const response = await Promise.race([network.catch(() => undefined), late]);
  return response ?? (await stored(request)) ?? network;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") event.respondWith(page(request));
  else if (FILES.includes(url.pathname)) event.respondWith(stored(request).then((hit) => hit ?? fetch(request)));
});
