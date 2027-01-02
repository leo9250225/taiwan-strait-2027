// 聯合作戰的花蓮、沖繩：灘頭旁邊的街道與聚落，照參考照片簡化。招牌只有一般行業名稱，不放真實店名與標誌
import * as THREE from 'three';
import { at, box, cyl, ball, cone, prim } from './aircraft.js';
import { cityMat } from './world.js';
import { put, skin, bush, car, rng, village, town, TOWN } from './sites.js';
const PI = Math.PI, W = '#ffffff', CARS = ['#e8e8e4', '#d5d8d8', '#2e3438', '#33506e', '#8f2f28', '#b9bfc2'];
// 直式招牌：一張小畫布畫 16 面，再貼到街邊
const WORD = [['麻糬', '#c8262c'], ['米行', '#f0c62e'], ['水果', '#eef3ee'], ['牙醫', '#1f7f86'], ['麵館', '#f1e7c8'], ['藥局', '#1c8a5a'], ['書局', '#2659a5'], ['五金', '#e4572e'], ['花店', '#f3d9e2'], ['茶行', '#2c6a3f'], ['海鮮', '#1a63a8'], ['民宿', '#efe3cf'], ['理髮', '#f4f4f0'], ['早餐', '#f2b32a'], ['眼鏡', '#22466e'], ['冰店', '#cf2f73']];
let signT; const signs = () => signT ||= (() => {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  WORD.forEach(([w, b], i) => { const x = i * 64; g.fillStyle = b; g.fillRect(x, 0, 64, 256); const q = new THREE.Color(b), dk = q.r * .3 + q.g * .6 + q.b * .1 > .4; g.fillStyle = dk ? '#1d2328' : '#fff'; g.fillRect(x + 6, 8, 52, 3); g.fillRect(x + 6, 245, 52, 3); g.font = '900 50px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif'; g.fillText(w[0], x + 32, 88); g.fillText(w[1], x + 32, 164); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, roughness: .7, side: 2 });
})();
// 沿著地面鋪的一條帶子：馬路、標線、沙灘。pts：中線 [x, z]，w：寬
const strip = (h, pts, w, c, up, k = 1) => {
  const V = [], I = [], K = [], C = new THREE.Color(c), L = []; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = pts[i], [p, q] = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(p - a, q - b) / 7)); for (let j = 0; j < n; j++) L.push([a + (p - a) * j / n, b + (q - b) * j / n]); } L.push(pts.at(-1));
  L.forEach(([x, z], i) => { const [a, b] = L[Math.max(0, i - 1)], [p, q] = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(p - a, q - b) || 1, nx = -(q - b) / l, nz = (p - a) / l; for (let s = 0; s <= 4; s++) { const o = (s / 4 - .5) * w, X = x + nx * o, Z = z + nz * o; V.push(X, h(X, Z) + up, Z); K.push(C.r * k, C.g * k, C.b * k); if (i && s) { const e = i * 5 + s; I.push(e - 6, e - 5, e - 1, e - 1, e - 5, e); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; if (N.getY(0) < 0) { for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.setIndex(I); g.computeVertexNormals(); } return g;
};
const flat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), road = (g, geo) => { const m = new THREE.Mesh(geo, flat); m.receiveShadow = true; g.add(m); };
// 棕櫚樹：微彎的灰褐樹幹、往外垂的鋸齒羽葉
const frond = (() => { const V = [], N = 7, P = i => { const t = i / N; return [t * 4.3, .9 * Math.sin(t * 2.1) - 2.3 * t * t, .62 * Math.sin(Math.PI * Math.min(1, t * .9 + .12))]; }; for (let i = 0; i < N; i++) { const [a, b, w] = P(i), [c, d, u] = P(i + 1); for (const s of [-1, 1]) V.push(a, b, 0, c, d, 0, c + .1, d - u * .5, s * u, a, b, 0, c + .1, d - u * .5, s * u, (a + c) / 2 - .05, (b + d) / 2 - w * .55, s * w * 1.05); } const g = new THREE.BufferGeometry(), B = V.slice(); for (let i = 0; i < V.length; i += 9) B.push(...V.slice(i + 6, i + 9), ...V.slice(i + 3, i + 6), ...V.slice(i, i + 3)); g.setAttribute('position', new THREE.Float32BufferAttribute(B, 3)); g.computeVertexNormals(); return g; })();
const palm = (x, y, z, s, a) => { const Q = [], bx = k => .9 * s * (k / 4) ** 2; for (let i = 0; i < 4; i++) { const p = bx(i), q = bx(i + 1); Q.push(cyl((.21 - i * .022) * s, (.25 - i * .022) * s, 2.24 * s, i % 2 ? '#94866f' : '#887a64', at(x + (p + q) / 2, y + (1.05 + i * 2.1) * s, z, 0, 0, -Math.atan2(q - p, 2.1 * s)), 7)); } const X = x + bx(4), Y = y + 8.5 * s; Q.push(ball(.34 * s, '#6f7f3c', at(X, Y, z))); for (let i = 0; i < 13; i++) Q.push(prim(frond.clone(), ['#4f7434', '#5f8740', '#436530', '#6d9148'][(i * 3) % 4], at(X, Y + .1 * s, z, 0, a + i * 2.4, i % 3 === 0 ? .38 : i % 3 === 1 ? .05 : -.3, s * (.86 + i % 4 * .07)))); return Q; };
const shopM = () => shopM.m ||= cityMat(3.4, 3.2, { color: '#fff', vertexColors: true, roughness: .86, metalness: .02 });

// 花蓮：筆直四線道一路通到海，兩邊三四層老街屋、密密的直式招牌，路底是磚紅色拱窗大樓
function street(g, h, cx, z0, z1, sd, plain) {
  const R = rng(sd), B = [], Q = [], TP = [], SP = [], SU = [], H = (x, z) => h(x, z), mid = [[cx, z0], [cx, z1]];
  road(g, strip(h, mid, 34, '#8d8a84', .5)); road(g, strip(h, mid, 24, '#5d5f61', .66)); for (const o of [-.35, .35]) road(g, strip(h, mid.map(([x, z]) => [x + o, z]), .28, '#d9a92e', .74)); for (const o of [-6, 6]) for (let z = z0; z < z1 - 6; z += 12) Q.push(box(.22, .1, 5, '#e6e6e2', at(cx + o, H(cx + o, z + 3) + .74, z + 3)));
  for (let z = z0 + 60; z < z1; z += 120) for (let i = -5; i <= 5; i++) Q.push(box(1.1, .1, 3.6, '#e8e8e4', at(cx + i * 2.1, H(cx, z) + .74, z)));
  for (const s of [-1, 1]) for (let z = z0 + 6; z < z1 - 8;) {
    const w = 8 + R() * 6, d = 16 + R() * 8, f = [5, 6, 0, 2, 1, 3, 4][(R() * 3 | 0) * 2 + (z * 7.3 % 3 | 0)] ?? 4, T = TOWN[f], x = cx + s * (17.5 + d / 2), zz = z + w / 2, y = H(x, zz), c = ['#e9e8e2', '#dcdad2', '#c9c7c0', '#d8cfbf', '#bfc4c4'][R() * 5 | 0], face = cx + s * 17.3;
    { const [a, b] = town(d, T, w - .3, f, at(x, y, zz), c, 1); B.push(a); Q.push(b); } TP.push(box(d + .3, .9, w - .1, '#fff', at(x, y + T + .44, zz))); Q.push(box(d * .34, 2.5, w * .42, R() < .4 ? '#8a8f86' : '#bdb9ae', at(x + s * 2, y + T + 1.9, zz)), box(2.6, .25, w - .8, ['#3d6d58', '#b8452f', '#7f8a90', '#d5cfc0'][R() * 4 | 0], at(face - s * 1.3, y + 3.4, zz, 0, 0, s * .12)));
    if (R() < .5) Q.push(cyl(.9, .9, 1.8, '#b9c4ca', at(x - s * 3, y + T + 1.8, zz + 2), 9)); if (R() < .4) Q.push(box(d * .5, .2, w * .7, '#8a9a94', at(x - s * 4, y + T + 3, zz, 0, 0, s * .1)));
    // 招牌：正面朝著街的兩頭
    for (let k = 0, n = 1 + (R() * 2.4 | 0); k < n; k++) { const i = R() * 16 | 0, sh = 4.6 + R() * 3.4, sw = sh * .27, X = face - s * (1.2 + sw / 2 + R() * .5), Z = z + 1 + (w - 2) * (k + R() * .5) / n, Y = y + 4 + R() * Math.max(.5, T - sh - 1), a = i / 16, b = (i + 1) / 16; for (const e of [1, -1]) { const l = X - sw / 2 * e, r = X + sw / 2 * e; for (const [px, py, u, v] of [[l, Y, a, 0], [r, Y, b, 0], [r, Y + sh, b, 1], [l, Y, a, 0], [r, Y + sh, b, 1], [l, Y + sh, a, 1]]) { SP.push(px, py, Z + e * .12); SU.push(u, v); } } Q.push(box(1.4, .12, .12, '#6d7478', at(face - s * .7, Y + sh * .7, Z))); }
    if (R() < .8) Q.push(...car(cx + s * 13.6, H(cx + s * 13.6, zz) + .6, zz, PI / 2, CARS[R() * 6 | 0])); if (R() < .5) Q.push(box(.5, 1, 1.7, ['#3a4046', '#b23a2e', '#d8d8d4'][R() * 3 | 0], at(cx + s * 15.6, H(cx + s * 15.6, zz) + 1.1, zz + 1))); if (R() < .16) Q.push(...palm(cx + s * 15.4, H(cx + s * 15.4, z), z, .8, R() * 6)); z += w;
  }
  for (const [o, z, c] of [[-4, z0 + 90, 0], [4, z0 + 210, 3], [-8, z0 + 330, 1]]) if (z < z1) Q.push(...car(cx + o, H(cx + o, z) + .7, z, PI / 2, CARS[c]));
  for (let z = z0 + 52; z < z1; z += 120) for (const s of [-1, 1]) { const x = cx + s * 14.8, y = H(x, z); Q.push(cyl(.14, .18, 7, '#9aa3a6', at(x, y + 3.5, z), 6), box(7, .16, .16, '#9aa3a6', at(x - s * 3.5, y + 6.8, z)), box(3, 1, .5, '#2f8a72', at(x - s * 6, y + 6.7, z)), ball(.26, '#ff5a3c', at(x - s * 7, y + 6.7, z - .3))); }
  // 路底：磚紅色大樓，兩個大拱窗
  if (!plain) { const y = H(cx, z0 - 34); B.push(box(58, 22, 18, '#dcd6cc', at(cx, y + 7, z0 - 36))); for (const e of [-1, 1]) { Q.push(box(60, 7, 1.2, '#b0604f', at(cx, y + 17, z0 - 36 + e * 9.4)), box(60, 1, 20, '#c9bdb0', at(cx, y + 21, z0 - 36))); for (const x of [-29, 0, 29]) Q.push(box(5, 21, 1.4, '#a85848', at(cx + x, y + 8, z0 - 36 + e * 9.5))); for (const x of [-14.5, 14.5]) for (const [k, l] of [[11, 0], [9.4, 1], [6.4, 2]]) for (const q of [-1, 1]) Q.push(box(Math.max(.5, 12 - k), 1.5, 1.3, '#b0604f', at(cx + x + q * (k + (12 - k) / 2), y + 9.4 + l * 1.5, z0 - 36 + e * 9.4))); } }
  put(g, B, plain || shopM()); put(g, TP, shopM()); put(g, Q); const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(SU, 2)); G.computeVertexNormals(); g.add(new THREE.Mesh(G, signs()));
}
// 街後面一片低矮街屋
function blocks(g, h, cx, cz, w, d, n, sd, C = ['#e6e5df', '#d6d4cc', '#c9cbc8', '#ddd2c0'], RF = ['#a9aca9', '#8f9a94', '#9d5b48', '#5f7f78'], low = 0) {
  const R = rng(sd), B = [], Q = [], LF = [], TP = [], TN = [], S = low ? 40 : 52, nx = Math.max(2, Math.round(w / S)), nz = Math.max(2, Math.round(d / S)), ox = cx - w / 2, oz = cz - d / 2, bend = z => Math.sin((z - oz) * .011 + sd) * (low ? 16 : 5);
  // 巷子：橫的直的，跟著地形，房子沿著巷子擠在一起
  for (let i = 0; i <= nx; i++) road(g, strip(h, Array.from({ length: 7 }, (_, k) => { const z = oz + d * k / 6; return [ox + i * w / nx + bend(z), z]; }), i % 3 ? 4.4 : 7, '#74767a', .34)); for (let k = 0; k <= nz; k++) { const z = oz + k * d / nz; road(g, strip(h, [[ox + bend(z), z], [ox + w + bend(z), z]], 4.4, '#7b7d80', .3)); }
  const per = n / (nx * nz); for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const W = w / nx - 8, D = d / nz - 8, X0 = ox + i * w / nx + 4, Z0 = oz + k * d / nz + 4, m = Math.max(2, Math.round(Math.sqrt(per * 1.6))), q = Math.max(1, Math.round(per / m)); if (R() < .07) { for (let e = 0; e < 5; e++) { const x = X0 + R() * W + bend(Z0), z = Z0 + R() * D; LF.push(bush(3 + R() * 2.4, '#3f5a2c', at(x, h(x, z) + 2, z))); } continue; }
    for (let a = 0; a < m; a++) for (let b = 0; b < q; b++) { if (R() < .1) continue; const sw = W / m, sd2 = D / q, x = X0 + (a + .5) * sw + (R() - .5) * 2, z = Z0 + (b + .5) * sd2 + (R() - .5) * 2, xx = x + bend(z), fc = low ? 0 : [6, 0, 5, 1, 3, 4, 2, 6][R() * 8 | 0], H = low ? 3.6 + (R() < .3 ? 3.2 : 0) + (R() < .06 ? 6.4 : 0) : TOWN[fc], aw = sw * (.72 + R() * .3), bw = sd2 * (.62 + R() * .3), y = h(xx, z), r = (R() - .5) * (low ? .3 : .08), c = RF[R() * RF.length | 0]; { const k = C[R() * C.length | 0]; if (low) B.push(box(aw, H + 5, bw, k, at(xx, y + H / 2 - 2, z, 0, r))); else { const [a, b] = town(aw, H, bw, fc, at(xx, y, z, 0, r)); B.push(a); Q.push(b); } }
      if (low && R() < .5) for (const e of [-1, 1]) Q.push(box(aw + 1, .35, bw * .56, c, at(xx, y + H + 1.1, z + e * bw * .25, e * .32, r))); else { TP.push(box(aw + .3, .9, bw + .3, '#fff', at(xx, y + H + .44, z, 0, r))); if (R() < .12) TN.push(box(aw * .9, .16, bw * .6, c, at(xx, y + H + 3.1, z - bw * .1, .07, r))); if (R() < .6) Q.push(box(aw * .28, 2.3, bw * .28, ['#b9b5aa', '#a8a49a', '#c6c0b2'][R() * 3 | 0], at(xx + aw * .2, y + H + 1.9, z - bw * .2, 0, r))); } if (R() < .35) Q.push(cyl(.8, .8, 1.6, '#b9c4ca', at(xx - aw * .25, y + H + 1.6, z), 8)); if (R() < (low ? .4 : .16)) { const t = z + sd2 * .46; LF.push(bush(1.8 + R() * 1.5, '#4d6a33', at(xx + aw * .4, h(xx, t) + 1, t))); } } }
  put(g, B, shopM()); if (TP.length) put(g, TP, shopM()); if (TN.length) put(g, TN, skin('fab')); put(g, Q); if (LF.length) put(g, LF, skin('leaf'));
}
function hualien(g, h, touch) {
  street(g, h, 0, 1370, 1370 + (touch ? 330 : 480), 41); for (const s of [-1, 1]) { blocks(g, h, s * 146, touch ? 1540 : 1610, 190, touch ? 320 : 460, touch ? 110 : 210, 7 + s); blocks(g, h, s * 1300, 700, touch ? 330 : 420, touch ? 420 : 560, touch ? 150 : 330, 31 + s); }
  // 礫石灘後面的步道與椰子樹
  const Q = [], R = rng(5); for (const s of [-1, 1]) road(g, strip(h, [[s * 980, 205], [s * 1300, 200], [s * 1700, 215]], 9, '#a7a29a', .5)); for (let i = 0; i < 44; i++) { const s = i % 2 ? 1 : -1, x = s * (960 + R() * 760), z = 225 + R() * 26; Q.push(...palm(x, h(x, z), z, .9 + R() * .5, R() * 6)); } put(g, Q);
}

// 沖繩：照與那國島的照片，白牆灰瓦的海邊聚落、弧形白沙灘、防波堤、墨綠樹丘、沿海公路
function okinawa(g, h, touch) {
  const Q = [], R = rng(23), LF = [];
  // 右邊聚落：白與灰的水泥平房，少數紅、綠屋頂
  blocks(g, h, 1270, 530, 600, touch ? 420 : 520, touch ? 260 : 520, 91, ['#f1f0ea', '#e4e3dc', '#cfcfc8', '#efe6c8', '#dfe5e6'], ['#8f938f', '#a4a6a0', '#c9ccca', '#7d8683', '#b04a38', '#3f8f78', '#d5dcdc'], 1); { const v = village(rng(77), .62, touch ? 24 : 40, 230, 150)({ h: (x, z) => h(x - 1230, z + 720) }); v.position.set(-1230, 0, 720); g.add(v); }
  // 弧形沙灘（內港那一側更白）、防風林、沿海公路
  road(g, strip(h, [[930, 246], [1100, 236], [1300, 232], [1500, 238], [1720, 262]], 8, '#6a6c6d', .55)); road(g, strip(h, [[-930, 246], [-1230, 236], [-1560, 250]], 8, '#6a6c6d', .55));
  for (let i = 0; i < (touch ? 60 : 110); i++) { const s = i % 3 ? 1 : -1, x = s * (930 + R() * 780), z = 212 + R() * 14; LF.push(bush(2.2 + R() * 1.6, '#3f5a2c', at(x, h(x, z) + 1, z))); }
  // 防波堤：兩道，中間留船的出入口
  const wall = (x0, x1, z) => { for (let x = x0; x < x1; x += 14) { Q.push(box(14.4, 9, 11, '#cbbfa6', at(x, -1, z + Math.sin(x * .01) * 10))); if (R() < .8) for (let k = 0; k < 2; k++) Q.push(box(3.4, 3.4, 3.4, '#b5ab97', at(x + R() * 12 - 6, .4 + R(), z - 9 + Math.sin(x * .01) * 10 - R() * 3, R(), R() * 3, R()))); } }; wall(900, 1240, -190); wall(1300, 1800, -190); Q.push(cyl(2, 2.6, 9, '#f2f2ec', at(1296, 7, -190), 12), cone(2.4, 2, '#c33a2c', at(1296, 12.4, -190), 12)); for (let i = 0; i < 9; i++) Q.push(box(15, 6, 6, '#cbbfa6', at(905 + i * 2, -1, -176 + i * 15, 0, PI / 2)));
  // 漁船
  for (const [x, z, a] of [[1130, -110, .3], [1210, -70, 1.2], [1420, -120, -.4], [1500, -80, .8]]) Q.push(box(11, 2, 3.4, '#f0f1ee', at(x, .8, z, 0, a)), box(3.4, 2.6, 2.4, '#dfe5e6', at(x, 2.6, z, 0, a)), box(11.2, .4, 3.6, '#2f6fa0', at(x, 1.7, z, 0, a)));
  // 左邊伸出海岸的墨綠樹丘
  for (let i = 0; i < (touch ? 90 : 190); i++) { const a = R() * PI * 2, d = Math.sqrt(R()), x = -1240 + Math.cos(a) * d * 250, z = 330 + Math.sin(a) * d * 100; LF.push(bush(4 + R() * 3.4, ['#35502a', '#2f4a27', '#41602f'][i % 3], at(x, h(x, z) + 1 + (1 - d) * 7, z))); }
  for (let i = 0; i < 26; i++) { const s = i % 3 ? 1 : -1, x = s * (950 + R() * 700), z = 258 + R() * 12; Q.push(...palm(x, h(x, z), z, .8 + R() * .5, R() * 6)); } put(g, LF, skin('leaf')); put(g, Q);
}
export { strip, road, street, blocks, palm };
export function coast(mp, h, touch) { const g = new THREE.Group(); (mp === 'oki' ? okinawa : hualien)(g, h, touch); return g; }
