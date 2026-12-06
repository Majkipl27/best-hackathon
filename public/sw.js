/*
 * Pomożesz? service worker (Foundation, PWA). Minimal on purpose.
 *
 * What it caches (one versioned cache):
 *   - at install: the offline fallback page (/offline, self-contained HTML), the icons and the
 *     manifest;
 *   - while the app is used: Next's build assets under /_next/static/ (JS/CSS chunks, fonts),
 *     but only responses the server marks `immutable` — content-hashed, never personal.
 *
 * What it never caches: /api/**, pages (HTML or RSC payloads), anything with a query string,
 * anything from another origin, anything that isn't a plain GET. Pages are network-first: the
 * network always answers when it can; only when it can't, the offline page is shown.
 *
 * Bump VERSION when the precache list or these rules change; old caches are deleted on
 * activate. Registered only in production builds (app/pwa.tsx).
 */
const VERSION = "v1";
const CACHE = `pomozesz-shell-${VERSION}`;
const OFFLINE_URL = "/offline";
const PRECACHE = [
  OFFLINE_URL,
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-192.png",
  "/icons/maskable-512.png",
  "/apple-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // credentials: "omit" — the precached files must never carry a session.
      await Promise.all(
        PRECACHE.map(async (url) => {
          const res = await fetch(url, { credentials: "omit", cache: "reload" });
          if (res.ok) await cache.put(url, res);
          // Without the offline page there is no point in taking over: fail the install.
          else if (url === OFFLINE_URL) throw new Error(`precache ${url}: ${res.status}`);
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names.filter((n) => n.startsWith("pomozesz-") && n !== CACHE).map((n) => caches.delete(n)),
      );
      await self.clients.claim();
    })(),
  );
});

/** Content-hashed build assets: safe to keep forever (until the next VERSION). */
function isImmutableAsset(url) {
  return url.pathname.startsWith("/_next/static/") && !url.search;
}

function isPrecached(url) {
  return !url.search && PRECACHE.includes(url.pathname);
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return; // never touched: browser default, no cache

  // Page loads: network first, the offline page when the network fails. Never stored.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(async () => {
        const cache = await caches.open(CACHE);
        return (await cache.match(OFFLINE_URL)) || Response.error();
      }),
    );
    return;
  }

  // Build assets: cache first; store only what the server marks immutable (production).
  if (isImmutableAsset(url)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        const cc = res.headers.get("cache-control") || "";
        if (res.ok && res.type === "basic" && cc.includes("immutable")) {
          await cache.put(req, res.clone());
        }
        return res;
      })(),
    );
    return;
  }

  // Icons and manifest: the cached copy, refreshed in the background.
  if (isPrecached(url) && url.pathname !== OFFLINE_URL) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        const hit = await cache.match(url.pathname);
        const update = fetch(req, { credentials: "omit" })
          .then(async (res) => {
            if (res.ok) await cache.put(url.pathname, res.clone());
            return res;
          })
          .catch(() => undefined);
        if (hit) {
          event.waitUntil(update);
          return hit;
        }
        return (await update) || Response.error();
      })(),
    );
  }
  // Everything else (RSC payloads, images, other pages' data): untouched.
});
