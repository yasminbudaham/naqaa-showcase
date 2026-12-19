// Keeps Dirtna working offline after the first visit.
const CACHE = "dirtna-v18";
const FILES = ["./", "index.html", "styles.css", "app.js", "config.js", "cloud.js", "data.js", "vendor/qrcode.js", "manifest.json", "assets/tab-v8-64.png", "assets/logo-full.png", "assets/logo-loader.webp", "assets/logo-header.webp", "vendor/jsQR.js", "assets/app-v8-192.png", "assets/tab-v8-192.png", "map.js", "icons.js", "vendor/leaflet/leaflet.js", "vendor/leaflet/leaflet.css",
  "fonts/el-messiri-arabic-400-normal.woff2", "fonts/el-messiri-arabic-700-normal.woff2", "fonts/tajawal-arabic-400-normal.woff2", "fonts/tajawal-arabic-500-normal.woff2", "fonts/tajawal-arabic-700-normal.woff2"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => { if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin || e.request.headers.has("range") || /\.mp4$/.test(new URL(e.request.url).pathname)) return; // live map tiles are not cached
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request))); });
