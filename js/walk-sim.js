// 自由走動巷戰的規則：不碰畫面，測試用同一份
import { BOX, NODE, Z, SIDE, MAP, free, useMap } from './walk-map.js';
import { HC, TEAM, RELOAD } from './street-sim.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), hyp = Math.hypot, PI = Math.PI;
export const MAG = 30, ROF = .11, DOWNT = 2.2, ROLL = .62, ROLLC = 1.1;
// on 同時在街上的敵兵、hp 中幾發倒下、aim 舉槍幾秒才開火、eh 每發打中你的機率、dm 傷害、mk 隊友命中、dn 隊友中彈、sp 跑多快
export const WL = { easy: { on: 6, hp: 6, aim: .55, eh: 1.3, dm: 20, mk: .15, dn: .09, sp: 3 }, mid: { on: 5, hp: 7, aim: .5, eh: .8, dm: 14.5, mk: .15, dn: .04, sp: 3.4 }, hard: { on: 4, hp: 7, aim: .5, eh: .65, dm: 13, mk: .15, dn: .04, sp: 3.6 } };
if (globalThis.process?.env?.WL) for (const [k, v] of Object.entries(JSON.parse(process.env.WL))) Object.assign(WL[k], v);
// 姿勢：0 站 1 蹲 2 趴。眼睛高度、身上幾個點
export const EYE = [1.52, 1, .32], BODY = [[1.62, 1.25, .85, .45], [1.02, .72, .35], [.3]], MID = [1.15, .68, .25];
// 從 a 看到 b 的那條線有沒有被擋
export function clear(ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az; for (const w of BOX) { if (Math.min(ay, by) >= w[4]) continue; let t0 = .001, t1 = .999;
    if (Math.abs(dx) < 1e-6) { if (ax < w[0] || ax > w[2]) continue; } else { const p = (w[0] - ax) / dx, q = (w[2] - ax) / dx; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } if (t0 >= t1) continue;
    if (Math.abs(dz) < 1e-6) { if (az < w[1] || az > w[3]) continue; } else { const p = (w[1] - az) / dz, q = (w[3] - az) / dz; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } if (t0 >= t1) continue;
    if (Math.min(ay + dy * t0, ay + dy * t1) < w[4]) return false; } return true; }
// 這條線多遠會撞到東西（畫彈著點、鏡頭不穿牆）
export function cast(x, y, z, dx, dy, dz, far = 120) { let best = dy < -1e-4 ? Math.min(far, -y / dy) : far; for (const w of BOX) { let t0 = 0, t1 = best; for (const [o, d, a, b] of [[x, dx, w[0], w[2]], [z, dz, w[1], w[3]], [y, dy, 0, w[4]]]) { if (Math.abs(d) < 1e-7) { if (o < a || o > b) { t1 = -1; break; } continue; } const p = (a - o) / d, q = (b - o) / d; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } if (t0 < t1 && t0 < best) best = t0; } return best; }
// 找路：半公尺一格
const C = .5; let NX, NZ, G, FR, Q, N8, GK; const grid = () => { if (GK === MAP.id) return; GK = MAP.id; NX = Math.ceil(SIDE * 2 / C); NZ = Math.ceil((Z.back - Z.end) / C); G = new Uint8Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) G[j * NX + i] = free(-SIDE + (i + .5) * C, Z.end + (j + .5) * C, .34) ? 1 : 0; FR = new Int32Array(NX * NZ); Q = new Int32Array(NX * NZ); N8 = [1, -1, NX, -NX, NX + 1, NX - 1, 1 - NX, -NX - 1]; };
// 換街道：地圖和找路的格子一起換
export const setMap = k => { useMap(k); grid(); return MAP; }; grid();
const cell = (x, z) => { const i = clamp((x + SIDE) / C | 0, 0, NX - 1), j = clamp((z - Z.end) / C | 0, 0, NZ - 1); if (G[j * NX + i]) return j * NX + i; for (let r = 1; r < 5; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const p = i + a, q = j + b; if (p >= 0 && q >= 0 && p < NX && q < NZ && G[q * NX + p]) return q * NX + p; } return -1; };
export function route(ax, az, bx, bz) {
  const s = cell(ax, az), e = cell(bx, bz); if (s < 0 || e < 0) return []; FR.fill(-1); let h = 0, t = 0; Q[t++] = e; FR[e] = e; while (h < t) { const c = Q[h++]; if (c === s) break; for (let k = 0; k < 8; k++) { const n = c + N8[k]; if (n < 0 || n >= G.length || !G[n] || FR[n] >= 0) continue; const di = Math.abs(n % NX - c % NX); if (di > 1) continue; if (k > 3 && (!G[c - c % NX + n % NX] || !G[n - n % NX + c % NX])) continue; FR[n] = c; Q[t++] = n; } }
  if (FR[s] < 0) return []; const P = []; for (let c = s, i = 0; c !== e && i < 900; i++) { c = FR[c]; if (i % 3 === 2 || c === e) P.push([-SIDE + (c % NX + .5) * C, Z.end + ((c / NX | 0) + .5) * C]); } return P; }
export class WalkSim {
  static route = route;
  constructor({ lv = 'mid', rnd = Math.random } = {}) {
    const [n, g, l] = HC[lv]; this.lv = lv; this.L = WL[lv]; this.rnd = rnd; this.n0 = this.pool = n; this.goal = g; this.lim = l; this.kills = this.mk = this.downs = 0; this.ev = []; this.over = null; this.t = 0; this.nx = 1.2; this.id = 0; this.foes = []; this.ph = 'play'; this.res = TEAM - 4;
    this.me = { me: 1, x: MAP.me[0], z: MAP.me[1], st: 0, hp: 100, mag: MAG, rl: 0, cd: 0, heat: 0, ro: 0, roc: 0, rx: 0, rz: -1, quiet: 9, mv: 0 }; this.aim = null; this.dn = 0;
    this.mates = MAP.mates.map(([x, z], i) => ({ num: i + 1, x, z, st: 0, hp: 100, ms: 1, yaw: 0, t: rnd() * 2, path: [] }));
  }
  get left() { return this.pool + this.foes.filter(f => f.hp > 0).length; } get togo() { return Math.max(0, this.goal - this.kills); } get ours() { return TEAM - this.downs; } get spare() { return this.lim - this.downs; }
  say(t, o) { this.ev.push({ t, ...o }); }
  // 露出多少：0 完全躲住，1 全身都看得到
  seen(a, b) { const y = EYE[a.st], L = BODY[b.st]; let n = 0; for (const h of L) if (clear(a.x, y, a.z, b.x, h, b.z)) n++; return n / L.length; }
  walk(u, dx, dz, r = .34) { const k = Math.ceil(hyp(dx, dz) / .15) || 1; for (let i = 0; i < k; i++) { if (free(u.x + dx / k, u.z, r)) u.x += dx / k; if (free(u.x, u.z + dz / k, r)) u.z += dz / k; } }
  // 從哪裡進來：地圖上列的路口、巷子；離你夠遠而且你看不到
  spawn() { const m = this.me, S = MAP.spawn.filter(([x, z, lo]) => { if (m.z < lo) return 0; const d = hyp(x - m.x, z - m.z); return d > 26 && free(x, z) && !clear(m.x, 1.5, m.z, x, 1.2, z); }).sort((a, b) => hyp(a[0] - m.x, a[1] - m.z) - hyp(b[0] - m.x, b[1] - m.z)); const [x, z] = S[Math.min(S.length - 1, this.rnd() * 3 | 0)] || MAP.far; this.pool--; this.foes.push({ id: this.id++, x, z, st: 0, hp: this.L.hp, yaw: PI, t: 0, path: [], ph: 'go', k: 0 }); }
  // 敵兵和隊友挑掩體：敵兵往你這邊靠，隊友待在你附近、不擋在正前方
  pick(u) {
    const m = this.me, foe = !u.ms, T = foe ? [m, ...this.mates.filter(q => q.hp > 0)].sort((a, b) => hyp(a.x - u.x, a.z - u.z) - hyp(b.x - u.x, b.z - u.z))[0] : this.foes.filter(f => f.hp > 0).sort((a, b) => hyp(a.x - m.x, a.z - m.z) - hyp(b.x - m.x, b.z - m.z))[0]; let best = null, bs = 1e9;
    for (const q of NODE) { const du = hyp(q[0] - u.x, q[1] - u.z), dt = T ? hyp(q[0] - T.x, q[1] - T.z) : 20, dm = hyp(q[0] - m.x, q[1] - m.z); if (du > 45) continue; let s = du * .35 + this.rnd() * 7; if (foe) s += Math.abs(dt - 15) * 1.1 + (dt < 7 ? 30 : 0); else s += Math.abs(dm - 8) * 1.5 + (dm < 4 ? 30 : 0) + (dt < 9 ? 15 : 0); if (T) { const sd = Math.sign(q[1] - T.z); if (sd !== q[2] && q[3] < 3) s += 14; } for (const o of foe ? this.foes : this.mates) if (o !== u && o.hp > 0 && hyp((o.gx ?? o.x) - q[0], (o.gz ?? o.z) - q[1]) < 2.2) s += 40; if (s < bs) { bs = s; best = q; } }
    if (best) { u.gx = best[0]; u.gz = best[1]; u.path = route(u.x, u.z, best[0], best[1]); u.ph = 'go'; u.st = 0; u.go = 0; } u.stay = 5 + this.rnd() * 6; }
  tgt(u) { if (u.ms) { let b = null, d = 48; for (const f of this.foes) if (f.hp > 0) { const q = hyp(f.x - u.x, f.z - u.z); if (q < d && this.seen({ ...u, st: 0 }, f) > .2) { d = q; b = f; } } return b; } let b = null, d = 60; for (const f of [this.me, ...this.mates]) { if (f.hp <= 0 || f.me && this.dn > 0) continue; const q = hyp(f.x - u.x, f.z - u.z) * (f.me ? .75 : 1); if (q < d && this.seen({ ...u, st: 0 }, f) > .2) { d = q; b = f; } } return b; }
  unit(u, dt) {
    const L = this.L, foe = !u.ms; u.t -= dt; u.hit = Math.max(0, (u.hit || 0) - dt); u.run = 0; if (u.stun > 0) { u.stun -= dt; return; }
    if (u.ph === 'go') { const p = u.path[0]; u.go = (u.go || 0) + dt; if (!p) { u.ph = 'hide'; u.st = 1; u.t = .5 + this.rnd() * 1.2; return; } const dx = p[0] - u.x, dz = p[1] - u.z, d = hyp(dx, dz); if (d < .35) { u.path.shift(); return; } const v = Math.min(d, (foe ? L.sp : 3.4) * dt); const ox = u.x, oz = u.z; this.walk(u, dx / d * v, dz / d * v, .3); if (hyp(u.x - ox, u.z - oz) < v * .2) { u.sk = (u.sk || 0) + dt; if (u.sk > .6) { u.sk = 0; u.path = route(u.x, u.z, u.gx, u.gz); } } u.yaw = Math.atan2(dx, -dz); u.run = 1;
      if (u.go > 1.2 && this.rnd() < dt * 2) { const T = this.tgt(u); if (T && hyp(T.x - u.x, T.z - u.z) < 32) { u.T = T; u.ph = 'aim'; u.st = 0; u.t = L.aim * (1 + this.rnd() * .4); u.n = 3; } } return; }
    u.stay -= dt; if (u.T && u.T.hp <= 0) u.T = null; if (u.T) { let w = Math.atan2(u.T.x - u.x, -(u.T.z - u.z)) - u.yaw; w = Math.atan2(Math.sin(w), Math.cos(w)); u.yaw += clamp(w, -7 * dt, 7 * dt); }
    if (u.ph === 'hide') { u.st = 1; if (u.t <= 0) { if (u.stay < 0) return this.pick(u); const T = u.T = this.tgt(u); if (T) { u.ph = 'aim'; u.st = 0; u.t = (foe ? L.aim : .9) * (.9 + this.rnd() * .5); u.n = 3 + (this.rnd() * 3 | 0); } else { u.t = .5 + this.rnd(); if (u.path.length === 0 && this.rnd() < .45) this.pick(u); } } return; }
    if (u.ph === 'aim') { u.st = 0; if (!u.T) { u.ph = 'hide'; u.t = .4; return; } if (u.t <= 0) u.ph = 'fire'; return; }
    if (u.ph === 'fire') { if (u.t > 0) return; const T = u.T; if (!T || u.n-- <= 0) { u.ph = 'hide'; u.st = 1; u.t = 1.1 + this.rnd() * 1.5; return; } u.t = .17; this.shoot(u, T); }
  }
  shoot(u, T) {
    const L = this.L, d = hyp(T.x - u.x, T.z - u.z), e = this.seen(u, T); let p = e * clamp(1.25 - d / 45, .15, 1.1); if (T.me) { p *= L.eh; if (T.ro > 0) p *= .15; else if (T.mv > .5) p *= .62; if (T.st === 2) p *= .55; else if (T.st === 1) p *= .8; } else p *= u.ms ? L.mk * 2 : L.dn; const hit = this.rnd() < p; this.say('shot', { u, T, hit }); if (!hit) return;
    if (T.me) return this.hurt(u); if (u.ms) return this.foeHit(T, 1, u); T.hp -= 34; T.hit = .3; if (T.hp <= 0) this.mateDown(T); }
  hurt(u) { const m = this.me; if (this.dn > 0 || this.over) return; m.hp -= this.L.dm * (.8 + this.rnd() * .4); m.quiet = 0; this.say('ouch', { u }); if (m.hp <= 0) { m.hp = 0; this.downs++; this.dn = DOWNT; this.say('down', {}); this.chk(); } }
  mateDown(T) { T.hp = 0; this.downs++; this.say('mdown', { u: T }); this.chk(); if (this.over) return; if (this.res > 0) { this.res--; T.back = 6; } }
  foeHit(f, n, by) { if (f.hp <= 0) return; f.hp -= n; f.hit = .25; if (by?.me) { if (!(f.sc > this.t)) { f.stun = .3; f.sc = this.t + 1.6; } if (f.ph === 'go' || f.ph === 'hide' && f.t > .3) { f.T = this.me; f.ph = 'aim'; f.st = 0; f.t = .35 + this.rnd() * .4; f.n = 4; } } if (f.hp <= 0) { f.hp = 0; f.dt = 0; this.kills++; if (by?.ms) this.mk++; this.say('kill', { f, by }); this.chk(); } else if (by?.me) this.say('mark', { f }); }
  chk() { if (this.over) return; if (this.kills >= this.goal) this.over = { win: 1 }; else if (this.downs >= this.lim) this.over = { win: 0, why: 'men' }; if (this.over) { this.ph = 'end'; this.say(this.over.win ? 'win' : 'lose', {}); } }
  // 你倒下：換最近的隊友接手
  swap() { const m = this.me, L = this.mates.filter(q => q.hp > 0).sort((a, b) => hyp(a.x - m.x, a.z - m.z) - hyp(b.x - m.x, b.z - m.z)), q = L[0]; this.body = [m.x, m.z]; if (q) { m.x = q.x; m.z = q.z; if (this.res > 0) { this.res--; Object.assign(q, { hp: 0, back: 5 }); } else q.hp = -1; q.gone = 1; } Object.assign(m, { hp: 100, mag: MAG, rl: 0, st: 0, ro: 0, quiet: 9 }); this.safe = 2; this.say('swap', {}); }
  load() { const m = this.me; if (m.rl <= 0 && m.mag < MAG) { m.rl = RELOAD[this.lv] ?? 2.2; this.say('load', {}); } }
  roll(x, z) { const m = this.me; if (m.ro > 0 || m.roc > 0 || this.dn > 0) return 0; const l = hyp(x, z); if (l < .2) { x = 0; z = 0; } m.rx = x / (l || 1); m.rz = z / (l || 1); if (l < .2) return 0; m.ro = ROLL; m.roc = ROLLC; this.say('roll', {}); return 1; }
  // 準心現在對到誰：從鏡頭看出去，離準心最近、露得出來的敵兵
  look(tol = 1) { const a = this.aim; if (!a) return null; let b = null; for (const f of this.foes) { if (f.hp <= 0) continue; const dx = f.x - a.x, dz = f.z - a.z, d = hyp(dx, dz), y = MID[f.st], w = Math.atan2(dx, -dz) - a.yaw, h = Math.atan2(y - a.y, d) - a.pit, ox = Math.abs(Math.atan2(Math.sin(w), Math.cos(w))) * d, oy = Math.abs(h) * d, hx = .34 * tol + d * .004, hy = (f.st === 2 ? .25 : f.st ? .52 : .9) + d * .004, k = Math.max(ox / hx, oy / hy); if (!b || k < b.k) b = { f, k, d }; } if (b) b.e = b.k < 3 ? this.seen({ ...this.me, st: this.pop ? 0 : this.me.st }, b.f) : 0; return b; }
  // I：mx、mz 世界座標的移動方向（0～1）、fire、st 想要的姿勢、aim 鏡頭
  step(dt, I) {
    if (this.over) { for (const f of this.foes) if (f.hp <= 0) f.dt = (f.dt || 0) + dt; return; } this.t += dt; const m = this.me; this.safe = Math.max(0, (this.safe || 0) - dt);
    if (this.dn > 0) { this.dn -= dt; if (this.dn <= 0) this.swap(); }
    else {
      m.roc = Math.max(0, m.roc - dt); m.cd -= dt; m.heat = Math.max(0, m.heat - dt * 1.8); m.quiet += dt; if (m.quiet > 5 && m.hp < 70) m.hp = Math.min(70, m.hp + dt * 8); if (m.rl > 0) { m.rl -= dt; if (m.rl <= 0) { m.mag = MAG; this.say('full', {}); } }
      const l = hyp(I.mx || 0, I.mz || 0), q = Math.min(1, l); if (m.ro > 0) { m.ro -= dt; m.st = 1; this.walk(m, m.rx * 6.4 * dt, m.rz * 6.4 * dt); m.mv = 1; } else { m.st = I.st || 0; const v = [4.3, 2.1, .95][m.st] * q * (I.fire && m.mag > 0 && m.rl <= 0 ? .6 : 1); if (q > .12) this.walk(m, I.mx / l * v * dt, I.mz / l * v * dt); m.mv = q > .12 ? q : 0; }
      // 蹲著或趴著被掩體擋住槍口時，開火會自己探身，放開就縮回去
      this.pop = 0; if (I.aim) { this.aim = I.aim; if (I.fire && m.st && m.ro <= 0) { const a = I.aim, d = cast(m.x, EYE[m.st], m.z, Math.sin(a.yaw) * Math.cos(a.pit), Math.sin(a.pit), -Math.cos(a.yaw) * Math.cos(a.pit), 9); if (d < 2.6) { this.pop = 1; m.st = 0; } } }
      if (I.fire && m.ro <= 0 && m.rl <= 0 && this.safe < 1.6) { if (m.mag <= 0) this.load(); else if (m.cd <= 0) { m.cd = ROF; m.mag--; m.heat = Math.min(1, m.heat + .13); const b = this.look(), mv = m.mv > .2 ? .2 : 0, p = b && b.e > 0 ? clamp(1.5 - b.k * .75 - m.heat * .3 - mv, 0, .95) * (b.d > 55 ? .6 : 1) * (.35 + .65 * b.e) : 0, hit = this.rnd() < p; this.say('mine', { hit, f: hit ? b.f : null }); if (hit) this.foeHit(b.f, 1, m); } }
      if (m.mag <= 0 && m.rl <= 0) this.load();
    }
    for (const q of this.mates) { if (q.hp <= 0) { if (q.back > 0) { q.back -= dt; if (q.back <= 0) { const z = clamp(m.z + 16, Z.end + 4, Z.back - 2), x = [-3, 3, 0, 5].find(x => free(x, z)) ?? 2; Object.assign(q, { hp: 100, x, z, st: 0, gone: 0, path: [], ph: 'hide', t: 0, stay: 0 }); this.say('join', { u: q }); } } continue; } if (q.ph === undefined) { q.ph = 'hide'; q.stay = 0; } if (q.ph !== 'go' && hyp(q.x - m.x, q.z - m.z) > 17 && q.t <= 0) this.pick(q); this.unit(q, dt); }
    for (const f of this.foes) { if (f.hp <= 0) { f.dt = (f.dt || 0) + dt; continue; } this.unit(f, dt); } this.nx -= dt; const a = this.foes.filter(f => f.hp > 0).length; if (this.pool > 0 && a < this.L.on && this.nx <= 0) { this.spawn(); this.nx = a < 2 ? .9 : 2.2 + this.rnd() * 2; }
  }
}
