// 美國線的戰場地景：與那國島（照使用者給的照片：弧形白沙灘、長防波堤、墨綠樹丘、灰白平房）、岩國、佐世保、新田原、群山、烏山、漢福瑞營
// 基地的配置是示意，不照真實的內部位置。海平面在 y = -y0
import * as THREE from 'three';
import { sides } from './photo-side.js';
import { at, box, cyl, ball, cone, prim } from './aircraft.js';
import { pan, put, skin, bush, car, rng, airliner } from './sites.js';
import { strip, road, blocks, palm } from './coast.js';
import { sheet } from './taipei.js';
import { poly, mole, beacon } from './west.js';
import { mount, water, topOf, bar } from './kaohsiung.js';
import { pods } from './hualien.js';
import { buildUnit } from './field-models.js';
const PI = Math.PI, both = [-1, 1], WL = ['#f1f0ea', '#e4e3dc', '#cfcfc8', '#efe6c8', '#dfe5e6'], RF = ['#8f938f', '#a4a6a0', '#c9ccca', '#7d8683', '#b04a38', '#3f8f78', '#d5dcdc'];
const add = (g, o, x, y, z, a = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = a; o.scale.multiplyScalar(s); g.add(o); return o; };
// 一片平的海，畫在陸地後面；靠岸那條邊是白沙或堤防
function bay(g, Q, h, x, z, w, d, c = '#2f7f97', edge = '#e9dfc4') { const L = topOf(h, x - w / 2, x + w / 2, z - d / 2, z + d / 2) + .4, m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), water(c)); m.position.set(x, L, z); m.receiveShadow = true; g.add(m); Q.push(box(w, 12, 26, edge, at(x, L - 5.4, z + d / 2 + 6, .03))); return L; }
// 照片外牆的樓：e 是外牆樣式，rf 是屋頂顏色
const slab = (Q, w, H, d, m, e, c, rf, fl = 9.6, bay = 10) => { const v = Math.max(1, Math.round(H / (e === 2 ? fl * 1.3 : fl))), V = [.01, .01, e === 1 ? .7 : e === 7 ? .9 : .99, .985]; Q.push(pan(w, H, d, 'oki', { f: [e, Math.max(1, Math.round(w / bay)), v, V], s: [(e + 3) % 8, Math.max(1, Math.round(d / bay)), v, V] }, m, c), box(w + .8, .9, d + .8, rf, m.clone().multiply(at(0, H / 2 + .2, 0)))); };
const lattice = (Q, x, y, z, H, r = 3.4, c = '#d9dcd8') => { const P = (k, t) => [x + Math.cos(k * PI / 2 + PI / 4) * r * (1 - t * .7), y + H * t, z + Math.sin(k * PI / 2 + PI / 4) * r * (1 - t * .7)], n = Math.round(H / 7); for (let k = 0; k < 4; k++) { Q.push(bar(P(k, 0), P(k, 1), .42, c)); for (let i = 0; i < n; i++) Q.push(bar(P(k, i / n), P(k + 1, (i + 1) / n), .2, c), bar(P(k, i / n), P(k + 1, i / n), .2, c)); } };
const wood = (LF, R, h, n, x, z, a, b, k = 4, up = 0) => { for (let i = 0; i < n; i++) { const t = R() * PI * 2, d = Math.sqrt(R()), X = x + Math.cos(t) * d * a, Z = z + Math.sin(t) * d * b; LF.push(bush(k + R() * k * .8, ['#35502a', '#2f4a27', '#41602f'][i % 3], at(X, h(X, Z) + k * .4 + (1 - d) * up, Z))); } };

// 與那國監視站：山頭上的雷達桅杆和白球，山下是聚落，後面是海
export function radar({ h, touch }) {
  const g = new THREE.Group(), Q = [], LF = [], R = rng(2441), sea = bay(g, Q, h, 0, -1150, 3600, 900);
  blocks(g, h, 210, -300, 430, 250, touch ? 120 : 200, 92, WL, RF, 1); blocks(g, h, -60, -520, 700, 170, touch ? 70 : 130, 94, WL, RF, 1); road(g, strip(h, [[-700, -440], [-300, -428], [60, -434], [520, -430]], 8, '#6a6c6d', .55)); road(g, strip(h, [[-10, -434], [-4, -300], [14, -190], [60, -130]], 6, '#7a7c7a', .5));
  // 左邊的山頭整平，五座格子桅杆排成一列，旁邊是站房和雷達球
  const X = -96, Z = -280, y = h(X, Z), T = y + 15; put(g, [prim(new THREE.CylinderGeometry(74, 150, 30, 48, 4), '#6f8447', at(X, y, Z))], skin('grass')); Q.push(cyl(70, 72, .6, '#a9a79c', at(X, T + .2, Z), 40)); for (let i = 0; i < 5; i++) lattice(Q, X - 52 + i * 21, T, Z - 30 - (i % 2) * 8, 52 - i * 3); Q.push(box(36, 7, 14, '#e6e5dd', at(X + 12, T + 3.5, Z + 8)), box(37, .8, 15, '#8f9a94', at(X + 12, T + 7.3, Z + 8)), box(34, 1.6, 14.2, '#2f3d44', at(X + 12, T + 4.2, Z + 8)), box(14, 10, 12, '#dcdbd2', at(X - 22, T + 5, Z + 6)), cyl(5, 6, 9, '#d6d8d2', at(X + 50, T + 4.5, Z + 4), 14), ball(8.4, '#f1f2ee', at(X + 50, T + 15, Z + 4))); for (const a of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) Q.push(cyl(.12, .12, 2.8, '#a7adab', at(X + Math.cos(a * PI / 6) * 68, T + 1.4, Z + Math.sin(a * PI / 6) * 68), 5)); for (const [x, z, a, c] of [[X + 30, Z + 26, .2, '#5b6146'], [X - 6, Z + 30, .1, '#5b6146'], [X + 4, Z + 42, .4, '#e8e8e4']]) Q.push(...car(x, T + .7, z, a, c));
  wood(LF, R, h, touch ? 120 : 240, -520, -470, 260, 120, 5, 14); mount(g, -760, -760, 620, 240, 150, 1.7, h(-700, -700), '#35502c', 1.8); mount(g, 1240, -900, 620, 260, 190, 3.3, h(900, -800), '#3b5a30', 2.2); for (let i = 0; i < 40; i++) { const x = -300 + i * 24, z = -664 + R() * 14; LF.push(bush(2.4 + R() * 1.6, '#3f5a2c', at(x, h(x, z) + 1, z))); } for (let i = 0; i < 16; i++) { const x = -60 + R() * 560, z = -420 + R() * 10; Q.push(...palm(x, h(x, z), z, .8 + R() * .5, R() * 6)); }
  // 外海的防波堤
  for (const [a, b] of [[-300, 120], [190, 700]]) for (let x = a; x < b; x += 15) Q.push(box(15.4, 8, 10, '#cbbfa6', at(x, sea + .6, -900 + Math.sin(x * .01) * 12))); beacon(Q, 196, sea + 4, -900, '#c8372c', 1.2); put(g, LF, skin('leaf')); put(g, Q); return g;
}

// 與那國機場：海邊一條短跑道、小航廈、一架民航機，沒有軍機和機堡
export function airstrip({ h, touch }) {
  const g = new THREE.Group(), Q = [], LF = [], R = rng(2442), L = (z, w, c, up) => road(g, strip(h, [[-760, z], [760, z]], w, c, up)); road(g, sheet(h, 0, -330, 1700, 520, '#76904a', .12));
  L(-330, 50, '#7f827f', .5); L(-330, 40, '#4c4f52', .66); for (let x = -730; x < 730; x += 44) Q.push(box(26, .1, .9, '#eceee9', at(x, h(x, -330) + .9, -330))); for (const e of both) for (let i = -4; i <= 4; i++) if (i) Q.push(box(34, .1, 1.5, '#eceee9', at(e * 712, h(e * 712, -330 + i * 3.8) + .92, -330 + i * 3.8))); put(g, sheet(h, 30, -204, 250, 70, '#a5a6a2', .5), skin('apron'), false); for (const x of [-60, 120]) road(g, strip(h, [[x, -236], [x, -312]], 20, '#63676a', .6));
  // 白牆紅瓦的小航廈、塔台、停車場
  { const x = 64, z = -140, y = h(x, z); Q.push(box(96, 9, 20, '#f1f0ea', at(x, y + 4, z)), box(92, 4, 20.6, '#2f4652', at(x, y + 4.2, z)), box(104, 1, 26, '#dcdcd4', at(x, y + 8.8, z))); for (const s of both) Q.push(box(104, .9, 15.4, '#b85038', at(x, y + 11.4, z + s * 6.9, s * .34))); for (let i = -5; i <= 5; i++) Q.push(box(1, 9, 1, '#e8e6dc', at(x + i * 9, y + 4, z - 12))); const T = x - 84, ty = h(T, z); Q.push(cyl(3, 3.8, 20, '#e9eae4', at(T, ty + 9, z), 12), cyl(5.6, 4.6, 4, '#2a4350', at(T, ty + 21, z), 8), cyl(6.4, 6.4, .9, '#eceee9', at(T, ty + 23.4, z), 8)); for (let i = 0; i < 14; i++) Q.push(...car(x - 44 + i * 6.6, h(x, z + 26) + .7, z + 27, PI / 2, ['#e8e8e4', '#33506e', '#8f2f28', '#c9ced0'][i % 4])); }
  { const a = airliner(1); add(g, a, -22, h(-22, -212) + .8, -212, PI * .62, .7); }
  blocks(g, h, -420, -150, 420, 150, touch ? 40 : 76, 93, WL, RF, 1); blocks(g, h, 520, -150, 360, 140, touch ? 34 : 64, 95, WL, RF, 1); const sea = bay(g, Q, h, 0, -1000, 3600, 960, '#2d8a9c'); for (let i = 0; i < (touch ? 30 : 60); i++) { const x = -760 + i * (touch ? 51 : 25), z = -456 + R() * 12; LF.push(bush(2.6 + R() * 1.8, '#4a6a32', at(x, h(x, z) + 1, z))); }
  mount(g, 820, -820, 520, 300, 210, 2.2, sea, '#37552d', 1.9); mount(g, -980, -900, 520, 240, 120, .7, sea, '#3b5a30', 2.2); wood(LF, R, h, 40, -560, -230, 120, 40, 4); for (let i = 0; i < 14; i++) { const x = -60 + i * 20, z = -112; Q.push(...palm(x, h(x, z), z, .9 + R() * .4, R() * 6)); } put(g, LF, skin('leaf')); put(g, Q); return g;
}

// 久部良港：兩道長防波堤圍出港口，漁船靠在碼頭，右岸灰白平房，左邊是樹丘和海崖
export function kubura({ h, y: y0, touch }) {
  const g = new THREE.Group(), S = -y0, Q = [], PD = [], LF = [], R = rng(2443), top = S + 4.4, E = [[104, 90], [112, -110], [150, -186], [320, -214], [470, -262], [1300, -330], [1300, 90]], F = (x, z) => top + Math.max(0, x - 260) * .06;
  put(g, [poly(E, 30, '#b5b2a8', top)], skin('apron')); for (let i = 0; i < 5; i++) { const [a, b] = E[i], [p, q] = E[i + 1]; Q.push(bar([a, top + .5, b], [p, top + .5, q], 1.5, '#d9d6cb', 1)); } Q.push(poly([[250, -196], [470, -250], [1300, -318], [1300, 60], [250, 60]], 12, '#8b8f72', top + .5));
  blocks(g, F, 520, -130, 460, 190, touch ? 90 : 170, 96, WL, RF, 1); road(g, strip(F, [[236, 60], [240, -180], [470, -232], [900, -280]], 8, '#6a6c6d', .9));
  // 碼頭：漁會白屋、冷凍庫、起重機、漁網
  Q.push(box(40, 8, 16, '#eceae2', at(182, top + 4, -92, 0, .08)), box(42, 1, 18, '#3f8f78', at(182, top + 8.4, -92, 0, .08)), box(22, 6, 14, '#dfe2e0', at(186, top + 3, -40)), box(23, .8, 15, '#8f938f', at(186, top + 6.3, -40))); for (const z of [-150, -20]) Q.push(cyl(.5, .7, 9, '#d9a92e', at(122, top + 4.5, z), 8), bar([122, top + 9, z], [108, top + 12, z - 4], .6, '#d9a92e')); for (let i = 0; i < 16; i++) Q.push(cyl(1.1 + R(), 1.5 + R(), .9 + R() * .8, ['#2f6a5a', '#38668a', '#8a5a34'][i % 3], at(122 + R() * 16, top + .5, 30 - R() * 170), 9)); for (const [x, z, a, c] of [[146, -60, .1, '#e8e8e4'], [150, -116, 1.4, '#33506e'], [214, -120, 1.5, '#d5d8d8']]) Q.push(...car(x, top + .7, z, a, c));
  const B = []; for (let i = 0; i < 7; i++) B.push([at(94 - (i % 2) * 7, S, 20 - i * 30, 0, PI / 2 + (R() - .5) * .1), 18 + R() * 5]); B.push([at(176, S, -206, 0, .12), 24], [at(-60, S, -250, 0, .4), 20], [at(-10, S, -520, 0, 2.7), 22]); sides(g, 'boat', B);
  // 防波堤：左邊一道從樹丘伸出來，右邊一道從海岬伸出來，中間留出入口
  mole(Q, PD, [[-420, -250], [-240, -356], [-36, -392]], S, touch, R); mole(Q, PD, [[470, -262], [330, -380], [110, -420]], S, touch, R); beacon(Q, -36, S + 4, -392, '#c8372c', 1.3); beacon(Q, 110, S + 4, -420, '#eceee9', 1.3);
  mount(g, -400, -300, 330, 230, 170, 1.3, S, '#37552d', 2.2); mount(g, -980, -420, 560, 300, 260, 2.7, S, '#3b5a30', 2); mount(g, 1020, -560, 620, 260, 260, 3.9, S, '#3d5d32', 2.4); Q.push(poly([[-340, 90], [-300, -70], [-240, -130], [-170, -96], [-130, 90]], 12, '#efe6cd', S + 1.4)); for (let i = 0; i < (touch ? 60 : 130); i++) { const x = -330 - R() * 150, z = 60 - R() * 190; LF.push(bush(4 + R() * 4, ['#35502a', '#2f4a27', '#41602f'][i % 3], at(x, S + 5 + (-330 - x) * .12, z))); } for (let i = 0; i < 12; i++) Q.push(...palm(246 + R() * 6, top + .6, 50 - i * 20, .8 + R() * .5, R() * 6));
  put(g, Q); put(g, LF, skin('leaf')); pods(g, PD); return g;
}

// 海邊的空軍基地後面那片海灣：岩國和群山共用，isle 是外海的島
export const coastline = (c = '#2f6f8c', isle = 1) => ({ h }) => { const g = new THREE.Group(), Q = [], L = bay(g, Q, h, 0, -1020, 3800, 1000, c, '#a9a79c'); if (isle === 1) { mount(g, -620, -1180, 420, 170, 150, 1.1, L, '#3f6034', 1.8); mount(g, 520, -1260, 620, 170, 210, 2.9, L, '#3f6034', 2); mount(g, 1500, -1240, 620, 200, 260, 4.2, L, '#456542', 2.2); } else if (!isle) for (const [x, k] of [[-700, 1], [-120, .7], [640, 1.1]]) mount(g, x, -1320, 260 * k, 90, 70 * k, x, L, '#4a6a44', 1.6); Q.push(...[-320, 260].flatMap(x => [box(90, 7, 20, '#8d9296', at(x, L + 2.4, -800, 0, .1)), box(24, 11, 12, '#dfe2e0', at(x + 24, L + 9, -800, 0, .1))])); put(g, Q); return g; };
export const downs = (k = 1, c = '#4a6a44') => ({ h }) => { const g = new THREE.Group(), L = h(0, -1300); mount(g, -900, -1560, 1000, 300, 230 * k, 1.9, L, c, 2.2); mount(g, 760, -1660, 1150, 320, 290 * k, .6, L, c, 2.4); return g; };
// 韓國常見的成排板式公寓
export const flats = (n, sd, w = 1500, z0 = -820) => ({ h }) => { const g = new THREE.Group(), Q = [], R = rng(sd); for (let i = 0; i < n; i++) { const r = i % 3, x = (i / (n - 1) - .5) * w + (R() - .5) * 20, z = z0 - r * 70, H = 46 + (R() * 4 | 0) * 9, W = 34 + R() * 12, y = h(x, z), c = ['#e9e6dc', '#dfe3e4', '#ece3cf'][(i / 4 | 0) % 3], t = ['#7b93a8', '#b7895e', '#7f9a7a'][(i / 4 | 0) % 3]; slab(Q, W, H, 14, at(x, y + H / 2, z, 0, (R() - .5) * .3), [0, 3, 5][(i / 4 | 0) % 3], c, t, 8.4, 9); Q.push(box(W * .3, 5, 8, '#c9ccc8', at(x, y + H + 2.4, z))); } put(g, Q); return g; };

// 佐世保港：三面環山的深水軍港，灰色軍艦靠在碼頭，藍白色的大型起重機
export function sasebo({ h, y: y0, touch }) {
  const g = new THREE.Group(), S = -y0, Q = [], LF = [], R = rng(2444), top = S + 4.8, E = [[128, 90], [134, -130], [196, -196], [196, -330], [300, -336], [300, -230], [430, -236], [560, -330], [1400, -420], [1400, 90]];
  put(g, [poly(E, 30, '#aaa9a2', top)], skin('apron')); for (let i = 0; i < 9; i++) { const [a, b] = E[i], [p, q] = E[i + 1] || E[0]; Q.push(bar([a, top + .4, b], [p, top + .4, q], 1.4, '#d9b13a', .9)); } Q.push(poly([[-1400, 90], [-1400, -260], [-470, -210], [-300, -150], [-176, -60], [-150, 90]], 24, '#a2a198', top));
  // 靠岸的軍艦：伯克級兩艘、日本的摩耶級一艘；外海一艘正在出港
  for (const [k, x, z, a] of [['burke', 62, -118, PI / 2], ['maya', -250, -262, PI * .86], ['burke', 250, -388, .04], ['maya', -60, -640, -.5]]) add(g, buildUnit(k), x, S, z, a);
  // 倉庫、辦公樓、燈桿
  for (let i = 0; i < 6; i++) { const x = 230 + (i % 3) * 86, z = -40 - (i / 3 | 0) * 88, c = ['#8fa3a8', '#b9553f', '#6f8f9f'][i % 3]; Q.push(box(70, 14, 40, '#dcdad0', at(x, top + 7, z))); for (const s of both) Q.push(box(72, .8, 22, c, at(x, top + 17, z + s * 10, s * .26))); Q.push(box(62, 3, 40.6, '#33444c', at(x, top + 9, z))); } for (let i = 0; i < 5; i++) { const x = -260 - i * 74, z = -96 + (i % 2) * 20, H = 16 + (i % 3) * 7; slab(Q, 58, H, 30, at(x, top + H / 2, z), [0, 3, 5][i % 3], '#e4e3dd', '#8f9a94'); }
  // 造船廠的門式起重機
  { const x = 420, z = -300, c = '#dfe6ea', b = '#3f7fb0'; for (const s of both) for (const e of both) Q.push(bar([x + s * 46, top, z + e * 14], [x + s * 42, top + 66, z + e * 5], 3.4, s > 0 ? b : c)); Q.push(box(124, 8, 12, b, at(x, top + 70, z)), box(16, 8, 14, c, at(x - 12, top + 78, z)), bar([x - 12, top + 66, z], [x - 12, top + 30, z], .6, '#33393b')); } for (const [x, z] of [[150, -60], [150, -110], [212, -250], [212, -300], [-184, -70], [-320, -166]]) Q.push(cyl(.3, .5, 24, '#b9bfc0', at(x, top + 12, z), 7), box(6, .8, 2, '#dfe3e2', at(x, top + 24, z)));
  const F = (x, z) => top + Math.max(0, x > 0 ? x - 540 : -560 - x) * .16; blocks(g, F, 760, -170, 420, 260, touch ? 70 : 130, 97, WL, RF, 0); blocks(g, F, -800, -60, 420, 220, touch ? 60 : 110, 98, WL, RF, 0);
  mount(g, 1040, -620, 620, 320, 330, 1.4, S, '#3b5a30', 2.2); mount(g, -900, -420, 560, 300, 290, 3.1, S, '#37552d', 2.2); mount(g, -520, -980, 620, 240, 240, .8, S, '#456542', 2); mount(g, 420, -1120, 700, 240, 300, 2.2, S, '#48684a', 2.2); for (let i = 0; i < (touch ? 50 : 100); i++) { const s = i % 2 ? 1 : -1, x = s > 0 ? 560 + R() * 240 : -560 - R() * 240, z = -240 - R() * 120; LF.push(bush(5 + R() * 4, ['#35502a', '#2f4a27', '#41602f'][i % 3], at(x, F(x, z) + 3, z))); }
  for (const [x, z, a, c] of [[152, -30, 1.5, '#5b6146'], [154, -96, 1.5, '#e8e8e4'], [214, -210, .2, '#5b6146'], [-196, -40, .3, '#33506e']]) Q.push(...car(x, top + .7, z, a, c)); put(g, Q); put(g, LF, skin('leaf')); return g;
}

// 漢福瑞營：成排的米色營房、停車場上的 M1A2 戰車、水塔和通訊塔
export function camp({ h, touch }) {
  const g = new THREE.Group(), Q = [], LF = [], R = rng(2445); road(g, sheet(h, 0, -380, 1500, 460, '#7d8c55', .12)); for (const z of [-232, -350, -470]) road(g, strip(h, [[-720, z], [720, z]], 12, '#55585a', .5)); for (const x of [-360, -130, 130, 360]) road(g, strip(h, [[x, -200], [x, -600]], 11, '#55585a', .52));
  put(g, sheet(h, -6, -176, 220, 74, '#a5a6a2', .5), skin('apron'), false); for (let i = 0; i < 6; i++) add(g, buildUnit('m1a2'), -84 + i * 30, h(-84 + i * 30, -176) + .5, -176, PI + .35);
  for (let i = 0; i < 22; i++) { const c = i % 6, r = i / 6 | 0, x = -545 + c * 218 + (R() - .5) * 8, z = -290 - r * 118, y = h(x, z), W = 150, H = 15 + (i * 5 % 3) * 4; slab(Q, W, H + 3, 26, at(x, y + H / 2 - 1, z), [0, 5][i % 2], ['#e6d3ac', '#eee0c2', '#d9c39a'][i % 3], '#8d6f58', 7.6, 9); Q.push(box(20, H + 6, 28, '#b98b66', at(x, y + H / 2, z))); }
  for (const [x, z] of [[-470, -196], [250, -196], [430, -190]]) { const y = h(x, z); Q.push(box(74, 12, 34, '#c9cdc9', at(x, y + 6, z))); for (const s of both) Q.push(box(76, .8, 19, '#7f9aa3', at(x, y + 14.4, z + s * 8.6, s * .28))); } for (let i = 0; i < 22; i++) Q.push(...car(150 + (i % 11) * 8, h(190, -230) + .7, -214 - (i / 11 | 0) * 9 + 30, PI / 2, ['#5b6146', '#8a8463', '#5b6146'][i % 3]));
  { const x = 300, z = -560, y = h(x, z); for (let k = 0; k < 6; k++) Q.push(bar([x + Math.cos(k * PI / 3) * 11, y, z + Math.sin(k * PI / 3) * 11], [x + Math.cos(k * PI / 3) * 9, y + 42, z + Math.sin(k * PI / 3) * 9], .9, '#e8eae6')); Q.push(ball(14, '#eef0ec', at(x, y + 50, z, 0, 0, 0, [1, .72, 1])), box(28, 2, .8, '#b9402f', at(x, y + 50, z + 13.8))); } lattice(Q, -300, h(-300, -560), -560, 62, 4, '#c8503c');
  for (let i = 0; i < (touch ? 70 : 150); i++) { const x = (R() - .5) * 1500, z = -250 - (i % 4) * 118 + R() * 8; if (Math.abs(x % 218) < 12) continue; LF.push(bush(3 + R() * 2, ['#46682f', '#5a7c3c', '#3d5a2b'][i % 3], at(x, h(x, z) + 2, z))); } put(g, Q); put(g, LF, skin('leaf')); return g;
}
