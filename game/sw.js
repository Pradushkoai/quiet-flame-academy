// Service worker PWA «Академия Тихого Пламени».
// Кэширует оболочку и весь контент Пролога (P0–P4), Акта I (I1–I7),
// Акта II (II1–II5), Акта III (III1–III6), Акта IV (IV1–IV6), Акта V (V1–V5)
// и Финала (F1), чтобы кампания игралась без сети.
//
// Обновление: новый worker ставится в очередь, страница показывает баннер
// (js/pwa.js) и по подтверждению присылает SKIP_WAITING; сейв v3 живёт
// в localStorage и от смены worker'а не страдает.
// При правке файлов оболочки или контента поднимай VERSION — старые кэши
// удаляются в activate.

const VERSION = "2026-12-15.1";
const PREFIX = "quiet-flame";
const SHELL_CACHE = `${PREFIX}-shell-${VERSION}`;
const CONTENT_CACHE = `${PREFIX}-content-${VERSION}`;
const RUNTIME_CACHE = `${PREFIX}-runtime-${VERSION}`;

const PRECACHE_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/base.css",
  "./js/main.js",
  "./js/pwa.js",
  "./js/engine/content.js",
  "./js/engine/scene.js",
  "./js/engine/dialogue.js",
  "./js/engine/save.js",
  "./js/engine/rules.js",
  "./js/engine/dom.js",
  "./js/engine/map.js",
  "./js/engine/codex.js",
  "./js/engine/party.js",
  "./js/engine/boss.js",
  "./js/engine/boss-void.js",
  "./js/engine/tasks/m1-sort.js",
  "./js/engine/tasks/m9-signs.js",
  "./js/engine/tasks/m10-balance.js",
  "./js/engine/tasks/m1-classify.js",
  "./js/engine/tasks/m1-match.js",
  "./js/engine/tasks/m0-compose.js",
  "./js/engine/tasks/m0-spot.js",
  "./js/engine/tasks/quiz.js",
  "./js/engine/tasks/m2-lens.js",
  "./js/engine/tasks/m3-mass.js",
  "./js/engine/tasks/m4-pipeline.js",
  "./js/engine/tasks/formula-builder.js",
  "./js/engine/tasks/m5-formula.js",
  "./js/engine/tasks/m6-atoms.js",
  "./js/engine/tasks/m7-mr.js",
  "./js/engine/tasks/m8-valency.js",
  "./js/engine/tasks/m11-apparatus.js",
  "./js/engine/tasks/m12-titration.js",
  "./js/engine/tasks/m13-purification.js",
  "./js/engine/audio.js",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/maskable-512.png",
  "./assets/icons/apple-touch-icon-180.png"
];

const PRECACHE_CONTENT = [
  "./content/acts/index.json",
  "./content/acts/prologue.json",
  "./content/acts/act1.json",
  "./content/acts/act2.json",
  "./content/acts/act3.json",
  "./content/acts/act4.json",
  "./content/acts/act5.json",
  "./content/acts/finale.json",
  "./content/nodes/P0.json",
  "./content/nodes/P1.json",
  "./content/nodes/P2.json",
  "./content/nodes/P3.json",
  "./content/nodes/P4.json",
  "./content/nodes/I1.json",
  "./content/nodes/I2.json",
  "./content/nodes/I3.json",
  "./content/nodes/I4.json",
  "./content/nodes/I5.json",
  "./content/nodes/I6.json",
  "./content/nodes/I7.json",
  "./content/nodes/II1.json",
  "./content/nodes/II2.json",
  "./content/nodes/II3.json",
  "./content/nodes/II4.json",
  "./content/nodes/II5.json",
  "./content/nodes/III1.json",
  "./content/nodes/III2.json",
  "./content/nodes/III3.json",
  "./content/nodes/III4.json",
  "./content/nodes/III5.json",
  "./content/nodes/III6.json",
  "./content/nodes/IV1.json",
  "./content/nodes/IV2.json",
  "./content/nodes/IV3.json",
  "./content/nodes/IV4.json",
  "./content/nodes/IV5.json",
  "./content/nodes/IV6.json",
  "./content/nodes/V1.json",
  "./content/nodes/V2.json",
  "./content/nodes/V3.json",
  "./content/nodes/V4.json",
  "./content/nodes/V5.json",
  "./content/nodes/F1.json",
  "./content/dialogues/P0.json",
  "./content/dialogues/P1.json",
  "./content/dialogues/P2.json",
  "./content/dialogues/P3.json",
  "./content/dialogues/P4.json",
  "./content/dialogues/I1.json",
  "./content/dialogues/I2.json",
  "./content/dialogues/I3.json",
  "./content/dialogues/I4.json",
  "./content/dialogues/I5.json",
  "./content/dialogues/I6.json",
  "./content/dialogues/I7.json",
  "./content/dialogues/II1.json",
  "./content/dialogues/II2.json",
  "./content/dialogues/II3.json",
  "./content/dialogues/II4.json",
  "./content/dialogues/II5.json",
  "./content/dialogues/III1.json",
  "./content/dialogues/III2.json",
  "./content/dialogues/III3.json",
  "./content/dialogues/III4.json",
  "./content/dialogues/III5.json",
  "./content/dialogues/III6.json",
  "./content/dialogues/IV1.json",
  "./content/dialogues/IV2.json",
  "./content/dialogues/IV3.json",
  "./content/dialogues/IV4.json",
  "./content/dialogues/IV5.json",
  "./content/dialogues/IV6.json",
  "./content/dialogues/V1.json",
  "./content/dialogues/V2.json",
  "./content/dialogues/V3.json",
  "./content/dialogues/V4.json",
  "./content/dialogues/V5.json",
  "./content/dialogues/F1.json",
  "./content/codex.json"
];

const INDEX_URL = new URL("./index.html", self.location).href;

function fill(cacheName, entries) {
  return caches.open(cacheName).then((cache) => cache.addAll(entries));
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      await Promise.all([
        fill(SHELL_CACHE, PRECACHE_SHELL),
        fill(CONTENT_CACHE, PRECACHE_CONTENT)
      ]);
      // Первая установка — активируемся сразу; обновление ждёт подтверждения
      // и получает сообщение SKIP_WAITING от js/pwa.js.
      if (!self.registration.active) {
        await self.skipWaiting();
      }
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const known = new Set([SHELL_CACHE, CONTENT_CACHE, RUNTIME_CACHE]);
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(`${PREFIX}-`) && !known.has(key))
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

async function cacheFirst(request) {
  const cache = await caches.open(SHELL_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response && response.ok) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    return new Response("", { status: 503, statusText: "Offline" });
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CONTENT_CACHE);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then(async (response) => {
      if (response && response.ok) await cache.put(request, response.clone());
      return response;
    })
    .catch(() => null);
  if (cached) {
    // Обновляем кэш в фоне, не задерживая ответ.
    network.catch(() => {});
    return cached;
  }
  const fresh = await network;
  return fresh || new Response("", { status: 503, statusText: "Offline" });
}

async function networkFirst(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    return cached || new Response("", { status: 503, statusText: "Offline" });
  }
}

async function navigationHandler(request) {
  const cache = await caches.open(SHELL_CACHE);
  const cached = (await cache.match(request)) || (await cache.match(INDEX_URL));
  const network = fetch(request)
    .then(async (response) => {
      if (response && response.ok) await cache.put(INDEX_URL, response.clone());
      return response;
    })
    .catch(() => null);

  if (cached) {
    // Оболочка из кэша, свежий HTML подтягиваем в фон.
    network.catch(() => {});
    return cached;
  }
  const fresh = await network;
  return (
    fresh ||
    new Response("Академия Тихого Пламени: нет сети и нет кэша.", {
      status: 503,
      statusText: "Offline",
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    })
  );
}

function isContent(url) {
  return url.pathname.includes("/content/");
}

function isShellAsset(url) {
  return (
    url.pathname.endsWith("/manifest.webmanifest") ||
    url.pathname.includes("/css/") ||
    url.pathname.includes("/js/") ||
    url.pathname.includes("/assets/")
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(navigationHandler(request));
    return;
  }
  if (isContent(url)) {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }
  if (isShellAsset(url)) {
    event.respondWith(cacheFirst(request));
    return;
  }
  event.respondWith(networkFirst(request));
});
