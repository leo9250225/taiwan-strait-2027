// 3D 街道的連線：最多三位玩家同隊，每位都是一名士兵，空位由電腦隊友補滿。伺服器跑 WalkCo，網頁用 WalkView 照資料畫
// 介面和平面版（street-co.js）一樣：step(dt)、put(座位, 操作)、do(座位, 動作, 參數)、sit(座位, 進出)、snapFor(座位, 事件)、over、ev
import { WalkSim, MAG, setMap } from './walk-sim.js';
import { MAP, free, Z } from './walk-map.js';
import { AMMO, TEAM } from './street-sim.js';
export const WS = ['b1', 'b2', 'b3'];
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, num = (v, a, b) => Math.min(b, Math.max(a, +v || 0)), hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), PH = ['hide', 'go', 'aim', 'fire'];
// 真人越多，敵兵越強：每條街、每一級、1～3 人各幾倍（大於 1 比較難）。用 tests/walkcotune.mjs 算
export const WT = { yp: { easy: [1.04, 1.49, 3.1], mid: [.95, 1.38, 1.94], hard: [.88, 1.25, 1.74] }, jm: { easy: [1.07, 1.4, 2.77], mid: [.94, 1.23, 1.94], hard: [.96, 1.27, 2.35] }, yp_r: { easy: [0.81, 1.23, 2.2], mid: [0.97, 1.08, 1.94], hard: [1.23, 1.31, 1.94] }, jm_r: { easy: [0.8, 1.4, 2.33], mid: [0.83, 1.15, 1.63], hard: [0.97, 1.08, 1.46] } };
// 朋友越多，每個人帶的越少
const kit = (lv, n) => n > 2 ? [0, 1, 1, 60, 1] : n > 1 ? [0, 1, 1, 80, 2] : [...AMMO[lv]];
const CTX = ['dn', 'aim', 'pop', 'safe', 'camp'];
const body = (i, x, z, am) => ({ me: 1, i, num: i, x, z, st: 0, hp: 100, mag: MAG, rl: 0, cd: 0, heat: 0, ro: 0, roc: 0, rx: 0, rz: -1, quiet: 9, mv: 0, wp: 0, am, yaw: 0, kl: 0, fix: 0, out: 0, on: 0, c: { dn: 0, aim: null, pop: 0, safe: 0, camp: [x, z, 0] } });
export class WalkCo extends WalkSim {
  // n、goal、lim、team 和 out（哪幾位已經沒有隊友可以接手）：接在別的關卡後面時帶著前面的傷亡進來
  constructor({ map = 'yp', lv = 'mid', seats = ['b1'], rnd, x = 1, out = [], ...o } = {}) {
    setMap(map); super({ lv, ...o, ...(rnd && { rnd }) }); this.xk = x; this.map = map; const n = Math.max(1, seats.length), S = [MAP.me, ...MAP.mates]; this.P = WS.map((r, i) => body(i, ...S[i], kit(lv, n))); this.in = this.P.map(() => ({ st: 0, g: -1 })); seats.forEach(r => { const a = this.P[WS.indexOf(r)]; if (a) { a.on = 1; a.out = out.includes(r) ? 1 : 0; } });
    /* 玩家坐掉的位子，電腦隊友就少一名 */ this.mates = S.map(([x, z], i) => ({ num: i, w: [0, 3, 4, 0][i % 4], x, z, st: 0, hp: 100, ms: 1, yaw: MAP.yaw || 0, t: this.rnd() * 2, path: [] })).filter((q, i) => !this.P[i]?.on).slice(0, Math.max(0, Math.min(4, this.team) - this.P.filter(a => a.on && !a.out).length)); this.L0 = { ...this.L }; this.me = this.P.find(a => a.on) || this.P[0]; this.scale();
  }
  scale() { const n = Math.max(1, this.P.filter(a => a.on).length), x = globalThis.WX ?? (WT[this.map]?.[this.lv]?.[n - 1] ?? 1) * this.xk, B = this.L0; this.L.eh = B.eh * x ** .6; this.L.on = B.on + n - 1 + Math.max(-1, Math.round(Math.log2(x) * .8)); this.L.hp = Math.max(4, Math.round(B.hp * x ** .3)); this.L.aim = B.aim / x ** .2; this.L.dn = B.dn * x ** .4; }
  // 現在算的是哪一位玩家
  on(a, f) { if (this.cur === a) return f(); const o = this.cur, m = this.me, save = q => { for (const k of CTX) q.c[k] = this[k]; }; if (o) save(o); this.cur = this.me = a; for (const k of CTX) this[k] = a.c[k]; const v = f(); save(a); this.cur = o; this.me = m; if (o) for (const k of CTX) this[k] = o.c[k]; return v; }
  us() { return this.P.filter(a => a.on && !a.out && !((a === this.cur ? this.dn : a.c.dn) > 0)); }
  by(u) { const L = this.us(); if (L.length) this.me = L.reduce((b, a) => hyp(a.x - u.x, a.z - u.z) < hyp(b.x - u.x, b.z - u.z) ? a : b); }
  say(t, o) { this.ev.push({ t, a: this.cur ? this.cur.i : -1, ...o }); }
  sit(r, on) {
    const a = this.P[WS.indexOf(r)]; if (!a || !!a.on === !!on) return; setMap(this.map); if (on) { const L = this.mates.filter(q => q.hp > 0), q = L[0]; Object.assign(a, body(a.i, q ? q.x : MAP.me[0], q ? q.z : MAP.me[1], kit(this.lv, this.P.filter(p => p.on).length + 1)), { on: 1, fix: a.fix + 1, kl: 0 }); a.c.safe = 2.5; if (q) this.mates.splice(this.mates.indexOf(q), 1); else if (this.res > 0) this.res--; else a.out = 1; this.in[a.i] = { st: 0, g: -1 }; }
    else { a.on = 0; if (!a.out) this.mates.push({ num: 10 + a.i, w: 0, x: a.x, z: a.z, st: 0, hp: a.c.dn > 0 ? 0 : 100, back: a.c.dn > 0 && this.res > 0 ? 6 : 0, ms: 1, yaw: a.yaw, t: 0, path: [], ph: 'hide', stay: 0 }); } this.scale(); this.by({ x: a.x, z: a.z });
  }
  // 手機送來的操作：自己站在哪裡、鏡頭看哪裡、對到哪個敵兵
  put(r, w) { const a = this.P[WS.indexOf(r)]; if (!a?.on || !w || typeof w !== 'object') return; const b = +w.b || 0, L = Array.isArray(w.c) ? w.c : []; this.in[a.i] = { ok: w.f === a.fix, px: num(w.x, -200, 200), pz: num(w.z, -400, 200), mv: num(w.m, 0, 1), fire: b & 1, st: Math.min(2, b >> 1 & 3), wp: Math.min(4, b >> 3 & 7), g: Number.isInteger(w.g) ? w.g : -1, k: num(w.k, 0, 9), aim: { x: num(L[0], -200, 200), y: num(L[1], 0, 6), z: num(L[2], -400, 200), yaw: wrap(num(w.y, -50, 50)), pit: num(w.p, -1, 1) } }; }
  do(r, k, i) { const a = this.P[WS.indexOf(r)]; if (!a?.on || a.out || this.over) return; setMap(this.map); this.on(a, () => { if (this.dn > 0) return; const q = num(i, -4, 4); if (k === 'roll') this.roll(Math.sin(q), -Math.cos(q)); if (k === 'load') this.load(); }); }
  // 對準誰由手機說，伺服器再看一次方向對不對、有沒有被擋住
  look() { const a = this.cur, I = a && this.in[a.i]; if (!I || I.g < 0) return null; const f = this.foes.find(f => f.id === I.g && f.hp > 0); if (!f) return null; const d = hyp(f.x - a.x, f.z - a.z); if (d > 4 && Math.abs(wrap(Math.atan2(f.x - I.aim.x, -(f.z - I.aim.z)) - I.aim.yaw)) > .2 + 2 / d) return null; return { f, k: I.k, d, e: I.k < 3 ? this.seen({ x: a.x, z: a.z, st: this.pop ? 0 : a.st }, f) : 0 }; }
  // 倒下以後：先接手電腦隊友，沒有隊友就等後面的人趕上來；人都用完就在旁邊看
  swap() { const m = this.me; if (this.mates.some(q => q.hp > 0)) { super.swap(); m.fix++; return; } if (this.res > 0) { this.res--; let [x, z] = MAP.yaw ? this.behind(9) : [0, Math.min(Z.back - 2, Math.max(...this.us().map(a => a.z), m.z) + 9)]; if (!MAP.yaw) { x = [-3, 3, 0, 5, -6].find(x => free(x, z)); if (x === undefined) [x, z] = MAP.me; } Object.assign(m, { x, z, hp: 100, mag: MAG, rl: 0, st: 0, ro: 0, quiet: 9, wp: 0 }); m.fix++; this.safe = 2; this.say('swap', {}); return; } m.out = 1; this.say('out1', {}); if (!this.us().length && !this.mates.some(q => q.hp > 0)) { this.over = { win: 0, why: 'men' }; this.ph = 'end'; this.say('lose', {}); } }
  foeHit(f, n, by, how) { const h = f.hp; super.foeHit(f, n, by, how); if (h > 0 && f.hp <= 0 && by?.me) by.kl++; }
  step(dt) {
    setMap(this.map); this.cur = null; if (this.over) { this.me = this.us()[0] || this.me; return this.after(dt); } this.t += dt;
    for (const a of this.P) { if (!a.on || a.out) continue; const I = this.in[a.i]; if (I.aim) a.yaw = I.aim.yaw; this.on(a, () => { if (I.wp !== undefined && I.wp !== a.wp && (!I.wp || a.am[I.wp] > 0)) this.arm(I.wp); this.mine(dt, I.ok ? I : { ...I, px: a.x, pz: a.z, mv: 0, fire: 0 }); }); if (this.over) return; }
    this.by(MAP.yaw ? { x: MAP.far[0], z: MAP.far[1] } : { x: 0, z: -40 }); this.world(dt);
  }
  /* ---------- 送給手機 ---------- */
  ref(u) { return !u ? 0 : u.me ? ['p', u.i] : u.ms ? ['m', u.num] : u.id !== undefined ? ['f', u.id] : [r1(u.x0 ?? u.x), r1(u.z0 ?? u.z)]; }
  pack(e) { const o = { t: e.t, a: e.a }; for (const k of ['u', 'T', 'f']) if (e[k]) o[k] = this.ref(e[k]); if (e.hit) o.hit = 1; if (e.w) o.w = e.w; if (e.k) o.k = e.k; if (e.how) o.how = e.how; if (e.t === 'kill') o.b = e.by?.me ? e.by.i : -1; if (e.q) o.q = e.t === 'boom' ? [e.q.k, r1(e.q.x), r1(e.q.y), r1(e.q.z)] : this.tid(e.q); return o; }
  tid(q) { return q.id ??= this.tn = (this.tn || 0) + 1; }
  snapFor(r, ev) { return this.snap(ev); }
  snap(ev) {
    const S = this; if (S.sev !== ev) { S.sev = ev; S.evp = ev.map(e => S.pack(e)); }
    const d = { w3: S.map, t: r2(S.t), c: [S.left, S.kills, S.goal, S.downs, S.lim, S.res, S.mk], ev: S.evp, P: S.P.map(a => a.on ? [1, r2(a.x), r2(a.z), r2(a.yaw), a.st, r1(a.hp), r1(a.c.dn), a.out, a.mag, r1(a.rl), a.wp, a.am.slice(1), r1(Math.max(0, a.ro)), r1(a.mv), a.fix, a.kl, r2(a.rx), r2(a.rz)] : 0),
      M: S.mates.filter(q => q.hp > 0).map(q => [q.num, q.w, r2(q.x), r2(q.z), r2(q.yaw), q.st, PH.indexOf(q.ph), (q.run ? 1 : 0) | (q.sl ? 2 : 0) | (q.hit > 0 ? 4 : 0)]),
      F: S.foes.filter(f => !f.gone && (f.hp > 0 || (f.dt || 0) < 1.2)).map(f => [f.id, f.w, r2(f.x), r2(f.z), r2(f.yaw), f.st, Math.max(0, r1(f.hp)), PH.indexOf(f.ph), (f.run ? 1 : 0) | (f.sl ? 2 : 0) | (f.hit > 0 ? 4 : 0), f.T?.me ? f.T.i : -1, r1(num(f.t, -1, 20)), r1(Math.min(20, S.t - (f.saw ?? -20)))]),
      T: S.thr.map(q => [S.tid(q), q.k, r1(q.x), r1(q.y), r1(q.z), r1(q.x0), r1(q.y0), r1(q.z0), r2(q.t), r2(q.T), r2(q.u), q.foe ? 1 : 0, q.own ? q.own.i : -1]) }; if (S.over) d.o = { win: S.over.win, why: S.over.why || '' }; return d;
  }
}
// 網頁這一邊：自己的動作馬上演，命中、受傷、輸贏都等伺服器說
const LOCAL = new Set(['mine', 'load', 'full', 'roll', 'toss', 'near', 'nolie', 'out']);
export class WalkView extends WalkSim {
  constructor({ map = 'yp', lv = 'mid', seats = ['b1'] }, seat, send) { setMap(map); super({ lv }); this.map = map; this.seat = seat; this.mi = WS.indexOf(seat); this.send = send; this.foes = []; this.pool = 0; this.pals = []; this.mates = []; this.cn = [this.n0, 0, this.goal, 0, this.lim, 2, 0]; const S = [MAP.me, ...MAP.mates]; [this.me.x, this.me.z] = S[this.mi]; this.me.i = this.mi; this.me.am = kit(lv, seats.length); this.me.kl = 0; this.fix = 0; this.wt = 0; this.KL = [0, 0, 0]; this.ON = WS.map(r => seats.includes(r) ? 1 : 0); this.old = 0; }
  get left() { return this.cn ? this.cn[0] : 0; } first() { } spawn() { } get co() { return 1; }
  // 伺服器說了才算
  foeHit() { } hurt() { } chk() { } swap() { } nade() { return 0; } boom(q) { q.done = 1; }
  say(t, o) { if (!LOCAL.has(t)) return; if (t === 'mine') o.a = this.mi; this.ev.push({ t, ...o }); }
  roll(x, z) { const v = super.roll(x, z); if (v) this.send('do', { a: 'roll', i: r2(Math.atan2(x, -z)) }); return v; }
  load() { const m = this.me, o = m.rl; super.load(); if (!(o > 0) && m.rl > 0) this.send('do', { a: 'load' }); }
  arm(k) { const v = super.arm(k); if (v) this.at = this.t; return v; }
  // 丟出去的那一下多送 0.3 秒，伺服器才不會漏掉
  toss() { const k = this.me.wp, n = this.thr.length; super.toss(); if (this.thr.length > n) { this.tk = k; this.tt = this.t + .3; this.at = this.t; } }
  un(q) { if (!q) return null; const [k, i] = q; if (k === 'f') return this.foes.find(f => f.id === i); if (k === 'm') return this.mates.find(m => !m.pal && m.num === i); if (k === 'p') return i === this.mi ? this.me : this.pals.find(p => p.i === i); return { x: k, z: i, st: 0, yaw: 0 }; }
  take(d) {
    if (!d || !Array.isArray(d.P)) return; const first = this.last === undefined; this.last = 1; this.old = 0; this.cn = d.c; [, this.kills, this.goal, this.downs, this.lim, this.res, this.mk] = d.c; const m = this.me, near = (o, x, z) => { if (o.x === undefined || hyp(o.x - x, o.z - z) > 5) { o.x = x; o.z = z; } o.sx = x; o.sz = z; };
    d.P.forEach((q, i) => { this.ON[i] = q ? 1 : 0; if (!q) { this.pals = this.pals.filter(p => p.i !== i); return; } this.KL[i] = q[15]; if (i !== this.mi) { let p = this.pals.find(p => p.i === i); if (!p) this.pals.push(p = { pal: 1, i, num: 20 + i, ms: 1, yaw: q[3] }); near(p, q[1], q[2]); Object.assign(p, { sy: q[3], st: q[4], hp: q[7] || q[6] > 0 ? 0 : q[5], w: q[10], ro: q[12], mv: q[13], run: q[13] > .2 && q[4] < 2 ? 1 : 0, sl: q[13] > .2 ? 1 : 0, ph: 'hide', out: q[7] }); return; }
      const was = this.dn > 0; m.hp = q[5]; this.dn = q[7] ? 1 : q[6]; this.out1 = q[7]; m.kl = q[15]; if (q[14] !== this.fix || first) { this.fix = q[14]; m.x = q[1]; m.z = q[2]; } else if (!(m.ro > 0) && hyp(m.x - q[1], m.z - q[2]) > 4.5) { m.x = q[1]; m.z = q[2]; } if (was && !(this.dn > 0)) Object.assign(m, { mag: q[8], rl: 0, wp: 0, st: 0, ro: 0 }); if (Math.abs(m.mag - q[8]) > 9 && !(m.rl > 0) && !(q[9] > 0)) m.mag = q[8]; if (!(this.t - (this.at ?? -9) < 1.5)) { m.am = [0, ...q[11]]; if (!q[10] && m.wp > 2) m.wp = 0; } });
    { const O = this.mates; this.mates = d.M.map(q => { const o = O.find(x => !x.pal && x.num === q[0]) || { num: q[0], ms: 1, hp: 100, yaw: q[4] }; near(o, q[2], q[3]); return Object.assign(o, { w: q[1], sy: q[4], st: q[5], ph: PH[q[6]] || 'hide', run: q[7] & 1, sl: q[7] & 2 ? 1 : 0, hit: q[7] & 4 ? .2 : 0 }); }).concat(this.pals); }
    { const O = this.foes, K = new Set(); this.foes = d.F.map(q => { K.add(q[0]); const o = O.find(x => x.id === q[0]) || { id: q[0], yaw: q[4], dt: 0 }; near(o, q[2], q[3]); if (q[6] <= 0 && o.hp > 0) o.dt = 0; return Object.assign(o, { w: q[1], sy: q[4], st: q[5], hp: q[6], ph: PH[q[7]] || 'hide', run: q[8] & 1, sl: q[8] & 2 ? 1 : 0, hit: q[8] & 4 ? .2 : 0, T: q[9] === this.mi ? m : q[9] >= 0 ? { hp: 1 } : null, t: q[10], sv: this.t - q[11] }); }); }
    { const O = this.thr; this.thr = d.T.map(q => { const mine = q[12] === this.mi; let o = O.find(x => x.id === q[0]) || mine && O.find(x => x.me && !x.id && x.k === q[1]); if (!o) { o = { t: q[8] }; this.ev.push({ t: 'toss', q: o }); } return Object.assign(o, { id: q[0], k: q[1], x: q[2], y: q[3], z: q[4], ...(mine ? {} : { x0: q[5], y0: q[6], z0: q[7] }), t: Math.max(o.t, q[8]), T: q[9], u: q[10], foe: q[11] ? { x: q[5], z: q[7] } : undefined, me: mine ? 1 : 0 }); }); /* 自己剛丟、伺服器還沒回的先留著 */ for (const o of O) if (o.me && !o.id && o.t < .7) this.thr.push(o); }
    for (const e of d.ev || []) { const self = e.a === this.mi; if (e.t === 'toss' || self && LOCAL.has(e.t)) continue; if (['load', 'full', 'roll', 'near', 'nolie', 'out', 'ouch', 'down', 'swap', 'out1', 'mark'].includes(e.t) && !self) continue; if (e.t === 'mine') { const u = this.pals.find(p => p.i === e.a), T = this.un(e.f); if (u) { u.ft = .3; this.ev.push({ t: 'shot', u: { ...u, w: e.w || 0 }, T: T || { x: u.x + Math.sin(u.yaw) * 25, z: u.z - Math.cos(u.yaw) * 25, st: 0 }, hit: e.hit }); } continue; }
      if (e.t === 'boom') { const [k, x, y, z] = e.q; this.ev.push({ t: 'boom', q: { k, x, y, z } }); continue; } const u = this.un(e.u), T = this.un(e.T), f = this.un(e.f); if (e.t === 'shot' && (!u || !T)) continue; if (['ouch', 'mdown', 'join'].includes(e.t) && !u && e.t === 'ouch') continue; this.ev.push({ ...e, u, T, f, by: e.t === 'kill' ? e.b === this.mi ? m : e.b >= 0 ? { pal: 1 } : { ms: 1 } : undefined }); }
    if (d.o && !this.over) { this.over = d.o; this.ph = 'end'; }
  }
  step(dt, I) {
    setMap(this.map); this.old += dt; this.t += dt; const m = this.me, k = 1 - Math.exp(-11 * dt);
    if (!this.over && !this.out1) { if (this.dn > 0) this.dn = Math.max(.01, this.dn - dt); else { const o = this.dn; this.mine(dt, I); this.dn = o; } }
    for (const L of [this.mates, this.foes]) for (const u of L) { if (u.hp <= 0) { u.dt = (u.dt || 0) + dt; continue; } u.x += (u.sx - u.x) * k; u.z += (u.sz - u.z) * k; u.yaw += wrap(u.sy - u.yaw) * k; u.t -= dt; u.hit = Math.max(0, (u.hit || 0) - dt); if (u.pal) { u.ft = Math.max(0, (u.ft || 0) - dt); u.ph = u.ft > 0 ? 'fire' : 'hide'; if (u.ft > 0) u.run = 0; } }
    for (const q of this.thr) q.t += dt; this.sw = (this.sw || 0) - dt; if (this.sw <= 0) { this.sw = .1; const e = { ...m, st: 0 }; for (const f of this.foes) { if (f.hp <= 0) continue; f.vis = this.seen(e, f) > .2; f.saw = f.vis ? this.t : f.sv; } }
    /* 送出操作 */ if (this.over) return; const a = I.aim, b = a && this.look(), g = b && b.k < 3 ? b.f.id : -1, ts = this.tt > this.t, B = (I.fire || ts ? 1 : 0) | (m.st & 3) << 1 | (ts ? this.tk : m.wp) << 3; this.wt -= dt; if (a && (this.wt <= 0 || B !== this.lb)) { this.wt = .066; this.lb = B; this.send('in', { w: { x: r2(m.x), z: r2(m.z), m: r1(m.mv), f: this.fix, y: r2(wrap(a.yaw) * 10) / 10, p: r2(a.pit * 10) / 10, c: [r2(a.x), r2(a.y), r2(a.z)], b: B, g, k: b ? r2(Math.min(9, b.k)) : 9 } }); }
  }
}
