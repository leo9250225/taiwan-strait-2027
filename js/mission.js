// 戰役飛行任務：各階段的目標、事件與勝負。畫面與武器由 game.js 透過 ctx 提供。
import * as THREE from 'three';
import * as A from './aircraft.js';
import * as FL from './fleet.js';
import { picUnit } from './pic-unit.js';
const v = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), pct = x => Math.round(x) + '%';
const mm = (g, mat = A.M.plain) => { const m = new THREE.Mesh(A.merge(g), mat); m.castShadow = m.receiveShadow = true; return m; };

export function radarModel() { const g = new THREE.Group(); g.add(mm([A.box(26, 9, 22, '#6d7268', A.at(0, 0, 0)), A.box(12, 7, 10, '#8b8f84', A.at(0, 7, 0)), A.cyl(1.6, 2.4, 12, '#50565a', A.at(0, 15, 0)), A.box(7, 5, 9, '#5a6154', A.at(18, -1, 4))])); const d = new THREE.Group(); d.position.y = 24; const r = [A.box(27, 13, 1.4, '#c9cdc6', A.at(0, 0, -1, -.18))]; for (let i = -4; i < 5; i++) r.push(A.box(.5, 13, .6, '#767c78', A.at(i * 3, 0, .3, -.18))); r.push(A.box(3, 3, 5, '#4b5256', A.at(0, -2, 2))); d.add(mm(r)); g.add(d); g.dish = d; return g; }
export function airfieldModel() { const g = new THREE.Group(), L = 760, r = [A.box(250, 26, L + 60, '#6b6a62', A.at(0, -6, 0)), A.box(62, .6, L, '#24282b', A.at(-40, 7.3, 0)), A.box(26, .5, L - 60, '#2f3437', A.at(40, 7.25, 0))]; for (let i = 0; i < 16; i++) r.push(A.box(1.6, .3, 22, '#e4e6e2', A.at(-40, 7.8, -L / 2 + 40 + i * 45))); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) r.push(A.box(3.4, .3, 30, '#e4e6e2', A.at(-60 + i * 8, 7.8, s * (L / 2 - 24)))); for (let i = 0; i < 4; i++) r.push(A.box(38, 15, 44, '#7e8580', A.at(94, 14, -210 + i * 78)), A.box(30, 11, 1, '#30383c', A.at(75, 12.5, -210 + i * 78, 0, Math.PI / 2))); r.push(A.box(11, 46, 11, '#b9beb9', A.at(92, 30, 180)), A.box(19, 8, 19, '#26343c', A.at(92, 55, 180))); g.add(mm(r)); const lt = [], lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.4, 1.2) }); for (let i = 0; i < 20; i++) for (const s of [-1, 1]) lt.push(A.box(1.4, 1, 1.4, '#ffffff', A.at(-40 + s * 33, 8, -L / 2 + 20 + i * 38))); g.lights = mm(lt, lm); g.add(g.lights); return g; }
// 陸上飛彈陣地：type → [名稱, 飛彈, 射程, 冷卻秒數, 目標]
export const BATTERY = { sky: ['天弓陣地', '天弓三型', 4200, 13, 'air'], pac: ['愛國者陣地', '愛國者三型', 3600, 11, 'air'], sting: ['刺針陣地', '刺針', 1900, 9, 'air'], hf: ['雄風岸置陣地', '雄風三型', 9000, 32, 'sea'] };
export function batteryModel(type) { const g = new THREE.Group(), n = type === 'sting' ? 2 : 3; for (let i = 0; i < n; i++) { const pk = { sky: 'tk3', pac: 'pac3' }[type], l = pk ? picUnit(pk) : new THREE.Mesh(FL.buildLauncher(), A.M.plain); l.scale.setScalar(type === 'sting' ? 1.1 : 1.9); l.position.set((i - (n - 1) / 2) * 34, 0, (i % 2) * 16); l.rotation.y = (i - 1) * .18; l.castShadow = true; g.add(l); } g.add(mm([A.box(96, 5, 6, '#77704f', A.at(0, 1.5, 34)), A.box(6, 5, 46, '#77704f', A.at(-52, 1.5, 10)), A.box(6, 5, 46, '#77704f', A.at(52, 1.5, 10)), A.box(8, 6, 13, '#4d5744', A.at(30, 3, -22)), A.cyl(.35, .35, 20, '#4b5256', A.at(33, 14, -22)), A.box(92, 1.4, 60, '#6d6a56', A.at(0, -.6, 6))])); return g; }
export class Base {
  constructor(x, m) { this.x = x; this.m = m; this.t = 0; this.ev = (m.key_events || []).map(e => ({ ...e })); this.objs = []; this.hours = m.mods.coalition / 12; this.setup?.(); if (!m.blue) this.arm(); }
  top(x, z, r) { const h = this.x.world().h; let b = [x, -99, z]; for (let i = 0; i < 80; i++) { const a = i * 2.4, q = r * Math.sqrt(i / 80), X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q, y = h(X, Z); if (y > b[1]) b = [X, y, Z]; } return v(b[0], b[1] + 2, b[2]); }
  // 紅軍視角：陣地是可以攻擊的目標，也會開火
  arm() { this.bat = (this.m.batteries || []).map(([t, x, z, r, n], i) => { const e = this.ground(batteryModel(t), this.top(x, z, r), { n: n || BATTERY[t][0], hp: 70, r: 34, pt: 110 }, 8); return Object.assign(e, { bt: t, bc: 9 + i * 5 }); }); }
  live(l) { return l.filter(e => !e.dead); }
  fire(dt) {
    if (this.noFire || !this.bat?.length || this.x.G().won) return; const P = this.x.P(), G = this.x.G(); for (const b of this.bat) { if (b.dead || (b.bc -= dt) > 0) continue; const [, ms, R, cd, to] = BATTERY[b.bt], p = b.m.position.clone().add(v(0, 20, 0)); b.bc = cd * (.8 + Math.random() * .5) * G.rate;
      if (to === 'sea') { this.hf(p, 1); continue; } if (this.x.jam() || G.emCd > 0 || P.pos.y < 60 || P.pos.distanceTo(p) > R) { b.bc = 1.5; continue; } G.emCd = 3.2 * G.rate; this.x.missile(p, v(0, 1, .5), false, P, false, ms); this.x.feed(`${b.n}　發射${ms}`); }
  }
  hf(p, n) { for (let i = 0; i < n; i++) this.x.later(i * .8, () => { const s = this.x.escorts[Math.random() * 2 | 0].m, t = { k: 's', T: { r: 60, sf: 1 }, m: s, hp: 1e9, vel: v(0, 0, 0), guard: () => { if (Math.random() > .6) return false; this.x.feed('護衛艦攔截雄風三型'); return true; } }; Object.assign(this.x.missile(p.clone().add(v(i * 40, 0, 0)), v(.3, .5, .6), false, t, true, '雄風三型'), { max: 620, life: 18, hitCb: () => { this.x.feed('護衛艦遭雄風三型命中'); this.x.G().epts += 40; } }); }); }
  batRow() { return this.bat?.length ? [['飛彈陣地', `${this.bat.length - this.live(this.bat).length}/${this.bat.length}`]] : []; }
  add(o) { this.x.scene.add(o); this.objs.push(o); return o; }
  dispose() { this.objs.forEach(o => this.x.scene.remove(o)); if (this.x.world().trim) this.x.world().trim.emissive.setRGB(0, 0, 0); }
  ground(m, p, T, aim) { m.position.copy(p); this.add(m); const e = { k: 'g', nat: T.nat || '台灣', T: { r: 26, pt: 90, sf: 1, st: 1, spd: 0, ...T }, rad: T.rad, n: T.n, hp: T.hp, max: T.hp, r: T.r || 26, m, vel: v(0, 0, 0), aimY: aim, ph: 0, keep: 1, upd: (e, dt) => { if (e.dead) { if ((e.t += dt) < 40 && Math.random() < dt * 16) { const q = e.m.position; this.x.fx.add(q.x, q.y + aim, q.z, 3, 26, 3, 3.4, 10, 62, .04, .04, .045, .75, 0, .5); if (Math.random() < .3) this.x.fx.add(q.x, q.y + aim * .6, q.z, 2, 12, 2, .8, 10, 24, 5, 1.6, .3, .9, 1); } } else if (m.dish) m.dish.rotation.y += dt * 1.3; } }; this.x.foes().push(e); return e; }
  update(dt) {
    // 天空空了又沒有任務目標：把下一批提前到兩秒後，不讓玩家對著空海面飛
    if (this.x.G().won || this.x.foes().some(e => !e.dead) || this.marks().some(q => !q.f)) this.quiet = 0; else if ((this.quiet = (this.quiet || 0) + dt) > .6) { const L = this.ev.filter(e => !e.done), d = Math.min(...L.map(e => e.at)) - this.t - .9; if (L.length && d > 0) for (const e of L) e.at -= d; }
    this.t += dt; for (const e of this.ev) if (!e.done && this.t >= e.at) { e.done = 1; this.x.banner(`${e.time}　${e.text}`); this.x.feed(`${e.time}　${e.text}`); this.x.snd.tone(560, .25, .09, 'sine'); this[e.do]?.(); }
    if (this.hours > 0 && !this.x.G().won) { this.hours -= dt / 12 * (this.m.hourRate ?? 1); if (this.hours <= 0) { this.hours = 0; this.arrive(); } } this.fire(dt); this.tick(dt);
  }
  // 指揮中心派出的特殊任務：座機被擊落，由下一架接手
  get left() { return (this.m.jets || 0) - (this.shot || 0); } relief() { if (!this.m.jets) return false; this.shot = (this.shot || 0) + 1; return this.left > 0; }
  arrive() { this.x.banner('外部聯合艦隊介入'); for (let i = 0; i < 3; i++) { const e = this.x.spawn('f', i, i % 2 ? 'fa18e' : 'f35c'); e.m.position.set(3600 + i * 160, 700 + i * 60, -1600 - i * 200); e.yaw = 1.57; } const s = this.x.spawn('s', 1, 'shoup'); s.m.position.set(2900, 0, 900); s.yaw = 1.5; }
  hoursRow() { return ['外部介入', this.hours > 0 ? (this.hours >= 10 ? Math.ceil(this.hours) : this.hours.toFixed(1)) + ' 小時' : '已介入', this.hours < 2]; }
  marks() { return []; } killed() { } result() { return { Coalition_Response_Hours: Math.ceil(this.hours) }; } won() { return true; } action() { } why() { return ''; } label() { return ''; }
}

/* 方案 A：對地打擊 */
class Strike extends Base {
  setup() {
    const S = this.m.sites; this.rad = S.rad.map(([x, z, r, n]) => this.ground(radarModel(), this.top(x, z, r), { n, hp: 60, r: 24, rad: 1 }, 14));
    this.run = S.run.map(([x, z, a, y, n]) => { const m = airfieldModel(); m.rotation.y = a; return this.ground(m, v(x, y, z), { n, hp: 150, r: 70, pt: 140 }, 10); });
    this.noFire = !!this.m.tower; const P = this.x.P(); P.asm = Math.max(P.asm, 6);
  }
  salvo() { const T = [...this.rad, ...this.run]; T.forEach((e, i) => this.x.later(i * .35, () => { const p = v(e.m.position.x * .5 + i * 60, 1500, 1500), m = this.x.missile(p, e.m.position.clone().sub(p), true, e, true, i < 4 ? 'DF-17' : 'DF-16'); Object.assign(m, { max: 1100, s: 900, dmg: 26, hy: 1, life: 14 }); })); }
  tower() { this.sam = 1; this.noFire = 0; this.x.world().trim?.emissive.setRGB(1.6, .6, .15); this.x.tip('摧毀雷達，就能讓防空網失去導引。', 6); }
  counter() { for (let i = 0; i < 2; i++) { const e = this.x.spawn('s', i, i ? 'tuo620' : 'tuo619'); e.m.position.set(i ? 1500 : -500, 0, -2700); } /* 雄風三型是反艦飛彈，只打護衛艦 */ this.hf(v(-2300, 130, -2900), 3); }
  tick() { if (!this.live(this.rad).length && !this.off) { this.off = this.noFire = 1; this.x.banner('防空網失去導引', true); this.x.world().trim?.emissive.setRGB(0, 0, 0); } }
  rows() { const A_ = this.rad.length, B_ = this.run.length, a = A_ - this.live(this.rad).length, b = B_ - this.live(this.run).length; return [this.hoursRow(), ['預警雷達', `${a}/${A_}`], ...(B_ ? [['機場跑道', `${b}/${B_}`]] : []), ...this.batRow(), ...(this.sam ? [['101 防空網', this.off ? '失去導引' : '運作中', !this.off]] : [])]; }
  won() { return !this.live(this.rad).length && !this.live(this.run).length; } marks() { return []; }
}

/* 方案 B：封鎖 */
class Blockade extends Base {
  setup() { this.alert = this.m.state.Global_Alert; this.jam = 0; this.ships = (this.m.ships || [[-900, -1300], [1050, -1500], [-1750, -1900], [1900, -1100], [-300, -2500], [1500, -2600], [-2300, -900], [2500, -300]]).slice(0, this.m.target).map(([x, z], i) => { const o = this.add(FL.RED.supply(i)); o.position.set(x, 0, z); o.rotation.y = i * 1.3 + .5; this.x.wake(o, 90, 420, -o.L / 2); return { m: o, t: 0, d: 9e9, yaw: o.rotation.y }; }); }
  deploy() { const a = this.add(FL.RED.s055('102')); a.position.set(-450, 0, -700); this.x.wake(a, 80, 420, -100); this.cut = [this.add(FL.RED.ccg('2901')), this.add(FL.RED.ccg('5901'))].map((m, i) => { m.position.set(i ? 420 : -260, 0, -420); this.x.wake(m, 80, 420, -80); return { m }; }); this.x.tip('兩艘海警船會自己去登檢，你負責其他補給船。', 6); }
  cable() { this.jam = 18; this.bump(4); this.x.feed('對方指管中斷，飛彈停火 18 秒'); }
  standoff() { const S = this.m.standoff; this.x.choose(this.m.key_events.find(e => e.do === 'standoff').text, S.text, S.options, o => { this.bump(o.alert); if (o.jam) this.jam = o.jam; if (o.hours) this.hours = Math.max(1, this.hours + o.hours); this.left().sort((a, b) => a.d - b.d).slice(0, o.ships).forEach(s => this.board(s)); this.x.feed(`${o.label}　${o.hint}`); }); }
  bump(n) { this.alert = clamp(this.alert + n, 0, 100); } left() { return this.ships.filter(s => !s.done); }
  board(s) { if (s.done) return; s.done = 1; this.x.G().pts += 60; this.bump(-1); this.x.feed('補給船登檢完成　+60'); this.x.snd.tone(780, .15, .07, 'sine'); if (!this.left().length) this.x.banner('封鎖線建立完成', true); }
  killed(e) { if (e.bt) { this.bump(5); this.x.feed('攻擊陸上陣地，國際警戒 +5'); } else if (!e.T.st) this.bump(e.k === 's' ? 4 : 2); }
  tick(dt) {
    const P = this.x.P(); this.bump(.05 * dt); if (this.jam > 0) { this.jam -= dt; this.x.G().emCd = Math.max(this.x.G().emCd, .5); }
    for (const s of this.ships) { const q = s.m.position; q.x -= Math.sin(s.yaw) * 5 * dt; q.z -= Math.cos(s.yaw) * 5 * dt; if (s.done) continue; s.d = Math.hypot(q.x - P.pos.x, q.z - P.pos.z); s.t = s.d < 520 && P.pos.y < 420 ? s.t + dt : Math.max(0, s.t - dt * .4); if (s.t > 2) this.board(s); }
    for (const c of this.cut || []) { const q = c.m.position; if (!c.s || c.s.done) c.s = this.left().filter(s => !this.cut.some(o => o !== c && o.s === s)).sort((a, b) => a.m.position.distanceTo(q) - b.m.position.distanceTo(q))[0]; if (!c.s) continue; const d = c.s.m.position.clone().sub(q), L = d.length(); if (L > 130) { q.addScaledVector(d, 27 * dt / L); c.m.rotation.y = Math.atan2(-d.x, -d.z); } else if ((c.t = (c.t || 0) + dt) > 6) { c.t = 0; this.board(c.s); } }
    if (this.alert >= this.m.alertMax && !this.x.G().won) this.x.lose('國際警戒值突破上限，封鎖行動被迫中止。少擊落敵機，專心登檢。', '封鎖中止');
  }
  rows() { return [this.hoursRow(), ['補給船', `${this.ships.length - this.left().length}/${this.ships.length}`], ['國際警戒', pct(this.alert), this.alert > 65], ...this.batRow(), ...(this.jam > 0 ? [['對方斷訊', Math.ceil(this.jam) + ' 秒']] : [])]; }
  marks() { return this.left().map(s => ({ p: s.m.position.clone().add(v(0, 34, 0)), t: s.t > 0 ? `登檢 ${Math.round(s.t / 2 * 100)}%` : `補給船 ${(s.d / 1000).toFixed(1)} km` })); }
  won() { return !this.left().length; } result() { return { ...super.result(), Global_Alert: Math.round(this.alert) }; }
}

/* 方案 C：誘敵與護航 */
class Diversion extends Base {
  setup() { this.heat = 78; this.low = 0; this.sup = 'heat'; this.hp = 100; this.k = 0; this.hc = 14; this.sub = this.add(FL.buildSub(false)); this.x.wake(this.sub, 30, 220, -44); this.A = v(500, 0, -500); this.B = v(2500, 0, -4000); this.C = v(3000, 0, -1600); this.zone = v(-2100, 330, -1500); const d = this.zone; const ring = this.add(new THREE.Mesh(new THREE.TorusGeometry(620, 3, 6, 80).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.1, .3), transparent: true, opacity: .55 }))); ring.position.copy(d); this.uav = []; for (let i = 0; i < 3; i++) this.drone(i); this.path(0); }
  drone(i) { const m = this.add(i % 2 ? FL.RED.gj11() : FL.RED.wz7()); m.rotation.order = 'YXZ'; this.uav.push({ m, a: i * 1.6, r: 420 + i % 3 * 90, y: 270 + i * 38 }); }
  path(k) { const a = 1 - k, p = this.A.clone().multiplyScalar(a * a).addScaledVector(this.C, 2 * a * k).addScaledVector(this.B, k * k); return p; }
  alarm() { this.x.tip(this.x.touch ? '按「支援」切換支援編隊去哪一邊。' : '按 T 切換支援編隊去哪一邊。', 7); }
  decoy() { this.heat = Math.min(100, this.heat + 20); for (let i = 3; i < 6; i++) this.drone(i); }
  bomber() { for (let i = 0; i < 2; i++) { const m = this.add(FL.RED.h6k()); m.position.set(-3400, 900 + i * 60, 600 + i * 260); m.rotation.y = -Math.PI / 2; (this.h6 ||= []).push(m); } const T = this.x.foes().filter(e => !e.dead && e.T.sf).slice(0, 4); if (!T.length) T.push(this.x.spawn('s', 1, 'shoup')); T.forEach((e, i) => this.x.later(3 + i * .5, () => this.h6 && !e.dead && Object.assign(this.x.missile(this.h6[i % 2].position, v(1, 0, -.6), true, e, true, '鷹擊-21'), { max: 900, hy: 1, life: 16, dmg: 95 }))); this.heat = Math.min(100, this.heat + 10); }
  action() { this.sup = this.sup === 'heat' ? 'sub' : 'heat'; this.x.feed(`支援編隊　轉往${this.sup === 'heat' ? '南海誘敵' : '潛艦護航'}`); this.x.snd.tone(620, .12, .07, 'sine'); } label() { return `支援：${this.sup === 'heat' ? '誘敵' : '護航'}`; }
  tick(dt) {
    const P = this.x.P(), F = this.x.foes(), nz = Math.hypot(P.pos.x - this.zone.x, P.pos.z - this.zone.z) < 1300; if (this.x.G().won) return;
    this.heat = clamp(this.heat + (-.75 + (this.sup === 'heat' ? 1.15 : 0) + (nz ? 1.7 : 0)) * dt, 0, 100); this.low = this.heat < this.m.heatMin ? this.low + dt : Math.max(0, this.low - dt * .5); if (this.low > 15) return this.x.lose('誘敵熱度低於 60% 太久，對方看穿佯動。把支援調去誘敵，或飛進金色圈圈。', '佯動失敗');
    if (this.k < 1) { this.k = Math.min(1, this.k + dt / (this.m.seconds || 175)); const p = this.path(this.k), q = this.path(Math.min(1, this.k + .01)); this.sub.position.set(p.x, -1 + Math.sin(this.t) * .4, p.z); if (this.k < .99) this.sub.rotation.y = Math.atan2(p.x - q.x, p.z - q.z); if (this.k >= 1) { this.x.banner('潛艦抵達伏擊點', true); this.x.G().pts += 200; }
      if ((this.hc -= dt) < 0) { this.hc = 34; for (let i = 0; i < 2; i++) { const e = this.x.spawn('h', i, 'mh60r'); e.orbit = this.sub.position; e.or = 300; e.m.position.set(p.x + (i ? 900 : -900), 260, p.z - 900); e.hunt = 1; } this.x.feed('MH-60R 反潛直升機逼近潛艦'); }
      const n = F.filter(e => e.hunt && !e.dead && e.m.position.distanceTo(p) < 700); this.hp -= n.length * (this.sup === 'sub' ? .35 : 1.05) * dt; if (this.sup === 'sub' && (this.sc = (this.sc || 0) - dt) < 0) { this.sc = 5; if (n[0]) this.x.hurt(n[0], 13, '支援編隊'); } if (this.hp <= 0) return this.x.lose('潛艦遭反潛直升機擊沉。護航支援可以大幅減輕傷害。', '潛艦損失'); }
    for (const u of this.uav) { u.a += dt * .2; const c = Math.cos(u.a), s = Math.sin(u.a); u.m.position.set(this.zone.x + c * u.r, u.y, this.zone.z + s * u.r); u.m.rotation.set(0, Math.PI - u.a, .35); } for (const m of this.h6 || []) m.position.x += 150 * dt;
  }
  rows() { return [this.hoursRow(), ['誘敵熱度', pct(this.heat), this.heat < 64], ...(this.low > 0 ? [['熱度不足', `${Math.max(0, Math.ceil(15 - this.low))} 秒後失敗`, 1]] : []), ['潛艦航程', pct(this.k * 100)], ['潛艦狀況', pct(Math.max(0, this.hp)), this.hp < 45], ...this.batRow()]; }
  marks() { return [{ p: this.zone.clone().add(v(0, 60, 0)), t: '南海誘敵區' }, ...(this.k < 1 ? [{ p: this.sub.position.clone().add(v(0, 26, 0)), t: '093B 型核潛艦' }] : [])]; } won() { return this.k >= 1; }
}

/* 第二階段：航母決戰 */
const SEA = {
  red: { foe: ['CN', () => FL.buildWashington(), '喬治·華盛頓號'], esc: ['shoup', 'maya', 'mccampbell'], big: '鷹擊-20', by: '055', aew: () => FL.RED.kj600(), ally: '095 型核潛艦', sub: [true, '維吉尼亞級核潛艦'], win: '奪下制海權' },
  blue: { foe: ['US', () => FL.buildFujian(8), '福建艦'], esc: ['r055', 'r052', 'r052'], big: 'AGM-158C', by: '超級大黃蜂編隊', aew: () => FL.UNITS.e2d.build(), ally: '維吉尼亞級核潛艦', sub: [false, '095 型核潛艦（想定）'], win: '守住西太平洋' }
};
class Clash extends Base {
  setup() {
    const B = this.m.blue, D = this.D = SEA[B ? 'blue' : 'red'], st = this.m.state; this.loop = 1; this.own = B ? st.US_Carrier_HP : st.CN_Carrier_HP; this.yj = this.m.mods.yj; this.yc = 0; this.ammo = this.m.state.Red_Ammo_Stockpile; const c = D.foe[1](); c.rotation.y = 2.5; this.cv = this.ground(c, v(300, 0, -5100), { n: D.foe[2], nat: B ? '中國' : '美國', hp: 900, r: 78, pt: 600 }, 24); this.cv.k = 'c'; this.cv.hp = 9 * (B ? st.CN_Carrier_HP : st.US_Carrier_HP); if (!B) { const iz = FL.buildIzumo(); iz.rotation.y = 2.3; iz.position.set(1500, 0, -5700); this.add(iz); this.x.wake(iz, 120, 700, -120); } this.x.wake(c, 190, 900, -165);
    this.esc = [[-500, -4300, D.esc[0]], [900, -4200, D.esc[1]], [100, -3900, D.esc[2]]].map(([x, z, n], i) => { const e = this.x.spawn('s', i, n); e.m.position.set(x, 0, z); e.T = { ...e.T, st: 1, spd: 5 }; return e; }); this.cv.guard = m => { const n = this.esc.filter(e => !e.dead).length; if (m.hy || Math.random() > n * .24) return false; this.x.feed(B ? '反艦飛彈遭紅旗-9B 攔截' : '反艦飛彈遭神盾艦攔截'); return true; };
  }
  awacs() { this.kj = this.add(this.D.aew()); this.x.G().lr = 1.3; } ambush() { const e = this.esc.filter(e => !e.dead)[0]; if (e) { this.x.hurt(e, 999, this.D.ally); } }
  virginia() { const m = FL.buildSub(this.D.sub[0]); this.vs = this.ground(m, v(700, 0, -1300), { n: this.D.sub[1], nat: this.m.blue ? '中國' : '美國', hp: 70, r: 40, pt: 200 }, 6); this.vt = 45; this.x.tip('45 秒內擊沉逼近的核潛艦，否則我方航艦會中魚雷。', 7); }
  action() { if (this.yj <= 0) return this.x.tip(`${this.D.big} 已經用完。`, 2); if (this.yc > 0) return this.x.tip(`${this.D.by}重新裝填，${Math.ceil(this.yc)} 秒。`, 2); this.yj--; this.yc = 14; this.ammo -= this.m.blue ? 0 : 20; const p = v(-330, 30, -260), m = this.x.missile(p, v(0, 1, -.5), true, this.cv, true, this.D.big); Object.assign(m, { hy: 1, dmg: 95, max: 900, life: 20 }); this.x.banner(`${this.D.by}　${this.D.big} 發射`, true); }
  why() { return this.yj <= 0 ? '用完了' : this.yc > 0 ? `${Math.ceil(this.yc)} 秒` : this.cv.dead ? '沒有目標' : ''; }
  label() { return `${this.D.big} 剩 ${this.yj}${this.yc > 0 ? `　${Math.ceil(this.yc)} 秒` : ''}`; } us() { return Math.max(0, this.cv.hp / 9); }
  tick(dt) {
    if (this.kj) { const a = this.t * .06; this.kj.position.set(Math.cos(a) * 900, 900, 300 + Math.sin(a) * 900); this.kj.rotation.y = Math.PI - a; } this.yc = Math.max(0, this.yc - dt); if (this.x.G().won) return;
    if (this.us() <= this.m.threshold || this.cv.dead) return this.x.win(this.D.win); const n = this.x.foes().filter(e => !e.dead && e.k === 'f').length; this.own -= n * .07 * dt; if ((this.hs = (this.hs || 9) - dt) < 0 && n) { this.hs = 9; this.x.fx.boom(v(20, 22, (Math.random() - .5) * 220), 1); }
    if (this.vs && !this.vs.dead && (this.vt -= dt) < 0) { this.vs.dead = 1; this.vs.t = 99; this.vs.gone = 1; this.own -= 15; this.x.banner('我方航艦中魚雷'); this.x.fx.splash(v(40, 0, -60), 4); } if (this.own <= this.m.threshold) this.x.lose('我方航艦失去作戰能力。先擊落靠近的艦載機，再去打敵方航艦。', '航艦重創');
  }
  rows() { return [['敵方航艦', pct(this.us())], ['我方航艦', pct(Math.max(0, this.own)), this.own < 60], ['敵護衛艦', this.esc.filter(e => !e.dead).length + ' 艘'], ...(this.vs && !this.vs.dead ? [['核潛艦', Math.ceil(this.vt) + ' 秒', 1]] : [])]; }
  won() { return false; } result() { const a = Math.round(this.us()), b = Math.round(Math.max(0, this.own)); return this.m.blue ? { CN_Carrier_HP: a, US_Carrier_HP: b } : { US_Carrier_HP: Math.round(this.us()), CN_Carrier_HP: Math.round(Math.max(0, this.own)), Red_Ammo_Stockpile: Math.max(0, this.ammo) }; }
}
export const KINDS = { strike: Strike, blockade: Blockade, diversion: Diversion, clash: Clash };
