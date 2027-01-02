// 雙方裝備庫：每一款機艦各有自己的外形、陣營與武器，任務只用代號取用。
import * as THREE from 'three';
import { M, at, box, cyl, ball, cone, prim, merge, loft, wing, missileGeo, duct, burner, nozzle, pilot, decal, deckCrew } from './aircraft.js';
import { photoBody, spot } from './photo-units.js';
import { photoCarrier } from './photo-big.js';
import { mh60r, s70c } from './heli.js';
import { vessel } from './navy.js';
import { picUnit } from './pic-unit.js';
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
    // 座艙：黑色艙體、彈射椅和飛行員、罩內弧形框、罩緣鋸齒封條；B 型加輔助進氣門、升力風扇艙門線和尾噴口
    const Z = z => z - L / 2, px = 4.1, arc = (z, w, h, y, c, t, n = 15) => Array.from({ length: n }, (_, i) => { const a = Math.PI * (i + .5) / n; return box(.035, w * 3.3 / n, t, c, at(Math.cos(a) * w, y + Math.sin(a) * h, Z(z), 0, 0, a)); }), ck = [loft([[2.75, .05, .05, .1, .6, 2], [3.5, .4, .42, .2, .6, 2.4], [4.7, .48, .46, .2, .64, 2.6], [5.6, .34, .38, .2, .76, 2.4], [6.1, .1, .12, .1, .92, 2]], L, { color: '#14171a', seg: 22, sub: 4 }), ...arc(3.72, .47, .67, .57, '#20262a', .07), ...arc(5.3, .37, .46, .74, '#2c3236', .06), ...(pl ? [] : [pilot(Z(px), .66)])];
    for (const s of [1, -1]) for (let i = 0; i < 11; i++) { const u = i / 10, z = 2.75 + u * 3.25, k = Math.sin(Math.PI * Math.min(1, .12 + u * .88)); ck.push(box(.1, .018, .2, i % 2 ? '#8e9597' : '#7c8386', at((.12 + .43 * k) * s, .52 + u * .46 + (i % 2) * .03, Z(z), -.14, (u < .5 ? -.2 : .22) * s, .5 * s))); }
    if (v === 'B') { for (const s of [1, -1]) ck.push(box(.5, .03, .95, '#565b5e', at(.3 * s, 1.13, Z(7.5), .05, 0, -.14 * s)), box(.02, .035, .95, '#25292b', at(.57 * s, 1.1, Z(7.5), .05)), box(.5, .034, .02, '#25292b', at(.3 * s, 1.14, Z(7.02), .05, 0, -.14 * s)), box(.5, .034, .02, '#25292b', at(.3 * s, 1.1, Z(7.98), .05, 0, -.14 * s)), box(.02, .07, 1.5, '#2a2e31', at(.63 * s, 1.15, Z(5.7)))); ck.push(box(.02, .04, .95, '#25292b', at(0, 1.17, Z(7.5), .05)), box(1.26, .07, .02, '#2a2e31', at(0, 1.15, Z(6.46)))); }
    return { fx: 4.3, fy, o: pl && [1, -1].map(s => wing(WO, L, s, b, d)), h: merge(q), k: merge(ck), nz: nozzle(0, 0, Z(14.3), .66, 1.2), c: loft([[2.5, .1, .05, .1, .42, 2], [3.5, .47, .66, .2, .56, 2], [4.7, .55, .76, .2, .64, 2], [6.3, .14, .16, .1, .95, 2]], L, { seg: 28, sub: 6, crease: 2 }) };
  });
  const r = new THREE.Group(); put(g.h, M.j35, r); r.add(new THREE.Mesh(g.c, M.amber), burner(0, 0, 7.1, .62, 5)); put(g.k, M.plain, r); r.g = g; if (pl) return r; put(g.nz, M.metal, r);
  const mk = v === 'B' ? 'jp' : 'us'; for (const s of [1, -1]) { const a = decal(mk, 1.3, .65), f = decal(mk, v === 'B' ? .9 : 1.1, v === 'B' ? .45 : .55); a.rotation.x = -Math.PI / 2; a.position.set(3.9 * s, .12, 2.1); f.position.set(1.02 * s, .05, -3.5); f.rotation.y = s * Math.PI / 2; r.add(a, f); } return r;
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
// E-2D／E-2K／空警-600：照四視圖，八葉螺旋槳會轉
let prop8; const SPIN = m => { m.onBeforeRender = () => { m.rotation.z = performance.now() * .021 % 6.2832; m.updateMatrixWorld(); }; return m; };
function awacs(k) {
  const r = new THREE.Group(), b = photoBody(k); r.add(b); r.wait = b.wait;
  prop8 ||= merge([cone(.3, .62, '#26292b', at(0, 0, -.42, -Math.PI / 2)), cyl(.3, .3, .34, '#1f2224', at(0, 0, .04, Math.PI / 2), 18), ...Array.from({ length: 8 }, (_, i) => [[.72, '#23272a', .9, .24], [1.45, '#2b3034', .66, .3], [1.88, '#c9ab45', .16, .26]].map(([y, c, h, w]) => box(w, h, .05, c, new THREE.Matrix4().makeRotationZ(i * Math.PI / 4).multiply(at(0, y, 0, 0, .55, 0))))).flat()]);
  for (const s of [1, -1]) { const p = SPIN(new THREE.Mesh(prop8, M.plain)), d = disc(1.98, '#1d2022', .16); p.position.set(...spot(k, 302, 304, 158 * s)); d.position.copy(p.position); r.add(p, d); } return r;
}

/* ---------- 艦艇 ---------- */
const hull = (L, B, c, fw = 1) => { const k = L / 156, b = B / 17.6; return loft([[0, .3 * b, 4, 2, 6.6, 3], [12 * k, 3.6 * b, 3, 7, 6, 2.6], [35 * k, 7.6 * b, 1.6 * fw, 8, 5.8, 3], [80 * k, 8.8 * b, .9 * fw, 8, 5.6, 4], [130 * k, 8.4 * b, .6 * fw, 8, 5.4, 4], [L, 7.4 * b, .6 * fw, 7, 5.4, 5]], L, { color: c, seg: 24, sub: 3 }); };
const vls = (q, n, w, x, y, z) => { q.push(box(w * 1.25 + .8, .5, n * 1.25 + .8, '#59626a', at(x, y, z))); for (let i = 0; i < w; i++) for (let j = 0; j < n; j++) q.push(box(.95, .12, .95, '#2b3238', at(x + (i - (w - 1) / 2) * 1.25, y + .28, z + (j - (n - 1) / 2) * 1.25))); };
const gun = (q, y, z, c, l = 8, w = 4) => q.push(tap(w, 3, w * 1.4, .6, .7, c, 0, y, z), cyl(.2, .28, l, '#59626a', at(0, y + 1.9, z - w * .6 - l / 2 + .6, Math.PI / 2 + .1), 8));
const ciws = (q, x, y, z) => q.push(cyl(.8, 1, 1.6, '#d3d8da', at(x, y + .8, z), 12), ball(.8, '#eceeee', at(x, y + 2.4, z)), cyl(.12, .12, 2.2, '#333a40', at(x, y + 1.6, z - 1.4, Math.PI / 2), 6));
const pad = (q, L, w, y = 6.2) => q.push(box(w, .25, 24, '#474e54', at(0, y, L / 2 - 14)), cyl(4, 4, .06, '#d9dddd', at(0, y + .16, L / 2 - 14), 28), cyl(3.6, 3.6, .08, '#474e54', at(0, y + .17, L / 2 - 14), 28));
const ship = (geo, L) => { const r = new THREE.Group(), m = put(geo, M.ship, r); m.castShadow = true; r.L = L; return r; };
// 能源補給船：天然氣船與油輪，直接用圖片
const supply = i => picUnit(i % 2 ? 'tanker' : 'lng');
// 出雲號：全通平直甲板、方形艦艏（2026 年改裝後）、右舷艦島，無彈射器與斜角甲板
export function buildIzumo() {
  const r = new THREE.Group(), H = 16, L = 248, W = 38, cv = document.createElement('canvas'); cv.width = 380; cv.height = 2480; const g = cv.getContext('2d'); g.fillStyle = '#4c5154'; g.fillRect(0, 0, 380, 2480); let s = 5; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < .5 ? '20,20,22' : '125,130,132'},${R() * .1})`; g.fillRect(R() * 380, R() * 2480, 3 + R() * 18, 10 + R() * 90); }
  g.fillStyle = '#e6e8e8'; g.fillRect(12, 0, 5, 2480); g.fillRect(268, 0, 5, 2480); g.fillStyle = '#e2b52c'; g.fillRect(140, 60, 7, 2360); g.strokeStyle = '#e6e8e8'; g.lineWidth = 5; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(143, 420 + i * 440, 62, 0, 7); g.stroke(); } g.strokeStyle = '#e2b52c'; g.strokeRect(150, 640, 110, 200); g.font = '700 150px "Barlow Condensed",Arial Narrow,sans-serif'; g.textAlign = 'center'; g.fillStyle = '#eceded'; g.fillText('83', 143, 270);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const c = '#7f8a91', d = '#68737b', sm = new THREE.MeshStandardMaterial({ color: c, roughness: .75 }), dk = new THREE.Mesh(new THREE.BoxGeometry(W, 2.4, L), [sm, sm, new THREE.MeshStandardMaterial({ map: t, roughness: .86 }), sm, sm, sm]); dk.position.y = H - 1.2; dk.receiveShadow = true; r.add(dk);
  const ix = 14.2, q = [loft([[0, .5, 6, 3, 8.6, 3], [22, 8, 5.4, 11, 8.6, 2.8], [60, 15, 5.4, 12, 8.6, 4], [200, 16.5, 5.4, 12, 8.6, 5], [L, 15, 5.4, 10, 8.6, 6]], L, { color: c, seg: 24, sub: 3 }), box(8, 8, 58, c, at(ix, H + 4, -4)), box(7, 5, 20, c, at(ix, H + 10, -18)), box(7.4, 1.2, 20.4, '#121a21', at(ix, H + 11, -18)), tap(5, 10, 5, .4, .4, d, ix, H + 12.5, -16), tap(6, 6, 11, .8, .85, c, ix, H + 8, 4), box(4, .7, 8, '#20262b', at(ix, H + 14.2, 4)), tap(6, 5, 9, .8, .85, c, ix, H + 8, 18), ball(1.7, '#e1e5e6', at(ix, H + 14, 12)), box(13, 1.2, 15, '#5a6166', at(W / 2 + 6, H - 1, 46))]; ciws(q, 0, H - 3, -L / 2 + 3); ciws(q, 15, H - 2, L / 2 - 4);
  const m = put(merge(q), M.ship, r); m.castShadow = true; for (const [x, z, a] of [[-9, 62, .5], [-9, 84, .5]]) { const j = f35('B'); j.children.at(-1).visible = false; j.position.set(x, H + 1.9, z); j.rotation.y = a; r.add(j); } r.deckY = H; return r;
}
/* ---------- 潛艦 ---------- */
// 093B、維吉尼亞級：照四視圖，原點在水面，上甲板露出水面約 3 公尺
export function buildSub(us) { const r = new THREE.Group(), b = photoBody(us ? 'ssn774' : 'sub093'); b.position.y = us ? -5.2 : -4.7; r.add(b); r.wait = b.wait; return r; }
// 天弓三型／愛國者式傾斜發射車
export function buildLauncher() { return G('sam', () => { const q = [box(3, 1.2, 11, '#4d5744', at(0, 1.6, 0)), box(2.9, 2.2, 2.4, '#56614b', at(0, 3, -4.6)), box(2.6, .8, .1, '#10171d', at(0, 3.5, -5.85))]; for (const s of [1, -1]) { for (let i = 0; i < 4; i++) q.push(cyl(.7, .7, .5, '#17191b', at(1.4 * s, .7, -3.8 + i * 2.6, 0, 0, Math.PI / 2), 12)); for (let k = 0; k < 2; k++) q.push(box(1.2, 1.2, 7.5, '#6a745c', at(.68 * s, 5 + k * 1.3, 1.4, .85))); } return merge(q); }).clone(); }

// 福建艦、喬治·華盛頓號：甲板照俯視圖，彈射點與降落方向對準照片上的軌道和斜角跑道
const CVG = { fujian: { cat: [13.6, -60], end: [6.5, -148], jbd: [13.6, -40.5], l0: [8, 152], l1: [-33.8, -66], zone: [[19, 33, -34, 0], [21, 34, 62, 74], [21, 33, 110, 122]] }, cvn73: { cat: [14.8, -60], end: [7.5, -148], jbd: [15, -42], l0: [6.7, 156], l1: [-29.5, -68], zone: [[20, 33, -34, 20], [21, 34, 78, 82], [22, 33, 120, 122]] } };
function carrier(k, n) {
  const r = photoCarrier(k), o = CVG[k], H = r.deckY, V = ([x, z]) => new THREE.Vector3(x, H, z), jb = put(G('jbd', () => box(9, .3, 5, '#6f777c', at(0, 0, 0))), M.plain, r); jb.position.set(o.jbd[0], H + 1.8, o.jbd[1]); jb.rotation.x = -.95; r.jbd = jb; if (n) deckCrew(r, H, n, ...o.cat, o.zone);
  r.cat = V(o.cat); r.catYaw = Math.atan2(o.cat[0] - o.end[0], o.cat[1] - o.end[1]); r.land0 = V(o.l0); r.landDir = V(o.l1).sub(r.land0).normalize(); return r;
}
export const buildFujian = (n = 0) => carrier('fujian', n), buildWashington = (n = 0) => carrier('cvn73', n);

/* ---------- 裝備表 ---------- */
// k=行為類別 f 戰機 h 直升機 b 大型機 s 艦艇；aa=對空武器（空白代表沒有）；gun=有機砲／近迫武器
export const UNITS = {
  f35c: { nat: '美國', k: 'f', n: 'F-35C', aa: 'AIM-120', build: () => f35('C') },
  f35b: { nat: '日本', k: 'f', n: 'F-35B', aa: 'AIM-120', build: () => f35('B') },
  fa18e: { nat: '美國', k: 'f', n: 'F/A-18E', aa: 'AIM-120', gun: 1, build: () => fa18() },
  f16v: { nat: '台灣', k: 'f', n: 'F-16V', aa: 'AIM-120', gun: 1, build: f16 },
  f15ex: { nat: '美國', k: 'f', n: 'F-15EX', aa: 'AIM-120', gun: 1, build: () => f15('EX') },
  f15j: { nat: '日本', k: 'f', n: 'F-15J', aa: 'AAM-4B', gun: 1, build: () => f15('J') },
  mh60r: { nat: '美國', k: 'h', n: 'MH-60R', gun: 1, build: () => mh60r() },
  s70c: { nat: '台灣', k: 'h', n: 'S-70C 反潛直升機', gun: 1, build: () => s70c() },
  e2d: { nat: '美國', k: 'b', n: 'E-2D 預警機', build: () => awacs('e2k') },
  e2k: { nat: '台灣', k: 'b', n: 'E-2K 預警機', build: () => awacs('e2k') },
  shoup: { nat: '美國', k: 's', n: '伯克級「舒普號」', aa: '標準二型', gun: 1, build: () => vessel('burke', '86') },
  mccampbell: { nat: '美國', k: 's', n: '伯克級「麥坎貝爾號」', aa: '標準二型', gun: 1, build: () => vessel('burke', '85') },
  maya: { nat: '日本', k: 's', n: '摩耶級「摩耶號」', aa: '標準二型', gun: 1, build: () => vessel('maya', '179') },
  tuo620: { nat: '台灣', k: 's', n: '沱江級「富江艦」', aa: '海劍二', gun: 1, hp: 90, spd: 24, r: 24, small: 1, build: () => vessel('tuo', '620') },
  tuo619: { nat: '台灣', k: 's', n: '沱江級「塔江艦」', aa: '海劍二', gun: 1, hp: 90, spd: 24, r: 24, small: 1, build: () => vessel('tuo', '619') },
};
// 各戰場的敵軍編成，出場時輪流取用
export const FORCES = {
  us: { f: ['f35c', 'fa18e'], h: ['mh60r'], s: ['shoup', 'mccampbell'], b: ['e2d'] },
  tw: { f: ['f16v'], h: ['s70c'], s: ['tuo619', 'tuo620'], b: ['e2k'] },
  mix: { f: ['f16v', 'f35c'], h: ['mh60r'], s: ['shoup'], b: ['e2d'] },
  clash: { f: ['f35c', 'fa18e', 'f35b'], h: ['mh60r'], s: ['shoup', 'maya', 'mccampbell'], b: ['e2d'] },
};
export const RED = { kj600: () => awacs('kj600'), h6k: () => h6(0), wz7, gj11, s055: no => vessel('s055', no), s052: no => vessel('s052', no), s071: no => vessel('s071', no), ccg: no => vessel('ccg', no), supply };
