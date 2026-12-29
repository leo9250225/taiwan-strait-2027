// 戰車對戰的連線資料：伺服器用 pack 打包 FieldSim，網頁用 FieldView 照著畫。自己的車在手機上先動，不等網路
import { FieldSim, CLOSE, isAir, ground, LINE } from './field-sim.js';
import { ARSENAL } from './arsenal.js';
const KEYS = Object.keys(ARSENAL), r0 = Math.round, r1 = x => Math.round(x * 10) / 10, r3 = x => Math.round((x || 0) * 1e3) / 1e3, fin = Number.isFinite, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ME = 'local';
// 要傳的事件與欄位；p、own 是玩家代號
const EV = { boom: 'xyzs', dust: 'xyzw', tracer: ['x', 'y', 'z', 'dx', 'dy', 'dz', 'r', 'fac', 'own'], cannon: ['u', 'x', 'y', 'z', 'dx', 'dy', 'dz'], launch: ['u', 'x', 'y', 'z'], flare: ['u'], smoke: ['u'], hit: ['p', 'd'], kill: ['u', 'by', 'p', 'n', 'x', 'y', 'z'], take: ['p', 'u'], breach: ['u', 'n'], support: ['c', 'n', 'f'], raid: [], msg: ['t', 'f'] };
const val = (k, x) => typeof x === 'number' ? /^d[xyz]$/.test(k) ? r3(x) : r1(x) : x ?? 0;
export function pack(S, ev) {
  const U = S.units.filter(u => !u.dead).map(u => { const air = isAir(u), g = air ? r0 : r1, a = [u.id, KEYS.indexOf(u.key), g(u.x), g(u.y), g(u.z), r3(u.yaw), r3(u.pitch), r3(u.roll), r1(u.hp)]; if (!air) a.push(r3(u.az), r3(u.el), r0(u.armor), u.smoke > 0 ? 1 : 0, r1(u.v || 0)); if (u.ctl) a.push(u.ctl, u.msl, u.cm, r3(u.cd.m), r1(u.cd.c), r1(u.inv || 0)); if (S.team) { if (!u.ctl) a.push(0, 0, 0, 0, 0, 0); const l = u.ctl ? Object.entries(S.players[u.ctl].lock)[0] : null; a.push(u.no, l ? +l[0] : u.tg || 0, r1(l ? l[1].k : u.lk || 0), u.ab ? 1 : 0, r1(u.sc || 0), r1(u.sf ?? 9), r0(u.abf ?? 100), r1(u.spd)); } return a; });
  return { t: r3(S.t), b: S.breach, ...(S.team && { l: [S.left.BLUE, S.left.RED] }), k: [S.kills.BLUE, S.kills.RED], p: Object.values(S.players).map(P => [P.id, P.unit || 0, r1(P.dead > 0 ? P.dead : 0), P.k]), u: U, s: S.shots.map(m => m.k === 'shell' ? [m.id, 1, r1(m.x), r1(m.y), r1(m.z), r1(m.dx), r1(m.dy), r1(m.dz)] : [m.id, 0, r0(m.x), r0(m.y), r0(m.z), r3(m.dx), r3(m.dy), r3(m.dz), r0(m.s), m.lost ? 0 : m.tgt]), o: S.over ? [S.over.winner, S.over.why] : 0, e: ev.filter(e => EV[e.e]).map(e => [e.e, ...[...EV[e.e]].map(k => val(k, e[k]))]) };
}
export class FieldView extends FieldSim {
  // id：自己的玩家代號；send(種類, 內容) 送到伺服器
  constructor(cfg, id, side, send) { super({ ...cfg, seed: 1 }); this.units = []; this.shots = []; this.ev = []; this.me = id; this.trail = []; this.net = send; this.age = 0; this.players[ME] = { id: ME, faction: side, mode: this.team ? 'AIR' : 'ARMOR', unit: null, inp: { x: 0, y: 0 }, lock: {}, dead: 0, last: {}, k: 0 }; this.wt = 0; }
  dispatch({ type, payload: p = {} }) {
    const P = this.players[ME], u = this.U(P.unit); if (type === 'JOIN') return { ok: true }; if (type === 'TAKE') { this.net('do', { t: 'TAKE' }); return { ok: true }; } if (!u || this.over) return { ok: false, why: 'dead' };
    if (this.team) return this.fly(u, P, type, p); if (type === 'INPUT') { P.inp = { x: p.x || 0, y: p.y || 0, gun: !!p.gun, az: fin(p.az) ? p.az : u.az, el: fin(p.el) ? p.el : u.el }; return { ok: true }; }
    if (type === 'FIRE') { if (ARSENAL[u.key].type !== 'tank') return { ok: false, why: 'none' }; if (u.cd.m > 0) return { ok: false, why: 'reload' }; if (u.msl <= 0) return { ok: false, why: 'empty' }; u.cd.m = ARSENAL[u.key].cdm; u.hold = .5; this.net('do', { t: 'FIRE', az: r3(u.az), el: r3(u.el) }); return { ok: true }; }
    if (type === 'CM') { if (u.cm <= 0 || u.cd.c > 0) return { ok: false, why: 'empty' }; u.cd.c = 2; this.net('do', { t: 'CM' }); return { ok: true }; } return { ok: false, why: 'type' };
  }
  // 戰機的操作：轉向馬上反應，鎖定在手機上算，伺服器再確認
  fly(u, P, type, p) {
    if (type === 'INPUT') { P.inp = { x: p.x || 0, y: p.y || 0, gun: !!p.gun, boost: !!p.boost, brake: !!p.brake, hard: !!p.hard, snap: !!p.snap, tg: p.tg || 0 }; return { ok: true }; }
    if (type === 'FIRE') { const t = Object.entries(P.lock).find(([, l]) => l.k >= 1); if (u.cd.m > 0) return { ok: false, why: 'reload' }; if (u.msl <= 0) return { ok: false, why: 'empty' }; if (!t) return { ok: false, why: 'lock' }; u.cd.m = .9; u.hold = .5; u.msl--; this.net('do', { t: 'FIRE', i: +t[0] }); return { ok: true }; }
    if (type === 'CM') { if (u.cm <= 0 || u.cd.c > 0) return { ok: false, why: 'empty' }; u.cd.c = 2; u.cm--; this.net('do', { t: 'CM' }); return { ok: true }; } return { ok: false, why: 'type' };
  }
  // 自己開機槍只先畫曳光，有沒有打中由伺服器算
  gun(u, f, { range }) { this.emit('tracer', { fac: u.faction, own: ME, x: u.x + f[0] * 8, y: u.y + (this.team ? f[1] * 8 : 2.4), z: u.z + f[2] * 8, dx: f[0], dy: f[1], dz: f[2], r: range }); }
  step(dt) {
    this.age += dt; const P = this.players[ME], me = this.U(P.unit), stall = this.age > 1.5; if (P.dead > 0) P.dead -= dt;
    if (!this.over && (this.wt += dt) > .1) { const I = P.inp, w = { x: r1(I.x), y: r1(I.y), g: I.gun ? 1 : 0, ...(this.team ? { b: (I.boost ? 1 : 0) + (I.brake ? 2 : 0) + (I.hard ? 4 : 0) + (I.snap ? 8 : 0), t: I.tg || 0 } : { az: r3(me ? I.az : 0), el: r3(me ? I.el : 0) }) }, j = JSON.stringify(w); if (j !== this.lw || this.wt > 1) { this.wt = 0; this.lw = j; this.net('in', w); } }
    if (stall || this.over) return; this.t += dt; const k = 1 - Math.exp(-9 * dt);
    for (const u of this.units) if (!u.dead) { for (const c in u.cd) u.cd[c] = Math.max(0, u.cd[c] - dt); u.inv = Math.max(0, (u.inv || 0) - dt); if (u.hold > 0) u.hold -= dt; const q = u.q;
      if (u === me && this.team) { this.jet(u, dt); const F = this.fix; if (F) { const s = 1 - Math.exp(-2.2 * dt); for (const a of ['x', 'y', 'z', 'yaw', 'pitch']) { const e = F[a] * s; F[a] -= e; u[a] += e; for (const h of this.trail) h[a] += e; } } this.trail.push({ x: u.x, y: u.y, z: u.z, yaw: u.yaw, pitch: u.pitch }); if (this.trail.length > 60) this.trail.shift(); this.locks(P, dt); continue; }
      if (u === me) { if (!(u.faction === 'RED' && u.z > LINE - 4)) this.vehicle(u, dt); q.x += q.vx * dt; q.z += q.vz * dt; const dx = q.x - u.x, dz = q.z - u.z, d = Math.hypot(dx, dz), s = d > 25 ? 1 : 1 - Math.exp(-1.6 * dt); u.x += dx * s; u.z += dz * s; u.yaw += wrap(q.yaw - u.yaw) * (1 - Math.exp(-1.6 * dt)); u.y = Math.max(u.swim ? -.9 : -9, ground(u.x, u.z)); continue; }
      for (const a of ['x', 'y', 'z']) { q[a] += q['v' + a] * dt; u[a] += q['v' + a] * dt; u[a] += (q[a] - u[a]) * k; } for (const a of ['yaw', 'pitch', 'roll', 'az', 'el']) if (fin(q[a])) u[a] += wrap(q[a] - u[a]) * k; u.vx = q.vx; u.vy = q.vy; u.vz = q.vz; }
    for (const m of this.shots) { if (m.k === 'shell') { m.dy -= 9.8 * dt; m.x += m.dx * dt; m.y += m.dy * dt; m.z += m.dz * dt; } else { m.x += m.dx * m.s * dt; m.y += m.dy * m.s * dt; m.z += m.dz * m.s * dt; } }
  }
  // 伺服器回來的位置是稍早的自己：在走過的路上找最接近的一點，只補那一點的誤差
  match(x, y, z, yaw, pitch) { let b = null, bd = 1e9; for (const h of this.trail) { const d = Math.hypot(h.x - x, h.y - y, h.z - z) + Math.abs(wrap(h.yaw - yaw)) * 30; if (d < bd) { bd = d; b = h; } } if (!b) return; this.off = bd; const F = { x: x - b.x, y: y - b.y, z: z - b.z, yaw: wrap(yaw - b.yaw), pitch: pitch - b.pitch }; if (bd > 260) { const u = this.U(this.players[ME].unit); if (u) for (const a in F) u[a] += F[a]; this.trail = []; this.fix = null; } else this.fix = F; }
  vehicle(u, dt) { const c = u.ctl; u.ctl = ME; super.vehicle(u, dt); u.ctl = c; }
  // 收到伺服器資料：格式不對的整筆丟掉
  take(d) {
    if (this.over || !d || !fin(d.t) || d.t < (this.last ?? -1) || !['u', 's', 'p', 'e', 'k'].every(k => Array.isArray(d[k]))) return; const gap = clamp(d.t - (this.last ?? d.t - .1), .05, 1), who = id => id === this.me ? ME : id || null; this.last = d.t; this.age = 0; if (Math.abs(this.t - d.t) > .4) this.t = d.t; else this.t += (d.t - this.t) * .2;
    const old = new Map(this.units.map(u => [u.id, u])), P = this.players[ME], mine = d.p.find(p => Array.isArray(p) && p[0] === this.me); if (mine) { P.unit = +mine[1] || null; P.dead = +mine[2] || 0; P.k = +mine[3] || 0; } this.breach = +d.b || 0; this.kills = { BLUE: +d.k[0] || 0, RED: +d.k[1] || 0 }; if (this.team && Array.isArray(d.l)) this.left = { BLUE: +d.l[0] || 0, RED: +d.l[1] || 0 };
    const L = d.u.slice(0, 160).map(a => {
      if (!Array.isArray(a) || !a.slice(0, 9).every(fin) || !KEYS[a[1]]) return null; const [id, ki, x, y, z, yaw, pitch, roll, hp] = a, key = KEYS[ki], D = ARSENAL[key]; let u = old.get(id), b = 9;
      if (!u) u = { id, key, faction: D.faction, country: D.country, branch: D.branch, model: D.model, type: D.type, maxHp: D.hp, hp, x, y, z, yaw, pitch, roll, az: yaw, el: .08, spd: 0, msl: D.msl || D.shells || 0, cm: D.cm || 0, armor: 0, cd: { m: 0, g: 0, c: 0, s: 0 }, ph: 0, ctl: null, born: this.t, q: { x, y, z, vx: 0, vy: 0, vz: 0, sx: x, sy: y, sz: z } };
      const q = u.q; for (const [k, n] of [['x', x], ['y', y], ['z', z]]) { q['v' + k] = (n - q['s' + k]) / gap; if (Math.abs(q['v' + k]) > 1500) q['v' + k] = 0; q['s' + k] = q[k] = n; } Object.assign(q, { yaw, pitch, roll }); if (hp < u.hp) u.hitT = this.t; u.hp = hp;
      if (!isAir(u)) { q.az = +a[b] || 0; q.el = +a[b + 1] || 0; u.armor = +a[b + 2] || 0; u.smoke = a[b + 3] ? 1 : 0; if (id !== P.unit) u.v = +a[b + 4] || 0; b += 5; if (!old.has(id)) { u.az = q.az; u.el = q.el; } } u.ctl = who(a[b]);
      if (a[b]) { u.msl = +a[b + 1] || 0; u.cm = +a[b + 2] || 0; if (!(u.hold > 0)) u.cd.m = +a[b + 3] || 0; u.cd.c = Math.max(u.cd.c, +a[b + 4] || 0); u.inv = +a[b + 5] || 0; } if (this.team) { b += 6; if (!a.slice(b, b + 8).every(fin)) return null; const own = u.id === P.unit; u.w = CLOSE[u.key]; u.mx = D.gun ? 2 : 3; u.no = a[b]; u.tg = a[b + 1]; u.lk = a[b + 2]; u.g ??= 1; if (!own) u.ab = !!a[b + 3]; if (!own || !old.has(id) || this.lastU !== id) { u.ab = !!a[b + 3]; u.spd = a[b + 7]; u.sf = a[b + 5]; } if (own) { if (this.lastU !== id) { this.lastU = id; this.trail = []; this.fix = null; Object.assign(u, { x, y, z, yaw, pitch }); } u.sc = a[b + 4]; u.abf = a[b + 6]; this.match(x, y, z, yaw, pitch); } else { const t = q.lt || 0; u.g = 1 + Math.abs(wrap(yaw - (q.py ?? yaw))) / gap * u.spd / 30; q.py = yaw; q.lt = t; } } return u;
    }).filter(Boolean), now = new Set(L);
    for (const a of d.e.slice(0, 200)) { if (!Array.isArray(a) || !Object.hasOwn(EV, a[0])) continue; const e = { e: a[0] }; [...EV[a[0]]].forEach((k, i) => e[k] = a[i + 1]); if ('x' in e && ![e.x, e.y, e.z].every(fin)) continue; for (const k of ['p', 'own']) if (k in e) e[k] = who(e[k]); if (typeof e.n === 'string' || typeof e.t === 'string') for (const k of ['n', 't', 'c', 'f']) if (typeof e[k] === 'string') e[k] = e[k].replace(/[<>&]/g, '');
      if (e.e === 'tracer' && e.own === ME || e.e === 'take' && e.p !== ME) continue; if (e.e === 'take') { const u = L.find(u => u.id === e.u); if (!u || u.id !== P.unit) continue; } if (e.e === 'kill') { const u = old.get(e.u); if (!u) continue; u.dead = true; u.deadT = this.t; if (!now.has(u)) L.push(u); } this.ev.push(e); }
    this.units = L; const om = new Map(this.shots.map(m => [m.id, m])); this.shots = d.s.slice(0, 80).map(a => { if (!Array.isArray(a) || !a.slice(0, 8).every(fin)) return null; const [id, sh, x, y, z, dx, dy, dz, s, tgt] = a, m = om.get(id) || { id, k: sh ? 'shell' : 'msl', x, y, z }; const j = sh ? .3 : .5; m.x += (x - m.x) * j; m.y += (y - m.y) * j; m.z += (z - m.z) * j; return Object.assign(m, { dx, dy, dz, s: +s || 0, tgt: +tgt || 0 }); }).filter(Boolean);
    if (Array.isArray(d.o)) this.end(d.o[0] === 'RED' ? 'RED' : 'BLUE', String(d.o[1] || '').replace(/[<>&]/g, ''));
  }
}
