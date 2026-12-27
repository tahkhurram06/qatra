// Lets Qatra open without internet. Nothing private is kept: no staff pages,
// no tanker requests, only the public pages, their files and the report list.
const CACHE = "qatra-v4";
const PAGES = ["/", "/report", "/tanker", "/areas"];

// Matches the app's own files, wherever their names are written.
// Vercel puts them under static/immutable/.
const FILE = /static\/(?:immutable\/)?(?:chunks|media)\/[^"'\\\s)]+/g;

/**
 * Saves a file, then every file it names. A script can ask for others only
 * when needed (the maps do), and those must be on the phone too.
 */
async function saveFile(cache, url, seen) {
  if (seen.has(url)) return;
  seen.add(url);
  const response = (await cache.match(url)) ?? (await fetch(url));
  if (!response.ok) return;
  const path = url.split("?")[0];
  const text = /\.(js|css)$/.test(path) ? await response.clone().text() : "";
  await cache.put(url, response);
  if (path.endsWith(".js")) return saveNamed(cache, text, seen);
  // Stylesheets name their fonts from where they are (../media/), Urdu included.
  const fonts = new Set(text.match(/\.\.\/media\/[^"')\s]+\.woff2/g) ?? []);
  await Promise.all(
    [...fonts].map((font) =>
      saveFile(cache, new URL(font, new URL(url, self.location.origin)).pathname, seen).catch(() => {}),
    ),
  );
}

function saveNamed(cache, text, seen) {
  const files = new Set(text.match(FILE) ?? []);
  return Promise.all([...files].map((file) => saveFile(cache, "/_next/" + file, seen).catch(() => {})));
}

async function savePage(cache, page, seen) {
  const response = await fetch(page, { cache: "reload" });
  if (!response.ok) return;
  const html = await response.clone().text();
  await cache.put(page, response);
  await saveNamed(cache, html, seen);
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => {
        const seen = new Set();
        return Promise.all(PAGES.map((page) => savePage(cache, page, seen).catch(() => {})));
      })
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

/** For files whose name changes whenever their contents do. */
async function savedFirst(request) {
  const cache = await caches.open(CACHE);
  // A version tag after "?" doesn't change what the file holds.
  const saved = await cache.match(request, { ignoreSearch: true });
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

/** The newest answer when there is internet, the last one when there is not. */
async function networkFirst(request, key) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(key);
  try {
    // With a copy to fall back on, don't wait long on a weak signal.
    const response = await fetch(request, saved ? { signal: AbortSignal.timeout(6000) } : {});
    if (response.ok) await cache.put(key, response.clone());
    else if (saved && response.status >= 500) return markSaved(saved);
    return response;
  } catch (error) {
    if (saved) return markSaved(saved);
    throw error;
  }
}

/** Tells the page this is an old copy, so it isn't shown as up to date. */
function markSaved(response) {
  const headers = new Headers(response.headers);
  headers.set("x-saved-copy", "1");
  return new Response(response.body, { status: response.status, headers });
}

// An alert sent by the server, which arrives even when Qatra is closed.
self.addEventListener("push", (event) => {
  const data = event.data?.json() ?? {};
  event.waitUntil(
    self.registration.showNotification(data.title ?? "Qatra", {
      body: data.body,
      icon: "/icon-192.png",
      tag: data.tag,
      data: { url: data.url },
      vibrate: [400, 150, 400],
    }),
  );
});

// Tapping an alert opens the screen it is about; a tanker alert, the tanker.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url ?? "/tanker";
  event.waitUntil(
    self.clients
      .matchAll({ type: "window" })
      .then(([open]) => (open ? open.focus().then(() => open.navigate(url)) : self.clients.openWindow(url))),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/_next/static/") || url.pathname === "/icon.svg") {
    event.respondWith(savedFirst(request));
  } else if (request.mode === "navigate" ? PAGES.includes(url.pathname) : url.pathname === "/api/reports") {
    event.respondWith(networkFirst(request, url.pathname));
  }
});
