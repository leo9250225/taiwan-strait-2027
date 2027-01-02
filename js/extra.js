// 台灣、美國的玩家座機與基地，以及藍方任務會遇到的紅軍機艦。外形依公開照片簡化。
import * as THREE from 'three';
import * as A from './aircraft.js';
import * as FL from './fleet.js';
import { photoBody, spot } from './photo-units.js';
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
export const f16v = () => rig(FL.f16(), { L: 15, boom: 1, nose: -.05, bow: [3.75, .5, .4, .5], top: [1.02, 7.2, .98], slime: [[.86, .25, 7.6, 1.2, .09], [.1, 2.6, 13.9, .9, .1]], noz: [[0, 0, 14.1, .52, 1.1]], pilot: [4.4, .5], mark: 'tw', tail: [.13, 2.2, 13.3], wing: [3.4, .24, 10.6], gear: [5.6, 8.9, 1.2, 1.95], land: 1, tip: [4.7, 11], probe: [0, .9, -3], stores: [[2.2, -.75, 9.6, 3.8, .17, '#e4e7e8'], [-2.2, -.75, 9.6, 3.8, .17, '#e4e7e8']] });
const fa18e = () => rig(FL.fa18(1), { L: 18.4, nose: -.2, bow: [4.1, .56, .42, .5], top: [1.02, 8.4, .9], slime: [[.8, .1, 5.6, 1.1, .09], [1.62, .15, 13.8, 1.2, .09]], noz: [[1.05, 0, 16.8, .54, 1.1], [-1.05, 0, 16.8, .54, 1.1]], pilot: [5, .6], mark: 'us', tail: [1.95, 1.9, 14.9, -.38], wing: [5.6, 0, 12], gear: [4.6, 11.3, 1.55, 2.45], twin: 1, tip: [6.7, 12], probe: [1, .7, -5.6], stores: [[2.55, -.72, 10.6, 4.3, .24, '#9aa3a8', 1], [-2.55, -.72, 10.6, 4.3, .24, '#9aa3a8', 1]] });
const f35c = () => rig(FL.f35('C', 1), { L: 15.6, nose: -.1, bow: [3.72, .57, .46, .66], top: [.9, 8.4, .95], slime: [[.9, .12, 4, .8, .08]], noz: [[0, 0, 14.3, .66, 1.2]], pilot: [4.1, .66], mark: 'us', tail: [1.62, 1.6, 13.2, -.4], wing: [5.3, 0, 10.4], gear: [4.1, 9.8, 1.95, 2.2], twin: 1, tip: [6.4, 10.6], probe: [.8, .4, -4.6] });
Object.assign(A.JETS, {
  f16v: { name: 'F-16V', en: 'F-16V Block 20', side: 'TW', role: '多用途', hp: 100, speed: 1, turn: 1.14, aam: 6, asm: 4, w: ['AIM-120', 'AGM-84 魚叉', 'AGM-65', 'AGM-88'], sk: 'jam', skill: '電戰干擾', skillInfo: '7 秒內敵方飛彈全部失去導引', build: f16v },
  fa18e: { name: 'F/A-18E', en: 'F/A-18E 超級大黃蜂', side: 'US', role: '重掛載', hp: 115, speed: .97, turn: 1.04, aam: 8, asm: 4, w: ['AIM-120', 'AGM-158C', 'AGM-154', 'AGM-88'], sk: 'salvo', skill: '齊射', skillInfo: '一次向最多 4 個目標發射飛彈', build: fa18e },
  f35c: { name: 'F-35C', en: 'F-35C 閃電 II', side: 'US', role: '匿蹤突防', hp: 95, speed: 1.02, turn: 1.08, aam: 6, asm: 2, w: ['AIM-120', 'AGM-154', 'AGM-154', 'AGM-154'], sk: 'stealth', skill: '匿蹤', skillInfo: '7 秒內敵機無法鎖定你', build: f35c }
});

/* ---------- 紅軍戰機與艦艇 ---------- */
const once = {}, copy = (k, f) => () => { if (!once[k]) { const j = f(); for (const o of [j.gear, j.hook]) if (o) o.visible = false; once[k] = j.root; } return once[k].clone(); };
// 殲-20：長機身、鴨翼、DSI 進氣道、全動外傾垂尾、腹鰭
function j20() {
  const L = 20.8, b = '#74797b', d = '#676c6e', q = [loft([[0, .02, .02, .02, -.15, 1.6, d], [.4, .16, .12, .13, -.15, 1.6, d], [1.4, .46, .34, .36, -.12, 1.6, d], [2.6, .72, .54, .52, -.07, 1.65, d], [2.66, .73, .55, .53, -.07, 1.65, b], [3.8, .88, .7, .62, -.03, 1.75, b], [5.6, .98, .86, .7, .02, 1.9], [9, 1.35, .88, .85, .02, 2.2], [14, 1.45, .72, .85, 0, 2.4], [18, 1.2, .52, .62, 0, 2.4], [19.6, .9, .4, .45, 0, 2.2, d]], L, { color: b, seg: 44, sub: 6 })];
  for (const s of [1, -1]) q.push(A.duct([[5.6, .45, .55, .65, -.15, 3.6], [8.5, .7, .62, .8, -.12, 3], [14, .72, .6, .78, -.08, 2.6], [18.4, .62, .56, .56, 0, 2, d]], L, { x: 1.15 * s, color: b, seg: 30, sub: 4, rake: -.4, dp: 2 }), wing([{ x: 1.3, y: .3, le: 7.6, te: 10.4, th: .16 }, { x: 3.9, y: .55, le: 9.9, te: 10.9, th: .05 }], L, s, b), wing([{ x: 1.6, y: .1, le: 9.6, te: 17.6, th: .34 }, { x: 6.5, y: 0, le: 15, te: 17, th: .08 }], L, s, b, d),
    wing([{ x: 1.75, y: .4, le: 15.4, te: 18.8, th: .2 }, { x: 2.7, y: 2.75, le: 17.6, te: 19.4, th: .06 }], L, s, d), wing([{ x: 1.7, y: -.5, le: 15.8, te: 18, th: .12 }, { x: 2.1, y: -1.25, le: 16.8, te: 18, th: .05 }], L, s, d));
  const r = new THREE.Group(); mesh(merge(q), M.j20, r); r.add(new THREE.Mesh(loft([[2.9, .1, .06, .1, .38, 2], [4, .46, .5, .2, .46, 2], [5.4, .54, .62, .2, .56, 2], [7.4, .14, .12, .1, .86, 2]], L, { seg: 18, sub: 4, crease: 2 }), M.glass), A.burner(.7, 0, 9.4, .52, 6), A.burner(-.7, 0, 9.4, .52, 6)); mesh(merge([.7, -.7].map(x => nozzle(x, 0, 18.6 - L / 2, .56, 1.5))), M.metal, r); mesh(pilot(5.6 - L / 2, .5), M.plain, r); for (const s of [1, -1]) { const d = decal('low', 1.3, .65); d.position.set(4.6 * s, .2, 15.4 - L / 2); d.rotation.x = -Math.PI / 2; r.add(d); } return { root: r };
}
// 敵我共用同一組精細模型
for (const [k, f] of [['f16v', f16v], ['fa18e', fa18e], ['f35c', f35c]]) FL.UNITS[k].build = copy(k, f);
Object.assign(FL.UNITS, {
  j16: { nat: '中國', k: 'f', n: '殲-16', aa: '霹靂-15', gun: 1, build: copy('j16', A.buildJ16) },
  j20: { nat: '中國', k: 'f', n: '殲-20', stl: 1, aa: '霹靂-15', build: copy('j20', j20) },
  j15r: { nat: '中國', k: 'f', n: '殲-15T', aa: '霹靂-15', gun: 1, build: copy('j15', () => A.JETS.j15t.build()) },
  j35r: { nat: '中國', k: 'f', n: '殲-35', stl: 1, aa: '霹靂-15', build: copy('j35', () => A.JETS.j35.build()) },
  h6r: { nat: '中國', k: 'b', n: '轟-6K', build: FL.RED.h6k }, kj: { nat: '中國', k: 'b', n: '空警-600', build: FL.RED.kj600 },
  r055: { nat: '中國', k: 's', n: '055 型驅逐艦', aa: '紅旗-9B', gun: 1, build: () => FL.RED.s055('101') },
  r052: { nat: '中國', k: 's', n: '052D 型驅逐艦', aa: '紅旗-9B', gun: 1, build: () => FL.RED.s052('172') }
});
Object.assign(FL.FORCES, { rocaf: { f: ['f16v', 'm2000'], h: ['s70c'], s: ['tuo619', 'tuo620'], b: ['e2k'] }, red: { f: ['j16', 'j20'], h: ['j16'], s: ['r052', 'r055'], b: ['h6r'] }, redsea: { f: ['j15r', 'j35r'], h: ['j15r'], s: ['r055', 'r052'], b: ['kj'] } });

/* ---------- 支援機 ---------- */
// 反潛機：照四視圖做的 P-8A、P-3C；P-3C 四具 4 葉螺旋槳會轉
let propG; const spin = m => { m.onBeforeRender = () => { m.rotation.z = performance.now() * .021 % 6.2832; m.updateMatrixWorld(); }; return m; };
export function p8a() { const r = new THREE.Group(), b = photoBody('p8a'); r.add(b); r.wait = b.wait; return r; }
export function p3c() {
  const r = new THREE.Group(), b = photoBody('p3c'); r.add(b); r.wait = b.wait;
  propG ||= merge([cone(.44, 1.05, '#1d2022', at(0, 0, -.55, -Math.PI / 2)), cyl(.44, .44, .5, '#1d2022', at(0, 0, .2, Math.PI / 2), 16), ...[0, 1, 2, 3].flatMap(i => [[.95, '#24282b', 1.2, .4], [1.78, '#5b6367', .52, .36], [2.03, '#c5cacd', .08, .34]].map(([y, c, h, w]) => box(w, h, .07, c, new THREE.Matrix4().makeRotationZ(i * Math.PI / 2 + .4).multiply(at(0, y, 0, 0, .5, 0)))))]);
  for (const s of [1, -1]) for (const [x, v, u] of [[132, 341, 287], [250, 331, 298]]) { const p = spin(new THREE.Mesh(propG, M.plain)), d = FL.disc(2.1); p.position.set(...spot('p3c', u - 6, v, x * s)); d.position.copy(p.position); r.add(p, d); }
  return r;
}
const heavy = (b, w, h, o) => () => { const root = b(), g = () => { const q = new THREE.Group(); q.visible = false; root.add(q); return q; }; return { root, folds: [], gear: g(), gearH: 5, hook: g(), burners: [], tips: [V(w, h, o), V(-w, h, o)], probe: V(0, 2, -18), L: 39, wait: root.wait }; };
Object.assign(A.JETS, {
  p8a: { name: 'P-8A', en: 'P-8A 海神', side: 'US', role: '反潛', only: 1, asw: 1, hp: 170, speed: .8, turn: .74, aam: 5, asm: 0, w: ['Mk 54 魚雷', 'Mk 54 魚雷', 'Mk 54 魚雷', 'Mk 54 魚雷'], tp: ['mk54', 'Mk 54'], esc: 'fa18e', sk: 'jam', skill: '自衛干擾', skillInfo: '7 秒內敵方飛彈全部失去導引', build: heavy(p8a, 18.7, 1, 6.8) },
  p3c: { name: 'P-3C', en: 'P-3C 獵戶座', side: 'TW', role: '反潛', only: 1, asw: 1, hp: 160, speed: .72, turn: .76, aam: 6, asm: 0, w: ['MK 46 魚雷', 'MK 46 魚雷', 'MK 46 魚雷', 'MK 46 魚雷'], tp: ['mk46', 'MK 46'], esc: 'f16v', sk: 'jam', skill: '自衛干擾', skillInfo: '7 秒內敵方飛彈全部失去導引', build: heavy(p3c, 15.2, .2, -4) }
});
// 空投魚雷：本體加降落傘
let chG; export function torpedo(k) { const r = new THREE.Group(), b = photoBody(k), c = new THREE.Group(); b.scale.setScalar(2); r.add(b); chG ||= [new THREE.SphereGeometry(3.4, 18, 8, 0, 6.2832, 0, 1.35).applyMatrix4(at(0, 0, 13, Math.PI / 2, 0, 0, [1, .75, 1])), new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 10 }, (_, i) => [0, 0, 2.6, Math.cos(i * .628) * 3.3, Math.sin(i * .628) * 3.3, 13.6]).flat(), 3))]; c.add(new THREE.Mesh(chG[0], new THREE.MeshStandardMaterial({ color: '#d9dccf', side: 2, roughness: .9 })), new THREE.LineSegments(chG[1], new THREE.LineBasicMaterial({ color: '#c9ccc2' }))); c.visible = false; r.add(c); r.chute = c; r.rotation.order = 'YXZ'; return r; }
