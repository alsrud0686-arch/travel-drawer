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
  t = Object.assign({ name: '새 여행', en: '', emoji: '✈️', place: '', start: '', end: '', wish: false, people: [], color: 'sky', link: '', note: '', booking: '', diary: {}, budget: { total: 0, items: [] }, pack: [], places: [], plan: [], bookings: [], cover: '', photos: [], center: null, fits: {}, closet: [], looks: {}, shop: [], shopTx: {} }, t);
  if (!t.link && t.notion) t.link = t.notion; delete t.notion;
  t.budget = t.budget || { total: 0, items: [] }; t.budget.items = t.budget.items || [];
  ['pack', 'places', 'plan', 'photos', 'people', 'bookings', 'closet', 'shop'].forEach(k => { if (!Array.isArray(t[k])) t[k] = []; });
  ['fits', 'looks', 'shopTx'].forEach(k => { if (!isObj(t[k])) t[k] = {}; });
  if (!t.diary || typeof t.diary !== 'object') t.diary = {};
  // Firestore는 배열 안의 배열을 못 받아서, 영업시간 구간은 '요일,분,요일,분' 글자로 둬요
  t.places.forEach(p => { if (p && p.hours && Array.isArray(p.hours.per)) p.hours.per = p.hours.per.map(x => Array.isArray(x) ? x.join(',') : x); });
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
function save(t) { if (t && t._ro) return; if (t) { t.updated = Date.now(); if (t._c && t.id && S.trips[t.id] === t) { C.dirty.add(t.id); saveBase(); schedulePush(); } } clearTimeout(saveT); saveT = setTimeout(persist, 250); }
function persist() { try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(Object.entries(S.trips).filter(([, t]) => !t._ro)))); localStorage.setItem('td.cur', S.cur || ''); setSave(true); } catch (e) { setSave(false, '저장 공간이 가득 찼어요 · 사진을 줄이거나 백업해주세요'); } }
function setSave(ok, msg) {
  const el = $('#save'); if (!el) return; const lb = +localStorage.getItem('td.backup') || 0, n = Object.keys(S.trips).length;
  let txt, warn = !!msg, click = null;
  if (msg) txt = msg;
  else if (C.user) { const off = !navigator.onLine; txt = C.state === 'err' || C.pushErr >= 3 ? '클라우드에 못 올리고 있어요 · 눌러서 확인' : off ? (C.dirty.size ? '오프라인 · 연결되면 올라가요' : '오프라인 · 저장된 내용 보는 중') : C.dirty.size || C.pushing ? '클라우드에 올리는 중…' : '클라우드와 동기화됨'; warn = C.state === 'err' || C.pushErr >= 3 || (off && C.dirty.size > 0); click = accountModal; }
  else { const stale = n && Date.now() - lb > 14 * 864e5; txt = stale ? (lb ? '백업한 지 2주가 지났어요' : '아직 백업 파일이 없어요') : '이 브라우저에 저장됨'; warn = !!stale; if (stale) click = exportAll; }
  el.className = 'save' + (warn ? ' warn' : '') + (ok ? ' pulse' : '') + (C.user ? ' cloud' : '');
  el.firstElementChild.innerHTML = `<use href="#i-${C.user ? 'cloud' : 'save'}"/>`;
  el.lastElementChild.textContent = txt; el.title = click ? (C.user ? '동기화 상태 보기' : '눌러서 백업 파일 받기') : ''; el.style.cursor = click ? 'pointer' : ''; el.onclick = click;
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
const TABS = [['today', '오늘', 'sun'], ['map', '장소 지도', 'map'], ['plan', '일정', 'cal'], ['book', '예약', 'ticket'], ['fit', '코디', 'shirt'], ['note', '여행 노트', 'note'], ['budget', '예산·정산', 'wallet'], ['pack', '준비물', 'check']];
const hasToday = t => !!(t && t.start && !t.wish && stat(t) !== 'done');
function swap(fn) { const clear = () => $$('[style*="view-transition-name"]').forEach(e => e.style.viewTransitionName = ''); if (document.startViewTransition && !reduced() && S.rendered && document.visibilityState === 'visible') { try { const v = document.startViewTransition(() => { fn(); }); v.ready.catch(() => { }); v.updateCallbackDone.catch(() => { }); v.finished.catch(() => { }).finally(clear); } catch (e) { fn(); clear(); } } else { fn(); clear(); } }
function route() {
  const raw = location.hash || '';
  const tm = raw.match(/^#t=([\w-]+)$/); if (tm) { history.replaceState(null, '', location.pathname + location.search + '#map'); if (S.trips[tm[1]]) { S.cur = tm[1]; S.tab = 'map'; } else C.openT = tm[1]; }
  if (/^#(join|setup)=/.test(raw)) { linkIn(raw); history.replaceState(null, '', location.pathname + location.search + '#archive'); if (C.app) joinPending(); else cloudBoot(); }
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
const gkey = () => { try { return localStorage.getItem('td.gkey') || window.TD_GMAPS_KEY || ''; } catch (e) { return window.TD_GMAPS_KEY || ''; } };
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
const pinHtml = (n, cls, i = 0, o = {}) => `<div class="pin ${cls}"${o.id ? ` data-pid="${h(o.id)}" data-n="${h(n)}" role="img" aria-label="${h(o.title || '')}"` : ''}${o.x ? ` data-x="${h(o.x)}"` : ''} style="--d:${reduced() ? 0 : Math.min(i, 30) * 45}ms"><span>${h(n)}</span></div>`;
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
  L.tileLayer(TILE, { maxZoom: 19, crossOrigin: true, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors' }).addTo(m);
  let dead = false, raf = 0;
  const A = {
    kind: 'osm', pins: {},
    pin(ll, n, cls, i, o = {}) { const mk = L.marker(ll, { icon: L.divIcon({ className: '', html: pinHtml(n, cls, i, o), iconSize: [32, 32], iconAnchor: [16, 39] }), title: o.id ? '' : o.title || '', draggable: !!o.draggable, zIndexOffset: o.top ? 1000 : 0 }).addTo(m); if (o.onClick) mk.on('click', o.onClick); if (o.onDrag) mk.on('dragend', e => { const p = e.target.getLatLng(); o.onDrag([p.lat, p.lng]); }); if (o.id) A.pins[o.id] = (on, c2, drag) => { const e = mk.getElement()?.querySelector('.pin'); if (e) e.className = 'pin still ' + c2; mk.setZIndexOffset(on ? 1000 : 0); mk.dragging && mk.dragging[drag ? 'enable' : 'disable'](); }; },
    show(ll, fr, zz) { if (dead) return; const sz = m.getSize(); if (zz) { m.setView(ll, Math.max(m.getZoom(), zz), { animate: false }); m.panBy([sz.x / 2 - fr.x, sz.y / 2 - fr.y], { animate: false }); return; } const q = m.latLngToContainerPoint(ll); m.panBy([q.x - fr.x, q.y - fr.y], { animate: !reduced() }); },
    line(pts, d, road) { L.polyline(pts, { className: 'route' + (road ? ' road' : '') + ' d' + (((d || 1) - 1) % 5 + 1), interactive: false }).addTo(m); },
    fit(pts, cc, zz, mx = 14) { if (pts.length > 1) m.fitBounds(L.latLngBounds(pts), { padding: [50, 50], maxZoom: mx, animate: false }); else if (pts.length === 1) m.setView(pts[0], 13, { animate: false }); else if (cc) m.setView(cc, zz || 10, { animate: false }); },
    view(ll, zz) { m.setView(ll, Math.max(m.getZoom(), zz), { animate: false }); },
    me(ll) { if (dead) return; if (A._me) A._me.setLatLng(ll); else A._me = L.marker(ll, { interactive: false, keyboard: false, icon: L.divIcon({ className: '', html: '<div class="me"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), zIndexOffset: 3000 }).addTo(m); },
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
      const d = this.div = document.createElement('div'); d.style.cssText = `position:absolute;cursor:${this.o.onClick || this.o.draggable ? 'pointer' : 'default'};z-index:${this.o.z || 1};touch-action:none`; d.innerHTML = this.html; if (this.o.title && !this.o.id) d.title = this.o.title;
      if (this.o.passive) d.style.pointerEvents = 'none';
      (this.o.passive ? this.getPanes().overlayLayer : this.getPanes().overlayMouseTarget).appendChild(d);
      g.OverlayView.preventMapHitsAndGesturesFrom(d);
      let drag = null;
      d.addEventListener('pointerdown', e => { if (!this.o.draggable) return; const r = el.getBoundingClientRect(), tip = this.getProjection().fromLatLngToContainerPixel(this.pos); drag = { dx: e.clientX - r.left - tip.x, dy: e.clientY - r.top - tip.y, moved: false }; d.setPointerCapture(e.pointerId); });
      d.addEventListener('pointermove', e => { if (!drag) return; const r = el.getBoundingClientRect(); const ll = this.getProjection().fromContainerPixelToLatLng(new g.Point(e.clientX - r.left - drag.dx, e.clientY - r.top - drag.dy)); if (ll) { this.pos = ll; drag.moved = true; this.draw(); } });
      d.addEventListener('pointerup', () => { if (!drag) return; const mv = drag.moved; drag = null; if (mv && this.o.onDrag) this.o.onDrag([this.pos.lat(), this.pos.lng()]); else { this._t = Date.now(); this.o.onClick && this.o.onClick(); } });
      if (this.o.onClick) d.addEventListener('click', () => { if (!this.o.draggable && Date.now() - (this._t || 0) > 400) this.o.onClick(); });
    }
    draw() { const p = this.getProjection()?.fromLatLngToDivPixel(this.pos); if (p && this.div) { this.div.style.left = (p.x - this.ax) + 'px'; this.div.style.top = (p.y - this.ay) + 'px'; } }
    onRemove() { this.div?.remove(); this.div = null; }
    move(ll) { this.pos = LL(ll); this.draw(); }
  }
  const A = {
    kind: 'google', pins: {},
    pin(ll, n, cls, i, o = {}) { const k = new Html(ll, pinHtml(n, cls, i, o), 16, 39, { ...o, z: o.top ? 20 : 10 }); items.push(k); if (o.id) A.pins[o.id] = (on, c2, drag) => { k.o.draggable = drag; k.o.z = on ? 20 : 10; if (!k.div) return; k.div.style.zIndex = k.o.z; k.div.style.cursor = 'pointer'; const e = k.div.querySelector('.pin'); if (e) e.className = 'pin still ' + c2; }; A._pj = k; },
    show(ll, fr, zz) {
      if (dead) return; const W = el.clientWidth, H = el.clientHeight;
      if (zz) { if (map.getZoom() < zz) map.setZoom(zz); map.setCenter(LL(ll)); map.panBy(W / 2 - fr.x, H / 2 - fr.y); return; }
      const q = A._pj && A._pj.getProjection()?.fromLatLngToContainerPixel(LL(ll)); if (!q) { map.panTo(LL(ll)); return; } map.panBy(q.x - fr.x, q.y - fr.y);
    },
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
    me(ll) { if (dead) return; if (A._me) A._me.move(ll); else { A._me = new Html(ll, '<div class="me"></div>', 9, 9, { passive: true, z: 40 }); items.push(A._me); } },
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
      const req = { textQuery: q, fields: ['id', 'displayName', 'formattedAddress', 'location'], language: 'ko', maxResultCount: 7 }; if (c) req.locationBias = { lat: c[0], lng: c[1] };
      const { places } = await Place.searchByText(req);
      if (places && places.length) return places.filter(p => p.location).map(p => ({ name: p.displayName, display_name: p.formattedAddress || p.displayName, lat: p.location.lat(), lon: p.location.lng(), gid: p.id, src: 'google' }));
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
  if (!(S.view === 'trip' && S.tab === 'today') && S.geoW != null) stopGeo();
  crumbs(); if (S.view === 'archive') rArchive(); else rTrip(); S.rendered = true; roLock(S.view === 'trip' && T()); tkSync();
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
  wmap(ts); nowbar(); hydrate($('#v-archive'));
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
  if (S.tab === 'today' && !hasToday(t)) S.tab = 'map'; if (S.tab === 'budget' && t._ro) S.tab = 'map';
  const st = stat(t), nd = nDays(t), dd = dday(t), cl = t._c, mem = cl ? cl.members.length : 0;
  $('#thead').innerHTML = `<div><span class="lbl">MY TRAVEL PLAN${dd ? ' · ' + dd : ''}</span><h1><span class="emo"${S._vtHero ? ' style="view-transition-name:trip-hero"' : ''}>${h(t.emoji)}</span>${S.tab === 'plan' ? '<span class="px">a little plan.</span>' : h(t.name)}<span class="badge ${st}">${inTrip(t) ? '여행 중' : STL[st]}</span></h1><div class="tmeta"><span>${ic('pin')}${h(t.place || t.name)}</span><span>${ic('cal')}${h(range(t))}</span>${t.people.length ? `<span>${h(t.people.join(' · '))}</span>` : ''}${t._ro ? `<span class="pubtag ro">${ic('eye')}보기 전용</span>` : `<button class="ib" data-a="editTrip" aria-label="여행 정보 수정">${ic('edit')}</button>`}${t.pub && !t._ro ? `<span class="pubtag">${ic('globe')}공개 중</span>` : ''}<button class="btn sm ${mem > 1 ? '' : 'ghost'} sharebtn" data-a="${t._ro && !C.user ? 'signin' : 'share'}">${mem > 1 ? `<span class="mems">${cl.members.slice(0, 4).map(u => avatar(cl.info[u])).join('')}</span>함께 ${mem}명` : t._ro ? `${ic('user')}${C.user ? '보기 전용이에요' : '로그인하고 고치기'}` : `${ic(cl ? 'cloud' : 'users')}${cl ? '함께하기·공유' : '함께 편집'}`}</button>${tkBtn(t)}</div></div><div class="stats"><div><strong><span data-count="${t.places.length}">0</span><small>곳</small></strong><span>담아둔 장소</span></div><div><strong><span data-count="${t.places.filter(p => p.visited).length}">0</span><small>곳</small></strong><span>방문한 장소</span></div><div><strong><span data-count="${nd}">0</span><small>일</small></strong><span>우리의 여정</span></div></div><div class="wx" id="wx"></div>`;
  S._vtHero = false; fillWx(t);
  const tabs = $('#ttabs'); const prev = $('.ink', tabs); const pr = prev ? { l: prev.style.left, w: prev.style.width } : null;
  tabs.innerHTML = `<span class="ink"></span>` + TABS.filter(([k]) => (k !== 'today' || hasToday(t)) && (k !== 'budget' || !t._ro)).map(([k, l, i]) => `<button role="tab" aria-selected="${S.tab === k}" data-a="tab" data-k="${k}">${k === 'today' && inTrip(t) ? '<i class="ldot"></i>' : ic(i)}${l}${k === 'map' ? ` <small>${t.places.length}</small>` : k === 'book' && t.bookings.length ? ` <small>${t.bookings.length}</small>` : ''}</button>`).join('') + (t.link && /^https?:\/\//.test(t.link) ? `<a href="${h(t.link)}" target="_blank" rel="noopener">참고 링크 ${ic('link')}</a>` : '');
  const ink = $('.ink', tabs), sel = $('[aria-selected=true]', tabs);
  const place = () => { if (sel) { ink.style.left = sel.offsetLeft + 'px'; ink.style.width = sel.offsetWidth + 'px'; } };
  if (pr && pr.l) { ink.style.transition = 'none'; ink.style.left = pr.l; ink.style.width = pr.w; requestAnimationFrame(() => { ink.style.transition = ''; place(); }); } else place();
  if (sel && tabs.scrollWidth > tabs.clientWidth) tabs.scrollLeft = sel.offsetLeft - (tabs.clientWidth - sel.offsetWidth) / 2;
  $('#tbody').className = 'tbody-in'; void $('#tbody').offsetWidth;
  ({ today: tToday, map: tMap, plan: tPlan, book: tBook, fit: tFit, note: tNote, budget: tBudget, pack: tPack })[S.tab](t);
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
  $('#tbody').innerHTML = dayChips(t, true) + `<div class="mapgrid${S.pick ? ' picking' : ''}"><div class="plist"><div class="ph"><div class="row"><h2>우리의 장소 <small>${ps.length}</small></h2><button class="btn sm ghost" data-a="addPlace">${ic('plus')}직접 담기</button></div><form class="quick" id="quickForm"><input id="quickQ" placeholder="장소 이름 또는 지도 링크 붙여넣기" aria-label="장소 이름 검색 또는 지도 링크 붙여넣기" autocomplete="off"><button class="btn sm pri" type="submit" aria-label="검색">${ic('search')}</button><button type="button" class="btn sm ghost" data-a="pasteLink" title="구글·네이버·카카오 지도에서 복사한 링크 붙여넣기">${ic('link')}링크</button></form><button type="button" class="btn sm nearb" data-a="near">${ic('locate')}지금 근처 문 연 곳</button><div class="srch">${ic('search')}<input id="pq" placeholder="담아둔 장소에서 찾기" value="${h(S.q)}" aria-label="담아둔 장소 검색"></div>${!t._ro && useGoogle() && t.places.some(needHours) ? `<button class="btn sm ghost hfill" data-a="fillHours">${ic('clock')}담아둔 곳 영업시간 한 번에 채우기 <small>${t.places.filter(needHours).length}곳</small></button>` : ''}<div class="cats">${['전체', ...CATS].map(c => `<button class="chip" data-a="cat" data-k="${c}" aria-pressed="${S.cat === c}">${c}</button>`).join('')}</div></div><div class="items" id="items">${ps.map((p, i) => { const ds = daysOf(t, p.id); return `<button class="it" style="--i:${i}" data-a="sel" data-id="${h(p.id)}" aria-current="${S.sel === p.id}">${thumb(p)}<span><span class="c">${h(p.cat)}${p.fav ? ' <span class="heart">♥</span>' : ''}${p.visited ? ' <span class="tag">다녀옴</span>' : ''}${!has(p) ? ' <span class="tag none">위치 미지정</span>' : p.approx ? ' <span class="tag">대략 위치</span>' : ''}</span><h3>${h(p.name)}</h3>${p.memo ? `<p>${h(p.memo)}</p>` : p.addr ? `<p>${h(p.addr)}</p>` : ''}<span class="f"><span class="muted">${ds.length ? ds.map(d => 'DAY ' + d).join(' · ') : '일정 미정'}</span>${num[p.id] ? `<span class="n">${ic('pin', 'i', 'width:12px;height:12px')} ${num[p.id]}</span>` : ''}</span></span></button>`; }).join('') || '<div class="empty" style="margin:16px">위에서 장소 이름을 검색해 담아보세요.</div>'}</div><div class="foot-note">${ic('sparkle')}선택한 핀은 끌어서 옮길 수 있어요.</div></div><div class="mapcol"><div class="lmap" id="tmap"></div><div class="ov tl"><span class="pill"><b>${h(t.name)}</b><span class="muted">${n}개의 핀</span></span></div><div class="ov tr"><button class="pill" data-a="toggleRoute" aria-pressed="${S.route}">${ic('route')}방문 순서 ${S.route ? '✓' : ''}</button><button class="pill" data-a="mapSettings">${ic('map')}${useGoogle() ? '구글 지도' : '지도 설정'}</button></div><div class="ov bl" id="det"></div>${S.pick ? `<div class="pickbar">${ic('target')}<span>‘${h(pById(t, S.pick)?.name)}’ 위치를 지도에서 눌러주세요</span><button data-a="cancelPick">취소</button></div>` : ''}</div></div>`;
  det(t); loadThumbs(t, $('#items'));
  mkMap($('#tmap'), 't', center(t), 10).then(m => {
    if (!m) return;
    const pts = []; let k = 0;
    ps.forEach(p => {
      if (!has(p)) return; const on = S.sel === p.id, cls = pinCls(t, p);
      m.pin([p.lat, p.lng], num[p.id], cls, k++, { id: p.id, title: p.name, draggable: on && !t._ro, top: on, onClick: () => pickSel(p.id), onDrag: ll => { p.lat = +ll[0].toFixed(6); p.lng = +ll[1].toFixed(6); delete p.approx; save(t); toast(`‘${p.name}’ 위치를 옮겼어요`); } });
      if (nearC(t, p)) pts.push([p.lat, p.lng]);
    });
    let line = [];
    if (S.route && S.cat === '전체' && !S.q.trim()) {
      const days = S.day === 'all' ? Array.from({ length: nDays(t) }, (_, i) => i + 1) : typeof S.day === 'number' ? [S.day] : [];
      days.forEach(d => { const l = dayLine(t, d).map(x => [x.p.lat, x.p.lng]); if (l.length > 1) { m.line(l, d); if (typeof S.day === 'number') line = l; } });
    }
    const sp = S.sel && pById(t, S.sel);
    const tf = () => { if (sp && has(sp)) m.show([sp.lat, sp.lng], freeBox(), 12); else m.fit(pts, center(t), 10); };
    tf(); m.refresh(tf); m.jet(line); m.cursor(!!S.pick);
    m.onClick(ll => { if (!S.pick) { if (S.sel) pickSel(null); return; } const p = pById(t, S.pick); if (p) { p.lat = +ll[0].toFixed(6); p.lng = +ll[1].toFixed(6); delete p.approx; save(t); toast(`‘${p.name}’ 위치를 정했어요`); S.sel = p.id; } S.pick = null; tMap(t); });
  });
}
const pinCls = (t, p) => S.sel === p.id ? 'on' : p.cat === '숙소' ? 'stay' : daysOf(t, p.id).length ? '' : 'soft';
/* 고른 핀이 올 자리: 지도 한가운데. 카드에 가리면 카드 위쪽이나 오른쪽 */
function freeBox(id = 'tmap') {
  const M = $('#' + id), D = id === 'tmap' && S.sel && $('#det .det'), W = M?.clientWidth || 600, H = M?.clientHeight || 440; let x = W / 2, y = H / 2 + (id === 'tmap' ? 30 : 23);
  if (D && M) { const a = M.getBoundingClientRect(), d = D.getBoundingClientRect(), L0 = d.left - a.left, R0 = d.right - a.left, T0 = $('#det').getBoundingClientRect().top - a.top; /* 카드가 올라오는 중이어도 다 올라온 자리로 */ if (x + 30 > L0 && x - 30 < R0 && y + 14 > T0) { if (T0 > 100) y = T0 - 16; else if (W - R0 > 80) x = (R0 + W) / 2; } }
  return { x, y };
}
/* 장소 고르기: 지도를 새로 그리지 않고 핀과 카드만 바꿔요 */
function pickSel(id, far) {
  tipHide(); PT.mute = Date.now() + 450; const t = T(), m = MAPS.t; if (!t) return; const old = S.sel; S.sel = id; if (!far) S.detx = false;
  if (!m || !m.pins || S.tab !== 'map' || S.pick || !$('#det')) { tMap(t); return; }
  [old, id].forEach(k => { const p = k && pById(t, k); if (p && m.pins[k]) m.pins[k](S.sel === k, pinCls(t, p), S.sel === k && !t._ro); });
  $$('#items .it').forEach(x => { const on = x.dataset.id === id; x.setAttribute('aria-current', on); if (on && far !== 'list') { const b = $('#items'); if (b.scrollHeight > b.clientHeight) b.scrollTo({ top: x.offsetTop - b.offsetTop - 60, behavior: reduced() ? 'auto' : 'smooth' }); } });
  det(t); const p = id && pById(t, id); if (has(p)) m.show([p.lat, p.lng], freeBox(), far ? 12 : 0);
}
function det(t) {
  const el = $('#det'); if (!el) return; const p = S.sel && pById(t, S.sel);
  if (!p) { el.innerHTML = '<div class="det dhint">핀이나 장소를 누르면 정보가 떠요</div>'; return; }
  const ds = daysOf(t, p.id), ps = shown(t), i = ps.indexOf(p), num = has(p) && i >= 0 ? ps.slice(0, i + 1).filter(has).length : 0, dt = ds.length && dayDate(t, ds[0]) || new Date(), hr = p.hours ? hrsAt(p, dt) : null, line = hr && hr.closed ? '쉬는 날' : p.hours ? hrsLine(p, dt) : '';
  el.innerHTML = `<div class="det dcard${S.detx ? ' dx' : ''}"><div class="dtop"><span class="dth">${thumb(p)}</span><div class="dtx"><span class="muted">${h(p.cat)}${ds.length ? ' · ' + ds.map(d => 'DAY ' + d).join(' · ') : ' · 일정 미정'}</span><h3>${num ? `<i>${num}</i>` : ''}${h(p.name)}</h3><span class="dhr">${line ? `<span class="${hr && hr.closed ? 'no' : ''}">${ds.length && dayDate(t, ds[0]) ? 'DAY ' + ds[0] : '오늘'} ${h(line)}</span>` : ''}${p.rating ? `<span>★ ${(+p.rating).toFixed(1)}${p.nrat ? ` (${(+p.nrat).toLocaleString()})` : ''}</span>` : ''}</span></div><button class="ib" data-a="desel" aria-label="닫기">${ic('x')}</button></div>
  <div class="dmore">${useGoogle() ? `<div class="detph" data-id="${h(p.id)}"></div>` : ''}${p.memo ? `<p>${h(p.memo)}</p>` : ''}${p.addr ? `<p class="muted">${h(p.addr)}</p>` : ''}${hrsDet(t, p, ds)}${!has(p) ? '<p style="color:var(--warn)">아직 지도에 위치가 없어요.</p>' : p.approx ? '<p class="muted">대략 위치예요. 핀을 끌어서 정확히 옮겨주세요.</p>' : ''}<div class="acts"><button class="btn sm ${p.visited ? 'pri' : ''}" data-a="visit" data-id="${h(p.id)}">${p.visited ? '✓ 다녀왔어요' : '방문 체크'}</button><button class="btn sm" data-a="fav" data-id="${h(p.id)}" aria-label="기대되는 곳"><span class="heart">${p.fav ? '♥' : '♡'}</span></button><button class="btn sm" data-a="pick" data-id="${h(p.id)}">${ic('target')}${has(p) ? '위치 다시 찍기' : '지도에서 찍기'}</button><button class="btn sm" data-a="editPlace" data-id="${h(p.id)}">${ic('edit')}수정</button>${p.link && /^https?:\/\//.test(p.link) ? `<a class="btn sm ghost" href="${h(p.link)}" target="_blank" rel="noopener">${ic('link')}원래 링크</a>` : ''}</div></div>
  <div class="dbar">${ps.length > 1 && i >= 0 ? `<button class="ib" data-a="detGo" data-k="-1" aria-label="이전 장소">${ic('chev', 'i', 'transform:rotate(90deg)')}</button><button class="ib" data-a="detGo" data-k="1" aria-label="다음 장소">${ic('chev', 'i', 'transform:rotate(-90deg)')}</button>` : ''}<span></span><button class="btn sm ghost" data-a="detMore" aria-expanded="${!!S.detx}">${S.detx ? '접기' : '더 보기'}</button>${has(p) ? `<a class="btn sm" href="https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}${p.gid ? '&query_place_id=' + encodeURIComponent(p.gid) : ''}" target="_blank" rel="noopener">길찾기</a>` : ''}</div></div>`;
  if (S.detx) detPhoto(t, p);
  if (useGoogle()) { const q = $('.dth [data-ph]', el); placePhoto(t, p).then(r => { if (!r || !q || !q.isConnected) return; const im = new Image(); im.onload = () => { q.style.backgroundImage = `url("${r.url}")`; q.classList.add('ph'); }; im.src = r.url; if (r.by) q.title = `사진: ${r.by} · Google`; }); }
}

/* plan tab */
function tPlan(t) {
  const nd = nDays(t), q = S.sq.trim().toLowerCase(); const sps = t.places.filter(p => !q || [p.name, p.addr, p.cat].join(' ').toLowerCase().includes(q));
  if (S.addDay > nd) S.addDay = 1; if (S.rday > nd) S.rday = 1;
  $('#tbody').innerHTML = dayChips(t, false) + `<div class="plan-top"><span>${coarse ? '카드 왼쪽 손잡이를 꾹 눌러 끌면 순서와 날짜가 바뀌고, 화면 아래에 놓으면 일정에서 빠져요.' : '장소를 DAY로 끌어놓으면 담기고, 일정 카드를 ‘저장한 장소’로 끌어놓으면 빠져요. 시간과 제목은 바로 고쳐 쓸 수 있어요.'}</span><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost" data-a="addDayCol">${ic('plus')}하루 늘리기</button><button class="btn" data-a="addMemo">${ic('plus')}메모 일정 추가</button></div></div><div class="board"><aside class="saved" aria-label="저장한 장소"><h3>저장한 장소 <small>${t.places.length}</small><button class="ib" data-a="addPlace" aria-label="새 장소 담기">${ic('plus')}</button></h3><div class="srch">${ic('search')}<input id="sq" placeholder="장소 검색" value="${h(S.sq)}" aria-label="일정에 담을 장소 검색"></div><label class="row" style="font-size:13px">+ 버튼으로 담을 날짜<select id="addDay" style="width:auto">${Array.from({ length: nd }, (_, i) => `<option value="${i + 1}" ${S.addDay == i + 1 ? 'selected' : ''}>DAY ${i + 1}</option>`).join('')}</select></label><div class="sl" id="savedList">${sps.map(p => `<div class="sp" data-place="${h(p.id)}"><span class="dth">${thumb(p)}</span><div><span class="c">${h(p.cat)}</span>${(ds => ds.length ? `<span class="spd">DAY ${ds.join('·')}</span>` : '')(daysOf(t, p.id))}<b>${h(p.name)}</b>${plInfo(p, dayDate(t, S.addDay)) || (p.memo ? '' : `<small>${has(p) ? h(p.addr || (p.approx ? '대략 위치' : '위치 있음')) : '위치 미지정'}</small>`)}${p.memo ? `<small>${h(p.memo)}</small>` : ''}</div><button class="ib" data-a="addToDay" data-id="${h(p.id)}" aria-label="${h(p.name)} DAY ${S.addDay}에 담기">${ic('plus')}</button></div>`).join('') || '<p class="hint">장소 지도 탭에서 장소를 먼저 담아주세요.</p>'}</div>${t._ro ? '' : `<div class="plout" id="plOut" aria-hidden="true"><span>${ic('x')}<b>여기에 놓으면 일정에서 빠져요</b><small>저장한 장소와 예약은 그대로 남아요</small></span></div>`}</aside><div class="cols" id="cols">${Array.from({ length: nd }, (_, i) => col(t, i + 1)).join('')}</div></div>` + routeBox(t);
  if (typeof S.day === 'number') { const c = $(`.dcol[data-day="${S.day}"]`); c && c.scrollIntoView({ block: 'nearest', inline: 'start', behavior: reduced() ? 'auto' : 'smooth' }); }
  loadThumbs(t, $('.board')); sortables(t); rmap(t); tkStamp();
}
function col(t, d) {
  const items = t.plan.filter(x => x.day === d), nd = nDays(t), dt = dayDate(t, d);
  return `<section class="dcol" style="--i:${d - 1}" data-day="${d}" aria-label="DAY ${d} 일정"><header><div><h3 class="px">DAY ${d}</h3><small>${dt ? md(dt) + ' (' + WD[dt.getDay()] + ')' : ''} · ${items.length}개 일정</small></div><div class="dh"><button class="btn sm ghost" data-a="rday" data-k="${d}" aria-pressed="${S.rday === d}">${ic('route')}동선</button>${dayLine(t, d).length > 2 ? `<button class="ib" data-a="optDay" data-k="${d}" aria-label="DAY ${d} 동선 자동 정리" title="동선 자동 정리">${ic('sparkle')}</button>` : ''}</div></header><div class="dlist" data-day="${d}">${items.map((x, i) => { const p = x.place && pById(t, x.place); return `<article class="pc" data-id="${h(x.id)}"><div class="h"><span class="grip" aria-hidden="true">${ic('grip')}</span><span class="k">${i + 1}</span><input class="time" data-f="time" data-id="${h(x.id)}" value="${h(x.time)}" placeholder="시간" aria-label="시간"><button class="ib" data-a="editPlan" data-id="${h(x.id)}" aria-label="${h(x.title)} 자세히 수정">${ic('edit')}</button></div><input class="title" data-f="title" data-id="${h(x.id)}" value="${h(x.title || p?.name || '')}" placeholder="할 일" aria-label="할 일">${p ? `<div class="pcp"><span class="dth">${thumb(p)}</span><div><span class="c">${h(p.cat)}</span>${(x.title || p.name).trim() !== p.name.trim() ? `<b>${h(p.name)}</b>` : ''}${plInfo(p, dt, 1)}${p.memo && p.memo !== x.memo ? `<small class="pm">${h(p.memo)}</small>` : ''}</div></div>` : ''}${hrsWarn(t, x, p)}${x.memo ? `<p class="m">${h(x.memo)}</p>` : ''}${x.bk ? `<button class="bklink" data-a="tab" data-k="book">${ic('ticket', 'i', 'width:13px;height:13px')}${x.bkAdopt ? '예약과 연결됨' : '예약에서 자동으로 담김'}</button>` : ''}<div class="ctl"><button class="ib" data-a="up" data-id="${h(x.id)}" ${i === 0 ? 'disabled' : ''} aria-label="위로">${ic('up')}</button><button class="ib" data-a="down" data-id="${h(x.id)}" ${i === items.length - 1 ? 'disabled' : ''} aria-label="아래로">${ic('down')}</button><select data-f="mvday" data-id="${h(x.id)}" aria-label="날짜 이동">${Array.from({ length: nd }, (_, k) => `<option value="${k + 1}" ${k + 1 === d ? 'selected' : ''}>DAY ${k + 1}</option>`).join('')}</select></div></article>`; }).join('')}</div><div class="dadd">여기에 끌어놓으면 이 날에 담겨요<button class="btn sm ghost" data-a="addMemo" data-k="${d}">${ic('plus')}일정 추가</button></div></section>`;
}
function sortables(t) {
  if (!window.Sortable || t._ro) return;
  let moveOut = false;
  const common = { animation: reduced() ? 0 : 260, easing: 'cubic-bezier(.34,1.56,.64,1)', ghostClass: 'ghost-card', chosenClass: 'chosen-card', delayOnTouchOnly: true, delay: 140, scrollSensitivity: 80, bubbleScroll: true, forceFallback: true, fallbackOnBody: true, fallbackTolerance: 5, fallbackClass: 'drag-ghost', onStart: () => { const a = document.activeElement; a && a !== document.body && a.blur(); getSelection()?.removeAllRanges(); $('#toast').classList.remove('show'); document.body.classList.add('plmove'); if (moveOut) document.body.classList.add('plout-on'); } };
  $$('body>.plout').forEach(x => x.remove()); const out = $('#plOut'); if (out && matchMedia('(max-width:900px)').matches) document.body.append(out); /* 좁은 화면은 화면 아래에 고정 */
  $$('.dlist').forEach(el => Sortable.create(el, { ...common, group: { name: 'plan', pull: true, put: true }, ...(coarse ? { handle: '.grip' } : { filter: e => { const x = e.target.closest('input,select,button,a'); return !!x && (x.tagName !== 'INPUT' || x === document.activeElement); }, preventOnFilter: false }), onChoose: () => { moveOut = true; }, onEnd: e => { document.body.classList.remove('plmove', 'plout-on'); e.to === out ? planOut(t, e.item.dataset.id) : syncDOM(t); }, onAdd: () => syncDOM(t) }));
  if (out) Sortable.create(out, { ...common, animation: 0, sort: false, draggable: '.pc', group: { name: 'plan', pull: true, put: (to, from) => from.el.classList.contains('dlist') } });
  const sl = $('#savedList'); if (sl) Sortable.create(sl, { ...common, group: { name: 'plan', pull: 'clone', put: false }, sort: false, filter: '.ib', preventOnFilter: false, onChoose: () => { moveOut = false; }, onEnd: () => document.body.classList.remove('plmove', 'plout-on') });
}
function syncDOM(t) {
  const next = [];
  $$('.dlist').forEach(l => { const d = +l.dataset.day; [...l.children].forEach(c => { if (c.dataset.id) { const x = t.plan.find(y => y.id === c.dataset.id); if (x) { x.day = d; next.push(x); } } else if (c.dataset.place) { const p = pById(t, c.dataset.place); if (p) { next.push({ id: uid(), day: d, time: '', title: p.name, place: p.id, memo: '' }); toast(`DAY ${d}에 ${eul(p.name)} 담았어요`); } } }); });
  t.plan.forEach(x => { if (!next.includes(x)) next.push(x); });
  t.plan = next; save(t); setTimeout(() => rePlan(t), 60);
}
/* 다시 그려도 보던 날짜와 목록 위치는 그대로 */
function rePlan(t) { if (S.tab !== 'plan' || T() !== t) return; const a = $('#cols')?.scrollLeft, b = $('#savedList')?.scrollTop; tPlan(t); if ($('#cols')) $('#cols').scrollLeft = a || 0; if ($('#savedList')) $('#savedList').scrollTop = b || 0; }
/* 일정에서 빼기 (장소와 예약은 그대로) */
function planOut(t, id) {
  const i = t.plan.findIndex(x => x.id === id), x = t.plan[i]; if (!x) { rePlan(t); return; }
  const next = t.plan[i + 1]?.id; t.plan = t.plan.filter(y => y.id !== id); save(t); rePlan(t);
  toast(`DAY ${x.day}에서 ${eul(x.title || '일정')} 뺐어요`, () => { const c = S.trips[t.id]; if (!c || c.plan.some(y => y.id === id)) return; const k = c.plan.findIndex(y => y.id === next); c.plan.splice(k < 0 ? c.plan.length : k, 0, x); save(c); rePlan(c); toast('다시 넣었어요'); });
}
function routeBox(t) {
  const d = S.rday, line = dayLine(t, d), rk = t.id + '|' + d + '|' + S.mode + '|' + line.map(x => x.p.id).join(','), road = S.road[rk];
  let tot = 0, totm = 0;
  const legs = line.map((x, i) => {
    if (!i) return `<li data-x="${h(x.x.id)}" style="--i:0"><i>1</i><b>${h(x.p.name)}</b><span>${h(x.x.time || '')}</span></li>`;
    let dist, min; if (road && road.legs[i - 1]) { dist = road.legs[i - 1].distance / 1000; min = Math.max(1, Math.round(road.legs[i - 1].duration / 60)); } else { const e = est(km([line[i - 1].p.lat, line[i - 1].p.lng], [x.p.lat, x.p.lng]), S.mode); dist = e.road; min = e.min; }
    tot += dist; totm += min; return `<li data-x="${h(x.x.id)}" style="--i:${i}"><i>${i + 1}</i><b>${h(x.p.name)}</b><span>${dist.toFixed(1)}km · ${fmin(min)}</span></li>`;
  });
  const miss = [...new Map(t.plan.filter(x => x.day === d && x.place && !has(pById(t, x.place))).map(x => [x.place, pById(t, x.place)])).values()].filter(Boolean);
  return `<div class="route-wrap"><section class="rbox" aria-label="하루 동선"><h3>DAY ${d} 동선<div class="seg"><button data-a="mode" data-k="car" aria-pressed="${S.mode === 'car'}">${ic('car')}차량</button><button data-a="mode" data-k="walk" aria-pressed="${S.mode === 'walk'}">${ic('walk')}도보</button></div></h3><div class="lmap" id="rmap"></div>${line.length > 1 ? `<div class="tot"><div><b data-count="${tot.toFixed(1)}" data-dec="1">0</b><span class="muted">${road ? '실제 도로 이동거리' : '예상 이동거리'} (km)</span></div><div><b>${fmin(totm)}</b><span class="muted">${road ? '실제 도로 이동시간' : '예상 이동시간'}</span></div>${road ? '' : `<button class="btn sm pri" data-a="roadCalc" style="align-self:center">${ic('route')}실제 도로로 계산</button>`}</div>` : ''}${line.length > 2 ? `<div class="optbar"><button class="btn sm" data-a="optDay" data-k="${d}">${ic('sparkle')}동선 자동 정리</button>${S.undo && S.undo.tid === t.id && S.undo.d === d ? `<button class="btn sm ghost" data-a="undoOpt">되돌리기</button>` : ''}<span class="hint">가까운 순서로 다시 짜서 이동 거리를 줄여요</span></div>` : ''}<p class="hint">${road ? `OSRM 길찾기 기준 실제 도로 경로예요 (${S.mode === 'car' ? '자동차' : '도보'}).` : '여행지 밖(출국 공항 등)은 빼고 직선거리에 도로 굴곡을 더해 어림한 값이에요.'}</p>${line.length ? `<ol class="legs">${legs.join('')}</ol>` : '<p class="muted">위치가 있는 장소를 하루 일정에 2곳 이상 담으면 동선을 볼 수 있어요.</p>'}${miss.length ? `<div class="miss"><strong>위치 미지정 ${miss.length}곳은 계산에서 빠져요.</strong>${miss.map(p => `<button class="btn sm ghost" data-a="pick" data-id="${h(p.id)}">${h(p.name)} · 위치 지정</button>`).join('')}</div>` : ''}</section><aside class="rbox"><h3>예약 정보</h3><p class="hint" style="margin:0">항공·숙소·교통 메모를 함께 적어두세요.</p><textarea id="booking" placeholder="예약 번호, 체크인 시간, 이동 메모" style="min-height:340px">${h(t.booking)}</textarea></aside></div>`;
}
function rmap(t) {
  const line = dayLine(t, S.rday), day = S.rday;
  mkMap($('#rmap'), 'r', center(t), 10).then(m => {
    if (!m) return; const pts = line.map(x => [x.p.lat, x.p.lng]);
    line.forEach((x, i) => m.pin(pts[i], i + 1, x.p.cat === '숙소' ? 'stay' : '', i, { id: x.p.id, x: x.x.id, title: x.p.name, onClick: () => { tipHide(); PT.mute = Date.now() + 450; m.show(pts[i], freeBox('rmap')); setTimeout(() => { const e = $(`#rmap .pin[data-x="${CSS.escape(x.x.id)}"]`); e && tipShow(e, true); }, 420); } }));
    const road = S.road[t.id + '|' + day + '|' + S.mode + '|' + line.map(x => x.p.id).join(',')];
    if (road) { const g = road.geometry.coordinates.map(c => [c[1], c[0]]); m.line(g, day, true); m.jet(g.filter((_, i) => i % Math.max(1, Math.floor(g.length / 300)) === 0)); }
    else if (pts.length > 1) { m.line(pts, day); m.jet(pts); }
    const rf = () => m.fit(pts, center(t), 10); rf(); m.refresh(rf);
  });
}

/* note tab */
function tNote(t) {
  const nd = nDays(t);
  $('#tbody').innerHTML = `<div class="two"><section class="paper"><span class="hint">DEAR, MY JOURNEY</span><h2>여행 노트</h2><textarea id="note" class="lined" placeholder="이 여행의 시작, 잊지 못할 풍경, 다음에 다시 가고 싶은 곳…" aria-label="여행 노트">${h(t.note)}</textarea><h2 style="margin-top:10px">하루하루의 기록</h2><div class="diary">${Array.from({ length: nd }, (_, i) => { const d = i + 1, dt = dayDate(t, d), titles = t.plan.filter(x => x.day === d).map(x => x.title).filter(Boolean); return `<details ${t.diary[d] ? 'open' : ''}><summary>DAY ${d}${dt ? ` · ${md(dt)} (${WD[dt.getDay()]})` : ''}<small>${t.diary[d] ? '기록 있음' : titles.length ? h(titles.slice(0, 2).join(', ')) + (titles.length > 2 ? ' 외' : '') : ''}</small></summary><textarea data-f="diary" data-k="${d}" placeholder="이날의 장면, 맛, 대화를 적어보세요" aria-label="DAY ${d} 기록">${h(t.diary[d] || '')}</textarea></details>`; }).join('')}</div><span class="hint">${t._c ? '쓰는 대로 자동 저장되고, 함께하는 사람에게도 보여요.' : '쓰는 대로 이 브라우저에 자동 저장돼요.'}</span></section><section class="paper"><h2>여행의 장면들</h2><p class="hint" style="margin:0">사진은 이 브라우저에만 담겨요. 다른 기기로 옮길 땐 ‘사진 포함’ 백업을 써주세요.</p><div class="drop" id="pdrop">${ic('photo')}<b>여행 사진을 담아보세요</b><span class="hint">끌어다 놓거나 눌러서 고르기 · 자동으로 가볍게 줄여요</span><button class="btn sm pri" data-a="addPhoto">사진 담기</button></div><div class="photos">${t.photos.map((id, i) => `<figure style="--i:${i}">${t.cover === id ? '<b>대표 사진</b>' : ''}${photoImg(id, '여행 사진')}<div>${t.cover !== id ? `<button class="ib" data-a="cover" data-id="${h(id)}" aria-label="대표 사진으로">★</button>` : ''}<button class="ib" data-a="rmPhoto" data-id="${h(id)}" aria-label="사진 빼기">${ic('x')}</button></div></figure>`).join('')}</div></section></div>`;
  const dz = $('#pdrop'); ['dragenter', 'dragover'].forEach(e => dz.addEventListener(e, ev => { ev.preventDefault(); dz.classList.add('over'); })); ['dragleave', 'drop'].forEach(e => dz.addEventListener(e, () => dz.classList.remove('over')));
  dz.addEventListener('drop', e => { e.preventDefault(); upload([...e.dataTransfer.files]); });
}
async function upload(files) {
  const t = T(); if (!t) return; files = files.filter(f => /^image\//.test(f.type)); if (!files.length) return;
  toast(`사진 ${files.length}장을 담는 중…`); let ok = 0;
  for (const f of files) { try { const b = await shrink(f), id = 'ph_' + uid(); await idb.put(id, b); t.photos.push(id); if (!t.cover) t.cover = id; ok++; } catch (e) { } }
  if (ok) { save(t); toast(`사진 ${ok}장을 담았어요`); if (S.tab === 'note') tNote(t); hydrate(); confetti(innerWidth / 2, innerHeight / 2, 40); } else toast('사진을 담지 못했어요');
}

/* budget tab: 예산 · 환율 · 정산 */
function tBudget(t) {
  const b = t.budget; if (!b.cur) b.cur = guessCur(t);
  const lc = b.cur, ppl = t.people;
  if (lc !== 'KRW' && S.fx === undefined) { S.fx = null; fxRates().then(fx => { S.fx = fx || false; const a = document.activeElement; if (S.view === 'trip' && S.tab === 'budget' && T() && !(a && a.closest && a.closest('#expForm'))) { tBudget(T()); motion.after(); } }); }
  const rate = krwPer(lc, t), spent = b.items.reduce((a, x) => a + (+x.amount || 0), 0), pct = b.total ? Math.min(100, spent / b.total * 100) : 0, by = {};
  b.items.forEach(x => by[x.cat] = (by[x.cat] || 0) + (+x.amount || 0)); const mx = Math.max(1, ...Object.values(by));
  const curOpt = S.lastCur === 'KRW' ? 'KRW' : lc, man = b.fx && b.fx[lc];
  const fxBox = lc === 'KRW' ? '<span class="hint">원화로 기록해요. 해외 여행이면 현지 통화를 골라주세요. 지출을 현지 통화로 적으면 원화로 바꿔 계산해요.</span>'
    : `<div class="fxr">${rate ? `<b>${rateTxt(lc, rate)}</b><span class="hint">${man ? '직접 정한 환율' : S.fx && S.fx.date ? h(S.fx.date) + ' 기준' : ''}</span>` : `<span class="muted">${S.fx === null ? '환율 불러오는 중…' : '환율을 불러오지 못했어요'}</span>`}<span class="fxa"><button class="btn sm ghost" data-a="fxManual">${man ? '환율 고치기' : '직접 정하기'}</button>${man ? '<button class="btn sm ghost" data-a="fxAuto">자동 환율로</button>' : ''}</span></div>${rate ? `<div class="conv"><label><span>${lc}</span><input id="cvA" type="number" inputmode="decimal" step="any" min="0" placeholder="${lc === 'VND' || lc === 'IDR' ? '100000' : lc === 'JPY' ? '1000' : '10'}"></label><span class="sw">${ic('swap')}</span><label><span>KRW (원)</span><input id="cvB" type="number" inputmode="decimal" step="any" min="0" placeholder="10000"></label></div>` : ''}`;
  $('#tbody').innerHTML = `<div class="budget"><div class="bcol"><section class="paper"><span class="hint">OUR TRAVEL BUDGET</span><h2>여행 예산</h2><label style="display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:600">전체 예산 (원)<input id="btotal" inputmode="numeric" type="number" min="0" step="1000" value="${b.total || ''}" placeholder="예: 800000"></label><div><span class="muted" style="font-size:14px">기록한 지출</span><div class="big" style="font-size:38px;margin:4px 0"><span data-count="${spent}">0</span>원</div><span class="muted" style="font-size:14px" id="bleft">${b.total ? (spent > b.total ? `예산보다 ${won(spent - b.total)} 더 썼어요` : `남은 예산 ${won(b.total - spent)}`) : '예산을 정해 지출을 관리해보세요'}${ppl.length > 1 && spent ? ` · 1인당 ${won(Math.round(spent / ppl.length))}` : ''}</span></div>${b.total ? `<div class="meter ${spent > b.total ? 'over' : ''}"><i data-w="${pct}"></i></div>` : ''}${Object.keys(by).length ? `<div class="bars">${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div><span>${h(k)}</span><i data-w="${v / mx * 100}"></i><b>${won(v)}</b></div>`).join('')}</div>` : ''}</section>
  <section class="paper fx"><div class="fxh"><b>${ic('coins')}현지 통화 · 환율</b><select id="bcur" aria-label="현지 통화">${Object.entries(CURS).map(([k, n]) => `<option value="${k}" ${k === lc ? 'selected' : ''}>${k} · ${n}</option>`).join('')}</select></div>${fxBox}</section>
  ${settleBox(t)}</div>
  <section class="paper"><h2>지출 내역 <small class="muted" style="font-size:15px">${b.items.length}</small></h2><form class="expf" id="expForm"><input id="eLabel" placeholder="항목 (예: 흑돼지 점심)" required aria-label="지출 항목"><div class="amt"><input id="eAmt" type="number" inputmode="decimal" min="0" step="any" placeholder="금액" required aria-label="금액"><select id="eCur" aria-label="통화"><option value="${lc}" ${curOpt === lc ? 'selected' : ''}>${lc}</option>${lc !== 'KRW' ? `<option value="KRW" ${curOpt === 'KRW' ? 'selected' : ''}>KRW</option>` : ''}</select></div><select id="eCat" aria-label="분류">${BCATS.map(c => `<option ${(S.lastCat || '식비') === c ? 'selected' : ''}>${c}</option>`).join('')}</select>${ppl.length > 1 ? `<div class="split"><span class="hint">나눌 사람</span>${ppl.map(p => `<button type="button" class="chip" data-a="splitTg" data-p="${h(p)}" aria-pressed="true">${h(p)}</button>`).join('')}</div>` : ''}${ppl.length ? `<select id="ePayer" aria-label="결제한 사람"><option value="">결제한 사람</option>${ppl.map(p => `<option value="${h(p)}" ${S.lastPayer === p ? 'selected' : ''}>${h(p)} 결제</option>`).join('')}</select>` : ''}<button class="btn pri" type="submit">${ic('plus')}추가</button></form><div class="exp">${b.items.slice().reverse().map(x => `<div class="e"><div><b style="font-weight:600">${h(x.label)}</b><small>${h(x.cat)}${x.date ? ' · ' + h(x.date) : ''}${x.payer ? ' · ' + h(x.payer) + ' 결제' : ''}${x.split && x.split.length && x.split.length < ppl.length ? ' · ' + h(x.split.join('·')) + ' 나눔' : ''}</small></div><div class="amtc"><b>${won(x.amount)}</b>${x.cur && x.cur !== 'KRW' ? `<small>${fmtC(x.orig, x.cur)}</small>` : ''}</div><button class="ib" data-a="rmExp" data-id="${h(x.id)}" aria-label="지출 삭제">${ic('x')}</button></div>`).join('') || `<div class="empty" style="margin-top:12px"><b>아직 기록한 지출이 없어요</b><p style="margin:0">항공권부터 커피 한 잔까지 차곡차곡 기록해보세요. 현지 통화로 적어도 원화로 바꿔드려요.</p></div>`}</div></section></div>`;
  requestAnimationFrame(() => requestAnimationFrame(() => $$('[data-w]').forEach(e => e.style.width = e.dataset.w + '%')));
}

/* pack tab */
const PACK_TEMPLATE = [['공동 준비물', ['보조배터리', '충전기', '상비약', '우산']], ['출발 전 할 일', ['항공권 예매', '숙소 예약', '출발 전날 날씨 확인']]];
const PACK_ME = ['여권', '지갑·카드', '휴대폰 충전기', '속옷·양말', '세면도구', '잠옷', '개인 약'];
/* 누구 준비물인지: 정해둔 사람, 없으면 묶음 이름이 ‘민경 …’처럼 시작하는지로 */
const pkWho = (t, x) => x.who != null ? x.who : t.people.find(n => x.group === n || String(x.group || '').startsWith(n + ' ')) || '';
const pkOwners = t => ['', ...new Set([...t.people, ...t.pack.map(x => pkWho(t, x)).filter(Boolean)])];
const pkName = w => w || '공동', pkDef = w => w ? '개인 준비물' : '공동 준비물';
function tPack(t) {
  if (S.packm === 'shop' && !t._ro) { tShop(t); return; }
  const own = pkOwners(t), V = own.includes(S.packw) ? S.packw : 'all', of = w => t.pack.filter(x => pkWho(t, x) === w), cnt = l => `${l.filter(x => x.done).length}/${l.length}`, multi = own.length > 1 && !t._ro, tgt = S.packt != null && (own.includes(S.packt) || S.packt === '*') ? S.packt : V === 'all' ? '' : V;
  const gname = tgt === '*' ? pkDef('x') : (S.packg && S.packg[tgt]) || (of(tgt)[0] || {}).group || pkDef(tgt);
  const card = (w, g, i) => { const all = of(w).filter(x => x.group === g), dn = all.filter(x => x.done).length; return `<section class="grp ${dn === all.length ? 'full' : ''}" style="--i:${i}"><h3>${ic('bag')}${h(w && g.startsWith(w + ' ') ? g.slice(w.length + 1) : g)} <small class="muted" data-pc style="margin-left:auto;font-size:13px;font-weight:400">${dn}/${all.length}</small></h3>${all.map(x => `<div class="ck ${x.done ? 'done' : ''}"><label><input type="checkbox" data-f="ck" data-id="${h(x.id)}" ${x.done ? 'checked' : ''}><span>${h(x.text)}</span></label><button class="x" data-a="editPack" data-id="${h(x.id)}" aria-label="${h(x.text)} 고치기">${ic('edit')}</button><button class="x" data-a="rmPack" data-id="${h(x.id)}" aria-label="${h(x.text)} 삭제">${ic('x')}</button></div>`).join('')}</section>`; };
  const list = (w, i0) => { const gs = [...new Set(of(w).map(x => x.group))]; return gs.length ? `<div class="groups">${gs.map((g, i) => card(w, g, i0 + i)).join('')}</div>` : `<div class="empty pkem">${w ? `${h(w)}님 준비물이 아직 없어요.` : '공동 준비물이 아직 없어요.'}${t._ro ? '' : `<button class="btn ghost" data-a="packTemplate" data-k="${h(w)}">${ic('sparkle')}기본 준비물 넣기</button>`}</div>`; };
  const seen = V === 'all' ? t.pack : of(V), done = seen.filter(x => x.done).length;
  $('#tbody').innerHTML = shopSeg(t) + `<div class="packh"><div><h2>${V === 'all' ? '여행 준비물' : V ? h(V) + ' 준비물' : '공동 준비물'}</h2><span class="muted" style="font-size:14px"><span id="pkN">${done}</span> / ${seen.length}개 준비 완료</span></div>${multi ? `<div class="pkv" role="group" aria-label="누구 준비물">${[['all', '전체', t.pack], ...own.map(w => [w, pkName(w), of(w)])].map(([k, l, xs]) => `<button class="chip" data-a="packWho" data-k="${h(k)}" aria-pressed="${V === k}">${h(l)} <small>${cnt(xs)}</small></button>`).join('')}</div>` : ''}</div>
  <div class="meter" style="margin-bottom:14px"><i data-w="${seen.length ? done / seen.length * 100 : 0}"></i></div>
  <form class="pkf${multi ? '' : ' one'}" id="packForm">${multi ? `<select id="kWho" aria-label="누구 준비물">${own.map(w => `<option value="${h(w)}" ${tgt === w ? 'selected' : ''}>${h(pkName(w))}</option>`).join('')}<option value="*" ${tgt === '*' ? 'selected' : ''}>각자 하나씩</option></select>` : ''}<input id="kGroup" list="kGroups" placeholder="묶음" aria-label="묶음" value="${h(gname)}"><datalist id="kGroups">${[...new Set(t.pack.map(x => x.group))].map(g => `<option value="${h(g)}">`).join('')}</datalist><input id="kText" placeholder="준비물" required aria-label="준비물" maxlength="60"><button class="btn pri" type="submit">${ic('plus')}추가</button></form>
  ${V === 'all' && multi ? own.map((w, i) => `<section class="pko" data-w1="${h(w)}"><h3><span class="shi p">${h(pkName(w).slice(0, 2))}</span>${h(pkName(w))}${w ? '' : ' 준비물'} <small class="muted" data-po>${cnt(of(w))}</small></h3>${list(w, i * 2)}</section>`).join('') : V === 'all' ? list('', 0) : list(V, 0)}`;
  const kw = $('#kWho'); if (kw) kw.onchange = () => { S.packt = kw.value; const w = kw.value; $('#kGroup').value = w === '*' ? pkDef('x') : (S.packg && S.packg[w]) || (of(w)[0] || {}).group || pkDef(w); };
  requestAnimationFrame(() => requestAnimationFrame(() => $$('[data-w]').forEach(e => e.style.width = e.dataset.w + '%')));
}
/* 체크할 때는 숫자만 바꿔요 */
function pkCount(t) {
  $$('#tbody .grp,#tbody .pko').forEach(g => { const c = $$('input[data-f=ck]', g), n = c.filter(x => x.checked).length, e = $(g.matches('.grp') ? '[data-pc]' : '[data-po]', g); if (e) e.textContent = `${n}/${c.length}`; if (g.matches('.grp')) g.classList.toggle('full', n === c.length); });
  const c = $$('#tbody input[data-f=ck]'), n = c.filter(x => x.checked).length; $('#pkN').textContent = n; $('#tbody .meter i').style.width = (c.length ? n / c.length * 100 : 0) + '%';
  $$('.pkv [data-k]').forEach(b => { const k = b.dataset.k, l = t.pack.filter(x => k === 'all' || pkWho(t, x) === k); $('small', b).textContent = `${l.filter(x => x.done).length}/${l.length}`; });
  const sg = $('.shseg [data-k=pack] small'); if (sg) sg.textContent = `${t.pack.filter(x => x.done).length}/${t.pack.length}`; return n === c.length;
}
function packForm2(t, x) {
  const w = pkWho(t, x), own = pkOwners(t); modal(`<h2>준비물 고치기<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2><form id="pkF"><label>준비물<input id="pkT" value="${h(x.text)}" required maxlength="60"></label><div class="g2"><label>누구 것<select id="pkW">${own.map(o => `<option value="${h(o)}" ${o === w ? 'selected' : ''}>${h(pkName(o))}</option>`).join('')}</select></label><label>묶음<input id="pkG" list="pkGl" value="${h(x.group)}"><datalist id="pkGl">${[...new Set(t.pack.map(y => y.group))].map(g => `<option value="${h(g)}">`).join('')}</datalist></label></div><div class="foot2"><button type="button" class="btn ghost" data-a="mclose">취소</button><button class="btn pri" type="submit">저장</button></div></form>`);
  const id = x.id; $('#pkW').onchange = e => { const g = $('#pkG'); if (Object.values(own).some(o => g.value === pkDef(o)) || !g.value) g.value = pkDef(e.target.value); };
  $('#pkF').onsubmit = e => { e.preventDefault(); const q = T(), y = q.pack.find(z => z.id === id); if (y) { y.text = $('#pkT').value.trim() || y.text; y.who = $('#pkW').value; y.group = $('#pkG').value.trim() || pkDef(y.who); save(q); } close(); tPack(q); };
}

/* ── modals ── */
function modal(html) { $('#modal').innerHTML = `<div class="modal" data-a="mclose"><div class="mbox" role="dialog" aria-modal="true">${html}</div></div>`; setTimeout(() => { const f = $('#modal [autofocus]') || $('#modal input,#modal select,#modal textarea'); f && !coarse && f.focus(); }, 60); }
function close() { const m = $('#modal .modal'); if (!m) return; setTimeout(() => { if (pendR && !$('#modal').innerHTML) softRender(); }, 260); if (reduced()) { $('#modal').innerHTML = ''; return; } m.classList.add('out'); setTimeout(() => { if (m.isConnected) $('#modal').innerHTML = ''; }, 190); }
function ask(msg, ok, label) { modal(`<h2>${h(msg)}</h2><div class="foot2"><button class="btn ghost" data-a="mclose">취소</button><button class="btn pri" id="okBtn">${h(label || '확인')}</button></div>`); $('#okBtn').onclick = () => { close(); ok(); }; }
let tt; function toast(m, undo) { const el = $('#toast'); el.textContent = m; el.classList.toggle('act', !!undo); if (undo) { const b = document.createElement('button'); b.type = 'button'; b.textContent = '되돌리기'; b.onclick = () => { el.classList.remove('show'); undo(); }; el.append(b); } el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), undo ? 7000 : 2600); }

function tripForm(t) {
  const isNew = !t; t = t || norm({ emoji: '✈️' });
  modal(`<h2>${isNew ? '새 여행 만들기' : '여행 정보 수정'}<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2><form id="tf"><div class="g2"><label>여행 이름<input id="f_name" required value="${h(isNew ? '' : t.name)}" placeholder="예: 오사카" autofocus></label><label><span>영문 이름 <span class="hint">카드에 크게 보여요</span></span><input id="f_en" value="${h(t.en)}" placeholder="OSAKA"></label></div><label>이모지<div class="emojis" id="emojis">${EMOJIS.map(e => `<button type="button" data-e="${e}" aria-pressed="${t.emoji === e}">${e}</button>`).join('')}<input id="f_emoji" value="${h(t.emoji)}" maxlength="4" style="width:64px" aria-label="직접 입력"></div></label><label>지역<div class="quick"><input id="f_place" list="cityList" value="${h(t.place)}" placeholder="도시나 지역 이름"><button type="button" class="btn sm" id="placeFind">${ic('search')}지도에서 찾기</button></div><datalist id="cityList">${Object.keys(CITIES).map(c => `<option value="${c}">`).join('')}</datalist><span class="hint" id="placeMsg">${t.center ? '지도 중심이 정해져 있어요.' : '목록의 도시는 바로 지도가 맞춰져요.'}</span></label><div class="g2"><label>출발일<input id="f_start" type="date" value="${h(t.start)}"></label><label>돌아오는 날<input id="f_end" type="date" value="${h(t.end)}"></label></div><label><span>함께하는 사람 <span class="hint">쉼표로 구분</span></span><input id="f_people" value="${h(t.people.join(', '))}" placeholder="민경, 승호"></label><div class="g2"><label>카드 색<select id="f_color">${Object.entries(COLORS).map(([k, v]) => `<option value="${k}" ${t.color === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label><span>참고 링크 <span class="hint">선택</span></span><input id="f_link" type="url" value="${h(t.link)}" placeholder="https://"></label></div><label class="chk"><input type="checkbox" id="f_wish" ${t.wish ? 'checked' : ''}>아직 계획 전, 가고 싶은 곳으로 담기</label>${isNew ? `<label class="chk"><input type="checkbox" id="f_tpl" checked>기본 준비물 목록 넣기</label>` : ''}<div class="foot2">${isNew ? '' : `<button type="button" class="btn ghost del" data-a="delTrip">${t._c && C.user && t._c.owner !== C.user.uid ? '여행에서 나가기' : '여행 삭제'}</button>`}<button type="button" class="btn ghost" data-a="mclose">취소</button><button class="btn pri" type="submit">${isNew ? '서랍 만들기' : '저장'}</button></div></form>`);
  let ctr = t.center;
  $('#emojis').addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (!b) return; $('#f_emoji').value = b.dataset.e; $$('#emojis [data-e]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  $('#placeFind').onclick = async () => { const q = $('#f_place').value.trim(); if (!q) return; const msg = $('#placeMsg'); if (CITIES[q]) { ctr = CITIES[q]; msg.textContent = `‘${q}’ 지도 중심을 맞췄어요.`; return; } msg.textContent = '찾는 중…'; try { const r = await geocode(q); if (!r.length) { msg.textContent = '찾지 못했어요. 다른 이름으로 검색해보세요.'; return; } ctr = [+r[0].lat, +r[0].lon]; msg.textContent = `찾았어요: ${r[0].display_name.slice(0, 60)}`; } catch (e) { msg.textContent = '지금은 검색할 수 없어요. 인터넷 연결을 확인해주세요.'; } };
  $('#tf').onsubmit = e => {
    e.preventDefault(); const v = id => $('#f_' + id).value.trim();
    t.name = v('name') || '새 여행'; t.en = v('en').toUpperCase(); t.emoji = v('emoji') || '✈️'; t.place = v('place'); t.start = v('start'); t.end = v('end') || v('start'); if (t.end && t.start && t.end < t.start) t.end = t.start;
    t.people = v('people').split(/[,·]/).map(s => s.trim()).filter(Boolean); t.color = v('color'); t.link = /^https?:\/\//.test(v('link')) ? v('link') : ''; t.wish = $('#f_wish').checked; t.center = ctr || CITIES[t.place] || t.center;
    if (isNew) { t.id = uid(); t.created = Date.now(); if ($('#f_tpl').checked) PACK_TEMPLATE.forEach(([g, xs]) => xs.forEach(x => t.pack.push({ id: uid(), group: g, text: x, done: false }))); S.trips[t.id] = t; save(t); close(); open(t.id, 'map'); if (C.user && C.db && friends().length) uploadTrip(t).then(() => { render(); toast('함께하는 사람과 바로 공유했어요 ✦'); }).catch(e => console.warn('auto', e)); toast('새 여행 서랍을 만들었어요 ✦'); confetti(innerWidth / 2, innerHeight / 3, 90); }
    else { save(t); close(); render(); }
  };
}
function placeForm(p, q, pre) {
  const t = T(), isNew = !p; p = p || { id: uid(), name: (pre && pre.name) || q || '', cat: (pre && pre.cat) || guessCat(q) || '관광지', memo: '', addr: (pre && pre.addr) || '', lat: pre && pre.lat != null ? +pre.lat.toFixed(6) : null, lng: pre && pre.lng != null ? +pre.lng.toFixed(6) : null, fav: false, visited: false, link: (pre && pre.url) || '' }; S._catTouched = false;
  const inf = { txt0: (p.hours && p.hours.txt || []).join('\n'), per: p.hours && p.hours.per || null, gid: p.gid };
  const nd = nDays(t);
  modal(`<h2>${isNew ? '장소 담기' : '장소 수정'}<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2><form id="pf"><div class="locbox"><b style="font-size:14px">장소 찾기 <span class="hint" id="locState">${pre && pre.lat != null ? `✓ ${h(pre.src)} 링크에서 위치를 가져왔어요` : has(p) ? (p.approx ? '대략 위치' : '위치 있음') : '위치 미지정'}</span></b><div class="quick"><input id="g_q" value="${h(q || p.name)}" placeholder="이름, 주소 또는 지도 링크" aria-label="장소 검색 또는 지도 링크"><button type="button" class="btn sm pri" id="geoBtn">${ic('search')}검색</button></div><div class="results" id="geoRes"></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn sm" data-a="pickFromForm">${ic('target')}지도에서 직접 찍기</button><span class="hint" style="align-self:center">작은 가게는 검색에 없을 수 있어요. 지도에서 찍어주세요.</span></div><input type="hidden" id="p_lat" value="${has(p) ? p.lat : ''}"><input type="hidden" id="p_lng" value="${has(p) ? p.lng : ''}"></div><div class="g2"><label>장소 이름<input id="p_name" required value="${h(p.name)}"></label><label>분류<select id="p_cat">${CATS.map(c => `<option ${p.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label></div><label>메모<textarea id="p_memo" style="min-height:90px" placeholder="추천 메뉴, 예약 여부, 꼭 해볼 것…">${h(p.memo)}</textarea></label><label>주소<input id="p_addr" value="${h(p.addr)}" placeholder="주소나 지역"></label><div class="infobox"><div class="ibh"><b>영업 정보</b><span class="hint" id="infoState">${p.hours ? '✓ 영업시간 있음' : useGoogle() ? '검색 결과를 고르면 자동으로 채워져요' : ''}</span>${useGoogle() ? `<button type="button" class="btn sm" id="infoBtn">${ic('sparkle')}구글에서 불러오기</button>` : ''}</div><label><span>영업시간 <span class="hint">평소 영업시간 기준 · 요일마다 한 줄 · 직접 고쳐도 돼요</span></span><textarea id="p_hours" rows="4" placeholder="월요일: 오전 11:00~오후 9:00">${h((p.hours && p.hours.txt || []).join('\n'))}</textarea></label><label>전화<input id="p_phone" value="${h(p.phone || '')}" placeholder="064-000-0000" inputmode="tel"></label></div><label><span>지도 링크 <span class="hint">선택 · 구글·네이버·카카오 지도</span></span><input id="p_link" type="url" value="${h(p.link || '')}" placeholder="https://"></label>${isNew ? `<label>일정에 바로 담기<select id="p_day"><option value="">나중에 정할게요</option>${Array.from({ length: nd }, (_, i) => `<option value="${i + 1}" ${typeof S.day === 'number' && S.day === i + 1 ? 'selected' : ''}>DAY ${i + 1}</option>`).join('')}</select></label>` : ''}<div class="g2"><label class="chk"><input type="checkbox" id="p_fav" ${p.fav ? 'checked' : ''}>가장 기대되는 곳 ♥</label><label class="chk"><input type="checkbox" id="p_vis" ${p.visited ? 'checked' : ''}>다녀왔어요</label></div><div class="foot2">${isNew ? '' : `<button type="button" class="btn ghost del" data-a="delPlace" data-id="${h(p.id)}">장소 삭제</button>`}<button type="button" class="btn ghost" data-a="mclose">취소</button><button class="btn pri" type="submit">${isNew ? '담기' : '저장'}</button></div></form>`);
  const read = () => {
    p.name = $('#p_name').value.trim() || p.name || '이름 없는 장소'; p.cat = $('#p_cat').value; p.memo = $('#p_memo').value.trim(); p.addr = $('#p_addr').value.trim();
    const la = parseFloat($('#p_lat').value), ln = parseFloat($('#p_lng').value);
    if (isFinite(la) && isFinite(ln)) { if (la !== p.lat || ln !== p.lng) delete p.approx; p.lat = la; p.lng = ln; } else { p.lat = null; p.lng = null; delete p.approx; }
    p.fav = $('#p_fav').checked; p.visited = $('#p_vis').checked; const lk = $('#p_link').value.trim(); if (/^https?:\/\//.test(lk)) p.link = lk; else delete p.link;
    const ht = $('#p_hours').value.trim(); if (ht) p.hours = { txt: ht.split('\n').map(x => x.trim()).filter(Boolean), per: ht === inf.txt0 ? inf.per : null }; else delete p.hours;
    const ph = $('#p_phone').value.trim(); if (ph) p.phone = ph; else delete p.phone;
    if (inf.got) { if (inf.gid && inf.gid !== p.gid) { PL.delete(p.id + '|' + p.name); p.gid = inf.gid; } ['rating', 'nrat', 'web'].forEach(k => { if (inf[k]) p[k] = inf[k]; else delete p[k]; }); if (inf.closed) p.closed = 1; else delete p.closed; delete p.hrsNone; }
    if (isNew && !pById(t, p.id)) { t.places.push(p); const d = +($('#p_day')?.value || 0); if (d) t.plan.splice(t.plan.reduce((a, y, k) => y.day <= d ? k + 1 : a, 0), 0, { id: uid(), day: d, time: '', title: p.name, place: p.id, memo: '' }); }
  };
  $('#pf').onsubmit = e => { e.preventDefault(); read(); save(t); close(); S.sel = p.id; render(); toast(isNew ? `‘${p.name}’을(를) 담았어요` : '저장했어요'); };
  S._formRead = () => { if (!$('#p_name').value.trim()) $('#p_name').value = $('#g_q').value.trim() || '새 장소'; read(); return p; };
  const run = async fb => {
    const qq = $('#g_q').value.trim(), box = $('#geoRes'); if (!qq) return; const sh = parseShare(qq); if (sh) { fillFromShare(sh); return; } box.innerHTML = '<span class="hint">찾는 중…</span>';
    try {
      const r = await geocode(qq, t); if (!r.length && typeof fb === 'string' && fb) { $('#g_q').value = fb; return run(); } if (!r.length) { box.innerHTML = '<span class="hint">결과가 없어요. 주소나 다른 이름으로 찾아보거나 지도에서 찍어주세요.</span>'; return; }
      box.innerHTML = r.map((x, i) => `<button type="button" style="--i:${i}" data-i="${i}" data-g="${h(x.gid || '')}"><b>${h(x.name || x.display_name.split(',')[0])}</b><small>${h(x.display_name)}</small></button>`).join('');
      box.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const x = r[+b.dataset.i]; if (x.gid) setTimeout(() => loadInfo(x.gid, 1)); if (isNew && x.name) $('#p_name').value = x.name; $('#p_lat').value = (+x.lat).toFixed(6); $('#p_lng').value = (+x.lon).toFixed(6); if (!$('#p_name').value.trim()) $('#p_name').value = x.name || x.display_name.split(',')[0]; $('#p_addr').value = x.display_name.split(',').slice(0, 4).join(',').trim(); $('#locState').textContent = '✓ 위치를 정했어요'; box.innerHTML = ''; };
    } catch (e) { box.innerHTML = '<span class="hint">지금은 검색할 수 없어요. 지도에서 직접 찍어주세요.</span>'; }
  };
  const loadInfo = async (gid, pick) => {
    const st = $('#infoState'); if (!st || !useGoogle()) return; st.textContent = '불러오는 중…';
    try {
      if (!gid) gid = await gFindId(t, { name: $('#p_name').value.trim() || $('#g_q').value.trim(), addr: $('#p_addr').value.trim(), lat: parseFloat($('#p_lat').value), lng: parseFloat($('#p_lng').value) });
      if (!gid) { st.textContent = '구글에서 이 장소를 못 찾았어요 · 직접 적어주세요'; return; }
      const x = await gDetails(gid); if (!$('#pf')) return;
      Object.assign(inf, { got: 1, gid, rating: x.rating, nrat: x.nrat, web: x.web, closed: x.closed });
      if (x.hours || pick) { $('#p_hours').value = x.hours ? x.hours.txt.join('\n') : ''; inf.txt0 = $('#p_hours').value; inf.per = x.hours ? x.hours.per : null; }
      if (pick ? true : x.phone && !$('#p_phone').value.trim()) $('#p_phone').value = x.phone || '';
      if (x.addr && !$('#p_addr').value.trim()) $('#p_addr').value = x.addr;
      if (x.gurl && (!$('#p_link').value.trim() || /^https:\/\/maps\.google\.com\/\?cid=/.test($('#p_link').value.trim()))) $('#p_link').value = x.gurl;
      if (x.cat && isNew && !S._catTouched) $('#p_cat').value = x.cat;
      if (x.lat != null && !$('#p_lat').value) { $('#p_lat').value = x.lat.toFixed(6); $('#p_lng').value = x.lng.toFixed(6); $('#locState').textContent = '✓ 위치를 정했어요'; }
      st.textContent = x.closed ? '⚠ 구글에 폐업한 곳으로 나와요' : (x.hours ? '✓ 영업시간을 불러왔어요' : '구글에 영업시간 정보가 없어요') + (x.rating ? ` · ★ ${x.rating.toFixed(1)}` : '');
    } catch (e) { console.warn('info', e); st.textContent = '지금은 불러올 수 없어요 · 직접 적어주세요'; }
  };
  if ($('#infoBtn')) $('#infoBtn').onclick = () => loadInfo(inf.gid && inf.gid === p.gid && !isNew ? inf.gid : null);
  $('#geoBtn').onclick = () => run(); $('#g_q').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); run(); } });
  $('#p_cat').addEventListener('change', () => { S._catTouched = true; });
  if (q) run(pre && pre.addr);
  else if (pre && pre.name && pre.lat != null) loadInfo();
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
    const blob = new Blob([JSON.stringify({ app: 'travel-drawer', version: 2, exported: new Date().toISOString(), trips: ts.map(x => { const o = strip(x); delete o.rk; return o; }), photos }, null, 1)], { type: 'application/json' });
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
      ts.forEach(x => { const t = norm(clone(x)); t.id = /^[A-Za-z0-9_\-.]{1,80}$/.test(t.id || '') && !(S.trips[t.id] && S.trips[t.id]._c) ? t.id : uid(); delete t._c; S.trips[t.id] = t; });
      if (!S.trips[S.cur]) S.cur = list()[0]?.id; save(); go('archive'); render(); toast(`여행 ${ts.length}개를 가져왔어요 ✦`); confetti(innerWidth / 2, innerHeight / 3, 120);
    }, '가져오기');
  };
  r.readAsText(f);
}

/* ── events ── */
function open(id, tab) { S.cur = id; S.day = 'all'; S.sel = null; S.q = ''; S.cat = '전체'; S.pick = null; S.rday = 1; S._vtHero = true; S.tdayPicked = false; save(); const k = tab || (S.view === 'trip' && TABS.some(x => x[0] === S.tab) && S.tab !== 'today' ? S.tab : inTrip(S.trips[id]) ? 'today' : 'map'); if (location.hash === '#' + k) route(); else location.hash = k; scrollTo({ top: 0, behavior: 'instant' }); }
function mv(t, id, dir) { const x = t.plan.find(y => y.id === id), same = t.plan.filter(y => y.day === x.day), i = same.indexOf(x), j = i + dir; if (j < 0 || j >= same.length) return; const a = t.plan.indexOf(x), b = t.plan.indexOf(same[j]); [t.plan[a], t.plan[b]] = [t.plan[b], t.plan[a]]; save(t); tPlan(t); }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, id = b.dataset.id, k = b.dataset.k, t = T();
  if (a === 'mclose') { if (b.classList.contains('modal') && e.target !== b) return; close(); return; }
  if (a === 'open') { const ph = b.querySelector('.ph'); if (ph) ph.style.viewTransitionName = 'trip-hero'; }
  const A = {
    go: () => go(b.dataset.v), newTrip: () => tripForm(null), editTrip: () => tripForm(t), open: () => open(id),
    tab: () => { S.tab = k; go(k); }, ast: () => { S.ast = k; rArchive(); motion.after(); }, ay: () => { S.ay = k; rArchive(); motion.after(); },
    day: () => { S.day = k === 'all' || k === 'none' ? k : +k; if (S.tab === 'plan' && typeof S.day === 'number') S.rday = S.day; render(); },
    cat: () => { S.cat = k; tMap(t); }, sel: () => pickSel(S.sel === id ? null : id, 'list'), desel: () => pickSel(null),
    detMore: () => { S.detx = !S.detx; det(t); const p = pById(t, S.sel); if (has(p) && MAPS.t && MAPS.t.show) MAPS.t.show([p.lat, p.lng], freeBox(), 0); $('.dbar [data-a=detMore]')?.focus({ preventScroll: true }); },
    detGo: () => { const ps = shown(t), i = ps.findIndex(x => x.id === S.sel); if (i < 0) return; const n = ps[(i + +k + ps.length) % ps.length], x = S.detx; pickSel(n.id, 'nav'); if (S.detx !== x) { S.detx = x; det(t); } $(`.dbar [data-k="${k}"]`)?.focus({ preventScroll: true }); }, toggleRoute: () => { S.route = !S.route; tMap(t); },
    visit: () => { const p = pById(t, id); p.visited = !p.visited; save(t); if (p.visited) confetti(e.clientX, e.clientY, 30); render(); },
    fav: () => { const p = pById(t, id); p.fav = !p.fav; save(t); tMap(t); },
    addPlace: () => placeForm(null), fillHours: () => fillHours(t), loadHours: () => loadHours(t, id), editPlace: () => placeForm(pById(t, id)),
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
    packTemplate: () => { if (k) PACK_ME.forEach(x => t.pack.push({ id: uid(), who: k, group: pkDef(k), text: x, done: false })); else PACK_TEMPLATE.forEach(([g, xs]) => xs.forEach(x => t.pack.push({ id: uid(), who: '', group: g, text: x, done: false }))); save(t); tPack(t); motion.after(); },
    packWho: () => { S.packw = k; S.packt = null; tPack(t); motion.after(); $$('.pkv [data-k]').find(x => x.dataset.k === k)?.focus({ preventScroll: true }); }, editPack: () => { const x = t.pack.find(y => y.id === id); x && packForm2(t, x); },
    addPhoto: () => $('#photoFile').click(), cover: () => { t.cover = id; save(t); tNote(t); hydrate(); },
    rmPhoto: () => ask('이 사진을 여행에서 뺄까요? 이 브라우저에서도 지워져요.', async () => { t.photos = t.photos.filter(x => x !== id); if (t.cover === id) t.cover = t.photos[0] || ''; save(t); tNote(t); hydrate(); try { await idb.del(id); } catch (e) { } }, '빼기'),
    delTrip: () => { const n = t.name, cl = t._c, own = cl && C.user && cl.owner === C.user.uid; close(); setTimeout(() => ask(cl ? (own ? `‘${n}’ 여행을 삭제할까요? 함께하는 사람들 화면에서도 사라지고 되돌릴 수 없어요.` : `‘${n}’ 여행에서 나갈까요? 내 화면에서만 사라지고, 다른 사람들은 계속 쓸 수 있어요.`) : `‘${n}’ 여행을 통째로 삭제할까요? 되돌릴 수 없어요. 먼저 백업해두면 안전해요.`, async () => { if (cl) { if (!C.user) { toast('구글로 로그인한 뒤 다시 시도해주세요'); return; } if (!await tripRef(t, async (fs, ref) => { if (own) { await fs.deleteDoc(fs.doc(C.db, 'pub', t.id)).catch(() => { }); await tkPurge(t.id); await fs.deleteDoc(ref); } else await fs.updateDoc(ref, { members: fs.arrayRemove(C.user.uid) }); })) return; delete C.base[t.id]; C.dirty.delete(t.id); saveBase(); } t.photos.forEach(p => idb.del(p).catch(() => { })); delete S.trips[t.id]; S.cur = list()[0]?.id || null; save(); go('archive'); toast(cl && !own ? '여행에서 나왔어요' : '여행을 삭제했어요'); }, cl && !own ? '나가기' : '삭제'), 220); },
    account: accountModal, reload: async () => { if (C.dirty.size && navigator.onLine) await pushAll().catch(() => { }); persist(); location.reload(); }, setup: setupModal, signin: () => signIn(), signout: signOutFlow, upAll: () => { close(); uploadAll(); }, install,
    share: () => t && shareModal(t),
    upTrip: async () => { const tr = S.trips[id]; if (!tr || !C.user) return; b.disabled = true; b.textContent = '올리는 중…'; try { const nid = await uploadTrip(tr); render(); shareModal(S.trips[nid]); toast('클라우드에 올렸어요 · 초대 링크를 보내보세요 ✦'); confetti(innerWidth / 2, innerHeight / 3, 70); } catch (err) { console.warn(err); b.disabled = false; b.textContent = '다시 시도'; toast(err.code === 'permission-denied' ? 'Firestore 보안 규칙을 게시했는지 확인해주세요' : '올리지 못했어요 · 연결을 확인해주세요'); } },
    copy: () => copyText(b.dataset.v), copyRules: () => copyText(RULES, '규칙을 복사했어요 · Firestore 규칙 탭에 붙여넣어주세요'),
    shareLink: () => navigator.share({ title: `${t.name} 여행 같이 짜요`, text: `여행서랍에서 ‘${t.name}’ 여행을 같이 보고 고쳐요 ✈️`, url: pubLink(t) }).catch(() => { }),
    mailOff: () => { const m = b.dataset.v; ask(`${m} 등록을 뺄까요? 내 여행을 더 이상 고칠 수 없게 돼요.`, async () => { toast(await setMail(m, false) ? '등록을 뺐어요' : '지금은 처리할 수 없어요 · 연결을 확인해주세요'); render(); shareModal(S.trips[t.id] || t); }, '빼기'); },
    kick: () => { const nm = (t._c.info[id] || {}).n || '이 사람', em = mailOfUid(id); ask(em ? `${nm}님을 내보낼까요? 내 여행 모두에서 빠지고, 이메일 등록도 지워져요.` : `${nm}님을 여행에서 내보낼까요?`, async () => { if (em) { const n = await setMail(em, false); render(); shareModal(S.trips[t.id] || t); toast(n ? '내보냈어요' : '지금은 처리할 수 없어요 · 연결을 확인해주세요'); return; } if (await tripRef(t, (fs, ref) => fs.updateDoc(ref, { members: fs.arrayRemove(id), ['memberInfo.' + id]: fs.deleteField(), ['joins.' + id]: fs.deleteField() }))) { t._c.members = t._c.members.filter(u => u !== id); persist(); render(); shareModal(t); toast('내보냈어요'); } }, '내보내기'); },
    openToday: () => open(id, 'today'),
    copyPub: () => { const tr = S.trips[id]; if (tr) copyText(pubLink(tr), tr.pub || tr._ro ? '링크를 복사했어요 · 누구나 볼 수 있어요' : '링크를 복사했어요 · 등록한 사람만 볼 수 있어요'); },
    pubAll: () => { const ts = list().filter(x => x._c && !x.pub); ask(`클라우드 여행 ${ts.length}개를 누구나 볼 수 있게 공개할까요? 예약 번호·예약 메모·예산·참고 링크·사진은 빼고 공개돼요.`, async () => { ts.forEach(x => { x.pub = true; save(x); }); await pushAll(); for (const x of ts) await syncPub(x.id, S.trips[x.id] || x); render(); toast(`여행 ${ts.length}개를 공개했어요 🌐`); }, '모두 공개'); },
    nextPhoto: () => { const p = pById(t, id); if (!p) return; p.phi = ((p.phi || 0) + 1) % 10; if (!t._ro) save(t); det(t); const el = $(`[data-ph="${CSS.escape(id)}"]`); if (el) { el.classList.remove('ph'); el.style.backgroundImage = ''; placePhoto(t, p).then(r => { if (r && el.isConnected) { el.style.backgroundImage = `url("${r.url}")`; el.classList.add('ph'); } }); } },
    optDay: () => optModal(t, +k), undoOpt: () => { if (!S.undo || S.undo.tid !== t.id) return; t.plan = S.undo.plan; const d = S.undo.d; S.undo = null; save(t); S.rday = d; tPlan(t); motion.after(); toast('원래 순서로 되돌렸어요'); },
    pasteLink, shareTo: () => { const sh = S.shared; close(); S.shared = null; open(id, 'map'); setTimeout(() => sh && sharedPlace(sh), 450); },
    tday: () => { S.tday = +k; S.tdayPicked = true; tToday(t); motion.after(); },
    tdone: () => { const x = t.plan.find(y => y.id === id); if (!x) return; x.done = !x.done; const p = x.place && pById(t, x.place); if (x.done && p) p.visited = true; save(t); if (x.done) confetti(e.clientX, e.clientY, 36); tToday(t); },
    locate,
    addBook: () => bookingForm(null, k), bkPlanAll: () => { let n = 0; t.bookings.forEach(b => { if (b.type !== '숙소' && !b.noPlan && !t.plan.some(x => x.bk === b.id) && ['added', 'linked', 'both'].includes(syncBkPlan(t, b, true))) n++; }); save(t); render(); toast(n ? `예약 ${n}건을 일정표에 넣었어요 ✦` : '넣을 예약이 없어요'); }, bkType: () => { S.bkType = k; tBook(t); motion.after(); }, editBook: () => bookingForm(t.bookings.find(x => x.id === id)),
    delBook: () => { const n = t.plan.filter(x => x.bk === id).length; t.bookings = t.bookings.filter(x => x.id !== id); unlinkOrDrop(t, x => x.bk !== id); save(t); close(); render(); toast(n ? '예약을 지우고 일정표에서도 뺐어요' : '예약을 지웠어요'); },
    splitTg: () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'),
    fxManual: () => { const c = t.budget.cur, r = krwPer(c, t), u = r && r < .1 ? 1000 : r && r < 1 ? 100 : 1; modal(`<h2>환율 직접 정하기<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2><form id="fxf"><label>${u.toLocaleString('ko-KR')} ${c}는 몇 원인가요?<input id="fxv" type="number" step="any" inputmode="decimal" min="0" value="${r ? +(r * u).toFixed(4) : ''}" required></label><p class="hint" style="margin:0">환전 영수증의 환율을 넣으면 실제로 쓴 돈과 더 가깝게 계산돼요. 이미 기록한 지출 금액은 바뀌지 않아요.</p><div class="foot2"><button type="button" class="btn ghost" data-a="mclose">취소</button><button class="btn pri">저장</button></div></form>`); $('#fxf').onsubmit = ev => { ev.preventDefault(); const v = +$('#fxv').value; if (!(v > 0)) return; t.budget.fx = Object.assign({}, t.budget.fx, { [c]: v / u }); save(t); close(); tBudget(t); motion.after(); }; },
    fxAuto: () => { if (t.budget.fx) delete t.budget.fx[t.budget.cur]; save(t); tBudget(t); motion.after(); },
    copySettle: () => copyText(settleText(t), '정산 내용을 복사했어요 · 카톡에 붙여넣어 보세요'),
    ...fitActs(t, b, id, k), ...talkActs(t, b, id, k), ...nearActs(t, b, id, k), ...shopActs(t, b, id, k),
    export: exportAll, import: () => $('#importFile').click(), mapSettings
  };
  if (t && t._ro && S.view === 'trip' && !RO_OK.has(a) && A[a]) { toast('보기 전용이에요 · 초대받은 사람만 고칠 수 있어요'); return; }
  A[a] && A[a]();
});
document.addEventListener('input', e => {
  const t = T(), el = e.target; if (t && t._ro && !/^(pq|sq|cvA|cvB|quickQ)$/.test(el.id)) return;
  if (el.id === 'pq') { S.q = el.value; const pos = el.selectionStart; tMap(t); const n = $('#pq'); n.focus(); n.setSelectionRange(pos, pos); return; }
  if (el.id === 'sq') { S.sq = el.value; const pos = el.selectionStart; tPlan(t); const n = $('#sq'); n.focus(); n.setSelectionRange(pos, pos); return; }
  if (!t) return;
  if (el.id === 'note') { t.note = el.value; save(t); }
  else if (el.id === 'booking') { t.booking = el.value; save(t); }
  else if (el.dataset.f === 'diary') { t.diary[el.dataset.k] = el.value; save(t); }
  else if (el.dataset.f === 'time' || el.dataset.f === 'title') { const x = t.plan.find(y => y.id === el.dataset.id); if (x) { x[el.dataset.f] = el.value; save(t); } }
  else if (el.id === 'btotal') { t.budget.total = Math.max(0, +el.value || 0); save(t); }
  else if (el.id === 'cvA' || el.id === 'cvB') { const r = krwPer(t.budget.cur, t); if (!r) return; const v = parseFloat(el.value), o = $(el.id === 'cvA' ? '#cvB' : '#cvA'); o.value = !isFinite(v) ? '' : el.id === 'cvA' ? Math.round(v * r) : +(v / r).toFixed(NODEC.includes(t.budget.cur) ? 0 : 2); }
});
document.addEventListener('change', e => {
  const t = T(), el = e.target;
  if (el.id === 'importFile') { el.files[0] && importFile(el.files[0]); el.value = ''; return; }
  if (el.id === 'photoFile') { upload([...el.files]); el.value = ''; return; }
  if (!t || (t._ro && el.id !== 'addDay')) return;
  if (el.id === 'addDay') { S.addDay = +el.value; tPlan(t); }
  else if (el.dataset.f === 'mvday') { const x = t.plan.find(y => y.id === el.dataset.id); moveTo(t, x, +el.value); save(t); tPlan(t); }
  else if (el.dataset.f === 'ck') {
    const x = t.pack.find(y => y.id === el.dataset.id); if (!x) return; x.done = el.checked; save(t); el.closest('.ck').classList.toggle('done', x.done);
    const all = pkCount(t), grp = el.closest('.grp'); if (x.done && grp.classList.contains('full')) { const r = grp.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top + 30, all ? 160 : 60); if (all) toast(S.packw && S.packw !== 'all' ? `${S.packw}님 준비 끝! ✦` : '준비 끝! 이제 떠나기만 하면 돼요 ✦'); }
  }
  else if (el.id === 'btotal') { tBudget(t); motion.after(); }
  else if (el.id === 'bcur') { t.budget.cur = el.value; save(t); tBudget(t); motion.after(); }
  else if (el.dataset.f === 'time' || el.dataset.f === 'title') { if (S.tab === 'plan') { const rw = $('.route-wrap'); if (rw) { rw.outerHTML = routeBox(t); rmap(t); } } }
});
document.addEventListener('submit', e => {
  const t = T(); if (t && t._ro && S.view === 'trip' && e.target.closest('#tbody')) { e.preventDefault(); toast('보기 전용이에요 · 초대받은 사람만 고칠 수 있어요'); return; }
  if (e.target.id === 'quickForm') { e.preventDefault(); const q = $('#quickQ').value.trim(), sh = parseShare(q); if (sh) { $('#quickQ').value = ''; sharedPlace(sh); } else placeForm(null, q); }
  if (e.target.id === 'expForm') {
    e.preventDefault(); const orig = +$('#eAmt').value, cur = $('#eCur').value; if (!isFinite(orig) || orig < 0) return;
    const r = krwPer(cur, t); if (!r) { toast('환율이 없어 원화로 바꿀 수 없어요 · 환율을 직접 정해주세요'); return; }
    const sp = $$('#expForm .split [data-p]'), on = sp.filter(x => x.getAttribute('aria-pressed') === 'true'); if (sp.length && !on.length) { toast('나눌 사람을 한 명 이상 골라주세요'); return; }
    const payer = $('#ePayer') ? $('#ePayer').value : '', it = { id: uid(), label: $('#eLabel').value.trim(), amount: Math.round(orig * r), cat: $('#eCat').value, date: fd(today()) };
    if (cur !== 'KRW') { it.cur = cur; it.orig = orig; } if (payer) it.payer = payer; if (on.length && on.length < sp.length) it.split = on.map(x => x.dataset.p);
    S.lastPayer = payer; S.lastCur = cur; S.lastCat = it.cat; t.budget.items.push(it); save(t); tBudget(t); motion.after(); $('#eLabel').focus();
  }
  if (e.target.id === 'shopForm') { e.preventDefault(); shopAdd(t); return; }
  if (e.target.id === 'packForm') { e.preventDefault(); const x = $('#kText').value.trim(), w = $('#kWho') ? $('#kWho').value : '', g = $('#kGroup').value.trim() || pkDef(w); if (!x) return; (S.packg = S.packg || {})[w] = g; S.packt = w; (w === '*' ? t.people : [w]).forEach(o => t.pack.push({ id: uid(), who: o, group: g, text: x, done: false })); if (S.packw != null && S.packw !== 'all' && w !== S.packw) S.packw = w === '*' ? 'all' : w; save(t); tPack(t); motion.after(); $('#kText').focus(); }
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

/* ── 함께 쓰는 서랍: Firebase 실시간 동기화 + 동행자 초대 ── */
const FBV = '13.5.0';
const C = { state: 'off', user: null, fs: null, au: null, db: null, auth: null, app: null, base: {}, dirty: new Set(), pushing: false, unsub: null, src: '', bip: null, err: '' };
const rand = n => { const s = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789', a = crypto.getRandomValues(new Uint8Array(n)); return Array.from(a, x => s[x % s.length]).join(''); };
const stab = v => Array.isArray(v) ? '[' + v.map(stab).join(',') + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + stab(v[k])).join(',') + '}' : JSON.stringify(v === undefined ? null : v);
const same = (a, b) => stab(a) === stab(b);
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const strip = t => { const o = {}; for (const k in t) if (k[0] !== '_' && t[k] !== undefined) o[k] = t[k]; return clone(o); };
// 세 갈래 병합: 마지막으로 맞춘 내용(b)에서 내가 고친 것(l)과 다른 사람이 고친 것(r)을 합쳐요. 같은 칸을 둘 다 고쳤으면 내 것이 남아요.
function merge3(b, l, r) {
  if (same(l, b)) return r === undefined ? undefined : clone(r);
  if (same(r, b) || same(l, r)) return l;
  if (Array.isArray(l) && Array.isArray(r) && l.concat(r).every(x => isObj(x) && x.id != null)) {
    const B = new Map((Array.isArray(b) ? b : []).filter(isObj).map(x => [x.id, x])), R = new Map(r.map(x => [x.id, x])), Lm = new Map(l.map(x => [x.id, x])), out = [];
    l.forEach(x => { const bx = B.get(x.id), rx = R.get(x.id); if (rx) out.push(merge3(bx, x, rx)); else if (!bx || !same(bx, x)) out.push(x); });
    r.forEach((x, i) => { if (Lm.has(x.id)) return; const bx = B.get(x.id); if (bx && same(bx, x)) return; let j = -1; for (let k = i - 1; k >= 0 && j < 0; k--) j = out.findIndex(y => y.id === r[k].id); out.splice(j + 1, 0, clone(x)); });
    return out;
  }
  if (isObj(l) && isObj(r)) { const o = {}, bb = isObj(b) ? b : {}; new Set([...Object.keys(l), ...Object.keys(r)]).forEach(k => { const v = merge3(bb[k], l[k], r[k]); if (v !== undefined) o[k] = v; }); return o; }
  return l;
}
const b64e = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
function parseCfg(s) {
  if (!s) return null; if (typeof s === 'object') s = JSON.stringify(s);
  const o = {}; String(s).replace(/["']?(\w+)["']?\s*:\s*["']([^"']+)["']/g, (_, k, v) => { o[k] = v; });
  return o.apiKey && o.projectId && o.appId ? { apiKey: o.apiKey, authDomain: o.authDomain || o.projectId + '.firebaseapp.com', projectId: o.projectId, appId: o.appId, messagingSenderId: o.messagingSenderId || '' } : null;
}
function fbConfig() { const w = parseCfg(window.TD_FIREBASE); if (w) { C.src = 'site'; return w; } try { const l = parseCfg(localStorage.getItem('td.fb')); if (l) { C.src = 'local'; return l; } } catch (e) { } C.src = ''; return null; }
function loadBase() { try { C.base = JSON.parse(localStorage.getItem('td.base') || '{}') || {}; JSON.parse(localStorage.getItem('td.dirty') || '[]').forEach(id => C.dirty.add(id)); } catch (e) { C.base = {}; } }
function saveBase() { try { localStorage.setItem('td.base', JSON.stringify(C.base)); localStorage.setItem('td.dirty', JSON.stringify([...C.dirty])); } catch (e) { } }
const myInfo = () => ({ n: C.user?.displayName || (C.user?.email || '').split('@')[0] || '여행자', p: C.user?.photoURL || '' });
const avatar = i => i && i.p ? `<img class="av" src="${h(i.p)}" alt="" referrerpolicy="no-referrer">` : `<span class="av">${h(((i && i.n) || '?').slice(0, 1))}</span>`;
const inviteLink = t => `${location.origin}${location.pathname}#join=${t.id}.${t._c.invite}${C.src === 'local' ? '.' + b64e(JSON.stringify(fbConfig())) : ''}`;
const setupLink = () => `${location.origin}${location.pathname}#setup=${b64e(JSON.stringify(fbConfig()))}`;

async function cloudBoot() {
  const cfg = fbConfig(); if (!cfg) { C.state = 'off'; syncUI(); return; }
  if (C.app || C.booting) return; C.booting = true; C.state = 'loading'; syncUI();
  try {
    const base = `https://www.gstatic.com/firebasejs/${FBV}/firebase-`;
    const [app, au, fs] = await Promise.all([import(base + 'app.js'), import(base + 'auth.js'), import(base + 'firestore.js')]);
    C.fs = fs; C.au = au; C.app = app.initializeApp(cfg);
    try { C.db = fs.initializeFirestore(C.app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); } catch (e) { C.db = fs.getFirestore(C.app); }
    C.auth = au.getAuth(C.app); startPub();
    au.getRedirectResult(C.auth).catch(authErr);
    au.onAuthStateChanged(C.auth, u => { C.user = u; C.state = u ? 'on' : 'out'; C.asked = false; if (u) startSync(); else stopSync(); syncUI(true); joinPending(); if (S.rendered && S.view === 'trip' && T()) softRender(); openPending(); });
  } catch (e) { console.warn(e); C.state = 'err'; C.err = '동기화 도구를 불러오지 못했어요 · 인터넷 연결을 확인해주세요'; syncUI(); }
  C.booting = false;
}
const inApp = () => /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|DaumApps|everytimeApp|BAND\/|; wv\)/i.test(navigator.userAgent);
function inAppWarn() {
  const ua = navigator.userAgent, and = /Android/i.test(ua), base = location.href.split('#')[0], t = S.view === 'trip' && T();
  const hash = C.src === 'local' && fbConfig() ? '#setup=' + b64e(JSON.stringify(fbConfig())) : t && (t._c || t._ro) ? '#t=' + t.id : '', url = base + hash;
  const out = /KAKAOTALK/i.test(ua) ? 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url) : /Line\//i.test(ua) ? base + (base.includes('?') ? '&' : '?') + 'openExternalBrowser=1' + hash : and ? `intent://${base.replace(/^https?:\/\//, '')}#Intent;scheme=https;package=com.android.chrome;end` : '';
  const nm = and ? '크롬' : '사파리';
  modal(`<h2>${nm}에서 열어주세요<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2><p style="margin:0">카카오톡 같은 앱 안에서는 구글이 로그인을 막아요. ${nm}에서 열면 바로 로그인할 수 있어요.</p>${out ? `<a class="btn pri bigout" href="${h(out)}">${ic('globe')}${nm}${and ? '으로' : '로'} 열기</a>` : ''}<details ${out ? '' : 'open'}><summary>${out ? '버튼이 안 되나요?' : '여는 방법'}</summary><p class="hint">화면의 ⋮ 또는 공유 메뉴에서 ‘다른 브라우저로 열기’를 누르거나, 아래 주소를 복사해 ${nm}에 붙여넣으세요.</p><div class="quick"><input value="${h(url)}" readonly aria-label="사이트 주소"><button type="button" class="btn sm" data-a="copy" data-v="${h(url)}">${ic('copy')}복사</button></div></details>`);
}
async function signIn() {
  if (inApp()) { inAppWarn(); return; }
  if (!C.auth) { if (!fbConfig()) { setupModal(); return; } toast('연결 준비 중이에요. 잠시 뒤 다시 눌러주세요'); cloudBoot(); return; }
  const p = new C.au.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
  try { C.justIn = true; await C.au.signInWithPopup(C.auth, p); if ($('#modal .loginm')) close(); }
  catch (e) {
    const c = e.code || '';
    if (/popup-blocked|operation-not-supported|web-storage-unsupported/.test(c)) { try { await C.au.signInWithRedirect(C.auth, p); } catch (e2) { authErr(e2); } }
    else if (!/popup-closed-by-user|cancelled-popup-request|user-cancelled/.test(c)) authErr(e);
  }
}
function authErr(e) {
  if (!e) return; const c = e.code || '';
  toast(c.includes('unauthorized-domain') ? `Firebase 승인된 도메인에 ${location.hostname}을(를) 추가해주세요` : c.includes('operation-not-allowed') || c.includes('configuration-not-found') ? 'Firebase Authentication에서 Google 로그인을 켜주세요' : c.includes('network') ? '인터넷 연결을 확인해주세요' : c.includes('invalid-api-key') ? 'Firebase 설정값을 다시 확인해주세요' : '로그인하지 못했어요 (' + (c || e.message || '알 수 없는 오류') + ')');
}
function signOutFlow() {
  const n = list().filter(t => t._c).length;
  ask(n ? `로그아웃할까요? 이 브라우저에 있던 클라우드 여행 ${n}개는 이 화면에서만 지워지고, 클라우드에는 그대로 남아요.` : '로그아웃할까요?', async () => {
    if (C.dirty.size) { toast('마지막 수정을 올리는 중…'); await pushAll(); }
    stopSync(); for (const t of list()) if (t._c) delete S.trips[t.id];
    C.base = {}; C.dirty.clear(); saveBase(); if (!S.trips[S.cur]) S.cur = list()[0]?.id || null; persist();
    try { await C.au.signOut(C.auth); } catch (e) { }
    applyPub(); go('archive'); render(); toast('로그아웃했어요');
  }, '로그아웃');
}
function stopSync() { if (C.unsub) { C.unsub(); C.unsub = null; } if (C.unsubE) { C.unsubE(); C.unsubE = null; } clearTimeout(C.mailT); tkStop(); TK.id = null; TK.open = false; TK.auto = undefined; }
/* 이메일로 함께하기: 만든 사람이 등록해 둔 이메일로 로그인하면 여행에 자동으로 들어가요 */
const mailOf = u => ((u && u.email) || '').toLowerCase();
const myTrips = () => list().filter(t => t._c && C.user && t._c.owner === C.user.uid);
const friends = () => [...new Set(myTrips().flatMap(t => t._c.emails || []))];
// 초대 링크로 들어온 여행엔 이메일이 안 적혀 있어서, 다른 여행에 적힌 걸로 찾아요
const mailOfUid = u => { for (const t of list()) { const e = t._c && t._c.info[u] && t._c.info[u].e; if (e) return e; } return ''; };
function watchMail() {
  const { fs } = C, me = C.user.uid, mail = C.user.email; if (!mail) return; const busy = C.joining = C.joining || new Set();
  if (C.unsubE) C.unsubE(); clearTimeout(C.mailT);
  C.unsubE = fs.onSnapshot(fs.query(fs.collection(C.db, 'trips'), fs.where('emails', 'array-contains', mail)), { includeMetadataChanges: true }, async snap => {
    if (snap.metadata.fromCache) return;
    if (C.oldRules !== false) { C.oldRules = false; const sm = $('#modal .share'); if (sm && S.trips[sm.dataset.id]) shareModal(S.trips[sm.dataset.id]); }
    let n = 0;
    for (const d of snap.docs) {
      if ((d.data().members || []).includes(me) || busy.has(d.id)) continue; busy.add(d.id);
      try { await fs.updateDoc(d.ref, { members: fs.arrayUnion(me), ['memberInfo.' + me]: { ...myInfo(), e: mail } }); n++; } catch (e) { console.warn('join', e); } finally { busy.delete(d.id); }
    }
    if (n) { C.justIn = false; if ($('#modal .roinfo')) close(); toast(`이제 여행 ${n}개를 함께 고칠 수 있어요 ✦`); confetti(innerWidth / 2, innerHeight / 3, 110); }
    else if (C.justIn) { C.justIn = false; setTimeout(() => { const t = T(); if (C.user && S.view === 'trip' && t && t._ro && !$('#modal').innerHTML) shareModal(t); }, 2500); }
  }, e => {
    C.unsubE = null; if (e.code !== 'permission-denied') return;
    // 예전 보안 규칙이면 새 규칙이 게시될 때까지 가끔 다시 확인해요
    if (!C.oldRules) { C.oldRules = true; const sm = $('#modal .share'); if (sm && S.trips[sm.dataset.id]) shareModal(S.trips[sm.dataset.id]); }
    C.mailT = setTimeout(() => { if (C.user) watchMail(); }, 12000);
  });
}
async function setMail(mail, on) {
  const { fs } = C, ts = myTrips(), who = new Set(ts.flatMap(t => t._c.members).filter(u => mailOfUid(u) === mail)); let ok = 0;
  for (const t of ts) {
    const ids = on ? [] : t._c.members.filter(u => u !== t._c.owner && who.has(u)), up = { emails: on ? fs.arrayUnion(mail) : fs.arrayRemove(mail) };
    if (ids.length) { up.members = fs.arrayRemove(...ids); ids.forEach(u => { up['memberInfo.' + u] = fs.deleteField(); }); }
    try { await fs.updateDoc(fs.doc(C.db, 'trips', t.id), up); ok++; const c = S.trips[t.id] && S.trips[t.id]._c; if (c) { c.emails = on ? [...new Set([...(c.emails || []), mail])] : (c.emails || []).filter(x => x !== mail); if (ids.length) c.members = c.members.filter(u => !ids.includes(u)); } } catch (e) { console.warn('mail', e); }
  }
  persist(); return ok;
}
function startSync() {
  stopSync(); const { fs } = C, me = C.user.uid; watchMail();
  C.unsub = fs.onSnapshot(fs.query(fs.collection(C.db, 'trips'), fs.where('members', 'array-contains', me)), snap => {
    let changed = false;
    snap.docChanges().forEach(ch => {
      const id = ch.doc.id, loc = S.trips[id];
      if (ch.type === 'removed') { if (loc && loc._c) { delete S.trips[id]; delete C.base[id]; C.dirty.delete(id); changed = true; toast(`‘${loc.name}’ 여행이 삭제됐거나 더 이상 함께하지 않아요`); } return; }
      if (ch.doc.metadata.hasPendingWrites) return;
      const d = ch.doc.data(), remote = norm(Object.assign(clone(d.trip || {}), { id }));
      const meta = { owner: d.owner, members: d.members || [], info: d.memberInfo || {}, invite: d.invite || '', emails: d.emails || [], by: d.updatedBy || '' };
      const next = loc && C.dirty.has(id) && C.base[id] ? norm(merge3(C.base[id], strip(loc), strip(remote))) : remote;
      C.base[id] = strip(remote); next.id = id; next._c = meta;
      const diff = !loc || !same(strip(loc), strip(next));
      if (diff || !same(loc._c, meta)) { S.trips[id] = next; changed = true; if (loc && diff && d.updatedBy && d.updatedBy !== me) C.lastBy = tkWho(next, d.updatedBy, '동행자').n; }
      if (C.dirty.has(id) && same(strip(next), C.base[id])) C.dirty.delete(id);
    });
    saveBase();
    if (changed) { if (!S.trips[S.cur]) S.cur = list()[0]?.id || null; persist(); softRender(); if (C.lastBy) { toast(`${C.lastBy}님이 여행을 고쳤어요`); C.lastBy = null; } }
    if (!C.repub) { C.repub = true; list().filter(x => x._c && x.pub).forEach(x => syncPub(x.id, x)); }
    if (changed) applyPub(); arrive(); openPending(); syncUI(); if (C.dirty.size) schedulePush(); askUpload();
  }, e => { console.warn(e); C.state = 'err'; C.err = e.code === 'permission-denied' ? 'Firestore 보안 규칙이 아직 게시되지 않았어요' : '동기화 연결에 문제가 있어요'; syncUI(); });
}
function arrive() { const id = C.openOnArrive; if (id && S.trips[id]) { C.openOnArrive = null; close(); open(id, inTrip(S.trips[id]) ? 'today' : 'map'); } }
let pushT;
function schedulePush(ms = 900) { clearTimeout(pushT); pushT = setTimeout(pushAll, ms); }
async function pushAll() {
  if (!C.user || !C.db) return; if (C.pushing) { schedulePush(600); return; }
  if (!navigator.onLine) { syncUI(); return; }
  C.pushing = true; syncUI(); const { fs } = C; let retry = false;
  for (const id of [...C.dirty]) {
    const t = S.trips[id]; if (!t || !t._c) { C.dirty.delete(id); continue; }
    const mine = strip(t); let merged, was;
    try {
      await fs.runTransaction(C.db, async tx => {
        const ref = fs.doc(C.db, 'trips', id), snap = await tx.get(ref);
        if (!snap.exists()) throw Object.assign(new Error('gone'), { code: 'not-found' });
        const remote = strip(norm(Object.assign(clone(snap.data().trip || {}), { id })));
        was = remote; merged = C.base[id] ? strip(norm(merge3(C.base[id], mine, remote))) : mine;
        tx.update(ref, { trip: merged, updatedAt: fs.serverTimestamp(), updatedBy: C.user.uid });
      });
      C.pushErr = 0; C.base[id] = merged; logPush(id, was, merged); if (merged.pub || (C.pubDocs && C.pubDocs[id])) syncPub(id, merged); const cur = S.trips[id];
      if (cur) {
        if (same(strip(cur), mine)) { C.dirty.delete(id); if (!same(mine, merged)) { S.trips[id] = Object.assign(norm(clone(merged)), { id, _c: cur._c }); softRender(); } }
        else S.trips[id] = Object.assign(norm(merge3(mine, strip(cur), merged)), { id, _c: cur._c });
      }
    } catch (e) { console.warn('push', e); if (e.code === 'not-found' || e.code === 'permission-denied') C.dirty.delete(id); else { retry = true; if (e.code !== 'unavailable') C.pushErr = (C.pushErr || 0) + 1; } }
  }
  C.pushing = false; saveBase(); persist(); syncUI();
  if (C.dirty.size) schedulePush(retry ? 15000 : 900);
}
async function uploadTrip(t) {
  const { fs } = C, me = C.user.uid, oldId = t.id, id = 't' + rand(19), invite = rand(24);
  const tr = strip(t); tr.id = id; const info = { [me]: myInfo() }, emails = friends();
  await fs.setDoc(fs.doc(C.db, 'trips', id), { owner: me, members: [me], memberInfo: info, joins: {}, invite, emails, trip: tr, updatedAt: fs.serverTimestamp(), updatedBy: me });
  const nt = norm(clone(tr)); nt._c = { owner: me, members: [me], info, invite, emails, by: me };
  delete S.trips[oldId]; S.trips[id] = nt; C.base[id] = strip(nt); if (S.cur === oldId) S.cur = id;
  saveBase(); persist(); return id;
}
async function uploadAll() {
  const ts = list().filter(t => !t._c && !t._ro); if (!ts.length || !C.user) return;
  toast(`여행 ${ts.length}개를 올리는 중…`); let n = 0;
  for (const t of ts) { try { await uploadTrip(t); n++; } catch (e) { console.warn(e); } }
  render(); toast(n === ts.length ? `여행 ${n}개를 클라우드에 올렸어요 ✦` : `${n}/${ts.length}개만 올렸어요 · 보안 규칙과 연결을 확인해주세요`); if (n) confetti(innerWidth / 2, innerHeight / 3, 90);
}
function askUpload() {
  if (!C.user || C.asked) return; C.asked = true;
  const k = 'td.asked.' + C.user.uid; try { if (localStorage.getItem(k)) return; } catch (e) { return; }
  const ts = list().filter(t => !t._c && !t._ro); if (!ts.length) return; localStorage.setItem(k, '1');
  setTimeout(() => { if ($('#modal').innerHTML) return; ask(`이 브라우저에 있는 여행 ${ts.length}개를 클라우드에 올릴까요? 올리면 폰·PC 어디서나 이어서 쓰고, 동행자를 초대할 수 있어요.`, uploadAll, '모두 올리기'); }, 700);
}
function linkIn(raw) {
  let m = raw.match(/^#join=([\w-]+)\.(\w+)(?:\.([\w-]+))?$/);
  if (m) { if (m[3]) adoptCfg(m[3]); sessionStorage.setItem('td.join', m[1] + '.' + m[2]); return true; }
  m = raw.match(/^#setup=([\w-]+)$/);
  if (m) { if (adoptCfg(m[1])) setTimeout(() => toast('이 기기에 동기화 설정을 넣었어요 · 구글로 로그인해주세요'), 400); return true; }
  return false;
}
function adoptCfg(b) { if (fbConfig()) return false; try { const c = parseCfg(b64d(b)); if (c) { localStorage.setItem('td.fb', JSON.stringify(c)); return true; } } catch (e) { } return false; }
function joinPending() {
  const j = sessionStorage.getItem('td.join'); if (!j) return;
  if (!fbConfig()) { sessionStorage.removeItem('td.join'); toast('이 초대 링크를 열 수 없어요 · 링크를 다시 받아주세요'); return; }
  if (C.state === 'loading' || C.state === 'off' || !C.auth) return;
  if (!C.user) { if (!$('#modal .joinm')) modal(`<div class="joinm"></div><h2>여행에 초대받았어요 ✦<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2><p style="margin:0">구글 계정으로 로그인하면 일정과 장소를 함께 보고 고칠 수 있어요.</p><div class="foot2"><button class="btn pri" data-a="signin">${ic('user')}구글로 로그인하고 참여하기</button></div>`); return; }
  sessionStorage.removeItem('td.join'); const [id, code] = j.split('.'); joinTrip(id, code);
}
async function joinTrip(id, code) {
  const { fs } = C, me = C.user.uid, ref = fs.doc(C.db, 'trips', id);
  if (S.trips[id] && S.trips[id]._c) { open(id); return; }
  try { const s = await fs.getDocFromServer(ref); if (s.exists() && (s.data().members || []).includes(me)) { C.openOnArrive = id; arrive(); return; } } catch (e) { }
  try {
    await fs.updateDoc(ref, { members: fs.arrayUnion(me), ['memberInfo.' + me]: myInfo(), ['joins.' + me]: code });
    C.openOnArrive = id; close(); toast('초대받은 여행에 들어왔어요 ✦'); confetti(innerWidth / 2, innerHeight / 3, 110); arrive();
  } catch (e) { console.warn(e); toast(e.code === 'unavailable' ? '인터넷 연결을 확인하고 링크를 다시 열어주세요' : '초대 링크가 바뀌었거나 잘못됐어요 · 새 링크를 받아주세요'); }
}
async function tripRef(t, f) { try { await f(C.fs, C.fs.doc(C.db, 'trips', t.id)); return true; } catch (e) { console.warn(e); toast('지금은 처리할 수 없어요 · 연결을 확인해주세요'); return false; } }

let pendR = false;
function softRender() {
  const a = document.activeElement;
  if ($('#modal').innerHTML || (a && a.matches && a.matches('input,textarea,select') && a.closest('#app'))) { pendR = true; return; }
  pendR = false; const y = scrollY; render(); scrollTo({ top: y, behavior: 'instant' });
}
document.addEventListener('focusout', () => setTimeout(() => { if (pendR) softRender(); }, 350));
addEventListener('online', () => { syncUI(); if (C.dirty.size) pushAll(); });
addEventListener('offline', () => syncUI());

function syncUI(refreshModal) {
  const b = $('#acct');
  if (b) { const i = C.user && myInfo(); b.innerHTML = C.user ? avatar(i) : ic('cloud'); b.dataset.st = C.state; b.classList.toggle('on', !!C.user); const tl = C.user ? `${i.n} · 동기화와 앱 설치` : fbConfig() ? '로그인하고 동기화하기' : '동기화와 앱 설치'; b.title = tl; b.setAttribute('aria-label', tl); }
  setSave();
  if (refreshModal) { if ($('#modal .acctm')) accountModal(); const sm = $('#modal .share'); if (sm && S.trips[sm.dataset.id]) shareModal(S.trips[sm.dataset.id]); if ($('#modal .joinm') && C.user) close(); }
}
function shareModal(t) {
  const head = `<div class="share" data-id="${h(t.id)}"></div><h2>함께 편집하기<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2>`;
  let body;
  if (!fbConfig()) body = `<p style="margin:0">폰·PC 동기화와 동행자 초대를 쓰려면 Firebase(구글의 무료 저장소)를 한 번 연결해야 해요. 10분 정도 걸려요.</p><div class="foot2"><button class="btn pri" data-a="setup">${ic('cloud')}동기화 설정하기</button></div>`;
  else if (C.state === 'loading' || !C.auth) body = '<p style="margin:0">연결하는 중이에요…</p>';
  else if (t._ro) body = `<p style="margin:0">이 여행은 <b>보기 전용</b>으로 공개된 여행이에요${t._by ? ` (${h(t._by)}님이 공개)` : ''}. ${C.user ? '이 계정은 아직 함께 고치는 사람으로 등록되지 않았어요.' : '만든 사람이 내 이메일을 등록해 뒀다면, 구글로 로그인만 하면 바로 고칠 수 있어요.'}</p>${C.user ? `<div class="locbox roinfo" style="gap:8px;font-size:14px"><span>지금 로그인한 이메일</span><b>${h(C.user.email || '')}</b><span class="hint">만든 사람에게 이 이메일을 보내 등록해 달라고 하세요. 등록되면 화면이 자동으로 바뀌어요.</span><button type="button" class="btn sm pri" data-a="copy" data-v="${h(C.user.email || '')}" style="align-self:flex-start">${ic('copy')}이메일 복사</button></div>` : ''}<div class="foot2"><button type="button" class="btn sm" data-a="copyPub" data-id="${h(t.id)}">${ic('copy')}공개 링크 복사</button>${!C.user ? `<button type="button" class="btn sm pri" data-a="signin">${ic('user')}구글로 로그인</button>` : ''}</div>`;
  else if (!C.user) body = `<p style="margin:0">구글로 로그인하면 ‘${h(t.name)}’ 여행을 클라우드에 올리고 동행자를 초대할 수 있어요.</p><div class="foot2"><button class="btn pri" data-a="signin">${ic('user')}구글로 로그인</button></div>`;
  else if (!t._c) body = `<p style="margin:0">‘${h(t.name)}’ 여행을 클라우드에 올리면 동행자의 이메일을 등록하고 함께 고칠 수 있어요.</p><p class="hint" style="margin:0">사진은 올라가지 않고 찍은 기기에만 남아요.</p><div class="foot2"><button class="btn pri" data-a="upTrip" data-id="${h(t.id)}">${ic('cloud')}올리고 함께 편집하기</button></div>`;
  else {
    const c = t._c, own = c.owner === C.user.uid, link = pubLink(t), info = u => ({ ...(c.info[u] || {}), e: mailOfUid(u) }), joined = new Set(c.members.map(u => info(u).e).filter(Boolean)), wait = own ? (c.emails || []).filter(e => !joined.has(e)) : [], n = myTrips().length;
    body = `<div class="mlist">${c.members.map(u => { const i = info(u); return `<div class="mrow">${avatar(i)}<div><b>${h(i.n || '여행자')}</b>${own && i.e ? `<small class="memail">${h(i.e)}</small>` : ''}</div>${u === c.owner ? '<span class="badge">만든 사람</span>' : ''}${u === C.user.uid ? '<span class="muted" style="font-size:13px">나</span>' : ''}${own && u !== c.owner ? `<button type="button" class="btn sm ghost" data-a="kick" data-id="${h(u)}" style="margin-left:auto">내보내기</button>` : ''}</div>`; }).join('')}${wait.map(e => `<div class="mrow wait">${avatar({ n: e })}<div><b class="memail1">${h(e)}</b><small class="memail">등록했어요 · 로그인을 기다리는 중</small></div><button type="button" class="btn sm ghost" data-a="mailOff" data-v="${h(e)}" style="margin-left:auto">빼기</button></div>`).join('')}</div>
    ${own ? `<form id="mailForm"><label>함께 고칠 사람의 이메일<div class="quick"><input id="mailIn" type="email" inputmode="email" autocomplete="off" autocapitalize="none" placeholder="구글 로그인에 쓰는 이메일" required><button class="btn sm pri">${ic('plus')}등록</button></div></label><p class="hint" style="margin:6px 0 0">한 번만 등록하면 내 여행 ${n}개와 앞으로 만드는 여행을 모두 함께 고칠 수 있어요.</p></form>` : ''}
    ${own && C.oldRules ? `<div class="locbox rulebox" style="gap:8px;font-size:14px"><b>처음 한 번만: 보안 규칙 바꾸기</b><span>이메일 등록을 쓰려면 Firebase 규칙을 새 걸로 바꿔야 해요.</span><ol class="steps"><li><button type="button" class="btn sm" data-a="copyRules">${ic('copy')}새 규칙 복사</button></li><li><a href="https://console.firebase.google.com/project/${h(encodeURIComponent((fbConfig() || {}).projectId || '_'))}/firestore/databases/-default-/security/rules" target="_blank" rel="noopener">Firebase 규칙 화면 열기</a></li><li>있던 내용을 모두 지우고 붙여넣은 뒤 <b>게시</b></li></ol><span class="hint">게시하면 이 안내는 잠시 뒤 저절로 사라져요.</span></div>` : ''}
    <label>보낼 링크<div class="quick"><input value="${h(link)}" readonly aria-label="보낼 링크"><button type="button" class="btn sm pri" data-a="copyPub" data-id="${h(t.id)}">${ic('copy')}복사</button></div></label>
    <p class="hint" style="margin:0">${t.pub ? '누구에게나 이 링크 하나만 보내면 돼요. 그냥 열면 구경만 할 수 있고, 등록한 사람은 구글로 로그인하면 바로 고칠 수 있어요.' : '지금은 비공개라서, 등록한 사람이 구글로 로그인해야만 볼 수 있어요.'}</p>
    ${navigator.share ? `<div class="foot2" style="justify-content:flex-start"><button type="button" class="btn sm" data-a="shareLink">${ic('share')}카톡 등으로 보내기</button></div>` : ''}
    <section class="pubbox"><label class="chk"><input type="checkbox" id="pubTg" ${t.pub ? 'checked' : ''}><span><b>누구나 볼 수 있게 공개</b><small>로그인 없이 구경만 할 수 있어요. 예약 번호·예약 메모·예산·정산·참고 링크·사진은 공개되지 않아요.</small></span></label></section>`;
  }
  modal(head + body);
  const mf = $('#mailForm'); if (mf) mf.onsubmit = async ev => {
    ev.preventDefault(); const v = $('#mailIn').value.trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { toast('이메일을 다시 확인해주세요'); return; }
    if (v === mailOf(C.user)) { toast('내 이메일은 등록하지 않아도 돼요'); return; }
    const bt = $('button', mf); bt.disabled = true; const n = await setMail(v, true); toast(n ? `등록했어요 · 여행 ${n}개를 함께 고칠 수 있어요 ✦` : '등록하지 못했어요 · 인터넷 연결을 확인해주세요'); shareModal(S.trips[t.id] || t);
  };
  const pt = $('#pubTg'); if (pt) pt.onchange = async () => { t.pub = pt.checked; save(t); pt.disabled = true; await pushAll(); if (!t.pub) await syncPub(t.id, t, true); else await syncPub(t.id, S.trips[t.id] || t); shareModal(S.trips[t.id] || t); render(); toast(t.pub ? '공개했어요 · 공개 링크를 복사해 보내보세요 🌐' : '공개를 껐어요'); };
}
function accountModal() {
  const cfg = fbConfig(), local = list().filter(t => !t._c && !t._ro).length, cloud = list().filter(t => t._c).length;
  let sync;
  if (!cfg) sync = `<p style="margin:0">지금은 이 브라우저에만 저장돼요. Firebase를 연결하면 폰·PC 어디서나 같은 서랍을 열고, 동행자와 함께 고칠 수 있어요.</p><div class="foot2" style="justify-content:flex-start"><button class="btn pri" data-a="setup">${ic('cloud')}동기화 설정하기</button></div>`;
  else if (C.state === 'loading' || (!C.auth && C.state !== 'err')) sync = '<p style="margin:0">연결하는 중…</p>';
  else if (!C.user) sync = `${inApp() ? '<p style="margin:0;color:var(--warn)">카카오톡 같은 앱 안의 브라우저에서는 구글 로그인이 막혀요. 사파리나 크롬으로 열어주세요.</p>' : ''}${C.state === 'err' ? `<p style="margin:0;color:var(--warn)">${h(C.err)}</p>` : ''}<p style="margin:0">구글로 로그인하면 이 브라우저의 여행을 클라우드에 올리고, 다른 기기와 실시간으로 맞춰요.</p><div class="foot2" style="justify-content:flex-start"><button class="btn pri" data-a="signin">${ic('user')}구글로 로그인</button><button class="btn ghost sm" data-a="setup">설정 보기</button></div>`;
  else sync = `<div class="mrow">${avatar(myInfo())}<div style="flex:1"><b>${h(myInfo().n)}</b><div class="muted" style="font-size:13px">${h(C.user.email || '')}</div></div><button class="btn sm ghost" data-a="signout">${ic('out')}로그아웃</button></div><div class="foot2" style="justify-content:flex-start;padding:0"><button type="button" class="btn sm ghost" data-a="copyRules">${ic('copy')}최신 보안 규칙 복사</button><span class="hint" style="align-self:center">Firebase → Firestore → 규칙 탭에 붙여넣고 게시</span></div><div class="locbox" style="gap:8px;font-size:14px"><span>${C.state === 'err' ? `<b style="color:var(--warn)">${h(C.err)}</b>` : `<b>클라우드 여행 ${cloud}개</b> · 실시간으로 맞추는 중`}</span>${local ? `<span>이 브라우저에만 있는 여행 <b>${local}</b>개</span><button class="btn sm pri" data-a="upAll" style="align-self:flex-start">${ic('cloud')}${local}개 모두 올리기</button>` : ''}${cloud ? `<span>공개 중인 여행 <b>${list().filter(t => t._c && t.pub).length}</b>개</span>${list().some(t => t._c && !t.pub) ? `<button class="btn sm" data-a="pubAll" style="align-self:flex-start">${ic('globe')}클라우드 여행 모두 공개하기</button>` : ''}` : ''}</div>${C.src === 'local' ? `<label>다른 기기 연결 링크<span class="hint">폰에서 이 링크를 한 번 열고 같은 구글 계정으로 로그인하면 돼요</span><div class="quick"><input value="${h(setupLink())}" readonly aria-label="다른 기기 연결 링크"><button type="button" class="btn sm" data-a="copy" data-v="${h(setupLink())}">${ic('copy')}복사</button></div></label>` : '<span class="hint">다른 기기에서도 이 사이트를 열고 같은 구글 계정으로 로그인하면 돼요.</span>'}`;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone, ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const inst = standalone ? '<p style="margin:0">지금 앱으로 쓰고 있어요 ✦ 인터넷이 약해도 한 번 열어본 일정·예약·준비물은 열려요.</p>' : C.bip ? `<p style="margin:0">홈 화면에 아이콘을 두고 앱처럼 열 수 있어요. 해외에서 데이터가 약해도 일정·예약·준비물을 볼 수 있어요.</p><div class="foot2" style="justify-content:flex-start"><button class="btn pri" data-a="install">${ic('phone')}앱으로 설치</button></div>` : ios ? '<p style="margin:0">사파리 아래쪽 <b>공유 버튼</b> → <b>홈 화면에 추가</b>를 누르면 앱처럼 쓸 수 있어요. 한 번 열어본 일정·예약·준비물은 오프라인에서도 보여요.</p>' : '<p style="margin:0">브라우저 메뉴(⋮)에서 <b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 누르면 앱처럼 쓸 수 있어요. 한 번 열어본 내용은 오프라인에서도 보여요.</p>';
  modal(`<div class="acctm"></div><h2>내 서랍<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2><section class="msec"><h3>${ic('cloud')}동기화 · 함께 편집</h3>${sync}</section><section class="msec"><h3>${ic('phone')}앱으로 쓰기</h3>${inst}</section><section class="msec"><h3>${ic('download')}백업 파일</h3><p style="margin:0" class="muted">클라우드와 별개로 가끔 파일로도 받아두면 더 안전해요.</p><div class="foot2" style="justify-content:flex-start"><button class="btn sm ghost" data-a="export">${ic('download')}백업 파일 받기</button><button class="btn sm ghost" data-a="import">${ic('upload')}가져오기</button></div></section><div class="mrow" style="font-size:13px"><span class="muted" style="flex:1">버전 ${VER}</span><button class="btn sm ghost" data-a="reload">새 버전으로 새로고침</button></div>`);
}
const RULES = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /trips/{tripId} {
      function signedIn() { return request.auth != null; }
      function me() { return request.auth.uid; }
      function isMember() { return signedIn() && me() in resource.data.members; }
      function isOwner() { return signedIn() && me() == resource.data.owner; }
      function invited() { return signedIn() && request.auth.token.email_verified == true && request.auth.token.email in resource.data.emails; }
      function tripDoc() { return get(/databases/$(database)/documents/trips/$(tripId)).data; }
      function inTrip() { return signedIn() && me() in tripDoc().members; }
      function ownsTrip() { return signedIn() && me() == tripDoc().owner; }
      function changed() { return request.resource.data.diff(resource.data).affectedKeys(); }

      // 초대받은 사람만 읽기
      allow read: if isMember() || invited();

      // 내 여행 올리기
      allow create: if signedIn()
        && request.resource.data.owner == me()
        && request.resource.data.members == [me()]
        && request.resource.data.invite is string
        && request.resource.data.invite.size() >= 16;

      allow update: if
        // 함께하는 사람이 여행 내용을 고칠 때
        (isMember()
          && changed().hasOnly(['trip', 'updatedAt', 'updatedBy'])
          && request.resource.data.updatedBy == me())
        // 만든 사람: 초대 링크 새로 만들기, 내보내기 등
        || (isOwner()
          && request.resource.data.owner == resource.data.owner
          && me() in request.resource.data.members)
        // 초대 링크로 들어오기 (링크 속 코드가 맞아야 함)
        || (signedIn() && !(me() in resource.data.members)
          && changed().hasOnly(['members', 'memberInfo', 'joins'])
          && request.resource.data.joins[me()] == resource.data.invite
          && request.resource.data.joins.diff(resource.data.joins).affectedKeys().hasOnly([me()])
          && request.resource.data.memberInfo.diff(resource.data.memberInfo).affectedKeys().hasOnly([me()])
          && request.resource.data.members.hasAll(resource.data.members)
          && request.resource.data.members.size() == resource.data.members.size() + 1
          && me() in request.resource.data.members)
        // 만든 사람이 등록해 둔 이메일로 로그인하면 들어오기
        || (invited() && !(me() in resource.data.members)
          && changed().hasOnly(['members', 'memberInfo'])
          && request.resource.data.memberInfo.diff(resource.data.memberInfo).affectedKeys().hasOnly([me()])
          && request.resource.data.members.hasAll(resource.data.members)
          && request.resource.data.members.size() == resource.data.members.size() + 1
          && me() in request.resource.data.members)
        // 여행에서 나가기
        || (isMember() && !isOwner()
          && changed().hasOnly(['members'])
          && request.resource.data.members.toSet() == resource.data.members.toSet().difference([me()].toSet()));

      // 만든 사람만 삭제
      allow delete: if isOwner();

      // 채팅: 함께하는 사람만 보고, 자기 이름으로만 쓰고, 자기 것만 지우기
      match /chat/{msgId} {
        allow read: if inTrip();
        allow create: if inTrip()
          && request.resource.data.keys().hasOnly(['by', 'n', 'at', 'text', 'ref'])
          && request.resource.data.by == request.auth.uid
          && request.resource.data.at == request.time
          && request.resource.data.text is string
          && request.resource.data.text.size() > 0
          && request.resource.data.text.size() <= 2000;
        allow delete: if inTrip() && (resource.data.by == request.auth.uid || ownsTrip());
      }

      // 수정 기록: 함께하는 사람만 보고, 자기 기록만 쓰기
      match /log/{logId} {
        allow read: if inTrip();
        allow create: if inTrip()
          && request.resource.data.by == request.auth.uid
          && request.resource.data.at == request.time;
        allow update: if inTrip()
          && resource.data.by == request.auth.uid
          && request.resource.data.by == request.auth.uid
          && request.resource.data.at == request.time;
        allow delete: if inTrip() && (resource.data.by == request.auth.uid || ownsTrip());
      }
    }

    // 공개한 여행의 보기용 사본: 누구나 읽고, 그 여행에 초대받은 사람만 쓰기
    match /pub/{tripId} {
      allow read: if true;
      allow write: if request.auth != null
        && request.auth.uid in get(/databases/$(database)/documents/trips/$(tripId)).data.members;
    }
  }
}`;
function setupModal() {
  modal(`<h2>동기화 설정하기<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2>
  <p style="margin:0">구글의 무료 저장소 <b>Firebase</b>를 내 구글 계정으로 한 번 만들어 연결해요. 무료 요금제(Spark)로 충분하고 결제 정보는 넣지 않아도 돼요.</p>
  <ol class="steps">
   <li><a href="https://console.firebase.google.com/" target="_blank" rel="noopener">Firebase 콘솔</a>에서 <b>프로젝트 만들기</b> (이름 예: travel-drawer · 애널리틱스는 꺼도 돼요)</li>
   <li>왼쪽 메뉴 <b>빌드 → Authentication → 시작하기</b> → 로그인 방법에서 <b>Google</b>을 사용 설정</li>
   <li>Authentication의 <b>설정 → 승인된 도메인</b>에 <code>${h(location.hostname)}</code> 추가</li>
   <li><b>빌드 → Firestore Database → 데이터베이스 만들기</b> → 위치 <b>asia-northeast3 (서울)</b> → <b>프로덕션 모드</b></li>
   <li>Firestore의 <b>규칙</b> 탭 내용을 모두 지우고 규칙을 붙여넣은 뒤 <b>게시</b> <button type="button" class="btn sm" data-a="copyRules">${ic('copy')}규칙 복사</button></li>
   <li><b>프로젝트 설정(톱니바퀴) → 일반 → 내 앱 → 웹(&lt;/&gt;)</b>으로 앱 추가 → 나오는 <code>firebaseConfig</code> 부분을 복사</li>
  </ol>
  <label>firebaseConfig 붙여넣기<textarea id="cfgIn" spellcheck="false" style="min-height:110px;font:13px/1.5 ui-monospace,Menlo,monospace" placeholder="const firebaseConfig = {&#10;  apiKey: &quot;...&quot;,&#10;  authDomain: &quot;...&quot;,&#10;  projectId: &quot;...&quot;,&#10;  appId: &quot;...&quot;&#10;};"></textarea></label>
  <p class="hint" style="margin:0">이 값은 사이트 주소처럼 공개돼도 괜찮은 정보예요. 여행 내용은 보안 규칙으로 초대받은 사람만 읽고 쓸 수 있어요.</p>
  <div class="foot2">${C.src === 'local' ? '<button type="button" class="btn ghost del" id="cfgDel">연결 해제</button>' : ''}<button type="button" class="btn ghost" data-a="mclose">닫기</button><button type="button" class="btn pri" id="cfgSave">연결하기</button></div>`);
  $('#cfgSave').onclick = () => {
    const c = parseCfg($('#cfgIn').value); if (!c) { toast('apiKey, projectId, appId가 들어 있는 설정을 붙여넣어주세요'); return; }
    if (C.src === 'site') { toast('이 사이트에는 이미 동기화 설정이 들어 있어요'); return; }
    localStorage.setItem('td.fb', JSON.stringify(c)); close();
    if (C.app) { location.reload(); return; }
    toast('연결했어요 · 이제 구글로 로그인해주세요'); cloudBoot().then(() => setTimeout(accountModal, 300));
  };
  const d = $('#cfgDel'); if (d) d.onclick = () => ask('이 브라우저의 동기화 연결을 해제할까요? 클라우드에 올린 여행은 그대로 남아요.', () => { localStorage.removeItem('td.fb'); location.reload(); }, '해제');
}
async function copyText(v, msg) {
  try { await navigator.clipboard.writeText(v); toast(msg || '복사했어요'); }
  catch (e) { const ta = Object.assign(document.createElement('textarea'), { value: v }); ta.style.cssText = 'position:fixed;opacity:0'; document.body.append(ta); ta.select(); try { document.execCommand('copy'); toast(msg || '복사했어요'); } catch (e2) { toast('복사하지 못했어요'); } ta.remove(); }
}
/* 앱 설치 + 오프라인 */
addEventListener('beforeinstallprompt', e => { e.preventDefault(); C.bip = e; if ($('#modal .acctm')) accountModal(); });
addEventListener('appinstalled', () => { C.bip = null; toast('앱으로 설치했어요 ✦'); });
async function install() { if (!C.bip) return; const p = C.bip; C.bip = null; close(); p.prompt(); try { await p.userChoice; } catch (e) { } }
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(e => console.warn('sw', e)));

/* 새 버전: 홈 화면 앱은 켜둔 채로 며칠씩 가서, 다시 볼 때마다 새 버전을 확인하고 손을 뗀 사이에 바꿔요 */
const VER = +((document.querySelector('script[src*="js/app.js"]')?.src.match(/v=(\d+)/) || [])[1] || 0);
const UP = { next: 0, at: 0, busy: false, shown: false };
const upIdle = () => { const a = document.activeElement, ed = a && a.matches && a.matches('input,textarea,select') && (a.value || a.closest('#app')); return !ed && !$('#modal').innerHTML && !C.pushing && !C.dirty.size && !$('#tkIn')?.value && !S.pick; };
function upApply(force) {
  if (!UP.next || (!force && !upIdle())) return false; const k = 'td.up', p = (sessionStorage.getItem(k) || '').split('|');
  if (!force && +p[0] === UP.next && Date.now() - p[1] < 6e5) return false; // 같은 버전으로 계속 새로고침하지 않게
  sessionStorage.setItem(k, UP.next + '|' + Date.now()); persist(); location.reload(); return true;
}
async function upCheck(force) {
  if (!VER || UP.busy || !navigator.onLine || (!force && Date.now() - UP.at < 6e4)) return; UP.busy = true; UP.at = Date.now();
  try { const m = (await (await fetch('./index.html', { cache: 'no-store' })).text()).match(/js\/app\.js\?v=(\d+)/); if (m && +m[1] > VER) { UP.next = +m[1]; if (!upApply() && !UP.shown) { UP.shown = true; toast('새 버전이 있어요 · 쓰던 걸 마치면 바꿔드릴게요'); } } } catch (e) { }
  UP.busy = false;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) upCheck(); });
addEventListener('pageshow', e => { if (e.persisted) upCheck(); });
setInterval(() => { if (document.hidden) return; if (UP.next) upApply(); else if (Date.now() - UP.at > 6e5) upCheck(); }, 2e4);

/* ── 여행 중 모드 ── */
const inTrip = t => { if (!t || t.wish || !t.start) return 0; const a = pd(t.start), e = pd(t.end) || a, n = today(); return n < a || n > e ? 0 : Math.round((n - a) / 864e5) + 1; };
const inKR = p => (p.lat > 34 && p.lat < 38.7 && p.lng > 124.5 && p.lng < 130) || (p.lat > 33 && p.lat <= 34 && p.lng > 125.5 && p.lng < 127.6) || (p.lat > 37.4 && p.lat < 37.6 && p.lng > 130.7 && p.lng < 131);
function navLinks(p) {
  const n = encodeURIComponent(p.name), out = [];
  if (has(p)) {
    if (inKR(p)) out.push(['카카오맵 길찾기', `https://map.kakao.com/link/to/${encodeURIComponent(p.name.replace(/,/g, ' '))},${p.lat},${p.lng}`]);
    out.push(['구글 지도 길찾기', `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=${S.mode === 'walk' ? 'walking' : 'driving'}`]);
  } else { out.push(['카카오맵에서 찾기', `https://map.kakao.com/link/search/${n}`]); out.push(['구글 지도에서 찾기', `https://www.google.com/maps/search/?api=1&query=${n}`]); }
  return out.map(([l, u], i) => `<a class="btn sm ${i ? 'ghost' : 'pri'}" href="${h(u)}" target="_blank" rel="noopener">${ic('nav')}${l}</a>`).join('');
}
const fdist = d => d < 1 ? Math.round(d * 1000 / 10) * 10 + 'm' : d.toFixed(d < 10 ? 1 : 0) + 'km';
function bookingsOn(t, dt) { if (!dt) return []; const k = iso(dt); return t.bookings.filter(b => b.date === k || (b.end && b.date && b.date < k && k <= b.end)); }
function tToday(t) {
  const live = inTrip(t), nd = nDays(t);
  if (live && !S.tdayPicked) S.tday = live; if (!S.tday || S.tday > nd) S.tday = live || 1;
  const d = S.tday, dt = dayDate(t, d), items = t.plan.filter(x => x.day === d), nxt = items.findIndex(x => !x.done), bk = bookingsOn(t, dt), done = items.filter(x => x.done).length;
  $('#tbody').innerHTML = `<div class="today">
   <div class="tdh"><div><span class="lbl">${d === live ? '<i class="ldot"></i>TODAY · 여행 중' : live ? `다른 날 보기 · 오늘은 DAY ${live}` : 'PREVIEW · 여행 중 화면 미리보기'}</span><h2>DAY ${d}${dt ? ` <small>${md(dt)} (${WD[dt.getDay()]})</small>` : ''}</h2><div class="wxbig" id="wxToday"></div></div>
   <div class="tdact"><span class="muted" style="font-size:14px">${items.length ? `${done} / ${items.length} 완료` : ''}</span><button class="btn ${S.geoW != null ? 'pri' : ''}" data-a="locate">${ic('locate')}${S.geoW != null ? (S.geo ? '내 위치 켜짐' : '위치 찾는 중…') : '내 위치 보기'}</button><button class="btn" data-a="near">${ic('compass')}지금 근처</button></div></div>
   ${nd > 1 ? `<div class="days">${Array.from({ length: nd }, (_, i) => `<button class="chip" data-a="tday" data-k="${i + 1}" aria-pressed="${d === i + 1}">DAY ${i + 1}${i + 1 === live ? ' <small>오늘</small>' : dayDate(t, i + 1) ? ` <small>${md(dayDate(t, i + 1))}</small>` : ''}</button>`).join('')}</div>` : ''}
   ${bk.length ? `<div class="tdbk">${bk.map(b => `<button class="bkm" data-a="tab" data-k="book"><span>${BT[b.type] || '📌'}</span><span><b>${h(bkTitle(b))}</b><small>${b.date === iso(dt) ? (b.time ? h(b.time) + ' ' : '') + (b.type === '숙소' ? '체크인' : b.type === '렌터카' ? '인수' : '') : b.end === iso(dt) ? (b.endTime ? h(b.endTime) + ' ' : '') + (b.type === '숙소' ? '체크아웃' : b.type === '렌터카' ? '반납' : '마지막 날') : '이용 중'}${b.code ? ' · ' + h(b.code) : ''}</small></span></button>`).join('')}</div>` : ''}
   <div class="tdgrid"><ol class="tl">${items.map((x, i) => tlItem(t, x, i, i === nxt)).join('') || `<li class="tlempty"><div class="empty">이날 일정이 아직 없어요.<button class="btn ghost" data-a="tab" data-k="plan">${ic('cal')}일정 짜러 가기</button></div></li>`}</ol><div class="mapbox tdmap" id="tdmap"></div></div>
  </div>`;
  todayMap(t, d);
  weather(t).then(w => { const el = $('#wxToday'); if (!el || !w || !dt) return; const x = w[iso(dt)]; if (!x) { el.remove(); return; } const [e, l] = WMO(x.code); el.innerHTML = `<b>${e}</b><span>${l}</span><span>${Math.round(x.max)}° / ${Math.round(x.min)}°</span>${x.rain != null ? `<span>☂ ${x.rain}%</span>` : ''}${x.src === 'ly' ? '<small>작년 이맘때</small>' : x.src === 'past' ? '<small>그날의 날씨</small>' : ''}`; el.classList.add('in'); });
}
function tlItem(t, x, i, isNext) {
  const p = x.place && pById(t, x.place), dist = S.geo && has(p) ? km(S.geo, [p.lat, p.lng]) : null;
  return `<li class="${x.done ? 'done' : ''}${isNext ? ' next' : ''}" style="--i:${i}"><button class="tick" data-a="tdone" data-id="${h(x.id)}" aria-pressed="${!!x.done}" aria-label="${h(x.title || p?.name || '일정')} ${x.done ? '완료 취소' : '완료'}">${ic('ok')}</button>
   <div class="tlb"><span class="tm">${x.time ? h(x.time) : '시간 미정'}${isNext ? '<b class="nx">NEXT</b>' : ''}${dist != null ? `<span class="dist">${ic('pin')}${fdist(dist)}</span>` : ''}</span><h3>${h(x.title || p?.name || '일정')}</h3>${p && p.name !== x.title ? `<span class="muted" style="font-size:14px">${h(p.name)}</span>` : ''}${x.memo ? `<p>${h(x.memo)}</p>` : ''}${p ? `<div class="navs">${navLinks(p)}</div>` : ''}</div></li>`;
}
function todayMap(t, d) {
  const line = dayLine(t, d), pts = line.map(x => [x.p.lat, x.p.lng]);
  mkMap($('#tdmap'), 'today', center(t), 11).then(m => {
    if (!m) return;
    line.forEach((x, i) => m.pin(pts[i], i + 1, (x.p.cat === '숙소' ? 'stay' : '') + (x.x.done ? ' done' : ''), i, { title: x.p.name }));
    if (pts.length > 1) m.line(pts, d);
    const all = S.geo ? pts.concat([S.geo]) : pts, f = () => m.fit(all, center(t), 11);
    f(); m.refresh(f); if (S.geo) m.me(S.geo);
  });
}
function locate() {
  if (S.geoW != null) { stopGeo(); tToday(T()); return; }
  if (!navigator.geolocation) { toast('이 기기에서는 위치를 쓸 수 없어요'); return; }
  S.geoW = navigator.geolocation.watchPosition(pos => {
    const ll = [pos.coords.latitude, pos.coords.longitude], moved = !S.geoR || km(S.geoR, ll) > .15; S.geo = ll;
    if (S.view !== 'trip' || S.tab !== 'today' || !T()) return;
    if (moved) { S.geoR = ll; tToday(T()); } else MAPS.today?.me?.(ll);
  }, err => { stopGeo(); toast(err.code === 1 ? '브라우저 설정에서 위치 권한을 허용해주세요' : '위치를 찾지 못했어요'); if (S.tab === 'today' && T()) tToday(T()); }, { enableHighAccuracy: true, maximumAge: 15000, timeout: 25000 });
  tToday(T());
}
function stopGeo() { if (S.geoW != null) navigator.geolocation.clearWatch(S.geoW); S.geoW = null; S.geo = null; S.geoR = null; }

/* ── 홈: 여행 중 / D-day ── */
function nowbar() {
  const el = $('#nowbar'); if (!el) return;
  const ts = list().filter(t => !t.wish && t.start), live = ts.find(inTrip);
  const up = ts.filter(t => pd(t.start) > today()).sort((a, b) => a.start.localeCompare(b.start))[0];
  if (live) {
    const d = inTrip(live), items = live.plan.filter(x => x.day === d), nx = items.find(x => !x.done);
    el.innerHTML = `<button class="now live" data-a="openToday" data-id="${h(live.id)}"><i class="ldot"></i><span class="dtx"><span class="lbl">NOW TRAVELING · DAY ${d}</span><b>${h(live.emoji)} ${h(live.name)} 여행 중</b><span>${nx ? `다음 일정 · ${nx.time ? h(nx.time) + ' ' : ''}${h(nx.title)}` : items.length ? '오늘 일정을 모두 마쳤어요 ✦' : '오늘 일정을 확인해보세요'}</span></span><span class="wxs" id="nowWx"></span><span class="go">오늘 화면 →</span></button>`;
    nowWx(live, today());
  } else if (up) {
    const n = Math.round((pd(up.start) - today()) / 864e5), pk = up.pack.length, pdn = up.pack.filter(x => x.done).length;
    el.innerHTML = `<button class="now" data-a="open" data-id="${h(up.id)}"><span class="dnum px">D-${n}</span><span class="dtx"><span class="lbl">NEXT TRIP</span><b>${h(up.emoji)} ${h(up.name)}까지 ${n}일</b><span class="muted">${h(range(up))}${pk ? ` · 준비물 ${pdn}/${pk}` : ''}${up.bookings.length ? ` · 예약 ${up.bookings.length}건` : ''}</span></span><span class="wxs" id="nowWx"></span><span class="go">열어보기 →</span></button>`;
    if (n <= 15) nowWx(up, pd(up.start));
  } else el.innerHTML = '';
}
function nowWx(t, dt) { weather(t).then(w => { const el = $('#nowWx'); const x = w && w[iso(dt)]; if (!el || !x || x.src !== 'fc') return; el.innerHTML = `<b>${WMO(x.code)[0]}</b><span>${Math.round(x.max)}°<i>/${Math.round(x.min)}°</i></span>`; el.classList.add('in'); }); }

/* ── 날씨 (Open-Meteo, 키 없이) ── */
const WMO = c => c === 0 ? ['☀️', '맑음'] : c <= 2 ? ['🌤️', '구름 조금'] : c === 3 ? ['☁️', '흐림'] : c <= 48 ? ['🌫️', '안개'] : c <= 57 ? ['🌦️', '이슬비'] : c <= 67 ? ['🌧️', '비'] : c <= 77 ? ['🌨️', '눈'] : c <= 82 ? ['🌧️', '소나기'] : c <= 86 ? ['🌨️', '눈 소나기'] : ['⛈️', '뇌우'];
const WXC = {};
function weather(t) {
  const c = center(t); if (!c || !t.start || t.wish) return Promise.resolve(null);
  const a = pd(t.start), e = pd(t.end) || a, now = today(), key = `${c[0].toFixed(2)},${c[1].toFixed(2)},${t.start},${iso(e)},${iso(now)}`;
  if (WXC[key]) return WXC[key];
  let store = {}; try { store = JSON.parse(localStorage.getItem('td.wx') || '{}'); } catch (x) { }
  if (store[key] && Date.now() - store[key].at < 3 * 36e5) return (WXC[key] = Promise.resolve(store[key].v));
  const ll = `latitude=${c[0].toFixed(3)}&longitude=${c[1].toFixed(3)}&timezone=auto`, out = {}, jobs = [];
  const q = u => fetch(u).then(r => r.ok ? r.json() : Promise.reject(r.status));
  const take = (j, src, shift) => { const d = j && j.daily; if (!d || !d.time) return; d.time.forEach((tm, i) => { if (d.temperature_2m_max[i] == null) return; let k = tm; if (shift) { const x = pd(tm); x.setFullYear(x.getFullYear() + shift); k = iso(x); } out[k] = { code: d.weather_code[i], max: d.temperature_2m_max[i], min: d.temperature_2m_min[i], rain: d.precipitation_probability_max ? d.precipitation_probability_max[i] : null, mm: d.precipitation_sum ? d.precipitation_sum[i] : null, src }; }); };
  const add = (x, n) => { const y = new Date(x); y.setDate(y.getDate() + n); return y; }, mx = (x, y) => x > y ? x : y, mn = (x, y) => x < y ? x : y, ly = x => { const y = new Date(x); y.setFullYear(y.getFullYear() - 1); return y; };
  const fLo = add(now, -14), fHi = add(now, 15);
  const s1 = mx(a, fLo), e1 = mn(e, fHi);
  if (s1 <= e1) jobs.push(q(`https://api.open-meteo.com/v1/forecast?${ll}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&start_date=${iso(s1)}&end_date=${iso(e1)}`).then(j => take(j, e1 < now ? 'past' : 'fc')));
  if (a < fLo) { const e2 = mn(e, add(fLo, -1)); jobs.push(q(`https://archive-api.open-meteo.com/v1/archive?${ll}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&start_date=${iso(a)}&end_date=${iso(e2)}`).then(j => take(j, 'past'))); }
  if (e > fHi) { const s3 = mx(a, add(fHi, 1)); jobs.push(q(`https://archive-api.open-meteo.com/v1/archive?${ll}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&start_date=${iso(ly(s3))}&end_date=${iso(ly(e))}`).then(j => take(j, 'ly', 1))); }
  return (WXC[key] = Promise.allSettled(jobs).then(() => {
    if (!Object.keys(out).length) { setTimeout(() => delete WXC[key], 10 * 6e4); return null; }
    store[key] = { at: Date.now(), v: out }; const ks = Object.keys(store); ks.slice(0, Math.max(0, ks.length - 24)).forEach(k => delete store[k]);
    try { localStorage.setItem('td.wx', JSON.stringify(store)); } catch (x) { }
    return out;
  }));
}
function fillWx(t) {
  const el = $('#wx'); if (!el) return; const id = t.id;
  weather(t).then(w => {
    const el2 = $('#wx'); if (!el2 || !w || T()?.id !== id) return; const nd = Math.min(nDays(t), 21), cells = [], srcs = new Set();
    for (let d = 1; d <= nd; d++) { const dt = dayDate(t, d), x = dt && w[iso(dt)]; if (!x) continue; srcs.add(x.src); const [e, l] = WMO(x.code); cells.push(`<span class="wc ${x.src}" style="--i:${cells.length}" title="${l}"><small>DAY ${d}</small><b>${e}</b><span>${Math.round(x.max)}°<i>/${Math.round(x.min)}°</i></span>${x.rain != null ? `<em>☂${x.rain}%</em>` : x.mm != null && x.mm >= 1 ? `<em>${Math.round(x.mm)}mm</em>` : ''}</span>`); }
    if (!cells.length) return;
    const lb = srcs.size === 1 ? { fc: '날씨 예보', ly: '작년 이맘때 날씨 · 예보는 출발 2주 전부터', past: '그날의 날씨' }[[...srcs][0]] : '날씨 · 점선은 작년 이맘때';
    el2.innerHTML = `<span class="wxl">${ic('sun')}${lb}</span>` + cells.join(''); el2.classList.add('in');
  });
}

/* ── 예약 ── */
/* ── 예약: 종류별 항목과 카드 ── */
const BK = {
  항공: { e: '✈️', c: 'fl', when: ['출발', '도착'], name: ['이름', '비워두면 편명·구간으로 채워요'], where: null, f: [['airline', '항공사', '대한항공'], ['flight', '편명', 'KE1201', 'caps'], ['from', '출발 공항', '김포 (GMP)'], ['to', '도착 공항', '제주 (CJU)'], ['terminal', '터미널·게이트', '국내선 3층'], ['seat', '좌석', '32A, 32B'], ['bag', '수하물', '위탁 15kg'], ['pax', '탑승자', '민경, 승호']] },
  숙소: { e: '🏨', c: 'st', when: ['체크인', '체크아웃'], name: ['숙소 이름', '오션뷰 호텔'], where: ['주소', '서귀포시 …'], f: [['room', '객실', '디럭스 더블'], ['guests', '인원', '2명'], ['meal', '조식', '포함'], ['site', '예약한 곳', '아고다'], ['phone', '숙소 연락처', '064-000-0000', 'tel']] },
  렌터카: { e: '🚗', c: 'car', when: ['인수', '반납'], name: ['이름', '비워두면 업체·차종으로 채워요'], where: null, f: [['company', '업체', '제주엔젤렌트카'], ['car', '차종', '아반떼'], ['pickup', '인수 장소', '공항 5구역 셔틀'], ['dropoff', '반납 장소', '인수 장소와 같음'], ['ins', '보험', '완전자차'], ['phone', '업체 연락처', '', 'tel']] },
  교통: { e: '🚆', c: 'tr2', when: ['출발', '도착'], name: ['이름', '비워두면 편명·구간으로 채워요'], where: null, f: [['mode', '종류', 'KTX · 버스 · 배'], ['number', '편명·열차', 'KTX 101', 'caps'], ['from', '출발', '서울역'], ['to', '도착', '부산역'], ['seat', '좌석', '5호차 12A']] },
  '투어·입장': { e: '🎟️', c: 'tour', when: ['날짜', '끝나는 날'], name: ['이름', '한라산 소주공장 투어'], where: ['장소', ''], f: [['guests', '인원', '2명'], ['meet', '만나는 곳', '정문 매표소 앞'], ['site', '예약한 곳', '클룩 · 마이리얼트립']] },
  식당: { e: '🍽️', c: 'food', when: ['날짜'], name: ['식당 이름', '자매국수'], where: ['주소·위치', ''], f: [['guests', '인원', '2명'], ['site', '예약 앱', '캐치테이블'], ['phone', '연락처', '', 'tel']] },
  기타: { e: '📌', c: 'etc', when: ['날짜', '끝나는 날'], name: ['이름', ''], where: ['장소', ''], f: [] }
};
const BT = Object.fromEntries(Object.entries(BK).map(([k, v]) => [k, v.e]));
const BLB = Object.fromEntries(Object.entries(BK).map(([k, v]) => [k, v.when]));
const BEXP = { 항공: '항공', 숙소: '숙소', 렌터카: '교통', 교통: '교통', '투어·입장': '관광·체험', 식당: '식비', 기타: '기타' };
const apt = s => { const m = String(s || '').match(/\(([A-Z]{3})\)|\b([A-Z]{3})\b/); return m ? (m[1] || m[2]) : ''; };
const placeName = s => String(s || '').replace(/\s*\([^)]*\)\s*/g, ' ').trim();
const bkTitle = b => {
  const f = b.f || {}; if (b.title) return b.title;
  if (b.type === '항공' || b.type === '교통') { const no = [f.airline || f.mode, f.flight || f.number].filter(Boolean).join(' '), rt = f.from && f.to ? `${placeName(f.from)} → ${placeName(f.to)}` : ''; return [no, rt].filter(Boolean).join(' · ') || b.type; }
  if (b.type === '렌터카') return [f.company, f.car].filter(Boolean).join(' · ') || '렌터카';
  return b.type;
};
const nightsOf = b => { const a = pd(b.date), e = pd(b.end); return a && e ? Math.max(0, Math.round((e - a) / 864e5)) : 0; };
const dlabel = s => { const d = pd(s); return d ? `${md(d)} (${WD[d.getDay()]})` : ''; };
const kv = (l, v, tel) => v ? (tel ? `<a class="kv" href="tel:${h(v.replace(/[^\d+]/g, ''))}"><small>${h(l)}</small>${h(v)}</a>` : `<span class="kv"><small>${h(l)}</small>${h(v)}</span>`) : '';
const bkPrice = b => { if (!(+b.price > 0)) return ''; const c = b.cur || 'KRW'; return c === 'KRW' ? won(b.price) : fmtC(b.price, c); };

function tBook(t) {
  const cnt = {}; t.bookings.forEach(b => { cnt[b.type] = (cnt[b.type] || 0) + 1; });
  const types = Object.keys(BK).filter(k => cnt[k]); if (S.bkType !== 'all' && !cnt[S.bkType]) S.bkType = 'all';
  const sorted = arr => arr.slice().sort((a, b) => ((a.date || '9999') + (a.time || '')).localeCompare((b.date || '9999') + (b.time || '')));
  const sum = arr => { const k = arr.filter(b => +b.price > 0 && (!b.cur || b.cur === 'KRW')).reduce((a, b) => a + +b.price, 0); return k ? `합계 ${won(k)}` : ''; };
  const summary = (k, arr) => [k === '숙소' ? (n => n ? `총 ${n}박` : '')(arr.reduce((a, b) => a + nightsOf(b), 0)) : k === '렌터카' ? (n => n ? `${n + 1}일 이용` : '')(arr.reduce((a, b) => a + nightsOf(b), 0)) : '', sum(arr)].filter(Boolean).join(' · ');
  let i = 0; const group = k => { const arr = sorted(t.bookings.filter(b => b.type === k)); return `<section class="bkg"><h3 class="bkgh"><span>${BK[k].e}</span>${h(k)}<small>${arr.length}</small>${summary(k, arr) ? `<span class="hint">${h(summary(k, arr))}</span>` : ''}<button class="btn sm ghost" data-a="addBook" data-k="${h(k)}">${ic('plus')}${h(k)} 추가</button></h3><div class="tickets">${arr.map(b => ticket(b, i++)).join('')}</div></section>`; };
  const body = !t.bookings.length ? `<div class="empty">${ic('ticket')}<b style="color:var(--ink)">아직 담은 예약이 없어요</b><p style="margin:0">항공권, 숙소, 렌터카 예약을 담아두면 종류별로 정리되고, 여행 당일 ‘오늘’ 화면에도 나타나요.</p><div class="bkquick">${Object.entries(BK).slice(0, 4).map(([k, v]) => `<button class="btn" data-a="addBook" data-k="${h(k)}">${v.e} ${h(k)}</button>`).join('')}</div></div>`
    : S.bkType === 'all' ? types.map(group).join('') : group(S.bkType);
  $('#tbody').innerHTML = `<div class="bookh"><div><span class="hint">MY BOOKINGS</span><h2>예약 모아보기</h2><span class="muted" style="font-size:14px">종류별로 필요한 정보만 담아요. 예약 번호는 누르면 복사돼요.</span></div><button class="btn pri" data-a="addBook" data-k="${S.bkType !== 'all' ? h(S.bkType) : ''}">${ic('plus')}예약 추가</button></div>
  ${types.length > 1 ? `<div class="bkf" role="tablist" aria-label="예약 종류">${[['all', '전체', '', t.bookings.length], ...types.map(k => [k, k, BK[k].e, cnt[k]])].map(([k, l, e, n]) => `<button class="chip" role="tab" data-a="bkType" data-k="${h(k)}" aria-pressed="${S.bkType === k}" aria-selected="${S.bkType === k}">${e ? e + ' ' : ''}${h(l)} <small>${n}</small></button>`).join('')}</div>` : ''}
  ${(n => n ? `<div class="bkplan">${ic('cal')}<span>일정표에 아직 안 들어간 예약이 <b>${n}건</b> 있어요</span><button class="btn sm pri" data-a="bkPlanAll">일정표에 넣기</button></div>` : '')(t.bookings.filter(b => b.type !== '숙소' && !b.noPlan && inTripDay(t, b.date) && !t.plan.some(x => x.bk === b.id)).length)}
  <div class="bkbody">${body}</div>
  <section class="paper bookmemo" style="margin:22px 0 32px"><h2>예약 메모</h2><textarea id="booking" class="lined" placeholder="카드에 담기 애매한 예약 정보, 결제 내역, 연락처…" aria-label="예약 메모">${h(t.booking)}</textarea></section>`;
}
function ticket(b, i) {
  const s = BK[b.type] || BK.기타, f = b.f || {}, dt = pd(b.date), n = dt ? Math.round((dt - today()) / 864e5) : null, lb = s.when;
  const when = (lab, d, tm) => `<span><small>${lab}</small><b>${d ? dlabel(d) : '날짜 미정'}</b>${tm ? `<i>${h(tm)}</i>` : ''}</span>`;
  let main;
  if ((b.type === '항공' || b.type === '교통') && (f.from || f.to)) {
    const ca = apt(f.from), cb = apt(f.to), sameDay = !b.end || b.end === b.date;
    main = `<span class="lbl">${h([b.type, f.airline || f.mode, f.flight || f.number].filter(Boolean).join(' · '))}</span>${b.title ? `<h3>${h(b.title)}</h3>` : ''}
    <div class="route"><div><b class="ap ${ca ? '' : 'nm'}">${h(ca || placeName(f.from) || '?')}</b>${ca ? `<small>${h(placeName(f.from))}</small>` : ''}<i>${dt ? dlabel(b.date) : '날짜 미정'}${b.time ? ' ' + h(b.time) : ''}</i></div><span class="rline"><span>${s.e}</span></span><div class="to"><b class="ap ${cb ? '' : 'nm'}">${h(cb || placeName(f.to) || '?')}</b>${cb ? `<small>${h(placeName(f.to))}</small>` : ''}<i>${!sameDay ? dlabel(b.end) + ' ' : ''}${h(b.endTime || '')}</i></div></div>
    <div class="kvs">${kv('좌석', f.seat)}${kv('수하물', f.bag)}${kv('탑승자', f.pax)}${kv('터미널', f.terminal)}</div>`;
  } else if (b.type === '숙소') {
    const nn = nightsOf(b);
    main = `<span class="lbl">숙소${f.site ? ' · ' + h(f.site) : ''}</span><h3>${h(bkTitle(b))}</h3>${b.where ? `<span class="muted" style="font-size:14px">${ic('pin', 'i', 'width:14px;height:14px;vertical-align:-2px')} ${h(b.where)}</span>` : ''}
    <div class="stay">${when('체크인', b.date, b.time)}<span class="nights">${nn ? nn + '박' : '—'}</span>${when('체크아웃', b.end, b.endTime)}</div>
    <div class="kvs">${kv('객실', f.room)}${kv('인원', f.guests)}${kv('조식', f.meal)}${kv('연락처', f.phone, 1)}</div>`;
  } else if (b.type === '렌터카') {
    main = `<span class="lbl">렌터카${f.company && b.title ? ' · ' + h(f.company) : ''}</span><h3>${h(bkTitle(b))}</h3>
    <div class="tkd">${when('인수', b.date, b.time).replace('</span>', f.pickup ? `<em>${h(f.pickup)}</em></span>` : '</span>')}${b.end || b.endTime ? when('반납', b.end, b.endTime).replace('</span>', f.dropoff ? `<em>${h(f.dropoff)}</em></span>` : '</span>') : ''}</div>
    <div class="kvs">${kv('보험', f.ins)}${kv('연락처', f.phone, 1)}</div>`;
  } else {
    main = `<span class="lbl">${h(b.type)}${f.site ? ' · ' + h(f.site) : ''}</span><h3>${h(bkTitle(b))}</h3>${b.where ? `<span class="muted" style="font-size:14px">${ic('pin', 'i', 'width:14px;height:14px;vertical-align:-2px')} ${h(b.where)}</span>` : ''}
    <div class="tkd">${when(lb[0], b.date, b.time)}${lb[1] && (b.end || b.endTime) ? when(lb[1], b.end, b.endTime) : ''}</div>
    <div class="kvs">${kv('인원', f.guests)}${kv('만나는 곳', f.meet)}${kv('연락처', f.phone, 1)}</div>`;
  }
  const pr = bkPrice(b);
  return `<article class="tk ${s.c}" style="--i:${i}"><div class="tkl"><span class="tke">${s.e}</span>${main}${b.memo ? `<p>${h(b.memo)}</p>` : ''}</div>
  <div class="tkr"><span class="lbl">예약 번호</span>${b.code ? `<button class="code" data-a="copy" data-v="${h(b.code)}" aria-label="예약 번호 ${h(b.code)} 복사">${h(b.code)}${ic('copy', 'i', 'width:14px;height:14px')}</button>` : '<span class="muted">없음</span>'}${pr ? `<span class="tkp">${h(pr)}${b.cur && b.cur !== 'KRW' && T() && krwPer(b.cur, T()) ? `<small>≈ ${won(Math.round(b.price * krwPer(b.cur, T())))}</small>` : ''}</span>` : ''}${n != null && n >= 0 ? `<b class="tkdd px">${n ? 'D-' + n : 'TODAY'}</b>` : n != null ? (b.end && pd(b.end) >= today() ? '<b class="tkdd px">NOW</b>' : '<span class="tkdone">지난 예약</span>') : ''}<div class="tkb">${b.link && /^https?:\/\//.test(b.link) ? `<a class="ib" href="${h(b.link)}" target="_blank" rel="noopener" aria-label="예약 페이지 열기">${ic('link')}</a>` : ''}<button class="ib" data-a="editBook" data-id="${h(b.id)}" aria-label="예약 수정">${ic('edit')}</button></div></div></article>`;
}
/* ── 항공·교통 예약 → 일정표 ── */
const tmin = s => { const m = String(s || '').match(/(\d{1,2}):(\d{2})/); return m ? +m[1] * 60 + +m[2] : null; };
function insertByTime(t, it) {
  const v = tmin(it.time); let idx = -1, last = -1;
  t.plan.forEach((x, i) => { if (x.day !== it.day) return; last = i; if (idx < 0 && v != null) { const xv = tmin(x.time); if (xv != null && xv > v) idx = i; } });
  if (idx < 0) idx = last >= 0 ? last + 1 : t.plan.length;
  t.plan.splice(idx, 0, it);
}
function matchPlace(t, s, rail) {
  const code = apt(s), nm = placeName(s).replace(/(국제)?(공항|역|터미널)$/, '').trim(); if (!nm && !code) return '';
  const hub = rail ? /역|터미널|항|station|terminal|port/i : /공항|airport/i;
  const c = t.places.filter(p => (code && (p.name + ' ' + (p.addr || '')).includes(code)) || (nm.length >= 2 && p.name.includes(nm) && (p.cat === '교통' || hub.test(p.name))));
  c.sort((a, b) => hub.test(b.name) - hub.test(a.name)); return c[0] ? c[0].id : '';
}
function placeByName(t, s) { const n = String(s || '').trim(); if (n.length < 2) return ''; const p = t.places.find(p => p.name === n) || t.places.find(p => p.name.includes(n) || (p.name.length >= 2 && n.includes(p.name))); return p ? p.id : ''; }
const inTripDay = (t, s) => { const d = pd(s); if (!d || !t.start) return 0; const n = Math.round((d - pd(t.start)) / 864e5) + 1; return n >= 1 && n <= nDays(t) ? n : 0; };
const unlinkOrDrop = (t, keep) => { t.plan = t.plan.filter(x => { if (!x.bk || keep(x)) return true; if (x.bkAdopt) { delete x.bk; delete x.bkk; delete x.bkAdopt; return true; } return false; }); };
function syncBkPlan(t, b, on) {
  const had = t.plan.some(x => x.bk === b.id);
  if (!on || b.type === '숙소') { unlinkOrDrop(t, x => x.bk !== b.id); return had ? 'removed' : ''; }
  if (!t.start) return 'nodate';
  const f = b.f || {}, e = BK[b.type].e, want = [], j = a => a.filter(Boolean).join(' · '), code = b.code && `예약번호 ${b.code}`;
  const add = (k, ds, tm, title, place, memo) => { const day = inTripDay(t, ds); if (day) want.push({ k, day, time: tm || '', title, place: place || '', memo: memo || '' }); };
  if (b.type === '항공' || b.type === '교통') {
    const no = f.flight || f.number || '', fr = placeName(f.from), to = placeName(f.to), rail = b.type === '교통';
    add('dep', b.date, b.time, `${e} ${fr && to ? `${fr} → ${to}` : b.title || b.type} 출발`, matchPlace(t, f.from, rail), j([no, code, f.terminal, f.seat && `좌석 ${f.seat}`]));
    if (b.endTime) add('arr', b.end || b.date, b.endTime, `${e} ${to || b.title || '목적지'} 도착`, matchPlace(t, f.to, rail), j([no, f.bag && `수하물 ${f.bag}`]));
  } else if (b.type === '렌터카') {
    add('dep', b.date, b.time, `${e} 렌터카 인수`, placeByName(t, f.pickup) || placeByName(t, f.company), j([f.company, f.car, f.pickup, code]));
    if (b.end || b.endTime) add('arr', b.end || b.date, b.endTime, `${e} 렌터카 반납`, placeByName(t, f.dropoff) || placeByName(t, f.company), j([f.dropoff, f.company]));
  } else if (b.type === '식당') {
    add('dep', b.date, b.time, `${e} ${bkTitle(b)}`, placeByName(t, b.title) || placeByName(t, b.where), j([`예약${f.guests ? ' ' + f.guests : ''}`, f.site, code]));
  } else {
    add('dep', b.date, b.time, `${e} ${bkTitle(b)}`, placeByName(t, b.title) || placeByName(t, b.where), j([f.guests, f.meet && `만나는 곳 ${f.meet}`, code]));
  }
  unlinkOrDrop(t, x => x.bk !== b.id || want.some(w => w.k === x.bkk));
  let added = 0, linked = 0;
  const place2 = (x, w) => { const moved = x.day !== w.day || (w.time && x.time !== w.time); x.day = w.day; if (w.time) x.time = w.time; if (moved) { t.plan = t.plan.filter(y => y !== x); insertByTime(t, x); } };
  for (const w of want) {
    const ex = t.plan.find(x => x.bk === b.id && x.bkk === w.k);
    if (ex) { if (!ex.bkAdopt) Object.assign(ex, { title: w.title, place: w.place || ex.place || '', memo: w.memo }); place2(ex, w); continue; }
    const wv = tmin(w.time), near = x => { const xv = tmin(x.time); return wv == null || xv == null || Math.abs(xv - wv) <= 90; };
    const cand = w.place && t.plan.find(x => !x.bk && x.day === w.day && x.place === w.place && near(x));
    if (cand) { Object.assign(cand, { bk: b.id, bkk: w.k, bkAdopt: true, memo: cand.memo && w.memo && !cand.memo.includes(w.memo) ? cand.memo + ' · ' + w.memo : cand.memo || w.memo }); place2(cand, w); linked++; continue; }
    insertByTime(t, { id: uid(), day: w.day, time: w.time, title: w.title, place: w.place, memo: w.memo, bk: b.id, bkk: w.k }); added++;
  }
  return !want.length ? (had ? 'removed-out' : 'outside') : added && linked ? 'both' : added ? 'added' : linked ? 'linked' : 'updated';
}
const BKPN = { both: ' · 일정표에 넣고, 이미 있던 일정은 예약과 연결했어요', linked: ' · 일정표에 이미 있던 일정과 연결했어요', added: ' · 일정표에도 넣었어요', updated: ' · 일정표도 맞춰 고쳤어요', removed: ' · 일정표에서 뺐어요', 'removed-out': ' · 여행 기간 밖이라 일정표에서 뺐어요', outside: ' · 여행 기간 밖 날짜라 일정표엔 안 넣었어요', nodate: ' · 여행 날짜가 없어 일정표엔 못 넣었어요' };
function bookingForm(b, type0) {
  const t = T(), isNew = !b, lc = t.budget.cur || guessCur(t);
  const d = clone(b || { id: uid(), type: BK[type0] ? type0 : '항공', title: '', code: '', date: t.start || '', time: '', end: '', endTime: '', where: '', link: '', memo: '', f: {} }); d.f = d.f || {};
  const collect = () => { if (!$('#bf')) return; const v = k => ($('#b_' + k) ? $('#b_' + k).value.trim() : d[k] || ''); ['title', 'code', 'date', 'time', 'end', 'endTime', 'where', 'link', 'memo', 'price'].forEach(k => { if ($('#b_' + k)) d[k] = v(k); }); if ($('#b_cur')) d.cur = $('#b_cur').value; $$('#bf [data-f]').forEach(el => { d.f[el.dataset.f] = el.value.trim(); }); if ($('#b_exp')) d._exp = $('#b_exp').checked; if ($('#b_plan')) d._plan = $('#b_plan').checked; };
  const draw = () => {
    const s = BK[d.type], expOn = d._exp ?? (isNew || !!d.exp);
    const fld = ([k, l, ph, kind]) => `<label>${h(l)}<input data-f="${k}" value="${h(d.f[k] || '')}" placeholder="${h(ph || '')}"${kind === 'caps' ? ' autocapitalize="characters" spellcheck="false"' : kind === 'tel' ? ' type="tel" inputmode="tel"' : ''}></label>`;
    modal(`<h2>${isNew ? '예약 담기' : '예약 수정'}<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2><form id="bf">
    <div class="seg2" id="btype" role="radiogroup" aria-label="예약 종류">${Object.entries(BK).map(([k, v]) => `<button type="button" class="chip" role="radio" data-t="${h(k)}" aria-pressed="${d.type === k}" aria-checked="${d.type === k}">${v.e} ${h(k)}</button>`).join('')}</div>
    <label>${h(s.name[0])}<input id="b_title" value="${h(d.title)}" placeholder="${h(s.name[1])}" ${['항공', '렌터카', '교통'].includes(d.type) ? '' : 'required'}></label>
    ${s.f.length ? `<div class="bfx">${s.f.map(fld).join('')}</div>` : ''}
    <div class="g2"><label>${h(s.when[0])}<input id="b_date" type="date" value="${h(d.date)}"></label><label>시간<input id="b_time" value="${h(d.time)}" placeholder="09:30"></label></div>
    ${s.when[1] ? `<div class="g2"><label>${h(s.when[1])}<input id="b_end" type="date" value="${h(d.end)}"></label><label>시간<input id="b_endTime" value="${h(d.endTime)}" placeholder="11:00"></label></div>` : ''}
    ${s.where ? `<label>${h(s.where[0])}<input id="b_where" value="${h(d.where)}" placeholder="${h(s.where[1])}"></label>` : ''}
    <label>예약 번호<input id="b_code" value="${h(d.code)}" placeholder="예약 번호나 확인 코드" autocapitalize="characters" spellcheck="false"></label>
    <div class="g2 bfp"><label>금액<input id="b_price" type="number" inputmode="decimal" min="0" step="any" value="${h(d.price || '')}" placeholder="선택"></label><label>통화<select id="b_cur"><option value="KRW" ${(d.cur || 'KRW') === 'KRW' ? 'selected' : ''}>KRW</option>${lc !== 'KRW' ? `<option value="${lc}" ${d.cur === lc ? 'selected' : ''}>${lc}</option>` : ''}</select></label></div>
    <label class="chk"><input type="checkbox" id="b_exp" ${expOn ? 'checked' : ''}>${d.exp ? '예산의 지출 내역도 같이 고치기' : '금액이 있으면 예산의 지출 내역에도 넣기'}</label>${d.type !== '숙소' ? `<label class="chk"><input type="checkbox" id="b_plan" ${(d._plan ?? !d.noPlan) ? 'checked' : ''}>${{ 항공: '출발·도착을', 교통: '출발·도착을', 렌터카: '인수·반납을' }[d.type] || '예약 시간을'} 일정표에도 넣기 <span class="hint">예약을 고치면 일정도 같이 바뀌어요</span></label>` : ''}
    <label>예약 페이지 링크<input id="b_link" type="url" value="${h(d.link)}" placeholder="https://"></label>
    <label>메모<textarea id="b_memo" style="min-height:70px" placeholder="환불 규정, 준비할 것…">${h(d.memo)}</textarea></label>
    <div class="foot2">${isNew ? '' : `<button type="button" class="btn ghost del" data-a="delBook" data-id="${h(d.id)}">예약 삭제</button>`}<button type="button" class="btn ghost" data-a="mclose">취소</button><button class="btn pri" type="submit">${isNew ? '담기' : '저장'}</button></div></form>`);
    $('#btype').onclick = e => { const x = e.target.closest('[data-t]'); if (!x || x.dataset.t === d.type) return; collect(); d.type = x.dataset.t; draw(); };
    $('#bf').onsubmit = async e => {
      e.preventDefault(); collect();
      if (d._exp && +d.price > 0 && (d.cur || 'KRW') !== 'KRW' && !krwPer(d.cur, t)) { const sb = $('#bf button[type=submit]'); if (sb) { sb.disabled = true; sb.textContent = '환율 확인 중…'; } S.fx = (await fxRates()) || false; }
      const keep = Object.fromEntries(Object.entries(d.f).filter(([k, v]) => v && BK[d.type].f.some(x => x[0] === k)));
      const out = { id: d.id, type: d.type, title: d.title, code: d.code, date: d.date, time: d.time, end: BK[d.type].when[1] ? d.end : '', endTime: BK[d.type].when[1] ? d.endTime : '', where: BK[d.type].where ? d.where : '', link: /^https?:\/\//.test(d.link) ? d.link : '', memo: d.memo, f: keep };
      if (+d.price > 0) { out.price = +d.price; out.cur = d.cur || 'KRW'; }
      if (out.end && out.date && out.end < out.date) out.end = out.date;
      if (!out.title && !['항공', '렌터카', '교통'].includes(out.type)) { toast('이름을 적어주세요'); return; }
      let note = '';
      if (d.exp) out.exp = d.exp;
      if (d._exp && out.price) {
        const r = krwPer(out.cur, t);
        if (!r) note = ' · 환율이 없어 지출에는 넣지 못했어요';
        else { let it = out.exp && t.budget.items.find(x => x.id === out.exp); if (!it) { it = { id: uid() }; t.budget.items.push(it); out.exp = it.id; } Object.assign(it, { label: bkTitle(out), amount: Math.round(out.price * r), cat: BEXP[out.type] || '기타', date: fd(pd(out.date) || today()) }); if (out.cur !== 'KRW') { it.cur = out.cur; it.orig = out.price; } else { delete it.cur; delete it.orig; } note = ' · 지출 내역에도 넣었어요'; }
      }
      if (out.type !== '숙소') { const on = d._plan ?? !d.noPlan; if (!on) out.noPlan = true; note += BKPN[syncBkPlan(t, out, on)] || ''; } else if (t.plan.some(x => x.bk === out.id)) { syncBkPlan(t, out, false); note += BKPN.removed; }
      const ix = t.bookings.findIndex(x => x.id === out.id); if (ix >= 0) t.bookings[ix] = out; else t.bookings.push(out);
      save(t); close(); render(); toast((isNew ? '예약을 담았어요 ✦' : '저장했어요') + note);
    };
  };
  draw();
}

/* ── 환율 + 정산 ── */
const CURS = { KRW: '원', VND: '베트남 동', JPY: '일본 엔', USD: '미국 달러', EUR: '유로', THB: '태국 바트', TWD: '대만 달러', CNY: '중국 위안', HKD: '홍콩 달러', SGD: '싱가포르 달러', PHP: '필리핀 페소', MYR: '말레이시아 링깃', IDR: '인도네시아 루피아', GBP: '영국 파운드', AUD: '호주 달러', CAD: '캐나다 달러', CHF: '스위스 프랑' };
const NODEC = ['KRW', 'VND', 'JPY', 'IDR'];
const fmtC = (n, c) => (Number(n) || 0).toLocaleString('ko-KR', { maximumFractionDigits: NODEC.includes(c) ? 0 : 2 }) + ' ' + c;
function guessCur(t) {
  const c = center(t); if (!c) return 'KRW'; const p = { lat: c[0], lng: c[1] }; if (inKR(p)) return 'KRW';
  const box = [['JPY', 24, 46, 128.5, 146], ['VND', 8, 23.5, 102, 110], ['THB', 5.5, 20.5, 97, 105.7], ['TWD', 21.8, 25.4, 119.9, 122.1], ['HKD', 22.1, 22.6, 113.8, 114.5], ['SGD', 1.2, 1.5, 103.6, 104.1], ['PHP', 4.5, 21, 116, 127], ['MYR', 0.8, 7.5, 99.5, 119.5], ['IDR', -11, 6, 95, 141], ['CNY', 18, 54, 73, 135], ['GBP', 49.8, 59, -8.5, 2], ['CHF', 45.8, 47.8, 5.9, 10.5], ['EUR', 35, 71, -10, 30], ['AUD', -44, -10, 112, 154], ['CAD', 49, 72, -141, -52], ['USD', 18, 72, -180, -65]];
  for (const [k, a1, a2, o1, o2] of box) if (p.lat >= a1 && p.lat <= a2 && p.lng >= o1 && p.lng <= o2) return k; return 'USD';
}
async function fxRates() {
  try { const s = JSON.parse(localStorage.getItem('td.fx') || 'null'); if (s && Date.now() - s.at < 6 * 36e5) return s; } catch (e) { }
  const map = j => ({ date: j.date, r: j.krw });
  const srcs = [['https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/krw.json', map], ['https://latest.currency-api.pages.dev/v1/currencies/krw.json', map], ['https://open.er-api.com/v6/latest/KRW', j => ({ date: j.time_last_update_unix ? iso(new Date(j.time_last_update_unix * 1000)) : '', r: Object.fromEntries(Object.entries(j.rates || {}).map(([k, v]) => [k.toLowerCase(), v])) })]];
  for (const [u, f] of srcs) { try { const r = await fetch(u); if (!r.ok) continue; const v = f(await r.json()); if (v.r && v.r.usd) { const s = { at: Date.now(), ...v }; try { localStorage.setItem('td.fx', JSON.stringify(s)); } catch (e) { } return s; } } catch (e) { } }
  try { return JSON.parse(localStorage.getItem('td.fx') || 'null'); } catch (e) { return null; }
}
const krwPer = (cur, t) => cur === 'KRW' ? 1 : (t.budget.fx && +t.budget.fx[cur]) || (S.fx && S.fx.r && S.fx.r[cur.toLowerCase()] ? 1 / S.fx.r[cur.toLowerCase()] : null);
const rateTxt = (cur, r) => { const u = r < .1 ? 1000 : r < 1 ? 100 : 1; return `${u.toLocaleString('ko-KR')} ${cur} = ${(r * u).toLocaleString('ko-KR', { maximumFractionDigits: r * u < 100 ? 2 : 0 })}원`; };
function settle(t) {
  const ppl = t.people, paid = {}, share = {}; ppl.forEach(p => { paid[p] = 0; share[p] = 0; }); let skipped = 0;
  t.budget.items.forEach(x => { const a = +x.amount || 0; if (!x.payer || !(x.payer in paid)) { skipped++; return; } const sp = (x.split && x.split.length ? x.split : ppl).filter(p => p in paid); if (!sp.length) return; paid[x.payer] += a; sp.forEach(p => share[p] += a / sp.length); });
  const cr = [], db = []; ppl.forEach(p => { const v = paid[p] - share[p]; if (v > .5) cr.push([p, v]); else if (v < -.5) db.push([p, -v]); });
  cr.sort((a, b) => b[1] - a[1]); db.sort((a, b) => b[1] - a[1]); const tr = []; let i = 0, j = 0;
  while (i < db.length && j < cr.length) { const m = Math.min(db[i][1], cr[j][1]); if (Math.round(m)) tr.push([db[i][0], cr[j][0], Math.round(m)]); db[i][1] -= m; cr[j][1] -= m; if (db[i][1] < .5) i++; if (cr[j][1] < .5) j++; }
  return { paid, share, tr, skipped };
}
function settleBox(t) {
  const ppl = t.people;
  if (ppl.length < 2) return `<section class="paper settle"><span class="hint">SPLIT THE BILL</span><h2>정산</h2><p class="muted" style="margin:0">여행 정보(연필 버튼)의 ‘함께하는 사람’에 이름을 적으면, 누가 누구에게 얼마를 보내면 되는지 계산해드려요.</p><button class="btn sm ghost" data-a="editTrip" style="align-self:flex-start">${ic('edit')}함께하는 사람 적기</button></section>`;
  const { paid, share, tr, skipped } = settle(t), any = t.budget.items.some(x => x.payer);
  return `<section class="paper settle"><span class="hint">SPLIT THE BILL</span><h2>정산</h2><div class="ppl">${ppl.map(p => { const d = paid[p] - share[p]; return `<div><b>${h(p)}</b><span>낸 돈 ${won(Math.round(paid[p]))}</span><span>쓴 몫 ${won(Math.round(share[p]))}</span><em class="${d > .5 ? 'plus' : d < -.5 ? 'minus' : ''}">${d > .5 ? won(Math.round(d)) + ' 받기' : d < -.5 ? won(Math.round(-d)) + ' 보내기' : '딱 맞아요'}</em></div>`; }).join('')}</div>${tr.length ? `<div class="trs">${tr.map(([a, b2, v], i) => `<div class="trf" style="--i:${i}"><b>${h(a)}</b><span class="arr">→</span><b>${h(b2)}</b><strong>${won(v)}</strong></div>`).join('')}</div><button class="btn sm" data-a="copySettle" style="align-self:flex-start">${ic('copy')}정산 내용 복사</button>` : `<p class="muted" style="margin:0">${any ? '모두 똑같이 냈어요. 보낼 돈이 없어요 ✦' : '지출을 추가할 때 ‘결제한 사람’을 고르면 정산이 계산돼요.'}</p>`}${skipped && any ? `<span class="hint">결제한 사람이 없는 지출 ${skipped}건은 정산에서 빠졌어요.</span>` : ''}</section>`;
}
function settleText(t) { const { tr } = settle(t), sp = t.budget.items.reduce((a, x) => a + (+x.amount || 0), 0); return `[${t.name} 여행 정산]\n총 지출 ${won(sp)}\n` + (tr.length ? tr.map(([a, b, v]) => `${a} → ${b} ${won(v)}`).join('\n') : '보낼 돈이 없어요') + '\n— 여행서랍'; }

/* ── 동선 자동 정리 ── */
function optimizeDay(t, d, fixFirst, fixLast) {
  const items = t.plan.filter(x => x.day === d);
  const idx = items.map((x, i) => ({ x, i, p: x.place && pById(t, x.place) })).filter(o => has(o.p) && nearC(t, o.p));
  if (idx.length < 3) return null;
  const pts = idx.map(o => [o.p.lat, o.p.lng]), n = idx.length, M = pts.map(a => pts.map(b => km(a, b)));
  const len = ord => ord.reduce((s, k, i) => i ? s + M[ord[i - 1]][k] : 0, 0);
  const s = fixFirst ? 0 : null, e = fixLast ? n - 1 : null, free = [...Array(n).keys()].filter(k => k !== s && k !== e);
  let best = null;
  for (const s0 of s != null ? [s] : free) {
    const rest = free.filter(k => k !== s0), ord = [s0];
    while (rest.length) { const last = ord[ord.length - 1]; let bi = 0; rest.forEach((k, j) => { if (M[last][k] < M[last][rest[bi]]) bi = j; }); ord.push(rest.splice(bi, 1)[0]); }
    if (e != null) ord.push(e);
    const lo = s != null ? 1 : 0, hi = e != null ? n - 2 : n - 1; let imp = true, guard = 0;
    while (imp && guard++ < 200) { imp = false; for (let i = lo; i < hi; i++) for (let j = i + 1; j <= hi; j++) { const c = ord.slice(0, i).concat(ord.slice(i, j + 1).reverse(), ord.slice(j + 1)); if (len(c) < len(ord) - 1e-9) { ord.splice(0, n, ...c); imp = true; } } }
    if (!best || len(ord) < len(best)) best = ord.slice();
  }
  const before = len([...Array(n).keys()]), after = len(best);
  return { idx, order: best.map(k => idx[k]), before, after, same: best.every((k, i) => k === i) };
}
function applyOrder(t, d, r, keepTimes) {
  const dayItems = t.plan.filter(x => x.day === d), times = r.idx.map(o => o.x.time), next = dayItems.slice();
  r.idx.forEach((o, j) => { next[o.i] = r.order[j].x; });
  if (keepTimes) r.order.forEach((o, j) => { o.x.time = times[j]; });
  let k = 0; t.plan = t.plan.map(x => x.day === d ? next[k++] : x);
}
function optModal(t, d) {
  const items = t.plan.filter(x => x.day === d), first = items.find(x => x.place), last = [...items].reverse().find(x => x.place);
  const isStay = x => x && pById(t, x.place)?.cat === '숙소';
  let fF = true, fL = isStay(last), kT = true;
  const draw = () => {
    const r = optimizeDay(t, d, fF, fL);
    if (!r) { modal(`<h2>DAY ${d} 동선 자동 정리<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2><p style="margin:0">위치가 있는 장소가 3곳 이상이어야 순서를 다시 짤 수 있어요.</p>`); return; }
    const eb = est(r.before, S.mode), ea = est(r.after, S.mode), cut = Math.max(0, eb.road - ea.road), mins = Math.max(0, eb.min - ea.min), better = cut > .05 && !r.same;
    const li = (arr, cls) => `<ol class="optl ${cls}">${arr.map((o, i) => `<li style="--i:${i}"><i>${i + 1}</i><span>${h(o.p.name)}</span>${kT && cls === 'aft' && r.idx[i].x.time ? `<small>${h(r.idx[i].x.time)}</small>` : !kT && o.x.time ? `<small>${h(o.x.time)}</small>` : cls === 'bef' && o.x.time ? `<small>${h(o.x.time)}</small>` : ''}</li>`).join('')}</ol>`;
    modal(`<div class="optm"></div><h2>DAY ${d} 동선 자동 정리<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2>
    ${better ? `<div class="optsum"><div><small>지금</small><b>${eb.road.toFixed(1)}km</b><span>${fmin(eb.min)}</span></div><span class="arr2">→</span><div class="good"><small>추천</small><b>${ea.road.toFixed(1)}km</b><span>${fmin(ea.min)}</span></div><div class="saved2"><b>-${cut.toFixed(1)}km</b><span>약 ${fmin(Math.max(1, mins))} 절약</span></div></div>` : `<p style="margin:0" class="okmsg">✦ 지금 순서가 이미 가장 짧은 동선이에요.</p>`}
    <div class="optgrid"><div><span class="hint">지금 순서</span>${li(r.idx, 'bef')}</div><div><span class="hint">추천 순서</span>${li(r.order, 'aft')}</div></div>
    <div class="optck"><label class="chk"><input type="checkbox" id="o_ff" ${fF ? 'checked' : ''}>첫 일정은 그대로 (출발지)</label><label class="chk"><input type="checkbox" id="o_fl" ${fL ? 'checked' : ''}>마지막 일정은 그대로 (숙소 복귀 등)</label><label class="chk"><input type="checkbox" id="o_kt" ${kT ? 'checked' : ''}>시간표는 그대로 두고 장소만 바꾸기</label></div>
    <p class="hint" style="margin:0">직선거리에 도로 굴곡을 더해 어림한 값이에요. 위치가 없는 메모 일정은 자리를 지켜요. 식당 예약이나 영업시간이 있는 곳은 시간을 한 번 확인해 주세요.</p>
    <div class="foot2"><button type="button" class="btn ghost" data-a="mclose">취소</button><button type="button" class="btn pri" id="o_go" ${better ? '' : 'disabled'}>${ic('route')}이 순서로 바꾸기</button></div>`);
    $('#o_ff').onchange = e => { fF = e.target.checked; draw(); }; $('#o_fl').onchange = e => { fL = e.target.checked; draw(); }; $('#o_kt').onchange = e => { kT = e.target.checked; draw(); };
    $('#o_go').onclick = () => { S.undo = { tid: t.id, d, plan: clone(t.plan) }; applyOrder(t, d, optimizeDay(t, d, fF, fL), kT); save(t); close(); S.rday = d; tPlan(t); motion.after(); toast(`DAY ${d} 동선을 ${cut.toFixed(1)}km 줄였어요 ✦`); const rb = $('.route-wrap'); if (rb) { rb.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); const r2 = rb.getBoundingClientRect(); confetti(r2.left + r2.width / 3, r2.top + 60, 60); } };
  };
  draw();
}

/* ── 링크로 장소 담기 ── */
const guessCat = n => { n = n || ''; return /카페|커피|coffee|cafe|베이커리|빵|디저트|티룸/i.test(n) ? '카페' : /호텔|리조트|펜션|게스트하우스|스테이|모텔|hotel|resort|hostel/i.test(n) ? '숙소' : /시장|마트|몰|백화점|아울렛|쇼핑|market|mall/i.test(n) ? '쇼핑' : /공항|터미널|렌트카|렌터카|airport|station/i.test(n) ? '교통' : /식당|맛집|국수|국밥|고기|횟집|회센터|흑돼지|분식|레스토랑|restaurant|김밥|해장|갈비|초밥|라멘|쌀국수|pho|bbq/i.test(n) ? '식당' : ''; };
const looksAddr = s => /(시|군|구|읍|면|동|리|로|길|번지)\s?\d|\d+(-\d+)?\s*$|특별|광역|도\s|street|road|st\.|phường|quận|đường/i.test(s);
function mercToLL(x, y) { const R = 6378137; return [(2 * Math.atan(Math.exp(y / R)) - Math.PI / 2) * 180 / Math.PI, x / R * 180 / Math.PI]; }
function parseShare(raw) {
  const text = String(raw || '').trim(); const urls = text.match(/https?:\/\/[^\s<>"'）)]+/g) || [];
  if (!urls.length) return null;
  const lines = text.split(/\r?\n+/).map(s => s.replace(/https?:\/\/\S+/g, '').replace(/^\s*\[(네이버\s?지도|카카오맵|naver\s?map|kakaomap)\]\s*/i, '').trim()).filter(s => s && !/^(★|⭐|\d(\.\d)?\s*\(|tel|전화|\+?\d[\d\s-]{7,}$)/i.test(s));
  let name = lines[0] || '', addr = lines.slice(1).find(looksAddr) || '', lat = null, lng = null, src = '';
  const dec = s => { try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch (e) { return s; } };
  const setLL = (a, b) => { a = +a; b = +b; if (isFinite(a) && isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180 && (a || b)) { lat = a; lng = b; return true; } return false; };
  const llStr = s => { const m = String(s || '').match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/); return m && setLL(m[1], m[2]); };
  for (const u of urls) {
    let x; try { x = new URL(u); } catch (e) { continue; } const host = x.hostname, q = k => x.searchParams.get(k);
    if (/google\.|goo\.gl|g\.co$/.test(host)) {
      src = '구글 지도'; let m = u.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/); if (m) setLL(m[1], m[2]); else if ((m = u.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/))) setLL(m[1], m[2]);
      const pm = x.pathname.match(/\/place\/([^/]+)/); if (pm && !lines.length) name = dec(pm[1]);
      for (const k of ['q', 'query', 'destination', 'daddr', 'll']) { const v = q(k); if (!v) continue; if (!llStr(v) && !name && k !== 'll') name = dec(v); }
    } else if (/apple\.com$/.test(host)) {
      src = '애플 지도'; llStr(q('ll')) || llStr(q('sll')) || llStr(q('coordinate')); if (!name && q('q')) name = q('q'); if (!addr && q('address')) addr = q('address');
    } else if (/naver\./.test(host) || host === 'naver.me') {
      src = '네이버 지도'; if (q('lat') && q('lng')) setLL(q('lat'), q('lng'));
      else if (q('c')) { const c = q('c').split(',').map(Number); if (c.length >= 2 && isFinite(c[0]) && isFinite(c[1])) { if (Math.abs(c[0]) <= 180 && Math.abs(c[1]) <= 90) setLL(c[1], c[0]); else { const [a, b] = mercToLL(c[0], c[1]); setLL(a, b); } } }
      const pm = x.pathname.match(/\/(?:search|place)\/([^/]+)/); if (pm && !name && !/^\d+$/.test(pm[1])) name = dec(pm[1]);
    } else if (/kakao|kko\.to/.test(host)) {
      src = '카카오맵'; const m = dec(x.pathname).match(/\/link\/(?:map|to|from)\/([^,]+),(-?\d+\.\d+),(-?\d+\.\d+)/); if (m) { if (!name) name = m[1]; setLL(m[2], m[3]); }
      if (!name && q('q')) name = q('q');
    } else continue;
    if (lat != null) break;
  }
  if (!src) return null;
  return { name: name.slice(0, 80), addr: addr.slice(0, 160), lat, lng, src, url: urls[0], cat: guessCat(name) };
}
function sharedPlace(sh) {
  const t = T(); if (!t) { toast('먼저 여행을 열어주세요'); return; }
  if (!sh.name && sh.lat == null) { toast(`${sh.src} 짧은 링크만으로는 어떤 장소인지 알 수 없어요 · 이름을 적고 검색해 주세요`); placeForm(null, '', sh); return; }
  placeForm(null, sh.lat != null ? '' : sh.name, sh);
}
function pickTripFor(sh) {
  const all = list().filter(t => !t._ro); if (!all.length) { toast('먼저 여행을 하나 만들어주세요'); return; }
  const ts = all.filter(t => stat(t) !== 'done'), show = ts.length ? ts : all; S.shared = sh;
  modal(`<h2>어느 여행에 담을까요?<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2><p style="margin:0"><b>${h(sh.name || '공유한 장소')}</b> <span class="muted">· ${h(sh.src)}에서 가져옴</span></p><div class="tpick">${show.map(t => `<button type="button" class="btn ghost" data-a="shareTo" data-id="${h(t.id)}"><span>${h(t.emoji)}</span>${h(t.name)}<small class="muted">${h(dday(t) || range(t))}</small></button>`).join('')}</div>`);
}
function takeShared() {
  const u = new URLSearchParams(location.search), txt = [u.get('title'), u.get('text'), u.get('url')].filter(Boolean).join('\n'); if (!txt) return;
  history.replaceState(null, '', location.pathname + (location.hash || '#archive'));
  const sh = parseShare(txt); if (!sh) { toast('공유한 내용에서 지도 링크를 찾지 못했어요'); return; }
  setTimeout(() => pickTripFor(sh), 500);
}
document.addEventListener('paste', e => {
  if (!e.target.matches || !e.target.matches('#quickQ,#g_q')) return; const txt = e.clipboardData && e.clipboardData.getData('text'); const sh = parseShare(txt); if (!sh) return;
  e.preventDefault();
  if (e.target.id === 'quickQ') { e.target.value = ''; sharedPlace(sh); return; }
  fillFromShare(sh);
});
function fillFromShare(sh) {
  if (!$('#pf')) return; if (sh.name && !$('#p_name').value.trim()) $('#p_name').value = sh.name; if (sh.addr && !$('#p_addr').value.trim()) $('#p_addr').value = sh.addr; if ($('#p_link')) $('#p_link').value = sh.url || '';
  if (sh.cat && !S._catTouched) $('#p_cat').value = sh.cat;
  if (sh.lat != null) { $('#p_lat').value = sh.lat.toFixed(6); $('#p_lng').value = sh.lng.toFixed(6); $('#locState').textContent = `✓ ${sh.src} 링크에서 위치를 가져왔어요`; $('#g_q').value = sh.name || ''; $('#geoRes').innerHTML = ''; }
  else { $('#g_q').value = sh.name || sh.addr || ''; $('#geoBtn').click(); }
}
async function pasteLink() {
  let txt = ''; try { txt = await navigator.clipboard.readText(); } catch (e) { toast('붙여넣기 권한이 없어요 · 검색칸에 길게 눌러 붙여넣어 주세요'); $('#quickQ')?.focus(); return; }
  const sh = parseShare(txt); if (!sh) { toast('복사한 내용에 지도 링크가 없어요 · 구글·네이버·카카오·애플 지도에서 ‘공유 → 복사’를 해주세요'); return; }
  sharedPlace(sh);
}

/* ── 공개 보기: 누구나 보고, 고치기는 초대받은 사람만 ── */
const RO_OK = new Set(['reload', 'detMore', 'detGo', 'near', 'nearRe', 'nearCat', 'nearClosed', 'nearSee', 'fitDay', 'fitWho', 'nextPhoto', 'bkType', 'go', 'newTrip', 'open', 'tab', 'ast', 'ay', 'day', 'cat', 'sel', 'desel', 'toggleRoute', 'rday', 'mode', 'roadCalc', 'tday', 'locate', 'copy', 'copyRules', 'account', 'setup', 'signin', 'signout', 'upAll', 'install', 'export', 'import', 'mapSettings', 'openToday', 'share', 'copyPub', 'pubAll']);
const pubCopy = t => { const o = strip(t); delete o.booking; delete o.budget; delete o.shop; delete o.shopTx; delete o.rk; o.link = ''; (o.places || []).forEach(p => { delete p.link; }); o.bookings = (o.bookings || []).map(b => ({ id: b.id, type: b.type, title: b.title, date: b.date || '', time: b.time || '', end: b.end || '', endTime: b.endTime || '', where: b.where || '', f: Object.fromEntries(Object.entries(b.f || {}).filter(([k]) => ['airline', 'flight', 'number', 'mode', 'from', 'to', 'company', 'car', 'room'].includes(k))) })); o.photos = []; o.cover = '';
  // 예약에서 온 일정 메모(예약번호·좌석)는 빼고, 직접 적은 글에 예약번호가 있어도 가려요
  const codes = (t.bookings || []).map(b => String(b.code || '').trim()).filter(c => c.length >= 4), hide = v => typeof v === 'string' ? codes.reduce((x, c) => x.split(c).join('(비공개)'), v) : v;
  (o.plan || []).forEach(x => { if (x.bk) x.memo = ''; x.memo = hide(x.memo); x.title = hide(x.title); }); (o.places || []).forEach(p => { p.memo = hide(p.memo); }); o.pack = (o.pack || []).filter(p => !pkWho(t, p)); o.pack.forEach(p => { p.text = hide(p.text); }); o.note = hide(o.note); for (const d in o.diary || {}) o.diary[d] = hide(o.diary[d]);
  return o; };
const pubLink = t => `${location.origin}${location.pathname}#t=${t.id}`;
function startPub() {
  if (C.unpub || !C.db) return; const { fs } = C;
  C.unpub = fs.onSnapshot(fs.collection(C.db, 'pub'), snap => { C.pubDocs = {}; snap.forEach(d => { C.pubDocs[d.id] = d.data(); }); applyPub(); openPending(); }, e => console.warn('pub', e));
}
function applyPub() {
  const P = C.pubDocs || {}; let ch = false;
  for (const id in S.trips) if (S.trips[id]._ro && !P[id]) { delete S.trips[id]; ch = true; }
  for (const id in P) {
    const cur = S.trips[id]; if (cur && !cur._ro) continue;
    const t = norm(Object.assign(clone(P[id].trip || {}), { id })); t._ro = true; t._by = P[id].by || '';
    if (!cur || !same(strip(cur), strip(t))) { S.trips[id] = t; ch = true; }
  }
  if (ch) { if (!S.trips[S.cur]) S.cur = list()[0]?.id || null; softRender(); }
}
function openPending() { const id = C.openT; if (id && S.trips[id]) { C.openT = null; if ($('#modal .loginm')) close(); open(id); } else if (id && C.pubDocs && C.state === 'out' && !C.askedT && !$('#modal').innerHTML) { C.askedT = true; modal(`<div class="loginm"></div><h2>로그인하면 볼 수 있어요<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2><p style="margin:0">공개하지 않은 여행이에요. 등록된 이메일의 구글 계정으로 로그인하면 바로 열려요.</p><div class="foot2"><button class="btn pri" data-a="signin">${ic('user')}구글로 로그인</button></div>`); } }
async function syncPub(id, tr, force) {
  if (!C.user || !C.db) return; const { fs } = C, ref = fs.doc(C.db, 'pub', id);
  try { if (tr && tr.pub) await fs.setDoc(ref, { trip: pubCopy(tr), by: myInfo().n, updatedAt: fs.serverTimestamp() }); else if (force || (C.pubDocs && C.pubDocs[id])) await fs.deleteDoc(ref); return true; }
  catch (e) { console.warn('pub', e); if (!C.pubWarned) { C.pubWarned = true; toast('공개 설정이 막혔어요 · ☁️ → ‘최신 보안 규칙 복사’를 Firebase 규칙 탭에 붙여넣고 게시해 주세요'); } return false; }
}
function roLock(t) {
  tipHide();
  document.body.classList.toggle('ro', !!(t && t._ro && S.view === 'trip'));
}

/* ── 장소 사진 (구글 장소 사진) · 없으면 상호명 간판 ── */
const signTxt = n => { let s = String(n || '').replace(/\s*\(.*?\)\s*/g, '').replace(/\s+(본점|[가-힣]{1,4}점)$/, '').trim(); if (/[가-힣]/.test(s)) return s.replace(/\s+/g, '').slice(0, 4); return s.split(/\s+/).map(w => w[0] || '').join('').slice(0, 3).toUpperCase() || s.slice(0, 3).toUpperCase(); };
const thumb = p => { const s = signTxt(p.name); return `<span class="tile sign ${h(p.cat)} l${Math.min(4, Math.max(1, s.length))}" data-ph="${h(p.id)}"><b>${h(s)}</b><i>${ic(CI[p.cat] || 'pin')}</i></span>`; };
let phBusy = 0; const phQ = [];
const phRun = f => new Promise(res => { const go = async () => { phBusy++; try { res(await f()); } finally { phBusy--; const n = phQ.shift(); if (n) n(); } }; phBusy < 3 ? go() : phQ.push(go); });
const PL = new Map();
function placePhotos(t, p) {
  const key = p.id + '|' + p.name; if (PL.has(key)) return PL.get(key);
  const search = async Place => {
    const c = has(p) ? [p.lat, p.lng] : center(t), req = { textQuery: p.name + (p.addr && !/^[A-Za-z0-9\s,.-]+$/.test(p.addr) ? ' ' + p.addr : ''), fields: ['id', 'photos', 'location'], language: 'ko', maxResultCount: 1 };
    if (c) req.locationBias = { center: { lat: c[0], lng: c[1] }, radius: has(p) && !p.approx ? 3000 : 30000 };
    const { places } = await Place.searchByText(req); let place = places && places[0];
    if (place && place.location && c && km(c, [place.location.lat(), place.location.lng()]) > (has(p) && !p.approx ? 5 : 60)) place = null;
    if (place && place.id && p.gid !== place.id) { p.gid = place.id; if (!t._ro) save(t); }
    return place;
  };
  const pr = phRun(async () => {
    try {
      await loadGoogle(); const { Place } = await google.maps.importLibrary('places'); let place = null;
      if (p.gid) { try { place = new Place({ id: p.gid }); await place.fetchFields({ fields: ['photos'] }); } catch (e) { console.warn('photo id', e); place = null; } }
      if (!place || !(place.photos || []).length) place = await search(Place);
      const ps = place && place.photos || []; return ps.length ? ps.slice(0, 10) : null;
    } catch (e) { console.warn('photo', e); PL.delete(key); return null; }
  });
  PL.set(key, pr); return pr;
}
function placePhoto(t, p) {
  if (!useGoogle() || !p || !p.name) return Promise.resolve(null);
  return placePhotos(t, p).then(ps => {
    if (!ps) return null; const i = (p.phi || 0) % ps.length, ph = ps[i], a = (ph.authorAttributions || [])[0] || {};
    return { url: ph.getURI({ maxWidth: 480, maxHeight: 480 }), n: ps.length, i, by: a.displayName || '', byUrl: a.uri || '' };
  }).catch(e => { console.warn('photo', e); return null; });
}
let phIO = null;
/* 구글 사진은 달마다 무료 횟수가 있어서 기기마다 상한을 둬요. 넘으면 간판 그림으로 보여요 */
const PH_CAP = 240, PHU = new Map(), phMonth = () => 'td.photo.' + iso(new Date()).slice(0, 7), phUsed = () => { try { return +localStorage.getItem(phMonth()) || 0; } catch (e) { return 0; } };
const phKey = p => p.id + '|' + p.name + '|' + (p.phi || 0), phSet = (el, r) => { el.style.backgroundImage = `url("${r.url}")`; el.classList.add('ph'); if (r.by) el.title = `사진: ${r.by} · Google`; };
function phLoad(t, p, el) {
  const c = p && PHU.get(phKey(p)); if (c) { phSet(el, c); return; }
  if (!p || !useGoogle() || phUsed() >= PH_CAP) return; const k = phKey(p), first = !PHU.has(k); if (first) PHU.set(k, null);
  placePhoto(t, p).then(r => { if (!r) return; if (first) try { localStorage.setItem(phMonth(), phUsed() + 1); } catch (e) { } const im = new Image(); im.onload = () => { PHU.set(k, r); if (el.isConnected) phSet(el, r); }; im.src = r.url; });
}
function loadThumbs(t, root) {
  if (!useGoogle() || !('IntersectionObserver' in window)) return;
  if (phIO) phIO.disconnect();
  phIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; phIO.unobserve(e.target); const el = e.target, p = pById(t, el.dataset.ph);
    phLoad(t, p, el);
  }), { rootMargin: '160px' });
  $$('[data-ph]', root || document).forEach(el => { const p = pById(t, el.dataset.ph), r = p && PHU.get(phKey(p)); r ? phSet(el, r) : phIO.observe(el); });
}
function detPhoto(t, p) {
  const box = $('#det .detph'); if (!box) return;
  if (!useGoogle()) { box.remove(); return; }
  placePhoto(t, p).then(r => {
    const b2 = $('#det .detph'); if (!b2 || b2.dataset.id !== p.id) return;
    if (!r) { b2.remove(); return; }
    b2.innerHTML = `<img src="${h(r.url)}" alt="${h(p.name)} 사진" loading="lazy"><span class="cap">사진: ${r.byUrl ? `<a href="${h(r.byUrl)}" target="_blank" rel="noopener">${h(r.by)}</a>` : h(r.by || '구글 사용자')} · Google</span>${r.n > 1 ? `<button class="btn sm" data-a="nextPhoto" data-id="${h(p.id)}">${ic('swap')}다른 사진 <small>${r.i + 1}/${Math.min(r.n, 10)}</small></button>` : ''}`;
    b2.classList.add('in');
  });
}

/* ── 영업 정보 (구글) ── */
const GCAT = [[/cafe|coffee|bakery|tea_house|dessert|ice_cream|juice/, '카페'], [/restaurant|food|bar|meal|diner|pub|bistro|brunch|steak|sushi|ramen|barbecue|noodle|seafood/, '식당'], [/lodging|hotel|motel|resort|hostel|inn|guest_house|campground|bed_and_breakfast/, '숙소'], [/airport|station|transit|bus|car_rental|ferry|parking/, '교통'], [/store|market|mall|shop|supermarket/, '쇼핑'], [/spa|amusement|aquarium|zoo|bowling|gym|golf|sports|water_park|night_club|karaoke|sauna/, '액티비티'], [/tourist|park|museum|gallery|beach|hiking|landmark|historical|church|temple|garden|viewpoint|natural/, '관광지']];
const catOf = ty => { const s = (ty || []).join(' '); const m = GCAT.find(([r]) => r.test(s)); return m ? m[1] : ''; };
async function gFindId(t, p) {
  if (p.gid) return p.gid; if (!p.name) return null;
  await loadGoogle(); const { Place } = await google.maps.importLibrary('places');
  const ok = isFinite(p.lat) && isFinite(p.lng) && p.lat != null, c = ok ? [p.lat, p.lng] : center(t), exact = ok && !p.approx;
  const req = { textQuery: p.name + (p.addr && !/^[A-Za-z0-9\s,.-]+$/.test(p.addr) ? ' ' + p.addr : ''), fields: ['id', 'location'], language: 'ko', maxResultCount: 1 };
  if (c) req.locationBias = { center: { lat: c[0], lng: c[1] }, radius: exact ? 3000 : 30000 };
  const { places } = await Place.searchByText(req); const pl = places && places[0]; if (!pl) return null;
  if (pl.location && c && km(c, [pl.location.lat(), pl.location.lng()]) > (exact ? 5 : 60)) return null;
  return pl.id;
}
async function gDetails(id) {
  await loadGoogle(); const { Place } = await google.maps.importLibrary('places');
  const pl = new Place({ id, requestedLanguage: 'ko' });
  await pl.fetchFields({ fields: ['regularOpeningHours', 'nationalPhoneNumber', 'rating', 'userRatingCount', 'googleMapsURI', 'websiteURI', 'types', 'formattedAddress', 'location', 'businessStatus'] });
  const oh = pl.regularOpeningHours, pt = x => x ? [x.day, x.hour * 60 + x.minute] : [-1, 0];
  return {
    hours: oh && oh.weekdayDescriptions && oh.weekdayDescriptions.length ? { txt: oh.weekdayDescriptions.slice(), per: (oh.periods || []).map(x => [...pt(x.open), ...pt(x.close)].join(',')) } : null,
    phone: pl.nationalPhoneNumber || '', rating: pl.rating || 0, nrat: pl.userRatingCount || 0, web: pl.websiteURI || '', gurl: pl.googleMapsURI || '',
    addr: (pl.formattedAddress || '').replace(/^대한민국\s*/, ''), lat: pl.location ? pl.location.lat() : null, lng: pl.location ? pl.location.lng() : null,
    cat: catOf(pl.types), closed: pl.businessStatus === 'CLOSED_PERMANENTLY'
  };
}
const applyInfo = (p, x) => { if (x.hours) { p.hours = x.hours; delete p.hrsNone; } else if (!p.hours) p.hrsNone = 1; if (x.phone && !p.phone) p.phone = x.phone; ['rating', 'nrat', 'web'].forEach(k => { if (x[k]) p[k] = x[k]; }); if (x.closed) p.closed = 1; else delete p.closed; if (x.addr && !p.addr) p.addr = x.addr; };
const hrsLine = (p, d) => { const l = p.hours && p.hours.txt && p.hours.txt[(d.getDay() + 6) % 7]; return l ? l.replace(/^[^:：]*[:：]\s*/, '') : ''; };
function hrsAt(p, d, mins) {
  const H0 = p.hours; if (!H0 || !d) return null; const H = { per: H0.per && H0.per.map(x => typeof x === 'string' ? x.split(',').map(Number) : x) }; const line = hrsLine(p, d);
  if (!H.per || !H.per.length) return /휴무|closed/i.test(line) ? { closed: true, line } : null;
  if (H.per.some(x => x[2] < 0)) return { open: true, line };
  const wd = d.getDay(); if (!H.per.some(x => x[0] === wd)) return { closed: true, line };
  if (mins == null) return { open: true, line };
  const W = 10080, tt = wd * 1440 + mins;
  const inside = H.per.some(([od, om, cd, cm]) => { const o = od * 1440 + om; let c = cd * 1440 + cm; if (c <= o) c += W; return (tt >= o && tt < c) || (tt + W >= o && tt + W < c); });
  return inside ? { open: true, line } : { out: true, line };
}
/* 짧은 영업시간: 11:00~15:00, 17:00~21:00 */
function hrsShort(p, d) {
  const r = p.hours && d && hrsAt(p, d); if (!r) return ''; if (r.closed) return '쉬는 날';
  const per = (p.hours.per || []).map(x => typeof x === 'string' ? x.split(',').map(Number) : x), hm = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; if (per.some(x => x[2] < 0)) return '24시간';
  const l = per.filter(x => x[0] === d.getDay()).sort((a, b) => a[1] - b[1]).map(x => `${hm(x[1])}~${hm(x[3])}`); return l.length ? l.join(', ') : hrsLine(p, d);
}
/* 일정표 카드에 넣는 한 줄 정보: 별점과 그날 영업시간 */
function plInfo(p, d, inDay) {
  if (p.closed) return '<small class="no">구글에 폐업한 곳으로 나와요</small>'; const w = hrsShort(p, d);
  return `${p.rating ? `<small>★ ${(+p.rating).toFixed(1)}${p.nrat ? ` (${(+p.nrat).toLocaleString()})` : ''}</small>` : ''}${w && !(inDay && w === '쉬는 날') ? `<small class="${w === '쉬는 날' ? 'no' : 'hr'}">${WD[d.getDay()]} ${h(w)}</small>` : ''}`;
}
function hrsWarn(t, x, p) {
  if (!p || !p.hours) return ''; const d = dayDate(t, x.day); if (!d) return ''; const r = hrsAt(p, d, tmin(x.time)); if (!r) return '';
  if (r.closed) return `<p class="hw">${ic('clock', 'i', 'width:13px;height:13px')}${WD[d.getDay()]}요일은 쉬는 날이에요</p>`;
  if (r.out) return `<p class="hw">${ic('clock', 'i', 'width:13px;height:13px')}${h(x.time.match(/\d{1,2}:\d{2}/)[0])}엔 영업 전이거나 끝난 시간이에요 · ${h(r.line)}</p>`;
  return '';
}
function hrsDet(t, p, ds) {
  let s = ''; const H = p.hours;
  if (H && H.txt && H.txt.length) {
    const rows = ds.map(d => { const dt = dayDate(t, d); if (!dt) return ''; const r = hrsAt(p, dt), line = r && r.closed ? '쉬는 날' : hrsLine(p, dt); return line ? `<li class="${r && r.closed ? 'no' : ''}"><b>DAY ${d} (${WD[dt.getDay()]})</b><span>${h(line)}</span></li>` : ''; }).join('');
    s += `<div class="hrs">${rows ? `<ul class="hday">${rows}</ul>` : ''}<details><summary>${ic('clock', 'i', 'width:13px;height:13px')}요일별 영업시간</summary><ul>${H.txt.map(l => `<li>${h(l)}</li>`).join('')}</ul></details>${H.per ? '<small class="hnote">구글 ‘평소 영업시간’ 기준 · 연휴·공휴일엔 달라질 수 있어요</small>' : ''}</div>`;
  } else if (!t._ro && useGoogle() && !p.hrsNone && p.cat !== '교통') s += `<button class="btn sm ghost hload" data-a="loadHours" data-id="${h(p.id)}">${ic('clock')}영업시간 불러오기</button>`;
  const meta = [p.rating ? `<span class="hstar">★ ${(+p.rating).toFixed(1)}${p.nrat ? ` <small>(${(+p.nrat).toLocaleString()})</small>` : ''}</span>` : '', p.phone ? `<a href="tel:${h(p.phone.replace(/[^\d+]/g, ''))}">${ic('phone', 'i', 'width:13px;height:13px')}${h(p.phone)}</a>` : '', p.web && /^https?:\/\//.test(p.web) ? `<a href="${h(p.web)}" target="_blank" rel="noopener">${ic('globe', 'i', 'width:13px;height:13px')}웹사이트</a>` : ''].filter(Boolean).join('');
  if (meta) s += `<p class="hmeta">${meta}</p>`;
  if (p.closed) s += `<p style="color:var(--warn);margin:0">구글 지도에 폐업한 곳으로 나와요.</p>`;
  return s;
}
const needHours = p => !p.hours && !p.hrsNone && p.name && p.cat !== '교통';
async function hoursFor(t, ids, prog) {
  const out = {}; let i = 0;
  for (const id of ids) { const p = pById(t, id); i++; if (!p) continue; try { const g = await gFindId(t, p); out[id] = g ? { gid: g, x: await gDetails(g) } : { none: 1 }; } catch (e) { console.warn('hours', e); } prog && prog(i); }
  const tt = T() && T().id === t.id ? T() : t; let ok = 0;
  Object.entries(out).forEach(([id, r]) => { const p = pById(tt, id); if (!p) return; if (r.none) { p.hrsNone = 1; return; } if (!p.gid) p.gid = r.gid; applyInfo(p, r.x); if (r.x.hours) ok++; });
  if (!tt._ro) save(tt); return { ok, n: ids.length, tt };
}
async function fillHours(t) {
  if (S._filling) return; const ids = t.places.filter(needHours).map(p => p.id); if (!ids.length) return; S._filling = true;
  toast(`영업시간 찾는 중… 0/${ids.length}`);
  try { const r = await hoursFor(t, ids, i => toast(`영업시간 찾는 중… ${i}/${ids.length}`)); render(); toast(`${r.ok}곳의 영업시간을 채웠어요${r.n - r.ok ? ` · ${r.n - r.ok}곳은 구글에 정보가 없어요` : ''}`); }
  finally { S._filling = false; }
}
async function loadHours(t, id) { toast('영업시간 불러오는 중…'); const r = await hoursFor(t, [id]); det(r.tt); toast(r.ok ? '영업시간을 불러왔어요' : '구글에 영업시간 정보가 없어요'); }

/* ── 코디: DAY별 픽셀 옷 입히기 ── */
const PX = window.TDPix;
const FDEF = { hat: { s: 'none', c: 'black' }, scarf: { s: 'none', c: 'cream' }, outer: { s: 'none', c: 'char' }, top: { s: 'tee', c: 'white' }, bottom: { s: 'jeans', c: 'denim' }, shoes: { s: 'sneak', c: 'white' }, bag: { s: 'none', c: 'black' } };
const FK = { hat: 'hat', scarf: 'scarf', outer: 'out', top: 'top', bottom: 'bot', shoes: 'shoe', bag: 'bag' };
const PATN = { stripe: '줄무늬', vstripe: '세로줄', check: '체크', nordic: '노르딕', dot: '도트', argyle: '아가일', flower: '꽃무늬', leopard: '호피', camo: '카모' };
const FPAT = [['plain', '민무늬'], ['cable', '꽈배기'], ['stripe', '가로줄'], ['vstripe', '세로줄'], ['check', '체크'], ['nordic', '노르딕'], ['dot', '도트'], ['argyle', '아가일'], ['flower', '꽃무늬'], ['leopard', '호피'], ['camo', '카모']];
const TEX = ['hat', 'scarf', 'outer', 'top', 'bottom'];
const patC2 = (pat, x) => pat === 'leopard' ? PX.PAL.choco[1] : pat === 'camo' ? PX.PAL.forest[1] : lightHex(x) ? (pat === 'flower' ? PX.PAL.pink[1] : PX.PAL.navy[1]) : PX.PAL.cream[1];
const baseHex = v => PX.okHex(v.hex) ? v.hex : (PX.PAL[v.c] || PX.PAL.gray)[1];
const FLOOR = ['lav', 'lime', 'sky'];
const fitPeople = t => t.people.length ? t.people : ['나'];
const fitLook = (t, n) => { const v = t.looks[n]; if (v === 'm' || v === 's') return v; const ps = fitPeople(t); return ps.includes('승호') ? (n === '승호' ? 's' : 'm') : ps.indexOf(n) % 2 ? 's' : 'm'; };
const fitRaw = (t, d, n) => { const f = t.fits[d]; return (isObj(f) && isObj(f[n]) && f[n]) || null; };
const clItem = (t, i) => t.closet.find(x => x.id === i);
function fitOf(t, raw) {
  const o = {};
  for (const [k] of PX.SLOTS) { let v = raw && raw[k]; if (isObj(v) && v.i) { const it = clItem(t, v.i); v = it && it.slot === k ? it : null; } o[k] = isObj(v) && PX.STY[k].some(x => x[0] === v.s) ? { s: v.s, c: v.c, hex: v.hex, c2: v.c2, pat: v.pat, tx: v.tx } : FDEF[k]; }
  return o;
}
const fitDress = (t, raw) => !!raw && fitOf(t, raw).top.s === 'dress';
const fitName = (t, k, v) => { if (v.i) { const it = clItem(t, v.i); return it ? it.name : ''; } return v.s === 'none' ? '' : `${PX.okHex(v.hex) ? PX.colorName(v.hex) : (PX.PAL[v.c] || PX.PAL.gray)[0]} ${v.pat && PATN[v.pat] ? PATN[v.pat] + ' ' : ''}${PX.styName(k, v.s)}`; };
const fitIcon = it => PX.svg('s', { ...FDEF, [it.slot]: { s: it.s, c: it.c, hex: it.hex, c2: it.c2, pat: it.pat, tx: it.tx } }, FK[it.slot]);
function fitTips(t, d, w) {
  const dt = dayDate(t, d), x = w && dt && w[iso(dt)]; if (!x) return [];
  const avg = (x.max + x.min) / 2, need = avg <= 0 ? 5 : avg <= 5 ? 4 : avg <= 10 ? 3 : avg <= 16 ? 2 : avg <= 21 ? 1 : 0, out = [];
  const wet = (x.code >= 51 && x.code <= 67) || (x.code >= 80 && x.code <= 82) || x.code >= 95, snow = (x.code >= 71 && x.code <= 77) || x.code === 85 || x.code === 86;
  fitPeople(t).forEach(n => {
    const raw = fitRaw(t, d, n); if (!raw) return; const o = fitOf(t, raw);
    const v = ({ longpad: 4, shortpad: 3, coat: 3.5, shortcoat: 2.5, longfleece: 2.5, shortfleece: 2, wind: 1.5 }[o.outer.s] || 0) + ({ knit: 2, cardi: 1.5, hood: 1.5, knitzip: 2, hoodzip: 1.5, sweat: 1.5, dress: 1, shirt: 1, tee: .5 }[o.top.s] || 0) + (o.scarf.s === 'scarf' ? .5 : 0) + (['beanie', 'muff'].includes(o.hat.s) ? .5 : 0);
    if (v < need) out.push(`${n}: ${o.outer.s === 'none' && need >= 3 ? '아우터가 없어요! 추울 수 있어요' : '조금 얇아요. 한 겹 더 챙겨요'}`);
    else if (avg >= 20 && v >= 4) out.push(`${n}: 더울 수 있어요. 한 겹 벗어도 돼요`);
    if (need >= 3 && o.bottom.s === 'shorts' && o.top.s !== 'dress') out.push(`${n}: 반바지는 추울 수 있어요`);
    if (snow && !['boots', 'fur', 'longfur'].includes(o.shoes.s)) out.push(`${n}: 눈길이라 부츠가 좋아요`);
  });
  if (wet) out.push('비 소식이 있어요. 우산 챙겨요');
  if (out.length && x.src === 'ly') out.push('작년 이맘때 날씨로 본 거예요');
  return out;
}
function fitPackList(t, n) {
  const m = new Map();
  for (let d = 1; d <= nDays(t); d++) { const raw = fitRaw(t, d, n); if (!raw) continue; for (const [k] of PX.SLOTS) { if (k === 'bottom' && fitDress(t, raw)) continue; const v = isObj(raw[k]) ? raw[k] : FDEF[k], nm = fitName(t, k, v); if (!nm) continue; const id = k + '|' + (v.i || [v.s, v.hex || v.c, v.pat || '', (v.pat && v.c2) || ''].join('|')), e = m.get(id); if (e) e.n++; else m.set(id, { nm, n: 1, slot: k, o: fitOf(t, raw)[k] }); } }
  const ord = PX.SLOTS.map(x => x[0]); return [...m.values()].sort((a, b) => ord.indexOf(a.slot) - ord.indexOf(b.slot));
}
function fitDaysHTML(t) {
  const ps = fitPeople(t);
  return Array.from({ length: nDays(t) }, (_, i) => { const d = i + 1, dt = dayDate(t, d), any = ps.some(n => fitRaw(t, d, n)), x = S.fwx && dt && S.fwx[iso(dt)];
    return `<button class="fday" style="--i:${Math.min(i, 8)}" data-a="fitDay" data-k="${d}" aria-pressed="${S.fday === d}"><span class="fdh"><b class="px">DAY ${d}</b><small>${dt ? `${md(dt)} (${WD[dt.getDay()]})` : ''}</small></span><span class="fst ${FLOOR[i % 3]}">${ps.map(n => { const r = fitRaw(t, d, n); return `<span class="fch ${r ? '' : 'no'}">${PX.svg(fitLook(t, n), fitOf(t, r))}</span>`; }).join('')}</span><span class="fdw">${x ? `${WMO(x.code)[0]} ${Math.round(x.max)}°<i>/${Math.round(x.min)}°</i>` : ''}<em class="${fitTips(t, d, S.fwx).some(y => /:/.test(y)) ? 'warn' : ''}">${any ? (fitTips(t, d, S.fwx).some(y => /:/.test(y)) ? '옷 확인!' : '코디 완료') : t._ro ? '' : '골라주세요'}</em></span></button>`; }).join('');
}
function fitEdHTML(t) {
  const d = S.fday, ps = fitPeople(t), n = S.fwho, raw = fitRaw(t, d, n), k = S.fslot, cur = (raw && isObj(raw[k]) && raw[k]) || FDEF[k], tips = fitTips(t, d, S.fwx), dt = dayDate(t, d);
  const names = PX.SLOTS.map(([s]) => raw && !(s === 'bottom' && fitDress(t, raw)) ? fitName(t, s, isObj(raw[s]) ? raw[s] : FDEF[s]) : '').filter(Boolean);
  const cl = t.closet.filter(x => x.slot === k && PX.STY[k].some(y => y[0] === x.s));
  const stage = `<div class="fstage ${FLOOR[(d - 1) % 3]}">${ps.map(p => `<button class="fbig ${fitRaw(t, d, p) ? '' : 'no'}" data-a="fitWho" data-k="${h(p)}" aria-pressed="${p === n}">${PX.svg(fitLook(t, p), fitOf(t, fitRaw(t, d, p)))}<span>${h(p)}</span></button>`).join('')}</div>`;
  const tip = tips.length ? `<ul class="ftip">${tips.map(x => `<li>${h(x)}</li>`).join('')}</ul>` : '';
  const top = `<header class="feh"><h3><span class="px">DAY ${d}</span> 코디${dt ? ` <small>${md(dt)} (${WD[dt.getDay()]})</small>` : ''}</h3>${t._ro ? '' : `<span>${d > 1 && fitRaw(t, d - 1, n) ? `<button class="btn sm ghost" data-a="fitPrev">${ic('copy')}전날 옷 그대로</button>` : ''}${raw ? `<button class="btn sm ghost" data-a="fitClear">비우기</button>` : ''}</span>`}</header>`;
  if (t._ro) return top + stage + `<p class="fwear">${names.length ? `<b>${h(n)}</b> ${h(names.join(' · '))}` : '아직 고른 옷이 없어요'}</p>` + tip;
  return top + stage + `<p class="fwear">${names.length ? `<b>${h(n)}</b> ${h(names.join(' · '))}` : `<b>${h(n)}</b> 옷을 골라 입혀주세요`}<button class="flook" data-a="fitLook">머리 바꾸기</button></p>${tip}${fitChatHTML(t)}
  <div class="fslots" role="group" aria-label="옷 종류">${PX.SLOTS.map(([s, l]) => `<button data-a="fitSlot" data-k="${s}" aria-pressed="${s === k}">${l}</button>`).join('')}</div>
  <div class="fsty">${PX.STY[k].map(([s, l]) => `<button class="chip" data-a="fitSty" data-k="${s}" aria-pressed="${!!raw && !cur.i && cur.s === s}">${l}</button>`).join('')}</div>
  ${k === 'bottom' && fitDress(t, raw) ? '<p class="hint" style="margin:0">지금 원피스를 입고 있어요. 하의를 고르면 원피스 대신 티셔츠로 바뀌어요.</p>' : ''}${!cur.i && cur.s === 'none' ? '' : `${fitPatHTML(t, k, cur, !!raw)}<div class="fcol" role="group" aria-label="색">${Object.entries(PX.PAL).map(([c, [l, x]]) => `<button data-a="fitCol" data-k="${c}" aria-pressed="${!!raw && !cur.i && (fitC2(k, cur) ? cur.c2 === x : !cur.hex && cur.c === c)}" aria-label="${l}" title="${l}" style="--c:${x}"></button>`).join('')}</div>${fitHexHTML(t, cur, !!raw)}`}
  <div class="fcl"><div class="fclh"><b>사진으로 만든 옷</b><button class="btn sm pri" data-a="fitPhoto">${ic('photo')}옷 사진 넣기</button></div>${cl.length ? `<div class="fits">${cl.map(x => `<div class="fit1"><button class="fitb" draggable="true" data-fit="${h(x.id)}" data-a="fitWear" data-id="${h(x.id)}" aria-pressed="${cur.i === x.id}">${fitIcon(x)}<span>${h(x.name)}</span></button><button class="fitx" data-a="fitDel" data-id="${h(x.id)}" aria-label="${h(x.name)} 삭제">${ic('x')}</button></div>`).join('')}</div>` : `<p class="hint" style="margin:0">옷 사진을 넣으면 색과 무늬를 읽어 픽셀 옷으로 바꿔드려요. 사진은 저장하지 않아요.</p>`}</div>`;
}
const hasPat = v => !!v && !v.i && !!PATN[v.pat];
const fitC2 = (k, v) => S.fc2 && TEX.includes(k) && hasPat(v);
function fitPatHTML(t, k, cur, on) {
  if (!TEX.includes(k)) return ''; const it = cur.i && clItem(t, cur.i), s = it ? it.s : cur.s, p = it ? (it.tx ? '' : it.pat || (s === 'knit' ? 'cable' : 'plain')) : cur.pat || (s === 'knit' ? 'cable' : 'plain');
  return `<div class="fpat" role="group" aria-label="무늬">${FPAT.filter(x => x[0] !== 'cable' || s === 'knit').map(([v, l]) => `<button data-a="fitPat" data-k="${v}" aria-pressed="${on && p === v}">${l}</button>`).join('')}</div>${hasPat(cur) ? `<div class="seg fc12" role="group" aria-label="색 바꿀 곳"><button data-a="fitC12" data-k="1" aria-pressed="${!S.fc2}"><i style="--c:${baseHex(cur)}"></i>옷 색</button><button data-a="fitC12" data-k="2" aria-pressed="${!!S.fc2}"><i style="--c:${PX.okHex(cur.c2) ? cur.c2 : '#888888'}"></i>무늬 색</button></div>` : ''}`;
}
function fitHexHTML(t, cur, on) {
  const it = cur.i && clItem(t, cur.i), x = fitC2(S.fslot, cur) ? cur.c2 : it ? it.hex : PX.okHex(cur.hex) ? cur.hex : (PX.PAL[cur.c] || PX.PAL.gray)[1], v = PX.okHex(x) ? x : '#9a979f';
  return `<div class="fhex${on && PX.okHex(cur.hex) ? ' on' : ''}"><label class="fpick" title="색 직접 고르기"><input type="color" id="fcPick" value="${v}" aria-label="색 직접 고르기"><span>직접 고르기</span></label><label class="fcode"><span>색상코드</span><input id="fcHex" value="${v.toUpperCase()}" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="색상코드"></label></div>`;
}
function fitPackHTML(t) {
  const ls = fitPeople(t).map(n => [n, fitPackList(t, n)]), tot = ls.reduce((a, x) => a + x[1].length, 0);
  return `<header class="feh"><h3>코디로 짐 싸기</h3>${tot && !t._ro ? `<button class="btn sm" data-a="fitPack">${ic('check')}준비물에 넣기</button>` : ''}</header>${tot ? `<div class="fpk">${ls.filter(x => x[1].length).map(([n, l]) => `<section><h4>${h(n)} <small>${l.length}개</small></h4><ul>${l.map(x => `<li>${fitIcon({ ...x.o, slot: x.slot })}<span>${h(x.nm)}</span>${x.n > 1 ? `<em>${x.n}일</em>` : ''}</li>`).join('')}</ul></section>`).join('')}</div>` : '<p class="hint" style="margin:0">날마다 입을 옷을 고르면 챙길 옷이 여기에 모여요. 같은 옷은 한 번만 세요.</p>'}`;
}
function fitDraw(t, pop) {
  const a = document.activeElement, fk = a && a.dataset && a.closest('.fitg') ? [a.dataset.a, a.dataset.k, a.dataset.id] : null, sc = ['.fdays', '.fslots', '.fpat'].map(q => $(q)?.scrollLeft || 0);
  const q0 = $('#fcIn'), qv = q0 && q0.value, qf = q0 && q0 === a;
  $('.fdays').innerHTML = fitDaysHTML(t); $('.fed').innerHTML = fitEdHTML(t); $('.fpack').innerHTML = fitPackHTML(t);
  ['.fdays', '.fslots', '.fpat'].forEach((q, i) => { const e = $(q); if (e) e.scrollLeft = sc[i]; });
  if ($('#fcIn')) { if (qv) $('#fcIn').value = qv; if (qf) $('#fcIn').focus({ preventScroll: true }); const l = $('.fclog'); if (l) l.scrollTop = l.scrollHeight; }
  if (pop) (pop === true ? $$('.fbig[aria-pressed=true] .pxc') : $$('.fbig').filter(x => pop.includes(x.dataset.k)).map(x => $('.pxc', x))).forEach(x => x && x.classList.add('hop'));
  if (fk) $$(`.fitg [data-a="${fk[0]}"]`).find(x => x.dataset.k === fk[1] && x.dataset.id === fk[2])?.focus({ preventScroll: true });
}
function tFit(t) {
  const nd = nDays(t), ps = fitPeople(t);
  if (S.fid !== t.id) { S.fid = t.id; S.fwx = null; S.flog = []; S.fundo = null; S.fday = inTrip(t) || 1; }
  if (!(S.fday >= 1 && S.fday <= nd)) S.fday = 1; if (!ps.includes(S.fwho)) S.fwho = ps[0]; if (!S.fslot) S.fslot = 'top';
  $('#tbody').innerHTML = `<div class="packh"><div><h2>오늘 뭐 입지?</h2><span class="muted" style="font-size:14px">${t._ro ? '날마다 입을 옷이에요' : `날짜를 고르고 캐릭터에게 옷을 입혀보세요${t.people.length ? '' : ' · 여행 정보에 함께 가는 사람을 적으면 캐릭터가 늘어나요'}`}</span></div></div><div class="fitg"><div class="fdays in1"></div><section class="paper fed"></section><section class="paper fpack"></section></div>`;
  fitDraw(t); setTimeout(() => $('.fdays')?.classList.remove('in1'), 900);
  weather(t).then(w => { if (!w || S.fwx || S.fid !== t.id) return; S.fwx = w; if (S.view === 'trip' && S.tab === 'fit' && T() && T().id === t.id && $('.fitg')) fitDraw(T()); }).catch(() => { });
}
function fitSet(t, k, v, n = S.fwho) { const f = isObj(t.fits[S.fday]) ? t.fits[S.fday] : (t.fits[S.fday] = {}); if (!isObj(f[n])) f[n] = clone(FDEF); if (k === 'bottom' && fitDress(t, f[n])) f[n].top = clone(FDEF.top); f[n][k] = v; save(t); fitDraw(t, true); }
const fitFlat = (t, c) => { const it = c.i && clItem(t, c.i); return clone(it ? { s: it.s, c: 'gray', hex: it.hex, c2: it.c2, pat: it.pat, tx: it.tx } : c.i ? FDEF[S.fslot] : c); };
function fitActs(t, b, id, k) {
  const cur = () => { const r = fitRaw(t, S.fday, S.fwho); return (r && isObj(r[S.fslot]) && r[S.fslot]) || FDEF[S.fslot]; };
  return {
    fitDay: () => { S.fday = +k; fitDraw(t, true); }, fitWho: () => { S.fwho = k; fitDraw(t, true); }, fitSlot: () => { S.fslot = k; fitDraw(t); },
    fitSty: () => { const c = cur(); fitSet(t, S.fslot, { s: k, c: c.c || FDEF[S.fslot].c, ...(PX.okHex(c.hex) ? { hex: c.hex } : {}), ...(hasPat(c) ? { pat: c.pat, c2: c.c2 } : {}) }); },
    fitPat: () => { const v = fitFlat(t, cur()); delete v.tx; if (PATN[k]) { v.c2 = hasPat(v) && !['leopard', 'camo', 'flower'].includes(k) && PX.okHex(v.c2) ? v.c2 : patC2(k, baseHex(v)); v.pat = k; } else { delete v.c2; delete v.pat; if (k === 'plain') v.pat = 'plain'; S.fc2 = 0; } fitSet(t, S.fslot, v); },
    fitC12: () => { S.fc2 = k === '2' ? 1 : 0; fitDraw(t); },
fitCol: () => { const v = fitFlat(t, cur()); if (fitC2(S.fslot, v)) v.c2 = PX.PAL[k][1]; else { v.c = k; delete v.hex; delete v.tx; } fitSet(t, S.fslot, v); },
    fitWear: () => { const it = clItem(t, id); if (it) fitSet(t, it.slot, { i: id }); },
    fitDel: () => { const it = clItem(t, id); if (it) ask(`‘${it.name}’을(를) 옷장에서 지울까요? 이 옷을 입힌 날은 기본 옷으로 바뀌어요.`, () => { t.closet = t.closet.filter(x => x.id !== id); for (const d in t.fits) for (const n in t.fits[d]) if (isObj(t.fits[d][n]) && t.fits[d][n][it.slot]?.i === id) t.fits[d][n][it.slot] = clone(FDEF[it.slot]); save(t); fitDraw(t); }, '지우기'); },
    fitPrev: () => { const p = fitRaw(t, S.fday - 1, S.fwho); if (!p) return; if (!isObj(t.fits[S.fday])) t.fits[S.fday] = {}; t.fits[S.fday][S.fwho] = clone(p); save(t); fitDraw(t, true); },
    fitClear: () => { if (t.fits[S.fday]) delete t.fits[S.fday][S.fwho]; save(t); fitDraw(t); },
    fitLook: () => { t.looks[S.fwho] = fitLook(t, S.fwho) === 'm' ? 's' : 'm'; save(t); fitDraw(t, true); },
    fitPack: () => { let c = 0; fitPeople(t).forEach(n => { const g = `${n} 옷`; fitPackList(t, n).forEach(x => { if (!t.pack.some(y => y.group === g && y.text === x.nm)) { t.pack.push({ id: uid(), who: t.people.includes(n) ? n : '', group: g, text: x.nm, done: false }); c++; } }); }); save(t); toast(c ? `옷 ${c}개를 준비물에 넣었어요 ✦` : '이미 준비물에 다 있어요'); },
    fitPhoto: () => fitPhotoForm(t), fitEx: () => fitSay(t, k), fitUndo: () => fitSay(t, '되돌려줘')
  };
}
/* 색 직접 고르기 · 색상코드 */
document.addEventListener('change', e => {
  const id = e.target.id; if (id !== 'fcPick' && id !== 'fcHex') return; const t = T(); if (!t || t._ro) return;
  let x = e.target.value.trim().replace(/^#?/, '#').toLowerCase(); if (/^#[0-9a-f]{3}$/.test(x)) x = '#' + [...x.slice(1)].map(c => c + c).join('');
  if (!PX.okHex(x)) { toast('색상코드는 #A3C1DA처럼 여섯 자리로 적어주세요'); fitDraw(t); return; }
  const r = fitRaw(t, S.fday, S.fwho), v = fitFlat(t, (r && isObj(r[S.fslot]) && r[S.fslot]) || FDEF[S.fslot]), two = fitC2(S.fslot, v);
  if (r && (two ? v.c2 : baseHex(v)) === x) return;
  if (two) v.c2 = x; else { v.hex = x; delete v.tx; } fitSet(t, S.fslot, v);
});
/* 말로 입히기 */
function fitChatHTML(t) {
  const lg = S.flog || [], o = fitPeople(t).find(n => n !== S.fwho), ex = ['하늘색 스웨터', '검정 롱패딩에 빨간 비니', o ? `둘 다 흰색 털부츠` : '체크 셔츠에 청바지'];
  return `<div class="fchat"><b>말로 입히기</b>${lg.length ? `<div class="fclog" role="log" aria-label="말로 입히기 대화">${lg.map((m, i) => `<p class="${m.me ? 'fcme' : 'fcbot'}">${h(m.t)}${!m.me && m.u && i === lg.length - 1 && S.fundo ? ' <button data-a="fitUndo">되돌리기</button>' : ''}</p>`).join('')}</div>` : `<div class="fcex">${ex.map(x => `<button data-a="fitEx" data-k="${h(x)}">${h(x)}</button>`).join('')}</div>`}<form id="fitChat"><input id="fcIn" maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="${h(S.fwho)}에게 입힐 옷을 말해주세요" aria-label="입힐 옷 말하기"><button class="btn pri" type="submit" aria-label="입히기">${ic('up')}</button></form></div>`;
}
const hexOf = c => c[0] === '#' ? c : PX.PAL[c][1];
const lightHex = x => { const n = parseInt(x.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 165; };
function fitSay(t, text) {
  text = String(text || '').trim(); if (!text || t._ro) return;
  const nd = nDays(t), all = fitPeople(t), before = clone(t.fits);
  const r = PX.say(text, { people: all, nd, dates: Array.from({ length: nd }, (_, i) => { const d = dayDate(t, i + 1); return d ? `${d.getMonth() + 1}.${d.getDate()}` : ''; }), closet: t.closet });
  const reply = (msg, u, pop) => { S.flog = (S.flog || []).concat({ me: 1, t: text }, { t: msg, u }).slice(-8); fitDraw(t, pop); };
  const raw = (d, n) => { const f = isObj(t.fits[d]) ? t.fits[d] : (t.fits[d] = {}); return isObj(f[n]) ? f[n] : (f[n] = clone(FDEF)); };
  if (r.undo && !r.acts.length) {
    const u = S.fundo; if (!u) return reply('되돌릴 게 없어요');
    u.keys.forEach(([d, n]) => { const b = u.b[d] && u.b[d][n]; if (b) { if (!isObj(t.fits[d])) t.fits[d] = {}; t.fits[d][n] = clone(b); } else if (isObj(t.fits[d])) delete t.fits[d][n]; });
    S.fundo = null; save(t); return reply('방금 바꾼 걸 되돌렸어요', 0, true);
  }
  // 이름·날짜를 옷보다 먼저 말한 적이 없을 때만 문장 끝의 이름·날짜를 써요. 아니면 지금 고른 사람·날짜예요
  const aw = r.acts.some(a => a.who.length), ad = r.acts.some(a => a.days.length);
  const W = a => a.length ? a : r.who.length && !aw ? r.who : [S.fwho], D = a => a.length ? a : r.days.length && !ad ? r.days : [S.fday];
  if (r.acts.concat({ days: r.days }).some(a => a.days.some(d => d < 1 || d > nd))) return reply(`그 날짜는 이 여행에 없어요. DAY 1부터 DAY ${nd}까지 있어요`);
  const keys = new Map(), touch = (d, n) => keys.set(d + '|' + n, [d, n]), done = new Map(), near = [], add = (d, n, x) => { const k = n; if (!done.has(k)) done.set(k, { days: new Set(), xs: new Set() }); done.get(k).days.add(d); done.get(k).xs.add(x); };
  let slot = null, miss = '';
  if (r.clr && !r.acts.length) W([]).forEach(n => D([]).forEach(d => { if (fitRaw(t, d, n)) { touch(d, n); delete t.fits[d][n]; add(d, n, '코디 비우기'); } }));
  else if (r.prev) W([]).forEach(n => D([]).slice().sort((a, b) => a - b).forEach(d => { const p = d > 1 && fitRaw(t, d - 1, n); if (!p) { miss = '전날 고른 옷이 없어요'; return; } touch(d, n); if (!isObj(t.fits[d])) t.fits[d] = {}; t.fits[d][n] = clone(p); add(d, n, '전날 옷 그대로'); }));
  const acts = r.acts.length || !(r.colors.length || r.pats.length || r.len) ? r.acts : [{ slot: r.len ? 'outer' : S.fslot, s: '', len: r.len, c: r.colors[0], c2: r.colors[1], pat: r.pats[0], who: [], days: [] }];
  for (const a of acts) {
    const tex = TEX.includes(a.slot); slot = a.slot; if (a.near && !a.off && !near.some(x => x[0] === a.near)) near.push([a.near, PX.styName(a.slot, a.s)]);
    for (const n of W(a.who)) for (const d of D(a.days)) {
      if (a.off) {
        if (!['hat', 'scarf', 'outer', 'bag'].includes(a.slot)) { miss = '상의·하의·신발은 벗길 수 없어요. 다른 옷으로 바꿔주세요'; continue; }
        if (!fitRaw(t, d, n)) { miss = '아직 고른 옷이 없어요'; continue; }
        touch(d, n); raw(d, n)[a.slot] = { s: 'none', c: FDEF[a.slot].c }; add(d, n, PX.SLOTS.find(x => x[0] === a.slot)[1] + ' 벗기'); continue;
      }
      touch(d, n); const f = raw(d, n);
      if (a.i) { f[a.slot] = { i: a.i }; add(d, n, clItem(t, a.i).name); continue; }
      const old = isObj(f[a.slot]) ? f[a.slot] : FDEF[a.slot], it = old.i && clItem(t, old.i), os = it ? it.s : old.s;
      const v = { s: a.s || (os && os !== 'none' ? os : PX.STY[a.slot].find(x => x[0] !== 'none')[0]), c: (a.c && a.c[0] !== '#' && a.c) || old.c || FDEF[a.slot].c };
      if (a.len) v.s = PX.setLen(v.s, a.len);
      if (a.c ? a.c[0] === '#' : PX.okHex(old.hex)) v.hex = a.c || old.hex;
      if (a.slot === 'bottom' && fitDress(t, f) && !acts.some(q => q.s === 'dress')) f.top = clone(FDEF.top);
      let pat = tex ? a.pat : null;
      if (pat === 'some' && !r.acts.length && hasPat(old) && a.c) { v.c = old.c; delete v.hex; if (PX.okHex(old.hex)) v.hex = old.hex; v.pat = old.pat; v.c2 = hexOf(a.c); pat = null; }
      else if (pat === 'some') pat = 'nordic';
      else if (!pat && !a.s && hasPat(old)) { v.pat = old.pat; v.c2 = a.c2 ? hexOf(a.c2) : old.c2; }
      if (pat && pat !== 'cable') { if (!a.c && pat === 'leopard') { v.c = 'camel'; delete v.hex; } if (!a.c && pat === 'camo') { v.c = 'khaki'; delete v.hex; } v.pat = pat; if (pat !== 'plain') v.c2 = a.c2 ? hexOf(a.c2) : patC2(pat, baseHex(v)); }
      f[a.slot] = v; add(d, n, fitName(t, a.slot, v));
    }
  }
  if (!done.size) { t.fits = before; return reply(miss || '어떤 옷인지 못 알아들었어요. “하늘색 스웨터”나 “승호 2일차 검정 코트”처럼 색과 옷을 말해주세요'); }
  S.fundo = { b: before, keys: [...keys.values()] }; if (slot) S.fslot = slot;
  const ks = [...keys.values()]; if (!ks.some(([d]) => d === S.fday)) S.fday = ks[0][0]; if (!ks.some(([, n]) => n === S.fwho)) S.fwho = ks[0][1];
  save(t);
  const msg = [...done].map(([n, x]) => { const ds = [...x.days].sort((a, b) => a - b); return `${n} ${ds.length === nd && nd > 1 ? '모든 날' : 'DAY ' + ds.join('·')}: ${[...x.xs].join(', ')}`; }).join(' / ') + ' ✦' + (near.length ? ` ${near.map(([w, s]) => `‘${w}’ 모양은 아직 없어서 제일 비슷한 ${s}${(c => c > 0 && c !== 8 ? '으로' : '로')((s.charCodeAt(s.length - 1) - 44032) % 28)} 입혔어요`).join('. ')}` : '') + (miss ? ` ${miss}` : '');
  reply(msg, 1, [...new Set(ks.map(x => x[1]))]);
}
document.addEventListener('submit', e => { if (e.target.id !== 'fitChat') return; e.preventDefault(); const t = T(), i = $('#fcIn'), v = i.value; if (!t || !v.trim()) return; i.value = ''; fitSay(t, v); });

/* 사진 끌어다 입히기 (마우스) */
document.addEventListener('dragstart', e => { const x = e.target.closest && e.target.closest('[data-fit]'); if (x) { S.fdrag = x.dataset.fit; e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData('text/plain', ''); } });
document.addEventListener('dragover', e => { if (S.fdrag && e.target.closest && e.target.closest('.fbig')) e.preventDefault(); });
document.addEventListener('drop', e => { const x = S.fdrag && e.target.closest && e.target.closest('.fbig'), t = T(); if (!x || !t || t._ro) return; e.preventDefault(); const it = clItem(t, S.fdrag); S.fdrag = null; if (it) { S.fwho = x.dataset.k; fitSet(t, it.slot, { i: it.id }); } });
document.addEventListener('dragend', () => { S.fdrag = null; });

/* 옷 사진 → 픽셀 옷 */

function fitPhotoForm(t) {
  const q = { slot: S.fslot, s: '', pat: 'plain', mode: 'tpl', br: 0, bg: true, main: 0, box: [.08, .08, .84, .84] };
  const firstS = k => PX.STY[k].find(x => x[0] !== 'none')[0]; q.s = firstS(q.slot);
  const texSlot = () => ['top', 'outer', 'bottom'].includes(q.slot);
  modal(`<h2>옷 사진으로 픽셀 옷 만들기<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2><div id="fp"></div>`);
  const root = $('#fp'); let cv = null, R = null;
  const name = () => R ? `${PX.colorName(hexes()[q.main] || hexes()[0])} ${PX.styName(q.slot, q.s)}` : '';
  const hexes = () => R.pal.map(p => PX.lt(p.hex, q.br / 100));
  const item = () => { const H = hexes(), it = { slot: q.slot, s: q.s, hex: H[q.main] || H[0], c2: H[q.main ? 0 : 1] || PX.dk(H[0], .3) }; if (texSlot()) { if (q.mode === 'photo') it.tx = { ...R.tx, p: H }; else if (q.pat !== 'cable') { it.pat = q.pat; if (['leopard', 'camo', 'flower'].includes(q.pat) && R.pal.length < 2) it.c2 = patC2(q.pat, it.hex); } } return it; };
  const run = () => {
    const [x, y, w, hh] = q.box, sx = x * cv.width, sy = y * cv.height, sw = Math.max(4, w * cv.width), sh = Math.max(4, hh * cv.height), k = Math.min(1, 110 / Math.max(sw, sh));
    const c = Object.assign(document.createElement('canvas'), { width: Math.max(8, Math.round(sw * k)), height: Math.max(8, Math.round(sh * k)) }), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(cv, sx, sy, sw, sh, 0, 0, c.width, c.height);
    R = PX.analyze(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height, q.bg); q.main = 0; if (R) q.pat = R.pat;
  };
  const first = err => { root.innerHTML = `<button type="button" class="fdrop" id="fpPick">${ic('photo')}<b>${err || '옷 사진 고르기'}</b><span class="hint">쇼핑몰 사진이나 바닥에 펼쳐 찍은 사진이 제일 잘 돼요</span></button><input type="file" id="fpFile" accept="image/*" hidden><p class="hint" style="margin:10px 0 0">사진은 이 기기 안에서만 읽고 저장하지 않아요. 픽셀 옷만 남아요.</p>`; $('#fpPick').onclick = () => $('#fpFile').click(); $('#fpFile').onchange = e => { const f = e.target.files[0]; if (f) load1(f); }; };
  const load1 = async f => {
    const u = URL.createObjectURL(f);
    try {
      const im = new Image(); im.src = u; await im.decode(); const k = Math.min(1, 900 / Math.max(im.naturalWidth, im.naturalHeight));
      cv = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(im.naturalWidth * k)), height: Math.max(1, Math.round(im.naturalHeight * k)) }); const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height);
      run(); shell();
    } catch (e) { console.warn('fit photo', e); first('이 사진은 열 수 없어요. 다른 사진을 골라주세요'); } finally { URL.revokeObjectURL(u); }
  };
  const shell = () => {
    root.innerHTML = `<div class="fpg"><div class="fpl"><div class="crop" id="crop"><div class="cbox" id="cbox">${['nw', 'ne', 'sw', 'se'].map(x => `<i data-h="${x}" class="${x}"></i>`).join('')}</div></div><span class="hint">네모를 움직여 옷만 담아주세요</span><div class="fpb"><button type="button" class="chip" id="fpBg" aria-pressed="true">배경 지우기</button><button type="button" class="chip" id="fpRe">다른 사진</button></div></div><div class="fpr" id="fpr"></div></div><div class="foot2"><button type="button" class="btn ghost" data-a="mclose">취소</button><button type="button" class="btn pri" id="fpSave">옷장에 넣고 입히기</button></div>`;
    const cr = $('#crop'), bx = $('#cbox'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', '올린 옷 사진'); cr.prepend(cv);
    const lay = () => { const [x, y, w, hh] = q.box; Object.assign(bx.style, { left: x * 100 + '%', top: y * 100 + '%', width: w * 100 + '%', height: hh * 100 + '%' }); }; lay();
    let st = null;
    bx.onpointerdown = e => { e.preventDefault(); bx.setPointerCapture(e.pointerId); st = { h: e.target.dataset.h || '', x: e.clientX, y: e.clientY, b: q.box.slice(), r: cr.getBoundingClientRect() }; };
    bx.onpointermove = e => { if (!st) return; const dx = (e.clientX - st.x) / st.r.width, dy = (e.clientY - st.y) / st.r.height; let [x, y, w, hh] = st.b, x2 = x + w, y2 = y + hh; const cl = (v, a, b) => Math.min(b, Math.max(a, v)), M = .12;
      if (!st.h) { x = cl(x + dx, 0, 1 - w); y = cl(y + dy, 0, 1 - hh); x2 = x + w; y2 = y + hh; } else { if (st.h.includes('w')) x = cl(x + dx, 0, x2 - M); else x2 = cl(x2 + dx, x + M, 1); if (st.h.includes('n')) y = cl(y + dy, 0, y2 - M); else y2 = cl(y2 + dy, y + M, 1); }
      q.box = [x, y, x2 - x, y2 - y]; lay(); };
    bx.onpointerup = bx.onpointercancel = () => { if (!st) return; st = null; run(); side(); };
    $('#fpBg').onclick = e => { q.bg = !q.bg; e.currentTarget.setAttribute('aria-pressed', q.bg); run(); side(); };
    $('#fpRe').onclick = () => first();
    $('#fpSave').onclick = () => { if (!R) return; const it = { id: 'c' + uid(), name: ($('#fpName').value.trim() || name()).slice(0, 30), ...item() }; t.closet.push(it); S.fslot = it.slot; close(); fitSet(t, it.slot, { i: it.id }); toast(`‘${it.name}’을(를) 옷장에 넣고 입혔어요 ✦`); };
    side();
  };
  const chips = (arr, cur, a) => arr.map(([k, l]) => `<button type="button" class="chip" data-p="${a}" data-v="${k}" aria-pressed="${k === cur}">${l}</button>`).join('');
  const prev = () => { const it = item(), o = fitOf(t, fitRaw(t, S.fday, S.fwho)); o[it.slot] = it; if (it.slot === 'top') o.outer = FDEF.outer; $('#fpPv').innerHTML = `<span class="fpi">${fitIcon(it)}</span>${PX.svg(fitLook(t, S.fwho), o)}`; $('#fpName').placeholder = name(); $$('#fpr .pc1').forEach((e, i) => { e.style.setProperty('--c', hexes()[i]); }); };
  const side = () => {
    const r = $('#fpr'); if (!R) { r.innerHTML = '<p class="hint">옷을 찾지 못했어요. 네모를 옷에 맞춰주세요.</p>'; $('#fpSave').disabled = true; return; } $('#fpSave').disabled = false;
    r.innerHTML = `<div class="fpv" id="fpPv"></div><div><small>찾은 색 · 누르면 옷의 기본 색이 돼요</small><div class="fpc">${R.pal.map((p, i) => `<button type="button" class="pc1" data-p="main" data-v="${i}" aria-pressed="${q.main === i}"><i></i>${PX.colorName(p.hex)} <em>${p.pct}%</em></button>`).join('')}</div></div>
    <div><small>어떤 옷이에요?</small><div class="fpc">${chips(PX.SLOTS, q.slot, 'slot')}</div><div class="fpc sub">${chips(PX.STY[q.slot].filter(x => x[0] !== 'none'), q.s, 's')}</div></div>
    ${texSlot() ? `<div><small>표현</small><div class="fpc">${chips([['tpl', '색·무늬로'], ['photo', '사진 그대로']], q.mode, 'mode')}</div>${q.mode === 'tpl' ? `<div class="fpc sub">${chips(FPAT.filter(x => x[0] !== 'cable' || (q.slot === 'top' && q.s === 'knit')), q.pat, 'pat')}</div>` : ''}</div>` : ''}
    <label class="fbr">사진이 어두우면 밝게<input type="range" id="fpBr" min="0" max="50" step="5" value="${q.br}"></label><label>옷 이름<input id="fpName" maxlength="30" value="${h(q.nm || '')}"></label>`;
    $$('[data-p]', r).forEach(b => b.onclick = () => { const k = b.dataset.p, v = b.dataset.v; q[k] = k === 'main' ? +v : v; if (k === 'slot') { q.s = firstS(v); } if (q.pat === 'cable' && !(q.slot === 'top' && q.s === 'knit')) q.pat = 'plain'; side(); $$('[data-p]', $('#fpr')).find(x => x.dataset.p === k && x.dataset.v === v)?.focus({ preventScroll: true }); });
    $('#fpBr').oninput = e => { q.br = +e.target.value; prev(); }; $('#fpName').oninput = e => { q.nm = e.target.value; };
    prev();
  };
  first();
}

/* ── 채팅 + 수정 기록 ── */
// 여행마다 trips/{id}/chat, trips/{id}/log 에 쌓여요. 함께하는 사람만 읽을 수 있고 공개 보기에는 나가지 않아요.
const TK = { id: null, tab: 'chat', open: false, chat: [], log: [], nc: 100, nl: 150, moreC: false, moreL: false, who: 'all', exp: null, ref: null, pick: false, drafts: {}, subs: [], old: false, ready: false, last: {}, rv: {} };
const LG_LIST = { places: '장소', plan: '일정', bookings: '예약', pack: '준비물', items: '지출', closet: '옷장', shop: '살 것' };
const LG_SKIP = { shop: ['at', 'cid', 'jp', 'img', 'rc'], places: ['gid', 'rating', 'nrat', 'hrsNone', 'closed', 'approx', 'web'], bookings: ['exp', 'noPlan'], plan: ['bk'] };
const LG_INFO = ['id', 'updated', 'created', 'cover', 'photos', 'center', 'notion', 'places', 'plan', 'bookings', 'pack', 'closet', 'budget', 'diary', 'fits', 'looks', 'shop', 'shopTx', 'rk'];
const LG_F = { cnt: '개수', store: '가게', who: '누구 것', ask: '부탁', day: '날짜', time: '시간', title: '제목', memo: '메모', place: '장소', name: '이름', cat: '분류', addr: '주소', lat: '지도 위치', lng: '지도 위치', link: '링크', hours: '영업시간', phone: '전화번호', fav: '기대되는 곳', visited: '방문 체크', done: '챙김 체크', text: '내용', group: '묶음', label: '항목', amount: '금액', payer: '낸 사람', split: '나눈 사람', cur: '통화', orig: '현지 금액', date: '날짜', code: '예약번호', end: '끝나는 날', endTime: '끝나는 시간', where: '주소', price: '금액', type: '종류', start: '시작일', emoji: '아이콘', people: '함께하는 사람', color: '색', wish: '가고 싶은 곳', pub: '공개 보기', note: '메모', booking: '예약 메모', en: '영어 이름', total: '총예산', f: '예약 내용', slot: '옷 종류', c: '색', s: '모양' };
const NUM_B = [1, 1, 0, 1, 0, 0, 1, 1, 1, 0], NUM_L = [0, 1, 0, 0, 0, 0, 0, 1, 1, 0];
function batchim(s) { const m = String(s || '').replace(/[^가-힣a-zA-Z0-9]+$/, ''), c = m.charCodeAt(m.length - 1); if (c >= 0xac00 && c <= 0xd7a3) { const k = (c - 0xac00) % 28; return [k > 0, k === 8]; } if (/\d$/.test(m)) { const n = +m.slice(-1); return [!!NUM_B[n], !!NUM_L[n]]; } return null; }
const eul = s => { const b = batchim(s); return s + (b ? (b[0] ? '을' : '를') : '을(를)'); };
const euro = s => { const b = batchim(s); return s + (b && b[0] && !b[1] ? '으로' : '로'); };
const lgName = (k, x) => (x && (k === 'plan' ? x.title : k === 'bookings' ? bkTitle(x) : k === 'pack' ? x.text : k === 'items' ? x.label : x.name)) || '이름 없는 ' + (LG_LIST[k] || '항목');

/* 바뀐 곳 찾기 */
function lgPick(b, a, skip = []) { const B = {}, A = {}; b = b || {}; a = a || {}; new Set([...Object.keys(b), ...Object.keys(a)]).forEach(f => { if (f === 'id' || skip.includes(f)) return; const x = b[f] ?? null, y = a[f] ?? null; if (!same(x, y) && !((x === null || x === '' || x === false) && (y === null || y === '' || y === false))) { B[f] = x; A[f] = y; } }); return Object.keys(A).length ? { b: B, a: A } : null; }
function lgDiff(b, a) {
  const out = [], push = x => out.push(x), rows = (t, k) => (k === 'items' ? t.budget.items : t[k]) || [];
  for (const k in LG_LIST) {
    const bl = rows(b, k), al = rows(a, k), bm = new Map(bl.map(x => [x.id, x])), am = new Map(al.map(x => [x.id, x]));
    al.forEach(x => { const o = bm.get(x.id); if (!o) push({ k, id: x.id, op: 'add', a: x }); else { const d = lgPick(o, x, LG_SKIP[k]); if (d) push({ k, id: x.id, op: 'edit', n: lgName(k, x), d: x.day, bk: x.bk, full: [o, x], ...d }); } });
    bl.forEach((x, i) => { if (!am.has(x.id)) push({ k, id: x.id, op: 'del', b: x, i }); });
    if (k === 'plan') { const days = new Set(bl.map(x => x.day)); days.forEach(d => { const f = (l, m) => l.filter(x => x.day === d && m.get(x.id)?.day === d).map(x => x.id), p = f(bl, am), q = f(al, bm); if (!same(p, q)) push({ k, id: 'order' + d, op: 'order', d, b: p, a: q }); }); }
  }
  const dead = out.filter(x => x.k === 'places' && x.op === 'del');
  dead.forEach(p => { p.r = []; for (let i = out.length - 1; i >= 0; i--) { const x = out[i]; if (x.k === 'plan' && x.op === 'edit' && x.b.place === p.id && !x.a.place) { p.r.push(x.id); delete x.b.place; delete x.a.place; if (!Object.keys(x.a).length) out.splice(i, 1); } } });
  const di = lgPick(b.diary, a.diary); if (di) Object.keys(di.a).forEach(d => push({ k: 'diary', id: d, op: 'edit', b: { v: di.b[d] }, a: { v: di.a[d] } }));
  new Set([...Object.keys(b.fits || {}), ...Object.keys(a.fits || {})]).forEach(d => { const x = isObj(b.fits?.[d]) ? b.fits[d] : {}, y = isObj(a.fits?.[d]) ? a.fits[d] : {}; new Set([...Object.keys(x), ...Object.keys(y)]).forEach(n => { if (!same(x[n] ?? null, y[n] ?? null)) push({ k: 'fits', id: d + '|' + n, op: 'edit', b: { v: x[n] ?? null }, a: { v: y[n] ?? null } }); }); });
  const lo = lgPick(b.looks, a.looks); if (lo) Object.keys(lo.a).forEach(n => push({ k: 'looks', id: n, op: 'edit', b: { v: lo.b[n] }, a: { v: lo.a[n] } }));
  const bu = lgPick(b.budget, a.budget, ['items']); if (bu) push({ k: 'budget', id: 'budget', op: 'edit', ...bu });
  const inf = lgPick(b, a, LG_INFO); if (inf) push({ k: 'info', id: 'info', op: 'edit', ...inf });
  return out;
}
const lgKeys = c => [...new Set(Object.keys(c.a || {}).map(f => LG_F[f] || '내용'))];
function lgWhere(c) { const d = c.k === 'plan' ? (c.op === 'order' ? c.d : c.op === 'edit' ? c.d : (c.a || c.b).day) : c.k === 'diary' ? c.id : c.k === 'fits' ? c.id.split('|')[0] : ''; if (c.k === 'pack') { const x = c.a && c.a.text ? c.a : c.b && c.b.text ? c.b : null, w = c.full ? c.full[1].who : x && x.who; if (w) return '준비물 · ' + w; } return ({ plan: '일정', places: '장소 지도', bookings: '예약', pack: '준비물', shop: '쇼핑리스트', items: '예산·정산', budget: '예산·정산', closet: '코디', fits: '코디', looks: '코디', diary: '여행 노트', info: '여행 정보' })[c.k] + (d ? ' DAY ' + d : ''); }
function lgText(c) {
  if (c.op === 'order') return `DAY ${c.d} 순서를 바꿨어요`;
  if (c.k === 'diary') return !c.a.v ? `DAY ${c.id} 기록을 지웠어요` : `DAY ${c.id} 기록을 ${c.b.v ? '고쳤어요' : '썼어요'}`;
  if (c.k === 'fits') { const n = c.id.split('|')[1]; return `${n} 옷을 ${!c.a.v ? '비웠어요' : c.b.v ? '갈아입혔어요' : '골랐어요'}`; }
  if (c.k === 'looks') return `${c.id} 머리를 바꿨어요`;
  if (c.op === 'add' || c.op === 'del') { const n = lgName(c.k, c.a || c.b); return `${eul(n)} ${c.op === 'del' ? '지웠어요' : c.k === 'plan' || c.k === 'places' ? '담았어요' : '넣었어요'}`; }
  const ks = lgKeys(c), f = Object.keys(c.a);
  if (c.k === 'shop' && f.includes('done')) return c.a.done ? `${eul(c.n)} 샀어요` : `${eul(c.n)} 안 산 걸로 바꿨어요`;
  if (c.k === 'info' || c.k === 'budget') return ks.length === 1 ? `${eul(ks[0])} 바꿨어요` : c.k === 'info' ? '여행 정보를 고쳤어요' : '예산 설정을 고쳤어요';
  if (f.length === 1) {
    if (f[0] === 'day') return `${eul(c.n)} ${euro('DAY ' + c.a.day)} 옮겼어요`;
    if (['visited', 'fav', 'done'].includes(f[0])) return `${c.n} ${eul(ks[0])} ${c.a[f[0]] ? '했어요' : '풀었어요'}`.replace('기대되는 곳을 했어요', '기대되는 곳으로 골랐어요').replace('기대되는 곳을 풀었어요', '기대되는 곳에서 뺐어요');
  }
  return ks.length === 1 ? `${c.n} ${eul(ks[0])} 바꿨어요` : `${eul(c.n)} 고쳤어요`;
}
const lgLean = c => { const { full, bk, ...r } = c; return r; };

/* 올릴 때 기록 남기기: 올리기 직전 내용과 비교해서 내가 바꾼 것만 적어요 */
function logPush(id, before, after) {
  if (!C.user) return; const rv = TK.rv[id]; delete TK.rv[id];
  let ds; try { ds = lgDiff(before, after); } catch (e) { console.warn('log', e); return; } if (!ds.length) return;
  const { fs } = C, now = Date.now(), last = TK.last[id] = TK.last[id] || {}, ref = i => fs.doc(C.db, 'trips', id, 'log', i);
  const wr = (i, list, text) => { let c = JSON.stringify(list.map(lgLean)); if (c.length > 60000) c = JSON.stringify(list.map(lgLean), (k, v) => k === 'img' ? undefined : v); if (c.length > 250000) c = ''; const o = { by: C.user.uid, n: myInfo().n, at: fs.serverTimestamp(), t: text, w: list.length > 1 && !rv && list.multi ? lgWhere(list[0]).replace(/ DAY.*/, '') : lgWhere(list[0]), c }; if (rv) o.rv = rv.id; fs.setDoc(ref(i), o).catch(e => console.warn('log', e.code || e)); return i; };
  if (rv) { wr('l' + rand(15), ds, `‘${rv.t}’ 수정을 되돌렸어요`); TK.last[id] = {}; return; }
  // 예약을 고치면 함께 바뀌는 일정·지출은 한 줄로 묶어요
  const packs = [], used = new Set();
  ds.filter(c => c.k === 'bookings').forEach(c => { const x = c.full ? c.full[1] : c.a || c.b, ex = [x.exp, c.full && c.full[0].exp]; const l = [c]; used.add(c); ds.forEach(y => { const it = y.full ? y.full[1] : y.a || y.b; if ((y.k === 'plan' && y.op !== 'order' && it.bk === c.id) || (y.k === 'items' && ex.includes(y.id))) { l.push(y); used.add(y); } }); packs.push(l); });
  const g = new Map(); ds.forEach(c => { if (used.has(c)) return; const key = c.k + c.op; g.has(key) ? g.get(key).push(c) : g.set(key, [c]); });
  g.forEach(l => { if (l.length > 3) { l.multi = true; packs.push(l); } else l.forEach(c => packs.push([c])); });
  packs.forEach(l => {
    if (l.multi) { const nm = LG_LIST[l[0].k] || { fits: '코디', diary: '여행 기록' }[l[0].k] || '내용'; wr('l' + rand(15), l, `${nm} ${l.length}개를 ${{ add: '넣었어요', del: '지웠어요' }[l[0].op] || '고쳤어요'}`); return; }
    const c = l[0], ck = c.k + ':' + c.id, p = last[ck], cb = c.full ? c.full[0] : c.b, ca = c.full ? c.full[1] : c.a; delete last[ck];
    // 10분 안에 같은 칸을 이어서 고치면(글자를 이어 쓸 때 등) 새 줄 대신 앞 기록에 합쳐요
    if (l.length === 1 && p && now - p.at < 6e5 && same(p.now, cb ?? null)) {
      if (p.c.op === 'add' && c.op === 'edit') { const n = { ...p.c, a: ca }; last[ck] = { i: wr(p.i, [n], lgText(n)), at: now, c: n, now: ca }; return; }
      if (p.c.op === 'add' && c.op === 'del') { fs.deleteDoc(ref(p.i)).catch(() => { }); return; }
      if (p.c.op === c.op && (c.op === 'order' || same(Object.keys(p.c.a).sort(), Object.keys(c.a).sort()))) { const n = { ...c, b: p.c.b }; if (same(n.b, n.a)) { fs.deleteDoc(ref(p.i)).catch(() => { }); return; } last[ck] = { i: wr(p.i, [n], lgText(n)), at: now, c: n, now: ca }; return; }
    }
    const i = wr('l' + rand(15), l, lgText(c)); if (l.length === 1 && c.op !== 'del') last[ck] = { i, at: now, c, now: ca ?? null };
  });
}

/* 되돌리기 */
const lgRows = (t, k) => k === 'items' ? t.budget.items : t[k];
const lgSetF = (o, vals) => { for (const f in vals) if (vals[f] === null || vals[f] === undefined) { if (['time', 'title', 'memo', 'place', 'start', 'end'].includes(f)) o[f] = ''; else delete o[f]; } else o[f] = clone(vals[f]); };
function lgChanged(t, cs) { // 그 뒤에 또 바뀌었는지
  return cs.some(c => {
    if (c.op === 'order') return false; if (c.k === 'info') return Object.keys(c.a).some(f => !same(t[f] || null, c.a[f] || null)); if (c.k === 'budget') return Object.keys(c.a).some(f => !same(t.budget[f] || null, c.a[f] || null));
    if (c.k === 'diary') return (t.diary[c.id] || '') !== (c.a.v || ''); if (c.k === 'looks') return (t.looks[c.id] ?? null) !== c.a.v; if (c.k === 'fits') { const [d, n] = c.id.split('|'); return !same(t.fits[d]?.[n] ?? null, c.a.v); }
    const x = lgRows(t, c.k).find(y => y.id === c.id); if (c.op === 'del') return !!x; if (!x) return c.op === 'edit'; return c.op === 'add' ? !!lgPick(c.a, x, LG_SKIP[c.k]) : Object.keys(c.a).some(f => !same(x[f] || null, c.a[f] || null));
  });
}
function lgUndo(t, cs) {
  let n = 0;
  for (const c of cs) {
    if (c.k === 'info') { lgSetF(t, c.b); n++; continue; } if (c.k === 'budget') { lgSetF(t.budget, c.b); n++; continue; }
    if (c.k === 'diary' || c.k === 'looks') { if (c.b.v) t[c.k][c.id] = c.b.v; else delete t[c.k][c.id]; n++; continue; }
    if (c.k === 'fits') { const [d, w] = c.id.split('|'); if (!isObj(t.fits[d])) t.fits[d] = {}; if (c.b.v) t.fits[d][w] = clone(c.b.v); else delete t.fits[d][w]; n++; continue; }
    const l = lgRows(t, c.k), i = l.findIndex(x => x.id === c.id);
    if (c.op === 'order') { const ps = l.map((x, j) => x.day === c.d ? j : -1).filter(j => j >= 0), rk = x => { const j = c.b.indexOf(x.id); return j < 0 ? 1e6 : j; }, xs = ps.map(j => l[j]).sort((x, y) => rk(x) - rk(y)); ps.forEach((j, q) => { l[j] = xs[q]; }); n++; }
    else if (c.op === 'add') { if (i < 0) continue; l.splice(i, 1); if (c.k === 'places') t.plan.forEach(x => { if (x.place === c.id) x.place = ''; }); n++; }
    else if (c.op === 'del') { if (i >= 0) continue; l.splice(Math.min(c.i ?? l.length, l.length), 0, clone(c.b)); (c.r || []).forEach(p => { const x = t.plan.find(y => y.id === p); if (x && !x.place) x.place = c.id; }); n++; }
    else if (i >= 0) { lgSetF(l[i], c.b); n++; }
  }
  return n;
}
const lgParse = e => { if (e._c) return e._c; try { e._c = JSON.parse(e.c || '[]'); } catch (x) { e._c = []; } return e._c; };
function lgRevert(e) {
  const t = S.trips[TK.id]; if (!t) return; const cs = lgParse(e); if (!cs.length) return;
  const run = () => { const q = S.trips[TK.id]; if (!q) return; if (!lgUndo(q, cs)) { toast('되돌릴 내용이 이미 없어졌어요'); return; } TK.rv[q.id] = { id: e.id, t: e.t }; if (S.sel && !pById(q, S.sel)) S.sel = null; norm(q); save(q); render(); toast('이 수정을 되돌렸어요'); };
  // 아직 안 올라간 내 수정이 있으면 먼저 올려서 되돌리기만 따로 기록되게 해요
  const go2 = async () => { if (C.dirty.has(t.id) && navigator.onLine) await pushAll().catch(() => { }); run(); };
  if (lgChanged(t, cs)) ask('이 수정 뒤에 같은 곳이 또 바뀌었어요. 그래도 이 수정 전 내용으로 되돌릴까요?', go2, '되돌리기'); else go2();
}

/* 전·후 보여주기 */
function lgVal(t, c, f, v) {
  if (f === 'who' && c.k === 'pack') return v || '공동';
  if (v === null || v === undefined || v === '' || v === false) return '없음'; if (v === true) return '켬';
  if (f === 'day') return 'DAY ' + v; if (f === 'place' && c.k === 'plan') { const p = pById(t, v); return p ? p.name : '지워진 장소'; }
  if (f === 'price' && c.k === 'shop') return shY(t, v); if (f === 'done' && c.k === 'shop') return '샀어요'; if (f === 'hours') return (v.txt || []).join(', '); if (f === 'amount' || f === 'total') return won(v); if (Array.isArray(v)) return v.join(', ');
  if (f === 'f') return Object.values(v).filter(Boolean).join(' · ') || '없음'; if (typeof v === 'object') return '설정한 값'; return String(v);
}
function lgSide(t, cs, w) {
  const c = cs[0], multi = cs.length > 1 && cs.every(x => x.k === c.k), one = c => {
    const s = c[w];
    if (c.op === 'order') { const nm = i => (t.plan.find(x => x.id === i) || {}).title || '지워진 일정'; return s.map(nm).join(' → '); }
    if (c.k === 'diary') return s.v || '없음'; if (c.k === 'looks') return s.v === 'm' ? '긴 머리' : s.v === 's' ? '짧은 머리' : '기본';
    if (c.k === 'fits') { const r = s.v; if (!r) return '없음'; return PX.SLOTS.map(([k]) => isObj(r[k]) ? fitName(t, k, r[k]) : '').filter(Boolean).join(', ') || '기본 옷'; }
    if (c.op === 'add' || c.op === 'del') { if (!s) return c.op === 'add' ? '없음' : '지움'; return [s.time, lgName(c.k, s), c.k === 'items' ? won(s.amount) : ''].filter(Boolean).join(' '); }
    const fs = Object.keys(c.a), pos = fs.some(f => f === 'lat' || f === 'lng'), rest = fs.filter(f => f !== 'lat' && f !== 'lng');
    const ln = rest.map(f => (rest.length + (pos ? 1 : 0) > 1 ? LG_F[f] ? LG_F[f] + ': ' : '' : '') + lgVal(t, c, f, s[f])); if (pos) ln.push(s.lat ? (w === 'b' ? '원래 핀 위치' : '새 핀 위치') : '위치 없음'); return ln.join('\n');
  };
  if (!multi) return one(c); if (c.op === 'add') return w === 'b' ? '없음' : cs.map(x => lgName(x.k, x.a)).join(', '); if (c.op === 'del') return w === 'a' ? '지움' : cs.map(x => lgName(x.k, x.b)).join(', ');
  return cs.map(x => `${x.n || ''} ${one(x)}`.trim()).join('\n');
}

/* 사람: 여행에 적힌 이름과 맞으면 픽셀 얼굴로 */
function tkWho(t, u, n) {
  const cl = t._c || { members: [], info: {} }, nm = x => ((cl.info[x] || {}).n || '').replace(/\s/g, ''), hit = x => t.people.find(p => p && nm(x) && (nm(x).includes(p) || p.includes(nm(x))));
  let p = hit(u); if (!p && cl.members.includes(u) && cl.members.length === t.people.length) { const free = t.people.filter(q => !cl.members.some(m => hit(m) === q)), no = cl.members.filter(m => !hit(m)); if (free.length === 1 && no.length === 1) p = free[0]; }
  if (p) { const lk = fitLook(t, p); return { n: p, a: `<span class="tlk-f">${PX.svg(lk, { ...FDEF, top: lk === 'm' ? { s: 'knit', c: 'white' } : { s: 'hood', c: 'sky' } }).replace(/viewBox="[^"]*"/, `viewBox="${lk === 'm' ? '3 3' : '3 1'} 18 18"`)}</span>` }; }
  const i = cl.info[u] || { n: n || '여행자' }; return { n: i.n || n || '여행자', a: avatar(i) };
}
const tkT = d => `${d.getHours() < 12 ? '오전' : '오후'} ${d.getHours() % 12 || 12}:${pad(d.getMinutes())}`;
const tkDay = d => `${d.getFullYear() !== new Date().getFullYear() ? d.getFullYear() + '년 ' : ''}${d.getMonth() + 1}월 ${d.getDate()}일`;
const tkAgo = d => { const n = Math.round((today() - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); return (n === 0 ? '오늘' : n === 1 ? '어제' : `${d.getMonth() + 1}.${d.getDate()}`) + ' ' + tkT(d); };
const tkLink = s => h(s).replace(/https?:\/\/[^\s<]+/g, u => { const m = u.match(/^(.*?)((?:&quot;|&#39;|&gt;|[).,!?])*)$/); return `<a href="${m[1]}" target="_blank" rel="noopener">${m[1]}</a>${m[2]}`; });
const tkSeenK = () => `td.seen.${C.user ? C.user.uid : ''}.${TK.id}`;
const tkSeen = () => { try { return +localStorage.getItem(tkSeenK()) || 0; } catch (e) { return 0; } };
const tkUnread = () => { if (!C.user) return 0; const s = tkSeen(); return TK.chat.filter(m => m.by !== C.user.uid && +m.at > s).length; };
const tkWide = () => innerWidth >= 1100;

/* 연결 */
function tkStop() { TK.subs.forEach(f => f()); TK.subs = []; clearTimeout(TK.tm); }
function tkSync() { // 화면이 바뀔 때마다: 지금 여행에 맞춰 연결하고, 못 쓰는 화면이면 숨겨요
  const t = S.view === 'trip' && T(), ok = !!(t && t._c && C.user && C.db);
  if (!ok) { if (S.view !== 'trip' || !t || !t._c || !C.user) { if (TK.id) { tkStop(); TK.id = null; } $('#talk').hidden = true; document.body.classList.remove('talkon'); } return; }
  if (TK.id !== t.id) { tkStop(); Object.assign(TK, { id: t.id, chat: [], log: [], nc: 100, nl: 150, moreC: false, moreL: false, who: 'all', exp: null, ref: null, pick: false, ready: false }); $('#talk').innerHTML = ''; tkListen(); if (TK.auto === undefined) { TK.auto = 1; try { if (tkWide() && localStorage.getItem('td.talk') === '1') TK.open = true; } catch (e) { } } if (!tkWide()) TK.open = false; }
  tkShow(); tkBadge(); tkStamp();
}
function tkListen() {
  const { fs } = C, id = TK.id; tkStop(); let first = true;
  const sub = (kind, n, cb) => fs.onSnapshot(fs.query(fs.collection(C.db, 'trips', id, kind), fs.orderBy('at', 'desc'), fs.limit(n)), snap => {
    if (TK.id !== id) return; if (TK.old && !snap.metadata.fromCache) { TK.old = false; TK.redraw = true; }
    const l = []; snap.forEach(d => { const x = d.data({ serverTimestamps: 'estimate' }); l.push({ ...x, id: d.id, at: x.at && x.at.toDate ? x.at.toDate() : new Date(+x.at || Date.now()) }); }); l.reverse(); if (TK.redraw) { TK.redraw = false; $('#talk').innerHTML = ''; tkShow(); } cb(l, l.length >= n, snap);
  }, e => { if (TK.id !== id) return; console.warn('talk', e.code || e); if (e.code === 'permission-denied') { if (!TK.old) { TK.old = true; $('#talk').innerHTML = ''; } tkShow(); clearTimeout(TK.tm); TK.tm = setTimeout(() => { if (TK.id === id) tkListen(); }, 12000); } });
  TK.subs = [
    sub('chat', TK.nc, (l, more, snap) => {
      const had = new Set(TK.chat.map(m => m.id)); TK.chat = l; TK.moreC = more; TK.ready = true;
      if (!first && !snap.metadata.fromCache) { const nw = l.filter(m => !had.has(m.id) && m.by !== C.user.uid && Date.now() - m.at < 6e4).pop(); if (nw && !(TK.open && TK.tab === 'chat')) { const t = S.trips[id]; if (t) toast(`${tkWho(t, nw.by, nw.n).n}: ${nw.text.slice(0, 40)}`); } }
      if (!snap.metadata.fromCache) first = false; tkBody(); tkBadge();
    }),
    sub('log', TK.nl, (l, more) => { TK.log = l; TK.moreL = more; tkBody(); tkStamp(); })
  ];
}
function tkBadge() { const b = $('.talkbtn'); if (!b) return; if (TK.open && TK.tab === 'chat' && !document.hidden && TK.chat.length) { try { localStorage.setItem(tkSeenK(), Math.max(tkSeen(), +TK.chat[TK.chat.length - 1].at)); } catch (e) { } } const n = tkUnread(), i = $('i', b); i.hidden = !n; i.textContent = n > 99 ? '99+' : n; b.setAttribute('aria-expanded', TK.open); $('.tl', b).textContent = TK.open && tkWide() ? '채팅·기록 닫기' : '채팅·기록'; b.setAttribute('aria-label', n ? `채팅·기록, 안 읽은 메시지 ${n}개` : '채팅·기록'); }
document.addEventListener('visibilitychange', () => { if (!document.hidden && TK.id) tkBadge(); });
const tkBtn = t => t._c && C.user ? `<button class="btn sm ghost talkbtn" data-a="talk" aria-expanded="${TK.open}">${ic('chat')}<span class="tl">채팅·기록</span><i hidden></i></button>` : '';

/* 그리기 */
function tkShow() {
  const el = $('#talk'), t = S.trips[TK.id]; if (!t) return;
  const was = !el.hidden; el.hidden = !TK.open; document.body.classList.toggle('talkon', TK.open); if (was !== TK.open && tkWide()) setTimeout(() => dispatchEvent(new Event('resize')), 60);
  if (!TK.open) return; if (!$('.tlk-h', el)) tkShell(t); tkBody();
}
function tkShell(t) {
  const el = $('#talk'), me = C.user.uid, ms = t._c.members, others = ms.filter(u => u !== me).map(u => tkWho(t, u).n);
  el.innerHTML = `<header class="tlk-h"><span class="tlk-fs">${ms.slice(0, 4).map(u => tkWho(t, u).a).join('')}</span><div><b>${h(t.name)}</b><small>${h(ms.map(u => tkWho(t, u).n).join(', '))}</small></div><button class="ib" data-a="talk" aria-label="채팅·기록 닫기">${ic('x')}</button></header>
  <div class="tlk-t" role="tablist"><button role="tab" data-a="tkTab" data-k="chat" aria-selected="${TK.tab === 'chat'}">채팅</button><button role="tab" data-a="tkTab" data-k="log" aria-selected="${TK.tab === 'log'}">수정 기록</button></div>
  ${TK.old ? `<div class="tlk-l"><div class="locbox rulebox" style="gap:10px;font-size:14px">${t._c.owner === me ? `<b>처음 한 번만: 보안 규칙 바꾸기</b><span>채팅과 수정 기록을 쓰려면 Firebase 규칙을 새 걸로 바꿔야 해요.</span><ol class="steps"><li><button type="button" class="btn sm" data-a="copyRules">${ic('copy')}새 규칙 복사</button></li><li><a href="https://console.firebase.google.com/project/${h(encodeURIComponent(fbConfig().projectId))}/firestore/databases/-default-/security/rules" target="_blank" rel="noopener">Firebase 규칙 화면 열기</a></li><li>원래 내용을 지우고 붙여넣은 뒤 <b>게시</b></li></ol>` : '<span>아직 준비 중이에요. 여행을 만든 사람이 보안 규칙을 바꾸면 자동으로 열려요.</span>'}</div></div>`
    : TK.tab === 'chat' ? `<div class="tlk-l" id="tkList" role="log" aria-live="polite"></div><div class="tlk-c"><div id="tkRef"></div><form id="tkForm"><button type="button" class="ib" data-a="tkPick" aria-label="일정 붙이기" title="일정 붙이기">${ic('pin')}</button><textarea id="tkIn" rows="1" maxlength="2000" placeholder="${h(others.length === 1 ? others[0] + '님에게 메시지 보내기' : others.length ? '메시지 보내기' : '메모처럼 남겨두기')}" aria-label="메시지"></textarea><button class="btn pri" type="submit">보내기</button></form></div>`
      : `<div class="tlk-w">${[['all', '모두'], ...ms.map(u => [u, tkWho(t, u).n])].map(([k, n]) => `<button class="chip" data-a="tkWho" data-k="${h(k)}" aria-pressed="${TK.who === k}">${h(n)}</button>`).join('')}<button class="tx" id="tkClr" data-a="tkClear" hidden></button></div><div class="tlk-l log" id="tkList"></div>`}`;
  TK.bottom = true; const i = $('#tkIn'); if (i) { i.value = TK.drafts[TK.id] || ''; tkGrow(i); }
  tkRefDraw();
}
const tkGrow = i => { i.style.height = 'auto'; i.style.height = Math.min(120, i.scrollHeight + 2) + 'px'; };
function tkRefDraw() {
  const el = $('#tkRef'), t = S.trips[TK.id]; if (!el || !t) return;
  if (TK.pick) { const nd = nDays(t); el.innerHTML = `<div class="tlk-p"><div class="row"><b>어떤 일정 얘기인가요?</b><button type="button" class="tx" data-a="tkPick">닫기</button></div>${t.plan.length ? Array.from({ length: nd }, (_, i) => i + 1).map(d => { const l = t.plan.filter(x => x.day === d); return l.length ? `<small>DAY ${d}</small>${l.map(x => `<button type="button" data-a="tkSetRef" data-id="${h(x.id)}">${x.time ? `<span>${h(x.time)}</span>` : ''}${h(lgName('plan', x))}</button>`).join('')}` : ''; }).join('') : '<p class="hint">아직 일정이 없어요.</p>'}</div>`; }
  else el.innerHTML = TK.ref ? `<div class="tlk-r"><span><b>${h(TK.ref.l)}</b> 얘기하는 중</span><button type="button" class="tx" data-a="tkNoRef">빼기</button></div>` : '';
}
function tkBody() {
  const el = $('#tkList'), t = S.trips[TK.id]; if (!el || !t || !TK.open || TK.old) return;
  const nearB = el.scrollHeight - el.scrollTop - el.clientHeight < 80, keep = el.scrollHeight - el.scrollTop, more = TK.grow; let html = '', day = '';
  const dv = (d, long) => { const k = iso(d); if (k === day) return ''; day = k; return `<div class="tlk-d">${long && k === iso(today()) ? '오늘 · ' : ''}${tkDay(d)} (${WD[d.getDay()]})</div>`; };
  if (TK.tab === 'chat') {
    const from = TK.moreC && TK.chat.length ? +TK.chat[0].at : 0, ev = TK.chat.map(m => ({ at: m.at, m })), gs = []; let g = null;
    [...TK.chat.map(m => ({ at: +m.at, m })), ...TK.log.filter(e => +e.at >= from).map(e => ({ at: +e.at, e }))].sort((a, b) => a.at - b.at).forEach(x => { if (x.m) { g = null; return; } if (g && g.by === x.e.by && x.at - g.last < 6e5) { g.es.push(x.e); g.last = x.at; } else gs.push(g = { by: x.e.by, es: [x.e], last: x.at }); });
    gs.forEach(q => ev.push({ at: new Date(q.last), g: q })); ev.sort((a, b) => a.at - b.at);
    ev.forEach(({ at, m, g }) => {
      html += dv(at); const u = tkWho(t, (m || g).by, (m || g.es[0]).n);
      if (g) { const e = g.es[g.es.length - 1]; html += `<button class="tlk-e" data-a="tkSee" data-id="${h(e.id)}">${h(u.n)}님이 ${h(g.es.length > 1 ? `${g.es.length}가지를 고쳤어요` : e.t)} · ${tkT(at)}<u>보기</u></button>`; return; }
      const mine = m.by === C.user.uid;
      html += `<div class="tlk-m${mine ? ' my' : ''}">${u.a}<div><small>${mine ? `<button class="tx" data-a="tkDel" data-id="${h(m.id)}">지우기</button>` : ''}<b>${h(u.n)}</b> ${at.getMonth() + 1}.${at.getDate()} ${tkT(at)}</small><div class="bb">${m.ref && m.ref.l ? `<button class="rf" data-a="tkGo" data-k="${h(m.ref.k)}" data-id="${h(m.ref.id)}">${h(m.ref.l)}</button>` : ''}${tkLink(m.text)}</div></div></div>`;
    });
    if (TK.moreC) html = `<button class="btn sm ghost tlk-more" data-a="tkMore" data-k="nc">이전 대화 더 보기</button>` + html;
    if (!ev.length) html = `<p class="tlk-empty">${TK.ready ? '아직 대화가 없어요. 첫 메시지를 남겨보세요.' : '불러오는 중이에요…'}</p>`;
  } else {
    const un = new Set(TK.log.map(e => e.rv).filter(Boolean)), l = TK.log.filter(e => TK.who === 'all' || e.by === TK.who).reverse();
    l.forEach(e => {
      const u = tkWho(t, e.by, e.n), on = TK.exp === e.id, cs = on ? lgParse(e) : []; html += dv(e.at, true);
      html += `<div class="tlk-x${on ? ' on' : ''}" data-id="${h(e.id)}"><button class="hd" data-a="tkExp" data-id="${h(e.id)}" aria-expanded="${on}">${u.a}<span><span><b>${h(u.n)}</b> ${h(e.t)}</span><small>${tkT(e.at)} · ${h(e.w)}</small></span>${ic('chev')}</button>${on ? `<div class="bd">${cs.length ? `<dl><dt>전</dt><dd class="b">${h(lgSide(t, cs, 'b'))}</dd><dt>후</dt><dd class="a">${h(lgSide(t, cs, 'a'))}</dd></dl>` : '<p class="hint">자세한 내용이 너무 커서 저장하지 않았어요.</p>'}<div class="row">${un.has(e.id) ? '<span class="muted">되돌렸어요</span>' : cs.length ? `<button class="btn sm" data-a="tkUndo" data-id="${h(e.id)}">이 수정만 되돌리기</button>` : ''}<button class="tx" data-a="tkAsk" data-id="${h(e.id)}">채팅에서 물어보기</button>${cs.length ? `<button class="tx" data-a="tkGoLog" data-id="${h(e.id)}">화면에서 보기</button>` : ''}${lgMine(t, e.by) ? `<button class="tx" data-a="tkDelLog" data-id="${h(e.id)}">기록 지우기</button>` : ''}</div></div>` : ''}</div>`;
    });
    const cb = $('#tkClr'), cw = lgClearWho(t); if (cb) { cb.hidden = !cw || !TK.log.some(e => cw === 'all' || e.by === cw); cb.textContent = cw === 'all' ? '모두 지우기' : cw === C.user.uid ? '내 기록 지우기' : `${tkWho(t, cw).n} 기록 지우기`; }
    if (TK.moreL) html += `<button class="btn sm ghost tlk-more" data-a="tkMore" data-k="nl">이전 기록 더 보기</button>`;
    if (!l.length) html = `<p class="tlk-empty">${TK.ready ? (TK.log.length ? '이 사람이 고친 기록이 없어요.' : '아직 기록이 없어요. 지금부터 고치는 내용이 여기에 쌓여요.') : '불러오는 중이에요…'}</p>`;
  }
  el.innerHTML = html;
  if (TK.tab === 'chat') { if (more) { el.scrollTop = el.scrollHeight - keep; TK.grow = false; } else if (TK.bottom || nearB) el.scrollTop = el.scrollHeight; if (TK.ready) TK.bottom = false; }
}
/* 일정 카드에 마지막으로 고친 사람 */
function tkStamp() {
  if (S.view !== 'trip' || S.tab !== 'plan') return; const t = T(); if (!t || TK.id !== t.id) return; const m = new Map();
  TK.log.forEach(e => lgParse(e).forEach(c => { if (c.k === 'plan' && c.op !== 'order') m.set(c.id, e); }));
  $$('.pc[data-id]').forEach(p => { const e = m.get(p.dataset.id); let w = $('.lastby', p); if (!e) { w && w.remove(); return; } if (!w) { w = document.createElement('p'); w.className = 'lastby'; p.append(w); } const u = tkWho(t, e.by, e.n); w.innerHTML = `${u.a}<span>${h(u.n)} · ${tkAgo(e.at)}</span>`; });
}
function tkGoTo(k, id) {
  const t = T(); if (!t) return; if (!tkWide()) { TK.open = false; tkShow(); tkBadge(); }
  const tab = { plan: 'plan', places: 'map', bookings: 'book', pack: 'pack', shop: 'pack', items: 'budget', budget: 'budget', closet: 'fit', fits: 'fit', looks: 'fit', diary: 'note', info: S.tab }[k] || S.tab;
  if (k === 'shop' || k === 'pack') S.packm = k; if (k === 'plan') { S.day = 'all'; if (!/^order/.test(id) && !t.plan.some(x => x.id === id)) { toast('지금은 지워진 일정이에요'); return; } } if (k === 'places') { if (!pById(t, id)) { toast('지금은 지워진 장소예요'); return; } S.sel = id; S.day = 'all'; S.cat = '전체'; S.q = ''; } if (k === 'fits') { S.fday = +id.split('|')[0]; S.fwho = id.split('|')[1]; }
  const hl = () => { const e = k === 'plan' ? $(/^order/.test(id) ? `.dcol[data-day="${CSS.escape(id.slice(5))}"]` : `.pc[data-id="${CSS.escape(id)}"]`) : null; if (!e) return; e.scrollIntoView({ block: 'center', inline: 'center', behavior: reduced() ? 'auto' : 'smooth' }); e.classList.remove('hl'); void e.offsetWidth; e.classList.add('hl'); setTimeout(() => e.classList.remove('hl'), 3200); };
  if (S.tab !== tab) go(tab); else render(); setTimeout(hl, 450);
}
function tkSend() {
  const i = $('#tkIn'), text = i.value.trim(), id = TK.id, ref = TK.ref; if (!text || !C.user) return; const { fs } = C, m = { by: C.user.uid, n: myInfo().n, at: fs.serverTimestamp(), text }; if (ref) m.ref = ref;
  i.value = ''; TK.drafts[id] = ''; TK.ref = null; TK.pick = false; TK.bottom = true; tkGrow(i); tkRefDraw(); i.focus();
  fs.setDoc(fs.doc(C.db, 'trips', id, 'chat', 'm' + rand(15)), m).catch(e => { console.warn('chat', e); toast('메시지를 보내지 못했어요 · 다시 눌러주세요'); const j = $('#tkIn'); if (j && !j.value && TK.id === id) { j.value = text; TK.ref = ref || null; tkGrow(j); tkRefDraw(); } });
}
/* 기록 지우기: 만든 사람은 모두, 동행자는 자기 기록만 (보안 규칙과 같게) */
const lgMine = (t, by) => !!(t._c && C.user && (by === C.user.uid || t._c.owner === C.user.uid));
const lgClearWho = t => !t._c || !C.user ? '' : t._c.owner === C.user.uid ? TK.who : TK.who === 'all' || TK.who === C.user.uid ? C.user.uid : '';
async function lgClear(id, who) {
  if (!navigator.onLine) { toast('인터넷이 있어야 한꺼번에 지울 수 있어요'); return; } const { fs } = C; TK.last[id] = {}; let n = 0, bad = 0;
  try { const q = await fs.getDocs(fs.collection(C.db, 'trips', id, 'log')), l = []; q.forEach(d => { if (who === 'all' || d.data().by === who) l.push(d.ref); }); for (let i = 0; i < l.length; i += 20) await Promise.all(l.slice(i, i + 20).map(x => fs.deleteDoc(x).then(() => { n++; }, () => { bad++; }))); } catch (e) { console.warn('clear', e.code || e); bad++; }
  toast(bad ? (n ? `기록 ${n}개를 지웠고, 일부는 지우지 못했어요` : '기록을 지우지 못했어요 · 잠시 뒤 다시 해주세요') : `기록 ${n}개를 지웠어요`);
}
async function tkPurge(id) { const { fs } = C; for (const k of ['chat', 'log']) try { const s = await fs.getDocs(fs.collection(C.db, 'trips', id, k)), l = []; s.forEach(d => l.push(fs.deleteDoc(d.ref))); await Promise.all(l); } catch (e) { console.warn('purge', e.code || e); } }
const tkSetTab = k => { TK.tab = k; tkShell(S.trips[TK.id]); tkBody(); tkBadge(); };
function talkActs(t, b, id, k) {
  const e = id && TK.log.find(x => x.id === id);
  return {
    talk: () => { TK.open = !TK.open; try { if (tkWide()) localStorage.setItem('td.talk', TK.open ? '1' : '0'); } catch (x) { } if (TK.open) { TK.bottom = true; $('#talk').innerHTML = ''; } tkShow(); tkBadge(); if (TK.open) (coarse ? $('#talk .ib') : $('#tkIn') || $('#talk .ib'))?.focus({ preventScroll: true }); else $('.talkbtn')?.focus({ preventScroll: true }); },
    tkTab: () => tkSetTab(k), tkWho: () => { TK.who = k; $$('.tlk-w .chip').forEach(x => x.setAttribute('aria-pressed', x.dataset.k === k)); tkBody(); },
    tkExp: () => { TK.exp = TK.exp === id ? null : id; tkBody(); $(`.tlk-x[data-id="${CSS.escape(id)}"] .hd`)?.focus({ preventScroll: true }); },
    tkSee: () => { TK.who = 'all'; TK.exp = id; tkSetTab('log'); $(`.tlk-x[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'center' }); },
    tkUndo: () => e && lgRevert(e), tkMore: () => { TK[k] += 150; TK.grow = k === 'nc'; tkListen(); },
    tkDelLog: () => { const tid = TK.id; if (e) ask('이 기록을 지울까요? 기록만 사라지고 고친 내용은 그대로예요. 지운 뒤에는 이 수정을 되돌릴 수 없고, 함께하는 사람 화면에서도 사라져요.', () => { TK.last[tid] = {}; TK.exp = null; C.fs.deleteDoc(C.fs.doc(C.db, 'trips', tid, 'log', id)).then(() => toast('기록을 지웠어요'), () => toast('지우지 못했어요 · 연결을 확인해주세요')); }, '지우기'); },
    tkClear: () => { const tid = TK.id, q = S.trips[tid], who = q && lgClearWho(q); if (who) ask(`‘${q.name}’ 여행의 ${who === 'all' ? '수정 기록을 모두' : who === C.user.uid ? '내 수정 기록을 모두' : `${tkWho(q, who).n}님의 수정 기록을 모두`} 지울까요? 여행 내용과 채팅은 그대로예요. 지운 기록은 되살릴 수 없고, 그 수정들을 되돌릴 수도 없어요.`, () => lgClear(tid, who), '모두 지우기'); },
    tkAsk: () => { const c = e && lgParse(e)[0]; if (e) { TK.ref = { k: c ? c.k : 'info', id: c ? String(c.id) : '', l: `${e.w} · ${e.t}`.slice(0, 120) }; tkSetTab('chat'); $('#tkIn').focus(); } },
    tkGoLog: () => { const c = e && lgParse(e)[0]; c && tkGoTo(c.k, String(c.id)); }, tkGo: () => tkGoTo(k, id),
    tkPick: () => { TK.pick = !TK.pick; tkRefDraw(); }, tkNoRef: () => { TK.ref = null; tkRefDraw(); $('#tkIn').focus(); },
    tkSetRef: () => { const x = t.plan.find(y => y.id === id); if (x) TK.ref = { k: 'plan', id, l: `DAY ${x.day} · ${lgName('plan', x)}` }; TK.pick = false; tkRefDraw(); $('#tkIn').focus(); },
    tkDel: () => { const tid = TK.id; ask('이 메시지를 지울까요? 함께하는 사람 화면에서도 사라져요.', () => { C.fs.deleteDoc(C.fs.doc(C.db, 'trips', tid, 'chat', id)).catch(() => toast('지우지 못했어요 · 연결을 확인해주세요')); }, '지우기'); }
  };
}
$('#talk').addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'tkForm') tkSend(); });
$('#talk').addEventListener('input', e => { if (e.target.id === 'tkIn') { TK.drafts[TK.id] = e.target.value; tkGrow(e.target); } });
$('#talk').addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#modal').innerHTML) return; TK.open = true; talkActs(T()).talk(); return; } if (e.target.id === 'tkIn' && e.key === 'Enter' && !e.shiftKey && !coarse && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); tkSend(); } });
// 휴대폰 자판이 올라오면 그만큼 줄여요
if (window.visualViewport) { const f = () => { const v = visualViewport, el = $('#talk'); el.style.setProperty('--vh', v.height + 'px'); el.style.setProperty('--vt', v.offsetTop + 'px'); if (!tkWide() && document.activeElement?.id === 'tkIn') { const l = $('#tkList'); if (l) l.scrollTop = l.scrollHeight; } }; visualViewport.addEventListener('resize', f); visualViewport.addEventListener('scroll', f); f(); }

/* ── 지금 근처: 담아둔 곳 + 주변 추천 ── */
const NR = { base: null, far: false, err: '', acc: 0, cat: 'eat', closed: false, kind: 'any', r: 800, sort: 'best', res: null, busy: false, note: '', cache: new Map() };
const NR_CAT = [['eat', '먹을 곳', ['식당', '카페']], ['cafe', '카페', ['카페']], ['see', '볼거리', ['관광지', '쇼핑', '액티비티']], ['all', '전체', null]];
const NR_KIND = [['any', '아무거나', '맛집', 'restaurant'], ['ramen', '라멘', '라멘'], ['sushi', '스시·해산물', '스시 해산물'], ['meat', '고기·구이', '고기 구이 야키니쿠'], ['izakaya', '이자카야·술집', '이자카야 술집'], ['noodle', '우동·소바', '우동 소바'], ['curry', '카레·돈카츠', '카레 돈카츠'], ['cafe', '카페', '카페', 'cafe'], ['sweet', '디저트·빵', '디저트 베이커리']];
const NR_CAP = 400; // 기기마다 한 달 상한 (구글 무료 1,000회 안쪽)
const nrMonth = () => 'td.near.' + iso(new Date()).slice(0, 7);
const nrUsed = () => { try { return +localStorage.getItem(nrMonth()) || 0; } catch (e) { return 0; } };
/* 지금 열었는지: 자정을 넘기는 가게는 전날 영업까지 봐요 */
function openNow(p, now = new Date()) {
  const H = p.hours; if (!H) return null; const per = (H.per || []).map(x => typeof x === 'string' ? x.split(',').map(Number) : x);
  if (!per.length) return null; if (per.some(x => x[2] < 0)) return { open: true, until: '24시간' };
  const W = 10080, tt = now.getDay() * 1440 + now.getHours() * 60 + now.getMinutes(), hm = m => `${pad(Math.floor(m % 1440 / 60))}:${pad(m % 60)}`; let next = null;
  for (const [od, om, cd, cm] of per) { const o = od * 1440 + om; let c = cd * 1440 + cm; if (c <= o) c += W; for (const x of [tt, tt + W]) if (x >= o && x < c) return { open: true, until: hm(c) + '까지', left: c - x }; const w = (o - tt + W) % W; if (next === null || w < next.w) next = { w, od, om }; }
  const dd = Math.floor((tt % 1440 + next.w) / 1440); return { open: false, next: `${dd === 0 ? '오늘' : dd === 1 ? '내일' : WD[next.od] + '요일'} ${hm(next.om)}에 열어요` };
}
const nrGo = (ll, gid, d, n) => inKR({ lat: ll[0], lng: ll[1] }) ? `https://map.kakao.com/link/to/${encodeURIComponent(String(n || '도착').replace(/,/g, ' '))},${ll[0]},${ll[1]}` : `https://www.google.com/maps/dir/?api=1&destination=${ll[0]},${ll[1]}${gid ? '&destination_place_id=' + encodeURIComponent(gid) : ''}&travelmode=${d < 2.5 ? 'walking' : 'transit'}`;
const nrDist = d => `${fdist(d)}${d < 4 ? ` · 걸어서 ${fmin(est(d, 'walk').min)}` : ''}`;
function nearOpen() {
  const t = T(); if (!t) return; Object.assign(NR, { base: null, far: false, err: '', acc: 0, closed: false, res: null, note: '', busy: false, tid: t.id, me: null });
  modal(`<div class="nearm"></div><h2>지금 근처<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2><div id="nrB"></div>`); nearDraw(); nearLocate();
}
function nearLocate() {
  const t = S.trips[NR.tid], fall = why => { NR.err = why; const c = nrBases(t)[0]; NR.base = c ? { ll: [c.lat, c.lng], id: c.id } : null; nearDraw(); };
  if (!navigator.geolocation) { fall('이 기기에서는 위치를 쓸 수 없어요.'); return; } NR.err = ''; NR.finding = true; nearDraw();
  navigator.geolocation.getCurrentPosition(pos => {
    NR.finding = false; if (!$('#nrB') || NR.tid !== t.id) return; const ll = [pos.coords.latitude, pos.coords.longitude], c = center(t); NR.acc = pos.coords.accuracy || 0; NR.me = ll;
    if (c && km(ll, c) > 100) { fall(`지금은 ${t.place || t.name}에서 멀리 있어요. 아래에서 고른 곳 기준으로 미리 볼 수 있어요.`); return; } NR.base = { ll }; nearDraw();
  }, e => { NR.finding = false; if ($('#nrB')) fall(e.code === 1 ? '위치 권한이 꺼져 있어요. 브라우저 설정에서 허용하거나, 아래에서 기준 장소를 골라주세요.' : '위치를 찾지 못했어요. 아래에서 기준 장소를 골라주세요.'); }, { enableHighAccuracy: true, maximumAge: 60000, timeout: 15000 });
}
const nrBases = t => t.places.filter(has).sort((a, b) => (b.cat === '숙소') - (a.cat === '숙소'));
function nearDraw() {
  const el = $('#nrB'), t = S.trips[NR.tid]; if (!el || !t) return; const keep = $('#modal .mbox')?.scrollTop || 0, B = NR.base, bs = nrBases(t);
  const chips = (arr, cur, a) => arr.map(x => `<button type="button" class="chip" data-a="${a}" data-k="${x[0]}" aria-pressed="${x[0] === cur}">${x[1]}</button>`).join('');
  let s = '';
  if (NR.finding) s += `<p class="nrp">${ic('locate')}내 위치를 찾는 중이에요…</p>`;
  else if (B && !B.id) s += `<p class="nrp">${ic('locate')}내 위치 기준${NR.acc > 1000 ? ' · 위치가 대략이라 거리가 다를 수 있어요' : ''}<button type="button" class="nrx" data-a="nearRe">다시 찾기</button></p>`;
  else s += `<p class="nrw">${h(NR.err)}</p>${bs.length ? `<label class="nrl">기준 장소<select id="nrBase">${bs.map(p => `<option value="${h(p.id)}" ${B && B.id === p.id ? 'selected' : ''}>${h(p.name)}</option>`).join('')}</select></label>` : ''}${NR.me ? '' : `<button type="button" class="btn sm ghost" data-a="nearRe">${ic('locate')}내 위치 다시 찾기</button>`}`;
  if (!B) { el.innerHTML = s; return; }
  // 담아둔 곳
  const cs = NR_CAT.find(x => x[0] === NR.cat)[2], now = new Date(), all = t.places.filter(p => has(p) && !p.closed && p.id !== B.id && (cs ? cs.includes(p.cat) : p.cat !== '숙소' && p.cat !== '교통')).map(p => ({ p, d: km(B.ll, [p.lat, p.lng]), o: openNow(p, now) })).sort((a, b) => a.d - b.d);
  const op = all.filter(x => x.o && x.o.open), un = all.filter(x => !x.o), cl = all.filter(x => x.o && !x.o.open);
  const row = ({ p, d, o }) => `<li class="nr${o && !o.open ? ' off' : ''}"><div><b>${h(p.name)}</b><small>${h(p.cat)} · ${nrDist(d)}</small><small class="${o ? o.open ? o.left && o.left <= 45 ? 'soon' : 'ok' : '' : ''}">${o ? o.open ? (o.left && o.left <= 45 ? '곧 닫아요 · ' : '영업 중 · ') + h(o.until) : h(o.next) : '영업시간을 몰라요'}${p.rating ? ` · ★ ${(+p.rating).toFixed(1)}` : ''}</small></div><div class="nra"><button type="button" class="btn sm ghost" data-a="nearSee" data-id="${h(p.id)}">보기</button><a class="btn sm" href="${h(nrGo([p.lat, p.lng], p.gid, d, p.name))}" target="_blank" rel="noopener">길찾기</a></div></li>`;
  s += `<section class="nrs"><h3>담아둔 곳 <small>${pad(now.getHours())}:${pad(now.getMinutes())}에 문 연 곳 ${op.length}</small></h3><div class="nrc">${chips(NR_CAT, NR.cat, 'nearCat')}</div>${op.length ? `<ul>${op.map(row).join('')}</ul>` : `<p class="hint">${all.length ? '지금 문 연 게 확인된 곳이 없어요.' : '이 종류로 담아둔 곳이 아직 없어요.'}</p>`}${un.length || cl.length ? `<button type="button" class="nrx" data-a="nearClosed" aria-expanded="${NR.closed}">${NR.closed ? '접기' : [cl.length && `문 닫은 곳 ${cl.length}`, un.length && `영업시간 모르는 곳 ${un.length}`].filter(Boolean).join(' · ') + ' 보기'}</button>${NR.closed ? `<ul>${un.concat(cl).map(row).join('')}</ul>` : ''}` : ''}</section>`;
  // 주변 추천
  if (!t._ro) {
    s += `<section class="nrs"><h3>주변 추천 <small>지금 영업 중인 곳만</small></h3>`;
    if (!useGoogle()) s += '<p class="hint">구글 지도가 연결돼 있을 때 쓸 수 있어요.</p>';
    else {
      s += `<div class="nrc">${chips(NR_KIND, NR.kind, 'nearKind')}</div><div class="nrf"><div class="nrc">${chips([[800, '걸어서 15분'], [1600, '걸어서 30분']], NR.r, 'nearR')}</div><button type="button" class="btn pri" data-a="nearFind" ${NR.busy ? 'disabled' : ''}>${ic('search')}${NR.busy ? '찾는 중…' : '주변 찾기'}</button></div>`;
      if (NR.note) s += `<p class="hint">${h(NR.note)}</p>`;
      if (NR.res) {
        const l = NR.res.slice().sort((a, b) => NR.sort === 'near' ? a.d - b.d : b.sc - a.sc);
        if (l.length) s += `<div class="nrc nro">${chips([['best', '추천순'], ['near', '가까운 순']], NR.sort, 'nearSort')}</div><ul>${l.map(x => { const sv = nrSaved(t, x), o = openNow(x); return `<li class="nr"><div><b>${h(x.name)}</b><small>${h([x.type, nrDist(x.d)].filter(Boolean).join(' · '))}</small><small>${x.rating ? `<span class="hstar">★ ${x.rating.toFixed(1)}</span> 리뷰 ${x.nrat.toLocaleString()}개` : '아직 별점이 없어요'}${o && o.open ? ` · ${o.left && o.left <= 45 ? '<span class="soon">곧 닫아요 · ' + h(o.until) + '</span>' : h(o.until)}` : ''}</small></div><div class="nra">${sv ? '<span class="nrd">담아둠</span>' : `<button type="button" class="btn sm ghost" data-a="nearAdd" data-id="${h(x.gid)}">${ic('plus')}담기</button>`}<a class="btn sm ghost" href="${h(x.gurl)}" target="_blank" rel="noopener">사진·리뷰</a><a class="btn sm" href="${h(nrGo([x.lat, x.lng], x.gid, x.d, x.name))}" target="_blank" rel="noopener">길찾기</a></div></li>`; }).join('')}</ul><p class="hint">Google 지도 정보예요. 추천순은 별점에 리뷰 수와 거리를 함께 본 순서예요.</p>`;
      }
    }
    s += '</section>';
  }
  el.innerHTML = s; const m = $('#modal .mbox'); if (m) m.scrollTop = keep;
  const bsel = $('#nrBase'); if (bsel) bsel.onchange = () => { const p = pById(t, bsel.value); NR.base = { ll: [p.lat, p.lng], id: p.id }; NR.res = null; NR.note = ''; nearDraw(); };
}
const nrSaved = (t, x) => t.places.some(p => p.gid === x.gid || (has(p) && p.name === x.name && km([p.lat, p.lng], [x.lat, x.lng]) < .1));
async function nearFind() {
  const t = S.trips[NR.tid], B = NR.base; if (!t || !B || NR.busy) return; const kd = NR_KIND.find(x => x[0] === NR.kind), key = [B.ll.map(x => x.toFixed(3)), NR.kind, NR.r].join('|'), hit = NR.cache.get(key);
  if (hit && Date.now() - hit.at < 6e5) { NR.res = hit.res.map(x => ({ ...x })); NR.note = hit.res.length ? '' : '근처에 지금 문 연 곳을 찾지 못했어요. 범위를 넓히거나 다른 종류로 찾아보세요.'; nearDraw(); return; }
  if (!navigator.onLine) { NR.note = '인터넷이 있어야 주변을 찾을 수 있어요.'; nearDraw(); return; }
  if (nrUsed() >= NR_CAP) { NR.note = `이번 달에 이 기기에서 ${NR_CAP}번 찾아서, 요금이 나오지 않게 멈췄어요. 다음 달에 다시 쓸 수 있어요.`; nearDraw(); return; }
  NR.busy = true; NR.note = ''; nearDraw();
  try {
    await loadGoogle(); const { Place } = await google.maps.importLibrary('places'), dy = NR.r / 111320, dx = dy / Math.cos(B.ll[0] * Math.PI / 180);
    const req = { textQuery: kd[2], isOpenNow: true, language: 'ko', maxResultCount: 20, locationRestriction: { south: B.ll[0] - dy, north: B.ll[0] + dy, west: B.ll[1] - dx, east: B.ll[1] + dx }, fields: ['id', 'displayName', 'formattedAddress', 'location', 'types', 'primaryTypeDisplayName', 'rating', 'userRatingCount', 'regularOpeningHours', 'businessStatus', 'googleMapsURI', 'nationalPhoneNumber', 'websiteURI'] };
    if (kd[3]) req.includedType = kd[3];
    try { localStorage.setItem(nrMonth(), nrUsed() + 1); } catch (e) { }
    const { places } = await Place.searchByText(req), pt = x => x ? [x.day, x.hour * 60 + x.minute] : [-1, 0];
    const res = (places || []).filter(p => p.location && (!p.businessStatus || p.businessStatus === 'OPERATIONAL')).map(p => {
      const lat = p.location.lat(), lng = p.location.lng(), d = km(B.ll, [lat, lng]), n = p.userRatingCount || 0, r = p.rating || 0, oh = p.regularOpeningHours;
      return { gid: p.id, name: p.displayName || '이름 없음', addr: p.formattedAddress || '', lat, lng, d, rating: r, nrat: n, type: typeof p.primaryTypeDisplayName === 'string' ? p.primaryTypeDisplayName : p.primaryTypeDisplayName?.text || '', cat: catOf(p.types) || '식당', gurl: /^https?:\/\//.test(p.googleMapsURI || '') ? p.googleMapsURI : `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(p.id)}`, phone: p.nationalPhoneNumber || '', web: p.websiteURI || '',
        hours: oh && oh.weekdayDescriptions && oh.weekdayDescriptions.length ? { txt: oh.weekdayDescriptions.slice(), per: (oh.periods || []).map(x => [...pt(x.open), ...pt(x.close)].join(',')) } : null, sc: (r * n + 3.5 * 40) / (n + 40) + .12 * Math.log10(n + 1) - d * .25 };
    }).filter(x => x.d <= NR.r / 1000 * 1.05);
    NR.cache.set(key, { at: Date.now(), res }); NR.res = res; NR.note = res.length ? '' : '근처에 지금 문 연 곳을 찾지 못했어요. 범위를 넓히거나 다른 종류로 찾아보세요.';
  } catch (e) { console.warn('near', e); NR.res = null; NR.note = '주변을 찾지 못했어요. 잠시 뒤 다시 눌러주세요.'; }
  NR.busy = false; nearDraw();
}
function nearActs(t, b, id, k) {
  return {
    near: nearOpen, nearRe: nearLocate, nearCat: () => { NR.cat = k; NR.closed = false; nearDraw(); }, nearClosed: () => { NR.closed = !NR.closed; nearDraw(); },
    nearKind: () => { NR.kind = k; NR.res = null; NR.note = ''; nearDraw(); }, nearR: () => { NR.r = +k; NR.res = null; NR.note = ''; nearDraw(); }, nearSort: () => { NR.sort = k; nearDraw(); }, nearFind,
    nearSee: () => { close(); S.sel = id; S.day = 'all'; S.cat = '전체'; S.q = ''; if (S.tab !== 'map') go('map'); else render(); },
    nearAdd: () => { const q = S.trips[NR.tid], x = NR.res && NR.res.find(y => y.gid === id); if (!q || q._ro || !x || nrSaved(q, x)) return; const p = { id: uid(), name: x.name, cat: x.cat, memo: '', addr: x.addr.replace(/^(대한민국|일본)\s*/, ''), lat: x.lat, lng: x.lng, gid: x.gid, fav: false, visited: false }; if (x.hours) p.hours = clone(x.hours); if (x.phone) p.phone = x.phone; if (x.web) p.web = x.web; if (x.rating) { p.rating = x.rating; p.nrat = x.nrat; } q.places.push(p); save(q); pendR = true; nearDraw(); toast(`‘${x.name}’을(를) 담았어요`); }
  };
}

/* ── 쇼핑리스트 (준비물 탭의 ‘살 것’) ── */
const UNIT = { KRW: '원', JPY: '엔', VND: '동', USD: '달러', EUR: '유로', THB: '바트', TWD: '대만달러', CNY: '위안', HKD: '홍콩달러', GBP: '파운드', IDR: '루피아', PHP: '페소', MYR: '링깃' };
const SH_ANY = '어디서든';
const SH_ST = [['돈키호테', /^(돈키호테|돈키|메가돈키)$/], ['드럭스토어', /^(드럭스토어|드럭|약국|마츠키요|마쓰키요)$/], ['편의점', /^(편의점|세븐일레븐|세븐|로손|패밀리마트|훼미리마트|세이코마트)$/], ['공항', /^(공항|면세점)$/], ['마트', /^(마트|슈퍼)$/], ['백화점', /^백화점$/], ['다이소', /^다이소$/], ['유니클로', /^유니클로$/]];
const SH_WHO = ['엄마', '아빠', '부모님', '어머니', '아버지', '할머니', '할아버지', '언니', '오빠', '누나', '형', '동생', '친구', '회사', '팀', '시댁', '처가', '조카'];
const SH_NOTAX = ['편의점', '공항', SH_ANY];
const shCur = t => t.budget.cur || guessCur(t), shY = (t, n) => (Number(n) || 0).toLocaleString('ko-KR') + (UNIT[shCur(t)] || ' ' + shCur(t));
const shWon = (t, n) => { const c = shCur(t); if (c === 'KRW' || !n) return ''; const r = krwPer(c, t); return r ? '약 ' + won(Math.round(n * r)) : ''; };
const shTax = (t, st) => shCur(t) === 'JPY' && (st in t.shopTx ? !!t.shopTx[st] : !SH_NOTAX.includes(st));
const shStores = t => [...new Set([...SH_ST.map(x => x[0]), ...t.places.filter(p => p.cat === '쇼핑').map(p => p.name), ...t.shop.map(x => x.store)])].filter(x => x && x !== SH_ANY);
const shPeople = t => [...new Set([...fitPeople(t), ...t.shop.map(x => x.who), ...SH_WHO])].filter(Boolean);
const shMe = t => (C.user && t._c ? [tkWho(t, C.user.uid).n].find(n => t.people.includes(n)) : '') || fitPeople(t)[0];
/* “생초콜릿 3개 엄마 부탁 공항 2600엔” → 이름·개수·누구·가게·가격 */
function shParse(t, q) {
  const o = { name: '', cnt: 1, price: 0, who: shMe(t), store: SH_ANY, ask: false }, u = [...new Set(['엔', UNIT[shCur(t)] || ''])].filter(Boolean).join('|'); let r = ' ' + String(q || '').replace(/\s+/g, ' ') + ' ', gotW = false;
  r = r.replace(new RegExp(`\\s([\\d,]+(?:\\.\\d+)?)\\s?(만|천)?\\s?(?:${u})(?=\\s)`), (m, a, k) => { o.price = (parseFloat(a.replace(/,/g, '')) || 0) * (k === '만' ? 1e4 : k === '천' ? 1e3 : 1); return ' '; });
  r = r.replace(/\s(\d{1,3})\s?(개|병|봉지|봉|팩|통|박스|상자|장|세트|켤레|벌)(?=\s)/, (m, a) => { o.cnt = Math.max(1, +a); return ' '; });
  const st = shStores(t).sort((a, b) => b.length - a.length); for (const s of st) { const k = r.indexOf(' ' + s + ' '); if (k >= 0) { o.store = s; r = r.slice(0, k) + ' ' + r.slice(k + s.length + 2); break; } }
  const ws = r.trim().split(' ').filter(Boolean), keep = [], ppl = shPeople(t);
  ws.forEach((w, i) => {
    if (/^@./.test(w)) { o.store = w.slice(1); return; }
    if (o.store === SH_ANY) { const b = w.replace(/에서$/, ''), f = SH_ST.find(x => x[1].test(b)); if (f && ws.length > 1) { o.store = f[0]; return; } }
    if (/^부탁(한거|한|받은|받은거)?$/.test(w)) { o.ask = true; return; }
    if (!gotW && ws.length > 1) { const b = ppl.includes(w) ? w : w.replace(/(꺼|거|것|네|한테|가)$/, ''); if (ppl.includes(b)) { o.who = b; gotW = true; return; } }
    if (/^(거|것|꺼)$/.test(w) && gotW) return; keep.push(w);
  });
  o.name = keep.join(' ').slice(0, 60); return o;
}
const shopSeg = t => t._ro ? '' : `<div class="shseg" role="group" aria-label="준비물 종류"><button data-a="packm" data-k="pack" aria-pressed="${S.packm !== 'shop'}">챙길 것 <small>${t.pack.filter(x => x.done).length}/${t.pack.length}</small></button><button data-a="packm" data-k="shop" aria-pressed="${S.packm === 'shop'}">살 것 <small>${t.shop.filter(x => x.done).length}/${t.shop.length}</small></button></div>`;
const shSum = l => l.reduce((a, x) => a + (+x.price || 0), 0);
function shChips(t) { shFound(t); const el = $('#shC'); if (!el) return; const q = S.shopq || ''; if (!q.trim()) { el.innerHTML = ''; return; } const o = shParse(t, q); el.innerHTML = `<span class="muted">이렇게 담겨요</span>${[['n', o.name || '이름을 적어주세요'], ['', o.cnt + '개'], ['w', o.who + (o.ask ? ' 부탁' : '')], ['s', o.store], o.price && ['', shY(t, o.price)]].filter(Boolean).map(([c, x]) => `<span class="${c}">${h(x)}</span>`).join('')}`; }
/* 면세: 한 가게에서 하루에 세금 빼고 5,000엔 (10%로 어림) */
function shTaxHTML(t, st, l) {
  if (shCur(t) !== 'JPY') return ''; const btn = (x, on) => `<button class="tx" data-a="shTax" data-st="${h(st)}" data-k="${on}">${x}</button>`; if (!shTax(t, st)) return SH_NOTAX.includes(st) ? '' : `<div class="shtax">${btn('면세 계산 켜기', 1)}</div>`;
  const by = {}; l.filter(x => x.done).forEach(x => { by[x.at || ''] = (by[x.at || ''] || 0) + (+x.price || 0) / 1.1; }); const td = iso(today()), a = by[td] || 0, left = l.filter(x => !x.done), b = a + shSum(left) / 1.1, no = left.filter(x => !+x.price).length, over = Object.keys(by).filter(d => by[d] >= 5000).sort().pop(), need = v => shY(t, Math.ceil((5000 - v) * 1.1 / 10) * 10), pc = v => Math.min(100, v / 50).toFixed(1) + '%';
  const [t1, t2] = a >= 5000 ? ['면세 기준을 넘었어요.', '여권을 보여주고 면세로 계산하고, 나갈 때 공항에서 돌려받아요.'] : over ? [`${over.slice(5).replace('-', '.')}에 산 것은 면세 기준을 넘었어요.`, '나갈 때 공항에서 돌려받아요.'] : !b && !a ? ['가격을 적으면 면세까지 얼마 남았는지 보여줘요.', ''] : b >= 5000 ? ['목록대로 사면 면세예요.', '모두 같은 날 이 가게에서 사야 해요.'] : [`면세까지 약 ${need(a)}`, left.length ? `목록대로 다 사도 약 ${need(b)} 모자라요.` : ''];
  return `<div class="shtax"><div class="shbar"><i style="width:${pc(b)}"></i><i class="on" style="width:${pc(a)}"></i></div><span><b>${t1}</b> ${t2}${no && a < 5000 && b ? ` 가격 모르는 ${no}개는 빼고 셌어요.` : ''} ${btn('면세 안 되는 가게예요', 0)}</span></div>`;
}
function tShop(t) {
  if (shCur(t) !== 'KRW' && S.fx === undefined) { S.fx = null; fxRates().then(fx => { S.fx = fx || false; const a = document.activeElement; if (S.view === 'trip' && S.tab === 'pack' && S.packm === 'shop' && T() && !(a && a.closest && a.closest('#shopForm'))) tShop(T()); }); }
  const byS = S.shopv !== 'who', all = t.shop, on = all.filter(x => x.done), keys = [...new Set(all.map(x => byS ? x.store || SH_ANY : x.who || ''))], ord = byS ? [...shStores(t), SH_ANY] : shPeople(t); keys.sort((a, b) => ord.indexOf(a) - ord.indexOf(b));
  const row = x => `<div class="shr${x.done ? ' done' : ''}"><button class="shk" data-a="shTap" data-id="${h(x.id)}" aria-pressed="${!!x.done}" aria-label="${h(x.name)} ${x.done ? '안 산 걸로 바꾸기' : '샀어요'}">${x.done ? ic('ok') : ''}</button>${shPic(x)}<button class="shn" data-a="shEdit" data-id="${h(x.id)}"><span><b>${h(x.name)}${x.cnt > 1 ? ` ${x.cnt}개` : ''}</b><small>${h((byS ? x.who : x.store) + (x.ask ? (byS ? ' 부탁' : ' · 부탁') : ''))}${shTag(x)}</small></span><span class="shp">${+x.price ? `<b>${shY(t, x.price)}</b><small>${shWon(t, x.price)}</small>` : '<small>가격 미정</small>'}</span></button></div>`;
  const rest = shSum(all), cur = shCur(t);
  $('#tbody').innerHTML = shopSeg(t) + `<div class="shw"><div class="shm"><form id="shopForm"><input id="shQ" value="${h(S.shopq || '')}" maxlength="120" autocomplete="off" placeholder="예: 휴족시간 2개 엄마" aria-label="살 것 검색하거나 적기" role="combobox" aria-expanded="false" aria-controls="shR"><button class="btn pri" type="submit">담기</button></form><div id="shC" class="shc" aria-live="polite"></div><div id="shR"></div>${shBrowse(t)}
  ${rkNote(t)}${all.length ? `<div class="shv"><div>${[['store', '가게별'], ['who', '누구 것별']].map(([k, l]) => `<button class="chip" data-a="shView" data-k="${k}" aria-pressed="${byS === (k === 'store')}">${l}</button>`).join('')}</div><span class="muted">산 것 ${shY(t, shSum(on))}</span></div><div class="shg">${keys.map(k => { const l = all.filter(x => (byS ? x.store || SH_ANY : x.who || '') === k).sort((a, b) => !!a.done - !!b.done), n = l.filter(x => !x.done).length; return `<section class="shs"><header><span class="shi${byS ? '' : ' p'}">${h(k === SH_ANY ? '기타' : k.replace(/\s/g, '').slice(0, 2))}</span><div><h3>${h(k)}</h3><small class="muted">${n ? `남은 것 ${n}개` : '다 샀어요'}</small></div></header>${byS ? shTaxHTML(t, k, l) : ''}${l.map(row).join('')}</section>`; }).join('')}</div>` : `<div class="empty">아직 살 것이 없어요.<p class="muted" style="margin:0">위에 이름을 쓰면 비슷한 물건과 가격이 떠요. 개수와 누구 것인지도 같이 쓰면 알아서 나눠 담아요.</p></div>`}</div>
  ${all.length ? `<aside class="sha"><div><small>지금까지 산 금액</small><strong>${shY(t, shSum(on))}</strong><span class="muted">${shWon(t, shSum(on))}</span></div><div><small>남은 것까지 다 사면</small><b>${shY(t, rest)}</b><span class="muted">${shWon(t, rest)}</span></div>${cur === 'JPY' ? '<p class="hint">면세는 면세점으로 등록된 매장에서, 하루에 세금 빼고 5,000엔을 넘겨야 해요. 세금 10%로 어림한 값이라 식품은 조금 달라요.</p>' : ''}</aside>` : ''}</div>`;
  shChips(t); rkFill($('#tbody'));
}
function shopAdd(t) {
  const o = shParse(t, S.shopq || $('#shQ').value); if (!o.name) { toast('살 물건 이름을 적어주세요'); $('#shQ').focus(); return; }
  const x = { id: uid(), name: o.name, cnt: o.cnt, who: o.who, store: o.store }; if (o.price) x.price = o.price; if (o.ask) x.ask = true; const gd = shJP(t) && GD && GD.guess(o.name); if (gd && !gd.ban) { x.cid = gd.id; x.jp = gd.jp; if (x.store === SH_ANY && gd.st[0]) x.store = gd.st[0]; } t.shop.push(x); shBanWarn(t, o.name); S.shopq = ''; save(t); tShop(t); $('#shQ').focus();
}
function shMark(t, id, price) { const x = t.shop.find(y => y.id === id); if (!x) return; x.done = true; x.at = iso(today()); if (price) x.price = price; save(t); tShop(t); $(`[data-a=shTap][data-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }); }
const shNum = v => { const n = parseFloat(String(v).replace(/[^\d.]/g, '')); return n > 0 ? n : 0; };
function shPrice(t, x) {
  modal(`<h2>${h(x.name)}${x.cnt > 1 ? ` ${x.cnt}개` : ''}<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2><form id="shPf"><label>모두 얼마였어요? (세금 포함)<span class="shin"><input id="shPv" inputmode="decimal" autocomplete="off" autofocus><span>${h(UNIT[shCur(t)] || shCur(t))}</span></span><span class="hint" id="shPw">${shCur(t) === 'JPY' ? '면세 계산과 산 금액에 쓰여요' : '산 금액에 쓰여요'}</span></label><div class="foot2"><button type="button" class="btn ghost" id="shPn">가격 없이 체크만</button><button class="btn pri" type="submit">샀어요</button></div></form>`);
  const v = $('#shPv'), id = x.id, go = n => { close(); shMark(T(), id, n); }; v.oninput = () => { const w = shWon(t, shNum(v.value)); if (w) $('#shPw').textContent = w; }; $('#shPn').onclick = () => go(0); $('#shPf').onsubmit = e => { e.preventDefault(); go(shNum(v.value)); };
}
function shForm(t, x) {
  const dl = (id, l) => `<datalist id="${id}">${l.map(y => `<option value="${h(y)}">`).join('')}</datalist>`;
  modal(`<h2>살 것 고치기<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2><form id="shF"><label>이름<input id="shN" value="${h(x.name)}" required maxlength="60"></label><div class="g2"><label>개수<input id="shCn" type="number" min="1" max="999" value="${x.cnt || 1}"></label><label>모두 합친 가격 (세금 포함)<span class="shin"><input id="shPv" inputmode="decimal" autocomplete="off" value="${+x.price || ''}"><span>${h(UNIT[shCur(t)] || shCur(t))}</span></span></label><label>가게<input id="shS" list="shSl" value="${h(x.store === SH_ANY ? '' : x.store)}" placeholder="${SH_ANY}" maxlength="30">${dl('shSl', shStores(t))}</label><label>누구 것<input id="shW" list="shWl" value="${h(x.who)}" maxlength="20">${dl('shWl', shPeople(t))}</label></div><label class="chk"><input type="checkbox" id="shA" ${x.ask ? 'checked' : ''}>부탁받은 거예요</label>${shExtra(t, x)}<div class="foot2"><button type="button" class="btn ghost del" data-a="shDel" data-id="${h(x.id)}">지우기</button><button type="button" class="btn ghost" data-a="mclose">취소</button><button class="btn pri" type="submit">저장</button></div></form>`);
  const id = x.id; shExtraOn(t, x); $('#shF').onsubmit = e => { e.preventDefault(); const q = T(), y = q.shop.find(z => z.id === id); if (!y) { close(); return; } const nm0 = y.name; y.name = $('#shN').value.trim() || y.name; y.cnt = Math.max(1, Math.round(+$('#shCn').value) || 1); const p = shNum($('#shPv').value); if (p) y.price = p; else delete y.price; y.store = $('#shS').value.trim() || SH_ANY; y.who = $('#shW').value.trim() || shMe(q); if ($('#shA').checked) y.ask = true; else delete y.ask; const jv = $('#shJ').value.trim(); if (jv) y.jp = jv; else delete y.jp; if (S.shimg !== undefined) { if (S.shimg) y.img = S.shimg; else delete y.img; } if (S.shrc) y.rc = S.shrc; if (nm0 !== y.name && y.cid) { const g2 = GD && GD.guess(y.name); if (!g2 || g2.id !== y.cid) delete y.cid; } save(q); close(); tShop(q); };
}
/* ── 물건 찾기: 미리 넣어둔 목록 + 전에 샀던 것 ── */
const GD = window.TDGoods;
const shJP = t => shCur(t) === 'JPY';
const shHok = t => { const c = center(t); return !c || (c[0] > 41.3 && c[1] > 139 && c[1] < 146.5); };
const shRange = (t, g) => !g.lo ? '가격은 확인 못 했어요' : g.lo === g.hi ? `${g.lo.toLocaleString('ko-KR')}엔쯤` : `${g.lo.toLocaleString('ko-KR')}~${g.hi.toLocaleString('ko-KR')}엔쯤`;
const shMid = g => g.lo ? Math.round((g.lo + g.hi) / 2 / 10) * 10 || g.lo : 0;
const shGood = x => GD && (x.cid && GD.byId.get(x.cid)) || null;
function shPic(x) { const g = shGood(x), q = x.img || (!g && GD && GD.banOf(x.name)) ? '' : x.jp || g && g.jp || ''; return `<span class="shpic"${q ? ` data-rk="${h(q)}" data-rc="${h(x.rc || '')}"` : ''}>${x.img && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x.img) ? `<img src="${x.img}" alt="">` : GD ? GD.icon(g ? g.ic : 'bag', g ? g.c : 'cream') : ''}</span>`; }
function shTag(x) { if (!GD) return ''; const g = shGood(x), ban = !g && GD.banOf(x.name); return ban ? ' <em class="ban">한국 반입 금지</em>' : g ? g.fl.map(f => ` <em class="${['med', 'cup', 'meat', 'dairy'].includes(f) ? 'warn' : ''}">${h(GD.FLAG[f][0])}</em>`).join('') : ''; }
const shFlags = g => g.fl.map(f => `<em class="${['med', 'cup', 'meat', 'dairy'].includes(f) ? 'warn' : ''}" title="${h(GD.FLAG[f][1])}">${h(GD.FLAG[f][0])}</em>`).join('');
function shBanWarn(t, name) { const g = shJP(t) && GD && GD.banOf(name); if (g) setTimeout(() => modal(`<h2>${h(g.ko)}, 한국에 못 가져올 수 있어요<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2><p style="margin:0">${h(g.why)}</p><p class="hint">목록에는 담아뒀어요. 일본에서만 쓸 거라면 그대로 두셔도 돼요.</p><div class="foot2"><button class="btn pri" data-a="mclose">알겠어요</button></div>`), 80); }
/* 다른 여행까지 포함해서 전에 적은 물건 */
function shPast(t, q) {
  const n = GD ? GD.norm(q) : q.replace(/\s/g, ''), m = new Map(); if (!n) return [];
  list().filter(x => !x._ro).forEach(x => x.shop.forEach(y => { const k = (GD ? GD.norm(y.name) : y.name); if (!k.includes(n)) return; const o = m.get(k); if (!o || (y.done && !o.y.done) || (+y.price && !+o.y.price)) m.set(k, { y, t: x }); }));
  return [...m.values()].filter(({ y, t: x }) => +y.price && shCur(x) === shCur(t)).slice(0, 3);
}
function shCard(t, g, o) {
  if (g.ban) return `<li class="shc1 bn">${GD.icon(g.ic, g.c)}<div><b>${h(g.ko)}</b><small lang="ja">${h(g.jp)}</small><p><em class="ban">한국 반입 금지</em> ${h(g.why)}</p></div></li>`;
  const has1 = t.shop.some(x => x.cid === g.id);
  return `<li class="shc1">${shPic({ cid: g.id, name: g.ko })}<div><b>${h(g.ko)}</b><small lang="ja">${h(g.jp)}</small><small>${h(g.st.join(', '))}</small><small><b class="pr">${shRange(t, g)}</b> · ${h(g.size)}${g.src === 'o' ? ' · 오래된 가격' : ''}</small>${g.fl.length ? `<p>${shFlags(g)}</p>` : ''}</div><button type="button" class="btn sm${has1 ? ' ghost' : ''}" data-a="shPut" data-id="${h(g.id)}" aria-label="${h(g.ko)} 담기">${has1 ? '하나 더' : ic('plus') + '담기'}</button></li>`;
}
function shFound(t) {
  const el = $('#shR'), inp = $('#shQ'); if (!el) return; const q = (S.shopq || '').trim(); if (!q) { el.innerHTML = ''; inp && inp.setAttribute('aria-expanded', 'false'); return; }
  const o = shParse(t, q), nm = o.name; if (!nm) { el.innerHTML = ''; return; }
  const past = shPast(t, nm), gs = GD && shJP(t) ? GD.find(nm, 8).filter(g => g.cat !== 'hok' || shHok(t)).slice(0, 6) : [], jp = gs[0] && !gs[0].ban ? gs[0].jp : nm;
  inp && inp.setAttribute('aria-expanded', String(!!(past.length || gs.length)));
  el.innerHTML = `<div class="shf">${past.length ? `<h4>전에 적은 물건</h4><ul>${past.map(({ y, t: x }) => `<li class="shc1">${shPic(y)}<div><b>${h(y.name)}</b><small>${h(x.name)} · ${h(y.store)}</small><small><b class="pr">${shY(x, y.price)}</b>${y.cnt > 1 ? ` (${y.cnt}개)` : ''}${y.done ? '에 샀어요' : '로 적어뒀어요'}</small></div><button type="button" class="btn sm" data-a="shAgain" data-id="${h(y.id)}" data-t="${h(x.id)}">${ic('plus')}담기</button></li>`).join('')}</ul>` : ''}${gs.length ? `<h4>이런 물건이 있어요</h4><ul>${gs.map(g => shCard(t, g, o)).join('')}</ul>` : ''}<div class="shl">${gs.length || past.length ? '' : '<span>목록에 없는 물건이에요. ‘담기’를 누르면 적은 그대로 담겨요.</span>'}${shLinks(t, jp)}</div></div>`;
  rkFill(el);
}
const shLinks = (t, q) => `<a class="btn sm ghost" href="https://www.google.com/search?tbm=isch&q=${encodeURIComponent(q)}" target="_blank" rel="noopener">${ic('photo')}구글 이미지</a>${shJP(t) ? `<a class="btn sm ghost" href="https://search.rakuten.co.jp/search/mall/${encodeURIComponent(q)}/" target="_blank" rel="noopener">${ic('bag')}라쿠텐 가격</a>` : ''}`;
function shBrowse(t) {
  if (!GD || !shJP(t)) return ''; const cs = GD.CAT.filter(c => c[0] !== 'hok' || shHok(t)), cur = cs.some(c => c[0] === S.shcat) ? S.shcat : '';
  return `<div class="shb"><div class="shbh"><b>둘러보고 담기</b>${cs.map(([k, l]) => `<button type="button" class="chip${k === 'ban' ? ' bnc' : ''}" data-a="shCat" data-k="${k}" aria-pressed="${cur === k}">${l}</button>`).join('')}</div>${cur ? `<ul class="shbl">${GD.L.filter(g => g.cat === cur).map(g => shCard(t, g)).join('')}</ul><p class="hint">${cur === 'ban' ? '2026년 12월 29일에 조사한 내용이에요. 규정은 바뀔 수 있으니 사기 전에 관세청과 농림축산검역본부 안내를 한 번 더 확인하세요.' : '가격은 2026년 12월 29일에 공항 안내와 여행 글에서 찾은 어림값이에요. 매장마다 달라요. 그림은 종류를 나타내는 그림이라 실제 포장과 달라요.'}${rkKey() ? ' 사진은 라쿠텐 판매자가 올린 거라 개수나 맛이 다를 수 있어요.' : ''}</p><button type="button" class="btn sm ghost" data-a="shCat" data-k="${cur}">목록 접기</button>` : ''}</div>`;
}
function shPut(t, g) {
  const o = S.shopq ? shParse(t, S.shopq) : { cnt: 1, who: shMe(t), store: SH_ANY, price: 0 }, x = { id: uid(), name: g.ko, cnt: o.cnt, who: o.who, store: o.store !== SH_ANY ? o.store : g.st[0] || SH_ANY, cid: g.id, jp: g.jp }, p = o.price || shMid(g) * o.cnt;
  if (p) x.price = p; if (o.ask) x.ask = true; t.shop.push(x); S.shopq = ''; save(t); tShop(t); toast(`${eul(g.ko)} 담았어요`);
}
function shThumb(file) { return createImageBitmap(file).then(bm => { const n = 160, k = Math.min(bm.width, bm.height), c = Object.assign(document.createElement('canvas'), { width: n, height: n }); c.getContext('2d').drawImage(bm, (bm.width - k) / 2, (bm.height - k) / 2, k, k, 0, 0, n, n); let q = .72, u = c.toDataURL('image/jpeg', q); while (u.length > 12000 && q > .3) { q -= .12; u = c.toDataURL('image/jpeg', q); } return u; }); }
function shExtra(t, x) {
  const g = shGood(x), ban = !g && shJP(t) && GD && GD.banOf(x.name), q = x.jp || x.name; S.shimg = undefined; S.shrc = '';
  return `<div class="shx"><div class="shxp"><span id="shIp">${shPic(x)}</span><div><b>사진</b><span class="hint">${coarse ? '구글 이미지에서 사진을 복사한 다음 ‘붙여넣기’를 눌러보세요.' : '구글 이미지에서 사진을 복사한 다음 여기서 Ctrl+V를 누르세요.'}</span><span class="acts"><button type="button" class="btn sm" id="shIv">${ic('copy')}붙여넣기</button><button type="button" class="btn sm" id="shIb">${ic('photo')}파일 고르기</button><button type="button" class="btn sm ghost" id="shId" ${x.img ? '' : 'hidden'}>빼기</button></span><input type="file" id="shIf" accept="image/*" hidden></div></div><div id="shRk" class="shrk" hidden></div>
  <label>일본어 이름<input id="shJ" value="${h(x.jp || '')}" lang="ja" maxlength="80" placeholder="休足時間"></label><div class="acts">${x.jp || x.img ? `<button type="button" class="btn sm" data-a="shShow" data-id="${h(x.id)}">${ic('eye')}직원에게 보여주기</button>` : ''}${shLinks(t, q)}</div>${ban ? `<p class="shw1"><b>한국 반입 금지</b> ${h(ban.why)}</p>` : g ? g.fl.map(f => `<p class="shw1${['med', 'cup', 'meat', 'dairy'].includes(f) ? '' : ' ok'}"><b>${h(GD.FLAG[f][0])}</b> ${h(GD.FLAG[f][1])}</p>`).join('') : ''}</div>`;
}
function shExtraOn(t, x) {
  const f = $('#shIf'), pic = y => { $('#shIp').innerHTML = shPic({ ...x, img: '', rc: S.shrc || x.rc, jp: $('#shJ').value.trim(), ...y }); rkEdit(t, x); };
  const use = async file => {
    if (!file) return; const used = t.shop.reduce((a, y) => a + (y.id !== x.id && y.img ? y.img.length : 0), 0); if (used > 380000) { toast('이 여행에는 사진을 더 넣을 수 없어요 · 안 쓰는 사진을 빼주세요'); return; }
    try { S.shimg = await shThumb(file); if (!$('#shIp')) return; pic({ img: S.shimg }); $('#shId').hidden = false; toast('사진을 넣었어요 · 저장을 누르면 반영돼요'); } catch (e) { toast('이 사진은 열 수 없어요 · 다른 사진으로 해주세요'); }
  };
  S.shuse = use; $('#shIb').onclick = () => f.click(); f.onchange = () => { const file = f.files[0]; f.value = ''; use(file); };
  $('#shIv').onclick = async () => {
    try { for (const it of await navigator.clipboard.read()) { const ty = it.types.find(y => /^image\//.test(y)); if (ty) { use(await it.getType(ty)); return; } } toast(SH_NOIMG); }
    catch (e) { toast(coarse ? '복사한 사진을 읽지 못했어요 · 사진을 저장한 다음 ‘파일 고르기’로 넣어주세요' : '브라우저가 막았어요 · Ctrl+V로 붙여넣어 주세요'); }
  };
  $('#shId').onclick = () => { S.shimg = ''; pic(); $('#shId').hidden = true; }; $('#shJ').onchange = () => { if (!(S.shimg === undefined ? x.img : S.shimg)) { S.shrc = ''; pic({ rc: '' }); } }; rkEdit(t, x);
}
const SH_NOIMG = '복사한 사진이 없어요 · 사진에서 ‘이미지 복사’를 골라주세요';
document.addEventListener('paste', e => {
  if (!$('#shIf') || !S.shuse) return; const d = e.clipboardData, f = d && [...d.files].find(y => /^image\//.test(y.type)); if (f) { e.preventDefault(); S.shuse(f); return; }
  if (d && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName || '')) toast(SH_NOIMG);
});

/* ── 상품 사진: 라쿠텐 공식 상품 검색. 사진은 저장하지 않고 볼 때마다 라쿠텐에서 불러와요 ── */
const RK = { m: new Map(), q: [], busy: false, bad: '', jsonp: false, io: null };
const RK_IMG = /^https:\/\/([\w@-]+\.)*(rakuten\.co\.jp|r10s\.jp)\//, RK_URL = 'https://openapi.rakuten.co.jp/ichibams/api/IchibaItem/Search/20260701';
function rkKey() { let k = null; try { k = JSON.parse(localStorage.getItem('td.rk') || 'null'); } catch (e) { } if (k && k.a && k.k) return k; const t = list().find(x => !x._ro && x.rk && x.rk.a && x.rk.k); return t ? t.rk : null; }
/* 한 글자짜리 낱말은 라쿠텐 검색이 안 받을 수 있어서 빼요 */
const rkWord = q => String(q || '').replace(/[（(].*?[）)]/g, ' ').replace(/[・／/,.:："'“”]/g, ' ').split(/\s+/).filter(x => x && [...x].length > 1).join(' ').slice(0, 100);
const rkJsonp = u => new Promise((ok, no) => { const n = '__rk' + uid(), sc = document.createElement('script'), end = f => { clearTimeout(tm); delete window[n]; sc.remove(); f(); }, tm = setTimeout(() => end(() => no({ code: 0 })), 9000); window[n] = d => end(() => ok(d)); sc.onerror = () => end(() => no({ code: 0 })); sc.src = u + '&callback=' + n; document.head.append(sc); });
async function rkCall(q, key) {
  const u = `${RK_URL}?format=json&formatVersion=2&hits=10&imageFlag=1&applicationId=${encodeURIComponent(key.a)}&accessKey=${encodeURIComponent(key.k)}&keyword=${encodeURIComponent(q)}`; let d;
  if (!RK.jsonp) {
    let res; try { res = await fetch(u, { credentials: 'omit' }); } catch (e) { RK.jsonp = true; }
    if (res) { if (res.status === 404) return []; if (!res.ok) { let m = ''; try { m = JSON.stringify(await res.json()); } catch (e) { } throw { code: res.status, m }; } d = await res.json(); }
  }
  if (!d) d = await rkJsonp(u);
  const l = d && (d.Items || d.items); if (!Array.isArray(l)) { if (d && (d.error || d.errors)) throw { code: d.error === 'not_found' ? 404 : 400, m: JSON.stringify(d).slice(0, 200) }; return []; }
  return l.map(x => { const y = x.Item || x, im = (y.mediumImageUrls || [])[0], i = im && (im.imageUrl || im); return { c: String(y.itemCode || ''), n: String(y.itemName || ''), p: +y.itemPrice || 0, u: String(y.itemUrl || ''), i: String(i || '').replace(/^http:/, 'https:') }; }).filter(y => RK_IMG.test(y.i) && RK_IMG.test(y.u));
}
/* 1초에 한 번씩만 물어봐요 */
function rkFind(q) {
  const w = rkWord(q); if (!w || !rkKey()) return Promise.resolve([]); if (RK.m.has(w)) return Promise.resolve(RK.m.get(w));
  try { const c = JSON.parse(sessionStorage.getItem('td.rk.' + w) || 'null'); if (c) { RK.m.set(w, c); return Promise.resolve(c); } } catch (e) { }
  const pr = new Promise(ok => { RK.q.push({ w, ok, n: 0 }); rkPump(); }); RK.m.set(w, pr); return pr;
}
async function rkPump() {
  if (RK.busy) return; RK.busy = true;
  while (RK.q.length) {
    const j = RK.q.shift(), key = rkKey(); if (!key || RK.bad) { RK.m.delete(j.w); j.ok([]); continue; }
    try {
      let l = await rkCall(j.w, key); const a = j.w.split(' '); if (!l.length && a.length > 1) { await new Promise(z => setTimeout(z, 1100)); l = await rkCall(a.slice(0, a.length > 2 ? 2 : 1).join(' '), key); }
      RK.m.set(j.w, l); try { sessionStorage.setItem('td.rk.' + j.w, JSON.stringify(l)); } catch (e) { } j.ok(l);
    } catch (e) {
      if (e && e.code === 429 && j.n++ < 2) { RK.q.unshift(j); await new Promise(z => setTimeout(z, 4000)); continue; }
      RK.m.delete(j.w); j.ok([]); if (e && (e.code === 401 || e.code === 403)) { RK.bad = rkWhy(e); const n = $('#rkNote'); if (n) n.outerHTML = rkNote(T()); } console.warn('rakuten', e && e.code);
    }
    await new Promise(z => setTimeout(z, 1100));
  }
  RK.busy = false;
}
const rkWhy = e => !e || !e.code ? '라쿠텐에 연결하지 못했어요. 키를 만들 때 허용한 사이트 주소를 확인해 주세요.' : e.code === 403 ? '라쿠텐이 이 사이트를 막았어요. 허용한 사이트 주소와 액세스 키를 확인해 주세요.' : e.code === 429 ? '라쿠텐이 잠깐 쉬어가라고 해요. 1분 뒤에 다시 해주세요.' : e.code >= 500 ? '라쿠텐 쪽에 문제가 있어요. 조금 뒤에 다시 해주세요.' : '애플리케이션 ID나 액세스 키가 맞지 않아요. 복사 버튼으로 끝까지 복사했는지 확인해 주세요.';
const rkPick = (l, c) => l.find(x => x.c === c) || l[0];
function rkPut(el, l) {
  const y = rkPick(l, el.dataset.rc); if (!y || !el.isConnected || el.querySelector('.rkp')) return;
  const a = document.createElement('a'), im = new Image(); a.className = 'rkp'; a.href = y.u; a.target = '_blank'; a.rel = 'noopener'; a.title = '라쿠텐에서 보기 · ' + y.n; a.setAttribute('aria-label', '라쿠텐 상품 페이지'); im.alt = ''; im.onload = () => { if (el.isConnected && !el.querySelector('.rkp')) { el.replaceChildren(a); } }; a.append(im); im.src = y.i;
}
function rkFill(root) {
  if (!root || !rkKey() || RK.bad) return; if (!RK.io) RK.io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; RK.io.unobserve(e.target); const el = e.target; setTimeout(() => { if (el.isConnected) rkFind(el.dataset.rk).then(l => rkPut(el, l)); }, 250); }), { rootMargin: '80px' });
  $$('.shpic[data-rk]', root).forEach(el => { const c = RK.m.get(rkWord(el.dataset.rk)); Array.isArray(c) ? rkPut(el, c) : RK.io.observe(el); });
}
/* 고치기 창: 라쿠텐 가격과 다른 사진 */
function rkEdit(t, x) {
  const el = $('#shRk'); if (!el) return; const q = $('#shIp .shpic')?.dataset.rk; el.hidden = true; if (!shJP(t) || t._ro) return;
  if (!rkKey()) { el.hidden = false; el.innerHTML = `<button type="button" class="btn sm ghost" data-a="rkSet">${ic('bag')}라쿠텐에서 상품 사진 자동으로 가져오기</button>`; return; }
  if (!q) { if (!$('#shJ').value.trim()) { el.hidden = false; el.innerHTML = '<span class="hint">일본어 이름을 적으면 라쿠텐에서 사진을 찾아와요.</span>'; } return; }
  rkFind(q).then(l => {
    if (!el.isConnected || $('#shIp .shpic')?.dataset.rk !== q) return; el.hidden = false; const p = $('#shIp .shpic'), y = rkPick(l, p.dataset.rc);
    if (!y) { el.innerHTML = `<span class="hint">${RK.bad ? h(RK.bad) : '라쿠텐에서 못 찾았어요. 일본어 이름을 짧게 바꾸거나 사진을 붙여넣어 보세요.'}</span>`; return; }
    p.replaceChildren(); rkPut(p, [y]); const i = l.indexOf(y);
    el.innerHTML = `<div><b>라쿠텐 ${y.p.toLocaleString('ko-KR')}엔</b><small lang="ja">${h(y.n.slice(0, 70))}</small></div>${l.length > 1 ? `<button type="button" class="btn sm" id="rkNx">${ic('swap')}다른 사진 <small>${i + 1}/${l.length}</small></button>` : ''}`;
    const b = $('#rkNx'); if (b) b.onclick = () => { S.shrc = l[(i + 1) % l.length].c; $('#shIp').innerHTML = shPic({ ...x, img: '', jp: q, rc: S.shrc }); rkEdit(t, x); setTimeout(() => $('#rkNx')?.focus({ preventScroll: true }), 30); };
  });
}
function rkNote(t) {
  if (!shJP(t) || t._ro) return ''; const k = rkKey(), b = x => `<button type="button" class="tx" data-a="rkSet">${x}</button>`;
  return `<p class="rkn" id="rkNote">${RK.bad ? `${h(RK.bad)} ${b('라쿠텐 설정')}` : k ? `상품 사진은 라쿠텐에서 불러와요. <a href="https://webservice.rakuten.co.jp/" target="_blank" rel="noopener">Supported by Rakuten Developers</a> ${b('설정')}` : `그림 대신 실제 상품 사진을 볼 수 있어요. ${b('라쿠텐 사진 켜기')}`}</p>`;
}
function rkSet(t) {
  const k = rkKey() || { a: '', k: '' }, host = location.hostname;
  modal(`<h2>라쿠텐 상품 사진<button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button></h2><form id="rkF"><p style="margin:0">무료 키를 한 번 넣어두면 일본어 이름으로 상품 사진과 판매 가격을 찾아와요. 함께하는 사람은 따로 넣지 않아도 돼요.</p><div class="locbox" style="font-size:14px;gap:6px"><b>키 받는 법</b><span>1. <a href="https://webservice.rakuten.co.jp/" target="_blank" rel="noopener">라쿠텐 개발자 사이트</a>에 라쿠텐 계정으로 로그인해요. 없으면 무료로 가입해요.</span><span>2. 앱을 새로 등록해요. 종류는 <b>웹</b>(서버·백엔드 말고)으로 고르고, 앱 주소에는 <code>${h(location.origin + location.pathname)}</code>를 넣어요.</span><span>3. 허용할 웹사이트에는 <code>${h(host)}</code>를 넣어요. 빠지면 사진이 안 나와요.</span><span>4. 나온 두 값을 <b>복사 버튼</b>으로 끝까지 복사해서 아래에 붙여넣어요.</span></div><label>애플리케이션 ID (applicationId)<input id="rkA" value="${h(k.a)}" autocomplete="off" spellcheck="false" required></label><label>액세스 키 (accessKey)<input id="rkK" value="${h(k.k)}" autocomplete="off" spellcheck="false" required></label><p id="rkM" class="hint" style="margin:0" role="status">키는 이 여행을 함께하는 사람에게만 보이고, 공개 화면과 백업 파일에는 안 들어가요.</p><div class="foot2">${k.a ? '<button type="button" class="btn ghost del" id="rkD">끄기</button>' : ''}<button type="button" class="btn ghost" data-a="mclose">취소</button><button class="btn pri" type="submit">확인하고 켜기</button></div></form>`);
  const done = m => { RK.bad = ''; RK.m.clear(); close(); if (S.view === 'trip' && S.tab === 'pack' && S.packm === 'shop') tShop(T()); toast(m); };
  const d = $('#rkD'); if (d) d.onclick = () => { try { localStorage.removeItem('td.rk'); } catch (e) { } list().filter(x => !x._ro && x.rk).forEach(x => { delete x.rk; save(x); }); done('라쿠텐 사진을 껐어요'); };
  $('#rkF').onsubmit = async e => {
    e.preventDefault(); const v = { a: $('#rkA').value.trim(), k: $('#rkK').value.trim() }, m = $('#rkM'), b = $('#rkF [type=submit]'); b.disabled = true; m.style.color = ''; m.textContent = '라쿠텐에 물어보는 중…'; RK.jsonp = false;
    try { const l = await rkCall('白い恋人', v); if (!m.isConnected) return; if (!l.length) throw { code: 500 }; try { localStorage.setItem('td.rk', JSON.stringify(v)); } catch (e2) { } const c = S.trips[t.id]; if (c) { c.rk = v; save(c); } done('상품 사진을 켰어요 · 하나씩 불러올게요'); }
    catch (err) { if (!m.isConnected) return; b.disabled = false; m.style.color = 'var(--warn)'; m.textContent = rkWhy(err); }
  };
}
function shShow(x) { modal(`<div class="shbig"><button type="button" class="ib" data-a="mclose" aria-label="닫기">${ic('x')}</button><p lang="ja">これを探しています。ありますか？</p>${shPic(x)}<strong lang="ja">${h(x.jp || x.name)}</strong><span class="muted">${h(x.name)}${x.cnt > 1 ? ` · ${x.cnt}개` : ''}</span><span class="hint">‘이걸 찾고 있어요. 있나요?’라는 뜻이에요.</span></div>`); rkFill($('#modal')); }
function shopActs(t, b, id, k) {
  const x = () => t.shop.find(y => y.id === id);
  return {
    rkSet: () => rkSet(t), packm: () => { S.packm = k; tPack(t); motion.after(); $(`.shseg [data-k=${k}]`)?.focus({ preventScroll: true }); }, shView: () => { S.shopv = k; tShop(t); },
    shTap: () => { const y = x(); if (!y) return; if (y.done) { delete y.done; delete y.at; save(t); tShop(t); } else if (!+y.price) shPrice(t, y); else shMark(t, id); },
    shEdit: () => { const y = x(); y && shForm(t, y); }, shDel: () => { t.shop = t.shop.filter(y => y.id !== id); save(t); close(); tShop(t); toast('살 것에서 지웠어요'); },
    shPut: () => { const g = GD.byId.get(id); g && !g.ban && shPut(t, g); if (!S.shcat) $('#shQ')?.focus({ preventScroll: true }); }, shCat: () => { S.shcat = S.shcat === k ? '' : k; tShop(t); $$('.shbh [data-k]').find(y => y.dataset.k === k)?.focus({ preventScroll: true }); }, shShow: () => { const y = x(); y && shShow(y); },
    shAgain: () => { const y = S.trips[b.dataset.t]?.shop.find(z => z.id === id); if (!y) return; const o = shParse(t, S.shopq || y.name), n = { id: uid(), name: y.name, cnt: o.cnt, who: o.who, store: o.store !== SH_ANY ? o.store : y.store, price: o.price || Math.round(y.price / (y.cnt || 1) * o.cnt) }; ['cid', 'jp', 'img', 'rc'].forEach(f => { if (y[f]) n[f] = y[f]; }); if (o.ask) n.ask = true; t.shop.push(n); S.shopq = ''; save(t); tShop(t); toast(`${eul(y.name)} 담았어요`); $('#shQ').focus(); },
    shTax: () => { t.shopTx[b.dataset.st] = k === '1'; save(t); tShop(t); }
  };
}
document.addEventListener('input', e => { if (e.target.id === 'shQ') { S.shopq = e.target.value; shChips(T()); } });

/* ── 핀 미리보기: 핀에 마우스를 올리면 정보, 목록과 핀 서로 표시 ── */
const PT = { el: null, pin: null, tm: 0, mute: 0, hold: false };
function tipMark(pin, on) {
  const w = pin && pin.parentElement; if (!w) return; pin.classList.toggle('hov', on);
  if (on) { if (w._z === undefined) w._z = w.style.zIndex; w.style.zIndex = 2500; } else if (w._z !== undefined) { w.style.zIndex = w._z; delete w._z; }
}
function tipRow(pin, on) {
  if (!on) { $$('.it.hov,.legs li.hov').forEach(x => x.classList.remove('hov')); return; }
  const x = pin.dataset.x, r = x ? $(`.legs li[data-x="${CSS.escape(x)}"]`) : $(`#items .it[data-id="${CSS.escape(pin.dataset.pid)}"]`); if (!r) return; r.classList.add('hov');
  const b = $('#items'); if (!x && b && b.scrollHeight > b.clientHeight) { const y = r.offsetTop - b.offsetTop; if (y < b.scrollTop || y + r.offsetHeight > b.scrollTop + b.clientHeight) b.scrollTo({ top: y - 60, behavior: reduced() ? 'auto' : 'smooth' }); }
}
function tipHide() { clearTimeout(PT.tm); if (PT.pin) { tipMark(PT.pin, false); tipRow(PT.pin, false); } PT.pin = null; PT.hold = false; PT.el && PT.el.classList.remove('on'); }
function tipShow(pin, hold) {
  const t = T(), p = t && pById(t, pin.dataset.pid); if (!p || !pin.isConnected || S.pick) return; if (PT.pin !== pin) tipHide();
  PT.pin = pin; PT.hold = !!hold; tipMark(pin, true); tipRow(pin, true); if (!pin.dataset.x && S.sel === p.id) return;
  const el = PT.el || (PT.el = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'ptip', id: 'pinTip' }))); el.setAttribute('role', 'tooltip');
  const x = pin.dataset.x && t.plan.find(y => y.id === pin.dataset.x), ds = daysOf(t, p.id), dn = x ? x.day : ds[0], d = dn && dayDate(t, dn) || new Date();
  el.innerHTML = `<span class="dth">${thumb(p)}</span><div><b><i>${h(pin.dataset.n)}</i>${h(p.name)}</b><small>${h(p.cat)}${x ? (x.time ? ' · ' + h(x.time) : '') : ds.length ? ' · DAY ' + ds.join('·') : ' · 일정 미정'}</small>${plInfo(p, d)}${p.memo ? `<small class="pm">${h(p.memo)}</small>` : ''}</div>`;
  phLoad(t, p, $('[data-ph]', el));
  const r = pin.getBoundingClientRect(), w = el.offsetWidth, k = el.offsetHeight, M = pin.closest('.lmap')?.getBoundingClientRect() || { left: 0, right: innerWidth }, bar = $('.top')?.getBoundingClientRect().bottom || 0, up = r.top - k - 12 > bar;
  el.style.left = Math.max(8, Math.min(innerWidth - w - 8, Math.max(M.left + 8, Math.min(M.right - w - 8, r.left + r.width / 2 - w / 2)))) + 'px'; el.style.top = (up ? r.top - k - 12 : Math.min(innerHeight - k - 8, r.bottom + 12)) + 'px'; el.classList.add('on');
}
document.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse' || e.buttons || !e.target.closest) return; const pin = e.target.closest('.pin[data-pid]');
  if (pin) { if (Date.now() < PT.mute || pin === PT.pin) return; clearTimeout(PT.tm); PT.tm = setTimeout(() => tipShow(pin), 110); return; }
  const it = e.target.closest('#items .it[data-id],.legs li[data-x]'); if (!it || (e.relatedTarget && it.contains(e.relatedTarget))) return;
  const q = $(it.dataset.x ? `#rmap .pin[data-x="${CSS.escape(it.dataset.x)}"]` : `#tmap .pin[data-pid="${CSS.escape(it.dataset.id)}"]`); if (q) { tipHide(); PT.pin = q; tipMark(q, true); }
});
document.addEventListener('pointerout', e => { if (e.pointerType !== 'mouse' || !e.target.closest) return; const x = e.target.closest('.pin[data-pid],#items .it,.legs li'); if (x && !x.contains(e.relatedTarget) && !PT.hold) tipHide(); });
['pointerdown', 'wheel', 'scroll'].forEach(k => document.addEventListener(k, e => { if (PT.pin && !(k === 'scroll' && e.target === $('#items'))) tipHide(); else if (k !== 'scroll') clearTimeout(PT.tm); }, { capture: true, passive: true }));

/* ── boot ── */
load(); loadBase(); route(); cloudBoot(); syncUI(); takeShared();
})();
