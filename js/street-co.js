// 巷戰連線：最多三位玩家同隊，每位都是一名士兵，空位由電腦隊友補滿六人。伺服器跑 StreetCo，網頁用 StreetView 照資料畫
import { StreetSim, MAG } from './street-sim.js';
import { ST, CITY } from './street-map.js';
export const SK = ['b1', 'b2', 'b3'], PICK1 = 14, PICK = 10;
// 真人比電腦隊友會打，人越多敵兵越強：[準度, 同時開火多幾人, 要打中幾發的倍數, 傷害]。用 tests/streetco.mjs 調
const TUNE = { dadao: { mid: .46 }, tyst: { mid: .72, hard: .6 }, raohe: { mid: .84, hard: .9 }, tyap: { mid: .85, hard: .82 } };
export const CO = { easy: [0, [.6, -1, .9, .9], [1.8, 2, 1.5, 1.5], [2.6, 3, 1.9, 2]], mid: [0, [.45, -1, .9, .85], [1.6, 2, 1.45, 1.35], [2.3, 4, 1.8, 2]], hard: [0, [.65, -1, .9, .9], [1.45, 2, 1.4, 1.35], [2.1, 4, 1.75, 1.8]] };
if (globalThis.process?.env?.CO) { const v = JSON.parse(process.env.CO); for (const k in CO) for (const n of [2, 3]) CO[k][n] = v[n - 2]; }
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, num = (v, a, b) => Math.min(b, Math.max(a, +v || 0)), STS = ['off', 'run', 'cov', 'aim', 'fire', 'mel', 'down', 'in'], MS = ['ok', 'down', 'safe', 'lost', 'you'];
const men = (t, seats) => { t.co = 1; t.P = SK.map((r, i) => ({ i, num: i, on: seats.includes(r) ? 1 : 0, dn: 0, out: 0, kl: 0 })); t.A = t.P.find(a => a.on) || t.P[0]; t.me = t.A.i; t.mates = [0, 1, 2, 3, 4, 5].filter(n => !t.P[n]?.on).map((num, id) => ({ id, num, st: 'ok' })); };
export class StreetCo extends StreetSim {
  constructor({ city, lv, n = 15, seats = ['b1'], jav = 0, rnd }) { super({ city, lv, n, jav, ...(rnd && { rnd }) }); this.sn = 0; men(this, seats); this.scale(); this.vote = {}; this.pt = PICK1; this.in = this.P.map(() => ({ yaw: 0, pit: 0 })); this.sd = 0; }
  scale() { const n = Math.max(1, this.P.filter(a => a.on).length), [e, s, h, d] = CO[this.lv][n], B = this.L0 ||= { ...this.L }; Object.assign(this.L, { eh: B.eh * e * (TUNE[this.city]?.[this.lv] ?? 1), sh: B.sh + s, hp: Math.round(B.hp * h), dm: B.dm * d }); }
  // 玩家坐下或離開：接手一名電腦隊友，或把士兵交給電腦
  sit(r, on) { const a = this.P[SK.indexOf(r)]; if (!a || !!a.on === !!on) return; const l = this.ln; if (this.duo) { { const f = this.farl; this.use(on ? f < 0 || this.okm.length >= this.lan[f].mates.filter(m => m.st === 'ok').length ? l : f : a.ln); } a.ln = this.ln; a.xt = 0; } if (on) { const m = this.mates.find(m => m.num === a.num && m.st === 'ok') || this.okm.at(-1); if (m) { a.num = m.num; m.st = 'you'; } Object.assign(a, { on: 1, dn: 0, out: m ? 0 : 1, hp: 100, mag: MAG, inv: 2.5, kl: 0 }); if (this.ph === 'play') { Object.assign(a, { rl: 0, cd: 0, heat: 0, duck: 0, w: 'gun', lock: 0, yaw: 0, pit: 0, p: ST[this.k].pos[0], px: 0, mv: null, stay: 0, was: 1, sw: 0, mel: 0, pz: 0, tier: 0, fw: 0, ro: 0, roc: 0, rd: 0, ox: 0, lie: 0, pe: 0, dg: 0, hid: 0, flat: 0 }); } this.in[a.i] = { yaw: 0, pit: 0 }; } else { a.on = 0; if (!a.dn && !a.out) this.mates.push({ id: 1 + Math.max(-1, ...[...this.mates, ...this.far('mates')].map(m => m.id)), num: a.num, st: 'ok', x: 0, tx: 0, z: a.pz || 0, tr: a.tier || 0, gt: 5, mt: 4, run: 0 }); else if (a.dn) this.lost++; a.dn = 0; a.out = 0; delete this.vote[a.i]; } this.use(l); this.scale(); }
  // 還沒選的人先分在不同路口
  def(a) { return this.duoAt ? this.opts[a.i % this.opts.length] : this.opts[0]; }
  get opts() { return this.roads; }
  put(r, w) { const a = this.P[SK.indexOf(r)]; if (!a || !w || typeof w !== 'object') return; const b = +w.b || 0; this.in[a.i] = { yaw: num(w.y, -1.2, 1.2), pit: num(w.p, -1, 1), fire: b & 1 ? 1 : 0, duck: b & 2 ? 1 : 0, prone: b & 4 ? 1 : 0, drag: b & 8 ? 1 : 0, jav: b & 16 ? 1 : 0, load: b & 32 ? 1 : 0, g: Number.isInteger(w.g) && w.g >= 0 ? w.g : -1, e: num(w.e, 0, 9) }; }
  do(r, k, i) { const a = this.P[SK.indexOf(r)]; if (!a?.on) return; if (this.ph === 'pick') { const v = this.vote[a.i] ||= { k: this.def(a), p: 0 }; if (k === 'k' && this.opts[i]) v.k = this.opts[i]; if (k === 'p') v.p = num(i, 0, 2) | 0; if (k === 'go') v.go = 1; return; } if (!this.up1(a)) return; this.as(a.i, () => { if (k === 'move') this.move(i < 0 ? -1 : 1); if (k === 'fwd') this.forward(); if (k === 'roll') this.roll(i); if (k === 'cross' && this.duo) { const q = this.roads[i]; if (q) this.cross(q); } }); }
  end(why) { this.ph = 'done'; this.over = { win: why === 'one', why, run: this.alive || 0 }; if (why === 'one') this.say({ t: 'win' }); }
  step(dt) {
    if (this.ph === 'pick') { const L = this.P.filter(a => a.on); this.pt -= dt; if (L.length && L.every(a => this.vote[a.i]?.go) || this.pt <= 0) { if (this.duoAt) { this.open2(this.P.map(a => this.opts.indexOf(this.vote[a.i]?.k || this.def(a))), this.P.map(a => this.vote[a.i]?.p || 0)); this.vote = {}; this.in = this.P.map(() => ({ yaw: 0, pit: 0 })); return; } const c = {}; for (const a of L) { const k = this.vote[a.i]?.k || this.opts[0]; c[k] = (c[k] || 0) + 1; } const k = Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] || this.opts[0]; this.begin(k, this.P.map(a => this.vote[a.i]?.p || 0)); this.vote = {}; this.in = this.P.map(() => ({ yaw: 0, pit: 0 })); } return; }
    super.step(dt, this.in); if (this.ph === 'pick') { this.pt = PICK; this.vote = {}; }
  }
  // 每個人只收自己那個路口的戰況
  snapFor(r, ev) { const a = this.P[SK.indexOf(r)] || this.A, l = this.ln; this.use(a.ln); const d = this.snap(ev.filter(e => !(e.ln >= 0) || e.ln === a.ln)); this.use(l); return d; }
  snap(ev) {
    const S = this, d = { l3: S.l3, ph: S.ph, i: S.i, k: S.k, bn: S.bn || 0, c: [S.left, S.kills, S.goal, S.downs, S.saved, S.lost, S.jav, S.mk || 0, S.sd], h: S.hist, ev }; if (S.over) d.o = S.over; d.P = S.P.map(a => [a.on, a.num, r1(a.hp ?? 100), r1(a.dn), a.out, a.kl, a.mag ?? MAG, a.tier || 0, r1(a.pz || 0), a.p ? S.S.pos.indexOf(a.p) : 0, (a.duck > .5 ? 1 : 0) | (a.lie > .5 ? 2 : 0) | (a.ro > 0 ? 4 : 0) | (a.fw ? 8 : 0) | (a.mv ? 16 : 0) | (a.dg ? 32 : 0), a.ln || 0, r1(a.xt || 0)]); if (S.duo) d.D = S.duos.map(q => [q.left, q.men, r1(q.occ)]); else if (S.duoAt && S.ph === 'pick') d.sp = S.spl;
    d.M = S.mates.map(m => [m.num, MS.indexOf(m.st), r2(m.x || 0), r2(m.tx || 0), r1(m.z || 0), m.dk > 0 ? 1 : 0, r1(m.t || 0), r1(m.c ?? 2), m.tr || 0, m.id]);
    if (S.ph === 'pick') { d.pt = r1(S.pt); d.v = S.P.map(a => a.on ? [S.vote[a.i]?.k || S.def(a), S.vote[a.i]?.go ? 1 : 0] : 0); return d; }
    d.F = S.foes.map(f => f.st === 'down' && f.t > 5 || f.st === 'in' ? [0, 0, STS.indexOf(f.st)] : [r2(f.x), r2(f.z), STS.indexOf(f.st), r1(f.t > 1e6 ? 99 : f.t), f.h || 0, (f.pr ? 1 : 0) | (f.rkt ? 2 : 0) | (f.rk ? 4 : 0) | (f.tg === 'me' ? 8 : 0), f.a ?? 0, r2(f.dv || 0), f.dd || 0, f.r, f.b, f.hp, r2(Math.max(0, f.hs || 0)), f.rf ? r2(f.rf * f.rx) : 0]);
    d.B = S.boats.map(b => [r1(b.x), r1(b.z), b.st === 'in' ? 0 : b.st === 'land' ? 1 : 2, b.n]); d.R = S.rks.map(q => [q.id, r1(q.x), r1(q.y), r1(q.z), r2(q.t), r2(q.T), q.me ? 1 : 0, q.a]); d.w = [r2(S.drag), S.help, r2(S.safe)]; return d;
  }
}
// 自己做過的動作馬上看到，伺服器回傳的同一件事就不再演一次
const MINE = new Set(['shot', 'reload', 'ready', 'roll', 'move', 'fwd', 'there', 'mel']);
export class StreetView extends StreetSim {
  constructor(c, seat, send) { super(c); men(this, c.seats); this.seat = seat; this.me = SK.indexOf(seat); this.A = this.P[this.me]; this.A.on = 1; this.vw = 1; this.send = send; this.old = 0; this.wt = 0; this.pt = PICK1; this.v = []; this.bad = 0; this.rt = {}; }
  take(d) {
    if (!d || !Array.isArray(d.P)) return; this.old = 0; const first = this.last === undefined; this.last = 1; const L = this.C.line; this.i = Math.min(L.length, d.i | 0); if (ST[d.l3]) this.l3 = d.l3; this.hist = d.h || []; this.duo = d.D ? 1 : 0; this.D = d.D; if (d.sp) this.sp_ = d.sp; d.P.forEach((q, i) => { this.P[i].ln = q[11]; this.P[i].xt = q[12]; }); this.ln = this.P[this.me].ln; [this.left, this.kills, this.goal, this.downs, this.saved, this.lost, this.jav, this.mk, this.sd] = d.c; const A = this.A;
    if (d.bn && `${this.ln},${d.bn}` !== this.bn0 && d.ph === 'play' && ST[d.k]) { this.bn0 = `${this.ln},${d.bn}`; const l = this.left; this.left = d.F.length; this.begin(d.k, d.P.map(p => p[9])); this.left = l; this.boats = d.B.map((b, id) => ({ id, x: b[0], z: b[1], st: 'in', n: b[3] })); this.foes.forEach(f => { f.hp = 1e9; f.t = 0; }); this.fresh = 1; this.ev.unshift({ t: 'begin', a: -1 }); }
    this.ph = d.ph; if (d.o) this.over = d.o;
    d.P.forEach((q, i) => { const a = this.P[i], me = i === this.me, was = a.dn > 0; [a.on, a.num, a.hp, a.dn, a.out, a.kl] = q; if (!this.k) return; if (me) { if (Math.abs(q[6] - a.mag) > 8 && !(a.rl > 0)) a.mag = q[6]; const off = !a.fw && !a.mv && (a.tier !== q[7] || this.S.pos.indexOf(a.p) !== q[9]) && !(q[10] & 24); this.bad = off ? this.bad + 1 : 0; if (this.bad > 6 || was !== a.dn > 0) { this.bad = 0; a.tier = q[7]; a.pz = q[8]; a.p = this.S.pos[q[9]] || a.p; a.px = a.p.x; a.mv = null; a.fw = 0; } } else { a.sz = q[8]; a.tier = q[7]; a.b = q[10]; a.p = this.S.pos[q[9]] || a.p; } });
    this.mates = d.M.map(q => { const id = q[9], o = this.mates.find(m => m.id === id) || {}; return Object.assign(o, { id, num: q[0], st: MS[q[1]], tx: q[3], x: o.x ?? q[2], sz: q[4], z: o.z ?? q[4], dk: q[5] ? 1 : 0, t: q[6], c: q[7], tr: q[8] }); });
    if (d.pt !== undefined) { this.pt = d.pt; this.v = d.v; }
    if (d.F && this.foes) { d.F.forEach((q, i) => { const f = this.foes[i]; if (!f) return; const st = STS[q[2]]; if (st === 'down' && f.st !== 'down') f.t = 0; if (q.length > 3) { if (f.st === 'off' || Math.hypot(q[0] - f.x, q[1] - f.z) > 5) { f.x = q[0]; f.z = q[1]; } f.sx = q[0]; f.sz = q[1]; if (st !== 'down') f.t = q[3]; f.h = q[4]; f.pr = q[5] & 1; f.rkt = q[5] & 2 ? 1 : 0; f.rk = q[5] & 4 ? 1 : 0; f.tg = q[5] & 8 ? 'me' : 'mate'; f.a = q[6]; f.dv = q[7]; f.dd = q[8]; f.r = q[9]; f.b = q[10]; if (q.length > 12) { f.n = q[11]; f.hs = q[12]; this.fh = Math.max(this.fh || 0, q[11]); f.rf = Math.sign(q[13] || 0); f.rx = Math.abs(q[13] || 0); } } f.st = st; }); d.B.forEach((q, i) => { const b = this.boats[i]; if (b) { b.sx = q[0]; b.sz = q[1]; b.st = ['in', 'land', 'sunk'][q[2]]; } });
      const R = this.rks; this.rks = d.R.map(q => { const o = R.find(r => r.id === q[0] && !r.done && r.t <= q[4] + .4) || {}; return Object.assign(o, { id: q[0], x: q[1], y: q[2], z: q[3], t: q[4], T: q[5], me: !!q[6] && q[7] === this.me, a: q[7] }); }); for (const o of R) if (!this.rks.includes(o)) o.done = 1; [this.drag, this.help, this.safe] = d.w; }
    for (const e of d.ev || []) { if (e.a === this.me && MINE.has(e.t) && !first) continue; if ((e.t === 'rkaim' || e.t === 'rkhit') && e.a !== this.me) { e.me = false; e.h = 0; } if (e.t === 'in' && e.a !== this.me) e.m = 1; this.ev.push(e); }
  }
  // 自己的動作先在這邊演，敵兵和隊友往伺服器給的位置靠過去
  step(dt, I) {
    this.old += dt; if (this.ph !== 'play') return; this.t += dt; this.A = this.P[this.me]; if (this.up1(this.A)) this.act(dt, I); const k = 1 - Math.exp(-9 * dt);
    for (const f of this.foes) { if (f.st === 'down') { f.t += dt; continue; } f.t -= dt; if (f.dv > 0) f.dv -= dt; if (f.sx !== undefined) { f.x += (f.sx - f.x) * k; f.z += (f.sz - f.z) * k; } } for (const b of this.boats) if (b.sz !== undefined) { b.x += (b.sx - b.x) * k; b.z += (b.sz - b.z) * k; } for (const q of this.rks) q.t += dt; for (const m of this.mates) { const e = m.tx - m.x, v = 2.6 * dt; m.x = Math.abs(e) <= v ? m.tx : m.x + Math.sign(e) * v; m.run = m.z - m.sz > .25; m.z += (m.sz - m.z) * k; if (m.st === 'down') m.t -= dt; m.c -= dt; } for (const a of this.P) if (a.i !== this.me) { a.pz ??= 0; a.run = a.pz - (a.sz || 0) > .25; a.pz += ((a.sz || 0) - a.pz) * k; }
    // 送出操作：瞄著哪個敵兵、準星偏多少公尺
    const [f, p] = this.best(), g = f && p > .02 ? f.id : -1; let e = 9; if (g >= 0) { const [a, b, d] = this.dir(f.x, this.chest(f), f.z); e = Math.hypot((a - this.yaw) * d, (b - this.pit) * d * .75, (this.S?.tol || .62) * Math.sqrt(this.au || 0)); } const b = (I.fire ? 1 : 0) | (I.duck ? 2 : 0) | (I.prone ? 4 : 0) | (I.drag ? 8 : 0) | (I.jav ? 16 : 0) | (I.load ? 32 : 0); this.wt -= dt; if (this.wt <= 0 || b !== this.lb) { this.wt = .066; this.lb = b; this.send('in', { w: { y: r2(I.yaw * 10) / 10, p: r2(I.pit * 10) / 10, b, g, e: r2(e) } }); }
  }
  // 兩個路口的樣子照伺服器給的
  get duos() { return (this.D || []).map((q, j) => ({ k: this.roads[j], left: q[0], men: q[1], occ: q[2] })); }
  get leftAll() { return this.D ? this.D.reduce((a, q) => a + q[0], 0) : this.left; }
  def() { return this.duoAt ? this.opts[this.me % this.opts.length] : this.opts[0]; }
  begin(k, p) { super.begin(k, p); for (const a of this.P) a.sz = 0; for (const m of this.mates) m.sz = 0; }
  move(d) { const v = super.move(d); if (v) this.send('do', { a: 'move', i: d }); return v; }
  forward() { const v = super.forward(); if (v) this.send('do', { a: 'fwd' }); return v; }
  cross(k) { const v = super.cross(k); if (v) this.send('do', { a: 'cross', i: this.roads.indexOf(k) }); return v; }
  roll(d) { const v = super.roll(d); if (v) this.send('do', { a: 'roll', i: this.rd }); return v; }
  kill() { } take2() { } win() { } lose() { } get canAdv() { return false; } back() { }
}
