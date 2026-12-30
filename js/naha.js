// 那霸機場航廈：照空拍圖簡化。弧形銀頂長航廈、兩座圓形登機站與空橋、停機坪、單軌、立體停車場。只當背景，沒有公司名稱與標誌
import * as THREE from 'three';
import { at, box, cyl, prim } from './aircraft.js';
import { put, skin, car, rng, airliner } from './sites.js';
import { strip, road } from './coast.js';
import { sheet } from './taipei.js';
const PI = Math.PI, W = '#eceae3';
const silver = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .45, side: 2 }), glassy = new THREE.MeshStandardMaterial({ color: '#35505c', roughness: .15, metalness: .6 });
export function terminal({ h }) {
  const g = new THREE.Group(), Q = [], SV = [], GL = [], R = rng(271), y = h(0, -330), Z = -330;
  road(g, sheet(h, 0, -320, 1500, 520, '#7b8850', .12)); put(g, sheet(h, 0, -205, 640, 170, '#a9a69c', .5), skin('apron'), false); road(g, strip(h, [[-760, -112], [760, -112]], 30, '#63676a', .55)); road(g, strip(h, [[-760, -112], [760, -112]], .8, '#d98a2e', .78)); for (const x of [-190, -60, 70, 200]) road(g, strip(h, [[x, -112], [x + 14, -190]], .8, '#d98a2e', .8)); road(g, strip(h, [[-760, -398], [760, -398]], 24, '#5c6063', .5));
  // 主航廈：三段，中段最高，屋頂往前後彎下來
  for (const [x, w, d, H, r] of [[0, 170, 58, 21, 62], [-150, 130, 42, 14, 60], [150, 130, 42, 14, 60]]) {
    Q.push(box(w, H + 4, d - 6, W, at(x, y + H / 2 - 2, Z))); GL.push(box(w - 8, H * .5, .6, W, at(x, y + H * .56, Z + d / 2 - 2.8))); for (let i = 0; i <= w / 10; i++) Q.push(box(1.1, H, 1.6, '#f6f5f0', at(x - w / 2 + i * 10, y + H / 2, Z + d / 2 - 2.2))); for (const k of [.28, .84]) Q.push(box(w, 1, 2.2, '#f6f5f0', at(x, y + H * k, Z + d / 2 - 2)));
    const n = 22, P = []; for (let i = 0; i < n; i++) { const a = i / n - .5, b = (i + 1) / n - .5, e = t => H + 9 * (1 - 4 * t * t) - 1.5, z0 = a * (d + 8), z1 = b * (d + 8), l = Math.hypot(z1 - z0, e(b) - e(a)); P.push(box(w + 5, .7, l + .3, i % 5 === 2 ? '#8fa09f' : '#d8dcda', at(x, y + (e(a) + e(b)) / 2, Z + (z0 + z1) / 2, -Math.atan2(e(b) - e(a), z1 - z0)))); } SV.push(...P);
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const a = (i + .5) / 7 - .5; Q.push(box(.8, 9 * (1 - 4 * a * a) + 1, d / 7 + .5, W, at(x + s * w / 2, y + H + (9 * (1 - 4 * a * a)) / 2 - 1.8, Z + a * d))); }
  }
  for (let i = -2; i <= 2; i++) GL.push(box(4, .5, 38, W, at(i * 30, y + 29.1, Z)));
  // 兩座圓形登機站，走廊接回航廈，空橋伸向飛機
  for (const [cx, cz] of [[-150, -232], [155, -226]]) {
    Q.push(cyl(24, 24, 3, '#cfd0ca', at(cx, y + 4.5, cz), 12), cyl(17, 17, 5, '#b8b9b3', at(cx, y + 2, cz), 12), cyl(25, 25, 1.4, '#f6f5f0', at(cx, y + 12.6, cz), 12)); GL.push(cyl(23.4, 23.4, 6.2, W, at(cx, y + 9, cz), 12)); SV.push(prim(new THREE.ConeGeometry(26.5, 4.4, 12), '#cfd4d3', at(cx, y + 15.4, cz)), cyl(6, 6, 1.4, '#b7bfbf', at(cx, y + 17.4, cz), 12));
    Q.push(box(9, 1, 72, '#f1f0ea', at(cx, y + 12, cz - 52)), box(9, .8, 72, '#d5d6d0', at(cx, y + 6, cz - 52))); GL.push(box(8, 5, 72, W, at(cx, y + 9, cz - 52))); for (const k of [-34, -58]) Q.push(box(2, 7, 2, '#c9cac4', at(cx, y + 2.6, cz + k)));
    for (const a of [.35, 1.35, PI - 1.35, PI - .35]) { const l = 30, x = cx + Math.cos(a) * (23 + l / 2), z = cz + Math.sin(a) * (23 + l / 2), m = at(x, y + 7, z, 0, -a); Q.push(box(l, 3.6, 3.6, '#e6e6e0', m)); GL.push(box(l - 4, 1.5, 3.8, W, m.clone().multiply(at(0, .5, 0)))); const ex = cx + Math.cos(a) * (23 + l), ez = cz + Math.sin(a) * (23 + l); Q.push(box(5.4, 5, 5.4, '#d9dad4', at(ex, y + 7, ez, 0, -a)), cyl(.6, .6, 6, '#83898a', at(ex, y + 3, ez), 8)); }
  }
  // 停著的白色客機、地勤車
  for (const [x, z, a, i] of [[-232, -196, 2.5, 1], [-74, -176, -2.4, 2], [66, -178, 2.4, 1], [240, -186, -2.5, 0]]) { const o = airliner(i); o.position.set(x, h(x, z) + .5, z); o.rotation.y = a; g.add(o); }
  for (let i = 0; i < 34; i++) { const x = (R() - .5) * 460, z = -290 + R() * 118; Q.push(...car(x, h(x, z) + .7, z, R() * 6, ['#f2f2ee', '#f2f2ee', '#d9b13a', '#c9ced0'][i & 3])); }
  for (const x of [-250, -95, 0, 95, 250]) Q.push(cyl(.25, .4, 26, '#cfd3d2', at(x, y + 12, -272), 6), box(5, .6, 1.4, '#e9ebe8', at(x, y + 25, -272)));
  // 後面：單軌高架、車站、立體停車場
  const my = y + 15; for (let x = -760; x < 760; x += 26) { const f = v => -430 - 60 * Math.max(0, -v - 200) / 300, z = f(x), z2 = f(x + 26), l = Math.hypot(26, z2 - z); Q.push(box(l + .4, 2.2, 3, '#c7c5bb', at(x + 13, my, (z + z2) / 2, 0, -Math.atan2(z2 - z, 26))), box(2.2, 18, 2.6, '#bdbbb1', at(x, y + 5.5, z)), box(2.4, 1.6, 7, '#bdbbb1', at(x, my - 1.8, z))); } Q.push(box(84, 5, 15, '#e9e8e2', at(70, my + 4, -430)), box(20, 3.4, 3, '#dfe4e4', at(-60, my + 2.8, -430)), box(20, 3.4, 3, '#dfe4e4', at(-81, my + 2.8, -430))); SV.push(box(90, 1, 18, '#cdd2d1', at(70, my + 9, -430)));
  for (const [x, w] of [[-250, 104], [262, 96]]) for (let k = 0; k < 5; k++) { Q.push(box(w, 1.3, 44, '#e7e5dc', at(x, y + 3.4 + k * 3.7, -470))); GL.push(box(w - 3, 2.2, 41, W, at(x, y + 1.7 + k * 3.7, -470))); }
  put(g, Q); put(g, SV, silver); put(g, GL, glassy); return g;
}
