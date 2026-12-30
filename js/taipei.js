// 台北三個小戰場的地景：總統府前的大道、台北車站、象山看 101。建築只是背景，招牌不放真實店名與標誌
import * as THREE from 'three';
import { at, box, cyl, ball, prim } from './aircraft.js';
import { cityMat, buildTower101 } from './world.js';
import { put, skin, bush, car, rng } from './sites.js';
import { strip, road, street } from './coast.js';
const PI = Math.PI, CARS = ['#e8e8e4', '#d5d8d8', '#2e3438', '#33506e', '#8f2f28', '#e0b32e'], both = [-1, 1], MT = {};
const mat = (k, c) => MT[k + c] ||= cityMat(3.6, 3.3, c ? { color: c, roughness: .4, metalness: .45 } : { color: '#fff', roughness: .82, metalness: .04 }, k), glass = new THREE.MeshStandardMaterial({ color: '#31424c', roughness: .16, metalness: .65 });
// 一整片市區：棋盤狀的街道，老公寓夾著大樓，屋頂有水塔和鐵皮加蓋。keep 傳回 1 的地方不蓋。hi：高樓比例
function city(g, h, [cx, cz, w, d], { sd = 7, s = 62, hi = .12, top = 90, keep = () => 0 } = {}) {
  const R = rng(sd), A = [], G = [], Q = [], LF = [], nx = Math.round(w / s), nz = Math.round(d / s), x0 = cx - w / 2, z0 = cz - d / 2, C = ['#d9d6cc', '#c8c2b4', '#bfc4c4', '#d3c3b2', '#b8b1a6', '#cfcfc9'], T = ['#5f7f78', '#8c4a3a', '#9a9f9d', '#7d8b91'];
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const X = x0 + (i + .5) * s, Z = z0 + (k + .5) * s, b = s - 14; if (keep(X, Z, b / 2)) continue; if (R() < .05) { for (let e = 0; e < 7; e++) { const x = X + (R() - .5) * b, z = Z + (R() - .5) * b; LF.push(bush(3 + R() * 2.5, '#3f5a2c', at(x, h(x, z) + 2.4, z))); } continue; }
    if (R() < hi) { const H = top * (.45 + R() * .55), y = h(X, Z), a = b * (.5 + R() * .22), e = b * (.45 + R() * .2); (R() < .45 ? G : A).push([X, y + H / 2 - 3, Z, a, H, e, R() < .5 ? '#c9c2b6' : '#aeb7ba']); Q.push(box(a * .5, 5, e * .5, '#b7b8b2', at(X, y + H - 1, Z)), box(b, 9, b * .92, '#c3beb2', at(X, y + 1.5, Z))); continue; }
    for (let m = 0; m < 4; m++) { if (R() < .06) continue; const x = X + (m % 2 ? 1 : -1) * b * .25, z = Z + (m > 1 ? 1 : -1) * b * .25, H = 13 + (R() * 5 | 0) * 3.3 + (R() < .12 ? 16 : 0), a = b * (.42 + R() * .07), e = b * (.4 + R() * .08), y = h(x, z); A.push([x, y + H / 2 - 3, z, a, H, e, C[R() * 6 | 0]]); if (R() < .6) Q.push(box(a * (.4 + R() * .4), 2.8, e * (.4 + R() * .5), T[R() * 4 | 0], at(x + a * .08, y + H - 1.6, z))); if (R() < .5) Q.push(cyl(1, 1, 2.2, '#c3ccd0', at(x - a * .32, y + H - 1.8, z + e * .3), 8)); }
  }
  for (const [L, m] of [[A, mat('home')], [G, mat('glass', '#8fa3a8')]]) { if (!L.length) continue; const q = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, L.length), M = new THREE.Matrix4(), c = new THREE.Color(); L.forEach(([x, y, z, a, H, e, k], i) => { q.setMatrixAt(i, M.makeScale(a, H, e).setPosition(x, y, z)); q.setColorAt(i, c.set(k)); }); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; g.add(q); }
  put(g, Q); if (LF.length) put(g, LF, skin('leaf')); road(g, sheet(h, cx, cz, w, d));
}
// 市區的柏油地面，跟著地形起伏
const sheet = (h, cx, cz, w, d, c = '#5a5c5d', up = .4) => { const G = new THREE.PlaneGeometry(w, d, Math.ceil(w / 12), Math.ceil(d / 12)).rotateX(-PI / 2), p = G.attributes.position, C = new THREE.Color(c), K = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + cx, z = p.getZ(i) + cz, k = .93 + .07 * Math.sin(x * .11) * Math.cos(z * .09); p.setXYZ(i, x, h(x, z) + up, z); K.push(C.r * k, C.g * k, C.b * k); } G.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); G.computeVertexNormals(); return G; };
// 遠方的山：把海平面擋起來，像在盆地裡
function hills(g, z, w, H, sd) { const n = 90, G = new THREE.PlaneGeometry(w, 700, n, 14).rotateX(-PI / 2), p = G.attributes.position, K = [], c = new THREE.Color('#38552f'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), t = p.getZ(i) / 700 + .5, a = Math.sin(t * PI), y = H * a * (.55 + .3 * Math.sin(x * .0021 + sd) + .2 * Math.sin(x * .0057 + sd * 2) + .08 * Math.sin(x * .017 + t * 5)); p.setY(i, y - 12); const k = .85 + .15 * Math.sin(x * .03) * Math.cos(t * 19); K.push(c.r * k, c.g * k, c.b * k); } G.translate(0, 0, z); G.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); G.computeVertexNormals(); put(g, G, skin('leaf'), false); }
const row = (h, LF, Q, x, z0, z1, gap, r, R) => { for (let z = z0; z > z1; z -= gap) { const y = h(x, z), k = r * (.85 + R() * .35); Q.push(cyl(.4, .55, 5, '#5a4a38', at(x, y + 2.4, z), 6)); LF.push(bush(k, '#3d5a2b', at(x, y + 4.6 + k * .4, z))); } };
const lanes = (g, h, Q, z0, z1, w, n) => { road(g, strip(h, [[0, z0], [0, z1]], w + 10, '#a29c92', .62)); road(g, strip(h, [[0, z0], [0, z1]], w, '#55585b', .8)); for (let i = 1; i < n; i++) { const x = (i / n - .5) * w; if (i * 2 === n) { road(g, strip(h, [[x, z0], [x, z1]], .8, '#d9a92e', .9)); continue; } for (let z = z0; z > z1; z -= 13) Q.push(box(.3, .1, 6, '#e6e6e2', at(x, h(x, z) + .88, z))); } };

// 總統府：紅磚白飾帶、左右對稱、中央高塔。朝著 +z
function office(g) {
  const B = [], W = [], K = [], H = 26, w = 140, d = 60, RD = '#a5503d', LT = '#e3dccb', bay = (x, y, z, s, a = 0) => { const m = at(x, y, z, 0, a), q = (X, Y, Z) => m.clone().multiply(at(X, Y, Z)); K.push(box(s * .56, 4.1, .5, '#2b3438', q(0, 0, .1)), prim(new THREE.CylinderGeometry(s * .28, s * .28, .5, 14, 1, false, -PI / 2, PI).rotateX(-PI / 2), '#2b3438', q(0, 2, .1))); W.push(box(s * .8, .45, .9, LT, q(0, -2.3, .3)), box(.5, 4.6, .8, LT, q(-s * .34, .1, .2)), box(.5, 4.6, .8, LT, q(s * .34, .1, .2)), box(s * .74, .55, .8, LT, q(0, 3.4, .2))); };
  B.push(box(w, H, d, RD, at(0, H / 2, -d / 2))); W.push(box(w + 3, 3.4, d + 3, '#cfc7b6', at(0, 1.2, -d / 2)), box(w + 2.4, 1.3, d + 2.4, LT, at(0, H + .4, -d / 2)));
  for (const y of [9.6, 16.8, 23.8]) W.push(box(w + .9, .7, d + .9, LT, at(0, y, -d / 2)));
  for (const y of [5.9, 13, 20.2]) { for (let x = -54; x <= 54; x += 6.75) if (Math.abs(x) > 13) bay(x, y, .1, 6.2); for (let i = 0; i < 8; i++) for (const s of both) bay(s * (w / 2 + .1), y, -7 - i * 6.6, 6, s * PI / 2); }
  put(g, [prim(new THREE.CylinderGeometry(.6, .7071, 1, 4).rotateY(PI / 4).scale(w - 4, 7, d - 4), '#5d6a63', at(0, H + 4.4, -d / 2))], skin('tile'));
  // 兩端的角樓
  for (const s of both) { const x = s * (w / 2 - 6); B.push(box(17, 34, 17, RD, at(x, 17, -4))); for (const y of [9.6, 16.8, 23.8, 30]) W.push(box(17.8, .7, 17.8, LT, at(x, y, -4))); W.push(box(19, 1.4, 19, LT, at(x, 34.4, -4)), prim(new THREE.CylinderGeometry(.2, .7071, 1, 4).rotateY(PI / 4).scale(17, 9, 17), '#5d6a63', at(x, 39.4, -4)), cyl(.25, .4, 6, LT, at(x, 46, -4), 6)); for (const y of [5.9, 13, 20.2, 27]) for (const o of [-4.2, 4.2]) bay(x + o, y, 4.6, 5.6); }
  // 中央門廳與高塔
  B.push(box(28, 31, 16, RD, at(0, 15.5, 1)), box(15, 62, 15, RD, at(0, 31, 1))); W.push(box(30, 1.4, 18, LT, at(0, 31.4, 1))); for (const y of [9.6, 16.8, 23.8]) W.push(box(28.8, .7, 16.8, LT, at(0, y, 1))); for (const y of [38, 44.5, 51, 57]) W.push(box(15.8, .8, 15.8, LT, at(0, y, 1)));
  for (const x of [-10, 10]) for (const y of [13, 20.2, 27]) bay(x, y, 9.2, 5.6); for (const y of [13, 20.2, 27]) bay(0, y, 9.2, 7); for (const y of [41, 47.6, 54]) for (const [a, X, Z] of [[0, 0, 8.6], [PI / 2, 7.6, 1], [-PI / 2, -7.6, 1]]) bay(X, y, Z, 6.4, a);
  for (const x of both) for (const z of both) W.push(box(2.2, 31, 2.2, LT, at(x * 7.2, 46.6, 1 + z * 7.2))); W.push(box(17.4, 1.6, 17.4, LT, at(0, 62.6, 1)), box(12, 5, 12, '#cbbfa9', at(0, 66, 1)), prim(new THREE.CylinderGeometry(.12, .7071, 1, 4).rotateY(PI / 4).scale(13, 7, 13), '#5d6a63', at(0, 72, 1)), cyl(.18, .3, 13, '#d9dcd8', at(0, 81, 1), 6));
  // 門廊：白色柱子與車道
  W.push(box(24, 1.4, 12, LT, at(0, 9.8, 14)), box(26, .6, 13, '#bdb6a6', at(0, .6, 14))); for (const x of [-10.5, -5.5, 5.5, 10.5]) W.push(cyl(.9, 1, 8.6, LT, at(x, 5, 19), 12)); K.push(box(8, 7, .5, '#20282c', at(0, 4.4, 9.3)));
  put(g, B, skin('wall')); put(g, W); put(g, K, glass);
}
export function gov({ h }) {
  const g = new THREE.Group(), Q = [], LF = [], R = rng(71), o = new THREE.Group(); office(o); o.position.set(0, h(0, -400), -400); g.add(o);
  lanes(g, h, Q, -40, -330, 44, 10); road(g, strip(h, [[-150, -352], [150, -352]], 40, '#55585b', .84)); road(g, strip(h, [[-130, -381], [130, -381]], 16, '#6b8a45', .7));
  for (let i = -11; i <= 11; i++) Q.push(box(1.1, .12, 9, '#e8e8e4', at(i * 1.95, h(i * 1.95, -322) + .92, -322)));
  for (const s of both) { row(h, LF, Q, s * 31, -52, -322, 17, 4.4, R); row(h, LF, Q, s * 42, -60, -322, 21, 4, R); for (let z = -70; z > -320; z -= 48) { const x = s * 26, y = h(x, z); Q.push(cyl(.14, .2, 9, '#8d9599', at(x, y + 4.4, z), 6), box(3.4, .18, .3, '#8d9599', at(x - s * 1.6, y + 8.8, z)), box(1, .2, .5, '#f3ecd0', at(x - s * 3, y + 8.65, z))); } for (let i = 0; i < 11; i++) { const x = s * (62 - i * 4.6), y = h(x, -372); Q.push(cyl(.5, .5, 1, '#d8d4c8', at(x, y + .9, -371), 8)); } }
  // 路上的軍用拒馬與車輛
  for (const [x, z] of [[-14, -288], [-7, -290], [0, -289], [7, -290], [14, -288]]) { const y = h(x, z) + 1; for (const e of [-1.6, 1.6]) Q.push(box(.18, 1.9, .18, '#c4392c', at(x + e, y + .8, z, .6)), box(.18, 1.9, .18, '#e8e8e4', at(x + e, y + .8, z, -.6))); Q.push(box(4, .2, .2, '#e8e8e4', at(x, y + 1.2, z))); }
  for (const [x, z, a, c] of [[-24, -90, PI / 2, 0], [-24, -106, PI / 2, 2], [24, -132, PI / 2, 1], [24, -190, PI / 2, 5], [-24, -236, PI / 2, 3]]) Q.push(...car(x, h(x, z) + .8, z, a, CARS[c]));
  // 左邊是公園：草地、步道、大樹；右邊是機關大樓
  road(g, strip(h, [[-122, -60], [-122, -318]], 140, '#6d8a47', .62)); for (const x of [-122]) road(g, strip(h, [[-52, -110], [x, -170], [-186, -240]], 6, '#c9bda6', .75)); for (let i = 0; i < 46; i++) { const x = -60 - R() * 128, z = -66 - R() * 246, r = 4 + R() * 2.6; if (Math.abs(z + 170 - (x + 122) * .95) < 9) continue; Q.push(cyl(.45, .6, 5, '#5a4a38', at(x, h(x, z) + 2.4, z), 6)); LF.push(bush(r, ['#3d5a2b', '#4d6e34'][i % 2], at(x, h(x, z) + 5.4 + r * .3, z))); }
  put(g, Q); put(g, LF, skin('leaf')); const all = (x, z, b) => z + b > -40 && Math.abs(x) < 70 || x > -204 - b && x < 60 + b && z + b > -326 || Math.abs(x) < 160 + b && z + b > -478 && z < -326 + b || Math.hypot(x, z) < 100;
  city(g, h, [0, -520, 1400, 1060], { sd: 31, keep: all, hi: .1, top: 74 }); return g;
}

// 台北車站：方正的大樓，四面方窗、中間玻璃帷幕，橘紅色大屋頂
export function station({ h }) {
  const g = new THREE.Group(), B = [], Q = [], K = [], RF = [], R = rng(13), w = 124, d = 96, H = 30, c = '#b98f72', y0 = h(0, 0);
  B.push(box(w, H + 6, d, c, at(0, H / 2 - 3, 0))); Q.push(box(w + 8, 1.2, d + 8, '#b7aea0', at(0, .2, 0)), box(w + 3, 2.2, d + 3, '#d9cdbb', at(0, H + .8, 0)), box(w + 2, 1.2, d + 2, '#d9cdbb', at(0, 8.4, 0)));
  for (const [a, L, D] of [[0, w, d], [PI, w, d], [PI / 2, d, w], [-PI / 2, d, w]]) { const m = new THREE.Matrix4().makeRotationY(a), q = (x, y, z) => m.clone().multiply(at(x, y, z)), mid = L * .2, z = D / 2; K.push(box(mid * 2, H - 10, .5, '#3a5560', q(0, H / 2 + 4, z + .1)), box(L * .84, 6, .5, '#26343b', q(0, 4, z + .1))); for (let i = -6; i <= 6; i++) Q.push(box(.4, H - 10, .4, '#c9d0d0', q(i * mid / 6, H / 2 + 4, z + .5))); for (const y of [14, 19.5, 25]) Q.push(box(mid * 2, .4, .4, '#c9d0d0', q(0, y, z + .5))); for (let i = -4; i <= 4; i++) Q.push(cyl(1, 1, 8, '#cbbfae', q(i * L * .1, 4, z + 5), 10)); Q.push(box(L * .88, 1.2, 7, '#cdbfa9', q(0, 8.4, z + 3)));
    const n = Math.round(L * .27 / 5); for (const s of both) for (let i = 0; i < n; i++) for (const y of [12.5, 17.5, 22.5, 27]) { const x = s * (mid + 4 + i * 5); K.push(box(3, 3, .4, '#2d3a40', q(x, y, z + .1))); Q.push(box(3.8, .3, .7, '#d8c9b4', q(x, y - 1.8, z + .2))); } }
  // 四坡大屋頂：下緣外伸，上面再收一層
  const fr = (a, b, k, y, t, col) => RF.push(prim(new THREE.CylinderGeometry(.7071 * t, .7071, 1, 4).rotateY(PI / 4).scale(a, k, b), col, at(0, y + k / 2, 0))); fr(w + 16, d + 16, 11, H + 1.6, .66, '#b5502f'); put(g, [box(w * .74, 5, d * .74, '#d9cdbb', at(0, H + 14, 0))]); fr(w * .84, d * .84, 12, H + 16, .3, '#b5502f'); Q.push(box(w * .3, 1.4, 3, '#8f3d25', at(0, H + 28.4, 0)));
  for (const x of both) for (const z of both) Q.push(box(2, 3, 2, '#8f3d25', at(x * (w / 2 + 7), H + 3, z * (d / 2 + 7))));
  // 站前廣場、計程車、行道樹
  const LF = [], P = h; road(g, strip(P, [[0, -110], [0, 190]], 190, '#6b6c6a', .42)); road(g, strip(P, [[0, 55], [0, 122]], 150, '#a7a29a', .5)); for (let i = 0; i < 15; i++) for (let k = 0; k < 6; k++) if ((i + k) % 2) Q.push(box(9.6, .1, 9.6, '#7e7b76', at(-67 + i * 9.6, P(-67 + i * 9.6, 64 + k * 9.6) - y0 * 0 + .6, 64 + k * 9.6))); for (let i = 0; i < 9; i++) Q.push(...car(-52 + i * 7, P(-52 + i * 7, 128) + .7, 128, 0, '#e8b520')); row(P, LF, Q, -70, 118, 58, 12, 3.4, R); row(P, LF, Q, 70, 118, 58, 12, 3.4, R);
  put(g, B, skin('wall')); put(g, K, glass); put(g, RF, skin('tile')); put(g, Q); put(g, LF, skin('leaf')); return g;
}
// 站前的高樓：玫瑰色石材、逐層內收、尖頂
export function spire() { const g = new THREE.Group(), m = mat('home', '#c9a097'), Q = []; put(g, [box(52, 24, 52, '#fff', at(0, 8, 0)), box(38, 196, 38, '#fff', at(0, 94, 0)), box(30, 30, 30, '#fff', at(0, 204, 0)), box(22, 14, 22, '#fff', at(0, 224, 0))], m); for (const s of both) for (const e of both) Q.push(box(5, 200, 5, '#b98d84', at(s * 18, 96, e * 18))); Q.push(prim(new THREE.CylinderGeometry(.05, .7071, 1, 4).rotateY(PI / 4).scale(21, 20, 21), '#8f6f69', at(0, 241, 0)), cyl(.3, .5, 16, '#c9ccca', at(0, 256, 0), 6)); put(g, Q); return g; }
export const town = (w, d, sd, o) => ({ h }) => { const g = new THREE.Group(); city(g, h, [0, 0, w, d], { sd, ...o }); return g; };
export const lane = (z0, z1, sd) => ({ h }) => { const g = new THREE.Group(); road(g, strip(h, [[0, z0 - 30], [0, z1 + 14]], 128, '#6b6c6a', .42)); street(g, h, 0, z0, z1, sd, mat('home')); return g; };

// 從象山看 101：近處是樹，山下是信義區，後面整片市區
export function tower({ h }) {
  const g = new THREE.Group(), Q = [], LF = [], R = rng(23), t = buildTower101(), X = -150, Z = -900; t.position.set(X, h(X, Z) - 2, Z); t.rotation.y = .5; g.add(t);
  const y = h(X + 52, Z + 16); put(g, [box(60, 28, 70, '#fff', at(X + 58, y + 12, Z + 24, 0, .5))], mat('glass', '#7f9a98')); Q.push(prim(new THREE.CylinderGeometry(30, 30, 58, 20, 1, false, 0, PI).rotateZ(PI / 2).rotateY(PI / 2).scale(1, .32, 1), '#93a9a6', at(X + 58, y + 26, Z + 24, 0, .5)));
  // 信義區高樓：玻璃帷幕，斜頂、階梯頂
  const G = [], P = []; for (const [x, z, a, b, H, k] of [[-330, -960, 48, 40, 266, 1], [-262, -780, 44, 40, 128, 0], [-60, -1040, 52, 42, 168, 0], [70, -960, 46, 44, 142, 1], [150, -860, 50, 40, 112, 0], [-420, -840, 46, 40, 146, 0], [-500, -1000, 44, 44, 176, 1], [250, -1010, 48, 44, 156, 0], [330, -900, 42, 40, 118, 1], [-20, -770, 54, 40, 84, 0], [-590, -880, 44, 38, 120, 0], [440, -1040, 46, 42, 138, 0]]) { const y = h(x, z); (k ? G : P).push(box(a, H, b, '#fff', at(x, y + H / 2 - 4, z)), box(a * .72, 12, b * .72, '#fff', at(x, y + H + 1, z))); Q.push(box(a + 1, 1.4, b + 1, '#a9b3b3', at(x, y + H - 3.4, z)), box(a * 1.35, 14, b * 1.4, '#c2c4be', at(x, y + 3, z))); }
  put(g, G, mat('glass', '#7d929b')); put(g, P, mat('glass', '#a8aca6'));
  // 山坡上的樹和石階步道
  for (let i = 0; i < 150; i++) { const a = PI + (R() - .5) * 2.5, d = 84 + R() * 170, x = Math.sin(a) * d, z = Math.cos(a) * d, r = 4 + R() * 3; Q.push(cyl(.4, .6, 6, '#54442f', at(x, h(x, z) + 2, z), 6)); LF.push(bush(r, ['#35512a', '#44632f', '#2f4a26'][i % 3], at(x, h(x, z) + 4.6 + r * .3, z))); }
  put(g, Q); put(g, LF, skin('leaf')); const keep = (x, z, b) => z > -330 || Math.hypot(x - X - 20, z - Z) < 100 + b || [[-330, -960], [-262, -780], [-60, -1040], [70, -960], [150, -860], [-420, -840], [-500, -1000], [250, -1010], [330, -900], [-20, -770], [-590, -880], [440, -1040]].some(q => Math.hypot(x - q[0], z - q[1]) < 34 + b * .6);
  city(g, h, [0, -930, 1980, 1240], { sd: 47, s: 66, hi: .2, top: 92, keep }); return g;
}
// 戰車場：中間一條大馬路，兩邊人行道
export function avenue({ h }) {
  const g = new THREE.Group(), Q = [], LF = [], R = rng(5); road(g, sheet(h, 0, -90, 1260, 1100, '#75766f', .2)); lanes(g, h, Q, 460, -630, 52, 10);
  for (const s of both) { row(h, LF, Q, s * 36, 440, -600, 40, 3.4, R); for (let z = 420; z > -600; z -= 90) Q.push(cyl(.14, .2, 9, '#8d9599', at(s * 31, h(s * 31, z) + 4.4, z), 6)); for (const x of [230, 420]) { road(g, strip(h, [[s * x, 460], [s * x, -630]], 20, '#5a5c5e', .5)); for (let z = 430; z > -600; z -= 13) Q.push(box(.3, .1, 6, '#e6e6e2', at(s * x, h(s * x, z) + .66, z))); } }
  for (const z of [330, 130, -70, -270, -470]) { road(g, strip(h, [[-630, z], [630, z]], 18, '#5a5c5e', .56)); for (const s of both) for (let i = -5; i <= 5; i++) Q.push(box(1.1, .1, 4, '#e8e8e4', at(i * 4.4, h(i * 4.4, z + s * 13) + .95, z + s * 13))); }
  // 河堤
  for (let x = -640; x < 640; x += 20) Q.push(box(20.4, 3, 1.4, '#a9a79e', at(x + 10, h(x + 10, -644) + 1, -644))); put(g, Q); put(g, LF, skin('leaf')); return g;
}
// 對岸的市區：把海面變成淡水河
export function bank() { const g = new THREE.Group(), y = () => 4; put(g, [box(3400, 12, 520, '#7f8a6c', at(0, -2.4, 0)), box(3400, 7, 3, '#b3b1a8', at(0, 3, 259))]); city(g, y, [0, -10, 3300, 440], { sd: 61, s: 68, hi: .3, top: 96 }); return g; }
export const ring = (z, w, H, sd) => () => { const g = new THREE.Group(); hills(g, z, w, H, sd); return g; };
