const CACHE = "maktaba-v7";
const CORE = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png"];
const CDN = [
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js",
  "https://cdn.jsdelivr.net/npm/page-flip@2.0.7/dist/js/page-flip.browser.js"
];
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
