// 台灣、美國的玩家座機與基地，以及藍方任務會遇到的紅方機艦。外形依公開照片簡化。
import * as THREE from 'three';
import * as A from './aircraft.js';
import * as FL from './fleet.js';
const { M, at, box, cyl, ball, cone, merge, loft, wing, missileGeo, gearLeg, pilot, decal, nozzle, mesh } = A, V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- 玩家座機：在編隊用的外形上加起落架、座艙、標誌、摺翼與掛載 ---------- */
let GL; function rig(r, o) {
  const root = r, L = o.L, burners = r.children.filter(c => c.flame), hw = o.hz || L / 2, Z = z => z - L / 2, g = r.g; r.children[0].castShadow = true;
  const folds = g?.o ? g.o.map((q, i) => { const s = i ? -1 : 1, p = new THREE.Group(); p.position.set(g.fx * s, g.fy, 0); root.add(p); mesh(q, M.foe, p); return { g: p, s }; }) : [];
  mesh(merge(o.noz.map(([x, y, z, a, b]) => nozzle(x, y, Z(z), a, b))), M.metal, root); mesh(pilot(Z(o.pilot[0]), o.pilot[1]), M.plain, root);
  for (const s of [1, -1]) { const [x, y, z, a] = o.tail, d = decal(o.mark, 1.3, .65); d.position.set(x * s, y, Z(z)); d.rotation.set(0, s * Math.PI / 2, 0); if (a) d.rotateX(a); root.add(d); const w = decal(o.mark, 1.5, .75); w.rotation.x = -Math.PI / 2; const [wx, wy, wz] = o.wing; if (folds.length) { w.position.set((wx - g.fx) * s, .13, Z(wz)); folds.find(f => f.s === s).g.add(w); } else { w.position.set(wx * s, wy, Z(wz)); root.add(w); } }
  const st = o.stores?.map(([x, y, z, l, q, c, flat]) => (flat ? loft([[0, .06, .05, .05, 0, 2.6], [l * .16, q * 1.1, q * .8, q * .8, 0, 3.4], [l * .8, q * 1.1, q * .8, q * .8, 0, 3.4], [l, q * .6, q * .5, q * .5, 0, 3]], l, { color: c, seg: 20, sub: 4 }) : missileGeo(l, q, c)).applyMatrix4(at(x, y, Z(z)))); if (st) mesh(merge([...st, ...o.stores.map(([x, y, z, , q]) => box(.1, .34, 1.4, '#767f86', at(x, y + q + .16, Z(z))))]), M.plain, root);
  // 細節：空速管、天線、編隊燈、航行燈、座艙框
  const [cx, cy, cw, ch] = o.bow, D = [...(o.boom ? [cyl(.012, .03, 1.1, '#5d666d', at(0, o.nose, Z(-.45), Math.PI / 2), 8)] : []), box(.03, .26, .34, '#59636b', at(0, o.top[0], Z(o.top[1]))), box(.03, .2, .26, '#59636b', at(0, -o.top[2], Z(o.top[1] - 1)))]; for (let i = 0; i < 14; i++) { const a = Math.PI * (i + .5) / 14; D.push(box(.045, cw * .26, .07, '#4c555c', at(Math.cos(a) * cw, cy + Math.sin(a) * ch, Z(cx), 0, 0, a))); } mesh(merge(D), M.plain, root);
  GL ||= ['#c9ff9a', '#ff3324', '#36ff7a'].map((c, i) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i ? 3 : .8) })); for (const s of [1, -1]) { for (const [x, y, z, w, h, r] of o.slime) { const q = new THREE.Mesh(new THREE.BoxGeometry(.02, h, w), GL[0]); q.position.set(x * s, y, Z(z)); q.rotation.z = (r || 0) * s; root.add(q); } const [nx, nz] = o.tip, l = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), GL[s > 0 ? 2 : 1]), f = folds.find(f => f.s === s); l.position.set((nx - (f ? g.fx : 0) + .02) * s, .06, Z(nz - .9)); (f ? f.g : root).add(l); }
  const gear = new THREE.Group(); root.add(gear); const [n, m, mx, b] = o.gear; mesh(merge([gearLeg(0, Z(n), -.55, -b, .3, o.twin), gearLeg(mx, Z(m), -.4, -b, .42), gearLeg(-mx, Z(m), -.4, -b, .42)]), M.plain, gear);
  const hook = mesh(merge([cyl(.05, .05, 2.1, '#dcdcdc', at(0, 0, 1.05, Math.PI / 2), 8), box(.22, .12, .2, '#222', at(0, 0, 2.1))]), M.plain, root); hook.position.set(0, -.5, Z(L - 4)); if (o.land) hook.visible = false;
  const [tx, tz] = o.tip; return { root, folds, gear, gearH: b, hook, burners, tips: [V(tx, 0, Z(tz)), V(-tx, 0, Z(tz))], probe: V(...o.probe), L };
}
const f16v = () => rig(FL.f16(), { L: 15, boom: 1, nose: -.05, bow: [3.75, .5, .4, .5], top: [1.02, 7.2, .98], slime: [[.86, .25, 7.6, 1.2, .09], [.1, 2.6, 13.9, .9, .1]], noz: [[0, 0, 14.1, .52, 1.1]], pilot: [4.4, .5], mark: 'tw', tail: [.13, 2.2, 13.3], wing: [3.4, .24, 10.6], gear: [5.6, 8.9, 1.2, 1.95], land: 1, tip: [4.7, 11], probe: [0, .9, -3], stores: [[2.2, -.75, 9.6, 3.8, .17, '#e4e7e8'], [-2.2, -.75, 9.6, 3.8, .17, '#e4e7e8']] });
const fa18e = () => rig(FL.fa18(1), { L: 18.4, nose: -.2, bow: [4.1, .56, .42, .5], top: [1.02, 8.4, .9], slime: [[.8, .1, 5.6, 1.1, .09], [1.62, .15, 13.8, 1.2, .09]], noz: [[1.05, 0, 16.8, .54, 1.1], [-1.05, 0, 16.8, .54, 1.1]], pilot: [5, .6], mark: 'us', tail: [1.95, 1.9, 14.9, -.38], wing: [5.6, 0, 12], gear: [4.6, 11.3, 1.55, 2.45], twin: 1, tip: [6.7, 12], probe: [1, .7, -5.6], stores: [[2.55, -.72, 10.6, 4.3, .24, '#9aa3a8', 1], [-2.55, -.72, 10.6, 4.3, .24, '#9aa3a8', 1]] });
const f35c = () => rig(FL.f35('C', 1), { L: 15.6, nose: -.1, bow: [3.6, .5, .42, .46], top: [.9, 8.4, .95], slime: [[.9, .12, 4, .8, .08]], noz: [[0, 0, 14.3, .66, 1.2]], pilot: [4.3, .46], mark: 'us', tail: [1.62, 1.6, 13.2, -.4], wing: [5.3, 0, 10.4], gear: [4.1, 9.8, 1.95, 2.2], twin: 1, tip: [6.4, 10.6], probe: [.8, .4, -4.6] });
Object.assign(A.JETS, {
  f16v: { name: 'F-16V', en: 'F-16V Block 20', side: 'TW', role: '多用途', hp: 100, speed: 1, turn: 1.14, aam: 6, asm: 4, w: ['AIM-120', 'AGM-84 魚叉', 'AGM-65', 'AGM-88'], sk: 'jam', skill: '電戰莢艙', skillInfo: '7 秒內敵方飛彈全部失去導引', build: f16v },
  fa18e: { name: 'F/A-18E', en: 'F/A-18E 超級大黃蜂', side: 'US', role: '重掛載', hp: 115, speed: .97, turn: 1.04, aam: 8, asm: 4, w: ['AIM-120', 'AGM-158C', 'AGM-154', 'AGM-88'], sk: 'salvo', skill: '齊射', skillInfo: '一次向最多 4 個目標發射飛彈', build: fa18e },
  f35c: { name: 'F-35C', en: 'F-35C 閃電 II', side: 'US', role: '匿蹤突防', hp: 95, speed: 1.02, turn: 1.08, aam: 6, asm: 2, w: ['AIM-120', 'AGM-154', 'AGM-154', 'AGM-154'], sk: 'stealth', skill: '匿蹤', skillInfo: '7 秒內敵機無法鎖定你', build: f35c }
});

/* ---------- 紅方戰機與艦艇 ---------- */
const once = {}, copy = (k, f) => () => { if (!once[k]) { const j = f(); for (const o of [j.gear, j.hook]) if (o) o.visible = false; once[k] = j.root; } return once[k].clone(); };
// 殲-20：長機身、鴨翼、DSI 進氣道、全動外傾垂尾、腹鰭
function j20() {
  const L = 20.8, b = '#6d757c', d = '#545c63', q = [loft([[0, .02, .02, .02, -.15, 1.6, d], [1.2, .36, .26, .28, -.13, 1.6, d], [3.2, .74, .56, .52, -.05, 1.7, b], [5.6, .98, .86, .7, .02, 1.9], [9, 1.35, .88, .85, .02, 2.2], [14, 1.45, .72, .85, 0, 2.4], [18, 1.2, .52, .62, 0, 2.4], [19.6, .9, .4, .45, 0, 2.2, d]], L, { color: b, seg: 44, sub: 6 })];
  for (const s of [1, -1]) q.push(loft([[5.6, .45, .55, .65, -.15, 3.6], [8.5, .7, .62, .8, -.12, 3], [14, .72, .6, .78, -.08, 2.6], [18.4, .62, .56, .56, 0, 2, d]], L, { x: 1.15 * s, color: b, seg: 30, sub: 4 }), box(.7, .95, .06, '#080a0c', at(1.2 * s, -.18, 5.56 - L / 2)),
    wing([{ x: 1.3, y: .3, le: 7.6, te: 10.4, th: .16 }, { x: 3.9, y: .55, le: 9.9, te: 10.9, th: .05 }], L, s, b), wing([{ x: 1.6, y: .1, le: 9.6, te: 17.6, th: .34 }, { x: 6.5, y: 0, le: 15, te: 17, th: .08 }], L, s, b, d),
    wing([{ x: 1.75, y: .4, le: 15.4, te: 18.8, th: .2 }, { x: 2.7, y: 2.75, le: 17.6, te: 19.4, th: .06 }], L, s, d), wing([{ x: 1.7, y: -.5, le: 15.8, te: 18, th: .12 }, { x: 2.1, y: -1.25, le: 16.8, te: 18, th: .05 }], L, s, d));
  const r = new THREE.Group(); mesh(merge(q), M.foe, r); r.add(new THREE.Mesh(loft([[2.9, .1, .06, .1, .38, 2], [4, .46, .5, .2, .46, 2], [5.4, .54, .62, .2, .56, 2], [7.4, .14, .12, .1, .86, 2]], L, { seg: 18, sub: 4, crease: 2 }), M.glass), A.burner(.7, 0, 9.4, .52, 6), A.burner(-.7, 0, 9.4, .52, 6)); mesh(merge([.7, -.7].map(x => nozzle(x, 0, 18.6 - L / 2, .56, 1.5))), M.metal, r); mesh(pilot(5.6 - L / 2, .5), M.plain, r); for (const s of [1, -1]) { const d = decal('low', 1.3, .65); d.position.set(4.6 * s, .2, 15.4 - L / 2); d.rotation.x = -Math.PI / 2; r.add(d); } return { root: r };
}
// 敵我共用同一組精細模型
for (const [k, f] of [['f16v', f16v], ['fa18e', fa18e], ['f35c', f35c]]) FL.UNITS[k].build = copy(k, f);
Object.assign(FL.UNITS, {
  j16: { nat: '中國', k: 'f', n: '殲-16', aa: '霹靂-15', gun: 1, build: copy('j16', A.buildJ16) },
  j20: { nat: '中國', k: 'f', n: '殲-20', aa: '霹靂-15', build: copy('j20', j20) },
  j15r: { nat: '中國', k: 'f', n: '殲-15T', aa: '霹靂-15', gun: 1, build: copy('j15', () => A.JETS.j15t.build()) },
  j35r: { nat: '中國', k: 'f', n: '殲-35', aa: '霹靂-15', build: copy('j35', () => A.JETS.j35.build()) },
  h6r: { nat: '中國', k: 'b', n: '轟-6K', build: FL.RED.h6k }, kj: { nat: '中國', k: 'b', n: '空警-600', build: FL.RED.kj600 },
  r055: { nat: '中國', k: 's', n: '055 型驅逐艦', aa: '紅旗-9B', gun: 1, build: () => FL.RED.s055('101') },
  r052: { nat: '中國', k: 's', n: '052D 型驅逐艦', aa: '紅旗-9B', gun: 1, build: () => FL.RED.s052('172') }
});
Object.assign(FL.FORCES, { red: { f: ['j16', 'j20'], h: ['j16'], s: ['r052', 'r055'], b: ['h6r'] }, redsea: { f: ['j15r', 'j35r'], h: ['j15r'], s: ['r055', 'r052'], b: ['kj'] } });

/* ---------- 支援機 ---------- */
// 雙發噴射客機改裝：KC-46A（767）與 P-8A（737）
export function jetliner(kc) {
  const L = 47, c = kc ? '#8d979d' : '#a5adb1', d = kc ? '#717b82' : '#868f94', q = [loft([[0, .2, .2, .2, -.4, 2, d], [2, 1.7, 1.6, 1.7, -.2, 2], [5.5, 2.5, 2.6, 2.6, 0, 2], [33, 2.5, 2.6, 2.6, 0, 2], [42, 1.2, 1.8, .9, .7, 2], [47, .3, .5, .3, 1.5, 2, d]], L, { color: c, seg: 24, sub: 3 }), wing([{ x: 0, y: 2, le: 36.5, te: 45.5, th: .7 }, { x: .02, y: 10.4, le: 43.4, te: 47.4, th: .3 }], L, 1, d), box(3, .7, .1, '#10151b', at(0, 1.35, 3.3 - L / 2, -.75))];
  for (const s of [1, -1]) q.push(wing([{ x: 1.4, y: -1.4, le: 15, te: 26.5, th: 1.2 }, { x: 8, y: -.8, le: 20, te: 26.8, th: .7 }, { x: 23.5, y: .9, le: 30, te: 32.4, th: .2 }], L, s, c), wing([{ x: .6, y: 1.4, le: 39.5, te: 45, th: .4 }, { x: 9, y: 1.9, le: 44.2, te: 46.6, th: .14 }], L, s, d), loft([[15.4, 1.15, 1.15, 1.15, -2.9, 2, d], [16.4, 1.45, 1.45, 1.45, -2.9, 2], [19.6, 1.2, 1.2, 1.2, -2.9, 2], [21.4, .6, .6, .6, -2.8, 2, d]], L, { x: 7.6 * s, color: c, seg: 18, sub: 2 }), box(.3, 1.3, 3.4, d, at(7.6 * s, -1.6, 19 - L / 2)), ...(kc ? [loft([[25, .1, .1, .1, -.5, 2], [26, .4, .4, .4, -.5, 2], [29.6, .34, .34, .34, -.5, 2], [30.6, .08, .08, .08, -.5, 2]], L, { x: 8 * s, color: d, seg: 12, sub: 2 })] : []));
  const r = new THREE.Group(); mesh(merge(q), M.ship, r).castShadow = false; if (!kc) r.scale.setScalar(.84); return r;
}
// P-3C：四具渦槳、低單翼、尾部磁探桿
export function p3c() {
  const L = 35.6, c = '#a7afb3', d = '#858e93', q = [loft([[0, .2, .2, .2, -.3, 2, d], [1.6, 1.2, 1.1, 1.2, -.15, 2], [4, 1.72, 1.75, 1.72, 0, 2], [22, 1.72, 1.75, 1.72, 0, 2], [30, .7, 1, .5, .55, 2], [31.5, .2, .2, .2, .9, 2], [35.6, .12, .12, .12, .95, 2, d]], L, { color: c, seg: 22, sub: 3 }), wing([{ x: 0, y: 1.2, le: 24, te: 31, th: .4 }, { x: .02, y: 7.2, le: 27.6, te: 31, th: .2 }], L, 1, d), box(2.1, .5, .1, '#10151b', at(0, 1.05, 2.9 - L / 2, -.7))], r = new THREE.Group();
  for (const s of [1, -1]) { q.push(wing([{ x: 1, y: -.9, le: 11.6, te: 17.4, th: .8 }, { x: 15.2, y: .3, le: 13.2, te: 15.6, th: .2 }], L, s, c), wing([{ x: .5, y: .9, le: 26.8, te: 30, th: .3 }, { x: 6.5, y: 1.4, le: 28.4, te: 30, th: .12 }], L, s, d)); for (const x of [4.6, 9.4]) { q.push(loft([[8.8, .3, .3, .3, -.2, 2, d], [9.8, .6, .7, .7, -.25, 2], [15, .5, .5, .6, -.3, 2], [17.2, .2, .2, .2, -.3, 2, d]], L, { x: x * s, color: c, seg: 14, sub: 2 })); const p = FL.disc(2.05); p.position.set(x * s, -.2, 8.7 - L / 2); r.add(p); } }
  mesh(merge(q), M.ship, r).castShadow = false; return r;
}

/* ---------- 台灣空軍基地（西岸，嘉義基地意象） ---------- */
export function buildAirbase() {
  const r = new THREE.Group(), H = 9, W = 4200, D = 4200, z0 = -400, cv = document.createElement('canvas'), S = 2048; cv.width = cv.height = S; const g = cv.getContext('2d'); let sd = 11; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647, X = x => (x + W / 2) / W * S, Z = z => (z - z0 + D / 2) / D * S, k = S / W;
  g.fillStyle = '#4c5a34'; g.fillRect(0, 0, S, S); for (let i = 0; i < 900; i++) { const c = ['#5b6b3a', '#6b7340', '#47552f', '#7a7448', '#52663c', '#3f4f30'][R() * 6 | 0]; g.fillStyle = c; g.fillRect((R() * 60 | 0) * 35, (R() * 60 | 0) * 35, 34, 34 * (1 + (R() * 2 | 0))); }
  g.fillStyle = '#5a6340'; g.fillRect(X(-420), Z(-1500), 900 * k, 1900 * k); g.fillStyle = '#3a3e41'; for (const [x, z, w, d] of [[-23, -1380, 46, 1640], [150, -1380, 24, 1640], [-23, 220, 197, 34], [-23, -1380, 197, 34], [-23, -620, 197, 28], [174, -40, 210, 230]]) g.fillRect(X(x), Z(z), w * k, d * k);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const gr = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: t, roughness: .96 })); gr.rotation.x = -Math.PI / 2; gr.position.set(0, H - .3, z0); gr.receiveShadow = true; r.add(gr);
  const c = '#8b9086', dk = '#4e5751', G = [box(W, 12, 30, '#8c8674', at(0, H - 6.5, z0 - D / 2)), box(46, .3, 1640, '#34383b', at(0, H - .16, -560)), box(24, .3, 1640, '#3d4144', at(162, H - .17, -560))], P = [];
  for (let i = 0; i < 38; i++) P.push(box(.9, .06, 24, '#e6e8e4', at(0, H + .02, 200 - i * 42))); for (const s of [-1, 1]) P.push(box(.8, .06, 1600, '#e6e8e4', at(s * 21, H + .02, -560)), ...[0, 1, 2, 3, 4, 5].map(i => box(2, .06, 34, '#e6e8e4', at(-17 + i * 6.8, H + .02, -560 + s * 790)))); P.push(box(.5, .06, 1600, '#d9b03a', at(162, H + .02, -560)));
  for (let i = 0; i < 6; i++) { const z = -330 + i * 62; G.push(cylHalf(250, H, z, c), box(1, 17, 24, dk, at(233.4, H + 6, z, 0, 0, 0, [1, .7, 1]))); }
  function cylHalf(x, y, z, q) { return A.prim(new THREE.CylinderGeometry(15, 15, 33, 24).rotateZ(Math.PI / 2), q, at(x, y - 1.5, z)); }
  G.push(box(44, 14, 30, '#a4a79d', at(300, H + 7, 60)), box(34, 10, 60, '#989c92', at(300, H + 5, 140)), box(9, 34, 9, '#b4b8b0', at(236, H + 17, 150)), box(15, 6, 15, '#1b2a33', at(236, H + 37, 150)), box(17, 1.4, 17, '#b4b8b0', at(236, H + 40.6, 150)), cyl(.3, .3, 12, dk, at(236, H + 47, 150)), box(50, 18, 44, '#7e867d', at(214, H + 9, 232)), box(40, 13, .6, '#39443f', at(214, H + 7, 209.8)));
  for (let i = 0; i < 60; i++) { const a = R() * 6.28, q = 620 + R() * 1200, x = Math.cos(a) * q, z = -300 + Math.sin(a) * q; if (Math.abs(x) < 460 || z < z0 - D / 2 + 60) continue; const h = 6 + R() * 12; G.push(box(14 + R() * 16, h, 12 + R() * 14, ['#b7b0a2', '#a39c90', '#c0beb6', '#8f5a48'][R() * 4 | 0], at(x, H + h / 2, z, 0, R() * 3))); }
  for (let i = 0; i < 260; i++) { const s = i % 2 ? 1 : -1, x = s > 0 ? 430 + R() * 90 : -250 - R() * 120, z = 420 - R() * 1900, h = 5 + R() * 6; G.push(A.prim(new THREE.IcosahedronGeometry(h * .6, 0), ['#33452a', '#3d5230', '#2c3d26'][R() * 3 | 0], at(x, H + h * .45, z))); }
  mesh(merge(G), M.plain, r).castShadow = false; mesh(merge(P), M.plain, r).castShadow = false;
  for (const [x, z, a] of [[196, -10, 1.9], [196, 30, 1.9], [196, 70, 1.9], [214, 200, 0]]) { const j = f16v(); j.burners.forEach(b => b.visible = false); j.root.position.set(x, H + j.gearH, z); j.root.rotation.y = a; r.add(j.root); }
  for (const [x, z] of [[-120, -60], [-150, -20], [-118, 24]]) { const l = new THREE.Mesh(FL.buildLauncher(), M.plain); l.position.set(x, H, z); l.scale.setScalar(1.3); l.rotation.y = .2; l.castShadow = true; r.add(l); }
  r.deckY = H; r.cat = V(0, H, 170); r.land0 = V(0, H, 120); r.landDir = V(0, 0, -1); r.stage = V(165, H, -120); r.jbd = { position: { y: 0 }, rotation: { x: 0 } }; r.runway = 1; return r;
}
