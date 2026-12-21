const CACHE = "maktaba-v13";
const CORE = ["./", "index.html", "manifest.json", "icon.svg", "icon-192.png", "icon-512.png", "vendor/fonts/cairo/cairo-400.woff2", "vendor/fonts/cairo/cairo-700.woff2", "vendor/fonts/aref-ruqaa/aref-400.woff2", "vendor/fonts/aref-ruqaa/aref-700.woff2", "vendor/fonts/amiri/amiri-400.woff", "vendor/fonts/amiri/amiri-700.woff", "vendor/fonts/noto-naskh-arabic-400.woff", "vendor/fonts/noto-naskh-arabic-700.woff", "vendor/pdfjs/pdf.min.js", "vendor/pdfjs/pdf.worker.min.js", "vendor/page-flip/page-flip.browser.js"];
const CDN = [];
const HOSTS = /(^|\.)(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/;

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(CORE.map(async u => { try { await c.add(u); } catch (x) {} }));
    await Promise.all(CDN.map(async u => { try { await c.put(u, await fetch(u, { mode: "no-cors" })); } catch (x) {} }));
    self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
async function cacheFirst(req){
  const c = await caches.open(CACHE), hit = await c.match(req);
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res && (res.ok || res.type === "opaque")) c.put(req, res.clone());
    return res;
  } catch (err) { return Response.error(); }
}
async function pageFirst(req){
  const c = await caches.open(CACHE);
  try {
    const res = await Promise.race([fetch(req), new Promise((_, rj) => setTimeout(rj, 4000))]);
    if (res && res.ok) c.put("index.html", res.clone());
    return res;
  } catch (err) {
    return (await c.match("index.html")) || (await c.match("./")) || Response.error();
  }
}
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (u.origin !== location.origin && !HOSTS.test(u.hostname)) return;
  e.respondWith(req.mode === "navigate" ? pageFirst(req) : cacheFirst(req));
});
