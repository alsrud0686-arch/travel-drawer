/* 여행서랍 — 브라우저에 저장되는 개인 여행 기록 */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const ic = (n, c = 'i', st = '') => `<svg class="${c}"${st ? ` style="${st}"` : ''}><use href="#i-${n}"/></svg>`;
const clone = o => JSON.parse(JSON.stringify(o));
const pad = n => String(n).padStart(2, '0');
const RM = matchMedia('(prefers-reduced-motion: reduce)'), DARK = matchMedia('(prefers-color-scheme: dark)');
const reduced = () => RM.matches, coarse = matchMedia('(pointer: coarse)').matches;

const CATS = ['관광지', '식당', '카페', '숙소', '쇼핑', '액티비티', '교통'];
const CI = { 관광지: 'compass', 식당: 'fork', 카페: 'cup', 숙소: 'home', 쇼핑: 'bag', 액티비티: 'spark', 교통: 'plane' };
const BCATS = ['항공', '숙소', '교통', '식비', '카페·간식', '관광·체험', '쇼핑', '기타'];
const COLORS = { sky: '하늘', lav: '라벤더', lime: '라임' };
const EMOJIS = ['✈️', '🍊', '🐚', '🏝️', '🗼', '🏯', '🌸', '🍜', '⛰️', '🌊', '🏖️', '🎡', '🍣', '🥐', '🗽', '🎄', '☃️', '🌴'];
const CITIES = { '서울': [37.5665, 126.978], '부산': [35.1796, 129.0756], '강릉': [37.7519, 128.8761], '경주': [35.8562, 129.2247], '여수': [34.7604, 127.6622], '전주': [35.8242, 127.148], '제주': [33.38, 126.55], '도쿄': [35.6762, 139.6503], '오사카': [34.6937, 135.5023], '교토': [35.0116, 135.7681], '후쿠오카': [33.5902, 130.4017], '삿포로': [43.0618, 141.3545], '오키나와': [26.2124, 127.6809], '타이베이': [25.033, 121.5654], '홍콩': [22.3193, 114.1694], '상하이': [31.2304, 121.4737], '방콕': [13.7563, 100.5018], '치앙마이': [18.7883, 98.9853], '다낭': [16.0544, 108.2022], '나트랑': [12.2388, 109.1967], '호치민': [10.8231, 106.6297], '하노이': [21.0278, 105.8342], '푸꾸옥': [10.2899, 103.984], '세부': [10.3157, 123.8854], '보라카이': [11.9674, 121.9248], '발리': [-8.4095, 115.1889], '싱가포르': [1.3521, 103.8198], '괌': [13.4443, 144.7937], '사이판': [15.1778, 145.7509], '파리': [48.8566, 2.3522], '런던': [51.5072, -0.1276], '로마': [41.9028, 12.4964], '바르셀로나': [41.3874, 2.1686], '프라하': [50.0755, 14.4378], '뉴욕': [40.7128, -74.006], 'LA': [34.0522, -118.2437], '하와이': [21.3069, -157.8583], '시드니': [-33.8688, 151.2093] };
const KEY = 'td.trips.v1';
const S = { trips: {}, view: 'archive', tab: 'map', cur: null, day: 'all', cat: '전체', q: '', sel: null, ast: 'all', ay: 'all', rday: 1, mode: 'car', pick: null, sq: '', addDay: 1, route: true, road: {} };

/* ── dates ── */
const pd = s => { if (!s) return null; const [y, m, d] = s.split('-').map(Number); return y ? new Date(y, m - 1, d) : null; };
const fd = d => d ? `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}` : '';
const md = d => d ? `${pad(d.getMonth() + 1)}.${pad(d.getDate())}` : '';
const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const nDays = t => { const a = pd(t.start), b = pd(t.end); const span = a && b ? Math.round((b - a) / 864e5) + 1 : 0; return Math.max(span, ...t.plan.map(x => x.day), 1); };
const dayDate = (t, i) => { const a = pd(t.start); if (!a) return null; const d = new Date(a); d.setDate(d.getDate() + i - 1); return d; };
const stat = t => { if (t.wish) return 'wish'; const e = pd(t.end) || pd(t.start); return e && e < today() ? 'done' : 'next'; };
const STL = { wish: '가고 싶은 곳', done: '다녀온 여행', next: '앞으로의 여행' };
const range = t => t.start ? `${fd(pd(t.start))}${t.end && t.end !== t.start ? ' — ' + md(pd(t.end)) : ''}` : '날짜 미정';
const year = t => t.start ? t.start.slice(0, 4) : '언젠가';
const won = n => (Number(n) || 0).toLocaleString('ko-KR') + '원';
const dday = t => { const a = pd(t.start); if (!a || t.wish) return ''; const n = Math.round((a - today()) / 864e5); return n > 0 ? `D-${n}` : ''; };

/* ── trips ── */
function norm(t) {
  t = Object.assign({ name: '새 여행', en: '', emoji: '✈️', place: '', start: '', end: '', wish: false, people: [], color: 'sky', link: '', note: '', booking: '', diary: {}, budget: { total: 0, items: [] }, pack: [], places: [], plan: [], cover: '', photos: [], center: null }, t);
  if (!t.link && t.notion) t.link = t.notion; delete t.notion;
  t.budget = t.budget || { total: 0, items: [] }; t.budget.items = t.budget.items || [];
  ['pack', 'places', 'plan', 'photos', 'people'].forEach(k => { if (!Array.isArray(t[k])) t[k] = []; });
  if (!t.diary || typeof t.diary !== 'object') t.diary = {};
  return t;
}
const T = () => S.trips[S.cur];
const list = () => Object.values(S.trips).sort((a, b) => (b.start || '9999').localeCompare(a.start || '9999') || (b.created || 0) - (a.created || 0));
const pById = (t, id) => t.places.find(p => p.id === id);
const has = p => p && typeof p.lat === 'number' && typeof p.lng === 'number';
const daysOf = (t, pid) => [...new Set(t.plan.filter(x => x.place === pid).map(x => x.day))].sort((a, b) => a - b);
function center(t) { const pts = t.places.filter(has); if (pts.length) { const la = pts.map(p => p.lat).sort((a, b) => a - b), ln = pts.map(p => p.lng).sort((a, b) => a - b); return [la[la.length >> 1], ln[ln.length >> 1]]; } return t.center || CITIES[t.place] || null; }
function km(a, b) { const R = 6371, r = x => x * Math.PI / 180, dl = r(b[0] - a[0]), dn = r(b[1] - a[1]); const q = Math.sin(dl / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(q)); }
const nearC = (t, p) => { const c = center(t); return !c || km([p.lat, p.lng], c) < 400; };
function est(d, mode) { const road = d * (mode === 'car' ? 1.35 : 1.2); return { road, min: Math.max(1, Math.round(road / (mode === 'car' ? 38 : 4.5) * 60)) }; }
const fmin = m => m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ' ' + (m % 60) + '분' : ''}` : `${m}분`;
function dayLine(t, d) { const out = []; t.plan.filter(x => x.day == d && x.place).forEach(x => { const p = pById(t, x.place); if (has(p) && nearC(t, p) && (!out.length || out[out.length - 1].p !== p)) out.push({ x, p }); }); return out; }

/* ── storage ── */
let saveT;
function load() { try { const raw = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k in raw) S.trips[k] = norm(Object.assign(raw[k], { id: k })); S.cur = localStorage.getItem('td.cur') || null; } catch (e) { } if (!S.trips[S.cur]) S.cur = list()[0]?.id || null; }
function save(t) { if (t) t.updated = Date.now(); clearTimeout(saveT); saveT = setTimeout(persist, 250); }
function persist() { try { localStorage.setItem(KEY, JSON.stringify(S.trips)); localStorage.setItem('td.cur', S.cur || ''); setSave(true); } catch (e) { setSave(false, '저장 공간이 가득 찼어요 · 사진을 줄이거나 백업해주세요'); } }
function setSave(ok, msg) {
  const el = $('#save'), lb = +localStorage.getItem('td.backup') || 0, n = Object.keys(S.trips).length;
  const stale = n && Date.now() - lb > 14 * 864e5;
  el.className = 'save' + (msg || stale ? ' warn' : '') + (ok ? ' pulse' : '');
  el.lastElementChild.textContent = msg || (stale ? (lb ? '백업한 지 2주가 지났어요' : '아직 백업 파일이 없어요') : '이 브라우저에 저장됨');
  el.title = stale ? '눌러서 백업 파일 받기' : ''; el.style.cursor = stale ? 'pointer' : '';
  el.onclick = stale ? exportAll : null;
  setTimeout(() => el.classList.remove('pulse'), 600);
}
addEventListener('storage', e => { if (e.key === KEY) { S.trips = {}; load(); render(); } });

/* photos in IndexedDB */
const idb = (() => { let p; const open = () => p || (p = new Promise((res, rej) => { const r = indexedDB.open('td-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); const tx = (mode, f) => open().then(db => new Promise((res, rej) => { const t = db.transaction('p', mode), q = f(t.objectStore('p')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); })); return { get: k => tx('readonly', s => s.get(k)), put: (k, v) => tx('readwrite', s => s.put(v, k)), del: k => tx('readwrite', s => s.delete(k)) }; })();
const urls = {};
async function photoURL(id) { if (urls[id]) return urls[id]; const b = await idb.get(id).catch(() => null); return b ? (urls[id] = URL.createObjectURL(b)) : null; }
function hydrate(root = document) { $$('img[data-photo]', root).forEach(async img => { const u = await photoURL(img.dataset.photo); if (u) img.src = u; else img.replaceWith(Object.assign(document.createElement('span'), { className: 'emo', textContent: img.dataset.alt || '📷' })); }); }
async function shrink(file) { try { const bm = await createImageBitmap(file); const k = Math.min(1, 1600 / Math.max(bm.width, bm.height)); const c = Object.assign(document.createElement('canvas'), { width: Math.round(bm.width * k), height: Math.round(bm.height * k) }); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); return await new Promise(r => c.toBlob(r, 'image/jpeg', .85)) || file; } catch (e) { return file; } }
const photoImg = (id, alt, fallback) => `<img data-photo="${h(id)}" data-alt="${h(fallback || '')}" alt="${h(alt)}" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==">`;

/* ── routing ── */
const TABS = [['map', '장소 지도', 'map'], ['plan', '일정', 'cal'], ['note', '여행 노트', 'note'], ['budget', '예산', 'wallet'], ['pack', '준비물', 'check']];
function swap(fn) { const clear = () => $$('[style*="view-transition-name"]').forEach(e => e.style.viewTransitionName = ''); if (document.startViewTransition && !reduced() && S.rendered && document.visibilityState === 'visible') { try { const v = document.startViewTransition(() => { fn(); }); v.ready.catch(() => { }); v.updateCallbackDone.catch(() => { }); v.finished.catch(() => { }).finally(clear); } catch (e) { fn(); clear(); } } else { fn(); clear(); } }
function route() {
  const k = (location.hash || '#archive').slice(1);
  if (k === 'arch' && S.rendered) return;
  const prev = S.view + S.tab;
  if (TABS.some(x => x[0] === k)) { if (T()) { S.view = 'trip'; S.tab = k; } else S.view = 'archive'; } else S.view = 'archive';
  swap(() => { render(); if (prev !== S.view + S.tab && S.view === 'archive') scrollTo({ top: 0, behavior: 'instant' }); });
}
function go(v) { if (location.hash === '#' + v) route(); else location.hash = v; }
addEventListener('hashchange', route);

/* ── maps: OpenStreetMap(Leaflet) 기본, 구글 지도 키가 있으면 구글 지도 ── */
const TILE = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const MAPS = {}, GEN = {};
const gkey = () => { try { return localStorage.getItem('td.gkey') || ''; } catch (e) { return ''; } };
let gPromise = null, gFailed = false;
const useGoogle = () => !!gkey() && !gFailed;
window.gm_authFailure = () => { if (gFailed) return; gFailed = true; toast('구글 지도 키를 쓸 수 없어요 · 기본 지도로 보여드려요'); render(); };
function loadGoogle() {
  if (window.google?.maps?.Map) return Promise.resolve(window.google);
  if (gPromise) return gPromise;
  gPromise = new Promise((res, rej) => {
    window.__tdg = () => res(window.google);
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(gkey())}&v=weekly&language=ko&region=KR&loading=async&callback=__tdg`;
    s.async = true; s.onerror = () => { gFailed = true; gPromise = null; rej(new Error('gload')); };
    document.head.append(s);
  });
  return gPromise;
}
const DAYC = { light: ['#7a52c9', '#3b8aa0', '#7c8a1e', '#b0577f', '#c27a17'], dark: ['#c6a8ff', '#7fd0e6', '#d3e271', '#f4a6c8', '#ffc56d'] };
const dayColor = d => DAYC[DARK.matches ? 'dark' : 'light'][((d || 1) - 1) % 5];
const GLIGHT = [{ elementType: 'geometry', stylers: [{ color: '#f6f5f0' }] }, { elementType: 'labels.text.fill', stylers: [{ color: '#5f5b66' }] }, { elementType: 'labels.text.stroke', stylers: [{ color: '#f6f5f0' }] }, { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#b9dde7' }] }, { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#5d8794' }] }, { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#eef0e2' }] }, { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#ecebe2' }] }, { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#e1eac4' }] }, { featureType: 'poi', elementType: 'labels.icon', stylers: [{ saturation: -70 }, { lightness: 15 }] }, { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] }, { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#e8dcf6' }] }, { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#d4c2ee' }] }, { featureType: 'road', elementType: 'labels.icon', stylers: [{ saturation: -80 }] }, { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#e6e3dc' }] }, { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#c9c4d6' }] }];
const GDARK = [{ elementType: 'geometry', stylers: [{ color: '#1e1d24' }] }, { elementType: 'labels.text.fill', stylers: [{ color: '#a7a2ae' }] }, { elementType: 'labels.text.stroke', stylers: [{ color: '#141318' }] }, { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#132730' }] }, { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#22232a' }] }, { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#25242c' }] }, { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#262f24' }] }, { featureType: 'poi', elementType: 'labels.icon', stylers: [{ saturation: -80 }, { lightness: -30 }] }, { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2e2c36' }] }, { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#3f3358' }] }, { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#2a2931' }] }];
const pinHtml = (n, cls, i = 0) => `<div class="pin ${cls}" style="--d:${reduced() ? 0 : Math.min(i, 30) * 45}ms"><span>${h(n)}</span></div>`;
function pathSeg(pts) { const seg = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = km(pts[i - 1], pts[i]); seg.push(d); tot += d; } return { seg, tot }; }
function along(pts, seg, tot, f) { f *= tot; let i = 0; while (i < seg.length - 1 && f > seg[i]) { f -= seg[i]; i++; } const a = pts[i], b = pts[i + 1], k = seg[i] ? f / seg[i] : 0; return { ll: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], a, b }; }
function dropMap(key) { const m = MAPS[key]; if (m) { try { m.remove(); } catch (e) { } delete MAPS[key]; } }
async function mkMap(el, key, c, z) {
  const gen = GEN[key] = (GEN[key] || 0) + 1; dropMap(key);
  if (!el) return null;
  if (useGoogle()) { try { await loadGoogle(); if (GEN[key] !== gen || !el.isConnected) return null; const a = googleMap(el, c, z); MAPS[key] = a; return a; } catch (e) { if (GEN[key] !== gen) return null; toast('구글 지도를 불러오지 못했어요 · 기본 지도로 보여드려요'); } }
  if (!window.L) { el.innerHTML = '<div class="empty" style="height:100%;justify-content:center">지도를 불러오지 못했어요. 인터넷 연결을 확인해주세요.</div>'; return null; }
  const a = leafletMap(el, c, z); MAPS[key] = a; return a;
}
function leafletMap(el, c, z) {
  const m = L.map(el, { zoomControl: false, zoomSnap: .25, minZoom: 2, maxZoom: 19, worldCopyJump: true }).setView(c || [30, 127], z || (c ? 10 : 3), { animate: false });
  L.control.zoom({ position: 'bottomright' }).addTo(m); m.attributionControl.setPrefix(false);
  L.tileLayer(TILE, { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors' }).addTo(m);
  let dead = false, raf = 0;
  const A = {
    kind: 'osm',
    pin(ll, n, cls, i, o = {}) { const mk = L.marker(ll, { icon: L.divIcon({ className: '', html: pinHtml(n, cls, i), iconSize: [32, 32], iconAnchor: [16, 39] }), title: o.title || '', draggable: !!o.draggable, zIndexOffset: o.top ? 1000 : 0 }).addTo(m); if (o.onClick) mk.on('click', o.onClick); if (o.onDrag) mk.on('dragend', e => { const p = e.target.getLatLng(); o.onDrag([p.lat, p.lng]); }); },
    line(pts, d, road) { L.polyline(pts, { className: 'route' + (road ? ' road' : '') + ' d' + (((d || 1) - 1) % 5 + 1), interactive: false }).addTo(m); },
    fit(pts, cc, zz, mx = 14) { if (pts.length > 1) m.fitBounds(L.latLngBounds(pts), { padding: [50, 50], maxZoom: mx, animate: false }); else if (pts.length === 1) m.setView(pts[0], 13, { animate: false }); else if (cc) m.setView(cc, zz || 10, { animate: false }); },
    view(ll, zz) { m.setView(ll, Math.max(m.getZoom(), zz), { animate: false }); },
    onClick(cb) { m.on('click', e => cb([e.latlng.lat, e.latlng.lng])); },
    cursor(on) { el.classList.toggle('picking', !!on); },
    refresh(f) { setTimeout(() => { if (!dead && el.isConnected) { m.invalidateSize({ animate: false }); f && f(); } }, 80); },
    jet(pts) {
      if (reduced() || pts.length < 2) return; const { seg, tot } = pathSeg(pts); if (!tot) return;
      const mk = L.marker(pts[0], { interactive: false, keyboard: false, icon: L.divIcon({ className: '', html: '<div class="jetm">✈️</div>', iconSize: [24, 24], iconAnchor: [12, 12] }), zIndexOffset: 2000 }).addTo(m);
      const dur = Math.min(14000, 4000 + pts.length * 900); let t0;
      const step = ts => { if (dead) return; t0 = t0 || ts; const { ll, a, b } = along(pts, seg, tot, ((ts - t0) % dur) / dur); mk.setLatLng(ll); const p1 = m.latLngToLayerPoint(a), p2 = m.latLngToLayerPoint(b), e = mk.getElement()?.firstChild; if (e) e.style.transform = `rotate(${Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI + 45}deg)`; raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    },
    remove() { dead = true; cancelAnimationFrame(raf); m.stop(); m.remove(); }
  };
  return A;
}
function googleMap(el, c, z) {
  const g = google.maps; el.innerHTML = '';
  const map = new g.Map(el, { center: { lat: (c || [30, 127])[0], lng: (c || [30, 127])[1] }, zoom: z || (c ? 10 : 3), styles: DARK.matches ? GDARK : GLIGHT, disableDefaultUI: true, zoomControl: true, zoomControlOptions: { position: g.ControlPosition.RIGHT_BOTTOM }, gestureHandling: 'cooperative', clickableIcons: false, backgroundColor: DARK.matches ? '#132730' : '#b9dde7' });
  const items = [], timers = []; let dead = false, raf = 0;
  const LL = p => new g.LatLng(p[0], p[1]);
  class Html extends g.OverlayView {
    constructor(pos, html, ax, ay, o = {}) { super(); this.pos = LL(pos); this.html = html; this.ax = ax; this.ay = ay; this.o = o; this.setMap(map); }
    onAdd() {
      const d = this.div = document.createElement('div'); d.style.cssText = `position:absolute;cursor:${this.o.onClick || this.o.draggable ? 'pointer' : 'default'};z-index:${this.o.z || 1};touch-action:none`; d.innerHTML = this.html; if (this.o.title) d.title = this.o.title;
      if (this.o.passive) d.style.pointerEvents = 'none';
      (this.o.passive ? this.getPanes().overlayLayer : this.getPanes().overlayMouseTarget).appendChild(d);
      g.OverlayView.preventMapHitsAndGesturesFrom(d);
      let drag = null;
      d.addEventListener('pointerdown', e => { if (!this.o.draggable) return; const r = el.getBoundingClientRect(), tip = this.getProjection().fromLatLngToContainerPixel(this.pos); drag = { dx: e.clientX - r.left - tip.x, dy: e.clientY - r.top - tip.y, moved: false }; d.setPointerCapture(e.pointerId); });
      d.addEventListener('pointermove', e => { if (!drag) return; const r = el.getBoundingClientRect(); const ll = this.getProjection().fromContainerPixelToLatLng(new g.Point(e.clientX - r.left - drag.dx, e.clientY - r.top - drag.dy)); if (ll) { this.pos = ll; drag.moved = true; this.draw(); } });
      d.addEventListener('pointerup', () => { if (!drag) return; const mv = drag.moved; drag = null; if (mv && this.o.onDrag) this.o.onDrag([this.pos.lat(), this.pos.lng()]); else this.o.onClick && this.o.onClick(); });
      if (!this.o.draggable && this.o.onClick) d.addEventListener('click', () => this.o.onClick());
    }
    draw() { const p = this.getProjection()?.fromLatLngToDivPixel(this.pos); if (p && this.div) { this.div.style.left = (p.x - this.ax) + 'px'; this.div.style.top = (p.y - this.ay) + 'px'; } }
    onRemove() { this.div?.remove(); this.div = null; }
    move(ll) { this.pos = LL(ll); this.draw(); }
  }
  const A = {
    kind: 'google',
    pin(ll, n, cls, i, o = {}) { items.push(new Html(ll, pinHtml(n, cls, i), 16, 39, { ...o, z: o.top ? 20 : 10 })); },
    line(pts, d, road) {
      const col = dayColor(d);
      if (road) { items.push(new g.Polyline({ map, path: pts.map(LL), strokeColor: col, strokeOpacity: .85, strokeWeight: 5, clickable: false })); return; }
      const pl = new g.Polyline({ map, path: pts.map(LL), strokeOpacity: 0, clickable: false, icons: [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, strokeColor: col, scale: 3 }, offset: '0', repeat: '12px' }] });
      items.push(pl);
      if (!reduced()) { let n = 0; timers.push(setInterval(() => { n = (n + 1) % 12; const ic = pl.get('icons'); ic[0].offset = n + 'px'; pl.set('icons', ic); }, 70)); }
    },
    fit(pts, cc, zz, mx = 14) {
      if (pts.length > 1) { const b = new g.LatLngBounds(); pts.forEach(p => b.extend(LL(p))); map.fitBounds(b, 50); g.event.addListenerOnce(map, 'idle', () => { if (map.getZoom() > mx) map.setZoom(mx); }); }
      else if (pts.length === 1) { map.setCenter(LL(pts[0])); map.setZoom(13); } else if (cc) { map.setCenter(LL(cc)); map.setZoom(zz || 10); }
    },
    view(ll, zz) { map.setCenter(LL(ll)); if (map.getZoom() < zz) map.setZoom(zz); },
    onClick(cb) { map.addListener('click', e => cb([e.latLng.lat(), e.latLng.lng()])); },
    cursor(on) { map.setOptions({ draggableCursor: on ? 'crosshair' : null }); },
    refresh(f) { setTimeout(() => { if (!dead && el.isConnected) f && f(); }, 80); },
    jet(pts) {
      if (reduced() || pts.length < 2) return; const { seg, tot } = pathSeg(pts); if (!tot) return;
      const mk = new Html(pts[0], '<div class="jetm">✈️</div>', 12, 12, { passive: true, z: 30 }); items.push(mk);
      const dur = Math.min(14000, 4000 + pts.length * 900); let t0;
      const step = ts => { if (dead) return; t0 = t0 || ts; const { ll, a, b } = along(pts, seg, tot, ((ts - t0) % dur) / dur); mk.move(ll); const pr = mk.getProjection(); if (pr && mk.div) { const p1 = pr.fromLatLngToDivPixel(LL(a)), p2 = pr.fromLatLngToDivPixel(LL(b)); mk.div.firstChild.style.transform = `rotate(${Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI + 45}deg)`; } raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    },
    remove() { dead = true; cancelAnimationFrame(raf); timers.forEach(clearInterval); items.forEach(x => x.setMap(null)); g.event.clearInstanceListeners(map); el.innerHTML = ''; }
  };
  return A;
}
DARK.addEventListener('change', () => render());

/* external lookups */
let lastGeo = 0;
async function geocode(q, t) {
  const c = t && center(t);
  if (useGoogle()) {
    try {
      await loadGoogle(); const { Place } = await google.maps.importLibrary('places');
      const req = { textQuery: q, fields: ['displayName', 'formattedAddress', 'location'], language: 'ko', maxResultCount: 7 }; if (c) req.locationBias = { lat: c[0], lng: c[1] };
      const { places } = await Place.searchByText(req);
      if (places && places.length) return places.filter(p => p.location).map(p => ({ name: p.displayName, display_name: p.formattedAddress || p.displayName, lat: p.location.lat(), lon: p.location.lng(), src: 'google' }));
    } catch (e) { console.warn('google places', e); }
  }
  const wait = 1100 - (Date.now() - lastGeo); if (wait > 0) await new Promise(r => setTimeout(r, wait)); lastGeo = Date.now();
  let url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=7&accept-language=ko&q=${encodeURIComponent(q)}`;
  if (c) url += `&viewbox=${c[1] - 1.5},${c[0] + 1.5},${c[1] + 1.5},${c[0] - 1.5}`;
  const r = await fetch(url, { headers: { Accept: 'application/json' } }); if (!r.ok) throw new Error('geo'); return r.json();
}
async function roadRoute(pts, mode) {
  const base = mode === 'walk' ? 'https://routing.openstreetmap.de/routed-foot/route/v1/foot/' : 'https://routing.openstreetmap.de/routed-car/route/v1/driving/';
  const r = await fetch(base + pts.map(p => `${p[1].toFixed(5)},${p[0].toFixed(5)}`).join(';') + '?overview=full&geometries=geojson');
  const j = await r.json(); if (j.code !== 'Ok') throw new Error('route'); return j.routes[0];
}

/* ── render ── */
function render() {
  $$('.nav a').forEach(a => a.setAttribute('aria-current', (S.view === 'archive' && a.dataset.nav === 'archive') || (S.view === 'trip' && ((a.dataset.nav === 'plan' && S.tab === 'plan') || (a.dataset.nav === 'map' && S.tab !== 'plan'))) ? 'page' : 'false'));
  $('#v-archive').classList.toggle('hide', S.view !== 'archive'); $('#v-trip').classList.toggle('hide', S.view !== 'trip');
  crumbs(); if (S.view === 'archive') rArchive(); else rTrip(); S.rendered = true;
  document.title = S.view === 'trip' && T() ? `${T().name} · 여행서랍` : '여행서랍';
  motion.after();
}
function crumbs() { const ts = list().filter(t => !t.wish); $('#crumbs').innerHTML = `<button data-a="go" data-v="archive" aria-current="${S.view === 'archive'}">${ic('bag')}여행 모아보기</button><span class="muted">/</span>` + ts.map(t => `<button data-a="open" data-id="${h(t.id)}" aria-current="${S.view === 'trip' && S.cur === t.id}">${h(t.emoji)} ${h(t.name)} <small>${h(dday(t) || year(t))}</small></button>`).join('') + `<button data-a="newTrip">${ic('plus')}여행 추가</button>`; }

function rArchive() {
  const ts = list(), yrs = [...new Set(ts.map(year))].sort().reverse();
  $('#foldYear').textContent = yrs[0] && yrs[0] !== '언젠가' ? yrs[0] : new Date().getFullYear();
  const pol = ts.filter(t => !t.wish).slice(0, 2);
  [['#pol1', pol[0]], ['#pol2', pol[1]]].forEach(([s, t]) => { const el = $(s); if (!t) { el.innerHTML = `<div class="ph" style="background:var(--lime)">✈️</div><span class="cap">next trip</span>`; return; } el.innerHTML = `<div class="ph" style="background:var(--${t.color === 'lav' ? 'lav' : t.color === 'lime' ? 'lime' : 'sky'})">${t.cover ? photoImg(t.cover, t.name, t.emoji) : h(t.emoji)}</div><span class="cap">${h(t.name)}</span>`; });
  const cnt = k => ts.filter(t => k === 'all' || stat(t) === k).length;
  $('#afilters').innerHTML = [['all', '전체'], ['next', '앞으로의 여행'], ['done', '다녀온 여행'], ['wish', '가고 싶은 곳']].map(([k, l]) => `<button class="chip" data-a="ast" data-k="${k}" aria-pressed="${S.ast === k}">${l} <small>${cnt(k)}</small></button>`).join('');
  $('#ayears').innerHTML = yrs.length > 1 ? [['all', 'ALL YEARS', ts.length], ...yrs.map(y => [y, y, ts.filter(t => year(t) === y).length])].map(([k, l, n]) => `<button class="chip" data-a="ay" data-k="${h(k)}" aria-pressed="${S.ay === k}">${h(l)} <small>${n}</small></button>`).join('') : '';
  const f = ts.filter(t => (S.ast === 'all' || stat(t) === S.ast) && (S.ay === 'all' || year(t) === S.ay));
  if (!ts.length) $('#alist').innerHTML = `<div class="empty reveal"><b style="color:var(--ink);font-size:18px">아직 서랍이 비어 있어요</b><p style="margin:0">새 여행을 만들거나, 백업 파일이 있다면 가져와서 이어서 써보세요.</p><div class="acts"><button class="btn pri" data-a="newTrip">${ic('plus')}첫 여행 만들기</button><button class="btn ghost" data-a="import">${ic('upload')}백업 파일 가져오기</button></div></div>`;
  else {
    const g = {}; f.forEach(t => (g[year(t)] = g[year(t)] || []).push(t)); let i = 0; const ys = Object.keys(g).sort().reverse();
    $('#alist').innerHTML = ys.map(y => `<div class="yr"><b>${h(y)}</b>${g[y].length} TRIPS</div><div class="cards">${g[y].map(t => { i++; return `<button class="card reveal ${t.color === 'lav' ? 'lav' : t.color === 'lime' ? 'lime' : ''}" style="--i:${i - 1}" data-a="open" data-id="${h(t.id)}"><span class="no">${pad(i)}</span><h3>${h(t.en || t.name)}</h3><div class="ph">${t.cover ? photoImg(t.cover, t.name + ' 사진', t.emoji) : `<span class="emo">${h(t.emoji)}</span>`}</div><div class="meta"><span>${h(range(t))}</span><b>${h(dday(t) || STL[stat(t)])}</b></div><div class="meta muted"><span>${h(t.name)} · 장소 ${t.places.length}곳</span><span>${t.plan.length}개 일정</span></div></button>`; }).join('')}${y === ys[0] ? `<button class="card add reveal" style="--i:${i}" data-a="newTrip"><span class="plus">+</span>A NEW TRIP</button>` : ''}</div>`).join('') || '<div class="empty">조건에 맞는 여행이 없어요.</div>';
  }
  wmap(ts); hydrate($('#v-archive'));
}
function wmap(ts) {
  const vis = ts.map(t => ({ t, c: center(t) })).filter(x => x.c);
  const placeN = ts.reduce((a, t) => a + t.places.length, 0), pinned = ts.reduce((a, t) => a + t.places.filter(has).length, 0);
  $('#wside').innerHTML = `<div class="kv"><div><b class="big" data-count="${ts.filter(t => stat(t) === 'done').length}">0</b><span>다녀온 여행</span></div><div><b class="big" data-count="${placeN}">0</b><span>담아둔 장소</span></div></div><div class="muted" style="font-size:14px">지도에 핀이 꽂힌 장소 ${pinned}곳 · 위치를 정하지 않은 장소 ${placeN - pinned}곳</div><div class="tlist">${ts.map(t => `<button data-a="open" data-id="${h(t.id)}"><span>${h(t.emoji)}</span><b>${h(t.name)}</b><small class="muted">${h(dday(t) || STL[stat(t)])}</small></button>`).join('') || '<p class="muted">여행을 만들면 여기에 모여요.</p>'}</div>`;
  mkMap($('#wmap'), 'w', vis[0]?.c || [30, 127], vis.length ? 5 : 3).then(m => {
    if (!m) return;
    vis.forEach(({ t, c }, i) => m.pin(c, t.emoji, 'emo', i * 3, { title: t.name, onClick: () => open(t.id) }));
    const wf = () => { if (vis.length > 1) m.fit(vis.map(x => x.c), null, null, 6); else if (vis.length) m.fit([vis[0].c].concat([[vis[0].c[0] + .5, vis[0].c[1] + .5], [vis[0].c[0] - .5, vis[0].c[1] - .5]]), null, null, 6); };
    wf(); m.refresh(wf);
    if (vis.length > 1) { const line = list().filter(t => !t.wish && center(t)).reverse().map(t => center(t)); if (line.length > 1) { m.line(line, 1); m.jet(line); } }
  });
}

function rTrip() {
  const t = T(); if (!t) { S.view = 'archive'; return render(); }
  const st = stat(t), nd = nDays(t), dd = dday(t);
  $('#thead').innerHTML = `<div><span class="lbl">MY TRAVEL PLAN${dd ? ' · ' + dd : ''}</span><h1><span class="emo"${S._vtHero ? ' style="view-transition-name:trip-hero"' : ''}>${h(t.emoji)}</span>${S.tab === 'plan' ? '<span class="px">a little plan.</span>' : h(t.name)}<span class="badge ${st}">${STL[st]}</span></h1><div class="tmeta"><span>${ic('pin')}${h(t.place || t.name)}</span><span>${ic('cal')}${h(range(t))}</span>${t.people.length ? `<span>${h(t.people.join(' · '))}</span>` : ''}<button class="ib" data-a="editTrip" aria-label="여행 정보 수정">${ic('edit')}</button></div></div><div class="stats"><div><strong><span data-count="${t.places.length}">0</span><small>곳</small></strong><span>담아둔 장소</span></div><div><strong><span data-count="${t.places.filter(p => p.visited).length}">0</span><small>곳</small></strong><span>방문한 장소</span></div><div><strong><span data-count="${nd}">0</span><small>일</small></strong><span>우리의 여정</span></div></div>`;
  S._vtHero = false;
  const tabs = $('#ttabs'); const prev = $('.ink', tabs); const pr = prev ? { l: prev.style.left, w: prev.style.width } : null;
  tabs.innerHTML = `<span class="ink"></span>` + TABS.map(([k, l, i]) => `<button role="tab" aria-selected="${S.tab === k}" data-a="tab" data-k="${k}">${ic(i)}${l}${k === 'map' ? ` <small>${t.places.length}</small>` : ''}</button>`).join('') + (t.link && /^https?:\/\//.test(t.link) ? `<a href="${h(t.link)}" target="_blank" rel="noopener">참고 링크 ${ic('link')}</a>` : '');
  const ink = $('.ink', tabs), sel = $('[aria-selected=true]', tabs);
  const place = () => { if (sel) { ink.style.left = sel.offsetLeft + 'px'; ink.style.width = sel.offsetWidth + 'px'; } };
  if (pr && pr.l) { ink.style.transition = 'none'; ink.style.left = pr.l; ink.style.width = pr.w; requestAnimationFrame(() => { ink.style.transition = ''; place(); }); } else place();
  $('#tbody').className = 'tbody-in'; void $('#tbody').offsetWidth;
  ({ map: tMap, plan: tPlan, note: tNote, budget: tBudget, pack: tPack })[S.tab](t);
  hydrate($('#v-trip'));
}
function dayChips(t, withNone) { const nd = nDays(t); return `<div class="days">${[['all', '전체 일정', '']].concat(Array.from({ length: nd }, (_, i) => [i + 1, 'DAY ' + (i + 1), md(dayDate(t, i + 1))])).concat(withNone ? [['none', '미정 장소', '']] : []).map(([k, l, s]) => `<button class="chip" data-a="day" data-k="${k}" aria-pressed="${String(S.day) === String(k)}">${l}${s ? ` <small>${s}</small>` : ''}</button>`).join('')}</div>`; }
function shown(t) {
  let ps;
  if (S.day === 'all') ps = t.places.slice(); else if (S.day === 'none') ps = t.places.filter(p => !daysOf(t, p.id).length);
  else { const seen = new Set(); ps = []; t.plan.filter(x => x.day == S.day && x.place).forEach(x => { if (!seen.has(x.place)) { seen.add(x.place); const p = pById(t, x.place); p && ps.push(p); } }); }
  if (S.cat !== '전체') ps = ps.filter(p => p.cat === S.cat); const q = S.q.trim().toLowerCase(); if (q) ps = ps.filter(p => [p.name, p.addr, p.memo].join(' ').toLowerCase().includes(q)); return ps;
}

/* map tab */
function tMap(t) {
  const ps = shown(t); let n = 0; const num = {}; ps.forEach(p => { if (has(p)) num[p.id] = ++n; });
  $('#tbody').innerHTML = dayChips(t, true) + `<div class="mapgrid${S.pick ? ' picking' : ''}"><div class="plist"><div class="ph"><div class="row"><h2>우리의 장소 <small>${ps.length}</small></h2><button class="btn sm ghost" data-a="addPlace">${ic('plus')}직접 담기</button></div><form class="quick" id="quickForm"><input id="quickQ" placeholder="장소 이름으로 검색해서 담기" aria-label="장소 검색해서 담기" autocomplete="off"><button class="btn sm pri" type="submit">${ic('search')}</button></form><div class="srch">${ic('search')}<input id="pq" placeholder="담아둔 장소에서 찾기" value="${h(S.q)}" aria-label="담아둔 장소 검색"></div><div class="cats">${['전체', ...CATS].map(c => `<button class="chip" data-a="cat" data-k="${c}" aria-pressed="${S.cat === c}">${c}</button>`).join('')}</div></div><div class="items" id="items">${ps.map((p, i) => { const ds = daysOf(t, p.id); return `<button class="it" style="--i:${i}" data-a="sel" data-id="${h(p.id)}" aria-current="${S.sel === p.id}"><span class="tile ${h(p.cat)}">${ic(CI[p.cat] || 'pin')}</span><span><span class="c">${h(p.cat)}${p.fav ? ' <span class="heart">♥</span>' : ''}${p.visited ? ' <span class="tag">다녀옴</span>' : ''}${!has(p) ? ' <span class="tag none">위치 미지정</span>' : p.approx ? ' <span class="tag">대략 위치</span>' : ''}</span><h3>${h(p.name)}</h3>${p.memo ? `<p>${h(p.memo)}</p>` : p.addr ? `<p>${h(p.addr)}</p>` : ''}<span class="f"><span class="muted">${ds.length ? ds.map(d => 'DAY ' + d).join(' · ') : '일정 미정'}</span>${num[p.id] ? `<span class="n">${ic('pin', 'i', 'width:12px;height:12px')} ${num[p.id]}</span>` : ''}</span></span></button>`; }).join('') || '<div class="empty" style="margin:16px">위에서 장소 이름을 검색해 담아보세요.</div>'}</div><div class="foot-note">${ic('sparkle')}선택한 핀은 끌어서 옮길 수 있어요.</div></div><div class="mapcol"><div class="lmap" id="tmap"></div><div class="ov tl"><span class="pill"><b>${h(t.name)}</b><span class="muted">${n}개의 핀</span></span></div><div class="ov tr"><button class="pill" data-a="toggleRoute" aria-pressed="${S.route}">${ic('route')}방문 순서 ${S.route ? '✓' : ''}</button><button class="pill" data-a="mapSettings">${ic('map')}${useGoogle() ? '구글 지도' : '지도 설정'}</button></div><div class="ov bl" id="det"></div>${S.pick ? `<div class="pickbar">${ic('target')}<span>‘${h(pById(t, S.pick)?.name)}’ 위치를 지도에서 눌러주세요</span><button data-a="cancelPick">취소</button></div>` : ''}</div></div>`;
  det(t);
  mkMap($('#tmap'), 't', center(t), 10).then(m => {
    if (!m) return;
    const pts = []; let k = 0;
    ps.forEach(p => {
      if (!has(p)) return; const on = S.sel === p.id; const cls = on ? 'on' : p.cat === '숙소' ? 'stay' : daysOf(t, p.id).length ? '' : 'soft';
      m.pin([p.lat, p.lng], num[p.id], cls, k++, { title: p.name, draggable: on, top: on, onClick: () => { S.sel = p.id; tMap(t); }, onDrag: ll => { p.lat = +ll[0].toFixed(6); p.lng = +ll[1].toFixed(6); delete p.approx; save(t); toast(`‘${p.name}’ 위치를 옮겼어요`); } });
      if (nearC(t, p)) pts.push([p.lat, p.lng]);
    });
    let line = [];
    if (S.route && S.cat === '전체' && !S.q.trim()) {
      const days = S.day === 'all' ? Array.from({ length: nDays(t) }, (_, i) => i + 1) : typeof S.day === 'number' ? [S.day] : [];
      days.forEach(d => { const l = dayLine(t, d).map(x => [x.p.lat, x.p.lng]); if (l.length > 1) { m.line(l, d); if (typeof S.day === 'number') line = l; } });
    }
    const sp = S.sel && pById(t, S.sel);
    const tf = () => { if (sp && has(sp)) m.view([sp.lat, sp.lng], 12); else m.fit(pts, center(t), 10); };
    tf(); m.refresh(tf); m.jet(line); m.cursor(!!S.pick);
    m.onClick(ll => { if (!S.pick) return; const p = pById(t, S.pick); if (p) { p.lat = +ll[0].toFixed(6); p.lng = +ll[1].toFixed(6); delete p.approx; save(t); toast(`‘${p.name}’ 위치를 정했어요`); S.sel = p.id; } S.pick = null; tMap(t); });
  });
}
function det(t) {
  const el = $('#det'); if (!el) return; const p = S.sel && pById(t, S.sel);
  if (!p) { el.innerHTML = `<div class="det"><b>장소를 누르면, 여행이 펼쳐져요.</b><p class="muted">지도 핀이나 왼쪽 장소를 선택해보세요.</p></div>`; return; }
  const ds = daysOf(t, p.id);
  el.innerHTML = `<div class="det"><span class="muted" style="font-size:13px">${h(p.cat)}${ds.length ? ' · ' + ds.map(d => 'DAY ' + d).join(' · ') : ' · 일정 미정'}</span><h3>${h(p.name)}</h3>${p.memo ? `<p>${h(p.memo)}</p>` : ''}${p.addr ? `<p class="muted">${h(p.addr)}</p>` : ''}${!has(p) ? '<p style="color:var(--warn)">아직 지도에 위치가 없어요.</p>' : p.approx ? '<p class="muted">대략 위치예요. 핀을 끌어서 정확히 옮겨주세요.</p>' : ''}<div class="acts"><button class="btn sm ${p.visited ? 'pri' : ''}" data-a="visit" data-id="${h(p.id)}">${p.visited ? '✓ 다녀왔어요' : '방문 체크'}</button><button class="btn sm" data-a="fav" data-id="${h(p.id)}" aria-label="기대되는 곳"><span class="heart">${p.fav ? '♥' : '♡'}</span></button><button class="btn sm" data-a="pick" data-id="${h(p.id)}">${ic('target')}${has(p) ? '위치 다시 찍기' : '지도에서 찍기'}</button><button class="btn sm" data-a="editPlace" data-id="${h(p.id)}">${ic('edit')}수정</button>${has(p) ? `<a class="btn sm ghost" href="https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}" target="_blank" rel="noopener">길찾기</a>` : ''}<button class="ib" data-a="desel" aria-label="닫기">${ic('x')}</button></div></div>`;
}

/* plan tab */
function tPlan(t) {
  const nd = nDays(t), q = S.sq.trim().toLowerCase(); const sps = t.places.filter(p => !q || [p.name, p.addr, p.cat].join(' ').toLowerCase().includes(q));
  if (S.addDay > nd) S.addDay = 1; if (S.rday > nd) S.rday = 1;
  $('#tbody').innerHTML = dayChips(t, false) + `<div class="plan-top"><span>${coarse ? '카드 왼쪽 손잡이를 꾹 눌러 끌면 순서와 날짜가 바뀌어요.' : '장소를 DAY로 끌어놓고, 카드 손잡이로 순서를 바꿔보세요. 시간과 제목은 바로 고쳐 쓸 수 있어요.'}</span><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost" data-a="addDayCol">${ic('plus')}하루 늘리기</button><button class="btn" data-a="addMemo">${ic('plus')}메모 일정 추가</button></div></div><div class="board"><aside class="saved" aria-label="저장한 장소"><h3>저장한 장소 <small>${t.places.length}</small><button class="ib" data-a="addPlace" aria-label="새 장소 담기">${ic('plus')}</button></h3><div class="srch">${ic('search')}<input id="sq" placeholder="장소 검색" value="${h(S.sq)}" aria-label="일정에 담을 장소 검색"></div><label class="row" style="font-size:13px">+ 버튼으로 담을 날짜<select id="addDay" style="width:auto">${Array.from({ length: nd }, (_, i) => `<option value="${i + 1}" ${S.addDay == i + 1 ? 'selected' : ''}>DAY ${i + 1}</option>`).join('')}</select></label><div class="sl" id="savedList">${sps.map(p => `<div class="sp" data-place="${h(p.id)}"><div><span class="c">${h(p.cat)}</span><b>${h(p.name)}</b><small>${has(p) ? h(p.addr || (p.approx ? '대략 위치' : '위치 있음')) : '위치 미지정'}</small></div><button class="ib" data-a="addToDay" data-id="${h(p.id)}" aria-label="${h(p.name)} DAY ${S.addDay}에 담기">${ic('plus')}</button></div>`).join('') || '<p class="hint">장소 지도 탭에서 장소를 먼저 담아주세요.</p>'}</div></aside><div class="cols" id="cols">${Array.from({ length: nd }, (_, i) => col(t, i + 1)).join('')}</div></div>` + routeBox(t);
  if (typeof S.day === 'number') { const c = $(`.dcol[data-day="${S.day}"]`); c && c.scrollIntoView({ block: 'nearest', inline: 'start', behavior: reduced() ? 'auto' : 'smooth' }); }
  sortables(t); rmap(t);
}
function col(t, d) {
  const items = t.plan.filter(x => x.day === d), nd = nDays(t), dt = dayDate(t, d);
  return `<section class="dcol" style="--i:${d - 1}" data-day="${d}" aria-label="DAY ${d} 일정"><header><div><h3 class="px">DAY ${d}</h3><small>${dt ? md(dt) + ' (' + WD[dt.getDay()] + ')' : ''} · ${items.length}개 일정</small></div><button class="btn sm ghost" data-a="rday" data-k="${d}" aria-pressed="${S.rday === d}">${ic('route')}동선</button></header><div class="dlist" data-day="${d}">${items.map((x, i) => { const p = x.place && pById(t, x.place); return `<article class="pc" data-id="${h(x.id)}"><div class="h"><span class="grip" aria-hidden="true">${ic('grip')}</span><span class="k">${i + 1}</span><input class="time" data-f="time" data-id="${h(x.id)}" value="${h(x.time)}" placeholder="시간" aria-label="시간"><button class="ib" data-a="editPlan" data-id="${h(x.id)}" aria-label="${h(x.title)} 자세히 수정">${ic('edit')}</button></div><input class="title" data-f="title" data-id="${h(x.id)}" value="${h(x.title || p?.name || '')}" placeholder="할 일" aria-label="할 일">${p ? `<p class="pl">${ic('pin', 'i', 'width:13px;height:13px')}${h(p.name)}</p>` : ''}${x.memo ? `<p class="m">${h(x.memo)}</p>` : ''}<div class="ctl"><button class="ib" data-a="up" data-id="${h(x.id)}" ${i === 0 ? 'disabled' : ''} aria-label="위로">${ic('up')}</button><button class="ib" data-a="down" data-id="${h(x.id)}" ${i === items.length - 1 ? 'disabled' : ''} aria-label="아래로">${ic('down')}</button><select data-f="mvday" data-id="${h(x.id)}" aria-label="날짜 이동">${Array.from({ length: nd }, (_, k) => `<option value="${k + 1}" ${k + 1 === d ? 'selected' : ''}>DAY ${k + 1}</option>`).join('')}</select></div></article>`; }).join('')}</div><div class="dadd">여기에 끌어놓으면 이 날에 담겨요<button class="btn sm ghost" data-a="addMemo" data-k="${d}">${ic('plus')}일정 추가</button></div></section>`;
}
function sortables(t) {
  if (!window.Sortable) return;
  const common = { animation: reduced() ? 0 : 260, easing: 'cubic-bezier(.34,1.56,.64,1)', ghostClass: 'ghost-card', chosenClass: 'chosen-card', delayOnTouchOnly: true, delay: 140, scrollSensitivity: 80, bubbleScroll: true };
  $$('.dlist').forEach(el => Sortable.create(el, { ...common, group: { name: 'plan', pull: true, put: true }, handle: '.grip', onEnd: () => syncDOM(t), onAdd: () => syncDOM(t) }));
  const sl = $('#savedList'); if (sl) Sortable.create(sl, { ...common, group: { name: 'plan', pull: 'clone', put: false }, sort: false, filter: '.ib', preventOnFilter: false });
}
function syncDOM(t) {
  const next = [];
  $$('.dlist').forEach(l => { const d = +l.dataset.day; [...l.children].forEach(c => { if (c.dataset.id) { const x = t.plan.find(y => y.id === c.dataset.id); if (x) { x.day = d; next.push(x); } } else if (c.dataset.place) { const p = pById(t, c.dataset.place); if (p) { next.push({ id: uid(), day: d, time: '', title: p.name, place: p.id, memo: '' }); toast(`DAY ${d}에 ‘${p.name}’을(를) 담았어요`); } } }); });
  t.plan.forEach(x => { if (!next.includes(x)) next.push(x); });
  t.plan = next; save(t); setTimeout(() => tPlan(t), 60);
}
function routeBox(t) {
  const d = S.rday, line = dayLine(t, d), rk = t.id + '|' + d + '|' + S.mode + '|' + line.map(x => x.p.id).join(','), road = S.road[rk];
  let tot = 0, totm = 0;
  const legs = line.map((x, i) => {
    if (!i) return `<li style="--i:0"><i>1</i><b>${h(x.p.name)}</b><span>${h(x.x.time || '')}</span></li>`;
    let dist, min; if (road && road.legs[i - 1]) { dist = road.legs[i - 1].distance / 1000; min = Math.max(1, Math.round(road.legs[i - 1].duration / 60)); } else { const e = est(km([line[i - 1].p.lat, line[i - 1].p.lng], [x.p.lat, x.p.lng]), S.mode); dist = e.road; min = e.min; }
    tot += dist; totm += min; return `<li style="--i:${i}"><i>${i + 1}</i><b>${h(x.p.name)}</b><span>${dist.toFixed(1)}km · ${fmin(min)}</span></li>`;
  });
  const miss = [...new Map(t.plan.filter(x => x.day === d && x.place && !has(pById(t, x.place))).map(x => [x.place, pById(t, x.place)])).values()].filter(Boolean);
  return `<div class="route-wrap"><section class="rbox" aria-label="하루 동선"><h3>DAY ${d} 동선<div class="seg"><button data-a="mode" data-k="car" aria-pressed="${S.mode === 'car'}">${ic('car')}차량</button><button data-a="mode" data-k="walk" aria-pressed="${S.mode === 'walk'}">${ic('walk')}도보</button></div></h3><div class="lmap" id="rmap"></div>${line.length > 1 ? `<div class="tot"><div><b data-count="${tot.toFixed(1)}" data-dec="1">0</b><span class="muted">${road ? '실제 도로 이동거리' : '예상 이동거리'} (km)</span></div><div><b>${fmin(totm)}</b><span class="muted">${road ? '실제 도로 이동시간' : '예상 이동시간'}</span></div>${road ? '' : `<button class="btn sm pri" data-a="roadCalc" style="align-self:center">${ic('route')}실제 도로로 계산</button>`}</div>` : ''}<p class="hint">${road ? `OSRM 길찾기 기준 실제 도로 경로예요 (${S.mode === 'car' ? '자동차' : '도보'}).` : '여행지 밖(출국 공항 등)은 빼고 직선거리에 도로 굴곡을 더해 어림한 값이에요.'}</p>${line.length ? `<ol class="legs">${legs.join('')}</ol>` : '<p class="muted">위치가 있는 장소를 하루 일정에 2곳 이상 담으면 동선을 볼 수 있어요.</p>'}${miss.length ? `<div class="miss"><strong>위치 미지정 ${miss.length}곳은 계산에서 빠져요.</strong>${miss.map(p => `<button class="btn sm ghost" data-a="pick" data-id="${h(p.id)}">${h(p.name)} · 위치 지정</button>`).join('')}</div>` : ''}</section><aside class="rbox"><h3>예약 정보</h3><p class="hint" style="margin:0">항공·숙소·교통 메모를 함께 적어두세요.</p><textarea id="booking" placeholder="예약 번호, 체크인 시간, 이동 메모" style="min-height:340px">${h(t.booking)}</textarea></aside></div>`;
}
function rmap(t) {
  const line = dayLine(t, S.rday), day = S.rday;
  mkMap($('#rmap'), 'r', center(t), 10).then(m => {
    if (!m) return; const pts = line.map(x => [x.p.lat, x.p.lng]);
    line.forEach((x, i) => m.pin(pts[i], i + 1, x.p.cat === '숙소' ? 'stay' : '', i, { title: x.p.name }));
    const road = S.road[t.id + '|' + day + '|' + S.mode + '|' + line.map(x => x.p.id).join(',')];
    if (road) { const g = road.geometry.coordinates.map(c => [c[1], c[0]]); m.line(g, day, true); m.jet(g.filter((_, i) => i % Math.max(1, Math.floor(g.length / 300)) === 0)); }
    else if (pts.length > 1) { m.line(pts, day); m.jet(pts); }
    const rf = () => m.fit(pts, center(t), 10); rf(); m.refresh(rf);
  });
}

/* note tab */
function tNote(t) {
  const nd = nDays(t);
  $('#tbody').innerHTML = `<div class="two"><section class="paper"><span class="hint">DEAR, MY JOURNEY</span><h2>여행 노트</h2><textarea id="note" class="lined" placeholder="이 여행의 시작, 잊지 못할 풍경, 다음에 다시 가고 싶은 곳…" aria-label="여행 노트">${h(t.note)}</textarea><h2 style="margin-top:10px">하루하루의 기록</h2><div class="diary">${Array.from({ length: nd }, (_, i) => { const d = i + 1, dt = dayDate(t, d), titles = t.plan.filter(x => x.day === d).map(x => x.title).filter(Boolean); return `<details ${t.diary[d] ? 'open' : ''}><summary>DAY ${d}${dt ? ` · ${md(dt)} (${WD[dt.getDay()]})` : ''}<small>${t.diary[d] ? '기록 있음' : titles.length ? h(titles.slice(0, 2).join(', ')) + (titles.length > 2 ? ' 외' : '') : ''}</small></summary><textarea data-f="diary" data-k="${d}" placeholder="이날의 장면, 맛, 대화를 적어보세요" aria-label="DAY ${d} 기록">${h(t.diary[d] || '')}</textarea></details>`; }).join('')}</div><span class="hint">쓰는 대로 이 브라우저에 자동 저장돼요.</span></section><section class="paper"><h2>여행의 장면들</h2><p class="hint" style="margin:0">사진은 이 브라우저에만 담겨요. 다른 기기로 옮길 땐 ‘사진 포함’ 백업을 써주세요.</p><div class="drop" id="pdrop">${ic('photo')}<b>여행 사진을 담아보세요</b><span class="hint">끌어다 놓거나 눌러서 고르기 · 자동으로 가볍게 줄여요</span><button class="btn sm pri" data-a="addPhoto">사진 담기</button></div><div class="photos">${t.photos.map((id, i) => `<figure style="--i:${i}">${t.cover === id ? '<b>대표 사진</b>' : ''}${photoImg(id, '여행 사진')}<div>${t.cover !== id ? `<button class="ib" data-a="cover" data-id="${h(id)}" aria-label="대표 사진으로">★</button>` : ''}<button class="ib" data-a="rmPhoto" data-id="${h(id)}" aria-label="사진 빼기">${ic('x')}</button></div></figure>`).join('')}</div></section></div>`;
  const dz = $('#pdrop'); ['dragenter', 'dragover'].forEach(e => dz.addEventListener(e, ev => { ev.preventDefault(); dz.classList.add('over'); })); ['dragleave', 'drop'].forEach(e => dz.addEventListener(e, () => dz.classList.remove('over')));
  dz.addEventListener('drop', e => { e.preventDefault(); upload([...e.dataTransfer.files]); });
}
async function upload(files) {
  const t = T(); if (!t) return; files = files.filter(f => /^image\//.test(f.type)); if (!files.length) return;
  toast(`사진 ${files.length}장을 담는 중…`); let ok = 0;
  for (const f of files) { try { const b = await shrink(f), id = 'ph_' + uid(); await idb.put(id, b); t.photos.push(id); if (!t.cover) t.cover = id; ok++; } catch (e) { } }
  if (ok) { save(t); toast(`사진 ${ok}장을 담았어요`); if (S.tab === 'note') tNote(t); hydrate(); confetti(innerWidth / 2, innerHeight / 2, 40); } else toast('사진을 담지 못했어요');
}

/* budget tab */
function tBudget(t) {
  const b = t.budget, spent = b.items.reduce((a, x) => a + (+x.amount || 0), 0), pct = b.total ? Math.min(100, spent / b.total * 100) : 0, by = {};
  b.items.forEach(x => by[x.cat] = (by[x.cat] || 0) + (+x.amount || 0)); const mx = Math.max(1, ...Object.values(by));
  $('#tbody').innerHTML = `<div class="budget"><section class="paper"><span class="hint">OUR TRAVEL BUDGET</span><h2>여행 예산</h2><label style="display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:600">전체 예산 (원)<input id="btotal" inputmode="numeric" type="number" min="0" step="1000" value="${b.total || ''}" placeholder="예: 800000"></label><div><span class="muted" style="font-size:14px">기록한 지출</span><div class="big" style="font-size:38px;margin:4px 0"><span data-count="${spent}">0</span>원</div><span class="muted" style="font-size:14px" id="bleft">${b.total ? (spent > b.total ? `예산보다 ${won(spent - b.total)} 더 썼어요` : `남은 예산 ${won(b.total - spent)}`) : '예산을 정해 지출을 관리해보세요'}${t.people.length > 1 && spent ? ` · 1인당 ${won(Math.round(spent / t.people.length))}` : ''}</span></div>${b.total ? `<div class="meter ${spent > b.total ? 'over' : ''}"><i data-w="${pct}"></i></div>` : ''}${Object.keys(by).length ? `<div class="bars">${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div><span>${h(k)}</span><i data-w="${v / mx * 100}"></i><b>${won(v)}</b></div>`).join('')}</div>` : ''}</section><section class="paper"><h2>지출 내역 <small class="muted" style="font-size:15px">${b.items.length}</small></h2><form class="addrow" id="expForm"><input id="eLabel" placeholder="항목 (예: 흑돼지 점심)" required aria-label="지출 항목"><input id="eAmt" type="number" inputmode="numeric" min="0" placeholder="금액" required aria-label="금액"><select id="eCat" aria-label="분류">${BCATS.map(c => `<option>${c}</option>`).join('')}</select><button class="btn pri" type="submit">${ic('plus')}추가</button></form><div class="exp">${b.items.slice().reverse().map(x => `<div class="e"><div><b style="font-weight:600">${h(x.label)}</b><small>${h(x.cat)}${x.date ? ' · ' + h(x.date) : ''}</small></div><b>${won(x.amount)}</b><button class="ib" data-a="rmExp" data-id="${h(x.id)}" aria-label="지출 삭제">${ic('x')}</button></div>`).join('') || `<div class="empty" style="margin-top:12px"><b>아직 기록한 지출이 없어요</b><p style="margin:0">항공권부터 커피 한 잔까지 차곡차곡 기록해보세요.</p></div>`}</div></section></div>`;
  requestAnimationFrame(() => requestAnimationFrame(() => $$('[data-w]').forEach(e => e.style.width = e.dataset.w + '%')));
}

/* pack tab */
const PACK_TEMPLATE = [['공동 준비물', ['보조배터리', '충전기', '상비약', '우산']], ['출발 전 할 일', ['항공권 예매', '숙소 예약', '출발 전날 날씨 확인']]];
function tPack(t) {
  const groups = [...new Set(t.pack.map(x => x.group))], done = t.pack.filter(x => x.done).length;
  $('#tbody').innerHTML = `<div class="packh"><div><h2>여행 준비물</h2><span class="muted" style="font-size:14px"><span data-count="${done}">0</span> / ${t.pack.length}개 준비 완료</span></div><form class="addrow" id="packForm" style="grid-template-columns:minmax(0,1fr) minmax(0,1.4fr) auto;min-width:min(100%,520px)"><input id="kGroup" list="kGroups" placeholder="묶음 (예: 공동 준비물)" aria-label="묶음" value="${h(S.lastGroup || groups[0] || '공동 준비물')}"><datalist id="kGroups">${groups.map(g => `<option value="${h(g)}">`).join('')}</datalist><input id="kText" placeholder="준비물" required aria-label="준비물"><button class="btn pri" type="submit">${ic('plus')}추가</button></form></div><div class="meter" style="margin-bottom:22px"><i data-w="${t.pack.length ? done / t.pack.length * 100 : 0}"></i></div><div class="groups">${groups.map((g, i) => { const all = t.pack.filter(x => x.group === g), dn = all.filter(x => x.done).length; return `<section class="grp ${dn === all.length ? 'full' : ''}" style="--i:${i}"><h3>${ic('bag')}${h(g)} <small class="muted" style="margin-left:auto;font-size:13px;font-weight:400">${dn}/${all.length}</small></h3>${all.map(x => `<div class="ck ${x.done ? 'done' : ''}"><label><input type="checkbox" data-f="ck" data-id="${h(x.id)}" ${x.done ? 'checked' : ''}><span>${h(x.text)}</span></label><button class="x" data-a="rmPack" data-id="${h(x.id)}" aria-label="${h(x.text)} 삭제">${ic('x')}</button></div>`).join('')}</section>`; }).join('') || `<div class="empty">아직 준비물이 없어요.<button class="btn ghost" data-a="packTemplate">${ic('sparkle')}기본 준비물 넣기</button></div>`}</div>`;
  requestAnimationFrame(() => requestAnimationFrame(() => $$('[data-w]').forEach(e => e.style.width = e.dataset.w + '%')));
}

/* ── modals ── */
function modal(html) { $('#modal').innerHTML = `<div class="modal" data-a="mclose"><div class="mbox" role="dialog" aria-modal="true">${html}</div></div>`; setTimeout(() => { const f = $('#modal [autofocus]') || $('#modal input,#modal select,#modal textarea'); f && !coarse && f.focus(); }, 60); }
function close() { const m = $('#modal .modal'); if (!m) return; if (reduced()) { $('#modal').innerHTML = ''; return; } m.classList.add('out'); setTimeout(() => { if (m.isConnected) $('#modal').innerHTML = ''; }, 190); }
function ask(msg, ok, label) { modal(`<h2>${h(msg)}</h2><div class="foot2"><button class="btn ghost" data-a="mclose">취소</button><button class="btn pri" id="okBtn">${h(label || '확인')}</button></div>`); $('#okBtn').onclick = () => { close(); ok(); }; }
let tt; function toast(m) { const el = $('#toast'); el.textContent = m; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 2600); }

function tripForm(t) {
  const isNew = !t; t = t || norm({ emoji: '✈️' });
  modal(`<h2>${isNew ? '새 여행 만들기' : '여행 정보 수정'}<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2><form id="tf"><div class="g2"><label>여행 이름<input id="f_name" required value="${h(isNew ? '' : t.name)}" placeholder="예: 오사카" autofocus></label><label><span>영문 이름 <span class="hint">카드에 크게 보여요</span></span><input id="f_en" value="${h(t.en)}" placeholder="OSAKA"></label></div><label>이모지<div class="emojis" id="emojis">${EMOJIS.map(e => `<button type="button" data-e="${e}" aria-pressed="${t.emoji === e}">${e}</button>`).join('')}<input id="f_emoji" value="${h(t.emoji)}" maxlength="4" style="width:64px" aria-label="직접 입력"></div></label><label>지역<div class="quick"><input id="f_place" list="cityList" value="${h(t.place)}" placeholder="도시나 지역 이름"><button type="button" class="btn sm" id="placeFind">${ic('search')}지도에서 찾기</button></div><datalist id="cityList">${Object.keys(CITIES).map(c => `<option value="${c}">`).join('')}</datalist><span class="hint" id="placeMsg">${t.center ? '지도 중심이 정해져 있어요.' : '목록의 도시는 바로 지도가 맞춰져요.'}</span></label><div class="g2"><label>출발일<input id="f_start" type="date" value="${h(t.start)}"></label><label>돌아오는 날<input id="f_end" type="date" value="${h(t.end)}"></label></div><label><span>함께하는 사람 <span class="hint">쉼표로 구분</span></span><input id="f_people" value="${h(t.people.join(', '))}" placeholder="민경, 승호"></label><div class="g2"><label>카드 색<select id="f_color">${Object.entries(COLORS).map(([k, v]) => `<option value="${k}" ${t.color === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label><span>참고 링크 <span class="hint">선택</span></span><input id="f_link" type="url" value="${h(t.link)}" placeholder="https://"></label></div><label class="chk"><input type="checkbox" id="f_wish" ${t.wish ? 'checked' : ''}>아직 계획 전, 가고 싶은 곳으로 담기</label>${isNew ? `<label class="chk"><input type="checkbox" id="f_tpl" checked>기본 준비물 목록 넣기</label>` : ''}<div class="foot2">${isNew ? '' : `<button type="button" class="btn ghost del" data-a="delTrip">여행 삭제</button>`}<button type="button" class="btn ghost" data-a="mclose">취소</button><button class="btn pri" type="submit">${isNew ? '서랍 만들기' : '저장'}</button></div></form>`);
  let ctr = t.center;
  $('#emojis').addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (!b) return; $('#f_emoji').value = b.dataset.e; $$('#emojis [data-e]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  $('#placeFind').onclick = async () => { const q = $('#f_place').value.trim(); if (!q) return; const msg = $('#placeMsg'); if (CITIES[q]) { ctr = CITIES[q]; msg.textContent = `‘${q}’ 지도 중심을 맞췄어요.`; return; } msg.textContent = '찾는 중…'; try { const r = await geocode(q); if (!r.length) { msg.textContent = '찾지 못했어요. 다른 이름으로 검색해보세요.'; return; } ctr = [+r[0].lat, +r[0].lon]; msg.textContent = `찾았어요: ${r[0].display_name.slice(0, 60)}`; } catch (e) { msg.textContent = '지금은 검색할 수 없어요. 인터넷 연결을 확인해주세요.'; } };
  $('#tf').onsubmit = e => {
    e.preventDefault(); const v = id => $('#f_' + id).value.trim();
    t.name = v('name') || '새 여행'; t.en = v('en').toUpperCase(); t.emoji = v('emoji') || '✈️'; t.place = v('place'); t.start = v('start'); t.end = v('end') || v('start'); if (t.end && t.start && t.end < t.start) t.end = t.start;
    t.people = v('people').split(/[,·]/).map(s => s.trim()).filter(Boolean); t.color = v('color'); t.link = /^https?:\/\//.test(v('link')) ? v('link') : ''; t.wish = $('#f_wish').checked; t.center = ctr || CITIES[t.place] || t.center;
    if (isNew) { t.id = uid(); t.created = Date.now(); if ($('#f_tpl').checked) PACK_TEMPLATE.forEach(([g, xs]) => xs.forEach(x => t.pack.push({ id: uid(), group: g, text: x, done: false }))); S.trips[t.id] = t; save(t); close(); open(t.id, 'map'); toast('새 여행 서랍을 만들었어요 ✦'); confetti(innerWidth / 2, innerHeight / 3, 90); }
    else { save(t); close(); render(); }
  };
}
function placeForm(p, q) {
  const t = T(), isNew = !p; p = p || { id: uid(), name: q || '', cat: '관광지', memo: '', addr: '', lat: null, lng: null, fav: false, visited: false };
  const nd = nDays(t);
  modal(`<h2>${isNew ? '장소 담기' : '장소 수정'}<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2><form id="pf"><div class="locbox"><b style="font-size:14px">장소 찾기 <span class="hint" id="locState">${has(p) ? (p.approx ? '대략 위치' : '위치 있음') : '위치 미지정'}</span></b><div class="quick"><input id="g_q" value="${h(q || p.name)}" placeholder="이름이나 주소로 검색" aria-label="장소 검색"><button type="button" class="btn sm pri" id="geoBtn">${ic('search')}검색</button></div><div class="results" id="geoRes"></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn sm" data-a="pickFromForm">${ic('target')}지도에서 직접 찍기</button><span class="hint" style="align-self:center">작은 가게는 검색에 없을 수 있어요. 지도에서 찍어주세요.</span></div><input type="hidden" id="p_lat" value="${has(p) ? p.lat : ''}"><input type="hidden" id="p_lng" value="${has(p) ? p.lng : ''}"></div><div class="g2"><label>장소 이름<input id="p_name" required value="${h(p.name)}"></label><label>분류<select id="p_cat">${CATS.map(c => `<option ${p.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label></div><label>메모<textarea id="p_memo" style="min-height:90px" placeholder="영업시간, 추천 메뉴, 예약 여부…">${h(p.memo)}</textarea></label><label>주소<input id="p_addr" value="${h(p.addr)}" placeholder="주소나 지역"></label>${isNew ? `<label>일정에 바로 담기<select id="p_day"><option value="">나중에 정할게요</option>${Array.from({ length: nd }, (_, i) => `<option value="${i + 1}" ${typeof S.day === 'number' && S.day === i + 1 ? 'selected' : ''}>DAY ${i + 1}</option>`).join('')}</select></label>` : ''}<div class="g2"><label class="chk"><input type="checkbox" id="p_fav" ${p.fav ? 'checked' : ''}>가장 기대되는 곳 ♥</label><label class="chk"><input type="checkbox" id="p_vis" ${p.visited ? 'checked' : ''}>다녀왔어요</label></div><div class="foot2">${isNew ? '' : `<button type="button" class="btn ghost del" data-a="delPlace" data-id="${h(p.id)}">장소 삭제</button>`}<button type="button" class="btn ghost" data-a="mclose">취소</button><button class="btn pri" type="submit">${isNew ? '담기' : '저장'}</button></div></form>`);
  const read = () => {
    p.name = $('#p_name').value.trim() || p.name || '이름 없는 장소'; p.cat = $('#p_cat').value; p.memo = $('#p_memo').value.trim(); p.addr = $('#p_addr').value.trim();
    const la = parseFloat($('#p_lat').value), ln = parseFloat($('#p_lng').value);
    if (isFinite(la) && isFinite(ln)) { if (la !== p.lat || ln !== p.lng) delete p.approx; p.lat = la; p.lng = ln; } else { p.lat = null; p.lng = null; delete p.approx; }
    p.fav = $('#p_fav').checked; p.visited = $('#p_vis').checked;
    if (isNew && !pById(t, p.id)) { t.places.push(p); const d = +($('#p_day')?.value || 0); if (d) t.plan.splice(t.plan.reduce((a, y, k) => y.day <= d ? k + 1 : a, 0), 0, { id: uid(), day: d, time: '', title: p.name, place: p.id, memo: '' }); }
  };
  $('#pf').onsubmit = e => { e.preventDefault(); read(); save(t); close(); S.sel = p.id; render(); toast(isNew ? `‘${p.name}’을(를) 담았어요` : '저장했어요'); };
  S._formRead = () => { if (!$('#p_name').value.trim()) $('#p_name').value = $('#g_q').value.trim() || '새 장소'; read(); return p; };
  const run = async () => {
    const qq = $('#g_q').value.trim(), box = $('#geoRes'); if (!qq) return; box.innerHTML = '<span class="hint">찾는 중…</span>';
    try {
      const r = await geocode(qq, t); if (!r.length) { box.innerHTML = '<span class="hint">결과가 없어요. 주소나 다른 이름으로 찾아보거나 지도에서 찍어주세요.</span>'; return; }
      box.innerHTML = r.map((x, i) => `<button type="button" style="--i:${i}" data-i="${i}"><b>${h(x.name || x.display_name.split(',')[0])}</b><small>${h(x.display_name)}</small></button>`).join('');
      box.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const x = r[+b.dataset.i]; $('#p_lat').value = (+x.lat).toFixed(6); $('#p_lng').value = (+x.lon).toFixed(6); if (!$('#p_name').value.trim()) $('#p_name').value = x.name || x.display_name.split(',')[0]; $('#p_addr').value = x.display_name.split(',').slice(0, 4).join(',').trim(); $('#locState').textContent = '✓ 위치를 정했어요'; box.innerHTML = ''; };
    } catch (e) { box.innerHTML = '<span class="hint">지금은 검색할 수 없어요. 지도에서 직접 찍어주세요.</span>'; }
  };
  $('#geoBtn').onclick = run; $('#g_q').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); run(); } });
  if (q) run();
}
function planForm(x, day) {
  const t = T(), isNew = !x; x = x || { id: uid(), day: day || S.addDay || 1, time: '', title: '', place: '', memo: '' }; const nd = nDays(t);
  modal(`<h2>${isNew ? '일정 추가' : '일정 수정'}<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2><form id="xf"><div class="g2"><label>날짜<select id="x_day">${Array.from({ length: nd + 1 }, (_, i) => `<option value="${i + 1}" ${x.day === i + 1 ? 'selected' : ''}>DAY ${i + 1}${i + 1 > nd ? ' (하루 늘리기)' : ''}</option>`).join('')}</select></label><label>시간<input id="x_time" value="${h(x.time)}" placeholder="10:00~11:30"></label></div><label>할 일<input id="x_title" value="${h(x.title)}" placeholder="예: 점심식사" required autofocus></label><label>장소<select id="x_place"><option value="">장소 없음 (메모 일정)</option>${t.places.map(p => `<option value="${h(p.id)}" ${x.place === p.id ? 'selected' : ''}>${h(p.name)}</option>`).join('')}</select></label><label>메모<textarea id="x_memo" style="min-height:80px">${h(x.memo)}</textarea></label><div class="foot2">${isNew ? '' : `<button type="button" class="btn ghost del" data-a="delPlan" data-id="${h(x.id)}">일정 삭제</button>`}<button type="button" class="btn ghost" data-a="mclose">취소</button><button class="btn pri" type="submit">저장</button></div></form>`);
  $('#xf').onsubmit = e => { e.preventDefault(); const d = +$('#x_day').value; x.time = $('#x_time').value.trim(); x.title = $('#x_title').value.trim(); x.place = $('#x_place').value; x.memo = $('#x_memo').value.trim(); if (d > nDays(t) && t.end) { const dd = pd(t.end); dd.setDate(dd.getDate() + 1); t.end = iso(dd); } if (isNew || d !== x.day) moveTo(t, x, d); save(t); close(); render(); };
}
function moveTo(t, x, day, before) { t.plan = t.plan.filter(y => y !== x); x.day = day; let i = -1; if (before) i = t.plan.findIndex(y => y.id === before); if (i < 0) { i = 0; t.plan.forEach((y, k) => { if (y.day <= day) i = k + 1; }); } t.plan.splice(i, 0, x); }

function mapSettings() {
  const k = gkey();
  modal(`<h2>지도 설정<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2><form id="msf"><p style="margin:0">지금은 <b>${useGoogle() ? '구글 지도' : 'OpenStreetMap 기본 지도'}</b>를 쓰고 있어요. 구글 지도 API 키를 넣으면 지도와 장소 검색이 구글로 바뀌어요.</p><label>구글 지도 API 키<input id="gk" value="${h(k)}" placeholder="AIza로 시작하는 키" autocomplete="off" spellcheck="false"></label><div class="locbox" style="font-size:14px;gap:6px"><b>키 만드는 법</b><span>1. <a href="https://console.cloud.google.com/google/maps-apis/start" target="_blank" rel="noopener">Google Cloud 콘솔</a>에서 프로젝트를 만들고 결제 계정을 연결해요.</span><span>2. <b>Maps JavaScript API</b>와 <b>Places API (New)</b>를 사용 설정해요.</span><span>3. 사용자 인증 정보에서 API 키를 만들고, 키 제한에서 웹사이트를 <code>${h(location.origin)}/*</code>로 정해요.</span><span class="hint">개인 사용량은 대개 매달 주어지는 무료 사용량 안에 들어가요.</span></div><p class="hint" style="margin:0">키는 이 브라우저에만 저장되고 백업 파일에는 들어가지 않아요. 다른 기기에서도 한 번씩 넣어주세요. 길찾기(동선 계산)는 한국에서 구글이 제공하지 않아 지금처럼 OSRM을 써요.</p><div class="foot2">${k ? '<button type="button" class="btn ghost del" id="gkDel">키 지우고 기본 지도로</button>' : ''}<button type="button" class="btn ghost" data-a="mclose">취소</button><button class="btn pri" type="submit">저장</button></div></form>`);
  const apply = v => { try { v ? localStorage.setItem('td.gkey', v) : localStorage.removeItem('td.gkey'); } catch (e) { } close(); if (v && gPromise === null && !window.google?.maps) { gFailed = false; render(); toast('구글 지도로 바꿨어요'); } else if (v) { location.reload(); } else { location.reload(); } };
  $('#msf').onsubmit = e => { e.preventDefault(); const v = $('#gk').value.trim(); if (v === k) { close(); return; } apply(v); };
  const d = $('#gkDel'); if (d) d.onclick = () => apply('');
}

/* ── backup ── */
async function exportAll() {
  const ts = list(); if (!ts.length) { toast('아직 백업할 여행이 없어요'); return; }
  const n = ts.reduce((a, t) => a + t.photos.length, 0);
  const go2 = async withPhotos => {
    const photos = {};
    if (withPhotos) for (const t of ts) for (const id of t.photos) { const b = await idb.get(id).catch(() => null); if (b) photos[id] = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); }); }
    const blob = new Blob([JSON.stringify({ app: 'travel-drawer', version: 2, exported: new Date().toISOString(), trips: ts, photos }, null, 1)], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `여행서랍-백업-${iso(today())}.json` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    localStorage.setItem('td.backup', Date.now()); setSave(true); toast('백업 파일을 받았어요');
  };
  if (!n) return go2(false);
  modal(`<h2>백업 파일 받기<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2><p style="margin:0">사진 ${n}장도 함께 넣을까요? 다른 기기로 옮길 때는 사진을 포함해야 해요. 대신 파일이 커져요.</p><div class="foot2"><button class="btn ghost" id="bkNo">기록만</button><button class="btn pri" id="bkYes">사진 포함</button></div>`);
  $('#bkNo').onclick = () => { close(); go2(false); }; $('#bkYes').onclick = () => { close(); toast('사진을 담는 중…'); go2(true); };
}
function importFile(f) {
  const r = new FileReader();
  r.onload = () => {
    let d; try { d = JSON.parse(r.result); } catch (e) { toast('JSON 파일을 읽지 못했어요'); return; }
    let ts = Array.isArray(d) ? d : Array.isArray(d.trips) ? d.trips : d.trips && typeof d.trips === 'object' ? Object.values(d.trips) : null;
    if (!ts) { toast('여행서랍 백업 형식이 아니에요'); return; }
    ts = ts.filter(x => x && typeof x === 'object' && x.name); const dup = ts.filter(x => x.id && S.trips[x.id]).length; const photos = d.photos && typeof d.photos === 'object' ? d.photos : {};
    ask(`여행 ${ts.length}개를 가져올까요?${dup ? ` 이미 있는 여행 ${dup}개는 백업 내용으로 바뀌어요.` : ''}`, async () => {
      for (const [id, url] of Object.entries(photos)) { if (typeof url === 'string' && /^data:image\//.test(url) && /^[\w-]{1,60}$/.test(id)) { try { await idb.put(id, await (await fetch(url)).blob()); } catch (e) { } } }
      ts.forEach(x => { const t = norm(clone(x)); t.id = /^[A-Za-z0-9_\-.]{1,80}$/.test(t.id || '') ? t.id : uid(); S.trips[t.id] = t; });
      if (!S.trips[S.cur]) S.cur = list()[0]?.id; save(); go('archive'); render(); toast(`여행 ${ts.length}개를 가져왔어요 ✦`); confetti(innerWidth / 2, innerHeight / 3, 120);
    }, '가져오기');
  };
  r.readAsText(f);
}

/* ── events ── */
function open(id, tab) { S.cur = id; S.day = 'all'; S.sel = null; S.q = ''; S.cat = '전체'; S.pick = null; S.rday = 1; S._vtHero = true; save(); const k = tab || (S.view === 'trip' && TABS.some(x => x[0] === S.tab) ? S.tab : 'map'); if (location.hash === '#' + k) route(); else location.hash = k; scrollTo({ top: 0, behavior: 'instant' }); }
function mv(t, id, dir) { const x = t.plan.find(y => y.id === id), same = t.plan.filter(y => y.day === x.day), i = same.indexOf(x), j = i + dir; if (j < 0 || j >= same.length) return; const a = t.plan.indexOf(x), b = t.plan.indexOf(same[j]); [t.plan[a], t.plan[b]] = [t.plan[b], t.plan[a]]; save(t); tPlan(t); }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, id = b.dataset.id, k = b.dataset.k, t = T();
  if (a === 'mclose') { if (b.classList.contains('modal') && e.target !== b) return; close(); return; }
  if (a === 'open') { const ph = b.querySelector('.ph'); if (ph) ph.style.viewTransitionName = 'trip-hero'; }
  const A = {
    go: () => go(b.dataset.v), newTrip: () => tripForm(null), editTrip: () => tripForm(t), open: () => open(id),
    tab: () => { S.tab = k; go(k); }, ast: () => { S.ast = k; rArchive(); motion.after(); }, ay: () => { S.ay = k; rArchive(); motion.after(); },
    day: () => { S.day = k === 'all' || k === 'none' ? k : +k; if (S.tab === 'plan' && typeof S.day === 'number') S.rday = S.day; render(); },
    cat: () => { S.cat = k; tMap(t); }, sel: () => { S.sel = S.sel === id ? null : id; tMap(t); }, desel: () => { S.sel = null; tMap(t); }, toggleRoute: () => { S.route = !S.route; tMap(t); },
    visit: () => { const p = pById(t, id); p.visited = !p.visited; save(t); if (p.visited) confetti(e.clientX, e.clientY, 30); render(); },
    fav: () => { const p = pById(t, id); p.fav = !p.fav; save(t); tMap(t); },
    addPlace: () => placeForm(null), editPlace: () => placeForm(pById(t, id)),
    delPlace: () => { const p = pById(t, id); ask(`‘${p.name}’을(를) 삭제할까요? 이 장소가 든 일정은 메모 일정으로 남아요.`, () => { t.places = t.places.filter(x => x !== p); t.plan.forEach(x => { if (x.place === id) x.place = ''; }); S.sel = null; save(t); render(); }, '삭제'); },
    pick: () => { S.pick = id; S.sel = id; if (S.tab !== 'map') go('map'); else render(); toast('지도에서 위치를 눌러주세요'); $('.mapcol')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); },
    pickFromForm: () => { const p = S._formRead(); save(t); close(); S.pick = p.id; S.sel = p.id; if (S.tab !== 'map') go('map'); else render(); setTimeout(() => $('.mapcol')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100); },
    cancelPick: () => { S.pick = null; tMap(t); },
    addToDay: () => { const p = pById(t, id); moveTo(t, { id: uid(), day: S.addDay, time: '', title: p.name, place: id, memo: '' }, S.addDay); save(t); tPlan(t); toast(`DAY ${S.addDay}에 ‘${p.name}’을(를) 담았어요`); },
    addMemo: () => planForm(null, k ? +k : (typeof S.day === 'number' ? S.day : 1)), editPlan: () => planForm(t.plan.find(x => x.id === id)),
    addDayCol: () => { if (!t.start) { const d = today(); t.start = iso(d); t.end = iso(d); } const d = pd(t.end || t.start); d.setDate(d.getDate() + 1); t.end = iso(d); save(t); tPlan(t); toast(`DAY ${nDays(t)}을(를) 늘렸어요`); requestAnimationFrame(() => $('#cols').scrollTo({ left: 99999, behavior: 'smooth' })); },
    delPlan: () => { t.plan = t.plan.filter(x => x.id !== id); save(t); close(); render(); },
    up: () => mv(t, id, -1), down: () => mv(t, id, 1),
    rday: () => { S.rday = +k; $('.route-wrap').outerHTML = routeBox(t); rmap(t); $$('.dcol header .btn').forEach(x => x.setAttribute('aria-pressed', x.dataset.k == k)); $('.route-wrap').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); motion.after(); },
    mode: () => { S.mode = k; $('.route-wrap').outerHTML = routeBox(t); rmap(t); motion.after(); },
    roadCalc: async () => { const line = dayLine(t, S.rday); if (line.length < 2) return; b.disabled = true; b.textContent = '계산 중…'; try { const r = await roadRoute(line.map(x => [x.p.lat, x.p.lng]), S.mode); S.road[t.id + '|' + S.rday + '|' + S.mode + '|' + line.map(x => x.p.id).join(',')] = r; $('.route-wrap').outerHTML = routeBox(t); rmap(t); motion.after(); toast('실제 도로 경로를 그렸어요'); } catch (err) { b.disabled = false; b.textContent = '다시 시도'; toast('지금은 길찾기 서버에 연결할 수 없어요'); } },
    rmExp: () => { t.budget.items = t.budget.items.filter(x => x.id !== id); save(t); tBudget(t); motion.after(); },
    rmPack: () => { t.pack = t.pack.filter(x => x.id !== id); save(t); tPack(t); motion.after(); },
    packTemplate: () => { PACK_TEMPLATE.forEach(([g, xs]) => xs.forEach(x => t.pack.push({ id: uid(), group: g, text: x, done: false }))); save(t); tPack(t); motion.after(); },
    addPhoto: () => $('#photoFile').click(), cover: () => { t.cover = id; save(t); tNote(t); hydrate(); },
    rmPhoto: () => ask('이 사진을 여행에서 뺄까요? 이 브라우저에서도 지워져요.', async () => { t.photos = t.photos.filter(x => x !== id); if (t.cover === id) t.cover = t.photos[0] || ''; save(t); tNote(t); hydrate(); try { await idb.del(id); } catch (e) { } }, '빼기'),
    delTrip: () => { const n = t.name; close(); setTimeout(() => ask(`‘${n}’ 여행을 통째로 삭제할까요? 되돌릴 수 없어요. 먼저 백업해두면 안전해요.`, () => { t.photos.forEach(p => idb.del(p).catch(() => { })); delete S.trips[t.id]; S.cur = list()[0]?.id || null; save(); go('archive'); toast('여행을 삭제했어요'); }, '삭제'), 220); },
    export: exportAll, import: () => $('#importFile').click(), mapSettings
  };
  A[a] && A[a]();
});
document.addEventListener('input', e => {
  const t = T(), el = e.target;
  if (el.id === 'pq') { S.q = el.value; const pos = el.selectionStart; tMap(t); const n = $('#pq'); n.focus(); n.setSelectionRange(pos, pos); return; }
  if (el.id === 'sq') { S.sq = el.value; const pos = el.selectionStart; tPlan(t); const n = $('#sq'); n.focus(); n.setSelectionRange(pos, pos); return; }
  if (!t) return;
  if (el.id === 'note') { t.note = el.value; save(t); }
  else if (el.id === 'booking') { t.booking = el.value; save(t); }
  else if (el.dataset.f === 'diary') { t.diary[el.dataset.k] = el.value; save(t); }
  else if (el.dataset.f === 'time' || el.dataset.f === 'title') { const x = t.plan.find(y => y.id === el.dataset.id); if (x) { x[el.dataset.f] = el.value; save(t); } }
  else if (el.id === 'btotal') { t.budget.total = Math.max(0, +el.value || 0); save(t); }
});
document.addEventListener('change', e => {
  const t = T(), el = e.target;
  if (el.id === 'importFile') { el.files[0] && importFile(el.files[0]); el.value = ''; return; }
  if (el.id === 'photoFile') { upload([...el.files]); el.value = ''; return; }
  if (!t) return;
  if (el.id === 'addDay') { S.addDay = +el.value; tPlan(t); }
  else if (el.dataset.f === 'mvday') { const x = t.plan.find(y => y.id === el.dataset.id); moveTo(t, x, +el.value); save(t); tPlan(t); }
  else if (el.dataset.f === 'ck') {
    const x = t.pack.find(y => y.id === el.dataset.id); x.done = el.checked; save(t);
    const row = el.closest('.ck'); row.classList.toggle('done', x.done);
    const g = t.pack.filter(y => y.group === x.group), all = t.pack.filter(y => y.done).length;
    const grp = el.closest('.grp'); grp.classList.toggle('full', g.every(y => y.done)); grp.querySelector('h3 small').textContent = `${g.filter(y => y.done).length}/${g.length}`;
    $('.packh [data-count]').textContent = all; $('.packh').nextElementSibling.firstElementChild.style.width = (all / t.pack.length * 100) + '%';
    if (x.done && g.every(y => y.done)) { const r = grp.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top + 30, all === t.pack.length ? 160 : 60); toast(all === t.pack.length ? '준비 끝! 이제 떠나기만 하면 돼요 ✈️' : `‘${x.group}’ 준비 완료!`); }
  }
  else if (el.id === 'btotal') { tBudget(t); motion.after(); }
  else if (el.dataset.f === 'time' || el.dataset.f === 'title') { if (S.tab === 'plan') { const rw = $('.route-wrap'); if (rw) { rw.outerHTML = routeBox(t); rmap(t); } } }
});
document.addEventListener('submit', e => {
  const t = T();
  if (e.target.id === 'quickForm') { e.preventDefault(); const q = $('#quickQ').value.trim(); placeForm(null, q); }
  if (e.target.id === 'expForm') { e.preventDefault(); const amt = Math.round(+$('#eAmt').value); if (!isFinite(amt)) return; t.budget.items.push({ id: uid(), label: $('#eLabel').value.trim(), amount: amt, cat: $('#eCat').value, date: fd(today()) }); save(t); tBudget(t); motion.after(); $('#eLabel').focus(); }
  if (e.target.id === 'packForm') { e.preventDefault(); const g = $('#kGroup').value.trim() || '준비물', x = $('#kText').value.trim(); if (!x) return; S.lastGroup = g; t.pack.push({ id: uid(), group: g, text: x, done: false }); save(t); tPack(t); motion.after(); $('#kText').focus(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#modal').innerHTML) close(); if (e.key === 'Enter' && e.target.matches('.pc input')) e.target.blur(); });

/* ── motion ── */
let cfx, cParts = [];
function confetti(x, y, n = 80) {
  if (reduced()) return; const c = $('#confetti'), dpr = devicePixelRatio || 1; c.width = innerWidth * dpr; c.height = innerHeight * dpr; const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const probe = document.createElement('i'); document.body.append(probe); const cols = ['--lav2', '--sky2', '--lime', '--acc', '--warn'].map(v => { probe.style.color = `var(${v})`; return getComputedStyle(probe).color || '#b99ce6'; }); probe.remove();
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 9; cParts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 6, r: Math.random() * 6, w: 6 + Math.random() * 6, h: 3 + Math.random() * 5, c: cols[i % cols.length], life: 90 + Math.random() * 40, s: Math.random() * .3 }); }
  if (cfx) return;
  const tick = () => { g.clearRect(0, 0, innerWidth, innerHeight); cParts = cParts.filter(p => p.life-- > 0); for (const p of cParts) { p.vy += .32; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.s; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.min(1, p.life / 30); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); } cfx = cParts.length ? requestAnimationFrame(tick) : (g.clearRect(0, 0, innerWidth, innerHeight), null); };
  cfx = requestAnimationFrame(tick);
}
const motion = (() => {
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => { if (!en.isIntersecting) return; const el = en.target; io.unobserve(el); el.classList.add('in'); if (el.classList.contains('card')) setTimeout(() => el.classList.add('settled'), 1200); }), { threshold: .12, rootMargin: '0px 0px -40px 0px' }) : null;
  const tio = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { tio.unobserve(en.target); typeOut(en.target); } }), { threshold: .6 }) : null;
  function typeOut(el) { if (reduced() || el.dataset.typed) return; el.dataset.typed = 1; const full = el.textContent; el.textContent = ''; el.classList.add('typing'); let i = 0; const step = () => { el.textContent = full.slice(0, ++i); if (i < full.length) setTimeout(step, 55 + Math.random() * 60); else setTimeout(() => el.classList.remove('typing'), 600); }; step(); }
  function countUp(el) { const to = parseFloat(el.dataset.count) || 0, dec = +el.dataset.dec || 0, fmt = v => dec ? v.toFixed(dec) : Math.round(v).toLocaleString('ko-KR'); if (reduced() || !to) { el.textContent = fmt(to); return; } const t0 = performance.now(), dur = 900 + Math.min(700, to / 50); const step = now => { const k = Math.max(0, Math.min(1, (now - t0) / dur)), e = 1 - Math.pow(1 - k, 4); el.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  function after() {
    $$('.reveal:not(.in)').forEach(el => io ? io.observe(el) : el.classList.add('in'));
    $$('[data-type]').forEach(el => { if (!el.dataset.typed && tio) tio.observe(el); });
    $$('[data-count]').forEach(el => { if (el.dataset.counted === el.dataset.count) return; el.dataset.counted = el.dataset.count; countUp(el); });
  }
  // hero title letters
  if (!reduced()) { let i = 0; $$('.hero h1 .ln').forEach(ln => { ln.innerHTML = [...ln.textContent].map(ch => ch === ' ' ? ' ' : `<span class="ch" style="--i:${i++}">${h(ch)}</span>`).join(''); }); }
  // scroll progress + hero parallax
  let raf = 0, mx = 0, my = 0;
  const layers = $$('.fold .layer');
  const paint = () => { raf = 0; const sy = scrollY, max = document.documentElement.scrollHeight - innerHeight; $('#progress').style.setProperty('--p', max > 0 ? sy / max : 0); if (reduced() || S.view !== 'archive') return; layers.forEach(l => { const d = +l.dataset.depth; l.style.transform = `translate3d(${mx * d}px,${my * d - sy * d * .012}px,0)`; }); };
  const req = () => { if (!raf) raf = requestAnimationFrame(paint); };
  addEventListener('scroll', req, { passive: true }); addEventListener('resize', req);
  if (!coarse) $('.hero')?.addEventListener('pointermove', e => { const r = e.currentTarget.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5; req(); });
  $('.hero')?.addEventListener('pointerleave', () => { mx = my = 0; req(); });
  // card tilt
  if (!coarse) {
    document.addEventListener('pointermove', e => { const c = e.target.closest?.('.card'); if (!c || reduced()) return; const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.setProperty('--ry', ((x - .5) * 14).toFixed(2) + 'deg'); c.style.setProperty('--rx', ((.5 - y) * 12).toFixed(2) + 'deg'); c.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); c.style.setProperty('--my', (y * 100).toFixed(1) + '%'); });
    document.addEventListener('pointerout', e => { const c = e.target.closest?.('.card'); if (c && !c.contains(e.relatedTarget)) { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); } });
  }
  return { after };
})();

/* ── boot ── */
load(); setSave(); route();
})();
