const CACHE_NAME = "calendar-2027-v3";
const FILES = ["./", "./index.html", "./manifest.json"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      cache.addAll(FILES.map(url =>
        new Request(url, {cache: "reload"})
      ))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k =>
        k.startsWith("calendar-2027-") &&
        k !== CACHE_NAME
      ).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  if (new URL(event.request.url).origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request, {cache: "no-store"})
      .then(async response => {
        if (!response.ok) throw new Error("Network error");
        const cache = await caches.open(CACHE_NAME);
        await cache.put(event.request, response.clone());
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(event.request);
        if (cached) return cached;
        if (event.request.mode === "navigate") {
          const page = await caches.match("./index.html");
          if (page) return page;
        }
        return Response.error();
      })
  );
});
