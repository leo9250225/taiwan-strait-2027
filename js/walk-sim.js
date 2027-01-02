// 自由走動巷戰的規則：不碰畫面，測試用同一份
import { BOX, NODE, Z, SIDE, MAP, free, useMap } from './walk-map.js';
import { HC, TEAM, RELOAD, AMMO, NFAR, BLAST, FUSE } from './street-sim.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), hyp = Math.hypot, PI = Math.PI;
export const MAG = 30, ROF = .11, DOWNT = 2.2, ROLL = .62, ROLLC = 1.1;
// on 同時在街上的敵兵、hp 中幾發倒下、aim 舉槍幾秒才開火、eh 每發打中你的機率、dm 傷害、mk 隊友命中、dn 隊友中彈、sp 跑多快
export const WL = { easy: { on: 6, hp: 6, aim: .55, eh: 1.9, dm: 20, mk: .15, dn: .09, sp: 3 }, mid: { on: 5, hp: 7, aim: .5, eh: 1.18, dm: 14.5, mk: .15, dn: .04, sp: 3.4 }, hard: { on: 4, hp: 7, aim: .5, eh: 1, dm: 13, mk: .15, dn: .04, sp: 3.6 } };
// 每條街再調一次敵兵多準：三個難度分開調，街景或掩體一改就要重量
const EY = globalThis.process?.env?.EY, EJ = globalThis.process?.env?.EJ, EK = { jm: EJ ? +EJ : { easy: .74, mid: .85, hard: .73 }, yp: EY ? +EY : { easy: .62, mid: .84, hard: .97 }, yp_r: { easy: .95, mid: 1, hard: 1.03 }, jm_r: { easy: .95, mid: .95, hard: .76 } };
if (globalThis.process?.env?.WL) for (const [k, v] of Object.entries(JSON.parse(process.env.WL))) Object.assign(WL[k], v);
// 每種武器連打幾發、隔幾秒、準多少、多痛、要多瞄幾秒：0 步槍、3 機槍、4 狙擊槍（敵兵和隊友用）
const WPN = { 0: [3, 3, .17, 1, 1, 0], 3: [8, 5, .1, .5, .85, .15], 4: [1, 1, .2, 2, 2.1, 1.3] };
// 敵兵丟手榴彈：[兩顆最少隔幾秒, 炸到多痛]
const GR = { easy: [22, 40], mid: [16, 46], hard: [12, 52] }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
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
const C = .5; let NX, NZ, G, FR, Q, N8, GK, OKN, OKS; const GS = {}; /* 格子每條街記一份：伺服器上好幾個房間會輪流換街道 */ const grid = () => { if (GK === MAP.key) return; GK = MAP.key; if (GS[GK]) { [NX, NZ, G, FR, Q, N8, OKN, OKS] = GS[GK]; return; } NX = Math.ceil(SIDE * 2 / C); NZ = Math.ceil((Z.back - Z.end) / C); G = new Uint8Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) G[j * NX + i] = free(-SIDE + (i + .5) * C, Z.end + (j + .5) * C, .34) ? 1 : 0; FR = new Int32Array(NX * NZ); Q = new Int32Array(NX * NZ); N8 = [1, -1, NX, -NX, NX + 1, NX - 1, 1 - NX, -NX - 1]; /* 從你的起點走得到的格子：走不到的掩體和路口不用，免得敵兵卡在那裡 */ const on = new Uint8Array(NX * NZ); let h = 0, n = 0; const s = cell(...MAP.me); Q[n++] = s; on[s] = 1; while (h < n) { const c = Q[h++]; for (let k = 0; k < 4; k++) { const e = c + N8[k]; if (e < 0 || e >= G.length || !G[e] || on[e] || Math.abs(e % NX - c % NX) > 1) continue; on[e] = 1; Q[n++] = e; } } const ok = (x, z) => { const c = cell(x, z); return c >= 0 && on[c]; }; OKN = NODE.filter(q => ok(q[0], q[1])); OKS = MAP.spawn.filter(q => ok(q[0], q[1])); GS[GK] = [NX, NZ, G, FR, Q, N8, OKN, OKS]; };
// 換街道：地圖和找路的格子一起換
export const setMap = k => { useMap(k); grid(); return MAP; };
function cell(x, z) { const i = clamp((x + SIDE) / C | 0, 0, NX - 1), j = clamp((z - Z.end) / C | 0, 0, NZ - 1); if (G[j * NX + i]) return j * NX + i; for (let r = 1; r < 5; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const p = i + a, q = j + b; if (p >= 0 && q >= 0 && p < NX && q < NZ && G[q * NX + p]) return q * NX + p; } return -1; } grid();
export function route(ax, az, bx, bz) {
  const s = cell(ax, az), e = cell(bx, bz); if (s < 0 || e < 0) return []; FR.fill(-1); let h = 0, t = 0; Q[t++] = e; FR[e] = e; while (h < t) { const c = Q[h++]; if (c === s) break; for (let k = 0; k < 8; k++) { const n = c + N8[k]; if (n < 0 || n >= G.length || !G[n] || FR[n] >= 0) continue; const di = Math.abs(n % NX - c % NX); if (di > 1) continue; if (k > 3 && (!G[c - c % NX + n % NX] || !G[n - n % NX + c % NX])) continue; FR[n] = c; Q[t++] = n; } }
  if (FR[s] < 0) return []; const P = []; for (let c = s, i = 0; c !== e && i < 900; i++) { c = FR[c]; P.push([-SIDE + (c % NX + .5) * C, Z.end + ((c / NX | 0) + .5) * C]); } return P; }
export class WalkSim {
  static route = route;
  // n 敵兵、goal 要打倒幾人、lim 倒幾人要退、team 我軍幾人：接在別的關卡後面時帶著前面的傷亡進來
  constructor({ lv = 'mid', rnd = Math.random, n = HC[lv][0], goal: g = HC[lv][1], lim: l = HC[lv][2], team = TEAM } = {}) {
    this.team = team; this.md = 0; this.lv = lv; this.L = { ...WL[lv] }; { const k = globalThis.process?.env?.EKX ? +process.env.EKX : EK[MAP.key] ?? 1; this.L.eh *= k[lv] ?? k; } this.rnd = rnd; this.n0 = this.pool = n; this.goal = g; this.lim = l; this.kills = this.mk = this.downs = 0; this.ev = []; this.over = null; this.t = 0; this.nx = 1.2; this.id = 0; this.foes = []; this.ph = 'play'; this.res = Math.max(0, team - 4);
    this.me = { me: 1, x: MAP.me[0], z: MAP.me[1], st: 0, hp: 100, mag: MAG, rl: 0, cd: 0, heat: 0, ro: 0, roc: 0, rx: 0, rz: -1, quiet: 9, mv: 0, wp: 0, am: [...AMMO[lv]] }; this.fw = [Math.sin(MAP.yaw || 0), -Math.cos(MAP.yaw || 0)]; this.aim = null; this.dn = 0; this.thr = []; this.gt = 14; this.camp = [0, 0, 0];
    this.mates = MAP.mates.slice(0, team - 1).map(([x, z], i) => ({ num: i + 1, w: [3, 4, 0][i % 3], x, z, st: 0, hp: 100, ms: 1, yaw: MAP.yaw || 0, t: rnd() * 2, path: [] })); this.first();
  }
  get left() { return this.pool + this.foes.filter(f => f.hp > 0).length; } get togo() { return Math.max(0, this.goal - this.kills); } get ours() { return this.team - this.downs; } get spare() { return this.lim - this.downs; }
  say(t, o) { this.ev.push({ t, ...o }); }
  // 我軍後面 n 公尺站得下的地方：援軍從那裡趕上來
  behind(n, m = this.me) { if (!MAP.yaw) { const z = clamp(m.z + n, Z.end + 4, Z.back - 2); return [[-3, 3, 0, 5].find(x => free(x, z)) ?? 2, z]; } const [a, b] = this.fw; for (let d = n; d >= 0; d -= 2) { const x = clamp(m.x - a * d, 2 - SIDE, SIDE - 2), z = clamp(m.z - b * d, Z.end + 2, Z.back - 2); for (const e of [-3, 3, 0, 1.5, -1.5]) { const X = x - b * e, W = z + a * e; if (free(X, W) && route(X, W, m.x, m.z).length) return [X, W]; } } return [...MAP.me]; }
  // 多人連線（walk-co.js）會換掉這三個：場上站著的玩家、換成某一位玩家來算、離這個人最近的玩家
  us() { return this.dn > 0 ? [] : [this.me]; } on(a, f) { return f(); } by(u) { }
  // 露出多少：0 完全躲住，1 全身都看得到
  seen(a, b) { const y = EYE[a.st], L = BODY[b.st]; let n = 0; for (const h of L) if (clear(a.x, y, a.z, b.x, h, b.z)) n++; return n / L.length; }
  walk(u, dx, dz, r = .34) { const k = Math.ceil(hyp(dx, dz) / .15) || 1; for (let i = 0; i < k; i++) { if (free(u.x + dx / k, u.z, r)) u.x += dx / k; if (free(u.x, u.z + dz / k, r)) u.z += dz / k; } }
  // 從哪裡進來：地圖上列的路口、巷子；離你夠遠而且你看不到
  spawn() { const m = this.me, U = this.us().length ? this.us() : [m], S = OKS.filter(([x, z, lo]) => free(x, z) && (lo === undefined || U.some(u => u.z >= lo)) && U.every(u => hyp(x - u.x, z - u.z) > 26 && !clear(u.x, 1.5, u.z, x, 1.2, z))).sort((a, b) => hyp(a[0] - m.x, a[1] - m.z) - hyp(b[0] - m.x, b[1] - m.z)); const [x, z] = S[Math.min(S.length - 1, this.rnd() * 3 | 0)] || MAP.far; this.pool--; this.foes.push({ id: this.id, w: this.id % 5 === 2 ? 3 : this.id % 6 === 4 ? 4 : 0, gr: this.id++ % 2 ? 1 : 0, x, z, st: 0, hp: this.L.hp, yaw: PI + (MAP.yaw || 0), t: 0, stay: -1, path: [], ph: 'hide', k: 0 }); }
  // 一開打前面就有三名敵兵：躲在 24～40 公尺外的車後、樹後，站起來你就看得到、打得到
  first() {
    const m = this.me, P = []; const L = OKN.map(q => ({ q, d: hyp(q[0] - m.x, q[1] - m.z), r: this.rnd() })).filter(o => (o.q[0] - m.x) * this.fw[0] + (o.q[1] - m.z) * this.fw[1] > 18 && o.d > 23 && o.d < 41 && this.seen({ ...m, st: 0 }, { x: o.q[0], z: o.q[1], st: 0 }) > .4).sort((a, b) => a.r - b.r); /* 紅軍這邊：台軍先守在原本的位置附近 */ if (MAP.hold) { const k = o => o.r + hyp(o.q[0] - MAP.hold[0], o.q[1] - MAP.hold[1]) / 12; L.sort((a, b) => k(a) - k(b)); }
    for (const o of L) { if (P.length > 2) break; if (P.every(p => hyp(p[0] - o.q[0], p[1] - o.q[1]) > 5)) P.push(o.q); } for (const [i, [x, z]] of P.entries()) { this.pool--; this.foes.push({ id: this.id, w: this.id % 5 === 2 ? 3 : 0, gr: this.id++ % 2 ? 1 : 0, x, z, gx: x, gz: z, hm: [x, z], st: 1, hp: this.L.hp, yaw: PI + (MAP.yaw || 0), t: 1.1 + i * .9 + this.rnd() * .5, path: [], ph: 'hide', stay: 2 + this.rnd() * 3, k: 0 }); }
  }
  // 敵兵和隊友挑掩體：敵兵往你這邊靠，隊友待在你附近、不擋在正前方
  pick(u) {
    const m = this.me, foe = !u.ms, T = foe ? [...this.us(), ...this.mates.filter(q => q.hp > 0)].sort((a, b) => hyp(a.x - u.x, a.z - u.z) - hyp(b.x - u.x, b.z - u.z))[0] : this.foes.filter(f => f.hp > 0).sort((a, b) => hyp(a.x - m.x, a.z - m.z) - hyp(b.x - m.x, b.z - m.z))[0]; let best = null, bs = 1e9;
    for (const q of OKN) { const du = hyp(q[0] - u.x, q[1] - u.z), dt = T ? hyp(q[0] - T.x, q[1] - T.z) : 20, dm = hyp(q[0] - m.x, q[1] - m.z); if (du > 45) continue; let s = du * .35 + this.rnd() * 7 + (du < 1.6 ? 60 : du < 3.2 ? 9 : 0); if (foe) s += Math.abs(dt - 15) * 1.1 + (dt < 7 ? 30 : 0); else s += Math.abs(dm - 8) * 1.5 + (dm < 4 ? 30 : 0) + (dt < 9 ? 15 : 0); if (T) { const sd = Math.sign(q[4] ? q[0] - T.x : q[1] - T.z), al = MAP.yaw ? Math.abs(q[0] - T.x) > Math.abs(q[1] - T.z) ? 1 : 0 : q[4] || 0; if ((sd !== q[2] || al !== (q[4] || 0)) && q[3] < 3) s += 14; } for (const o of foe ? this.foes : this.mates) if (o !== u && o.hp > 0 && hyp((o.gx ?? o.x) - q[0], (o.gz ?? o.z) - q[1]) < 2.2) s += 40; if (s < bs) { bs = s; best = q; } }
    if (best) { u.gx = best[0]; u.gz = best[1]; u.path = route(u.x, u.z, best[0], best[1]); u.ph = 'go'; u.st = 0; u.go = 0; u.wf = 0; u.pk = u.hm = null; } u.stay = foe ? 2 + this.rnd() * 3 : 3 + this.rnd() * 4; }
  tgt(u) { if (u.ms) { let b = null, d = 48; for (const f of this.foes) if (f.hp > 0) { const q = hyp(f.x - u.x, f.z - u.z); if (q < d && this.seen({ ...u, st: 0 }, f) > .2) { d = q; b = f; } } return b; } let b = null, d = 60; for (const f of [...this.us(), ...this.mates]) { if (f.hp <= 0) continue; const q = hyp(f.x - u.x, f.z - u.z) * (f.me ? .75 : 1); if (q < d && this.seen({ ...u, st: 0 }, f) > .2) { d = q; b = f; } } return b; }
  // 直直走過去會不會擦到東西；會的話照著格子走，不會就抄近路
  line(ax, az, bx, bz) { const n = Math.ceil(hyp(bx - ax, bz - az) / .2); for (let i = 1; i <= n; i++) if (!free(ax + (bx - ax) * i / n, az + (bz - az) * i / n, .32)) return 0; return 1; }
  trim(u) { let n = 0; while (u.path.length > 1 && n++ < 8 && this.line(u.x, u.z, ...u.path[1])) u.path.shift(); }
  // 往一個點走一步，回傳還差多遠
  to(u, x, z, v, dt) { const dx = x - u.x, dz = z - u.z, d = hyp(dx, dz); if (d < .05) return 0; const k = Math.min(d, v * dt) / d, ox = u.x, oz = u.z; this.walk(u, dx * k, dz * k, .3); u.sl = hyp(u.x - ox, u.z - oz) > v * dt * .2 ? 1 : 0; return d; }
  // 從掩體旁邊探出去的位置：左右各試一步，要站得下、看得到目標
  peek(u, T) { const a = Math.atan2(T.x - u.x, -(T.z - u.z)), c = Math.cos(a), s = Math.sin(a), k = this.rnd() < .5 ? 1 : -1; for (const e of [k, -k]) for (const r of [1, .65]) { const x = u.x + c * e * r, z = u.z + s * e * r; if (free(x, z, .31) && this.seen({ x, z, st: 0 }, T) > .2) return [x, z, c * e, s * e]; } return [u.x, u.z, c, s]; }
  // 敵兵和隊友：跑 → 邊走邊打 → 掩體後面左右探身 → 換下一個掩體。不會站在原地等你打
  unit(u, dt) {
    const L = this.L, foe = !u.ms, sp = foe ? L.sp : 3.4; u.t -= dt; u.hit = Math.max(0, (u.hit || 0) - dt); u.run = u.sl = 0; if (u.stun > 0) { u.stun -= dt; return; }
    if (u.ph === 'go') { const p = u.path[0]; u.go = (u.go || 0) + dt; if (!p) { u.ph = 'hide'; u.st = 1; u.t = .3 + this.rnd() * .7; u.hm = [u.x, u.z]; u.pk = null; return; } const dx = p[0] - u.x, dz = p[1] - u.z, d = hyp(dx, dz); if (d < .35) { u.path.shift(); this.trim(u); return; } const v = Math.min(d, sp * (foe && hyp(u.x - this.me.x, u.z - this.me.z) > 44 ? 1.5 : 1) * dt); const ox = u.x, oz = u.z; this.walk(u, dx / d * v, dz / d * v, .3); if (hyp(u.x - ox, u.z - oz) < v * .2) { u.sk = (u.sk || 0) + dt; if (u.sk > .6) { u.sk = 0; u.path = route(u.x, u.z, u.gx, u.gz); } } u.yaw += clamp(wrap(Math.atan2(dx, -dz) - u.yaw), -9 * dt, 9 * dt); u.run = 1;
      if (u.go > 1.2 && this.rnd() < dt * 2) { const T = this.tgt(u); if (T && hyp(T.x - u.x, T.z - u.z) < 32) { u.T = T; u.wf = 1; u.pk = null; this.raise(u, L.aim * (1 + this.rnd() * .4)); } } return; }
    u.stay -= dt; if (u.T && u.T.hp <= 0) u.T = null; if (u.T) { let w = Math.atan2(u.T.x - u.x, -(u.T.z - u.z)) - u.yaw; w = Math.atan2(Math.sin(w), Math.cos(w)); u.yaw += clamp(w, -7 * dt, 7 * dt); }
    if (u.ph === 'hide') { u.st = 1; if (u.hm) this.to(u, ...u.hm, 2.6, dt); if (u.t <= 0) { if (u.stay < 0) return this.pick(u); const T = u.T = this.tgt(u); if (T) { u.hm ||= [u.x, u.z]; u.pk = this.peek(u, T); this.raise(u, (foe ? L.aim : .9) * (.9 + this.rnd() * .5)); } else { u.t = .3 + this.rnd() * .6; if (this.rnd() < .8) this.pick(u); } } return; }
    /* 舉槍和開火時腳也在動：在路上就邊走邊打，在掩體旁就探出去左右移 */
    if (u.ph === 'aim' || u.ph === 'fire') { u.st = 0; if (u.wf) { const p = u.path[0]; if (p && this.to(u, p[0], p[1], sp * .45, dt) < .35) { u.path.shift(); this.trim(u); } } else if (u.pk) { const [x, z, a, b] = u.pk, q = Math.sin(this.t * 2.3 + (u.id || u.num || 0) * 1.7) * .32; this.to(u, x + a * q, z + b * q, 2.1, dt); } }
    const back = () => { if (u.wf && u.path.length) { u.ph = 'go'; u.go = this.rnd() * .7; u.wf = 0; } else { u.wf = 0; u.ph = 'hide'; u.st = 1; u.t = .6 + this.rnd() * .9; } };
    if (u.ph === 'aim') { if (!u.T) return back(); if (u.t <= 0) u.ph = 'fire'; return; }
    if (u.ph === 'fire') { if (u.t > 0) return; const T = u.T; if (!T || u.n-- <= 0) return back(); u.t = WPN[u.w || 0][2]; this.shoot(u, T); }
  }
  // 打完了畫面不停住：贏了，剩下的敵兵往外撤、隊友追上去；輸了，敵兵往前推、我軍退後
  after(dt) {
    const m = this.me, w = this.over.win; this.t += dt; if (this.dn > 0 && (this.dn -= dt) <= 0) this.swap(); m.mv = 0; const go = (u, x, z) => { u.path = route(u.x, u.z, x, z); u.aft = 1; }, run = (u, v) => { const p = u.path[0]; u.hit = u.stun = u.run = 0; if (!p) return 0; if (this.to(u, p[0], p[1], v, dt) < .35) { u.path.shift(); this.trim(u); } u.yaw += clamp(wrap(Math.atan2(p[0] - u.x, -(p[1] - u.z)) - u.yaw), -9 * dt, 9 * dt); u.ph = 'go'; u.st = 0; u.run = 1; return 1; };
    for (const f of this.foes) { if (f.hp <= 0) { f.dt = (f.dt || 0) + dt; continue; } if (!f.aft) { if (w) { const S = OKS.filter(q => hyp(q[0] - m.x, q[1] - m.z) > 24).sort((a, b) => hyp(a[0] - f.x, a[1] - f.z) - hyp(b[0] - f.x, b[1] - f.z)), q = S[0] || MAP.far; go(f, q[0], q[1]); } else go(f, ...(MAP.yaw ? [m.x + this.fw[0] * (4 + this.rnd() * 5), m.z + this.fw[1] * (4 + this.rnd() * 5)] : [m.x + (this.rnd() - .5) * 7, m.z + (f.z > m.z ? 1 : -1) * (4 + this.rnd() * 5)])); } if (!run(f, this.L.sp * 1.15)) { if (w) f.gone = 1; else { f.ph = 'aim'; f.T = m; f.yaw = Math.atan2(m.x - f.x, -(m.z - f.z)); } } }
    for (const q of this.mates) { if (q.hp <= 0) continue; if (!q.aft) { const f = this.foes.find(f => f.hp > 0), s = f ? Math.sign(f.z - m.z) || -1 : -1, k = w ? 7 + this.rnd() * 5 : -8, [a, b] = MAP.yaw ? this.fw : [0, s]; go(q, clamp(q.x + a * k + (this.rnd() - .5) * 3, 1 - SIDE, SIDE - 1), clamp(q.z + b * k, Z.end + 2, Z.back - 2)); } if (!run(q, 2.8)) { q.ph = 'aim'; q.st = 0; } }
  }
  // 舉槍：拿什麼武器，決定瞄多久、打幾發
  raise(u, t) { const W = WPN[u.w || 0]; u.ph = 'aim'; u.st = 0; u.t = t + W[5]; u.n = W[0] + (this.rnd() * W[1] | 0); }
  shoot(u, T) {
    const L = this.L, W = WPN[u.w || 0], d = hyp(T.x - u.x, T.z - u.z), e = this.seen(u, T); let p = e * (u.w === 4 ? clamp(1.25 - d / 120, .6, 1.1) : clamp(1.25 - d / 45, .15, 1.1)); if (T.me) { p *= L.eh; if (T.ro > 0) p *= .15; else if (T.mv > .5) p *= .62; if (T.st === 2) p *= .55; else if (T.st === 1) p *= .8; } else p *= u.ms ? L.mk * 2 : L.dn; p = Math.min(.92, p * W[3]); const hit = this.rnd() < p; this.say('shot', { u, T, hit }); if (!hit) return;
    if (T.me) return this.on(T, () => this.hurt(u, L.dm * W[4])); if (u.ms) return this.foeHit(T, u.w === 4 ? 4 : 1, u); T.hp -= 34 * W[4]; T.hit = .3; if (T.hp <= 0) this.mateDown(T); }
  hurt(u, n) { const m = this.me; if (this.dn > 0 || this.over) return; m.hp -= n * (.8 + this.rnd() * .4); m.quiet = 0; this.say('ouch', { u }); if (m.hp <= 0) { m.hp = 0; this.downs++; this.md++; this.dn = DOWNT; this.say('down', {}); this.chk(); } }
  mateDown(T) { T.hp = 0; this.downs++; this.say('mdown', { u: T }); this.chk(); if (this.over) return; if (this.res > 0) { this.res--; T.back = 6; } }
  foeHit(f, n, by, how) { if (f.hp <= 0) return; f.hp -= n; f.hit = .25; if (by?.me) { if (!(f.sc > this.t)) { f.stun = .18; f.sc = this.t + 1.6; if (f.hp > 0 && f.ph !== 'go' && !f.wf && this.rnd() < .5) { this.pick(f); f.ev = 1; } } if (f.ev && f.ph === 'go') f.ev = 0; else if (f.ph === 'go' || f.ph === 'hide' && f.t > .3) { f.T = by; if (f.ph === 'go') f.wf = 1; this.raise(f, .35 + this.rnd() * .4); } } if (f.hp <= 0) { f.hp = 0; f.dt = 0; this.kills++; if (by?.ms) this.mk++; this.say('kill', { f, by, how }); this.chk(); } else if (by?.me) this.say('mark', { f }); }
  chk() { if (this.over) return; if (this.kills >= this.goal) this.over = { win: 1 }; else if (this.downs >= this.lim) this.over = { win: 0, why: 'men' }; if (this.over) { this.ph = 'end'; this.say(this.over.win ? 'win' : 'lose', {}); } }
  // 你倒下：換最近的隊友接手
  swap() { const m = this.me, L = this.mates.filter(q => q.hp > 0).sort((a, b) => hyp(a.x - m.x, a.z - m.z) - hyp(b.x - m.x, b.z - m.z)), q = L[0]; this.body = [m.x, m.z]; if (q) { m.x = q.x; m.z = q.z; if (this.res > 0) { this.res--; Object.assign(q, { hp: 0, back: 5 }); } else q.hp = -1; q.gone = 1; } Object.assign(m, { hp: 100, mag: MAG, rl: 0, st: 0, ro: 0, quiet: 9, wp: 0 }); /* 特殊武器整場共用，換人接手不補 */ this.safe = 2; this.say('swap', {}); }
  load() { const m = this.me; if (!m.wp && m.rl <= 0 && m.mag < MAG) { m.rl = RELOAD[this.lv] ?? 2.2; this.say('load', {}); } }
  roll(x, z) { const m = this.me; if (m.ro > 0 || m.roc > 0 || this.dn > 0) return 0; const l = hyp(x, z); if (l < .2) { x = 0; z = 0; } m.rx = x / (l || 1); m.rz = z / (l || 1); if (l < .2) return 0; m.ro = ROLL; m.roc = ROLLC; this.say('roll', {}); return 1; }
  // 準心現在對到誰：從鏡頭看出去，離準心最近、露得出來的敵兵
  look(tol = 1) { const a = this.aim; if (!a) return null; let b = null; for (const f of this.foes) { if (f.hp <= 0) continue; const dx = f.x - a.x, dz = f.z - a.z, d = hyp(dx, dz), y = MID[f.st], w = Math.atan2(dx, -dz) - a.yaw, h = Math.atan2(y - a.y, d) - a.pit, ox = Math.abs(Math.atan2(Math.sin(w), Math.cos(w))) * d, oy = Math.abs(h) * d, hx = .34 * tol + d * .004, hy = (f.st === 2 ? .25 : f.st ? .52 : .9) + d * .004, k = Math.max(ox / hx, oy / hy); if (!b || k < b.k) b = { f, k, d }; } if (b) b.e = b.k < 3 ? this.seen({ ...this.me, st: this.pop ? 0 : this.me.st }, b.f) : 0; return b; }
  // 這一槍打中的機會：狙擊槍不怕遠，機槍打久了會飄、趴著比較穩
  pk(b) { if (!b || !(b.e > 0)) return 0; const m = this.me, w = m.wp, mv = m.mv > .2 ? .2 : 0, far = b.d > 55 ? .6 : 1, e = .35 + .65 * b.e; if (w === 4) return clamp(1.55 - b.k * .7 - mv, 0, .97) * (.5 + .5 * b.e); if (w === 3) return clamp(1.38 - b.k * .7 - m.heat * .28 - mv * 1.3 + [-.05, .06, .15][m.st], 0, .93) * far * e; return clamp(1.5 - b.k * .75 - m.heat * .3 - mv, 0, .95) * far * e; }
  // 換武器：沒有彈藥的不能換
  arm(k) { const m = this.me; if (k === m.wp || k && !(m.am[k] > 0) || this.dn > 0) return 0; m.wp = k; m.cd = Math.max(m.cd, .35); m.tq = 0; return 1; }
  // 手榴彈和火箭會落在哪裡：準心旁邊有敵兵就是他，沒有就是準心指到的地方。手榴彈可以越過車頂，丟不過房子
  spot() {
    const a = this.aim, m = this.me, k = m.wp; if (!a) return null; let b = null, bw = k === 1 ? .11 : .07; for (const f of this.foes) { if (f.hp <= 0 || this.t - (f.saw ?? -9) > 6) continue; const d = hyp(f.x - m.x, f.z - m.z), w = Math.abs(wrap(Math.atan2(f.x - a.x, -(f.z - a.z)) - a.yaw)); if (w > bw || d < 5 || d > (k === 1 ? NFAR : 80)) continue; if (k === 1 ? !clear(m.x, 2.6, m.z, f.x, 2.2, f.z) : !f.vis) continue; bw = w; b = { x: f.x, y: k === 1 ? 0 : MID[f.st], z: f.z, f, d }; }
    if (b) return b; const c = Math.cos(a.pit), v = [Math.sin(a.yaw) * c, Math.sin(a.pit), -Math.cos(a.yaw) * c], n = Math.max(.5, cast(a.x, a.y, a.z, ...v, k === 1 ? NFAR : 90) - .3), x = a.x + v[0] * n, z = a.z + v[2] * n; return { x, y: k === 1 ? 0 : Math.max(.1, a.y + v[1] * n), z, f: null, d: hyp(x - m.x, z - m.z) };
  }
  hitN(q, k = this.me.wp) { return this.foes.filter(f => f.hp > 0 && this.t - (f.saw ?? -9) < 6 && hyp(f.x - q.x, f.z - q.z) < BLAST[k] * .8).length; }
  toss() {
    const m = this.me, k = m.wp, q = this.spot(); m.tq = 0; if (!q) return; if (k === 2 && m.st === 2) return this.say('nolie', {}); if (q.d < 4.5) return this.say('near', {}); m.am[k]--; m.cd = .8; const T = k === 1 ? .6 + q.d / 40 : .1 + q.d / 95, o = { k, x: q.x, y: q.y, z: q.z, x0: m.x, y0: 1.5, z0: m.z, t: 0, T, u: k === 1 ? T + .8 : T, me: 1, own: m }; this.thr.push(o); this.say('toss', { q: o }); m.wp = 0; }
  // 敵兵發現你躲在同一個地方太久，就丟手榴彈逼你跑
  nade(f) { const m = this.me, d = hyp(f.x - m.x, f.z - m.z); if (d < 9 || d > 28 || !clear(f.x, 2.6, f.z, m.x, 2.2, m.z)) return 0; f.gr = 0; this.gt = GR[this.lv][0] * (.8 + this.rnd() * .5); const x = m.x + (this.rnd() - .5) * 1.6, z = m.z + (this.rnd() - .5) * 1.6, T = .7 + d / 34, o = { k: 1, x, y: 0, z, x0: f.x, y0: 1.6, z0: f.z, t: 0, T, u: T + FUSE[this.lv] + .25, foe: f }; this.thr.push(o); this.say('toss', { q: o }); return 1; }
  boom(q) {
    const r = BLAST[q.k], m = q.own || this.me, D = u => hyp(u.x - q.x, u.z - q.z), open = u => clear(q.x, Math.max(.9, q.y), q.z, u.x, .9, u.z); this.say('boom', { q });
    if (q.foe) { for (const u of [...this.us(), ...this.mates]) { const d = D(u); if (u.hp <= 0 || d > 4.4) continue; const n = GR[this.lv][1] * (1.25 - d / 4.4) * (open(u) || d < .8 ? 1 : .35) * (u.ro > 0 ? .5 : u.st === 2 ? .6 : 1); if (u.me) this.on(u, () => this.hurt(q, n)); else { u.hp -= n * .7; u.hit = .3; if (u.hp <= 0) this.mateDown(u); } } return; }
    for (const f of this.foes) { const d = D(f); if (f.hp <= 0 || d > r * 1.6) continue; if (this.rnd() < clamp((q.k === 1 ? 1.2 : 1.35) - d / r, 0, .95) * (d < .8 || open(f) ? 1 : .5)) this.foeHit(f, f.hp, m, q.k === 1 ? 'nade' : 'rkt'); else { this.foeHit(f, Math.min(2, f.hp - 1), m); f.stun = .8; f.ph = 'hide'; f.t = .2; f.stay = -1; } }
  }
  // 現在換哪一種最有用：[武器, 為什麼]
  sug() {
    const m = this.me, am = m.am, D = f => hyp(f.x - m.x, f.z - m.z), U = this.foes.filter(f => f.hp > 0 && this.t - (f.saw ?? -9) < 5), V = U.filter(f => f.vis); if (!U.length || m.wp) return null; const G = f => U.filter(o => hyp(o.x - f.x, o.z - f.z) < 2.8).length, big = V.filter(f => D(f) > 8).map(f => [G(f), f]).sort((a, b) => b[0] - a[0])[0];
    if (am[2] > 0 && big?.[0] > 2) return [2, `${big[0]} 人擠在一起，換火箭`, big[1]]; const g = am[2] > 0 && V.find(f => f.w === 3 && D(f) > 9); if (g) return [2, '機槍手，換火箭打他', g];
    const s = am[4] > 0 && V.find(f => f.w === 4 && D(f) > 14); if (s) return [4, '狙擊手，換狙擊槍打他', s]; const h = am[1] > 0 && !V.some(f => D(f) < 22) && U.find(f => !f.vis && D(f) < NFAR - 2 && D(f) > 8 && clear(m.x, 2.6, m.z, f.x, 2.2, f.z)); if (h) return [1, '躲在後面，丟手榴彈', h];
    if (am[4] > 0 && V.length && V.every(f => D(f) > 32)) return [4, '距離遠，換狙擊槍', V[0]]; if (am[3] > 0 && V.length > 3) return [3, '敵兵成群，換機槍', V[0]]; return null;
  }
  // I：mx、mz 世界座標的移動方向（0～1）、fire、st 想要的姿勢、aim 鏡頭
  step(dt, I) {
    if (this.over) return this.after(dt); this.t += dt; this.mine(dt, I); this.world(dt);
  }
  // 一位玩家：倒下換人、移動、開槍、丟東西
  mine(dt, I) {
    const m = this.me; this.safe = Math.max(0, (this.safe || 0) - dt);
    if (this.dn > 0) { this.dn -= dt; if (this.dn <= 0) this.swap(); }
    else {
      m.roc = Math.max(0, m.roc - dt); m.cd -= dt; m.heat = Math.max(0, m.heat - dt * 1.8); m.quiet += dt; if (m.quiet > 5 && m.hp < 70) m.hp = Math.min(70, m.hp + dt * 8); if (m.rl > 0) { m.rl -= dt; if (m.rl <= 0) { m.mag = MAG; this.say('full', {}); } }
      const l = hyp(I.mx || 0, I.mz || 0), q = Math.min(1, l); if (m.ro > 0) { m.ro -= dt; m.st = 1; this.walk(m, m.rx * 6.4 * dt, m.rz * 6.4 * dt); m.mv = 1; } else if (I.px !== undefined) { /* 連線：往手機回報的位置靠過去，最快只能比跑步快一點 */ m.st = I.st || 0; const dx = I.px - m.x, dz = I.pz - m.z, d = hyp(dx, dz), v = Math.min(d, 6 * dt); if (d > .01) this.walk(m, dx / d * v, dz / d * v); m.mv = I.mv || 0; } else { m.st = I.st || 0; const v = [4.3, 2.1, .95][m.st] * q * (I.fire && m.mag > 0 && m.rl <= 0 ? .6 : 1); if (q > .12) this.walk(m, I.mx / l * v * dt, I.mz / l * v * dt); m.mv = q > .12 ? q : 0; }
      // 蹲著或趴著被掩體擋住槍口時，開火會自己探身，放開就縮回去
      this.pop = 0; if (I.aim) { this.aim = I.aim; if (I.fire && m.st && m.ro <= 0) { const a = I.aim, d = cast(m.x, EYE[m.st], m.z, Math.sin(a.yaw) * Math.cos(a.pit), Math.sin(a.pit), -Math.cos(a.yaw) * Math.cos(a.pit), 9); if (d < 2.6) { this.pop = 1; m.st = 0; } } }
      const tap = I.fire && !m.was, w = m.wp; m.was = I.fire; if (w === 1 || w === 2) { m.tq = tap ? .5 : (m.tq || 0) - dt; if (m.tq > 0 && m.ro <= 0 && m.cd <= 0) this.toss(); }
      else if (I.fire && m.ro <= 0 && (w || m.rl <= 0) && this.safe < 1.6) { if (!w && m.mag <= 0) this.load(); else if (m.cd <= 0) { m.cd = w === 4 ? 1.4 : w === 3 ? .085 : ROF; if (w) m.am[w]--; else m.mag--; const b = this.look(), p = this.pk(b), hit = this.rnd() < p; m.heat = Math.min(1, m.heat + (w === 4 ? 0 : w === 3 ? .075 : .13)); /* 機槍掃過去，旁邊正要開火的敵兵會縮回去 */ if (w === 3 && b?.k < 3) for (const f of this.foes) if (f.hp > 0 && f.vis && (f.ph === 'aim' || f.ph === 'fire') && hyp(f.x - b.f.x, f.z - b.f.z) < 4 && this.rnd() < .09) { f.ph = 'hide'; f.st = 1; f.t = 1.4 + this.rnd(); } this.say('mine', { hit, f: hit ? b.f : null, w }); if (hit) this.foeHit(b.f, w === 4 ? b.f.hp : 1, m, w === 4 ? 'snp' : ''); if (w && m.am[w] <= 0) { m.wp = 0; m.cd = Math.max(m.cd, .4); this.say('out', { k: w }); } } }
      if (m.mag <= 0 && m.rl <= 0 && !m.wp) this.load();
      /* 待在同一個地方多久：太久會被丟手榴彈 */ const P = this.camp; if (hyp(m.x - P[0], m.z - P[1]) > 3) this.camp = [m.x, m.z, 0]; else P[2] += dt; this.gt -= dt; if (this.gt <= 0 && this.camp[2] > 5) { this.gt = 1; for (const f of this.foes) if (f.hp > 0 && f.gr && f.ph === 'hide' && this.nade(f)) break; }
    }
  }
  // 手榴彈、敵兵、隊友
  world(dt) {
    for (const q of this.thr) { q.t += dt; if (q.t >= q.T && !q.ld) { q.ld = 1; if (q.k === 1 && q.me) { this.say('land', { q }); for (const f of this.foes) if (f.hp > 0 && hyp(f.x - q.x, f.z - q.z) < 3.6 && this.rnd() < .35) this.pick(f); } } if (q.t >= q.u) { q.done = 1; this.boom(q); if (this.over) break; } } if (this.thr.some(q => q.done)) this.thr = this.thr.filter(q => !q.done); if (this.over) return;
    /* 你現在看得到誰；隊友看到的也會通報 */ this.sw = (this.sw || 0) - dt; if (this.sw <= 0) { this.sw = .1; const E = this.us().map(m => ({ ...m, st: 0 })); for (const f of this.foes) { if (f.hp <= 0) continue; f.vis = E.some(e => this.seen(e, f) > .2); if (f.vis) f.saw = this.t; } for (const q of this.mates) if (q.hp > 0 && q.T?.hp > 0 && (q.ph === 'aim' || q.ph === 'fire')) q.T.saw = this.t; }
    for (const q of this.mates) { this.by(q); const m = this.me; if (q.hp <= 0) { if (q.back > 0) { q.back -= dt; if (q.back <= 0) { const [x, z] = this.behind(16); Object.assign(q, { hp: 100, x, z, st: 0, gone: 0, path: [], ph: 'hide', t: 0, stay: 0 }); this.say('join', { u: q }); } } continue; } if (q.ph === undefined) { q.ph = 'hide'; q.stay = 0; } if (q.ph !== 'go' && hyp(q.x - m.x, q.z - m.z) > 17 && q.t <= 0) this.pick(q); this.unit(q, dt); }
    for (const f of this.foes) { if (f.hp <= 0) { f.dt = (f.dt || 0) + dt; continue; } this.by(f); this.unit(f, dt); } this.nx -= dt; const a = this.foes.filter(f => f.hp > 0).length; if (this.pool > 0 && a < this.L.on && this.nx <= 0) { this.spawn(); this.nx = a < 2 ? .9 : 2.2 + this.rnd() * 2; }
  }
}
