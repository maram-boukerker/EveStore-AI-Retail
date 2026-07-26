/* EveStore customer storefront service worker — static cache + offline shell only */

const CACHE_VERSION = "evestore-store-v1";
const PRECACHE_URLS = [
  "/offline.html",
  "/manifest.json",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-512-maskable.png",
  "/icons/apple-touch-icon.png",
  "/favicon.ico",
];

const STATIC_DESTINATIONS = new Set(["style", "script", "font", "image", "worker"]);

const BYPASS_PATH_PREFIXES = ["/api/"];

const BYPASS_PATH_SNIPPETS = ["/notifications/stream", "/payments/chargily"];

const BYPASS_HOST_SNIPPETS = [
  "chargily",
  "chargily.net",
  "pay.chargily",
  "fashn.ai",
  "fal.ai",
  "replicate.com",
  "groq.com",
  "mywebar.com",
];

function isBypassRequest(url, request) {
  if (request.method !== "GET") {
    return true;
  }

  if (url.origin !== self.location.origin) {
    return true;
  }

  for (const prefix of BYPASS_PATH_PREFIXES) {
    if (url.pathname.startsWith(prefix)) {
      return true;
    }
  }

  for (const snippet of BYPASS_PATH_SNIPPETS) {
    if (url.pathname.includes(snippet)) {
      return true;
    }
  }

  const host = url.hostname.toLowerCase();
  for (const snippet of BYPASS_HOST_SNIPPETS) {
    if (host.includes(snippet)) {
      return true;
    }
  }

  if (url.searchParams.has("token")) {
    return true;
  }

  return false;
}

function isNavigationRequest(request) {
  return request.mode === "navigate" || request.destination === "document";
}

function isStaticAssetRequest(request) {
  return STATIC_DESTINATIONS.has(request.destination);
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) {
    return cached;
  }

  const response = await fetch(request);
  if (response && response.ok) {
    const cache = await caches.open(CACHE_VERSION);
    await cache.put(request, response.clone());
  }
  return response;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_VERSION);
  const cached = await cache.match(request);

  const networkPromise = fetch(request)
    .then((response) => {
      if (response && response.ok) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => null);

  if (cached) {
    networkPromise.catch(() => {});
    return cached;
  }

  const networkResponse = await networkPromise;
  if (networkResponse) {
    return networkResponse;
  }

  throw new Error("offline");
}

async function networkFirstNavigation(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      return response;
    }

    const shell = await fetch("/index.html", { cache: "no-store" });
    if (shell && shell.ok) {
      return shell;
    }
  } catch {
    /* fall through */
  }

  const offline = await caches.match("/offline.html");
  if (offline) {
    return offline;
  }

  return new Response("You are offline. Please reconnect to continue shopping.", {
    status: 503,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (isBypassRequest(url, request)) {
    return;
  }

  if (isNavigationRequest(request)) {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  if (isStaticAssetRequest(request)) {
    event.respondWith(
      staleWhileRevalidate(request).catch(() => cacheFirst(request))
    );
    return;
  }

  event.respondWith(
    fetch(request).catch(async () => {
      const cached = await caches.match(request);
      if (cached) {
        return cached;
      }
      throw new Error("offline");
    })
  );
});
