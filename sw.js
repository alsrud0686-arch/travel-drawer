/* 여행서랍 서비스 워커: 늘 최신 파일을 먼저 받고, 인터넷이 없으면 저장해 둔 걸 보여줘요 */
const V = 'td-app-35';
const KEEP = [V, 'td-lib', 'td-tiles', 'td-data'];
const SHELL = ['./', './index.html', './css/style.css', './js/app.js', './js/pixel.js', './js/config.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];
const LIB = /^https:\/\/(cdn\.jsdelivr\.net\/npm\/(leaflet|sortablejs|pretendard)|fonts\.googleapis\.com|fonts\.gstatic\.com|www\.gstatic\.com\/firebasejs\/)/;
const TILES = /^https:\/\/tile\.openstreetmap\.org\//;
const DATA = /^https:\/\/(api\.open-meteo\.com|archive-api\.open-meteo\.com|open\.er-api\.com|latest\.currency-api\.pages\.dev|cdn\.jsdelivr\.net\/npm\/@fawazahmed0)/;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => { })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const ks = await caches.keys(), old = ks.some(k => /^td-app-(\d|[12]\d|3[0-4])$/.test(k));
    await Promise.all(ks.filter(k => !KEEP.includes(k)).map(k => caches.delete(k))); await self.clients.claim();
    // 스스로 새 버전을 확인하지 못하던 예전 화면은 한 번만 다시 열어줘요
    if (old) for (const c of await self.clients.matchAll({ type: 'window' })) try { await c.navigate(c.url); } catch (x) { }
  })());
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = r.url;
  if (u.startsWith(self.location.origin + '/')) { if (new URL(u).pathname.startsWith(new URL(self.registration.scope).pathname)) e.respondWith(netFirst(r, V, r.mode === 'navigate')); return; }
  if (TILES.test(u)) { e.respondWith(cacheFirst(r, 'td-tiles', 900)); return; }
  if (DATA.test(u)) { e.respondWith(netFirst(r, 'td-data')); return; }
  if (LIB.test(u)) { e.respondWith(swr(r, 'td-lib')); return; }
});
const okRes = res => res && (res.ok || res.type === 'opaque');
async function netFirst(r, name, nav) {
  const c = await caches.open(name);
  const net = (nav ? fetch(r.url, { cache: 'no-cache' }) : fetch(r)).then(res => { if (res.ok) c.put(r, res.clone()).catch(() => { }); return res; });
  try {
    const cached = nav ? (await c.match(r, { ignoreSearch: true }) || await c.match('./')) : null;
    // 페이지는 6초 안에 안 오면 저장본을 먼저 보여줘요
    return cached ? await Promise.race([net, new Promise((_, no) => setTimeout(no, 6000))]) : await net;
  } catch (err) {
    const hit = await c.match(r) || await c.match(r, { ignoreSearch: true }) || (nav ? await c.match('./') || await c.match('./index.html') : null);
    if (hit) return hit;
    return net;
  }
}
async function cacheFirst(r, name, max) {
  const c = await caches.open(name), hit = await c.match(r);
  if (hit) return hit;
  const res = await fetch(r);
  if (res.ok) { c.put(r, res.clone()).then(() => trim(c, max)).catch(() => { }); }
  return res;
}
let trimming = false;
async function trim(c, max) { if (trimming) return; trimming = true; try { const ks = await c.keys(); if (ks.length > max) await Promise.all(ks.slice(0, ks.length - max).map(k => c.delete(k))); } finally { trimming = false; } }
async function swr(r, name) {
  const c = await caches.open(name), hit = await c.match(r);
  const net = (nav ? fetch(r.url, { cache: 'no-cache' }) : fetch(r)).then(res => { if (okRes(res)) c.put(r, res.clone()).catch(() => { }); return res; }).catch(() => hit);
  return hit || net;
}
