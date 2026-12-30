// 金門、馬祖小戰場的地景：金門海灘（軌條砦、碉堡、木麻黃）、馬祖漁港。海平面在 y = -y0。建築只是背景
import * as THREE from 'three';
import { sides, railGeo, railMat } from './photo-side.js';
import { at, box, cyl, ball, cone, prim } from './aircraft.js';
import { put, skin, bush, car, rng, village, lit } from './sites.js';
import { strip, road } from './coast.js';
import { pods } from './hualien.js';
import { mole, beacon, poly } from './west.js';
const PI = Math.PI, both = [-1, 1], WH = '#f1f2ee', mul = (m, ...a) => m.clone().multiply(at(...a));
const add = (g, o, x, y, z, a = 0) => { o.position.set(x, y, z); o.rotation.y = a; g.add(o); return o; };
// 一排排斜插向海的軌條砦
function rails(g, h, P) { const m = new THREE.InstancedMesh(railGeo(), railMat(), P.length), q = new THREE.Matrix4(); P.forEach(([x, z, s, a], i) => m.setMatrixAt(i, q.copy(at(x, h(x, z) - .1, z, 0, a)).scale(new THREE.Vector3(s, s, s)))); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.keep = 1; g.add(m); }
// 海邊碉堡：低矮的混凝土堡，射口朝海，頂上蓋草皮
const bunker = (Q, LF, x, y, z, a, R) => { const m = (...q) => mul(at(x, y, z, 0, a), ...q); Q.push(cyl(8.4, 9.6, 5, '#8f8b7c', m(0, 2, 0), 12), cyl(8.8, 8.8, .9, '#a19c8c', m(0, 4.9, 0), 12), cyl(5.4, 6.4, 1.6, '#7c8258', m(0, 6, 0), 12), box(12, 5, 9, '#8a8677', m(0, 1.8, 8)), box(3, 3.4, .4, '#2a2c28', m(0, 1.6, 12.6))); for (const k of [-.62, 0, .62]) Q.push(box(3.4, .9, 1.6, '#17191a', m(Math.sin(k) * 8.5, 3.1, -Math.cos(k) * 8.5, 0, -k)), box(4.4, .4, 1.2, '#b0ab9a', m(Math.sin(k) * 8.9, 3.9, -Math.cos(k) * 8.9, 0, -k))); for (let i = 0; i < 5; i++) LF.push(bush(1.3 + R(), '#5d7038', m(-5 + i * 2.4, 7, 2 + R() * 3))); };

/* ---------- 金門海灘：從防風林往海灘看，中間留給 M60A3 ---------- */
// 原點離海 1250 公尺，正中央沒有大型物件
export function kbeach({ h, touch }, tank) {
  const g = new THREE.Group(), Q = [], LF = [], R = rng(8231), P = []; for (let r = 0; r < 5; r++) for (let i = 0; i < 100; i++) P.push([-300 + i * 6 + (r % 2) * 3 + R() * 1.4, -1196 + r * 9 + R() * 2, 2 + R() * .35, (R() - .5) * .3]);
  // 第二道：兩側靠近我方的地方也有，中間留出戰車道
  for (const s of both) for (let r = 0; r < 2; r++) for (let i = 0; i < 26; i++) P.push([s * (24 + i * 5 + r * 2.5 + R()), -960 + r * 7 + i * .8 + R(), 2 + R() * .3, (R() - .5) * .3]); rails(g, h, P);
  for (const s of both) for (const [x, z, a] of [[78, -1120, -.1], [230, -1110, -.1], [420, -1115, .1]]) bunker(Q, LF, s * x, h(s * x, z), z, -s * a, R);
  // 海邊聚落和莒光樓在兩側的後方
  if (tank) { for (const [x, z, n, k] of [[-190, -1010, 40, .8], [210, -1000, 40, .7]]) add(g, village(rng(x + 900), k, n, 200, 110)({ h: (a, b) => h(a + x, b + z) }), x, 0, z); }
  // 木麻黃防風林：細高、成排
  const T = []; for (let i = 0; i < (touch ? 150 : 260); i++) { const s = i % 2 ? 1 : -1, x = s * (92 + R() ** 1.3 * 560), z = -1072 + (R() - .5) * 26 - Math.abs(x) * .03; T.push([x, z]); } for (const [x, z] of T) { const y = h(x, z), k = 8 + R() * 5; Q.push(cyl(.16, .3, k, '#5e4e3d', at(x, y + k / 2, z), 5)); for (let j = 0; j < 3; j++) LF.push(bush(2.3 - j * .5, ['#44592f', '#4f6636', '#3a4d2a'][i3(R)], at(x + (R() - .5), y + k * (.55 + j * .2), z + (R() - .5), 0, 0, 0, [1, 1.8, 1]))); }
  // 沙灘後的戰備道
  road(g, strip(h, [[-900, -1050], [-300, -1040], [300, -1040], [900, -1050]], 9, '#b7ab8e', .6)); for (const s of both) road(g, strip(h, [[s * 100, -1040], [s * 90, -900], [s * 150, -700], [s * 300, -480]], 8, '#85837a', .6));
  put(g, Q, skin('stone')); put(g, LF, skin('leaf')); return g;
}
const i3 = R => R() * 3 | 0;

/* ---------- 馬祖漁港：花崗石防波堤、渡輪、漁船、港邊石屋與路燈 ---------- */
export function mport({ y: y0, touch }) {
  const g = new THREE.Group(), S = -y0, Q = [], PD = [], L = [], ST = [], RF = [], LF = [], R = rng(6161), top = S + 4.6, E = [[92, 90], [100, -120], [128, -196], [128, -226], [240, -236], [420, -262], [1200, -330], [1200, 90]];
  put(g, [poly(E, 30, '#a39c8c', top)], skin('apron')); for (let i = 0; i < 6; i++) Q.push(...edge(E[i], E[i + 1], top)); Q.push(poly([[-1100, 90], [-1100, -60], [-330, -96], [-170, -70], [-120, 90]], 30, '#7d7a68', top));
  // 碼頭：候船室、路燈、貨車、漁網與繩堆
  { const m = (...a) => mul(at(208, top, -150, 0, .12), ...a); Q.push(box(74, 9, 22, '#d8d2c2', m(0, 4.5, 0)), box(78, 1, 26, '#8f6a4c', m(0, 9.4, 0)), box(30, 6, 18, '#d8d2c2', m(-12, 12.6, 0)), box(34, .9, 22, '#8f6a4c', m(-12, 16, 0))); for (let i = 0; i < 11; i++) L.push(box(4.2, 3.4, .3, '#fff', m(-31 + i * 6.2, 4.6, 11.1)), box(4.2, 3.4, .3, '#fff', m(-31 + i * 6.2, 4.6, -11.1))); for (let i = 0; i < 9; i++) L.push(box(.3, 3.4, 1.4, '#fff', m(-37.2, 4.6, -9 + i * 2.2))); }
  const lamp = (x, z, y = top) => { Q.push(cyl(.16, .24, 11, '#6b7274', at(x, y + 5.5, z), 6), box(3, .24, .5, '#6b7274', at(x - 1.2, y + 11, z))); L.push(box(1.6, .3, .7, '#fff', at(x - 2.2, y + 10.8, z))); };
  for (const [x, z] of [[106, -20], [106, -80], [110, -130], [136, -190], [180, -222], [250, -230], [330, -242], [430, -256]]) lamp(x, z); for (const [x, z] of [[-140, 40], [-210, -60], [-300, -84], [-400, -84]]) lamp(x, z);
  for (const [x, z, a, c] of [[128, -96, .1, '#3d5a72'], [130, -84, .1, '#c9ccc8'], [150, -210, 0, '#8f2f28'], [166, -210, 0, '#d5d8d8']]) Q.push(...car(x, top + .7, z, a, c)); for (let i = 0; i < 18; i++) Q.push(cyl(1.2 + R(), 1.6 + R(), .9 + R() * .8, ['#2f6a5a', '#38668a', '#8a5a34'][i3(R)], at(112 + R() * 14, top + .5, -10 - R() * 170), 9));
  // 港邊石屋：黃光小窗、灰瓦
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const x = 286 + i * 24 + R() * 5, z = -150 + r * 44 + R() * 6, w = 14 + R() * 5, d = 11, H = 8 + R() * 5, m = (...a) => mul(at(x, top + r * 5, z, 0, (R() - .5) * .1), ...a), M = m(0, 0, 0); ST.push(box(w, H + 14, d, ['#d8b67c', '#c4a26c', '#b8935f'][i3(R)], mul(M, 0, H / 2 - 7, 0))); RF.push(prim(new THREE.CylinderGeometry(.18, .7071, 1, 4).rotateY(PI / 4).scale(w + 1.6, 3.6, d + 1.6), '#4a4a48', mul(M, 0, H + 1.8, 0))); for (const s of both) for (const q of [2.6, 6.2]) if (q < H - 1) (R() < .6 ? L : Q).push(box(1.5, 1.7, .3, '#fff', mul(M, s * w * .26, q, -d / 2 - .1))); }
  // 渡輪靠岸、漁船成排
  sides(g, 'ferry', [[at(64, S, -196, 0, PI / 2 + .12), 92]]);
  { const F = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) if (R() > .12) F.push([at(-108 + i * 24 + r * 7 + R() * 2, S, -92 - r * 27, 0, (R() > .3 ? 0 : PI) + (R() - .5) * .07), 18 + R() * 4]); F.push([at(-60, S, -300, 0, .5), 21], [at(30, S, -420, 0, 2.8), 21]); sides(g, 'boat', F); }
  // 防波堤圍出港口，紅綠燈塔的燈亮著
  mole(Q, PD, [[-560, -170], [-300, -270], [-92, -352]], S, touch, R); mole(Q, PD, [[420, -262], [300, -350], [66, -388]], S, touch, R); beacon(Q, -92, S + 4, -352, '#2f8a5a', 1.4); beacon(Q, 66, S + 4, -388, '#c8372c', 1.4); L.push(ball(1.7, '#fff', at(-92, S + 28, -352)), ball(1.7, '#fff', at(66, S + 28, -388)));
  put(g, Q); put(g, ST, skin('stone')); put(g, RF, skin('tile')); if (LF.length) put(g, LF, skin('leaf')); put(g, L, lit, false); pods(g, PD); return g;
}
const edge = (a, b, y) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [box(l, 1.2, 1.6, '#c4bdac', at((a[0] + b[0]) / 2, y + .4, (a[1] + b[1]) / 2, 0, -Math.atan2(b[1] - a[1], b[0] - a[0])))]; };
