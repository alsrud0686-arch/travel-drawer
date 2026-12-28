/* 여행서랍 픽셀 코디: 캐릭터 그리기 + 옷 사진에서 색·무늬 읽기 (사진은 이 기기 안에서만 처리하고 저장하지 않아요) */
window.TDPix = (() => {
'use strict';
const PAL = { white: ['화이트', '#f4f1ea'], cream: ['크림', '#f3ead7'], oat: ['오트밀', '#e0d3bb'], beige: ['베이지', '#d9c4a0'], camel: ['카멜', '#bd8f58'], mocha: ['모카', '#a07f68'], brown: ['브라운', '#8a5a3c'], choco: ['초콜릿', '#573a2c'], lightgray: ['라이트그레이', '#cfced4'], gray: ['그레이', '#9a979f'], char: ['차콜', '#3b3a40'], black: ['블랙', '#2a282f'], babypink: ['베이비핑크', '#f9d5dd'], pink: ['핑크', '#f2b3c4'], rose: ['인디핑크', '#c98d92'], hotpink: ['핫핑크', '#e0508a'], coral: ['코랄', '#f08a78'], red: ['레드', '#e0332b'], cherry: ['체리', '#c8463d'], brick: ['벽돌', '#9e4a35'], wine: ['와인', '#7a2838'], apricot: ['살구', '#f7bf98'], orange: ['오렌지', '#e8894a'], mustard: ['머스타드', '#d9a441'], yellow: ['옐로', '#f2d45c'], lemon: ['레몬', '#f7ea8c'], lime: ['라임', '#c9d66a'], olive: ['올리브', '#8a8a3a'], khaki: ['카키', '#74734c'], sage: ['세이지', '#a9b89a'], green: ['그린', '#4c8f5d'], forest: ['다크그린', '#26453a'], emerald: ['에메랄드', '#1f9a78'], mint: ['민트', '#a6dccb'], teal: ['청록', '#2a7d86'], sky: ['하늘', '#9ccbd9'], ice: ['아이스블루', '#bcd6ee'], lightdenim: ['연청', '#a9c0da'], denim: ['데님', '#6f8fb8'], indigo: ['진청', '#3a4f75'], blue: ['블루', '#3d6fc4'], cobalt: ['코발트', '#2549b8'], navy: ['네이비', '#2b3a63'], lilac: ['라일락', '#d6c6f0'], lav: ['라벤더', '#b99ce6'], purple: ['퍼플', '#7a52a8'], plum: ['자두', '#5a2f5c'], magenta: ['마젠타', '#b03a86'] };
const SLOTS = [['hat', '모자'], ['scarf', '목도리'], ['outer', '아우터'], ['top', '상의'], ['bottom', '하의'], ['shoes', '신발'], ['bag', '가방']];
const STY = {
  hat: [['none', '없음'], ['beanie', '비니'], ['bucket', '버킷햇'], ['muff', '귀마개']],
  scarf: [['none', '없음'], ['scarf', '목도리']],
  outer: [['none', '없음'], ['shortpad', '숏패딩'], ['longpad', '롱패딩'], ['shortcoat', '숏코트'], ['coat', '롱코트'], ['shortfleece', '숏후리스'], ['longfleece', '롱후리스'], ['wind', '바람막이']],
  top: [['knit', '니트'], ['knitzip', '니트집업'], ['cardi', '카라 가디건'], ['hood', '후드'], ['hoodzip', '후드집업'], ['sweat', '맨투맨'], ['shirt', '셔츠'], ['tee', '티셔츠'], ['dress', '원피스']],
  bottom: [['wide', '와이드팬츠'], ['cargo', '카고팬츠'], ['jeans', '청바지'], ['shorts', '반바지'], ['skirt', '플리츠 스커트'], ['ruffle', '캉캉 스커트']],
  shoes: [['boots', '부츠'], ['sneak', '운동화'], ['fur', '털부츠'], ['longfur', '롱 털부츠'], ['loafer', '퍼 로퍼']],
  bag: [['none', '없음'], ['furbag', '퍼 백'], ['cross', '크로스백'], ['moon', '하프문백']]
};
const styName = (slot, k) => (STY[slot].find((x) => x[0] === k) || STY[slot][0])[1];
const hx = (n) => '#' + n.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const okHex = (h) => typeof h === 'string' && /^#[0-9a-f]{6}$/i.test(h);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const dk = (h, a) => hx(rgb(h).map((v) => v * (1 - a)));
const lt = (h, a) => hx(rgb(h).map((v) => v + (255 - v) * a));
const W = 24, H = 36, WH = '#fffdf8';
/* 옷에 무늬(pat)나 사진 픽셀(tx)을 입혀요 */
const NORD = ['#.#.#.', '......', '..#...', '.###..', '##.##.', '.###..', '..#...', '......', '#.#.#.', '.#.#.#', '......', '......'];
function skin2(G, k, it, base) {
  const tx = it.tx, ok = tx && Array.isArray(tx.p) && tx.p.every(okHex) && tx.w > 0 && tx.h > 0 && typeof tx.d === 'string' && tx.d.length === tx.w * tx.h;
  if (!ok && !it.pat) return;
  let x0 = W, x1 = 0, y0 = H, y1 = 0; const cells = [];
  G.forEach((r, y) => r.forEach((q, x) => { if (q && q.k === k) { cells.push([x, y]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }));
  const c2 = okHex(it.c2) ? it.c2 : dk(base, .3);
  const mid = (x0 + x1) >> 1, hash = (a, b) => ((a * 73856093) ^ (b * 19349663)) >>> 0;
  for (const [x, y] of cells) {
    const dx = x <= mid ? mid - x : x - mid - 1, dy = y - y0;
    if (ok) { const u = Math.min(tx.w - 1, Math.floor((x - x0 + .5) / (x1 - x0 + 1) * tx.w)), v = Math.min(tx.h - 1, Math.floor((y - y0 + .5) / (y1 - y0 + 1) * tx.h)); G[y][x] = { c: tx.p[+tx.d[v * tx.w + u]] || base, k }; }
    else if (it.pat === 'stripe') { if (y % 2 === 0) G[y][x] = { c: c2, k }; }
    else if (it.pat === 'vstripe') { if (x % 2 === 0) G[y][x] = { c: c2, k }; }
    else if (it.pat === 'check') { if (((x >> 1) + (y >> 1)) % 2) G[y][x] = { c: c2, k }; }
    else if (it.pat === 'nordic') { if (NORD[dy % 12][dx % 6] === '#') G[y][x] = { c: c2, k }; }
    else if (it.pat === 'dot') { if (dy % 2 === 1 && (x + (dy % 4 === 1 ? 0 : 2)) % 4 === 0) G[y][x] = { c: c2, k }; }
    else if (it.pat === 'argyle') { const a = Math.abs(dx % 6 - 2.5), b = Math.abs(dy % 6 - 2.5); if (a + b < 2.5) G[y][x] = { c: c2, k }; else if (dy % 6 === 5 && dx % 6 === 5) G[y][x] = { c: lt(c2, .4), k }; }
    else if (it.pat === 'flower') { const v = dy % 8 < 4 ? 0 : 3, a = (x + v) % 6, b = dy % 4; if (a === 1 && b === 1) G[y][x] = { c: '#f2d45c', k }; else if ((a === 1 && (b === 0 || b === 2)) || (b === 1 && (a === 0 || a === 2))) G[y][x] = { c: c2, k }; }
    else if (it.pat === 'leopard') { const q = hash(x, y) % 10; if (q < 3) G[y][x] = { c: c2, k }; else if (q === 3) G[y][x] = { c: dk(base, .22), k }; }
    else if (it.pat === 'camo') { const q = hash((x + (y >> 1)) >> 1, (y + (x >> 2)) >> 1) % 4; if (q === 0) G[y][x] = { c: c2, k }; else if (q === 1) G[y][x] = { c: dk(base, .3), k }; else if (q === 2) G[y][x] = { c: lt(base, .25), k }; }
    else if (it.pat === 'plain' && it.s === 'knit' && (x === 11 || x === 12) && y > 15 && y < 24) G[y][x] = { c: base, k };
  }
}
function grid(who, o, only) {
  const G = Array.from({ length: H }, () => new Array(W).fill(null));
  const P = (x, y, c, k) => { if (x >= 0 && x < W && y >= 0 && y < H) G[y][x] = { c, k }; };
  const R = (x0, y0, x1, y1, c, k) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) P(x, y, c, k); };
  const col = (slot) => okHex(o[slot].hex) ? o[slot].hex : (PAL[o[slot].c] || PAL.gray)[1];
  const SK = '#f6d7bf', HR = who === 'm' ? '#33262a' : '#1d2131';
  if (who === 'm') { for (let y = 6; y <= 23; y++) { const a = y < 12 ? 6 : y < 18 ? 5 : 4, b = 23 - a; R(a, y, b, y, HR, 'hair'); for (let x = a; x <= b; x++) if ((x * 2 + y) % 5 === 0) P(x, y, dk(HR, .25), 'hair'); } for (let x = 4; x <= 19; x += 2) G[23][x] = null; }
  R(8, 6, 15, 13, SK, 'skin'); G[13][8] = null; G[13][15] = null; R(11, 14, 12, 14, SK, 'skin');
  R(9, 29, 10, 32, SK, 'skin'); R(13, 29, 14, 32, SK, 'skin');
  if (who === 'm') { R(9, 3, 14, 3, HR, 'hair'); R(8, 4, 15, 4, HR, 'hair'); R(7, 5, 16, 6, HR, 'hair'); R(6, 5, 6, 8, HR, 'hair'); R(17, 5, 17, 8, HR, 'hair'); P(10, 4, lt(HR, .4), 'hair'); P(11, 4, lt(HR, .4), 'hair'); P(12, 5, lt(HR, .25), 'hair'); }
  else { R(10, 2, 13, 2, HR, 'hair'); R(8, 3, 15, 3, HR, 'hair'); R(7, 4, 16, 6, HR, 'hair'); [[10, 3], [11, 3], [9, 4], [10, 4], [8, 5]].forEach(([x, y]) => P(x, y, lt(HR, .2), 'hair')); [[12, 5], [12, 6], [14, 6], [9, 6]].forEach(([x, y]) => P(x, y, dk(HR, .22), 'hair')); }
  if (who === 'm') { R(8, 7, 15, 7, HR, 'hair'); P(10, 7, lt(HR, .28), 'hair'); P(13, 7, lt(HR, .28), 'hair'); [8, 9, 14, 15].forEach((x) => P(x, 8, HR, 'hair')); }
  else { R(7, 7, 16, 7, HR, 'hair'); [7, 8, 9, 11, 12, 14, 15, 16].forEach((x) => P(x, 8, HR, 'hair')); P(10, 8, SK, 'skin'); P(13, 8, SK, 'skin'); [9, 12, 14].forEach((x) => P(x, 7, lt(HR, .16), 'hair')); P(7, 9, HR, 'hair'); P(16, 9, HR, 'hair'); [10, 11].forEach((y) => { P(7, y, SK, 'skin'); P(16, y, SK, 'skin'); }); }
  const EY = '#2a2230';
  [[10, 9], [10, 10], [13, 9], [13, 10]].forEach(([x, y]) => P(x, y, EY, 'face'));
  if (who === 'm') { P(9, 9, EY, 'face'); P(14, 9, EY, 'face'); }
  P(9, 11, '#f4a2b0', 'face'); P(14, 11, '#f4a2b0', 'face'); P(11, 12, '#c45a6c', 'face'); P(12, 12, '#c45a6c', 'face');
  const arm = (x0, x1, y0, y1, c, k, inner) => { R(x0, y0, x1, y1, c, k); for (let y = y0; y <= y1; y++) P(inner, y, dk(c, .16), k); };
  const t = o.top.s, tc = col('top');
  R(7, 15, 16, 24, tc, 'top'); arm(5, 6, 16, 24, tc, 'top', 6); arm(17, 18, 16, 24, tc, 'top', 17); P(6, 15, tc, 'top'); P(17, 15, tc, 'top');
  if (t === 'knit') { R(10, 14, 13, 14, tc, 'top'); for (let x = 7; x <= 16; x += 2) P(x, 24, dk(tc, .22), 'top'); R(5, 24, 6, 24, dk(tc, .22), 'top'); R(17, 24, 18, 24, dk(tc, .22), 'top'); for (let y = 16; y <= 23; y++) { P(11, y, y % 2 ? lt(tc, .25) : dk(tc, .12), 'top'); P(12, y, y % 2 ? dk(tc, .12) : lt(tc, .25), 'top'); } }
  if (t === 'hood') { R(8, 14, 10, 15, dk(tc, .15), 'top'); R(13, 14, 15, 15, dk(tc, .15), 'top'); [[10, 16], [10, 17], [13, 16], [13, 17]].forEach(([x, y]) => P(x, y, WH, 'top')); R(9, 20, 14, 22, dk(tc, .1), 'top'); R(9, 20, 14, 20, dk(tc, .22), 'top'); }
  if (t === 'cardi') { for (let y = 15; y <= 24; y++) for (let x = 7; x <= 16; x++) if ((x + y) % 4 === 0) P(x, y, lt(tc, .07), 'top'); [[8, 15], [9, 15], [10, 16], [15, 15], [14, 15], [13, 16]].forEach(([x, y]) => P(x, y, lt(tc, .28), 'top')); for (let y = 16; y <= 24; y++) P(11, y, dk(tc, .16), 'top'); [17, 19, 21, 23].forEach((y) => P(12, y, dk(tc, .5), 'top')); for (let x = 7; x <= 16; x += 2) P(x, 24, dk(tc, .2), 'top'); R(5, 24, 6, 24, dk(tc, .2), 'top'); R(17, 24, 18, 24, dk(tc, .2), 'top'); }
  if (t === 'knitzip') { R(9, 13, 14, 14, tc, 'top'); R(9, 14, 14, 14, dk(tc, .1), 'top'); for (let x = 7; x <= 16; x++) { P(x, 24, dk(tc, x % 2 ? .24 : .1), 'top'); P(x, 23, dk(tc, x % 2 ? .16 : .04), 'top'); } R(5, 24, 6, 24, dk(tc, .22), 'top'); R(17, 24, 18, 24, dk(tc, .22), 'top'); for (let y = 16; y <= 22; y++) for (let x = 7; x <= 16; x++) if ((x + y) % 3 === 0) P(x, y, dk(tc, .05), 'top'); }
  if (t === 'hoodzip') { R(8, 13, 9, 15, dk(tc, .15), 'top'); R(14, 13, 15, 15, dk(tc, .15), 'top'); P(10, 15, dk(tc, .22), 'top'); P(13, 15, dk(tc, .22), 'top'); [[10, 16], [10, 17], [13, 16], [13, 17]].forEach(([x, y]) => P(x, y, WH, 'top')); [[8, 21], [9, 20], [14, 20], [15, 21]].forEach(([x, y]) => P(x, y, dk(tc, .28), 'top')); R(7, 24, 16, 24, dk(tc, .2), 'top'); R(5, 24, 6, 24, dk(tc, .2), 'top'); R(17, 24, 18, 24, dk(tc, .2), 'top'); }
  if (t === 'sweat') { R(10, 14, 13, 14, dk(tc, .2), 'top'); R(10, 15, 13, 15, dk(tc, .12), 'top'); P(11, 16, dk(tc, .28), 'top'); P(12, 16, dk(tc, .28), 'top'); [[7, 16], [8, 17], [16, 16], [15, 17]].forEach(([x, y]) => P(x, y, dk(tc, .13), 'top')); R(8, 19, 8, 22, lt(tc, .14), 'top'); R(7, 23, 16, 23, dk(tc, .1), 'top'); for (let x = 7; x <= 16; x++) P(x, 24, dk(tc, x % 2 ? .3 : .18), 'top'); R(5, 24, 6, 24, dk(tc, .26), 'top'); R(17, 24, 18, 24, dk(tc, .26), 'top'); }
  if (t === 'dress') { [[9, 15], [10, 15], [13, 15], [14, 15], [10, 16], [13, 16]].forEach(([x, y]) => P(x, y, WH, 'top')); R(11, 15, 12, 15, SK, 'skin'); R(8, 21, 15, 21, dk(tc, .3), 'top'); G[22][7] = G[22][16] = G[21][7] = G[21][16] = null; R(7, 23, 16, 24, tc, 'top'); R(7, 25, 16, 26, tc, 'top'); R(6, 27, 17, 29, tc, 'top'); [[9, 23], [12, 23], [14, 23]].forEach(([x, y]) => { for (let q = y; q <= 28; q++) P(x, q, dk(tc, .13), 'top'); }); R(6, 29, 17, 29, lt(tc, .3), 'top'); P(12, 18, WH, 'top'); P(12, 20, WH, 'top'); R(5, 24, 6, 24, lt(tc, .3), 'top'); R(17, 24, 18, 24, lt(tc, .3), 'top'); R(9, 30, 10, 32, '#2f2d35', 'leg'); R(13, 30, 14, 32, '#2f2d35', 'leg'); }
  if (t === 'tee') { R(10, 15, 13, 15, dk(tc, .25), 'top'); P(10, 18, WH, 'top'); P(12, 18, WH, 'top'); P(13, 18, WH, 'top'); R(5, 20, 6, 24, SK, 'skin'); R(17, 20, 18, 24, SK, 'skin'); }
  if (t === 'shirt') { [[9, 15], [10, 15], [13, 15], [14, 15], [10, 16], [13, 16]].forEach(([x, y]) => P(x, y, WH, 'top')); for (let y = 15; y <= 24; y++) P(12, y, dk(tc, .15), 'top'); P(11, 18, WH, 'top'); P(11, 21, WH, 'top'); }
  skin2(G, 'top', o.top, tc);
  if (t === 'knitzip' || t === 'hoodzip') { for (let y = t === 'knitzip' ? 13 : 15; y <= 24; y++) P(11, y, y % 2 ? '#8d8b93' : '#d6d5da', 'top'); P(11, 16, '#f6f4ee', 'top'); }
  const bt = t === 'dress' ? 'dress' : o.bottom.s, bc = col('bottom');
  if (bt === 'wide') { R(7, 25, 11, 32, bc, 'bot'); R(12, 25, 16, 32, bc, 'bot'); R(7, 25, 16, 25, dk(bc, .18), 'bot'); for (let y = 28; y <= 32; y++) { P(11, y, dk(bc, .28), 'bot'); P(12, y, dk(bc, .12), 'bot'); } for (let y = 27; y <= 31; y++) { P(9, y, lt(bc, .12), 'bot'); P(14, y, lt(bc, .12), 'bot'); } }
  if (bt === 'jeans') { R(8, 25, 15, 27, bc, 'bot'); R(8, 28, 10, 32, bc, 'bot'); R(13, 28, 15, 32, bc, 'bot'); R(8, 25, 15, 25, dk(bc, .22), 'bot'); for (let y = 27; y <= 31; y += 2) { P(8, y, '#e3a35b', 'bot'); P(15, y, '#e3a35b', 'bot'); } P(11, 27, dk(bc, .25), 'bot'); P(12, 27, dk(bc, .25), 'bot'); R(8, 32, 10, 32, lt(bc, .3), 'bot'); R(13, 32, 15, 32, lt(bc, .3), 'bot'); }
  if (bt === 'cargo') { R(7, 25, 11, 31, bc, 'bot'); R(12, 25, 16, 31, bc, 'bot'); R(6, 32, 11, 32, bc, 'bot'); R(12, 32, 17, 32, bc, 'bot'); R(7, 25, 16, 25, dk(bc, .18), 'bot'); for (let y = 28; y <= 32; y++) { P(11, y, dk(bc, .28), 'bot'); P(12, y, dk(bc, .12), 'bot'); } R(7, 27, 8, 28, dk(bc, .14), 'bot'); R(15, 27, 16, 28, dk(bc, .14), 'bot'); R(8, 30, 10, 30, dk(bc, .16), 'bot'); R(13, 30, 15, 30, dk(bc, .16), 'bot'); }
  if (bt === 'shorts') { R(8, 25, 15, 26, bc, 'bot'); R(7, 27, 11, 29, bc, 'bot'); R(12, 27, 16, 29, bc, 'bot'); R(8, 25, 15, 25, dk(bc, .2), 'bot'); for (let y = 27; y <= 29; y++) { P(11, y, dk(bc, .28), 'bot'); P(12, y, dk(bc, .12), 'bot'); } P(11, 26, WH, 'bot'); P(12, 27, WH, 'bot'); R(7, 29, 10, 29, lt(bc, .16), 'bot'); R(13, 29, 16, 29, lt(bc, .16), 'bot'); R(8, 30, 10, 32, SK, 'skin'); R(13, 30, 15, 32, SK, 'skin'); }
  if (bt === 'ruffle') { R(8, 25, 15, 26, bc, 'bot'); R(7, 27, 16, 27, lt(bc, .18), 'bot'); R(7, 28, 16, 28, bc, 'bot'); R(6, 29, 17, 29, lt(bc, .18), 'bot'); for (let x = 6; x <= 17; x += 2) { P(x, 29, bc, 'bot'); if (x >= 7 && x <= 16) P(x + 1, 27, bc, 'bot'); } R(8, 25, 15, 25, dk(bc, .2), 'bot'); }
  if (bt === 'skirt') { R(8, 25, 15, 26, bc, 'bot'); R(7, 27, 16, 27, bc, 'bot'); R(6, 28, 17, 28, bc, 'bot'); R(8, 25, 15, 25, dk(bc, .18), 'bot'); [9, 12, 14].forEach((x) => { for (let y = 26; y <= 28; y++) P(x, y, dk(bc, .15), 'bot'); }); R(6, 28, 17, 28, lt(bc, .14), 'bot'); R(9, 29, 10, 32, '#2f2d35', 'leg'); R(13, 29, 14, 32, '#2f2d35', 'leg'); P(9, 29, '#45424d', 'leg'); P(13, 29, '#45424d', 'leg'); }
  skin2(G, 'bot', o.bottom, bc);
  const ot = o.outer.s;
  if (ot !== 'none') {
    const oc = col('outer');
    if (ot === 'longpad' || ot === 'shortpad') {
      const yb = ot === 'longpad' ? 29 : 23;
      R(6, 15, 17, yb, oc, 'out'); arm(4, 6, 16, 24, oc, 'out', 6); arm(17, 19, 16, 24, oc, 'out', 17); R(8, 14, 15, 15, oc, 'out');
      for (let y = 18; y < yb; y += 3) R(7, y, 16, y, dk(oc, .16), 'out');
      [19, 22].forEach((y) => { R(4, y, 5, y, dk(oc, .16), 'out'); R(18, y, 19, y, dk(oc, .16), 'out'); });
      for (let y = 15; y <= yb; y++) P(11, y, dk(oc, .28), 'out'); P(11, 17, '#c9c9d0', 'out');
      R(6, yb, 17, yb, dk(oc, .22), 'out'); R(4, 24, 6, 24, dk(oc, .22), 'out'); R(17, 24, 19, 24, dk(oc, .22), 'out');
    } else if (ot === 'shortfleece' || ot === 'longfleece') {
      const yb = ot === 'longfleece' ? 29 : 23, tr = dk(oc, .42);
      R(6, 15, 17, yb, oc, 'out'); arm(4, 6, 16, 24, oc, 'out', 6); arm(17, 19, 16, 24, oc, 'out', 17); R(7, 13, 9, 15, oc, 'out'); R(14, 13, 16, 15, oc, 'out'); R(8, 14, 15, 14, oc, 'out');
      for (let y = 13; y <= yb; y++) for (let x = 4; x <= 19; x++) if (G[y][x] && G[y][x].k === 'out') { const q = (x * 3 + y * 5) % 7; if (q === 0 || q === 3) P(x, y, lt(oc, .3), 'out'); else if (q === 5) P(x, y, dk(oc, .13), 'out'); }
      for (let y = 14; y <= yb; y++) P(11, y, tr, 'out'); P(11, 16, '#e9e6df', 'out');
      R(13, 18, 15, 20, tr, 'out'); R(13, 18, 15, 18, dk(oc, .56), 'out'); P(15, 19, lt(tr, .4), 'out');
      if (yb > 25) { R(7, 25, 8, 25, tr, 'out'); R(14, 25, 15, 25, tr, 'out'); }
      R(6, yb, 17, yb, tr, 'out'); R(4, 24, 6, 24, tr, 'out'); R(17, 24, 19, 24, tr, 'out');
    } else if (ot === 'wind') {
      R(7, 15, 16, 25, oc, 'out'); arm(5, 6, 16, 24, oc, 'out', 6); arm(17, 18, 16, 24, oc, 'out', 17); P(6, 15, oc, 'out'); P(17, 15, oc, 'out');
      R(7, 13, 9, 15, dk(oc, .08), 'out'); R(14, 13, 16, 15, dk(oc, .08), 'out'); R(10, 14, 13, 14, oc, 'out');
      for (let y = 14; y <= 25; y++) P(11, y, dk(oc, .4), 'out'); P(11, 16, lt(oc, .45), 'out');
      for (let y = 17; y <= 23; y++) P(8, y, lt(oc, .12), 'out'); R(7, 21, 16, 21, dk(oc, .12), 'out');
      P(14, 18, WH, 'out'); P(15, 18, WH, 'out'); R(7, 25, 16, 25, dk(oc, .22), 'out'); R(5, 24, 6, 24, dk(oc, .25), 'out'); R(17, 24, 18, 24, dk(oc, .25), 'out');
    } else {
      const open = { 15: [9, 14], 16: [10, 13], 17: [10, 13], 18: [11, 12], 19: [11, 12] };
      const yb = ot === 'coat' ? 29 : 24;
      for (let y = 15; y <= yb; y++) { const x0 = y >= 25 ? 6 : 7, x1 = y >= 25 ? 17 : 16; for (let x = x0; x <= x1; x++) { if (open[y] && x >= open[y][0] && x <= open[y][1]) continue; P(x, y, oc, 'out'); } }
      arm(5, 6, 16, 24, oc, 'out', 6); arm(17, 18, 16, 24, oc, 'out', 17); P(6, 15, oc, 'out'); P(17, 15, oc, 'out');
      [[8, 15], [9, 16], [9, 17], [10, 18], [10, 19], [15, 15], [14, 16], [14, 17], [13, 18], [13, 19]].forEach(([x, y]) => P(x, y, lt(oc, .22), 'out'));
      (ot === 'coat' ? [[10, 21], [13, 21], [10, 24], [13, 24]] : [[11, 20], [11, 22]]).forEach(([x, y]) => P(x, y, dk(oc, .45), 'out'));
      { const py = ot === 'coat' ? 23 : 21; R(7, py, 8, py, dk(oc, .22), 'out'); R(15, py, 16, py, dk(oc, .22), 'out'); } if (ot === 'coat') { for (let y = 26; y <= yb; y++) P(12, y, dk(oc, .25), 'out'); R(6, yb, 17, yb, dk(oc, .14), 'out'); } else R(7, yb, 16, yb, dk(oc, .16), 'out'); R(5, 24, 6, 24, dk(oc, .2), 'out'); R(17, 24, 18, 24, dk(oc, .2), 'out');
    }
  }
  if (ot !== 'none') skin2(G, 'out', o.outer, col('outer'));
  if ((t === 'hood' || t === 'hoodzip') && ot !== 'none') { const hd = dk(tc, .08); R(7, 13, 9, 15, hd, 'top'); R(14, 13, 16, 15, hd, 'top'); P(8, 13, dk(tc, .2), 'top'); P(15, 13, dk(tc, .2), 'top'); P(10, 16, WH, 'top'); P(13, 16, WH, 'top'); }
  if (who === 'm') { const OFF = [0, -1, -1, 0, 1, 1]; for (let y = 8; y <= 23; y++) { let o2 = OFF[(y - 8) % 6]; if (y < 14) o2 = Math.min(o2, 0); const wd = y >= 22 ? 1 : 2; R(5 + o2, y, 5 + o2 + wd, y, HR, 'hair'); R(18 - o2 - wd, y, 18 - o2, y, HR, 'hair'); if ((y - 8) % 6 === 2 || (y - 8) % 6 === 5) { P(6 + o2, y, lt(HR, .28), 'hair'); P(17 - o2, y, lt(HR, .28), 'hair'); } } P(3, 23, HR, 'hair'); P(20, 23, HR, 'hair'); }
  if (o.scarf.s === 'scarf') { const sc = col('scarf'); R(8, 14, 15, 15, sc, 'scarf'); R(8, 15, 15, 15, lt(sc, .3), 'scarf'); R(13, 16, 14, 20, sc, 'scarf'); P(13, 18, lt(sc, .3), 'scarf'); P(14, 18, lt(sc, .3), 'scarf'); P(13, 21, dk(sc, .15), 'scarf'); skin2(G, 'scarf', o.scarf, sc); }
  const st = o.shoes.s, shc = col('shoes');
  const feet = (fn) => { fn(7, 10, 6); fn(13, 16, 17); };
  if (st === 'boots') feet((a, b, toe) => { R(a, 30, b, 33, shc, 'shoe'); R(a, 30, b, 30, dk(shc, .15), 'shoe'); P(toe, 33, shc, 'shoe'); R(Math.min(a, toe), 34, Math.max(b, toe), 34, dk(shc, .45), 'shoe'); });
  if (st === 'sneak') feet((a, b, toe) => { R(a, 33, b, 33, shc, 'shoe'); P(toe, 33, shc, 'shoe'); R(Math.min(a, toe), 34, Math.max(b, toe), 34, WH, 'shoe'); P(a + 2, 33, WH, 'shoe'); });
  if (st === 'fur') feet((a, b, toe) => { R(a, 31, b, 33, shc, 'shoe'); R(Math.min(a, toe), 29, Math.max(b, toe), 30, '#f6efe2', 'shoe'); for (let x = Math.min(a, toe); x <= Math.max(b, toe); x += 2) P(x, 30, '#e2d6c2', 'shoe'); R(a, 34, b, 34, dk(shc, .35), 'shoe'); });
  if (st === 'longfur') [[6, 10], [13, 17]].forEach(([a, b]) => { R(a, 30, b, 33, shc, 'shoe'); R(a, 30, b, 30, lt(shc, .35), 'shoe'); for (let y = 31; y <= 33; y++) for (let x = a; x <= b; x++) if ((x + y * 2) % 3 === 0) P(x, y, dk(shc, .09), 'shoe'); P(a, 33, dk(shc, .06), 'shoe'); R(a, 34, b, 34, dk(shc, .3), 'shoe'); });
  if (st === 'loafer') { const sk = '#2f2d35', fur = '#f4f1ea';
    if (bt === 'skirt' || bt === 'ruffle' || bt === 'dress') { R(9, 31, 10, 32, sk, 'leg'); R(13, 31, 14, 32, sk, 'leg'); P(10, 31, '#4a4752', 'leg'); P(13, 31, '#4a4752', 'leg'); }
    R(8, 32, 11, 32, fur, 'shoe'); R(12, 32, 15, 32, fur, 'shoe'); R(7, 33, 11, 33, shc, 'shoe'); R(12, 33, 16, 33, shc, 'shoe'); P(9, 33, '#d9b45a', 'shoe'); P(14, 33, '#d9b45a', 'shoe'); R(6, 34, 11, 34, dk(shc, .35), 'shoe'); R(12, 34, 17, 34, dk(shc, .35), 'shoe'); }
  R(5, 25, 6, 25, SK, 'skin'); R(17, 25, 18, 25, SK, 'skin');
  if (o.bag && o.bag.s !== 'none') { const gc = col('bag');
    if (o.bag.s === 'furbag') { R(19, 22, 21, 22, gc, 'bag'); R(18, 23, 22, 26, gc, 'bag'); R(19, 27, 21, 27, gc, 'bag'); [[19, 24], [21, 25], [20, 26], [22, 24]].forEach(([x, y]) => P(x, y, dk(gc, .1), 'bag')); P(19, 23, lt(gc, .4), 'bag'); for (let y = 15; y <= 21; y++) P(18, y, dk(gc, .35), 'bag'); }
    if (o.bag.s === 'moon') { for (let i = 0; i <= 7; i++) P(16 - i, 15 + i, dk(gc, .15), 'bag'); R(5, 22, 8, 22, gc, 'bag'); R(4, 23, 9, 24, gc, 'bag'); R(5, 25, 8, 25, gc, 'bag'); P(5, 23, lt(gc, .5), 'bag'); P(6, 23, lt(gc, .35), 'bag'); P(8, 24, lt(gc, .2), 'bag'); }
    if (o.bag.s === 'cross') { for (let i = 0; i <= 8; i++) P(8 + i, 15 + i, dk(gc, .35), 'bag'); R(15, 24, 19, 27, gc, 'bag'); R(15, 24, 19, 25, dk(gc, .12), 'bag'); P(17, 26, '#e3b25b', 'bag'); } }
  const ht = o.hat.s;
  if (ht !== 'none') {
    const hc = col('hat');
    if (ht === 'beanie') { R(9, 1, 14, 1, hc, 'hat'); R(8, 2, 15, 2, hc, 'hat'); R(7, 3, 16, 4, hc, 'hat'); R(7, 5, 16, 6, dk(hc, .12), 'hat'); for (let x = 7; x <= 16; x += 2) { P(x, 5, dk(hc, .25), 'hat'); P(x, 6, dk(hc, .25), 'hat'); } R(11, 0, 12, 0, lt(hc, .35), 'hat'); P(10, 2, lt(hc, .3), 'hat'); }
    if (ht === 'bucket') { R(9, 2, 14, 2, hc, 'hat'); R(8, 3, 15, 5, hc, 'hat'); R(8, 5, 15, 5, dk(hc, .22), 'hat'); R(5, 6, 18, 6, hc, 'hat'); R(5, 7, 7, 7, dk(hc, .15), 'hat'); R(16, 7, 18, 7, dk(hc, .15), 'hat'); P(10, 3, lt(hc, .3), 'hat'); }
    if (ht === 'muff') { const bd = dk(hc, .35); R(9, 2, 14, 2, bd, 'hat'); P(8, 3, bd, 'hat'); P(15, 3, bd, 'hat'); R(7, 4, 7, 7, bd, 'hat'); R(16, 4, 16, 7, bd, 'hat'); [[4, 7], [16, 19]].forEach(([a, b]) => { R(a + 1, 7, b - 1, 7, hc, 'hat'); R(a, 8, b, 10, hc, 'hat'); R(a + 1, 11, b - 1, 11, hc, 'hat'); P(a + 1, 8, lt(hc, .45), 'hat'); P(a + 1, 10, dk(hc, .08), 'hat'); P(b - 1, 9, dk(hc, .08), 'hat'); P(a + 2, 11, dk(hc, .1), 'hat'); }); }
    skin2(G, 'hat', o.hat, hc);
  }
  if (only) for (const row of G) for (let x = 0; x < W; x++) if (row[x] && row[x].k !== only) row[x] = null;
  if (who === 's') { G.splice(32, 0, G[30].map((p) => p && { ...p }), G[31].map((p) => p && { ...p })); } else { G.unshift(new Array(W).fill(null), new Array(W).fill(null)); }
  const SH = { top: 1, bot: 1, out: 1, scarf: 1, hat: 1, shoe: 1, hair: 1, bag: 1 };
  const S = G.map((row, y) => row.map((p, x) => { if (!p || !SH[p.k]) return p; if (x + 1 >= W || !G[y][x + 1]) return { c: dk(p.c, .14), k: p.k }; if (x === 0 || !G[y][x - 1]) return { c: lt(p.c, .12), k: p.k }; return p; }));
  const F = S.map((row, y) => row.map((p, x) => { if (p) return p; const n = [[x, y + 1], [x - 1, y], [x + 1, y], [x, y - 1]].map(([a, b]) => (S[b] && S[b][a]) || null).find(Boolean); return n ? { c: dk(n.c, .55), k: 'line' } : null; }));
  return F;
}
const cache = new Map();
/* 같은 색끼리 묶은 SVG. only 를 주면 그 옷만 잘라 그려요 */
function svg(who, o, only, label) {
  const key = who + '|' + (only || '') + '|' + JSON.stringify(o); let r = cache.get(key);
  if (!r) {
    const F = grid(who, o, only), by = new Map(); let x0 = W, x1 = 0, y0 = 99, y1 = 0;
    F.forEach((row, y) => { let x = 0; while (x < W) { const p = row[x]; if (!p) { x++; continue; } let w = 1; while (x + w < W && row[x + w] && row[x + w].c === p.c) w++; by.set(p.c, (by.get(p.c) || '') + `M${x} ${y}h${w}v1h-${w}z`); x0 = Math.min(x0, x); x1 = Math.max(x1, x + w); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); x += w; } });
    const vb = only ? (() => { const s = Math.max(x1 - x0, y1 - y0, 6); return `${(x0 + x1 - s) / 2} ${(y0 + y1 - s) / 2} ${s} ${s}`; })() : '0 0 24 38';
    r = { vb, d: [...by].map(([c, d]) => `<path fill="${c}" d="${d}"/>`).join('') };
    if (cache.size > 400) cache.clear(); cache.set(key, r);
  }
  return `<svg class="pxc" viewBox="${r.vb}" shape-rendering="crispEdges" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${r.d}</svg>`;
}

/* ── 색 ── */
const lab = (r, g, b) => { const f = (v) => { v /= 255; return v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; }, q = (t) => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; const R = f(r), G = f(g), B = f(b), x = q((.4124 * R + .3576 * G + .1805 * B) / .95047), y = q(.2126 * R + .7152 * G + .0722 * B), z = q((.0193 * R + .1192 * G + .9505 * B) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
const NAMES = Object.values(PAL).map(([n, c]) => [n, lab(...rgb(c))]);
const dE = (a, b, l = 1) => Math.hypot((a[0] - b[0]) * l, a[1] - b[1], a[2] - b[2]);
const colorName = (c) => { const L = lab(...rgb(c)); return NAMES.reduce((m, x) => { const d = dE(L, x[1]); return d < m[1] ? [x[0], d] : m; }, ['', 1e9])[0]; };

/* 옷 사진(RGBA)에서 배경을 빼고 색·무늬·16×16 픽셀 무늬를 뽑아요 */
function analyze(px, w, h, cutBg = true) {
  const n = w * h, L = new Array(n); for (let i = 0; i < n; i++) L[i] = lab(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]);
  const fg = new Uint8Array(n).fill(1); for (let i = 0; i < n; i++) if (px[i * 4 + 3] < 128) fg[i] = 0;
  let cut = false;
  if (cutBg) {
    const edge = []; for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x); for (let y = 1; y < h - 1; y++) edge.push(y * w, y * w + w - 1);
    // 가장자리에서 제일 흔한 색 = 배경
    let best = null, bc = -1; for (let k = 0; k < edge.length; k += 3) { const c = L[edge[k]]; let m = 0; for (const e of edge) if (dE(L[e], c, .8) < 12) m++; if (m > bc) { bc = m; best = c; } }
    const near = edge.map((e) => dE(L[e], best, .7)).filter((d) => d < 14).sort((a, b) => a - b), tol = Math.max(5, Math.min(14, (near[Math.floor(near.length * .9)] || 0) * 1.6 + 2));
    const mark = new Uint8Array(n), st = edge.filter((e) => fg[e] && dE(L[e], best, .7) < tol); st.forEach((e) => mark[e] = 1);
    while (st.length) { const i = st.pop(), x = i % w, y = (i / w) | 0; for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) { if (a < 0 || b < 0 || a >= w || b >= h) continue; const j = b * w + a; if (!mark[j] && dE(L[j], best, .7) < tol && dE(L[j], L[i]) < 9) { mark[j] = 1; st.push(j); } } }
    // 배경이랑 비슷한 색 줄무늬까지 지워졌으면 좁은 틈은 다시 옷으로 채워요
    const gap = (len, at, max) => { let last = -1; for (let q = 0; q < len; q++) if (!mark[at(q)]) { if (last >= 0 && q - last > 1 && q - last <= max) for (let z = last + 1; z < q; z++) mark[at(z)] = 0; last = q; } };
    for (let x = 0; x < w; x++) gap(h, (q) => q * w + x, h * .14); for (let y = 0; y < h; y++) gap(w, (q) => y * w + q, w * .1);
    const left = n - mark.reduce((a, b) => a + b, 0);
    if (left > n * .12 && left < n * .97) { for (let i = 0; i < n; i++) if (mark[i]) fg[i] = 0; cut = true; }
  }
  const ids = []; for (let i = 0; i < n; i++) if (fg[i]) ids.push(i); if (!ids.length) return null;
  // 색 묶기 (밝기 차이는 주름·그림자일 때가 많아서 덜 봐요)
  const LW = .6, cen = [L[ids[ids.length >> 1]].slice()];
  while (cen.length < 5) { let far = -1, fd = 0; for (let q = 0; q < ids.length; q += 3) { const d = Math.min(...cen.map((c) => dE(L[ids[q]], c, LW))); if (d > fd) { fd = d; far = ids[q]; } } if (fd < 10) break; cen.push(L[far].slice()); }
  const as = new Int8Array(n).fill(-1);
  const assign = (cs) => { for (const i of ids) { let b = 0, bd = 1e9; cs.forEach((c, k) => { const d = dE(L[i], c, LW); if (d < bd) { bd = d; b = k; } }); as[i] = b; } };
  const stat = (k) => { const s = [0, 0, 0, 0, 0, 0, 0]; for (const i of ids) if (as[i] === k) { s[0] += L[i][0]; s[1] += L[i][1]; s[2] += L[i][2]; s[3] += px[i * 4]; s[4] += px[i * 4 + 1]; s[5] += px[i * 4 + 2]; s[6]++; } return s; };
  for (let it = 0; it < 8; it++) { assign(cen); cen.forEach((c, k) => { const s = stat(k); if (s[6]) for (let q = 0; q < 3; q++) c[q] = s[q] / s[6]; }); }
  let cs = cen.map((c, k) => { const s = stat(k); return { c, n: s[6] }; }).filter((x) => x.n > ids.length * .04).sort((a, b) => b.n - a.n);
  if (!cs.length) cs = [{ c: cen[0], n: 1 }];
  const keep = []; for (const x of cs) if (!keep.some((y) => dE(x.c, y.c, LW) < 11)) keep.push(x);
  const fin = keep.slice(0, 5).map((x) => x.c); assign(fin);
  let pal = fin.map((c, k) => { const s = stat(k); return { k, n: s[6], hex: s[6] ? hx([s[3] / s[6], s[4] / s[6], s[5] / s[6]]) : '#888888' }; }).filter((x) => x.n).sort((a, b) => b.n - a.n);
  const ord = new Map(pal.map((x, i) => [x.k, i])); const tot = ids.length; pal = pal.map((x) => ({ hex: x.hex, pct: Math.max(1, Math.round(x.n / tot * 100)) }));
  let x0 = w, x1 = 0, y0 = h, y1 = 0; for (const i of ids) { const x = i % w, y = (i / w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  // 무늬: 가운데에서 큰 두 색이 가로·세로로 얼마나 번갈아 나오는지
  let pat = 'plain';
  if (pal[1] && pal[1].pct >= 15) {
    const ax = Math.round(x0 + (x1 - x0) * .28), bx = Math.round(x0 + (x1 - x0) * .72), ay = Math.round(y0 + (y1 - y0) * .2), by = Math.round(y0 + (y1 - y0) * .85);
// 한 줄을 훑으며 색이 몇 번 바뀌는지 (2칸보다 짧은 건 잡티로 봐요), 그 중간값
    const turns = (cells) => { let t = 0, cur = -1, run = 0, prev = -1; for (const i of cells) { if (!fg[i]) continue; const v = ord.get(as[i]); if (v === prev) run++; else { prev = v; run = 1; } if (run === 2 && v !== cur) { if (cur >= 0) t++; cur = v; } } return t; };
    const mid = (a) => a.sort((x, y) => x - y)[a.length >> 1] || 0, rows = [], cols = [];
    for (let y = ay; y <= by; y++) { const c = []; for (let x = ax; x <= bx; x++) c.push(y * w + x); rows.push(turns(c)); }
    for (let x = ax; x <= bx; x++) { const c = []; for (let y = ay; y <= by; y++) c.push(y * w + x); cols.push(turns(c)); }
    const r = mid(rows), c = mid(cols); pat = r >= 3 && c >= 3 ? 'check' : c >= 4 ? 'stripe' : r >= 4 ? 'vstripe' : 'plain';
  }
  // 사진 그대로: 옷 영역을 16×16 칸으로 나눠 칸마다 제일 많은 색
  const N = 16; let d = ''; for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) { const cnt = [0, 0, 0, 0, 0]; const xa = Math.floor(x0 + (x1 - x0 + 1) * u / N), xb = Math.max(xa + 1, Math.floor(x0 + (x1 - x0 + 1) * (u + 1) / N)), ya = Math.floor(y0 + (y1 - y0 + 1) * v / N), yb = Math.max(ya + 1, Math.floor(y0 + (y1 - y0 + 1) * (v + 1) / N)); for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) { const i = y * w + x; if (fg[i]) cnt[ord.get(as[i])]++; } const m = Math.max(...cnt); d += m ? cnt.indexOf(m) : 0; }
  return { pal, pat, cut, tx: { w: N, h: N, d }, fg };
}
/* ── 말로 입히기: 문장에서 사람·날짜·색·무늬·옷을 차례로 찾아요 ── */
const SAY = [
  // 옷 [종류, 정규식, 칸, 모양, 비슷한 걸로 대신했으면 그 말]
  ...[['hat', 'beanie', '비니|털\\s?모자|니트\\s?모자|방울\\s?모자'], ['hat', 'bucket', '버킷\\s?햇|버킷\\s?모자|벙거지(?:\\s?모자)?'], ['hat', 'muff', '귀마개|귀도리|이어머프'], ['hat', 'bucket', '볼캡|캡\\s?모자|야구\\s?모자|밀짚\\s?모자|캡', 1], ['hat', 'beanie', '모자'],
    ['scarf', 'scarf', '목도리|머플러|스카프|넥워머'],
    ['outer', 'longpad', '롱\\s?패딩|긴\\s?패딩'], ['outer', 'shortpad', '숏\\s?패딩|짧은\\s?패딩|경량\\s?패딩|푸퍼|패딩'], ['outer', 'shortcoat', '(?:숏|하프|짧은|더플|떡볶이)\\s?코트'], ['outer', 'coat', '(?:롱|긴|트렌치)?\\s?코트'], ['outer', 'longfleece', '(?:롱|긴)\\s?(?:후리스|플리스|뽀글이|양털)'], ['outer', 'shortfleece', '(?:숏|짧은)?\\s?(?:후리스|후리쓰|플리스|뽀글이|양털(?:\\s?(?:자켓|재킷|집업))?)'], ['outer', 'shortcoat', '무스탕', 1], ['outer', 'wind', '바람막이|윈드\\s?브레이커|아노락'], ['outer', 'wind', '자켓|재킷|잠바|점퍼|야상', 1], ['outer', '', '아우터|겉옷|외투'],
    ['top', 'cardi', '(?:니트\\s?|카라\\s?)?가디건|카디건'], ['top', 'knitzip', '(?:니트|스웨터|가디건)\\s?집업|집업\\s?(?:니트|스웨터|가디건)|반\\s?집업'], ['top', 'hoodzip', '(?:후드|기모)?\\s?집업(?:\\s?후드(?:티)?)?'], ['top', 'hood', '후드\\s?티(?:셔츠)?|후드|후디'], ['top', 'sweat', '맨투맨|스웨트\\s?셔츠|스웻\\s?셔츠|쭈리'], ['top', 'dress', '(?:미니|롱|셔츠|니트)?\\s?(?:원피스|드레스)'], ['top', 'knit', '니트|스웨터|풀오버'], ['top', 'knit', '목\\s?폴라(?:티)?|폴라\\s?티|폴라|터틀넥|조끼|베스트', 1], ['top', 'tee', '티\\s?셔츠|반팔(?:\\s?티)?|긴팔(?:\\s?티)?|티(?=$|[\\s,.!를로랑에은는])'], ['top', 'tee', '나시|민소매|탱크\\s?탑', 1], ['top', 'shirt', '와이\\s?셔츠|셔츠|남방|블라우스'], ['top', '', '상의|윗옷'],
    ['bottom', 'jeans', '청\\s?바지|데님\\s?(?:바지|팬츠)'], ['bottom', 'jeans', '스키니', 1], ['bottom', 'shorts', '(?:반|짧은)\\s?바지|핫\\s?팬츠|숏\\s?팬츠|쇼츠'], ['bottom', 'cargo', '카고\\s?(?:바지|팬츠)?|등산\\s?바지'], ['bottom', 'wide', '와이드\\s?(?:바지|팬츠)?|슬랙스|면\\s?바지|통\\s?바지|조거\\s?(?:바지|팬츠)?|추리닝|레깅스|바지|팬츠'], ['bottom', 'ruffle', '캉캉\\s?(?:치마|스커트)?|프릴\\s?(?:치마|스커트)|티어드\\s?(?:치마|스커트)?'], ['bottom', 'skirt', '(?:플리츠|주름|미니|짧은|롱|긴)?\\s?(?:치마|스커트)'], ['bottom', '', '하의'],
    ['shoes', 'longfur', '롱\\s?털\\s?부츠|긴\\s?털\\s?부츠'], ['shoes', 'fur', '털\\s?부츠|어그\\s?(?:부츠)?|털\\s?신발|방한화'], ['shoes', 'boots', '(?:롱\\s?|앵클\\s?|첼시\\s?)?부츠|워커|장화'], ['shoes', 'loafer', '(?:퍼\\s?)?로퍼'], ['shoes', 'loafer', '구두|샌들|슬리퍼|쪼리|플랫', 1], ['shoes', 'sneak', '운동화|스니커즈|러닝화|단화|컨버스'], ['shoes', '', '신발'],
    ['bag', 'furbag', '퍼\\s?백|털\\s?가방'], ['bag', 'moon', '하프\\s?문\\s?백|숄더\\s?백'], ['bag', 'cross', '크로스\\s?백'], ['bag', 'cross', '백팩|배낭|에코\\s?백|힙색', 1], ['bag', '', '가방']].map(([slot, st, re, near]) => ['g', re, { slot, s: st, near }]),
  ...[['ice', '아이스\\s?블루|연\\s?하늘색?|베이비\\s?블루'], ['sky', '하늘색?|스카이\\s?블루|소라색?'], ['lilac', '라일락(?:색)?'], ['lav', '연\\s?보라색?|라벤더(?:색)?'], ['purple', '보라색?|보랏빛|퍼플'], ['plum', '진\\s?보라색?|자두색?|가지색?|플럼'], ['magenta', '마젠타|자홍색?'], ['lime', '연두색?|라임(?:색)?'], ['lightdenim', '연청|아이스\\s?진'], ['indigo', '진청|흑청|인디고'], ['denim', '데님|중청|청(?=\\s?(?:치마|스커트|자켓|재킷|셔츠|남방|조끼|반바지|원피스))'], ['red', '빨간색?|빨강색?|레드|새빨간|붉은색?'], ['cherry', '체리(?:색)?|다홍색?'], ['brick', '벽돌색?|테라코타|적갈색|레드\\s?브라운'], ['wine', '와인색?|버건디|자주색?|팥색'], ['babypink', '연\\s?분홍색?|연\\s?핑크색?|베이비\\s?핑크|벚꽃색?'], ['pink', '분홍색?|핑크색?'], ['hotpink', '핫\\s?핑크색?|진\\s?분홍색?|꽃분홍색?|형광\\s?핑크'], ['rose', '인디\\s?핑크|더스티\\s?핑크|로즈'], ['coral', '코랄(?:색)?|산호색'], ['apricot', '살구색?|피치색?|복숭아색?'], ['mustard', '머스타드(?:색)?|겨자색?'], ['lemon', '레몬색?|연\\s?노란?랑?색?'], ['yellow', '노란색?|노랑색?|옐로우?|병아리색'], ['orange', '주황색?|오렌지색?|귤색'], ['char', '차콜(?:색)?|진한?\\s?회색|먹색|(?:다크|진한)\\s?그레이'], ['lightgray', '연\\s?회색|(?:라이트|연한)\\s?그레이|은색'], ['gray', '회색|그레이|쥐색|멜란지'], ['choco', '초코(?:색|렛색?)?|초콜릿색?|고동색|진\\s?갈색|다크\\s?브라운'], ['mocha', '모카(?:색)?|연\\s?갈색|커피색'], ['brown', '갈색|브라운|밤색'], ['camel', '카멜(?:색)?|낙타색|탄색'], ['beige', '베이지색?|모래색'], ['oat', '오트밀(?:색)?|오트'], ['cream', '아이보리(?:색)?|크림색?|상아색'], ['white', '흰색?|하얀색?|하양|화이트|백색'], ['black', '검정색?|검은색?|까만색?|까망|블랙|흑색'], ['navy', '네이비(?:색)?|남색|곤색'], ['cobalt', '코발트(?:\\s?블루)?|진\\s?파란?랑?색?|로얄\\s?블루|쨍한\\s?파란?랑?색?'], ['blue', '파란색?|파랑색?|블루|청색'], ['mint', '민트색?|옥색'], ['teal', '청록색?|틸'], ['emerald', '에메랄드(?:색)?'], ['sage', '세이지(?:색|\\s?그린)?|쑥색'], ['olive', '올리브(?:색|\\s?그린)?'], ['khaki', '카키색?|국방색'], ['forest', '진\\s?초록색?|진\\s?녹색|다크\\s?그린|딥\\s?그린|포레스트(?:\\s?그린)?'], ['green', '초록색?|녹색|그린']].map(([c, re]) => ['c', re, c]),
  ...[['vstripe', '(?:세로\\s?(?:줄|스트라이프))\\s?(?:무늬|패턴)?'], ['vstripe', '(?:핀\\s?스트라이프)\\s?(?:무늬|패턴)?'], ['stripe', '(?:(?:가로\\s?)?(?:줄(?=\\s?(?:무늬|패턴))|스트라이프)|단가라|보더)\\s?(?:무늬|패턴)?'], ['check', '(?:체크|격자|타탄|깅엄|글렌)\\s?(?:무늬|패턴)?'], ['cable', '(?:꽈배기|케이블)\\s?(?:무늬|패턴)?'], ['plain', '민무늬|무지(?!개)'], ['nordic', '(?:노르딕|페어\\s?아일|눈꽃|눈송이|북유럽|크리스마스)\\s?(?:무늬|패턴)?'], ['dot', '(?:도트|땡땡이|물방울)\\s?(?:무늬|패턴)?'], ['argyle', '(?:아가일|마름모|다이아(?:몬드)?)\\s?(?:무늬|패턴)?'], ['flower', '(?:꽃(?=\\s?(?:무늬|패턴))|플라워|플로럴)\\s?(?:무늬|패턴)?'], ['leopard', '(?:레오파드|호피|표범)\\s?(?:무늬|패턴)?'], ['camo', '(?:카모(?:플라쥬|플라주)?|밀리터리|군복)\\s?(?:무늬|패턴)?'], ['some', '무늬|패턴']].map(([p, re]) => ['p', re, p]),
  ['c', '#[0-9a-fA-F]{6}(?![0-9a-fA-F])', '#'], ['len', '롱|긴|길게|길이감', 'long'], ['len', '숏|짧은|짧게', 'short'],
  ['off', '벗겨|벗기|벗어|벗고|벗자|빼\\s?(?=$|[줘고자버\\s])|빼줘|없애|없이|제거', 1], ['all', '둘\\s?다|둘이|두\\s?사람|다\\s?같이|모두|커플(?:룩|로|티)?|우리', 1], ['ev', '매일|날마다|모든\\s?날|전체\\s?날|전\\s?일정|여행\\s?내내', 1],
  ['clr', '초기화|비워|다\\s?벗|전부\\s?벗|싹\\s?벗', 1], ['prev', '(?:전날|어제)(?:\\s?옷|\\s?코디)?(?:이?랑|과|와)?\\s?(?:그대로|똑같이|같게|같이|처럼)', 1], ['undo', '되돌려|되돌리|취소|방금\\s?거\\s?말고', 1], ['sep', '[,.!\\n/]|그리고|하고', 1]
].map(([k, re, v]) => [k, new RegExp(re, 'y'), v]);
const LEN = { shortpad: 'longpad', shortcoat: 'coat', shortfleece: 'longfleece' };
const setLen = (st, l) => { for (const a in LEN) if (st === a || st === LEN[a]) return l === 'long' ? LEN[a] : a; return st; };
const ORD = [['첫\\s?째?\\s?날', 1], ['둘째\\s?날', 2], ['셋째\\s?날', 3], ['넷째\\s?날', 4], ['다섯째\\s?날', 5], ['여섯째\\s?날', 6], ['일곱째\\s?날', 7]].map(([r, n]) => [new RegExp(r, 'y'), n]);
/* ctx: { people, nd, dates: ['2.25', …], closet } → { acts, flags… } */
function say(text, ctx) {
  const T = String(text || '').normalize('NFC').slice(0, 300), toks = []; let i = 0;
  const at = (re) => { re.lastIndex = i; const m = re.exec(T); return m && m[0] ? m[0] : ''; };
  const names = ctx.people.filter(Boolean), cl = (ctx.closet || []).filter((x) => x.name && x.name.length > 1);
  while (i < T.length) {
    let best = null; const put = (k, w, v) => { if (w && (!best || w.trim().length > best.w.trim().length)) best = { k, w, v }; };
    for (const n of names) if (n.length > 1 && T.startsWith(n, i)) put('who', n, n);
    for (const x of cl) if (T.startsWith(x.name, i)) put('cl', x.name, x);
    let m = at(/(?:day|데이)\s?(\d{1,2})/iy) || at(/\d{1,2}\s?일\s?(?:차|째)/y); if (m) put('day', m, +m.match(/\d+/)[0]);
    if (i === 0 || !/\d/.test(T[i - 1])) { m = at(/\d{1,2}\s?(?:월\s?|[./])\d{1,2}일?/y); if (m) { const q = m.match(/\d+/g).map(Number), d = ctx.dates.indexOf(q[0] + '.' + q[1]); put('day', m, d + 1 || -1); } }
    for (const [re, n] of ORD) put('day', at(re), n); put('day', at(/마지막\s?날/y), ctx.nd);
    for (const [k, re, v] of SAY) put(k, at(re), v);
    if (best && best.v === '#') best = { ...best, v: best.w.toLowerCase() };
    if (best) { toks.push(best); i += best.w.length; } else i++;
  }
  const r = { acts: [], colors: [], pats: [] }; let who = [], days = [], wOpen = true, dOpen = true, cs = [], pt = null, ln = null, pc = null, last = null, group = [];
  // pc = 무늬 바로 앞에 말한 색 ("하늘색 노르딕 무늬가 있는 흰 니트"의 하늘색)
  const flush = () => { if (last && pc) { if (last.c) last.c2 = pc; else if (cs.length) { last.c = cs.shift(); last.c2 = pc; } else last.c = pc; pc = null; } if (last && cs.length && !last.c) { last.c = cs[0]; if (cs[1]) last.c2 = cs[1]; cs = []; } if (last && pt && !last.pat) { last.pat = pt; pt = null; } if (last && ln && last.slot === 'outer') { last.s = setLen(last.s, ln); if (!last.s) last.len = ln; ln = null; } };
  toks.forEach((t, n) => {
    const nx = toks[n + 1];
    if (t.k === 'who') { if (!wOpen) { flush(); who = []; last = null; group = []; } who = who.concat(t.v); wOpen = true; }
    else if (t.k === 'all') { who = names.slice(); wOpen = true; }
    else if (t.k === 'day') { if (!dOpen) { flush(); days = []; last = null; group = []; } days = days.concat(t.v); dOpen = true; }
    else if (t.k === 'ev') { days = Array.from({ length: ctx.nd }, (_, q) => q + 1); dOpen = true; }
    else if (t.k === 'c') cs.push(t.v);
    else if (t.k === 'p') { if (!(t.v === 'some' && pt)) pt = t.v; if (cs.length === 1 && t.v !== 'plain') pc = cs.pop(); }
    else if (t.k === 'len') ln = t.v;
    else if (t.k === 'g' || t.k === 'cl') {
      const a = t.k === 'cl' ? { slot: t.v.slot, i: t.v.id } : { slot: t.v.slot, s: t.v.s, near: t.v.near ? t.w.trim() : '' };
      // "비니 빨간색, 코트 검정" 처럼 색이 뒤에 오면 앞 옷에 붙여요
      if (cs.length) { a.c = cs[0]; if (pc) a.c2 = pc; else if (cs[1]) a.c2 = cs[1]; cs = []; pc = null; } else if (pc) { a.c = pc; pc = null; } if (pt) { a.pat = pt; pt = null; }
      if (ln) { if (a.slot === 'outer') { a.s = setLen(a.s, ln); if (!a.s) a.len = ln; } ln = null; }
      a.who = who.slice(); a.days = days.slice(); wOpen = dOpen = false;
      if (last && last.slot === a.slot && !last.done) { if (!a.c) { a.c = last.c; a.c2 = last.c2; } if (!a.pat) a.pat = last.pat; r.acts.splice(r.acts.indexOf(last), 1); group = group.filter((x) => x !== last); }
      r.acts.push(a); group.push(a); last = a;
    }
    else if (t.k === 'off') { group.forEach((a) => { a.off = 1; a.done = 1; }); group = []; if (last) last.done = 1; r.off = 1; }
    else if (t.k === 'sep') { flush(); if (last) last.done = 1; if (nx && nx.k !== 'off') last = cs.length ? last : null; }
    else r[t.k] = 1;
  });
  flush(); r.colors = pc ? [pc, ...cs] : cs; r.pats = pt ? [pt] : []; r.len = ln; r.who = [...new Set(who)]; r.days = [...new Set(days)];
  return r;
}
return { say, setLen, PAL, SLOTS, STY, styName, okHex, dk, lt, svg, analyze, colorName };
})();
