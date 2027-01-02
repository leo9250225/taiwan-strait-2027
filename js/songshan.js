// 台灣的起降基地：松山機場。軍民共用機場，跑道南側是航廈、信義區與台北 101。
// 距離為遊戲壓縮過的比例（實際約 3.5 公里），城市建築只是場景，不是目標。-x 為南、-z 為起飛方向。
import { skin } from './sites.js';
import * as THREE from 'three';
import * as A from './aircraft.js';
import { cityMat, buildTower101, ridge, fbm, roofs } from './world.js';
import { photo } from './scenery.js';
import { f16v } from './extra.js';
import { jetliner } from './air.js';
const { M, at, box, cyl, prim, merge, mesh } = A, V = (x, y, z) => new THREE.Vector3(x, y, z);

// 地面畫成綠色的地方改貼草地照片
const lawnOn = m => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 lW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nlW=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 lW;' + photo(s, 'lawn')).replace('#include <map_fragment>', '#include <map_fragment>\n{vec3 c=diffuseColor.rgb;float k=smoothstep(.08,.28,(c.g-max(c.r,c.b))/max(c.g,.01));vec2 q=lW.xz;vec3 a=pT_lawn(q/8.),b=pT_lawn(mat2(.8,.6,-.6,.8)*q/13.3+.31),e=pD_lawn(q/71.),w=pD_lawn(q.yx/430.);diffuseColor.rgb=mix(c,mix(a,b,.5)*mix(vec3(1.),e,.5)*mix(vec3(1.),w,.6)*.95,k*pK_lawn);}'); }; m.customProgramCacheKey = () => 'sslawn'; return m; };
export function buildSongshan(touch) {
  const r = new THREE.Group(), H = 9, W = 8000, z0 = -500, S = 2048, k = S / W, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), X = x => (x + W / 2) * k, Z = z => (z - z0 + W / 2) * k;
  let sd = 11; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  const TX = -330, T = V(-1090, H, -1690); // 航廈正面、台北 101
  // 地面：街廓、草地、停機坪
  g.fillStyle = '#4b4f4f'; g.fillRect(0, 0, S, S); for (let i = 0; i < 5200; i++) { g.fillStyle = ['#565a59', '#616260', '#444a47', '#3f5038', '#6b6963'][R() * 5 | 0]; g.fillRect((R() * 100 | 0) * 21, (R() * 100 | 0) * 21, 17, 17); }
  g.fillStyle = '#4f6236'; g.fillRect(X(-190), Z(-1560), 500 * k, 2000 * k); g.fillStyle = '#7d8079'; g.fillRect(X(TX - 60), Z(-900), 235 * k, 1230 * k);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const gr = new THREE.Mesh(new THREE.PlaneGeometry(W, W), lawnOn(new THREE.MeshStandardMaterial({ map: t, roughness: .96 }))); gr.rotation.x = -Math.PI / 2; gr.position.set(0, H - .3, z0); gr.receiveShadow = true; r.add(gr);
  const G = [box(46, .3, 1640, '#34383b', at(0, H - .16, -560)), box(24, .3, 1640, '#3d4144', at(-150, H - .17, -560)), box(150, .3, 1160, '#6f736f', at(-232, H - .2, -300))], P = [];
  for (const z of [220, -300, -900, -1370]) G.push(box(150, .3, 26, '#3d4144', at(-75, H - .18, z)));
  for (let i = 0; i < 38; i++) P.push(box(.9, .06, 24, '#e6e8e4', at(0, H + .02, 200 - i * 42))); for (const s of [-1, 1]) P.push(box(.8, .06, 1600, '#e6e8e4', at(s * 21, H + .02, -560)), ...[0, 1, 2, 3, 4, 5].map(i => box(2, .06, 34, '#e6e8e4', at(-17 + i * 6.8, H + .02, -560 + s * 790))));
  P.push(box(.4, .06, 1600, '#d9b03a', at(-150, H + .02, -560))); const gates = [90, 10, -70, -150, -230, -310, -390, -470]; for (const z of gates) P.push(box(118, .06, .4, '#d9b03a', at(-214, H + .02, z)));
  for (let z = -1340; z < 230; z += 60) for (const s of [-1, 1]) P.push(cyl(.16, .2, .5, '#fff3c4', at(s * 24, H + .25, z), 6));
  mesh(merge(G), M.plain, r).castShadow = false; mesh(merge(P), M.plain, r).castShadow = false;
  // 航廈：長條玻璃帷幕、白色屋簷、空橋、登機門牌、塔台
  const gl = new THREE.MeshStandardMaterial({ color: '#2c4644', roughness: .16, metalness: .65 }), tb = new THREE.Mesh(new THREE.BoxGeometry(46, 15, 660), gl); tb.position.set(TX - 23, H + 9.5, -190); tb.castShadow = true; r.add(tb);
  const Q = [box(50, 1.6, 668, '#d3d6d2', at(TX - 22, H + 17.8, -190)), box(47, 2.4, 664, '#a9aca6', at(TX - 23, H + 1.2, -190))];
  for (let z = -515; z <= 135; z += 6) Q.push(box(.3, 15, .3, '#9fb0ac', at(TX + .2, H + 9.5, z))); for (const y of [5.5, 9.5, 13.5]) Q.push(box(.3, .35, 660, '#8fa09c', at(TX + .2, H + y, -190)));
  gates.forEach((z, i) => { Q.push(box(5, 17.6, 8, '#c9cbc6', at(TX + 1.5, H + 8.8, z + 26)), box(.3, 6, 3.4, '#b0483a', at(TX + 4.2, H + 8, z + 26)), box(.4, 3.4, 4.6, '#e8c62e', at(TX + 3.2, H + 20.4, z + 26)), box(34, 3.2, 3.2, '#d9dcd8', at(TX + 19, H + 6, z + 17)), cyl(1.1, 1.3, 5, '#8c918d', at(TX + 33, H + 2.4, z + 17), 10)); if (i % 2) Q.push(cyl(.22, .34, 26, '#7c827f', at(TX + 60, H + 13, z + 40), 8), box(1.2, 1, 5, '#4c5250', at(TX + 60, H + 26, z + 40))); });
  Q.push(cyl(4.5, 5.5, 44, '#c8cbc5', at(TX - 30, H + 22, 210), 12), cyl(8, 6, 5, '#23343a', at(TX - 30, H + 46, 210), 12), cyl(8.6, 8.6, 1.3, '#d9dcd7', at(TX - 30, H + 49, 210), 12), cyl(.2, .2, 10, '#7c827f', at(TX - 30, H + 54, 210), 6));
  // 地勤車輛與交通錐
  const veh = (x, z, a, c, l = 5) => { const m = at(x, H, z, 0, a); Q.push(box(2.3, 1.5, l, c, new THREE.Matrix4().multiplyMatrices(m, at(0, 1.3, 0))), box(2.1, 1, l * .5, '#26333a', new THREE.Matrix4().multiplyMatrices(m, at(0, 2.4, -l * .1))), ...[-1, 1].flatMap(s => [-1, 1].map(q => cyl(.45, .45, .4, '#15181a', new THREE.Matrix4().multiplyMatrices(m, at(s * 1.05, .45, q * l * .33, 0, 0, Math.PI / 2)), 8)))); };
  for (let i = 0; i < 16; i++) veh(TX + 24 + R() * 55, 110 - i * 40, R() * 6, ['#e9ebe8', '#e4c02f', '#dfe3e0', '#3b8f61'][i % 4], i % 4 === 1 ? 7 : 5); for (const [x, z, l] of [[-196, -44, 5], [-187, -66, 7]]) veh(x, z, .5, l > 5 ? '#4e5a4a' : '#5f6b58', l);
  for (let i = 0; i < 40; i++) { const z = 110 - i * 15, x = TX + 72 + (i % 3) * 9; Q.push(prim(new THREE.ConeGeometry(.28, .8, 8), '#ef5b22', at(x, H + .4, z))); }
  mesh(merge(Q), M.plain, r);
  // 停靠的客機：通用塗裝，不用真實航空公司
  [['#eceeec', '#2f8a57'], ['#eceeec', '#b8433a'], ['#e6e9ea', '#3d5f8d']].forEach((c, i) => { for (const n of [i + 1, i + 5]) if (gates[n] !== undefined) { const j = jetliner(0, c); j.position.set(TX + 62, H + 5.4, gates[n]); j.rotation.y = Math.PI / 2; r.add(j); } });
  for (const [x, z, a] of [[-196, 44, 2.5], [-196, 72, 2.5], [-196, 100, 2.5]]) { const j = f16v(); j.burners.forEach(b => b.visible = false); j.root.position.set(x, H + j.gearH, z); j.root.rotation.y = a; r.add(j.root); }
  // 台北市區
  const B = [], add = (x, z, w, h, d, c, rot = 0) => B.push([x, z, w, h, d, c, rot]), pal = ['#aeb3ae', '#c4c4bd', '#9aa3a5', '#b9ad9c', '#8d989b', '#bdb9ac', '#a08f82'], step = touch ? 74 : 58;
  for (let x = -2700; x <= 2500; x += step) for (let z = -3300; z <= 1900; z += step) {
    if (x > -430 && x < 420 && z > -1900 || Math.abs(x) < 260 || Math.hypot(x - T.x, z - T.z) < 130) continue; const q = fbm(x * .0011 + 5, z * .0011, 3), n = R(), xy = Math.exp(-((x - T.x) ** 2 + (z - T.z) ** 2) / 4.2e5), side = x < 0 ? 1 : .55; if (n < .1) continue;
    add(x + (R() - .5) * 22, z + (R() - .5) * 22, 26 + R() * 24, (14 + n * 26 + Math.max(0, q - .42) * 150 * n + xy * 85 * n * n) * side, 26 + R() * 24, pal[R() * 7 | 0]);
  }
  for (let i = 0; i < 40; i++) add(-452 - (i % 2) * 34, 330 - i * 28, 24, 38 + R() * 20, 20 + R() * 8, ['#a9b0aa', '#b7b5ab', '#989f9c'][i % 3]); // 機場旁的住宅大樓
  // 南山廣場一帶的高樓群
  add(T.x - 190, T.z - 60, 46, 212, 40, '#5f6f78', .1); add(T.x + 40, T.z + 215, 62, 118, 54, '#aab0ad'); add(T.x - 40, T.z + 160, 44, 96, 44, '#8b9aa0'); add(T.x + 190, T.z - 120, 54, 142, 46, '#8d9aa0'); add(T.x - 260, T.z + 110, 50, 150, 44, '#a89f92');
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), cityMat(4.2, 3.6), B.length), o = new THREE.Object3D(); B.forEach((b, i) => { o.position.set(b[0], H - 1, b[1]); o.rotation.y = b[6]; o.scale.set(b[2], b[3] + 1, b[4]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, new THREE.Color(b[5]).multiplyScalar(.85)); }); im.frustumCulled = false; r.add(im); r.add(roofs(B.map((b, i) => [b[0], H + b[3], b[1], b[2], b[4], (i * .618) % 1, b[6]])));
  const nan = new THREE.Mesh(new THREE.CylinderGeometry(24, 39, 268, 4, 1).rotateY(Math.PI / 4), cityMat(3.4, 4, undefined, 'glass')); nan.material.color.set('#4a5c66'); nan.position.set(T.x - 120, H + 134, T.z + 95); nan.scale.z = .8; r.add(nan);
  const tw = buildTower101(); tw.position.copy(T); tw.rotation.y = .35; r.add(tw); r.tower = tw;
  // 四獸山與盆地周圍的山
  const n = touch ? 130 : 200, hg = new THREE.RingGeometry(2500, 6200, n, 16), p = hg.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getY(i) + z0, d = Math.hypot(x, z - z0), e = Math.min(1, Math.max(0, (d - 2500) / 1500)), h = e * e * (3 - 2 * e) * (60 + ridge(x * .0007 + 3, z * .0007) ** 1.4 * 620) * (1 - .85 * Math.exp(-(x * x) / 2.2e5)), f = fbm(x * .02, z * .02, 3); p.setXYZ(i, x, H - 4 + h, z); c.set([.035 + f * .05, .075 + f * .07, .035 + f * .035], i * 3); } hg.setAttribute('color', new THREE.BufferAttribute(c, 3)); hg.computeVertexNormals(); { const I = hg.index.array; for (let i = 0; i < I.length; i += 3) { const q = I[i]; I[i] = I[i + 1]; I[i + 1] = q; } hg.computeVertexNormals(); if (hg.attributes.normal.getY(5) < 0) { for (let i = 0; i < I.length; i += 3) { const q = I[i]; I[i] = I[i + 1]; I[i + 1] = q; } hg.computeVertexNormals(); } } const hill = new THREE.Mesh(hg, skin('wood')); r.add(hill);
  r.deckY = H; r.cat = V(0, H, 170); r.land0 = V(0, H, 120); r.landDir = V(0, 0, -1); r.stage = V(-150, H, -40); r.stageYaw = Math.PI; r.jbd = { position: { y: 0 }, rotation: { x: 0 } }; r.runway = 1; return r;
}
