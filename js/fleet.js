// 雙方裝備庫：每一款機艦各有自己的外形、陣營與武器，任務只用代號取用。
import * as THREE from 'three';
import { M, at, box, cyl, ball, cone, prim, merge, loft, wing, missileGeo, burner, buildCarrier } from './aircraft.js';

const cache = {}, G = (k, f) => cache[k] ||= f();
const put = (geo, mat, p) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; p.add(m); return m; };
const two = f => [1, -1].flatMap(f);
// 上窄下寬的艦橋方塊（kx、kz 為頂面縮放）
const tap = (w, h, d, kx, kz, c, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * kx); p.setZ(i, p.getZ(i) * kz); } g.computeVertexNormals(); return prim(g, c, at(x, y + h / 2, z)); };
function num(t, h, c = '#f2f4f4') { const m = cache['n' + t + c] ||= (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d'); g.font = '700 118px "Barlow Condensed",Arial Narrow,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(20,26,32,.85)'; g.fillText(t, 134, 72); g.fillStyle = c; g.fillText(t, 128, 67); const x = new THREE.CanvasTexture(cv); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: x, transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, depthWrite: false }); })(); return new THREE.Mesh(new THREE.PlaneGeometry(h * 2, h), m); }
const sideNum = (r, t, h, x, y, z, tilt = 0, c) => two(s => { const p = num(t, h, c); p.position.set(x * s, y, z); p.rotation.order = 'YXZ'; p.rotation.set(0, s * (Math.PI / 2 + tilt), 0); r.add(p); return []; });
export const disc = (r, c = '#1d2022', o = .28) => new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: 2, depthWrite: false }));

/* ---------- 戰機 ---------- */
// F-35：單發、雙外傾垂尾，武器在彈艙內。C 型翼面較大，B 型背部有升力風扇艙蓋
// 摺翼：把機翼在 x 處切成內外兩段，外段以摺線為原點
const cut = (q, x) => { const i = q.findIndex(a => a.x > x), a = q[i - 1], b = q[i], k = (x - a.x) / (b.x - a.x), m = Object.fromEntries(['x', 'y', 'le', 'te', 'th'].map(n => [n, a[n] + (b[n] - a[n]) * k])); return [[...q.slice(0, i), m], [m, ...q.slice(i)].map(p => ({ ...p, x: p.x - x, y: p.y - m.y })), m.y]; };
export function f35(v, pl) {
  const g = G('f35' + v + (pl ? 'p' : ''), () => {
    const L = 15.6, b = '#6a727a', d = '#545c64', w = v === 'C' ? 6.55 : 5.35, t = v === 'C' ? 1.16 : 1, W1 = [{ x: .95, y: 0, le: 5.9, te: 12.4, th: .34 }, { x: w, y: -.05, le: 5.9 + (w - .95) * .72, te: 12.4 - (w - .95) * .22, th: .07 }], [W0, WO, fy] = cut(W1, 4.3);
    const q = [loft([[0, .02, .02, .02, -.1, 2, d], [1.2, .36, .34, .34, -.08, 2, d], [3, .68, .62, .6, 0, 2, b], [5, .9, v === 'B' ? 1.12 : .88, .82, .05, 2.2], [8, 1.12, v === 'B' ? 1.02 : .86, .98, 0, 2.6], [12, .98, .75, .82, 0, 2.2], [14.4, .66, .64, .64, 0, 2, d]], L, { color: b, seg: 40, sub: 6 })];
    if (v === 'B') q.push(box(1.25, .06, 1.5, d, at(0, 1.15, 5.7 - L / 2)));
    for (const s of [1, -1]) q.push(loft([[4.5, .4, .5, .55, -.2, 4], [8, .55, .5, .6, -.15, 3], [12, .32, .3, .3, -.1, 2]], L, { x: 1.02 * s, color: b, seg: 28, sub: 4 }), box(.55, .8, .06, '#0b0d0f', at(1.05 * s, -.2, 4.46 - L / 2)),
      wing(pl ? W0 : W1, L, s, b, pl ? b : d), wing([{ x: .8, y: 0, le: 11.9, te: 14.8, th: .16 }, { x: 3.2 * t, y: -.05, le: 13.9, te: 15.3, th: .05 }], L, s, d), wing([{ x: .95, y: .4, le: 10.7, te: 13.9, th: .2 }, { x: 1.95, y: 2.75, le: 13, te: 14.3, th: .06 }], L, s, d));
    return { fx: 4.3, fy, o: pl && [1, -1].map(s => wing(WO, L, s, b, d)), h: merge(q), c: loft([[2.5, .1, .05, .1, .42, 2], [3.5, .4, .46, .2, .5, 2], [4.7, .47, .52, .2, .58, 2], [5.9, .1, .1, .1, .9, 2]], L, { seg: 28, sub: 6, crease: 2 }) };
  });
  const r = new THREE.Group(); put(g.h, M.foe, r); r.add(new THREE.Mesh(g.c, M.glass), burner(0, 0, 7.1, .62, 5)); r.g = g; return r;
}
// F/A-18E：雙發、大邊條、外傾雙垂尾位於平尾前方，翼尖 AIM-9X、翼下 AIM-120
export function fa18(pl) {
  const g = G(pl ? 'fa18p' : 'fa18', () => {
    const L = 18.4, b = '#8d969d', d = '#747e86', W1 = [{ x: 1.5, y: .2, le: 8.7, te: 13.3, th: .28 }, { x: 6.65, y: .1, le: 11, te: 13, th: .09 }], [W0, WO, fy] = cut(W1, 4.7), tip = s => missileGeo(2.9, .07).applyMatrix4(at((pl ? 2.05 : 6.75) * s, pl ? -.02 : .1, 2.6)), q = [loft([[0, .02, .02, .02, -.2, 2, d], [1, .3, .28, .3, -.18, 2, d], [3, .58, .6, .6, -.05, 2], [5.4, .72, .92, .72, .08, 2.1], [8.5, .85, .85, .72, .1, 2.2], [12, 1, .6, .6, .1, 2.4], [16, .8, .4, .45, .08, 2.4]], L, { color: b, seg: 40, sub: 6 })];
    for (const s of [1, -1]) q.push(loft([[8.1, .5, .62, .62, -.55, 6], [10, .62, .62, .62, -.42, 4], [13.5, .66, .6, .6, -.12, 2.4], [16.9, .52, .52, .52, 0, 2, d]], L, { x: 1.05 * s, color: b, seg: 28, sub: 4 }), box(.86, 1.05, .06, '#0a0c0e', at(1.05 * s, -.55, 8.06 - L / 2)),
      wing([{ x: .5, y: .3, le: 4.6, te: 13.5, th: .22 }, { x: 1.15, y: .26, le: 5.6, te: 13.5, th: .22 }, { x: 1.85, y: .22, le: 8.4, te: 13.4, th: .24 }], L, s, b), wing(pl ? W0 : W1, L, s, b, pl ? b : d),
      wing([{ x: 1.15, y: .35, le: 12.2, te: 15.2, th: .2 }, { x: 2.35, y: 3.25, le: 14.6, te: 16.1, th: .07 }], L, s, d), wing([{ x: 1.3, y: 0, le: 15, te: 17.8, th: .16 }, { x: 3.65, y: -.05, le: 17, te: 18.3, th: .05 }], L, s, d),
      ...(pl ? [] : [tip(s)]), box(.1, .4, 1.3, d, at(3.4 * s, -.12, 2)), missileGeo(3.6, .09).applyMatrix4(at(3.4 * s, -.42, 1.8)));
    return { fx: 4.7, fy, o: pl && [1, -1].map(s => merge([wing(WO, L, s, b, d), tip(s)])), h: merge(q), c: loft([[3, .1, .06, .1, .5, 2], [4, .4, .5, .2, .56, 2], [5.2, .46, .56, .2, .7, 2], [6.8, .12, .12, .1, .98, 2]], L, { seg: 28, sub: 6, crease: 2 }) };
  });
  const r = new THREE.Group(); put(g.h, M.foe, r); r.add(new THREE.Mesh(g.c, M.glass), burner(1.05, 0, 7.9, .46, 5), burner(-1.05, 0, 7.9, .46, 5)); r.g = g; return r;
}
// F-16V：單發、機腹進氣、單垂尾、切角三角翼
export function f16() {
  const g = G('f16', () => {
    const L = 15, b = '#7f8a92', d = '#5f6a73', q = [loft([[0, .02, .02, .02, -.05, 2, d], [1.2, .32, .3, .3, -.03, 2, d], [3.2, .52, .55, .5, .05, 2], [5.2, .62, .85, .6, .1, 2.1], [9, .82, .72, .72, .05, 2.2], [12.4, .66, .62, .62, 0, 2], [14.2, .5, .5, .5, 0, 2, d]], L, { color: b, seg: 40, sub: 6 }),
      loft([[4.3, .48, .3, .38, -.85, 3], [6, .52, .4, .42, -.78, 2.6], [9.5, .5, .4, .35, -.5, 2.2], [11.5, .2, .2, .2, -.3, 2]], L, { color: b, seg: 28, sub: 4 }), box(.82, .5, .06, '#090b0d', at(0, -.88, 4.27 - L / 2)),
      wing([{ x: 0, y: .55, le: 9.6, te: 13.9, th: .24 }, { x: .02, y: 1.1, le: 10.7, te: 13.8, th: .2 }, { x: .03, y: 3.35, le: 12.9, te: 14.5, th: .07 }], L, 1, b, d)];
    for (const s of [1, -1]) q.push(wing([{ x: .4, y: .1, le: 4.4, te: 11.4, th: .16 }, { x: 1.05, y: .08, le: 6.6, te: 11.4, th: .2 }], L, s, b), wing([{ x: .9, y: .06, le: 6.8, te: 11.35, th: .26 }, { x: 4.65, y: .02, le: 10.2, te: 11.25, th: .07 }], L, s, b, d), wing([{ x: .65, y: 0, le: 11.8, te: 14.4, th: .14 }, { x: 2.75, y: -.08, le: 13.4, te: 14.5, th: .05 }], L, s, d), wing([{ x: .4, y: -.45, le: 11.6, te: 12.8, th: .06 }, { x: .75, y: -1.25, le: 12, te: 12.8, th: .04 }], L, s, d),
      missileGeo(3.3, .085).applyMatrix4(at(4.78 * s, .02, 3)), box(.08, .35, 1.2, d, at(2.9 * s, -.15, 2.3)), missileGeo(2.9, .07).applyMatrix4(at(2.9 * s, -.4, 2.2)));
    return { h: merge(q), c: loft([[2.5, .1, .06, .1, .42, 2], [3.5, .38, .55, .2, .5, 2], [4.7, .42, .62, .2, .62, 2], [6, .14, .14, .1, .92, 2]], L, { seg: 28, sub: 6, crease: 2 }) };
  });
  const r = new THREE.Group(); put(g.h, M.foe, r); r.add(new THREE.Mesh(g.c, M.glass), burner(0, 0, 6.9, .5, 5)); return r;
}

/* ---------- 支援機 ---------- */
// E-2D／E-2K／空警-600：上單翼雙渦槳、背負圓盤雷達、四垂尾
function awacs(cn) {
  const g = G('aw' + cn, () => {
    const L = 17.7, b = cn ? '#b4bcc0' : '#9da6ab', d = cn ? '#98a2a7' : '#838d93', q = [loft([[0, .1, .1, .1, -.1, 2, d], [1, .75, .7, .7, -.05, 2], [2.6, 1.05, 1.2, 1.05, 0, 2.1], [10, 1.05, 1.15, 1.05, 0, 2.1], [15, .6, .75, .5, .25, 2], [17.7, .2, .25, .2, .45, 2, d]], L, { color: b, seg: 20, sub: 3 }),
      cyl(3.65, 3.65, .42, b, at(0, 3.05, 1.6), 40), cyl(2.4, 3.65, .2, b, at(0, 3.36, 1.6), 40), cyl(3.65, 2.4, .2, b, at(0, 2.74, 1.6), 40), box(.3, 1.7, 2, d, at(0, 1.95, 1.6)), box(1.5, .5, .06, '#11181d', at(0, .8, 1.75 - L / 2, -.7))];
    for (const s of [1, -1]) { q.push(wing([{ x: .5, y: 1.05, le: 5.6, te: 9.4, th: .5 }, { x: 4, y: 1.1, le: 5.8, te: 9.2, th: .42 }, { x: 12.2, y: 1.35, le: 6.9, te: 8.6, th: .16 }], L, s, b, d), loft([[3.3, .4, .4, .4, .75, 2, d], [4.2, .58, .6, .62, .75, 2], [8.6, .5, .5, .55, .75, 2], [10.4, .15, .15, .15, .85, 2, d]], L, { x: 3.3 * s, color: b, seg: 14, sub: 2 }), cone(.32, .8, d, at(3.3 * s, .75, 3 - L / 2, -Math.PI / 2)),
      wing([{ x: .2, y: .5, le: 15.2, te: 17.3, th: .2 }, { x: 4, y: 1.15, le: 15.6, te: 17.2, th: .12 }], L, s, b), wing([{ x: 4, y: 0, le: 15.6, te: 17.5, th: .12 }, { x: 4.02, y: 2.9, le: 15.9, te: 17.4, th: .08 }], L, s, d), wing([{ x: 1.7, y: .75, le: 15.7, te: 17.4, th: .1 }, { x: 1.72, y: 2.8, le: 16, te: 17.3, th: .07 }], L, s, d)); }
    return merge(q);
  });
  const r = new THREE.Group(); put(g, M.foe, r); for (const s of [1, -1]) { const p = disc(2.05); p.position.set(3.3 * s, .75, 3.1 - 8.85); r.add(p); } return r;
}
// 轟-6K：雙發埋於翼根、中單後掠翼、低平尾，翼下掛空射彈道飛彈
function h6k() {
  const g = G('h6', () => {
    const L = 35, b = '#a3abb0', d = '#868f95', q = [loft([[0, .1, .1, .1, -.5, 2, '#4d5459'], [1.4, .95, .9, .9, -.35, 2, '#5a6166'], [3.2, 1.35, 1.5, 1.35, 0, 2], [10, 1.45, 1.5, 1.45, 0, 2], [24, 1.35, 1.4, 1.3, .05, 2], [31, .8, .95, .7, .45, 2], [35, .25, .35, .25, .8, 2, d]], L, { color: b, seg: 24, sub: 3 }), wing([{ x: 0, y: 1, le: 25.5, te: 33.6, th: .6 }, { x: .02, y: 6.6, le: 31.2, te: 35, th: .22 }], L, 1, b, d), box(2.1, .55, .08, '#11181d', at(0, 1.05, 3.4 - L / 2, -.65))];
    for (const s of [1, -1]) { q.push(loft([[8.6, .85, .95, .95, .05, 3], [11, 1.05, 1.05, 1.1, 0, 2.6], [17, 1, .95, 1, 0, 2.2], [21.6, .7, .7, .7, 0, 2, d]], L, { x: 2.05 * s, color: b, seg: 18, sub: 2 }), box(1.2, 1.35, .06, '#0a0c0e', at(2.1 * s, .05, 8.55 - L / 2)), wing([{ x: 1.4, y: .15, le: 11.5, te: 20.5, th: .95 }, { x: 7, y: 0, le: 15.7, te: 20.7, th: .5 }, { x: 16.5, y: -.4, le: 22.6, te: 25.2, th: .18 }], L, s, b, d), wing([{ x: .5, y: .9, le: 29.6, te: 33.6, th: .3 }, { x: 5.9, y: 1.1, le: 33, te: 35.2, th: .1 }], L, s, d), loft([[18, .1, .1, .1, -.3, 2], [19.2, .5, .5, .6, -.35, 2], [23, .45, .4, .5, -.35, 2], [25, .08, .08, .08, -.3, 2]], L, { x: 6.6 * s, color: d, seg: 12, sub: 2 }),
      box(.2, .7, 2.6, d, at(9.4 * s, -.55, 3.2)), missileGeo(7.6, .4, '#e6e8e8').applyMatrix4(at(9.4 * s, -1.35, 2.6))); }
    return merge(q);
  });
  const r = new THREE.Group(); put(g, M.ship, r); return r;
}
// 無偵-7：前後翼相連的菱形聯翼
function wz7() {
  const g = G('wz7', () => { const L = 14.3, b = '#aeb6ba', d = '#8f999f', q = [loft([[0, .2, .2, .2, 0, 2, d], [1, .6, .75, .55, .05, 2], [3.5, .62, .7, .6, 0, 2], [10, .55, .6, .55, 0, 2], [14, .35, .35, .35, .1, 2, d]], L, { color: b, seg: 18, sub: 3 }), loft([[8, .4, .35, .1, .75, 3], [10, .5, .45, .2, .7, 2.2], [13.6, .35, .3, .3, .5, 2, d]], L, { color: b, seg: 14, sub: 2 }), box(.6, .4, .05, '#0b0d0f', at(0, .9, 7.98 - L / 2))]; for (const s of [1, -1]) q.push(wing([{ x: .4, y: -.15, le: 4, te: 6.4, th: .28 }, { x: 8.2, y: .3, le: 9.2, te: 10.7, th: .16 }, { x: 12.3, y: .5, le: 11.6, te: 12.6, th: .07 }], L, s, b, d), wing([{ x: .5, y: 2.6, le: 12.6, te: 14.3, th: .16 }, { x: 8.2, y: .42, le: 9.7, te: 10.9, th: .12 }], L, s, b), wing([{ x: .3, y: .4, le: 11.6, te: 14, th: .16 }, { x: .55, y: 2.65, le: 12.6, te: 14.4, th: .1 }], L, s, d)); return merge(q); });
  const r = new THREE.Group(); put(g, M.foe, r); return r;
}
// 攻擊-11：無尾飛翼
function gj11() {
  const g = G('gj11', () => { const L = 12, b = '#7e878d', d = '#666f75', q = [loft([[0, .04, .03, .03, 0, 2], [2, .9, .45, .35, 0, 2], [5, 1.5, .85, .5, 0, 2], [8.5, 1.3, .6, .4, 0, 2], [11, .6, .18, .15, 0, 2, d]], L, { color: b, seg: 22, sub: 3 }), box(1.1, .35, .06, '#0a0c0e', at(0, .72, 3.6 - L / 2, -.5))]; for (const s of [1, -1]) q.push(wing([{ x: 0, y: 0, le: .2, te: 11.4, th: .6 }, { x: 2.6, y: 0, le: 3.9, te: 9, th: .42 }, { x: 6.2, y: 0, le: 9.2, te: 11.4, th: .12 }, { x: 7, y: 0, le: 10.6, te: 11, th: .04 }], L, s, b, d)); return merge(q); });
  const r = new THREE.Group(); put(g, M.foe, r); return r;
}
// MH-60R：四葉主旋翼、右側尾旋翼、機腹搜索雷達、後三點起落架
function mh60() {
  const g = G('mh60', () => { const L = 16, c = '#7f898f', d = '#626c72'; return { h: merge([loft([[0, .3, .3, .3, -.5, 2.6, d], [1.2, .95, .7, .8, -.3, 2.8], [3, 1.15, 1.2, 1.05, 0, 3.4], [8, 1.15, 1.2, 1.05, 0, 3.4], [9.8, .6, .6, .6, .35, 2.4], [14.4, .3, .35, .3, .55, 2]], L, { color: c, seg: 18, sub: 2 }), loft([[3.6, .8, .3, .3, 1.4, 3], [5, 1, .55, .3, 1.4, 3], [8.4, .7, .35, .3, 1.3, 2.4]], L, { color: d, seg: 14, sub: 2 }), wing([{ x: 0, y: .4, le: 13.2, te: 14.9, th: .3 }, { x: .02, y: 3, le: 14.9, te: 16, th: .2 }], L, 1, c), box(4.4, .12, 1.1, d, at(0, .55, 14.9 - L / 2)), cyl(.18, .22, .9, d, at(0, 2.15, 5.6 - L / 2)), cyl(.75, .75, .35, '#cfd4d6', at(0, -1.15, 3 - L / 2), 20), cyl(.2, .2, .2, '#111', at(0, -1.1, 13.4 - L / 2, 0, 0, Math.PI / 2)), ...two(s => [cyl(.33, .33, .3, '#111', at(1.35 * s, -1.45, 3.1 - L / 2, 0, 0, Math.PI / 2)), box(.12, .8, .12, d, at(1.25 * s, -.95, 3.1 - L / 2)), cyl(.16, .16, 2.7, '#8f999e', at(1.75 * s, -.35, 5.6 - L / 2, Math.PI / 2), 10), box(.9, .12, .7, d, at(1.45 * s, -.05, 5.6 - L / 2))])]), g: loft([[.7, .45, .1, .1, .1, 2.4], [1.7, .92, .5, .2, .35, 2.6], [2.9, 1, .4, .2, .75, 2.8], [3.4, .6, .1, .1, 1, 2.4]], L, { seg: 14, sub: 2, crease: 2 }), r: merge([0, 1, 2, 3].map(i => box(7.9, .05, .5, '#1b1d1e', at(Math.cos(i * Math.PI / 2) * 4, 0, -Math.sin(i * Math.PI / 2) * 4, 0, i * Math.PI / 2)))) }; });
  const r = new THREE.Group(); put(g.h, M.foe, r); r.add(new THREE.Mesh(g.g, M.glass)); r.rotor = put(g.r, M.plain, r); r.rotor.position.set(0, 2.62, -2.4); const t = disc(1.6); t.rotation.y = Math.PI / 2; t.position.set(.45, 2.9, 7.4); r.add(t); return r;
}

/* ---------- 艦艇 ---------- */
const hull = (L, B, c, fw = 1) => { const k = L / 156, b = B / 17.6; return loft([[0, .3 * b, 4, 2, 6.6, 3], [12 * k, 3.6 * b, 3, 7, 6, 2.6], [35 * k, 7.6 * b, 1.6 * fw, 8, 5.8, 3], [80 * k, 8.8 * b, .9 * fw, 8, 5.6, 4], [130 * k, 8.4 * b, .6 * fw, 8, 5.4, 4], [L, 7.4 * b, .6 * fw, 7, 5.4, 5]], L, { color: c, seg: 24, sub: 3 }); };
const vls = (q, n, w, x, y, z) => { q.push(box(w * 1.25 + .8, .5, n * 1.25 + .8, '#59626a', at(x, y, z))); for (let i = 0; i < w; i++) for (let j = 0; j < n; j++) q.push(box(.95, .12, .95, '#2b3238', at(x + (i - (w - 1) / 2) * 1.25, y + .28, z + (j - (n - 1) / 2) * 1.25))); };
const gun = (q, y, z, c, l = 8, w = 4) => q.push(tap(w, 3, w * 1.4, .6, .7, c, 0, y, z), cyl(.2, .28, l, '#59626a', at(0, y + 1.9, z - w * .6 - l / 2 + .6, Math.PI / 2 + .1), 8));
const ciws = (q, x, y, z) => q.push(cyl(.8, 1, 1.6, '#d3d8da', at(x, y + .8, z), 12), ball(.8, '#eceeee', at(x, y + 2.4, z)), cyl(.12, .12, 2.2, '#333a40', at(x, y + 1.6, z - 1.4, Math.PI / 2), 6));
const pad = (q, L, w, y = 6.2) => q.push(box(w, .25, 24, '#474e54', at(0, y, L / 2 - 14)), cyl(4, 4, .06, '#d9dddd', at(0, y + .16, L / 2 - 14), 28), cyl(3.6, 3.6, .08, '#474e54', at(0, y + .17, L / 2 - 14), 28));
// 055：綜合射控桅杆、封閉上層建築、前 64 後 48 垂發、130 公厘艦砲
function s055() { return G('055', () => { const L = 180, c = '#a3acb2', d = '#848e95', q = [hull(L, 20, c, 1.15)]; gun(q, 7.2, -62, d, 9, 4.4); vls(q, 8, 8, 0, 7.6, -46); q.push(tap(18, 9, 26, .8, .82, c, 0, 6.5, -24), tap(14, 5.5, 17, .84, .86, c, 0, 15.5, -24), box(12.6, 1.2, .4, '#10171d', at(0, 18.6, -31.6)), tap(9, 13, 9.5, .5, .5, c, 0, 21, -22), cyl(.25, .5, 7, d, at(0, 37, -22), 6), tap(17, 7, 30, .86, .94, c, 0, 6.5, 6), tap(9, 7.5, 13, .72, .78, c, 0, 13.5, 4), box(5.5, .8, 8, '#23292e', at(0, 21.2, 4)), tap(17.5, 7, 28, .88, .95, c, 0, 6.5, 47), box(6.2, 5.4, .3, '#59636a', at(4, 9.6, 61)), box(6.2, 5.4, .3, '#59636a', at(-4, 9.6, 61)), tap(5, 5, 6, .7, .7, d, 0, 13.5, 30)); vls(q, 6, 8, 0, 13.9, 42); for (const s of [1, -1]) q.push(box(.3, 4.6, 4.6, '#6d777e', at(8 * s, 17.8, -19, 0, 0, .2 * s)), box(3.8, 3.8, .3, '#6d777e', at(4 * s, 14, -36.2, -.25))); ciws(q, 0, 12, -36.5); q.push(box(5, 3, 5, d, at(0, 15.2, 55))); pad(q, L, 15); return merge(q); }); }
// 052D：四面相控陣、前後各 32 垂發
function s052() { return G('052', () => { const L = 157, c = '#a3acb2', d = '#848e95', q = [hull(L, 17, c)]; gun(q, 7, -54, d, 8.5, 4); vls(q, 4, 8, 0, 7.4, -41); q.push(tap(15.5, 8, 22, .82, .84, c, 0, 6.3, -23), tap(12, 5, 13, .84, .84, c, 0, 14.3, -23), box(10.6, 1.1, .4, '#10171d', at(0, 17, -28.9)), tap(5, 13, 5.5, .3, .35, d, 0, 19.3, -19), ball(1.8, '#dfe3e4', at(0, 21, -25)), tap(9, 8, 14, .74, .8, c, 0, 6.3, 3), box(5, .8, 8, '#23292e', at(0, 14.6, 3)), tap(14.5, 6.5, 24, .88, .94, c, 0, 6.3, 36), box(8, 3, .3, d, at(0, 18, 25)), cyl(.3, .4, 5, d, at(0, 15, 25))); vls(q, 4, 8, 0, 13.1, 32); for (const s of [1, -1]) q.push(box(.3, 4.4, 4.4, '#6d777e', at(7 * s, 11.6, -15, 0, .4 * s, .16 * s)), box(4.2, 4.2, .3, '#6d777e', at(4.4 * s, 11.4, -33.6, -.2, -.4 * s))); ciws(q, 0, 7.4, -34.4); pad(q, L, 14); return merge(q); }); }
// 伯克級 Flight IIA：後傾三腳桅、前後兩組煙囪、SPY-1 八角陣面
function burke() { return G('ddg', () => { const L = 155, c = '#8b959c', d = '#6f7a82', q = [hull(L, 20, c)]; gun(q, 7, -56, d, 9, 3.8); vls(q, 4, 8, 0, 7.4, -43); q.push(tap(17, 11, 24, .74, .8, c, 0, 6.3, -23), box(12.4, 1.2, .5, '#10171d', at(0, 15.8, -33.2)), tap(9, 3.5, 10, .85, .85, c, 0, 17.3, -21), box(16, 5, 40, c, at(0, 8.3, 10))); for (const z of [-3, 21]) { q.push(tap(8, 8.5, 9.5, .72, .72, c, 0, 10.8, z)); for (const s of [1, -1]) q.push(cyl(.8, .9, 2.6, '#20262b', at(1.7 * s, 20, z), 10)); } q.push(cyl(.3, .6, 21, d, at(0, 28, -13, .28), 8), cyl(.2, .3, 15, d, at(2.4, 25, -13, .1, 0, .16), 6), cyl(.2, .3, 15, d, at(-2.4, 25, -13, .1, 0, -.16), 6), box(10, .4, .5, d, at(0, 29, -12.6)), box(6.5, .4, .5, d, at(0, 33.5, -11.4)), tap(16, 7, 20, .92, .95, c, 0, 6.3, 40), box(5, 4.8, .3, '#525c64', at(4.4, 9, 50.2)), box(5, 4.8, .3, '#525c64', at(-4.4, 9, 50.2))); vls(q, 8, 8, 0, 13.6, 36); for (const s of [1, -1]) q.push(cyl(2.1, 2.1, .3, '#b9c1c6', at(5.2 * s, 12, -32.6, Math.PI / 2 - .2, 0, .55 * s), 8), cyl(2.1, 2.1, .3, '#b9c1c6', at(7.1 * s, 12, -13.8, Math.PI / 2 + .1, 0, 1.05 * s), 8)); ciws(q, 0, 13.4, 29); pad(q, L, 15); return merge(q); }); }
// 摩耶級：高大方正的艦橋、兩座直立大煙囪
function maya() { return G('maya', () => { const L = 170, c = '#7e8990', d = '#66717a', q = [hull(L, 21, c)]; gun(q, 7.2, -62, d, 9, 3.8); vls(q, 8, 8, 0, 7.6, -46); q.push(tap(18, 15, 26, .78, .84, c, 0, 6.3, -24), box(13.4, 1.4, .5, '#10171d', at(0, 19.4, -35.2)), tap(10, 4, 12, .85, .85, c, 0, 21.3, -22), tap(5.5, 16, 6, .3, .35, d, 0, 24, -14), box(11, .4, .5, d, at(0, 34, -14)), box(17, 5.5, 44, c, at(0, 8.6, 11)), tap(9.5, 11, 12, .8, .82, c, 0, 11, 0), box(6, .8, 8, '#20262b', at(0, 22.3, 0)), tap(9.5, 10, 12, .8, .82, c, 0, 11, 25), box(6, .8, 8, '#20262b', at(0, 21.3, 25)), tap(17, 8, 22, .92, .95, c, 0, 6.3, 45), box(8, 5.5, .3, '#525c64', at(0, 9.4, 56.2))); vls(q, 4, 8, 0, 14.6, 41); for (const s of [1, -1]) q.push(cyl(2.2, 2.2, .3, '#a9b2b8', at(5.4 * s, 14, -34.6, Math.PI / 2 - .15, 0, .5 * s), 8), box(1.6, 1.6, 6, '#737e86', at(4 * s, 12.6, 12, 0, Math.PI / 2 * s))); ciws(q, 0, 21.4, -31); pad(q, L, 16); return merge(q); }); }
// 沱江級：雙船體穿浪、匿蹤外形、76 公厘砲、艦舯反艦飛彈、艦艉方陣
function tuo() { return G('tuo', () => { const L = 60.4, c = '#6f7b80', d = '#5a666b', q = []; for (const s of [1, -1]) q.push(loft([[0, .15, 2.4, 1, 1.2, 2.4], [10, .9, 2.4, 2.4, 1.2, 2.6], [30, 1.7, 2.6, 2.6, 1.2, 3], [L, 1.8, 2.6, 2.2, 1.2, 4]], L, { x: 5 * s, color: c, seg: 14, sub: 2 })); q.push(loft([[8, .6, .7, .5, 3.6, 2.4], [16, 5.6, 1.2, .8, 3.6, 4], [30, 6.9, 1.3, .9, 3.6, 5], [L, 6.9, 1.2, .9, 3.6, 5]], L, { color: c, seg: 18, sub: 2 }), tap(12.6, 4, 27, .72, .76, c, 0, 4.6, -1), tap(7.6, 3, 9, .78, .7, c, 0, 8.6, -6), box(6, .8, .3, '#0f161b', at(0, 10.4, -9.6, -.25)), tap(3, 7.5, 3.4, .35, .4, d, 0, 11.4, -4), ball(1.1, '#dfe3e4', at(0, 19.6, -4)), box(3.6, .25, .3, d, at(0, 16.4, -4)), box(9, .2, 11, '#444d52', at(0, 4.9, 24))); gun(q, 4.6, -17.5, d, 4.6, 2.4); ciws(q, 0, 7.6, 11); for (const s of [1, -1]) for (let i = 0; i < 4; i++) q.push(box(5.6, .9, .9, '#8f9a9e', at(1.6 * s, 6.4 + (i % 2) * .95, 13.8 + (i >> 1) * 1.1 + (s > 0 ? 0 : 2.4), 0, 0, .22 * s))); return merge(q); }); }
// 海警船：白色船身、藍紅斜條
function ccg() { return G('ccg', () => { const L = 165, c = '#e9ecec', d = '#cfd5d6', q = [hull(L, 20, c, 1.3)]; gun(q, 7.6, -56, d, 5.5, 3.2); q.push(tap(17, 9, 30, .84, .86, c, 0, 6.5, -24), tap(13, 6, 18, .86, .86, c, 0, 15.5, -25), box(12, 1.3, .4, '#10171d', at(0, 18.8, -33.3)), cyl(.4, 1.3, 13, d, at(0, 28, -21), 6), box(8, .4, .5, d, at(0, 30, -21)), ball(1.5, '#fbfbfb', at(0, 24, -28)), box(15.5, 6, 42, c, at(0, 9, 12)), tap(8, 9, 12, .8, .8, '#2f62a8', 0, 12, 10), box(8.2, 1.4, 12.2, '#e9ecec', at(0, 15, 10)), tap(16, 8, 20, .92, .95, c, 0, 6.5, 42), box(8, 5.5, .3, '#9ba4a8', at(0, 9.6, 52.2))); for (const s of [1, -1]) q.push(box(2.4, 2, 9, '#e0662c', at(8 * s, 13, 0))); pad(q, L, 16); return merge(q); }); }
const ship = (geo, L, no, h, x, y, z, tilt, c) => { const r = new THREE.Group(), m = put(geo, M.ship, r); m.castShadow = true; r.L = L; if (no) sideNum(r, no, h, x, y, z, tilt, c); return r; };
function coastGuard(no) { const r = ship(ccg(), 165, no, 3, 9.1, 3.8, -46, .12, '#1d3f78'); for (const s of [1, -1]) for (const [o, w, c] of [[0, 5, '#c8332b'], [6, 9, '#20509a']]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, 8.4), G('cg' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: .7, side: 2, polygonOffset: true, polygonOffsetFactor: -3 }))); p.position.set(9.95 * s, 2.6, -30 + o + w / 2); p.rotation.set(0, s * (Math.PI / 2 + .03), 0); r.add(p); } return r; }
// 能源補給船：球型艙 LNG 船與油輪
function supply(i) { const lng = i % 2 === 0, g = G('sup' + (lng ? 'l' : 'o') + i % 4, () => { const L = lng ? 200 : 190, hc = [['#23415e', '#7a2f28', '#2d5f66', '#33383d'][i % 4]][0], q = [loft([[0, .4, 5, 3, 7, 3], [14, 8, 3, 8, 6, 2.6], [40, 15, 1.4, 8, 5.6, 5], [165, 15, 1.4, 8, 5.6, 6], [L, 12, 1.4, 7, 5.6, 5]], L, { color: hc, seg: 20, sub: 2 }), box(24, 20, 14, '#e4e5df', at(0, 17, L / 2 - 26)), box(28, 2, 8, '#1a242c', at(0, 25, L / 2 - 29)), box(7, 9, 7, hc, at(0, 30, L / 2 - 20)), box(28, .4, L - 60, lng ? '#6f7c80' : '#8a3b30', at(0, 7.1, -8))]; if (lng) for (let k = 0; k < 4; k++) q.push(ball(14, '#e6e2d6', at(0, 10, -68 + k * 31)), cyl(14.4, 14.4, 3, '#c9c5ba', at(0, 8.6, -68 + k * 31), 28)); else { for (let k = -2; k < 3; k++) q.push(cyl(.45, .45, L - 70, '#c9cfd0', at(k * 1.6, 8.6, -10, Math.PI / 2), 8)); for (let k = 0; k < 6; k++) q.push(box(22, 1, 1.2, '#b7bfc1', at(0, 8.2, -74 + k * 24))); for (const s of [1, -1]) q.push(cyl(.5, .7, 13, '#d8dcdc', at(5 * s, 14, -4), 8), cyl(.3, .3, 12, '#d8dcdc', at(5 * s, 19, -9, Math.PI / 2 - .3), 8)); } return merge(q); }); return ship(g, 195); }
// 出雲號：全通平直甲板、方形艦艏（2026 年改裝後）、右舷艦島，無彈射器與斜角甲板
export function buildIzumo() {
  const r = new THREE.Group(), H = 16, L = 248, W = 38, cv = document.createElement('canvas'); cv.width = 380; cv.height = 2480; const g = cv.getContext('2d'); g.fillStyle = '#4c5154'; g.fillRect(0, 0, 380, 2480); let s = 5; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < .5 ? '20,20,22' : '125,130,132'},${R() * .1})`; g.fillRect(R() * 380, R() * 2480, 3 + R() * 18, 10 + R() * 90); }
  g.fillStyle = '#e6e8e8'; g.fillRect(12, 0, 5, 2480); g.fillRect(268, 0, 5, 2480); g.fillStyle = '#e2b52c'; g.fillRect(140, 60, 7, 2360); g.strokeStyle = '#e6e8e8'; g.lineWidth = 5; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(143, 420 + i * 440, 62, 0, 7); g.stroke(); } g.strokeStyle = '#e2b52c'; g.strokeRect(150, 640, 110, 200); g.font = '700 150px "Barlow Condensed",Arial Narrow,sans-serif'; g.textAlign = 'center'; g.fillStyle = '#eceded'; g.fillText('83', 143, 270);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const c = '#7f8a91', d = '#68737b', sm = new THREE.MeshStandardMaterial({ color: c, roughness: .75 }), dk = new THREE.Mesh(new THREE.BoxGeometry(W, 2.4, L), [sm, sm, new THREE.MeshStandardMaterial({ map: t, roughness: .86 }), sm, sm, sm]); dk.position.y = H - 1.2; dk.receiveShadow = true; r.add(dk);
  const ix = 14.2, q = [loft([[0, .5, 6, 3, 8.6, 3], [22, 8, 5.4, 11, 8.6, 2.8], [60, 15, 5.4, 12, 8.6, 4], [200, 16.5, 5.4, 12, 8.6, 5], [L, 15, 5.4, 10, 8.6, 6]], L, { color: c, seg: 24, sub: 3 }), box(8, 8, 58, c, at(ix, H + 4, -4)), box(7, 5, 20, c, at(ix, H + 10, -18)), box(7.4, 1.2, 20.4, '#121a21', at(ix, H + 11, -18)), tap(5, 10, 5, .4, .4, d, ix, H + 12.5, -16), tap(6, 6, 11, .8, .85, c, ix, H + 8, 4), box(4, .7, 8, '#20262b', at(ix, H + 14.2, 4)), tap(6, 5, 9, .8, .85, c, ix, H + 8, 18), ball(1.7, '#e1e5e6', at(ix, H + 14, 12)), box(13, 1.2, 15, '#5a6166', at(W / 2 + 6, H - 1, 46))]; ciws(q, 0, H - 3, -L / 2 + 3); ciws(q, 15, H - 2, L / 2 - 4);
  const m = put(merge(q), M.ship, r); m.castShadow = true; for (const [x, z, a] of [[-9, 62, .5], [-9, 84, .5]]) { const j = f35('B'); j.children.at(-1).visible = false; j.position.set(x, H + 1.9, z); j.rotation.y = a; r.add(j); } r.deckY = H; return r;
}
/* ---------- 潛艦 ---------- */
// us：維吉尼亞級（帆罩無水平舵、泵噴）；否則 093B（帆罩水平舵）
export function buildSub(us) {
  const L = us ? 115 : 110, c = us ? '#23292d' : '#1f262b', r = new THREE.Group(), q = [loft([[0, .4, .4, .4, -1.6, 2], [3, 3.4, 3.4, 3.4, -1.6, 2], [9, 5.1, 5.1, 5.1, -1.6, 2], [us ? 88 : 80, 5.2, 5.2, 5.2, -1.6, 2], [L - 5, 1.8, 1.8, 1.8, -1.6, 2], [L, 1.4, 1.4, 1.4, -1.6, 2]], L, { color: c, seg: 24, sub: 3 }), loft([[34, .3, 3, 3, 5.4, 2.4], [36, 1.6, 3.4, 3.4, 5.4, 2.6], [43, 1.7, 3.4, 3.4, 5.4, 2.6], [49, .2, 3, 3, 5.4, 2]], L, { color: c, seg: 16, sub: 2 }), cyl(.25, .25, 6, '#59646a', at(0, 11, 40 - L / 2)), cyl(.18, .18, 4.4, '#59646a', at(.6, 10.4, 43 - L / 2)), wing([{ x: 0, y: -1, le: L - 14, te: L - 7, th: .8 }, { x: .02, y: 5.4, le: L - 11, te: L - 7, th: .4 }], L, 1, c)];
  for (const s of [1, -1]) { q.push(wing([{ x: 1, y: -1.6, le: L - 14, te: L - 7, th: .7 }, { x: 7, y: -1.6, le: L - 11, te: L - 7, th: .3 }], L, s, c)); if (!us) q.push(wing([{ x: 1.2, y: 6, le: 37.5, te: 41.5, th: .5 }, { x: 6.4, y: 6, le: 38.6, te: 41.2, th: .25 }], L, s, c)); } if (us) q.push(cyl(2.5, 2.2, 5, c, at(0, -1.6, L / 2 - 3, Math.PI / 2), 24)); put(merge(q), G('subm', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .25 })), r); return r;
}
// 天弓三型／愛國者式傾斜發射車
export function buildLauncher() { return G('sam', () => { const q = [box(3, 1.2, 11, '#4d5744', at(0, 1.6, 0)), box(2.9, 2.2, 2.4, '#56614b', at(0, 3, -4.6)), box(2.6, .8, .1, '#10171d', at(0, 3.5, -5.85))]; for (const s of [1, -1]) { for (let i = 0; i < 4; i++) q.push(cyl(.7, .7, .5, '#17191b', at(1.4 * s, .7, -3.8 + i * 2.6, 0, 0, Math.PI / 2), 12)); for (let k = 0; k < 2; k++) q.push(box(1.2, 1.2, 7.5, '#6a745c', at(.68 * s, 5 + k * 1.3, 1.4, .85))); } return merge(q); }).clone(); }

// 福建艦與喬治·華盛頓號共用建造程式，甲板布局與艦島位置各自設定
export const buildFujian = n => buildCarrier(n, 'cn'), buildWashington = (n = 0) => buildCarrier(n, 'us');

/* ---------- 裝備表 ---------- */
// k=行為類別 f 戰機 h 直升機 b 大型機 s 艦艇；aa=對空武器（空白代表沒有）；gun=有機砲／近迫武器
export const UNITS = {
  f35c: { nat: '美國', k: 'f', n: 'F-35C', aa: 'AIM-120', build: () => f35('C') },
  f35b: { nat: '日本', k: 'f', n: 'F-35B', aa: 'AIM-120', build: () => f35('B') },
  fa18e: { nat: '美國', k: 'f', n: 'F/A-18E', aa: 'AIM-120', gun: 1, build: () => fa18() },
  f16v: { nat: '台灣', k: 'f', n: 'F-16V', aa: 'AIM-120', gun: 1, build: f16 },
  mh60r: { nat: '美國', k: 'h', n: 'MH-60R', gun: 1, build: mh60 },
  e2d: { nat: '美國', k: 'b', n: 'E-2D 預警機', build: () => awacs(0) },
  e2k: { nat: '台灣', k: 'b', n: 'E-2K 預警機', build: () => awacs(0) },
  shoup: { nat: '美國', k: 's', n: '伯克級「舒普號」', aa: '標準二型', gun: 1, build: () => ship(burke(), 155, '86', 4.6, 6.6, 6.2, -58, .3) },
  mccampbell: { nat: '美國', k: 's', n: '伯克級「麥坎貝爾號」', aa: '標準二型', gun: 1, build: () => ship(burke(), 155, '85', 4.6, 6.6, 6.2, -58, .3) },
  maya: { nat: '日本', k: 's', n: '摩耶級「摩耶號」', aa: '標準二型', gun: 1, build: () => ship(maya(), 170, '179', 4.6, 6.9, 6.2, -64, .3) },
  tuo618: { nat: '台灣', k: 's', n: '沱江級「沱江艦」', aa: '海劍二', gun: 1, hp: 90, spd: 24, r: 24, small: 1, build: () => ship(tuo(), 60, '618', 1.9, 7.05, 3.5, -4, .02) },
  tuo619: { nat: '台灣', k: 's', n: '沱江級「塔江艦」', aa: '海劍二', gun: 1, hp: 90, spd: 24, r: 24, small: 1, build: () => ship(tuo(), 60, '619', 1.9, 7.05, 3.5, -4, .02) },
};
// 各戰場的敵軍編成，出場時輪流取用
export const FORCES = {
  us: { f: ['f35c', 'fa18e'], h: ['mh60r'], s: ['shoup', 'mccampbell'], b: ['e2d'] },
  tw: { f: ['f16v'], h: ['mh60r'], s: ['tuo618', 'tuo619'], b: ['e2k'] },
  mix: { f: ['f16v', 'f35c'], h: ['mh60r'], s: ['shoup'], b: ['e2d'] },
  clash: { f: ['f35c', 'fa18e', 'f35b'], h: ['mh60r'], s: ['shoup', 'maya', 'mccampbell'], b: ['e2d'] },
};
export const RED = { kj600: () => awacs(1), h6k, wz7, gj11, s055: no => ship(s055(), 180, no, 4.2, 9.1, 6.2, -58, .25), s052: no => ship(s052(), 157, no, 4, 7.6, 6.2, -52, .27), ccg: coastGuard, supply };
