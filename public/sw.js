/* AMILCARGIT · service worker (modo sin conexión)
 *
 * - Páginas (/, /inicio): red primero, copia en caché si no hay internet.
 * - /_next/static/*: caché primero (archivos con hash, no cambian).
 * - Imágenes, fuentes y demás: devuelve la copia y la actualiza en segundo plano.
 * - Video y audio externos: se guardan completos y se sirven con soporte de Range.
 * - /api/* nunca se intercepta.
 */
const VERSION = "v6";
const SHELL_CACHE = `amilcargit-shell-${VERSION}`;
const MEDIA_CACHE = `amilcargit-media-${VERSION}`;

const CORE = ["/", "/inicio", "/offline.html", "/icon.svg", "/manifest.webmanifest"];
const EXTERNAL_HOSTS = ["files.catbox.moe", "www.image2url.com", "fonts.googleapis.com", "fonts.gstatic.com"];
const MEDIA_EXT = /\.(mp4|webm|mp3|m4a|ogg|wav)(\?|$)/i;
const AUDIO_EXT = /\.(mp3|m4a|ogg|wav)$/i;
const MAX_MEDIA_BYTES = 40 * 1024 * 1024;
const MAX_STATIC_ENTRIES = 150;
const NAVIGATION_TIMEOUT_MS = 5000;

const inflightMedia = new Set();

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      await Promise.allSettled(
        CORE.map(async (path) => {
          const response = await fetch(path, { cache: "reload" });
          if (!response.ok) return;
          await cache.put(path, response.clone());
          if (isHtml(response)) await cacheAssetsFromHtml(await response.text());
        })
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = [SHELL_CACHE, MEDIA_CACHE];
      const names = await caches.keys();
      await Promise.all(names.filter((name) => !keep.includes(name)).map((name) => caches.delete(name)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "SKIP_WAITING") self.skipWaiting();
  if (data.type === "CACHE_URLS" && Array.isArray(data.urls)) event.waitUntil(cacheUrls(data.urls));
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  // Las comprobaciones de versión (cache: "no-store") deben llegar siempre a la red.
  if (request.cache === "no-store" || request.cache === "reload") return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;
  if (sameOrigin && url.pathname.startsWith("/api/")) return;
  if (!sameOrigin && !EXTERNAL_HOSTS.includes(url.hostname)) return;

  if (isMediaRequest(request, url)) {
    event.respondWith(handleMedia(event, request));
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(event, request, url));
    return;
  }
  // Las peticiones RSC de Next dependen de cabeceras: se dejan pasar. Si fallan, Next hace una navegación normal.
  if (sameOrigin && (request.headers.get("RSC") || url.searchParams.has("_rsc"))) return;

  if (sameOrigin && url.pathname.startsWith("/_next/static/")) {
    event.respondWith(handleStatic(event, request));
    return;
  }
  event.respondWith(staleWhileRevalidate(event, request));
});

function isHtml(response) {
  return (response.headers.get("content-type") || "").includes("text/html");
}

function isMediaRequest(request, url) {
  return (
    request.destination === "video" ||
    request.destination === "audio" ||
    MEDIA_EXT.test(url.pathname + url.search) ||
    request.headers.has("range")
  );
}

async function handleNavigation(event, request, url) {
  const cache = await caches.open(SHELL_CACHE);
  const path = url.pathname;
  const cached = await cache.match(path);
  try {
    const response = await fetchWithTimeout(request, cached ? NAVIGATION_TIMEOUT_MS : 0);
    if (response.ok && isHtml(response)) {
      const copy = response.clone();
      event.waitUntil(
        (async () => {
          await cache.put(path, copy.clone());
          await cacheAssetsFromHtml(await copy.text());
        })()
      );
    }
    return response;
  } catch {
    if (cached) return cached;
    return (await cache.match("/offline.html")) || Response.error();
  }
}

async function fetchWithTimeout(request, timeoutMs) {
  if (!timeoutMs) return fetch(request);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(request, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function handleStatic(event, request) {
  const cache = await caches.open(SHELL_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.status === 200) {
      await cache.put(request, response.clone());
      event.waitUntil(trimStatic(cache));
    }
    return response;
  } catch {
    return Response.error();
  }
}

async function staleWhileRevalidate(event, request) {
  const cache = await caches.open(SHELL_CACHE);
  const cached = await cache.match(request);
  const update = fetch(request)
    .then((response) => {
      if (response.status === 200 || response.type === "opaque") cache.put(request, response.clone());
      return response;
    })
    .catch(() => null);
  if (cached) {
    event.waitUntil(update);
    return cached;
  }
  return (await update) || Response.error();
}

async function handleMedia(event, request) {
  const cache = await caches.open(MEDIA_CACHE);
  const cached = await cache.match(request.url);
  if (cached) {
    const range = request.headers.get("range");
    // Una respuesta opaca (guardada sin CORS) no se puede recortar: se entrega completa.
    return range && cached.type !== "opaque" ? rangeResponse(cached, range) : cached;
  }
  // No se descarga una segunda copia mientras la página ya está transmitiendo el archivo:
  // el guardado completo lo pide la página con calma (mensaje CACHE_URLS) cuando todo cargó.
  try {
    return await fetch(request);
  } catch {
    return Response.error();
  }
}

// Guarda el archivo completo. Primero con CORS (permite recortar por Range, sirve para video y audio).
// Si el servidor no permite CORS, los audios se guardan como respuesta opaca, que el reproductor puede usar completa.
async function storeMedia(url) {
  if (inflightMedia.has(url)) return;
  inflightMedia.add(url);
  try {
    const cache = await caches.open(MEDIA_CACHE);
    if (await cache.match(url)) return;
    if (await storeWithCors(cache, url)) return;
    if (AUDIO_EXT.test(new URL(url).pathname)) await storeOpaque(cache, url);
  } catch {
    // Sin red: no se puede guardar, no es un error.
  } finally {
    inflightMedia.delete(url);
  }
}

// true si el archivo quedó guardado o se descartó a propósito (muy grande); false si CORS falló.
async function storeWithCors(cache, url) {
  let response;
  try {
    response = await fetch(url, { mode: "cors" });
  } catch {
    return false;
  }
  if (response.status !== 200) return true;
  const declared = Number(response.headers.get("content-length") || 0);
  if (declared > MAX_MEDIA_BYTES) return true;
  const blob = await response.blob();
  if (blob.size === 0 || blob.size > MAX_MEDIA_BYTES) return true;
  await cache.put(
    url,
    new Response(blob, {
      status: 200,
      headers: {
        "Content-Type": response.headers.get("content-type") || blob.type || "application/octet-stream",
        "Content-Length": String(blob.size),
        "Accept-Ranges": "bytes",
      },
    })
  );
  return true;
}

async function storeOpaque(cache, url) {
  const response = await fetch(url, { mode: "no-cors" });
  if (response.type === "opaque") await cache.put(url, response);
}

async function rangeResponse(response, header) {
  const blob = await response.blob();
  const size = blob.size;
  const type = response.headers.get("content-type") || blob.type || "application/octet-stream";
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match || (match[1] === "" && match[2] === "")) {
    return new Response(blob, { status: 200, headers: { "Content-Type": type, "Content-Length": String(size) } });
  }
  let start;
  let end;
  if (match[1] === "") {
    start = Math.max(size - Number(match[2]), 0);
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
  }
  if (start >= size || start > end) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": type,
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes",
    },
  });
}

// Next solo descarga los chunks de una ruta cuando se visita: se leen del HTML para tenerlos listos sin conexión.
async function cacheAssetsFromHtml(html) {
  const found = new Set();
  const pattern = /["'(](\/_next\/static\/[^"'()\s\\]+)/g;
  let match;
  while ((match = pattern.exec(html)) !== null) found.add(match[1]);
  await cacheUrls([...found]);
}

async function cacheUrls(urls) {
  const shell = await caches.open(SHELL_CACHE);
  for (const raw of urls) {
    let url;
    try {
      url = new URL(raw, self.location.origin);
    } catch {
      continue;
    }
    const sameOrigin = url.origin === self.location.origin;
    if (sameOrigin && url.pathname.startsWith("/api/")) continue;
    if (!sameOrigin && !EXTERNAL_HOSTS.includes(url.hostname)) continue;

    if (MEDIA_EXT.test(url.pathname)) {
      await storeMedia(url.href);
      continue;
    }
    try {
      if (await shell.match(url.href)) continue;
      const response = await fetch(url.href, sameOrigin ? undefined : { mode: "no-cors" });
      if (response.status === 200 || response.type === "opaque") await shell.put(url.href, response);
    } catch {
      // Se reintentará en la próxima visita.
    }
  }
  await trimStatic(shell);
}

async function trimStatic(cache) {
  const keys = await cache.keys();
  const statics = keys.filter((key) => new URL(key.url).pathname.startsWith("/_next/static/"));
  const excess = statics.length - MAX_STATIC_ENTRIES;
  for (let i = 0; i < excess; i += 1) await cache.delete(statics[i]);
}
