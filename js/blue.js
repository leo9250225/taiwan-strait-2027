// 台灣、美國視角的飛行任務：防空、護航、反潛。地面設施是我軍的，守住它，也靠它反擊。
import * as THREE from 'three';
import * as A from './aircraft.js';
import * as FL from './fleet.js';
import { torpedo } from './extra.js';
import { UND } from './under.js';
import { cruise as airCruise } from './air.js';
import { Base, BATTERY, KINDS, radarModel, airfieldModel, batteryModel } from './mission.js';
const v = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), pct = x => Math.round(x) + '%', km = d => (d / 1000).toFixed(1) + ' km';
const face = d => Math.atan2(-d.x, -d.z);
const cruise = () => { const m = airCruise('cj10'); m.scale.setScalar(1.9); m.rotation.order = 'YXZ'; return m; };

class Blue extends Base {
  setup() {
    const m = this.m, S = m.sites || {}; this.us = m.side === 'US'; this.sites = []; this.raidN = 0;
    const put = (type, o, p, n, aim) => { o.position.copy(p); this.add(o); this.sites.push({ type, m: o, p, n, hp: 100, aim, cd: 5 + this.sites.length * 3 }); };
    for (const [x, z, r, n] of S.rad || []) put('rad', radarModel(), this.top(x, z, r), n, 14);
    for (const [x, z, a, y, n] of S.run || []) { const o = airfieldModel(); o.rotation.y = a; put('run', o, v(x, y, z), n, 10); }
    for (const [t, x, z, r, n] of m.batteries || []) put(t, batteryModel(t), this.top(x, z, r), n || BATTERY[t][0], 8);
    if (this.us) this.dd = [[-900, 0], [1000, -300]].map(([x, z], i) => { const o = this.add(FL.UNITS[i ? 'mccampbell' : 'shoup'].build()); o.position.set(x + (m.fleet?.[0] || 0), 0, z + (m.fleet?.[1] || 0)); o.rotation.y = .3; this.x.wake(o, 80, 420, -80); return o; });
    this.ch = m.charges || 4; this.ac = 0; this.start();
  }
  start() { }
  ok() { return this.sites.filter(s => s.hp > 0); }
  sam() { return this.ok().filter(s => BATTERY[s.type]?.[4] === 'air'); }
  air() { return this.x.foes().filter(e => !e.dead && !e.T.sf); }
  // 巡弋飛彈：真的會飛過來，打得下來
  raid(n, name = '長劍-10', from = this.m.from || [0, -9800]) {
    const T = this.ok(); if (!T.length) return; this.x.banner(`${name} 來襲　${n} 枚`); this.x.snd.tone(900, .3, .09); const k = this.raidN++;
    for (let i = 0; i < n; i++) { const s = T[(k + i) % T.length], m = cruise(); m.position.set(from[0] + (i - n / 2) * 260 + Math.random() * 120, 420 + i * 25, from[1] + i * 130 * Math.sign(from[1])); this.x.scene.add(m); const e = { k: 'm', nat: '中國', T: { r: 13, pt: 40, spd: 150, st: 1 }, U: {}, n: name, hp: 9, max: 9, r: 13, m, vel: v(0, 0, 0), ph: 0, site: s, upd: (e, dt) => this.fly(e, dt) }; e.dist = m.position.distanceTo(this.x.P().pos); this.x.foes().push(e); }
  }
  fly(e, dt) {
    if (e.dead) { e.gone = 1; return; } if (e.site.hp <= 0) e.site = this.ok()[Math.random() * this.ok().length | 0] || e.site; const p = e.m.position, q = e.site.p, dx = q.x - p.x, dz = q.z - p.z, D = Math.hypot(dx, dz), w = this.x.world(), y = D < 620 ? q.y + e.site.aim + D * .32 : Math.max(0, w.h(p.x, p.z), w.h(p.x + dx / D * 260, p.z + dz / D * 260)) + 95;
    e.vel.set(dx / D * 150, clamp((y - p.y) * 1.3, -70, 70), dz / D * 150); p.addScaledVector(e.vel, dt); e.m.rotation.set(Math.atan2(e.vel.y, 150), face(e.vel), 0); this.x.fx.add(p.x, p.y, p.z, 0, 0, 0, .9, 2, 9, .7, .7, .72, .4, 0);
    if (D < 26) { e.dead = e.gone = 1; this.x.fx.boom(p, 1.8); this.hitSite(e.site, 50, e.n); }
  }
  hitSite(s, d, n) { if (s.hp <= 0) return; s.hp -= d; this.x.snd.boom(s.p.distanceTo(this.x.P().pos)); this.x.G().epts += 30; if (s.hp <= 0) { this.x.banner(`${s.n}　失去作用`); this.x.G().epts += 100; } else this.x.feed(`${s.n}　遭${n}命中，剩 ${pct(s.hp)}`); }
  // 彈道飛彈：戰機打不到，由愛國者與天弓自動攔截
  salvo(n = 4, name = 'DF-16') {
    this.x.banner(`${name} 齊射　陣地自動攔截`); const T = this.ok(); if (!T.length) return; for (let i = 0; i < n; i++) this.x.later(i * .45, () => { const s = T[i % T.length], p = v(s.p.x * .5 + i * 90, 1900, (this.m.from?.[1] || -9800) * .8), k = this.sam().length;
      const t = { k: 'g', T: { r: 30, sf: 1 }, m: s.m, hp: 1e9, vel: v(0, 0, 0), aimY: s.aim, guard: () => { if (Math.random() > Math.min(.85, .25 + k * .2)) return false; this.x.feed(`${this.sam()[0]?.type === 'pac' ? '愛國者三型' : '天弓三型'}　攔截${name}`); return true; } };
      Object.assign(this.x.missile(p, s.p.clone().sub(p), true, t, true, name), { max: 1000, s: 850, life: 16, hy: 1, hitCb: () => this.hitSite(s, 26, name) }); });
  }
  dd16() { this.salvo(3, 'DF-16'); } df17() { this.salvo(3, 'DF-17'); }
  // 陣地反制：防空陣地打空中目標，雄風打紅軍艦艇
  fire(dt) {
    this.ac = Math.max(0, this.ac - dt); if (this.x.G().won) return; for (const s of this.sites) {
      const B = BATTERY[s.type]; if (s.hp <= 0) { if (Math.random() < dt * 12) this.x.fx.add(s.p.x, s.p.y + 10, s.p.z, 3, 24, 3, 3, 10, 55, .05, .05, .055, .7, 0, .5); continue; } if (s.m.dish) s.m.dish.rotation.y += dt * 1.3; if (!B || (s.cd -= dt) > 0) continue;
      const sea = B[4] === 'sea', t = this.x.foes().filter(e => !e.dead && (sea ? e.k === 's' : !e.T.sf) && e.m.position.distanceTo(s.p) < B[2]).sort((a, b) => a.m.position.distanceTo(s.p) - b.m.position.distanceTo(s.p))[0]; if (!t) { s.cd = 1.5; continue; }
      s.cd = B[3] * (2 + Math.random() * .8) * (this.ok().some(o => o.type === 'rad') ? 1 : 1.8); this.x.feed(`${s.n}　發射${B[1]}`); Object.assign(this.x.missile(s.p.clone().add(v(0, 20, 0)), v(0, 1, .2), true, t, sea, B[1]), { dmg: sea ? 45 : t.k === 'm' ? 40 : 17 });
    }
  }
  // 支援鍵：台灣是天弓齊射，美國是神盾艦標準六型齊射
  action() {
    if (this.ch <= 0) return this.x.tip('齊射次數用完了。', 2); if (this.ac > 0) return this.x.tip(`重新裝填，${Math.ceil(this.ac)} 秒。`, 2); const S = this.us ? this.dd.map(o => o.position.clone().add(v(0, 24, 0))) : this.sam().map(s => s.p.clone().add(v(0, 20, 0))); if (!S.length) return this.x.tip('防空陣地都失去作用了。', 2);
    const near = e => Math.min(9e9, ...this.ok().map(s => s.p.distanceTo(e.m.position))), T = this.air().sort((a, b) => (a.k !== 'm') - (b.k !== 'm') || near(a) - near(b)).slice(0, 3); if (!T.length) return this.x.tip('附近沒有空中目標。', 2); const n = this.us ? '標準六型' : '天弓三型';
    this.ch--; this.ac = 9; T.forEach((e, i) => this.x.later(i * .3, () => !e.dead && Object.assign(this.x.missile(S[i % S.length], v(0, 1, 0), true, e, true, n), { dmg: 45, max: 760, life: 20, hy: 1 }))); this.x.banner(`${n}　齊射`, true);
  }
  // 支援鍵現在按了有沒有用：空字串是可以，其他是原因
  why() { return this.ch <= 0 ? '用完了' : !(this.us ? this.dd : this.sam()).length ? '陣地失守' : this.ac > 0 ? `${Math.ceil(this.ac)} 秒` : this.air().length ? '' : '沒有目標'; }
  label() { return `${this.us ? '標準六型' : '天弓三型'} 剩 ${this.ch}${this.ac > 0 ? `　${Math.ceil(this.ac)} 秒` : ''}`; }
  arrive() { this.x.banner('聯軍抵達戰區', true); this.allied = 1; this.al = 0; }
  hoursRow() { return ['聯軍抵達', this.hours > 0 ? (this.hours >= 10 ? Math.ceil(this.hours) : this.hours.toFixed(1)) + ' 小時' : '已抵達']; }
  tick(dt) { if (this.allied && !this.x.G().won && (this.al -= dt) < 0) { const e = this.air()[0]; if (e) { this.al = 9; const P = this.x.P().pos; Object.assign(this.x.missile(v(P.x + 900, P.y + 300, P.z + 700), v(0, 0, -1), true, e, false, '聯軍 AIM-120'), { dmg: 26, life: 16 }); } } this.play(dt); }
  play() { }
  siteMarks() { return this.ok().map(s => ({ p: s.p.clone().add(v(0, 46, 0)), t: `${s.n}${s.hp < 100 ? ' ' + pct(s.hp) : ''}`, f: 1 })); }
  marks() { return this.siteMarks(); }
  result() { return { Coalition_Response_Hours: Math.ceil(this.hours) }; }
  won() { return false; }
}

/* 防空：攔下巡弋飛彈與轟炸機，保住陸上設施 */
class Shield extends Blue {
  start() { this.need = this.m.need || Math.ceil(this.sites.length * .5); this.ev.push(...(this.m.raids || []).map(r => ({ ...r, time: '警報', text: `雷達發現${r.name || '長劍-10'}`, do: 'inbound' }))); this.rl = (this.m.raids || []).length; }
  update(dt) { for (const e of this.ev) if (!e.done && e.do === 'inbound' && this.t + dt >= e.at) { e.done = 1; this.rl--; this.raid(e.n, e.name); } super.update(dt); }
  play() { if (this.ok().length < this.need && !this.x.G().won) this.x.lose('太多陸上設施失去作用。先打巡弋飛彈，並用支援鍵齊射。', '防線被突破'); }
  rows() { return [this.hoursRow(), ['陸上設施', `${this.ok().length}/${this.sites.length}`, this.ok().length <= this.need], ['來襲飛彈', this.x.foes().filter(e => e.k === 'm' && !e.dead).length + ' 枚'], ['後續波次', this.rl + ' 波']]; }
  won() { return this.rl <= 0 && !this.x.foes().some(e => e.k === 'm' && !e.dead); }
}

/* 指揮中心派出的空戰：架數、彈藥、敵機都由地圖帶入，結果再帶回去 */
class Sortie extends Blue {
  start() { const q = this.q = this.m.q; this.need = q.need; this.ch = q.sam; this.usedSam = this.usedNav = this.lost = this.kills = this.end_ = 0; this.nav = q.nav; this.nc = 5; this.ty = [...q.types]; this.vs = Array.from({ length: q.ships }, (_, i) => { const o = this.add(FL.UNITS[this.us ? i ? 'mccampbell' : 'shoup' : this.m.side === 'CN' ? 'r055' : 'tuo619'].build()); o.position.set(-500 + i * 900, 0, -1500 - i * 500); this.x.wake(o, 60, 330, -60); return o; }); }
  type() { return this.ty.shift(); }
  killed(e) { if (e.k === 'f') this.kills++; }
  get left() { return this.q.jets - this.lost; }
  // 座機被擊落：還有僚機在後方，就由下一架接手
  relief() { this.lost++; return this.left > 0; }
  sam() { return [1]; } ok() { return []; }
  action() {
    if (this.ch <= 0) return this.x.tip(`${this.q.tx.sam}打完了。`, 2); if (this.ac > 0) return this.x.tip(`重新接戰，${Math.ceil(this.ac)} 秒。`, 2); const P = this.x.P().pos, T = this.air().sort((a, b) => a.dist - b.dist).slice(0, Math.min(3, this.ch)); if (!T.length) return this.x.tip('附近沒有空中目標。', 2);
    this.ch -= T.length; this.usedSam += T.length; this.ac = 9; T.forEach((e, i) => this.x.later(i * .3, () => !e.dead && Object.assign(this.x.missile(v(P.x + 2400, 900 + i * 60, P.z + 700), v(-1, .1, -.2), true, e, true, this.q.tx.sam), { dmg: 45, max: 760, life: 20, hy: 1 }))); this.x.banner(`${this.q.tx.sam}　發射 ${T.length} 枚`, true);
  }
  why() { return this.ch <= 0 ? '用完了' : this.ac > 0 ? `${Math.ceil(this.ac)} 秒` : this.air().length ? '' : '沒有目標'; }
  label() { return `${this.q.tx.sam} 剩 ${this.ch}${this.ac > 0 ? `　${Math.ceil(this.ac)} 秒` : ''}`; }
  fire(dt) { this.ac = Math.max(0, this.ac - dt); if (this.vs.length && this.nav > 0 && !this.done && (this.nc -= dt) < 0) { const o = this.vs[this.usedNav % this.vs.length], e = this.air().find(e => e.m.position.distanceTo(o.position) < 3200); this.nc = e ? 11 : 2; if (e) { this.nav--; this.usedNav++; Object.assign(this.x.missile(o.position.clone().add(v(0, 22, 0)), v(0, 1, 0), true, e, false, this.q.tx.nav), { dmg: 26, life: 14 }); this.x.feed(`${this.q.tx.ship}　發射${this.q.tx.nav}`); } } }
  hoursRow() { return null; } arrive() { }
  update(dt) { super.update(dt); if (this.done && (this.end_ += dt) > 3.2 && !this.out) { this.out = 1; this.x.finish(true); } }
  rows() { return [['敵機', `${Math.max(0, this.need - this.kills)} 架`], ['我軍 ' + this.q.tx.jet, `${this.left} 架`, this.left < 2], ...(this.vs.length ? [[this.q.tx.nav, this.nav + ' 枚']] : [])]; }
  won() { if (!this.done) { this.done = 1; this.x.G().won = 1; this.x.G().emCd = 999; this.x.banner(this.m.side === 'CN' ? '台軍機群撤退' : '紅軍機群撤退', true); this.x.tip('', 0); } return false; }
  result() { return { lost: this.lost, kills: this.kills, sam: this.usedSam, nav: this.usedNav }; }
}

/* 護航：能源船進港，低空逼退海警船 */
class Escort extends Blue {
  start() { const m = this.m; this.got = this.lost = 0; this.alert = m.state.Global_Alert; this.port = v(m.port[0], 0, m.port[1]); this.ch = m.charges || 3; this.ships = m.convoy.map(([x, z], i) => { const o = this.add(FL.RED.supply(i)); o.position.set(x, 0, z); this.x.wake(o, 90, 420, -o.L / 2); return { m: o, wait: i * 7 }; }); this.cut = []; this.cc = 6; this.left_ = m.cutters; }
  sailing() { return this.ships.filter(s => !s.end); }
  cutter() { const i = this.m.cutters - this.left_--, o = this.add(FL.RED.ccg(['2901', '5901', '2502', '1303'][i % 4])), s = this.sailing().sort((a, b) => a.m.position.z - b.m.position.z)[i % Math.max(1, this.sailing().length)], f = this.m.cutFrom || [0, -2600], sd = i % 2 ? 1 : -1; o.position.set(f[0] + sd * (900 + i * 90), 0, f[1] + (i % 3) * 200); this.x.wake(o, 80, 420, -80); this.cut.push({ m: o, s, t: 0, b: 0, off: 0, hits: 0, sd }); this.x.feed('海警船出動，正在靠近能源船'); }
  repel(c, how) { c.hits++; c.off = c.hits > 1 ? 1e9 : 34; c.t = c.b = 0; this.x.G().pts += 60; this.x.feed(`${how}　海警船轉向　+60`); this.x.snd.tone(780, .15, .07, 'sine'); }
  action() { if (this.ch <= 0) return this.x.tip('伴航次數用完了，改用低空通過逼退。', 2); const c = this.cut.filter(c => c.off <= 0 && c.s && !c.s.end).sort((a, b) => b.b - a.b || a.d - b.d)[0]; if (!c) return this.x.tip('現在沒有海警船在逼近。', 2); this.ch--; this.repel(c, this.us ? '神盾艦切入伴航' : '海巡艦切入伴航'); }
  why() { return this.ch <= 0 ? '用完了' : this.cut.some(c => c.off <= 0 && c.s && !c.s.end) ? '' : '沒有海警船'; }
  label() { return `${this.us ? '神盾艦伴航' : '海巡伴航'} 剩 ${this.ch}`; }
  play(dt) {
    const P = this.x.P(); if (this.x.G().won) return; if (this.left_ > 0 && (this.cc -= dt) < 0) { this.cc = this.m.cutEvery || 16; this.cutter(); }
    for (const s of this.sailing()) { if ((s.wait -= dt) > 0) continue; const q = s.m.position, d = this.port.clone().sub(q); d.y = 0; const L = d.length(); s.d = L; if (!s.hold) q.addScaledVector(d, (this.m.speed || 30) * dt / L); s.m.rotation.y = face(d); if (L < 60) { s.end = 1; this.got++; this.x.G().pts += 120; this.x.banner(`能源船進港　${this.got}/${this.m.need}`, true); s.m.visible = false; } }
    for (const s of this.ships) s.hold = 0;
    for (const c of this.cut) { const q = c.m.position; c.d = Math.hypot(q.x - P.pos.x, q.z - P.pos.z); if (c.off > 0) { c.off -= dt; const a = v(c.sd, 0, -.4).normalize(); if (this.x.world().h(q.x + a.x * 200, q.z + a.z * 200) < -4) q.addScaledVector(a, 24 * dt); c.m.rotation.y = face(a); continue; } if (!c.s || c.s.end) c.s = this.sailing().sort((a, b) => a.m.position.distanceTo(q) - b.m.position.distanceTo(q))[0]; if (!c.s) continue;
      const d = c.s.m.position.clone().sub(q), L = d.length(); if (L > 150) { q.addScaledVector(d, (this.m.cutSpeed || 52) * dt / L); c.m.rotation.y = face(d); c.b = Math.max(0, c.b - dt); } else { c.s.hold = 1; if ((c.b += dt) > 11) { c.b = 0; c.s.end = 1; c.s.m.visible = false; this.lost++; this.alert += 4; c.off = 20; this.x.banner('能源船遭攔截帶走'); this.x.G().epts += 100; } }
      c.t = c.d < 520 && P.pos.y < 420 ? c.t + dt : Math.max(0, c.t - dt * .4); if (c.t > 1.6) this.repel(c, '低空通過'); }
    if (this.got >= this.m.need) return this.x.win('能源航線守住了'); if (this.lost > this.ships.length - this.m.need) this.x.lose('太多能源船被帶走。飛低一點，從海警船上方通過就能逼退。', '航線被切斷');
  }
  rows() { return [this.hoursRow(), ['進港', `${this.got}/${this.m.need}`], ['被帶走', `${this.lost} 艘`, this.lost >= this.ships.length - this.m.need], ['國際警戒', pct(this.alert)]]; }
  marks() { return [{ p: this.port.clone().add(v(0, 60, 0)), t: '港口', f: 1 }, ...this.sailing().map(s => ({ p: s.m.position.clone().add(v(0, 36, 0)), t: '能源船', f: 1 })), ...this.cut.filter(c => c.off <= 0 && c.s && !c.s.end).map(c => ({ p: c.m.position.clone().add(v(0, 40, 0)), t: c.t > 0 ? `逼退 ${pct(c.t / 1.6 * 100)}` : c.b > 0 ? `正在登檢 ${Math.ceil(11 - c.b)} 秒` : `海警船 ${km(c.d || 0)}`, hot: 1, lab: '海警船' }))]; }
  result() { return { ...super.result(), Global_Alert: Math.min(100, Math.round(this.alert)) }; }
}

/* 反潛：自己開反潛機，投聲納浮標找潛艦，鎖定滿了投魚雷；戰機在旁邊護航，潛艦會放誘餌、急轉、反擊我軍軍艦 */
const RNG = 1500, TOR = 80; let TID = 0;
class Hunt extends Blue {
  start() {
    const m = this.m; this.ch = m.charges || 9; this.k = 0; this.con = 0; this.hits = 0; this.heard = -9; this.guess = null; this.gt = 0; this.b = []; const P = m.path.map(([x, z]) => v(x, 0, z)); this.path = k => { const a = 1 - k; return P[0].clone().multiplyScalar(a * a).addScaledVector(P[1], 2 * a * k).addScaledVector(P[2], k * k); };
    this.sub = this.add(FL.buildSub(false)); this.sub.visible = false; this.J = A.JETS[this.us ? 'p8a' : 'p3c']; this.tn = this.J.tp[1]; this.tp = []; this.off = v(0, 0, 0); this.offT = v(0, 0, 0); this.ec = 5; this.sc = 34; this.fl = 100; const e = A.JETS[this.J.esc].build(); e.gear.visible = e.hook.visible = false; e.burners.forEach(b => b.flame.scale.y = .5); this.esc = this.add(e.root); this.esc.rotation.order = 'YXZ'; this.esc.position.set(m.start[0] + 90, m.start[1] + 30, m.start[2] - 60); if (!this.dd) this.dd = [[m.zone[0] * .25 - 700, -300], [m.zone[0] * .25 + 500, 100]].filter(([x, z]) => this.x.world().h(x, z) < -6).map(([x, z], i) => { const o = this.add(FL.UNITS[i ? 'tuo620' : 'tuo619'].build()); o.position.set(x, 0, z); this.x.wake(o, 34, 260, -28); return o; }); this.dk = 0; this.uav = m.uav || 4; for (let i = 0; i < this.uav; i++) this.decoy(i);
  }
  decoy(i) { const m = i % 2 ? FL.RED.gj11() : FL.RED.wz7(), z = this.m.zone; m.rotation.order = 'YXZ'; m.scale.setScalar(1.5); this.x.scene.add(m); this.x.foes().push({ k: 'u', nat: '中國', T: { r: 14, pt: 70, spd: 70, st: 1 }, U: {}, n: i % 2 ? '攻擊-11' : '無偵-7', hp: 24, max: 24, r: 14, m, vel: v(0, 0, 0), ph: 0, a: i * 1.6, dist: 9e9, upd: (e, dt) => { const p = m.position; if (e.dead) { e.t += dt; p.y -= 90 * dt; m.rotation.z += 3 * dt; this.x.fx.add(p.x, p.y, p.z, 3, 3, 3, 2, 6, 22, .07, .07, .07, .8, 0); if (p.y < Math.max(0, this.x.world().h(p.x, p.z)) || e.t > 9) { this.x.fx.splash(p, 1.6); e.gone = 1; } return; } e.a += dt * .16; const R = 620 + i * 70; p.set(z[0] + Math.cos(e.a) * R, 420 + i * 55, z[1] + Math.sin(e.a) * R); e.vel.set(-Math.sin(e.a) * R * .16, 0, Math.cos(e.a) * R * .16); m.rotation.set(0, Math.PI - e.a, .3); } }); }
  killed(e) { if (e.k === 'u' && ++this.dk === this.uav - 1) this.x.banner('識破佯動　目標在水下', true); }
  bomber() { for (let i = 0; i < 2; i++) this.x.spawn('b', i, 'h6r'); this.x.later(4, () => this.raid(3, '長劍-20')); }
  action() { if (this.ch <= 0) return this.x.tip('聲納浮標用完了。', 2); if (this.ac > 0) return; const p = this.x.P().pos; if (this.x.world().h(p.x, p.z) > -4) return this.x.tip('下面是陸地，飛到海面上再投。', 2); this.ch--; this.ac = 2.5; const r = this.add(new THREE.Mesh(new THREE.TorusGeometry(this.m.ear || 900, 2.6, 6, 90).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 1.4, 1.8), transparent: true, opacity: .6 }))); r.position.set(p.x, 3, p.z); this.b.push({ m: r, t: 42 }); this.x.fx.splash(v(p.x, 0, p.z), .8); this.x.feed(`${this.J.name}　投下聲納浮標`); }
  // 魚雷：鎖定滿、距離夠近才投得出去
  get near() { const P = this.x.P().pos; return Math.hypot(P.x - this.sub.position.x, P.z - this.sub.position.z); }
  get ready() { return this.con >= 100 && this.near < RNG && !this.tp.some(t => t.own); }
  drop() {
    const P = this.x.P(), G = this.x.G(), x = this.x; if (P.mCd > 0 || G.won) return; if (P.aam < 1) return x.tip('魚雷用完了。', 2); if (this.tp.some(t => t.own)) return x.tip('上一枚魚雷還在追潛艦。', 2); if (this.con < 100) { x.snd.tone(200, .15, .08); return x.tip(`聲納鎖定 ${pct(this.con)}，到 100% 才能投魚雷。`, 2); } if (this.near >= RNG) return x.tip(`太遠，再靠近 ${Math.ceil((this.near - RNG) / 10) * 10} 公尺。`, 2);
    P.aam--; P.mCd = 2; const m = this.add(torpedo(this.J.tp[0])); m.position.copy(P.pos).add(v(0, -3.4, 0)); m.rotation.y = P.yaw; this.tp.push({ own: 1, m, t: 0, st: 'air', vel: P.dir.clone().multiplyScalar(P.spd * .7), yaw: P.yaw, side: P.yaw + 1.9 }); x.snd.tone(150, .3, .12); x.feed(`${this.J.name}　投下 ${this.tn} 魚雷`);
  }
  // 魚雷入水：潛艦放誘餌、急轉；圓圈蓋住潛艦時比較不會被騙
  splash(t) {
    const x = this.x, p = t.m.position; t.st = 'run'; t.t = 0; p.y = .4; t.m.chute.visible = false; x.fx.splash(p.clone().setY(0), 2.2); x.snd.boom(p.distanceTo(x.P().pos) * 1.6); this.turn(); this.dc = this.add(new THREE.Mesh(new THREE.TorusGeometry(16, 1.6, 6, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2, 1.2), transparent: true, opacity: .8 }))); this.dc.position.copy(this.sub.position).setY(2); this.dc.life = 14;
    const f = Math.min(.8, (this.fool || 0) + (this.nb ? .18 : .6)); t.to = Math.random() < f ? 'dc' : 'sub'; if (!this.nb) x.tip('再投一枚浮標蓋住潛艦，魚雷才不會被騙。', 3);
  }
  turn() { const a = this.path(this.k), b = this.path(Math.min(1, this.k + .02)), d = b.sub(a).normalize(), s = this.off.dot(v(-d.z, 0, d.x)) > 0 ? -1 : 1, q = v(-d.z, 0, d.x).multiplyScalar(s * 330); this.offT = this.x.world().h(a.x + q.x, a.z + q.z) < -6 ? q : q.multiplyScalar(-.3); }
  torps(dt) {
    const x = this.x, sp = this.sub.position; for (const t of this.tp) {
      const p = t.m.position; t.t += dt; if (t.st === 'air') { const ch = t.t > .55; t.vel.y -= 30 * dt; if (ch) { const k = Math.exp(-1.5 * dt); t.vel.x *= k; t.vel.z *= k; t.vel.y = Math.max(t.vel.y, -72); t.m.chute.visible = true; t.m.chute.scale.setScalar(Math.min(1, (t.t - .55) * 2.2)); } p.addScaledVector(t.vel, dt); t.m.rotation.set(Math.atan2(t.vel.y, Math.hypot(t.vel.x, t.vel.z)), t.yaw, 0); if (p.y < 1) x.world().h(p.x, p.z) > -2 ? (t.x = 1, this.tell('land', p, '落在陸地上', '飛到海面上再投')) : this.splash(t); }
      else {
        const to = t.own ? t.to === 'dc' && this.dc ? this.dc.position : sp : t.tg.position, d = v(to.x - p.x, 0, to.z - p.z), D = d.length(), w = Math.atan2(-d.x, -d.z), e = Math.atan2(Math.sin(w - t.yaw), Math.cos(w - t.yaw)); t.yaw += clamp(e, -1.5 * dt, 1.5 * dt); p.x -= Math.sin(t.yaw) * TOR * dt; p.z -= Math.cos(t.yaw) * TOR * dt; p.y = 1.3; t.m.rotation.set(0, t.yaw, 0); for (const s of [-1, 1]) x.fx.add(p.x + s * 1.5, 1, p.z, s * 5, 3, 0, 2.2, 3, 11, .88, .93, .96, .5, 0);
        if (D < (t.own ? 26 : 34)) { t.x = 1; const f = p.clone().setY(0); x.fx.splash(f, 5); if (!t.own) x.fx.boom(f, 2.2, 1); x.snd.boom(f.distanceTo(x.P().pos) * .6); if (!t.own) this.shipHit(); else if (t.to === 'dc') { this.con = 45; this.fool = (this.fool || 0) - .25; this.tell('dc', f, '沒打中，打到誘餌', '重新鎖定，再投一次'); } else this.hit(); } else if (t.t > 26) { t.x = 1; if (t.own) { this.con = 60; this.tell('lost', p, '沒打中，沒追上', '靠近一點再投'); } }
      }
      if (t.x) { t.end = this.t; x.scene.remove(t.m); }
    } this.tp = this.tp.filter(t => !t.x); if (this.dc && (this.dc.life -= dt) > 0) { this.dc.scale.setScalar(1 + (this.t * .9 % 1) * 1.4); this.dc.material.opacity = Math.min(.8, this.dc.life * .3) * (1 - this.t * .9 % 1); } else if (this.dc) { x.scene.remove(this.dc); this.dc = null; }
  }
  // 魚雷的結果：大字＋小窗停在命中的地方＋不同音效，打中和沒打中一眼分得出來
  tell(k, p, t, sub) {
    const x = this.x, ok = k === 'hit'; this.res = { k, id: this.tp.find(t => t.own)?.id || ++TID, p: p.clone().setY(0), a: (this.tp.find(t => t.own)?.yaw || 0) + 1.9, at: x.G().clock }; x.verdict(ok, t, sub, ok ? [this.hits, this.m.need] : null);
    if (ok) [660, 880, 1320].forEach((f, i) => x.later(.18 + i * .13, () => x.snd.tone(f, .3, .12, 'sine'))); else [420, 260].forEach((f, i) => x.later(.15 + i * .2, () => x.snd.tone(f, .28, .1, 'triangle')));
    if (ok) for (const d of [.4, .9]) x.later(d, () => x.fx.splash(this.res.p, 4));
  }
  hit() { this.con = 0; this.hits++; this.fool = 0; this.turn(); this.x.G().pts += 150; const n = this.m.need - this.hits; this.tell('hit', this.sub.position, '打中潛艦！', n > 0 ? `再打中 ${n} 次就能擊退` : '潛艦被擊退了'); if (n <= 0) this.x.win('093B 型核潛艦被逼退'); }
  shipHit() { this.fl = Math.max(0, this.fl - 22); this.x.G().epts += 60; this.x.banner(`敵方魚雷打中我軍軍艦　剩 ${pct(this.fl)}`); if (this.fl <= 0) this.x.lose('護衛艦被潛艦擊沉。潛艦被浮標聽到時不敢開火，浮標不要斷。', '軍艦沉沒'); }
  // 潛艦反擊：沒有被聽到的時候，對我軍軍艦射魚雷
  strike(dt) { if (!this.dd?.length || (this.sc -= dt * (this.nb ? .25 : 1)) > 0) return; this.sc = 38; const o = this.dd[Math.random() * this.dd.length | 0], m = this.add(torpedo('mk54')), p = this.sub.position; m.position.set(p.x, .3, p.z); m.scale.setScalar(1.6); this.tp.push({ m, t: -30, st: 'run', tg: o, yaw: Math.atan2(p.x - o.position.x, p.z - o.position.z) }); this.x.banner('潛艦發射魚雷，正衝向我軍軍艦'); this.x.snd.tone(420, .5, .1); }
  // 護航戰機：飛在旁邊，見到敵機就打
  guard(dt) {
    const P = this.x.P(), m = this.esc, s = Math.sin(P.yaw), c = Math.cos(P.yaw), f = 1 - Math.exp(-2.6 * dt), q = P.pos.clone().add(v(58 * c - 105 * s, 16 + Math.sin(this.t * .7) * 5, -58 * s - 105 * c)); q.y = Math.max(q.y, this.x.world().h(q.x, q.z) + 40); m.position.lerp(q, f); m.rotation.set(P.pitch, P.yaw, P.roll * .9);
    if ((this.ec -= dt) < 0) { this.ec = 6 + Math.random() * 3; const e = this.x.foes().filter(e => !e.dead && !e.T.sf && e.dist < 3600).sort((a, b) => a.dist - b.dist)[0]; if (e) { this.x.missile(m.position, e.m.position.clone().sub(m.position), true, e, false, 'AIM-120'); this.x.feed(`${this.J.esc === 'f16v' ? 'F-16V' : 'F/A-18E'}　發射AIM-120`); } }
  }
  // 小窗：魚雷從機腹掉下、開傘、入水、追潛艦
  // 魚雷離目標還有多遠
  left(t) { const q = t.to === 'dc' && this.dc ? this.dc.position : this.sub.position; return Math.max(10, Math.ceil(Math.hypot(q.x - t.m.position.x, q.z - t.m.position.z) / 10) * 10); }
  pip() {
    const r = this.res, C = this.x.G().clock, K = this.J.tp[0]; if (r && C - r.at < (this.x.G().won ? 9 : 3.2)) { const x = { t: { hit: '打中潛艦', dc: '打到誘餌，潛艦逃走', lost: '沒追上', land: '落在陸地' }[r.k], c: r.k === 'hit' ? '#1f9d57' : '#6b7580', big: 1, full: this.x.G().won && C - r.at > .5 }; if (r.k !== 'land') return { ...x, un: a => UND.view({ k: K, id: r.id, to: r.k === 'dc' ? 'dc' : 'sub', u: r.k === 'lost' ? .55 : 1, r: r.k, at: C - r.at }, C, a) }; const p = r.p; return { ...x, from: v(p.x + Math.sin(r.a) * 90, 40, p.z + Math.cos(r.a) * 90), to: v(p.x, 6, p.z) }; }
    const t = this.tp.find(t => t.own); if (!t) return null; const p = t.m.position; if (t.st === 'run') { const l = this.left(t); t.l0 ??= l; t.l0 = Math.max(t.l0, l); t.u = Math.max(t.u || 0, 1 - (l - 20) / Math.max(60, t.l0 - 20)); return { big: 1, t: `魚雷追擊中 ${l} 公尺`, un: a => UND.view({ k: K, id: t.id ||= ++TID, to: t.to, u: t.u }, C, a) }; }
    const ch = t.t > .55, a = t.yaw + 1.9, R = 26; return { big: 1, span: ch ? 11 : 7, lift: 0, from: v(p.x + Math.sin(a) * R, Math.max(3, p.y + 4), p.z + Math.cos(a) * R), to: p.clone().add(v(0, ch ? 2.5 : .5, 0)), t: ch ? '魚雷開傘落海' : `投下 ${this.tn} 魚雷` };
  }
  // 現在該做什麼
  now(P, touch) {
    const k = (b, d) => touch ? `按「${b}」` : `按 ${d}`, g = this.guess || this.sub.position, b = q => { const y = Math.atan2(P.pos.x - q.x, P.pos.z - q.z) - P.yaw; return Math.atan2(Math.sin(y), Math.cos(y)); }; if (this.tp.some(t => t.own && t.st === 'run')) return this.nb || this.ch < 1 ? [`魚雷追擊中，還有 ${this.left(this.tp.find(t => t.own))} 公尺`] : [`潛艦要跑了，${k('浮標', 'T')}蓋住它`, 'sup'];
    if (this.tp.some(t => t.own)) return ['魚雷正在落海']; if (this.con >= 100) return P.aam < 1 ? ['魚雷用完了'] : this.near < RNG ? [`鎖定完成，${k('魚雷', 'F')}`, 'msl'] : [`鎖定完成，還差 ${Math.ceil((this.near - RNG) / 10) * 10} 公尺`, Math.abs(b(this.sub.position)) > .5 ? 'hard' : 'boost'];
    const c = this.t - this.heard < 3, q = c ? this.sub.position : g, D = Math.hypot(P.pos.x - q.x, P.pos.z - q.z), y = b(q); if (this.nb) return D < 700 && this.nb < 2 && this.ch > 0 && this.ac <= 0 ? [`聽到潛艦了，再${k('浮標', 'T')}鎖更快`, 'sup'] : [`聽到潛艦，鎖定中 ${pct(this.con)}`]; if (D < 650) return this.ch > 0 ? this.ac > 0 ? ['浮標正在聽'] : [`潛艦就在下面，${k('浮標', 'T')}`, 'sup'] : ['浮標用完了']; return Math.abs(y) > .5 ? [`潛艦在${Math.abs(y) > 2.2 ? '後面' : y > 0 ? '左邊' : '右邊'}，${k('找潛艦', 'Q')}`, 'hard'] : [`往前飛，還差 ${Math.ceil((D - 600) / 100) * 100} 公尺`];
  }
  why() { return this.ch <= 0 ? '用完了' : ''; } label() { return `聲納浮標 剩 ${this.ch}`; } under() { return this.x.G().won ? 0 : 1; }
  play(dt) {
    const P = this.x.P().pos; if (this.x.G().won) return; this.k = Math.min(1, this.k + dt / this.m.seconds); const p0 = this.sub.position.clone(), first = !this.go; this.go = 1; this.off.lerp(this.offT, 1 - Math.exp(-.16 * dt)); const p = this.path(this.k).add(this.off); this.sub.position.set(p.x, -1, p.z); if (!first && this.k < .99) { const w = Math.atan2(p0.x - p.x, p0.z - p.z), y = this.sub.rotation.y; this.sub.rotation.y = y + clamp(Math.atan2(Math.sin(w - y), Math.cos(w - y)), -.5 * dt, .5 * dt); } else { const q = this.path(this.k + .01); this.sub.rotation.y = Math.atan2(p.x - q.x, p.z - q.z); }
    this.guard(dt); this.strike(dt); this.torps(dt); if (this.x.G().won) return;
    let n = 0; for (const b of this.b) { b.t -= dt; const h = Math.hypot(b.m.position.x - p.x, b.m.position.z - p.z) < (this.m.ear || 900); b.m.material.color.setRGB(h ? 2.4 : .3, h ? .5 : 1.4, h ? .2 : 1.8); b.age = (b.age || 0) + dt; b.m.material.opacity = Math.min(h ? .6 : b.age < 4 ? .45 : .1, b.t * .1); if (h) n++; if (b.t <= 0) this.x.scene.remove(b.m); } this.b = this.b.filter(b => b.t > 0);
    if (n) { if (this.t - this.heard > 3) { this.x.banner('聲納接觸'); this.x.snd.tone(1450, .5, .08, 'sine'); } this.heard = this.t; if (this.con < 100 && this.con + (3 + n * 4) * dt >= 100) { this.x.banner('聲納鎖定完成', true); this.x.snd.tone(1250, .3, .1); } this.con = Math.min(100, this.con + (3 + n * 4) * dt); } else if (this.t - this.heard > 8) this.con = Math.max(0, this.con - 1.5 * dt); this.nb = n; const nr = Math.hypot(P.x - p.x, P.z - p.z); this.sub.visible = this.t - this.heard < 3 || nr < 1100 || this.res?.k === 'hit' && this.x.G().clock - this.res.at < 3.2;
    // 空中清空後：告訴玩家敵人在水下，隔一陣子再有敵機回來掩護
    const air = this.x.foes().some(e => !e.dead && !e.T.sf && e.k !== 'm'); if (air) this.qt = 0; else { if (!this.qt) this.x.tip('', 0), this.x.banner('護航機已清空敵機', false, '跟著紅色箭頭飛，到了就投浮標'); this.qt = (this.qt || 0) + dt; if (this.qt > 28 && (this.cov = this.cov || 0) < 3) { this.cov++; this.qt = 0; for (let i = 0; i < 2; i++) this.x.spawn('f', i); this.x.banner('2 架敵機來了，護航機去攔'); } }
    if ((this.gt -= dt) < 0) { this.gt = 22; const r = Math.random() * 6.28, d = 250 + Math.random() * 450; this.guess = v(p.x + Math.cos(r) * d, 40, p.z + Math.sin(r) * d); } if (this.k >= 1) this.x.lose('潛艦通過了防線。在「可疑海域」附近多投幾枚浮標，讓圓圈重疊。', '潛艦穿越');
  }
  rows() { return [...(this.m.done ? [] : [this.hoursRow()]), ['潛艦航程', pct(this.k * 100), this.k > .7], ['聲納鎖定', pct(this.con)], ['魚雷命中', `${this.hits}/${this.m.need}`], ...(this.dd?.length ? [['我軍軍艦', pct(this.fl), this.fl < 50]] : [])]; }
  marks() { const c = this.t - this.heard < 3; return [...this.tp.filter(t => t.own && t.st === 'run').map(t => ({ p: t.m.position.clone().setY(10), f: 1, tor: 1, t: `我的魚雷　${this.left(t)} 公尺` })), ...(c ? [{ p: this.sub.position.clone().add(v(0, 30, 0)), t: '093B 型核潛艦', lab: '敵潛艦', hot: 1 }, ...this.tp.filter(t => !t.own).map(t => ({ p: t.m.position.clone().setY(12), t: '敵魚雷', lab: '敵魚雷' }))] : this.guess ? [{ p: this.guess, foe: 1, lab: '潛艦大約在這', t: '潛艦大約在這' }] : [])]; }
}
export const makeMission = (x, m) => new { ...KINDS, shield: Shield, escort: Escort, hunt: Hunt, sortie: Sortie }[m.kind](x, m);
