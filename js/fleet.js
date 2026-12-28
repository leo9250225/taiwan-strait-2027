// 雙方裝備庫：每一款機艦各有自己的外形、陣營與武器，任務只用代號取用。
import * as THREE from 'three';
import { M, at, box, cyl, ball, cone, prim, merge, loft, wing, missileGeo, duct, burner, nozzle, pilot, decal, buildCarrier } from './aircraft.js';
import { vessel } from './navy.js';
import { h6, wz7, gj11 } from './air.js';

const cache = {}, G = (k, f) => cache[k] ||= f();
const put = (geo, mat, p) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; p.add(m); return m; };
const two = f => [1, -1].flatMap(f);
// 上窄下寬的艦橋方塊（kx、kz 為頂面縮放）
const tap = (w, h, d, kx, kz, c, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * kx); p.setZ(i, p.getZ(i) * kz); } g.computeVertexNormals(); return prim(g, c, at(x, y + h / 2, z)); };
export const disc = (r, c = '#1d2022', o = .28) => new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: 2, depthWrite: false }));

/* ---------- 戰機 ---------- */
// F-35：單發、雙外傾垂尾，武器在彈艙內。C 型翼面較大，B 型背部有升力風扇艙蓋
// 摺翼：把機翼在 x 處切成內外兩段，外段以摺線為原點
const cut = (q, x) => { const i = q.findIndex(a => a.x > x), a = q[i - 1], b = q[i], k = (x - a.x) / (b.x - a.x), m = Object.fromEntries(['x', 'y', 'le', 'te', 'th'].map(n => [n, a[n] + (b[n] - a[n]) * k])); return [[...q.slice(0, i), m], [m, ...q.slice(i)].map(p => ({ ...p, x: p.x - x, y: p.y - m.y })), m.y]; };
export function f35(v, pl) {
  const g = G('f35' + v + (pl ? 'p' : ''), () => {
    const L = 15.6, b = '#6d7174', d = '#5f6366', w = v === 'C' ? 6.55 : 5.35, t = v === 'C' ? 1.16 : 1, W1 = [{ x: .95, y: 0, le: 5.9, te: 12.4, th: .34 }, { x: w, y: -.05, le: 5.9 + (w - .95) * .72, te: 12.4 - (w - .95) * .22, th: .07 }], [W0, WO, fy] = cut(W1, 4.3);
    const q = [loft([[0, .02, .02, .02, -.1, 2, d], [.4, .17, .15, .15, -.1, 1.8, d], [1.2, .42, .38, .37, -.07, 1.8, d], [2.1, .62, .55, .52, -.03, 1.8, d], [2.16, .63, .56, .53, -.03, 1.8, b], [3.2, .8, .7, .64, 0, 1.9, b], [5, 1.02, v === 'B' ? 1.16 : .96, .9, .05, 2.2], [8, 1.3, v === 'B' ? 1.1 : .98, 1.04, 0, 2.6], [12, 1.14, .84, .88, 0, 2.2], [14.4, .72, .7, .7, 0, 2, d]], L, { color: b, seg: 40, sub: 6 })];
    if (v === 'B') q.push(box(1.25, .06, 1.5, d, at(0, 1.15, 5.7 - L / 2)));
    for (const s of [1, -1]) q.push(duct([[4.5, .46, .56, .62, -.16, 3.6], [8, .62, .54, .64, -.15, 3], [12, .32, .3, .3, -.1, 2]], L, { x: 1.14 * s, color: b, seg: 28, sub: 4, rake: -.5 }), wing(pl ? W0 : W1, L, s, b, pl ? b : d), wing([{ x: .8, y: 0, le: 11.9, te: 14.8, th: .16 }, { x: 3.2 * t, y: -.05, le: 13.9, te: 15.3, th: .05 }], L, s, d), wing([{ x: .95, y: .4, le: 10.7, te: 13.9, th: .2 }, { x: 1.95, y: 2.75, le: 13, te: 14.3, th: .06 }], L, s, d));
    return { fx: 4.3, fy, o: pl && [1, -1].map(s => wing(WO, L, s, b, d)), h: merge(q), c: loft([[2.5, .1, .05, .1, .42, 2], [3.5, .47, .66, .2, .56, 2], [4.7, .55, .76, .2, .64, 2], [6.3, .14, .16, .1, .95, 2]], L, { seg: 28, sub: 6, crease: 2 }) };
  });
  const r = new THREE.Group(); put(g.h, M.j35, r); r.add(new THREE.Mesh(g.c, M.glass), burner(0, 0, 7.1, .62, 5)); r.g = g; return r;
}
// F/A-18E：雙發、大邊條、外傾雙垂尾位於平尾前方，翼尖 AIM-9X、翼下 AIM-120
export function fa18(pl) {
  const g = G(pl ? 'fa18p' : 'fa18', () => {
    const L = 18.4, b = '#999fa1', d = '#878e91', W1 = [{ x: 1.5, y: .2, le: 8.7, te: 13.3, th: .28 }, { x: 6.65, y: .1, le: 11, te: 13, th: .09 }], [W0, WO, fy] = cut(W1, 4.7), tip = s => missileGeo(2.9, .07).applyMatrix4(at((pl ? 2.05 : 6.75) * s, pl ? -.02 : .1, 2.6)), q = [loft([[0, .02, .02, .02, -.2, 2, d], [.4, .17, .16, .17, -.2, 2, d], [1.2, .4, .38, .39, -.16, 2, d], [2.1, .55, .53, .53, -.1, 2, d], [2.16, .56, .54, .54, -.1, 2, b], [3.2, .66, .68, .64, -.03, 2], [5.4, .72, .92, .72, .08, 2.1], [8.5, .85, .85, .72, .1, 2.2], [12, 1, .6, .6, .1, 2.4], [16, .8, .4, .45, .08, 2.4]], L, { color: b, seg: 40, sub: 6 })];
    for (const s of [1, -1]) q.push(duct([[8.1, .5, .62, .62, -.55, 6], [10, .62, .62, .62, -.42, 4], [13.5, .66, .6, .6, -.12, 2.4], [16.9, .52, .52, .52, 0, 2, d]], L, { x: 1.05 * s, color: b, seg: 28, sub: 4, rake: -.34, dp: 2 }), wing([{ x: .5, y: .3, le: 4.6, te: 13.5, th: .22 }, { x: 1.15, y: .26, le: 5.6, te: 13.5, th: .22 }, { x: 1.85, y: .22, le: 8.4, te: 13.4, th: .24 }], L, s, b), wing(pl ? W0 : W1, L, s, b, pl ? b : d),
      wing([{ x: 1.15, y: .35, le: 12.2, te: 15.2, th: .2 }, { x: 2.35, y: 3.25, le: 14.6, te: 16.1, th: .07 }], L, s, d), wing([{ x: 1.3, y: 0, le: 15, te: 17.8, th: .16 }, { x: 3.65, y: -.05, le: 17, te: 18.3, th: .05 }], L, s, d),
      ...(pl ? [] : [tip(s)]), box(.1, .4, 1.3, d, at(3.4 * s, -.12, 2)), missileGeo(3.6, .09).applyMatrix4(at(3.4 * s, -.42, 1.8)));
    return { fx: 4.7, fy, o: pl && [1, -1].map(s => merge([wing(WO, L, s, b, d), tip(s)])), h: merge(q), c: loft([[3, .1, .06, .1, .5, 2], [4, .4, .5, .2, .56, 2], [5.2, .46, .56, .2, .7, 2], [6.8, .12, .12, .1, .98, 2]], L, { seg: 28, sub: 6, crease: 2 }) };
  });
  const r = new THREE.Group(); put(g.h, M.foe, r); r.add(new THREE.Mesh(g.c, M.glass), burner(1.05, 0, 7.9, .46, 5), burner(-1.05, 0, 7.9, .46, 5)); r.g = g; return r;
}
// F-15：雙發、方形斜切進氣道、上單翼、直立雙垂尾。EX 帶保形油箱與較深灰色，J 為航空自衛隊塗裝
export function f15(v) {
  const g = G('f15' + v, () => {
    const L = 19.4, ex = v === 'EX', b = ex ? '#666d72' : '#929b9f', d = ex ? '#585f64' : '#7c868b', q = [loft([[0, .02, .02, .02, -.12, 2, d], [.4, .17, .16, .17, -.12, 2, d], [1.4, .46, .43, .44, -.1, 2, d], [2.5, .66, .62, .62, -.06, 2, d], [2.56, .67, .63, .63, -.06, 2, b], [4, .74, .78, .74, 0, 2.1], [6.2, .8, .98, .78, .1, 2.2], [9, 1.2, .8, .6, .14, 2.8], [13, 1.35, .56, .5, .14, 3.2], [16.6, 1.1, .4, .42, .1, 3], [18, .5, .22, .22, .1, 2.4, d]], L, { color: b, seg: 40, sub: 6 })];
    for (const s of [1, -1]) {
      q.push(duct([[6, .48, .62, .74, -.12, 9], [8.4, .56, .64, .72, -.1, 7], [12, .74, .62, .66, -.04, 3.4], [17.1, .6, .58, .58, .02, 2, d]], L, { x: 1.3 * s, color: b, seg: 30, sub: 4, rake: -1.05, dp: 2.2 }), wing([{ x: 1.5, y: .52, le: 7.7, te: 14.5, th: .36 }, { x: 5.7, y: .4, le: 11.7, te: 14.4, th: .13 }, { x: 6.5, y: .38, le: 13, te: 14.4, th: .07 }], L, s, b, d), box(.42, .42, 5.2, b, at(2.05 * s, .02, 15.6 - L / 2)),
        wing([{ x: 1.9, y: .1, le: 13.9, te: 17.6, th: .24 }, { x: 1.98, y: 3.5, le: 16.5, te: 18.2, th: .08 }].map((a, i) => ({ ...a, x: 2.02 + i * .04 })), L, s, d), wing([{ x: 2.2, y: 0, le: 15.8, te: 18.9, th: .16 }, { x: 3.1, y: -.01, le: 16.5, te: 19.3, th: .12 }, { x: 4.3, y: -.02, le: 18, te: 19.4, th: .05 }], L, s, d), box(.12, .4, 1.5, d, at(3.3 * s, .12, 2.1)), missileGeo(3.65, .09).applyMatrix4(at(3.62 * s, -.05, 1.9)), missileGeo(3.65, .09).applyMatrix4(at(2.98 * s, -.05, 1.9)));
      if (ex) q.push(loft([[7.4, .05, .1, .1, -.1, 2.4], [8.6, .28, .5, .6, -.1, 3], [13, .32, .5, .6, -.05, 3], [15.4, .05, .1, .1, 0, 2.4]], L, { x: 2 * s, color: d, seg: 18, sub: 4 }), missileGeo(3.65, .09).applyMatrix4(at(2.2 * s, -.82, 0)), missileGeo(3.65, .09).applyMatrix4(at(2.2 * s, -.82, 3.9)));
    }
    return { h: merge(q), c: loft([[2.9, .1, .06, .1, .52, 2], [4, .46, .62, .2, .62, 2], [5.6, .54, .78, .2, .74, 2], [7.6, .16, .14, .1, 1.05, 2]], L, { seg: 28, sub: 6, crease: 2 }), n: merge([.66, -.66].map(x => nozzle(x * 1.05, .02, 17.1 - L / 2, .56, 1.7))) };
  });
  const r = new THREE.Group(); put(g.h, M.foe, r); put(g.n, M.metal, r); r.add(new THREE.Mesh(g.c, M.glass), burner(.7, .02, 8.4, .46, 5), burner(-.7, .02, 8.4, .46, 5)); put(pilot(-4.4, .62), M.plain, r); for (const s of [1, -1]) { const m = v === 'EX' ? 'us' : 'jp', a = decal(m, 1.5, .75); a.rotation.x = -Math.PI / 2; a.position.set(4.6 * s, .56, 3.6); r.add(a); if (m === 'jp') { const f = decal(m, 1.2, .6); f.position.set(1.93 * s, -.1, -1.4); f.rotation.y = s * Math.PI / 2; r.add(f); } } return r;
}
// F-16V：單發、機腹進氣、單垂尾、切角三角翼
export function f16() {
  const g = G('f16', () => {
    const L = 15, b = '#8f9698', d = '#7d8487', q = [loft([[0, .02, .02, .02, -.05, 2, d], [.4, .16, .15, .15, -.05, 2, d], [1.2, .36, .34, .34, -.03, 2, d], [2.25, .52, .5, .47, 0, 2, d], [2.32, .53, .51, .48, .01, 2, b], [3.4, .6, .64, .56, .06, 2], [5.2, .62, .85, .6, .1, 2.1], [9, .82, .72, .72, .05, 2.2], [12.4, .66, .62, .62, 0, 2], [14.2, .5, .5, .5, 0, 2, d]], L, { color: b, seg: 40, sub: 6 }),
      duct([[4.3, .52, .3, .4, -.85, 2.6], [6, .52, .4, .42, -.78, 2.6], [9.5, .5, .4, .35, -.5, 2.2], [11.5, .2, .2, .2, -.3, 2]], L, { color: b, seg: 28, sub: 4, rake: -.3, dp: 2 }), wing([{ x: 0, y: .55, le: 9.6, te: 13.9, th: .24 }, { x: .02, y: 1.1, le: 10.7, te: 13.8, th: .2 }, { x: .03, y: 3.35, le: 12.9, te: 14.5, th: .07 }], L, 1, b, d)];
    q.push(loft([[11.9, .06, .06, .06, .82, 2], [12.6, .17, .2, .16, .84, 2.6], [14.6, .17, .18, .16, .84, 2.8], [15.1, .1, .1, .1, .84, 2, d]], L, { color: b, seg: 16, sub: 3 }), loft([[5.6, .2, .2, .2, .62, 2], [7, .36, .3, .2, .62, 2.4], [11, .28, .26, .2, .5, 2.4], [13, .12, .12, .1, .5, 2]], L, { color: b, seg: 18, sub: 3 }), ...[-.18, -.06, .06, .18].map(x => box(.02, .12, .16, d, at(x, .62, 2.55 - L / 2, -.3))), box(.03, .1, .5, '#24282a', at(-.66, .42, 5 - L / 2)));
    for (const s of [1, -1]) q.push(wing([{ x: .4, y: .1, le: 4.4, te: 11.4, th: .16 }, { x: 1.05, y: .08, le: 6.6, te: 11.4, th: .2 }], L, s, b), wing([{ x: .9, y: .06, le: 6.8, te: 11.35, th: .26 }, { x: 4.65, y: .02, le: 10.2, te: 11.25, th: .07 }], L, s, b, d), wing([{ x: .65, y: 0, le: 11.8, te: 14.4, th: .14 }, { x: 2.75, y: -.08, le: 13.4, te: 14.5, th: .05 }], L, s, d), wing([{ x: .4, y: -.45, le: 11.6, te: 12.8, th: .06 }, { x: .75, y: -1.25, le: 12, te: 12.8, th: .04 }], L, s, d),
      missileGeo(3.3, .085).applyMatrix4(at(4.78 * s, .02, 3)), box(.08, .35, 1.2, d, at(2.9 * s, -.15, 2.3)), missileGeo(2.9, .07).applyMatrix4(at(2.9 * s, -.4, 2.2)));
    return { h: merge(q), c: loft([[2.5, .1, .06, .1, .42, 2], [3.5, .38, .55, .2, .5, 2], [4.7, .42, .62, .2, .62, 2], [6, .14, .14, .1, .92, 2]], L, { seg: 28, sub: 6, crease: 2 }) };
  });
  const r = new THREE.Group(); put(g.h, M.f16, r); r.add(new THREE.Mesh(g.c, M.glass), burner(0, 0, 6.9, .5, 5)); return r;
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
const ship = (geo, L) => { const r = new THREE.Group(), m = put(geo, M.ship, r); m.castShadow = true; r.L = L; return r; };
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
  f15ex: { nat: '美國', k: 'f', n: 'F-15EX', aa: 'AIM-120', gun: 1, build: () => f15('EX') },
  f15j: { nat: '日本', k: 'f', n: 'F-15J', aa: 'AAM-4B', gun: 1, build: () => f15('J') },
  mh60r: { nat: '美國', k: 'h', n: 'MH-60R', gun: 1, build: mh60 },
  e2d: { nat: '美國', k: 'b', n: 'E-2D 預警機', build: () => awacs(0) },
  e2k: { nat: '台灣', k: 'b', n: 'E-2K 預警機', build: () => awacs(0) },
  shoup: { nat: '美國', k: 's', n: '伯克級「舒普號」', aa: '標準二型', gun: 1, build: () => vessel('burke', '86') },
  mccampbell: { nat: '美國', k: 's', n: '伯克級「麥坎貝爾號」', aa: '標準二型', gun: 1, build: () => vessel('burke', '85') },
  maya: { nat: '日本', k: 's', n: '摩耶級「摩耶號」', aa: '標準二型', gun: 1, build: () => vessel('maya', '179') },
  tuo618: { nat: '台灣', k: 's', n: '沱江級「沱江艦」', aa: '海劍二', gun: 1, hp: 90, spd: 24, r: 24, small: 1, build: () => vessel('tuo', '618') },
  tuo619: { nat: '台灣', k: 's', n: '沱江級「塔江艦」', aa: '海劍二', gun: 1, hp: 90, spd: 24, r: 24, small: 1, build: () => vessel('tuo', '619') },
};
// 各戰場的敵軍編成，出場時輪流取用
export const FORCES = {
  us: { f: ['f35c', 'fa18e'], h: ['mh60r'], s: ['shoup', 'mccampbell'], b: ['e2d'] },
  tw: { f: ['f16v'], h: ['mh60r'], s: ['tuo618', 'tuo619'], b: ['e2k'] },
  mix: { f: ['f16v', 'f35c'], h: ['mh60r'], s: ['shoup'], b: ['e2d'] },
  clash: { f: ['f35c', 'fa18e', 'f35b'], h: ['mh60r'], s: ['shoup', 'maya', 'mccampbell'], b: ['e2d'] },
};
export const RED = { kj600: () => awacs(1), h6k: () => h6(0), wz7, gj11, s055: no => vessel('s055', no), s052: no => vessel('s052', no), s071: no => vessel('s071', no), ccg: no => vessel('ccg', no), supply };
