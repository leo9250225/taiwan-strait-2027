// 3 人合力防空：純邏輯。一台手機（房主）計算 CoopSim，其他人用 CoopView 照著房主的資料畫
// 三個崗位：msl 飛彈手、gun 快砲手、cmd 指揮手。沒人坐的位子由電腦操作
import { AASim, FOE, foeOf, GK, KIT, LV, RAIN, lured } from './aa-sim.js';
export const ROLES = {
  msl: { n: '飛彈手', t: '鎖定敵機，發射飛彈', im: 'img/u_tk3.webp' },
  gun: { n: '快砲手', t: '用快砲打下來襲飛彈和無人機', im: 'img/u_gdf.webp' },
  cmd: { n: '指揮手', t: '標記目標、干擾敵彈、搶修、補彈', im: 'img/room_tw.webp' }
};
export const RK = Object.keys(ROLES), GR = 1100;
// 指揮手的三個支援；冷卻秒數
export const AID = { jam: { n: '干擾', cd: 20 }, fix: { n: '搶修', cd: 22 }, sup: { n: '補彈', cd: 26 } };
// 真人越多，敵機越多：殲-16、殲-20、無人機
const TOT3 = [, [6, 1, 8], [8, 2, 10], [9, 3, 13]], TOT = (n, rd = 0) => { const [a, b, d] = TOT3[n] || TOT3[1]; return [a + rd, b + (rd >> 1), d + rd]; }, MORE = {
  easy: { cap: 4, inb: 3, dmg: 1.85, sp: 1.1, hk: .71, bot: .37, tm: 1.22 }, mid: { cap: 5, inb: 4, dmg: 1.75, sp: 1.19, hk: .64, bot: .35, tm: 1.15 }, hard: { cap: 6, inb: 5, dmg: 2, sp: 1.27, hk: .57, bot: .34, tm: 1.07 }
};
// 飛彈手能自己按方陣砲、放干擾彈之後，敵人的火力補多少：[初級, 中級, 高級] × [1, 2, 3 位真人]。用 tests/cotune.mjs 調到約 65、40、15% 勝
export const CZ = {
  'heli stg': [[1.2, 1.2, 1.2], [1, 1, 1], [0.8, 0.8, 0.8]], 'heli ave': [[1.2, 1.2, 1.2], [1, 1, 1], [0.8, 0.8, 0.8]], 'heli tc2': [[1.2, 1.2, 1.2], [1, 1, 1], [0.8, 0.8, 0.8]],
  'drone stg': [[0.6, 0.6, 0.6], [1, 1, 1], [0.8, 0.8, 0.8]], 'drone ave': [[1.2, 1.2, 1.2], [1, 1, 1], [0.8, 0.8, 0.8]], 'drone tc2': [[1.2, 1.2, 1.2], [1, 1, 1], [0.8, 0.8, 0.8]],
  tk3: [[0.6, 0.6, 0.6], [0.5, 0.5, 0.5], [0.4, 0.4, 0.4]], pac3: [[1.2, 1.2, 1.2], [0.5, 0.5, 0.5], [0.4, 0.4, 0.4]], free: [[0.6, 0.6, 0.6], [0.5, 0.5, 0.5], [0.4, 0.4, 0.4]],
  'free pac3u': [[0.6, 0.6, 0.6], [1, 1, 1], [0.4, 0.4, 0.4]], sm2u: [[1.2, 1.2, 1.2], [0.5, 0.5, 0.5], [0.4, 0.4, 0.4]], hq9s: [[1.2, 1.2, 1.2], [0.5, 0.5, 0.5], [0.4, 0.4, 0.4]], yj18s: [[1.14, 0.78, 0.82], [1.19, 0.82, 0.86], [1.82, 1.25, 1.09]],
  hs2: [[1.2, 1.2, 1.2], [1, 1, 1], [0.8, 0.8, 0.8]], sm2: [[1.2, 1.2, 1.2], [0.5, 0.5, 0.5], [0.4, 0.4, 0.4]],
  tuoS: [[1.31, 1.04, 0.78], [1.25, 0.99, 0.94], [1.91, 1.25, 0.99]], keeS: [[1.37, 1.14, 0.75], [1.25, 0.99, 0.82], [2.9, 1.37, 1.04]], kh6S: [[1.66, 1.19, 0.99], [1.82, 1.19, 1.04], [3.5, 1.31, 1.14]],
  sm6u: [[1.09, 0.76, 0.71], [1.25, 0.9, 0.86], [1.8, 1.14, 1.04]], harp: [[1.74, 1.25, 1.09], [1.51, 1.14, 0.86], [2.41, 1.14, 0.82]], hms: [[1.31, 1.02, 0.92], [1.37, 0.9, 0.85], [1.55, 0.95, 0.9]], lt2: [[1.66, 1.74, 1.19], [1.04, 0.94, 0.71], [1.19, 1.09, 0.71]],
  'free hq9b': [[0.6, 0.6, 0.6], [0.5, 0.5, 0.5], [0.4, 0.4, 0.4]],
};
// 聯合作戰：[要放多近才準, 一個人打時敵人多快, 兩個人, 三個人]，初級、中級、高級各一組。艦隊只用快慢。用 CTUNE=1 tests/cotune.mjs 調
export const COR = {
  'bm pac3': [[0.55, 1.47, 1.6, 1.5], [1, 1.68, 1.74, 1.7], [1.45, 1.8, 1.68, 1.68]],
  'bm pac3u': [[0.55, 1.47, 1.6, 1.5], [1, 1.68, 1.74, 1.7], [1.45, 1.8, 1.68, 1.68]],
  'bm tk3': [[0.55, 1.47, 1.47, 1.55], [1, 1.68, 1.8, 1.68], [1.45, 1.8, 1.57, 1.68]],
  'air hq9s': [[0.7, 2.15, 2.07, 2.15], [1.2, 2.06, 1.9, 2], [1.4, 1.95, 1.73, 1.7]],
  'drone hq9s': [[1, 1.08, 1.23, 1.21], [1, 1.05, 1.26, 1.07], [1, 1, 1.32, 1.17]],
  'air hs2': [[1, 1.66, 1.45, 1.58], [1.2, 1.66, 1.37, 1.53], [1.4, 1.8, 1.58, 1.53]],
  'air pac3': [[1, 1.8, 1.58, 1.64], [1.2, 1.66, 1.47, 1.5], [1.4, 1.8, 1.53, 1.56]],
  'air sm2': [[0.7, 1.8, 1.7, 1.67], [1.2, 2.12, 1.8, 1.86], [1.4, 2.12, 1.67, 1.73]],
  'air sm2u': [[0.7, 1.8, 1.7, 1.67], [1.2, 2.12, 1.8, 1.86], [1.4, 2.12, 1.67, 1.73]],
  'air tk3': [[0.7, 1.95, 1.86, 2], [1.2, 1.95, 1.67, 1.83], [1.4, 1.8, 1.64, 1.58]],
  'drone ave': [[0.7, 2.5, 2.62, 2.53], [1.2, 1.8, 1.9, 1.32], [1.1, 1.5, 1.93, 1.42]],
  'drone stg': [[1, 2.5, 2.97, 2.97], [0.9, 1.29, 2.31, 1.67], [1.4, 1.41, 2.27, 2.35]],
  'drone tc2': [[1, 2.5, 2.97, 2.57], [1.2, 2.12, 2, 1.67], [1.1, 1.8, 2.15, 1.56]],
  'fleet harp': [[1, 1.16, 1.11, 1.06], [1, 1.26, 1.26, 1.33], [1, 1.37, 1.78, 2.02]],
  'fleet hms': [[1, 1.18, 1.02, 1.09], [1, 1.31, 1.33, 1.37], [1, 1.54, 1.56, 1.78]],
  'fleet keeS': [[1, 1.09, 1.11, 1.26], [1, 1.26, 1.16, 1.22], [1, 1.2, 1.24, 1.24]],
  'fleet kh6S': [[1, 1.2, 1.18, 1.13], [1, 1.22, 1.22, 1.09], [1, 1.35, 1.46, 1.35]],
  'fleet lt2': [[1, 1.51, 1.64, 1.69], [1, 2.02, 2.12, 2.27], [1, 2.09, 2.23, 2.38]],
  'fleet sm6u': [[1, 1.18, 1.09, 1.06], [1, 1.11, 1.44, 1.18], [1, 1.11, 1.42, 1.26]],
  'fleet tuoS': [[1, 1.18, 1.06, 1.09], [1, 1.2, 1.16, 1.18], [1, 1.24, 1.28, 1.35]],
  'fleet yj18s': [[1, 1.09, 1.15, 1.07], [1, 1.13, 1.2, 1.09], [1, 1.09, 1.24, 1.26]],
  'free hq9b': [[1, 2.12, 1.93, 1.86], [1.2, 1.8, 1.67, 1.53], [1.4, 1.8, 1.64, 1.42]],
  'free pac3u': [[0.7, 1.95, 1.7, 1.64], [0.9, 1.41, 1.37, 1.28], [1.1, 1.66, 1.5, 1.47]],
  'free tk3': [[1, 2.12, 1.93, 1.86], [1.2, 1.8, 1.67, 1.53], [1.4, 1.8, 1.64, 1.42]],
  'heli ave': [[1, 2.5, 2.97, 2.92], [0.9, 2.5, 2.07, 2.07], [1.4, 2.12, 1.86, 1.67]],
  'heli stg': [[1, 2.5, 2.15, 2.11], [0.9, 1.29, 1.09, 1.13], [1.1, 0.86, 1.15, 0.97]],
  'heli tc2': [[0.7, 2.5, 2.97, 2.97], [0.9, 2.5, 2.72, 2.57], [1.4, 2.5, 2.67, 2.27]],
};
if (globalThis.process?.env?.CZ) Object.assign(CZ, JSON.parse(process.env.CZ));
if (globalThis.process?.env?.MR) for (const [k, v] of Object.entries(JSON.parse(process.env.MR))) Object.assign(MORE[k], v);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), len = p => Math.hypot(p.x, p.y, p.z), r1 = x => Math.round(x * 10) / 10, r3 = x => Math.round((x || 0) * 1e3) / 1e3;
// 主線帶進來的戰鬥 m：武器、敵人種類、數量、庫存飛彈都照主線。每多一位朋友，敵人多 MATE 個
export const MATE = 3, COKIND = ['air', 'drone', 'heli', 'fleet', 'bm'], coTotal = (m, n, rd = 0) => m ? m.kind === 'fleet' ? m.v.filter(q => q.hp > 0 && !q.in).length + n - 1 : (m.kind === 'air' ? m.j16 + m.j20 : m.n) + (n - 1) * MATE : TOT(n, rd).reduce((a, b) => a + b);
// 沒有主線數字的地對空，開打時有幾枚飛彈
export const freeAmmo = (n, rd = 0) => { const [a, b] = TOT(n, rd); return Math.ceil((a + b) * 1.8); };
// 開場在架上的飛彈和還能補的，選單照這個寫
export const loadOf = (lv, n, m, rd = 0, w) => { const s = new CoopSim({ lv, n, m, rd, w }); return [s.ammo, s.rs || 0]; };
export class CoopSim extends AASim {
  get allow() { return this.two ? Math.max(1, Math.round(this.n0 / 5)) : Math.floor(this.n0 * .25); }
  constructor({ lv = 'mid', n = 1, rnd = Math.random, m = null, rd = 0, w = 'tk3' }) { // rd：連續打的第幾場，敵機越來越多。w：沒有 m 的地對空用哪一種飛彈
    if (m?.kind === 'fleet') { super({ ...m, v: [...m.v, ...Array.from({ length: n - 1 }, () => ({ t: 'e', hp: 2 }))], ammo: 999, lv, rnd }); return void this.armada(m, lv, n, rd); }
    if (m) { super({ ...m, n: m.n + (n - 1) * MATE, ammo: 999, lv, rnd }); this.rd = rd; return void this.story(m, lv, n); }
    const [a, b, d] = TOT(n, rd), M = MORE[lv] || MORE.mid; super({ w, kind: 'air', j16: a, j20: b, ammo: 99, lv, rnd }); this.lv = lv; this.L = { ...LV[lv] || LV.mid, ...M, cap: M.cap + n - 1, dmg: M.dmg * [1, .9, .82, .52][n] * .82 ** rd, gun: 0 }; this.n = n; this.bot = M.bot;
    this.fs = { easy: 1, mid: 1.15, hard: 1.3 }[lv] || 1;
    for (let i = 0; i < d; i++) { const q = (i % 2 ? 1 : -1) * (.1 + rnd() * .55), s = 1650 + rnd() * 200, e = { id: this.id++, k: 'drone', F: foeOf(KIT[w], 'drone'), hp: 1, at: 1e9, x: Math.sin(q) * s, z: -Math.cos(q) * s, y: 110 + rnd() * 90, ph: rnd() * 6, roll: 0, pitch: 0, st: 'in', cd: 0 }; e.yaw = Math.atan2(e.x, e.z); e.alt = e.y; this.foes.push(e); }
    this.n0 = this.foes.length; this.need = Math.ceil(this.n0 * .78); this.ammo = this.am0 = freeAmmo(n, rd); this.kills.drone = 0; this.posts(); }
  // 主線的一場：總數照主線，人多時敵人多、來得密
  story(m, lv, n) {
    const M = MORE[lv] || MORE.mid, air = m.kind === 'air', add = (n - 1) * MATE; this.L = { ...LV[lv] || LV.mid, ...M, cap: M.cap + n - 1, dmg: M.dmg * [1, 1.2, 1, .85][n], gun: 0 }; this.n = n; this.lv = lv; this.bot = M.bot; this.m = m; this.kills.drone = 0; this.two = m.kind === 'bm' ? 1 : 0;
    if (air) { for (let i = 0; i < add; i++) { const a = (i % 2 ? 1 : -1) * (.1 + this.rnd() * .5), s = 1650 + this.rnd() * 200, e = { id: this.id++, k: 'drone', F: this.fo('drone'), hp: 1, at: 1e9, x: Math.sin(a) * s, z: -Math.cos(a) * s, y: 110 + this.rnd() * 90, ph: this.rnd() * 6, roll: 0, pitch: 0, st: 'in', cd: 0 }; e.yaw = Math.atan2(e.x, e.z); e.alt = e.y; this.foes.push(e); } this.fs = { easy: 1, mid: 1.15, hard: 1.3 }[lv] || 1; this.need += Math.ceil(add * (n > 2 ? 1 : .8)); }
    else { if (m.kind === 'drone') this.fs *= (m.w === 'stg' ? { easy: 1, mid: 1, hard: 1.06 } : { easy: 1.1, mid: 1.25, hard: 1.35 })[lv] || 1; else this.L.hk *= [1, 1, 1.08, 1.2][n]; this.need = this.foes.length; }
    this.n0 = this.foes.length; /* 彈道飛彈：多來的朋友帶著自己發射車上的飛彈 */ const own = Math.ceil(Math.max(0, m.ammo | 0) * (this.two ? this.n0 / Math.max(1, m.n) : 1)), want = Math.ceil(AASim.load(m.kind, this.n0, this.need) * 1.35); this.ammo = this.am0 = Math.min(own, want); this.rs = own - this.ammo; this.posts();
  }
  // 打登陸艦隊：每多一位朋友，多 1 艘護衛艦
  armada(m, lv, n, rd = 0) {
    const M = MORE[lv] || MORE.mid; this.L = { ...LV[lv] || LV.mid, ...M, dmg: M.dmg * [1, 1.05, .8, .58][n], sk: LV[lv].sk * (m.w === 'lt2' ? [1, 1.15, 1.5, 1.5][n] : m.w === 'hms' ? .62 : m.w === 'harp' && lv === 'hard' ? 1.1 : 1), gun: 0 }; this.gap *= [1, 1, .9, .85][n]; this.lv = lv; this.n = n; this.bot = M.bot; this.m = m; this.kills.drone = 0; 
    const own = Math.max(0, m.ammo | 0); this.ammo = this.am0 = Math.min(own, this.am0); this.rs = own - this.ammo;
    // 難度是照登陸艦 3 艘、護衛艦 2 艘調的；主線的船比較少或比較多時，靠岸時間、命中率和火力跟著調。連續打多出來的船不算，越後面越難
    const v = m.v.filter(q => q.hp > 0 && !q.in), V = v.slice(0, Math.max(1, v.length - Math.ceil(rd / 2))), l = V.filter(q => q.t !== 'e').length, d = l ? l - (l >> 1) - 2 : -1, q = clamp(V.length / 5 * (V.length - l > 2 ? 1.35 : 1), .6, 2.5) ** .8; this.gap *= q; this.L.dmg /= q; this.L.sk *= d < 0 ? .8 : 1; this.P = { ...this.P, sh: this.P.sh.map(x => x * clamp(1 + d * .22, .78, 1.6)) }; this.posts();
  }
  // 直升機降落點由房主的場景決定
  lay(lz, y = 0) { if (this.kind === 'fleet') for (const e of this.foes) e.y = y; if (lz?.length) this.foes.filter(e => e.F.heli).forEach((e, i) => { const p = lz[i % lz.length]; e.to = { x: p[0], y: p[1], z: p[2] }; }); }
  // 交回主線：多出來的敵人按比例折回原本的數量
  tale() { const m = this.m, T = this.n0, air = m.kind === 'air', n = air ? m.j16 + m.j20 : m.n, O = this.over || {}, C = this.core || this; if (m.kind === 'fleet') { const F = C.foes.filter(e => e.F.ship && e.vi < m.v.length), left = F.filter(e => e.hp > 0).length; return { kills: F.length - left, j16: 0, j20: 0, leak: 0, left, used: Math.min(this.used, m.ammo), win: !!O.win, ships: F.map(e => [e.vi, e.hp]), ashore: F.filter(e => e.gone).map(e => e.vi) }; } if (air) { const k = Math.min(n, this.kills.j16 + this.kills.j20); return { kills: k, j16: this.kills.j16, j20: this.kills.j20, left: n - k, leak: 0, used: Math.min(this.used, m.ammo), win: !!O.win }; } const lk = this.leak, lf = O.why === 'clear' ? 0 : C.left, gone = Math.min(n, Math.ceil((lk + lf) * n / T)), leak = Math.min(gone, Math.round(lk * n / T)); return { kills: n - gone, j16: 0, j20: 0, leak, left: gone - leak, used: Math.min(this.two ? Math.ceil(this.used * n / T) : this.used, m.ammo), win: !!O.win }; }
  // 敵彈一次來幾枚、多痛、隔多久：照武器、人數、難度補強
  mend() { const li = Math.max(0, ['easy', 'mid', 'hard'].indexOf(this.lv)), F = this.kind === 'fleet', z = (!this.m && CZ[`free ${this.w}`] || CZ[!this.m ? 'free' : this.w] || CZ[F ? 'harp' : this.K.sea ? 'hs2' : 'tk3'])?.[li]?.[this.n - 1] ?? 1, r = Math.sqrt(z); this.L = { ...this.L, dmg: this.L.dmg * z, sk: this.L.sk * Math.max(.7, Math.min(1.25, 1 / r)), hk: this.L.hk * Math.max(.8, Math.min(1.15, 1 / r)) }; if (F) this.gap /= r; else if (this.m) { /* 戰略地圖的架數跟著難度：架數少，每一架更難打；架數多，每一架好打一點 */ const q = (this.m.j16 + this.m.j20 - this.rd - (this.rd >> 1)) / 7; this.L.hk *= clamp(q ** 1.2, .55, 1.5); this.L.dmg *= clamp(q ** -1.2, .6, 1.8); } }
  posts() {
    /* 人多，來襲飛彈多一點、密一點 */ const Q = RAIN[this.lv] || RAIN.mid; this.mx = Q.mx + this.n - 1; this.sep = Q.sep / (1 + .35 * (this.n - 1)); const cr = this.P && COR[!this.m ? `free ${this.w}` : `${this.kind} ${this.w}`]?.[this.li], sp = cr && (cr[this.n] ?? cr[1]); if (cr) { this.cn = cr[0]; if (this.two) this.fs *= sp; this.P = this.kind === 'fleet' ? { ...this.P, sh: this.P.sh.map(x => x / sp), st: this.P.st.map(x => x / sp) } : { ...this.P, v: this.P.v.map(x => x * sp) }; }
    if (this.kind === 'fleet' || this.kind === 'air') this.mend(); /* 人多，敵人來得密一點 */ if (this.P) { this.P = { ...this.P, ps: [1, 1, 1] }; this.gk = 1 / (1 + (this.mixed ? .7 : .3) * (this.n - 1)); if (!this.mixed && this.kind !== 'fleet') { /* 直升機、無人機：難度調在快砲、命中率和來的間隔 */ const z = this.gz0 = CZ[`${this.kind} ${this.w}`]?.[this.li]?.[this.n - 1] ?? 1; this.L = { ...this.L, hk: this.L.hk * clamp(z ** -.35, .6, 1.3), ...(this.P.dmg && { dmg: this.P.dmg[this.li] * [1, 1.15, 1.2, 1.25][this.n] }) }; this.gk *= clamp(z ** -.3, .55, 1.3); this.fs *= clamp(z ** .15, .9, 1.4); } this.waves(); }
    this.seat = { msl: 0, gun: 0, cmd: 0 }; this.mg = 0; this.gt = 0; this.gh = 0; this.goff = false; this.mk = { a: 0, g: 0 }; this.jam = 0; this.ac = { jam: 0, fix: 0, sup: 0 }; this.st = { msl: 0, gun: 0, cmd: 0 }; this.b = { m: 1, c: 3, k: 0 };
    /* 彈道飛彈快砲打不到：三個位子都是發射車，各鎖各的，飛彈共用。沒有人坐過的那一輛不出動 */ if (this.two) { this.car = { msl: { tgt: 0, lk: 0, cd: 0, off: false }, gun: { tgt: 0, lk: 0, cd: 0, off: false }, cmd: { tgt: 0, lk: 0, cd: 0, off: false } }; this.in3 = { msl: 0, gun: 0, cmd: 0 }; }
  }
  // 換到某一輛發射車上做一件事
  as(r, f) { const q = this.car[r], K = ['tgt', 'lk', 'cd', 'off']; for (const k of K) this[k] = q[k]; this.me3 = r; const o = f(); for (const k of K) q[k] = this[k]; this.me3 = ''; return o; }
  // 每一輛：裝填、鎖定；開車的人離線了就由電腦接手
  crew(dt) { for (const r of RK) { if (this.seat[r]) this.in3[r] = 1; if (!this.in3[r]) continue; this.as(r, () => { this.cd = Math.max(0, this.cd - dt * (this.onK('rapid') ? 2 : 1)); if (!this.seat[r]) this.shoot(dt, 'm' + r); this.lock(this.U(this.tgt), dt); }); } }
  aimed(e) { return RK.some(r => r !== this.me3 && this.in3[r] && this.car[r].tgt === e.id); }
  fire() { const o = super.fire(); if (o === 'ok' && this.two) this.shots.at(-1).o = this.me3; return o; }
  shot(s, dt) { this.by3 = s.o || ''; super.shot(s, dt); this.by3 = ''; }
  // 指揮手標記過的目標比較好打
  pk(e) { const p = super.pk(e); return p && e.id === this.mk.a ? Math.min(.97, p + .12) : p; }
  get mixed() { return this.kind === 'air'; }
  // 各崗位該先處理誰：指揮手標記的優先
  pick(role) {
    let b = null, m = 1e9; const sh = id => this.shots.some(s => s.to === id); for (const e of this.targets) { const d = len(e), low = e.F.msl || e.k === 'drone'; let s;
      if (role === 'gun') { if (d > 2000 || e.F.nog || e.F.ship) continue; s = low ? d / e.F.spd - (e.F.msl ? 2 : 0) : 30 + d / 100; if (e.id === this.mk.g) s -= 6; } else { if (e.F.msl || role === 'msl' && !super.can(e)) continue; s = (e.k === 'bm' ? e.y + (this.aimed(e) ? 3e3 : 0) : d) - (e.k === 'l071' ? 1500 : 0) + (e.due ? (e.due - this.t) * 40 : 0) + (e.k === 'drone' && this.mixed ? 2600 : 0) + (sh(e.id) && !this.more(e) ? 6e3 : 0) + (e.st === 'out' ? 1500 : 0); if (role === 'cmd') s += e.id === this.mk.a || e.id === this.mk.g ? 4e3 : 0; else if (e.id === this.mk.a) s -= 2500; }
      if (s < m) { m = s; b = e; } } return b;
  }
  // 軍艦要打好幾發才沉：路上的飛彈還不夠就可以再補
  more(e) { return !!e.F.ship && this.shots.filter(s => s.to === e.id).length < Math.ceil(e.hp / this.K.dmg); }
  get near() { return this.targets.filter(e => len(e) < GR && e.k !== 'bm' && !e.F.nog && !e.F.ship).sort((a, b) => !!b.F.msl - !!a.F.msl || len(a) - len(b))[0]; }
  kill(e, by) { if (e.hp <= 0) return; super.kill(e, by); by = this.by3 || by; if (this.st[by] !== undefined) this.st[by]++; }
  missile(m, dt) { super.missile(m, this.jam > 0 ? dt * .5 : dt); }
  drone(e, dt) { super.drone(e, this.jam > 0 ? dt * .55 : dt); }
  heli(e, dt) { super.heli(e, this.jam > 0 ? dt * .55 : dt); }
  // 指令：崗位、動作、目標。回傳 ok 或原因
  do(role, a, id) {
    if (this.over) return ''; if (this.two) return !['fire', 'sk'].includes(a) || !this.car[role] ? '' : this.as(role, () => { if (a === 'fire') { const e = this.U(id); if (e && this.can(e) && this.tgt !== id) { this.tgt = id; this.lk = 0; } } if (this.lk > .7) this.lk = 1; return a === 'sk' ? this.skill() : this.fire(); });
    if (role === 'msl' && a === 'sk') { if (this.lk > .7) this.lk = 1; return this.skill(); } if (a === 'cm') return role === 'cmd' ? '' : this.decoy(); if (role === 'msl' && a === 'fire') { const e = this.U(id); if (e && this.can(e) && this.tgt !== id) { this.tgt = id; this.lk = 0; } if (this.lk > .7) this.lk = 1; return this.fire(); }
    if (role !== 'cmd') return ''; if (a === 'mark') { const e = this.U(id); if (!e) return 'none'; if (e.F.msl || e.F.ship || this.mixed) this.mk[e.F.msl || e.k === 'drone' ? 'g' : 'a'] = e.id; else this.mk.a = this.mk.g = e.id; this.st.cmd++; this.ev.push({ t: 'mark', e }); return 'ok'; }
    if (!Object.hasOwn(AID, a)) return ''; if (this.ac[a] > 0) return 'cd'; if (a === 'fix' && this.hp >= 100) return 'full'; if (a === 'sup' && this.rs === 0) return 'dry'; this.ac[a] = AID[a].cd; this.st.cmd++; if (a === 'jam') this.jam = 6; if (a === 'fix') this.hp = Math.min(100, this.hp + 14); if (a === 'sup') { const k = Math.min(4, this.rs ?? 4); this.ammo += k; if (this.rs !== undefined) this.rs -= k; } this.ev.push({ t: 'aid', a }); return 'ok';
  }
  // 電腦飛彈手：挑目標、鎖定夠久、命中率夠高才發射
  shoot(dt, k) { const B = this.b; B[k] ??= 1; const T = this.U(this.tgt); if (!T || this.shots.some(s => s.to === T.id) && !this.more(T) || T.st === 'out' && len(T) > 2600) { const b = this.pick('msl'); if (b && b.id !== this.tgt) { this.tgt = b.id; this.lk = 0; } } this.off = false; if ((B[k] -= dt) <= 0) { const e = this.U(this.tgt); if (e && (e.k !== 'drone' || !this.mixed) && this.lk >= 1 && this.pk(e) > (e.F.ship ? .3 : .52 * (this.L.hk || 1)) && (this.more(e) || !this.shots.some(s => s.to === e.id)) && this.fire() === 'ok') B[k] = 1.4 + this.rnd(); } }
  bots(dt) {
    const S = this.seat, B = this.b; if (this.two) return; if (!S.msl) this.shoot(dt, 'm');
    if (S.gun) this.mg = 0; else { const b = this.pick('gun'); this.gt = b?.id || 0; this.goff = false; /* 快砲手是電腦時，飛彈手可以按住自己接手 */ this.gh = this.mg ? !!b && len(b) < GR : !!b && len(b) < GR * .85 && (this.gh ? this.heat < .9 : this.heat < .45); }
    if (!S.cmd && (B.c -= dt) <= 0) { B.c = 1.6 + this.rnd(); const n = this.inb.filter(m => len(m) < 1500 && !lured(m)).length; if (this.hp < 66 && this.ac.fix <= 0) this.do('cmd', 'fix'); else if (this.ammo < 4 && this.ac.sup <= 0 && this.rs !== 0) this.do('cmd', 'sup'); else if (n > 1 && this.ac.jam <= 0) this.do('cmd', 'jam'); else { const e = this.pick('cmd'); if (e && !this.U(this.mk.a)) { if (this.mixed || e.F.ship) this.mk[e.k === 'drone' ? 'g' : 'a'] = e.id; else this.mk.a = this.mk.g = e.id; } } }
  }
  step(dt) {
    if (this.over) { if (this.P) this.coast(dt); return; } this.t += dt; if (this.P) this.flow(dt); this.cd = Math.max(0, this.cd - dt); this.tick(dt); this.jam = Math.max(0, this.jam - dt); for (const k in this.ac) this.ac[k] = Math.max(0, this.ac[k] - dt);
    for (const e of this.down) if (e.F.ship) this.sail(e, dt); for (const e of this.foes) if (this.live(e)) this[e.k === 'drone' ? 'drone' : e.F.heli ? 'heli' : e.F.ship ? 'ship' : e.k === 'bm' ? 'bm' : 'jet'](e, dt); this.queue(); for (const m of this.inb) if (this.live(m)) this.missile(m, dt); this.inb = this.inb.filter(m => m.hp > 0 && !m.gone);
    this.bots(dt); if (this.two) this.crew(dt); else this.lock(this.U(this.tgt), dt); for (const s of this.shots) this.shot(s, dt); this.shots = this.shots.filter(s => !s.gone); this.guns(dt);
    if (this.hp <= 0) this.end('dead'); else if (this.P && this.leak > this.slack) this.end('leak'); else if (this.mixed && this.kills.n >= this.need || (this.kind === 'fleet' ? !this.todo : !this.left)) this.end('clear'); else if (this.t >= this.dur || this.kind === 'fleet' && !this.ammo && !this.rs && !this.shots.length) this.end('time');
  }
  lock(T, dt) { if (!T) this.lk = 0; else if (len(T) < this.K.range * (T.F.see || 1) && !this.off) this.lk = Math.min(1, this.lk + dt / this.K.lock / (T.k === 'j20' ? 1.35 : 1) * (T.id === this.mk.a ? 1.5 : 1) * this.lq); else this.lk = Math.max(0, this.lk - dt); }
  // 快砲：打快砲手瞄的那一個；真人瞄得準比電腦有效
  guns(dt) {
    this.aim = null; if (this.hot) { this.heat -= dt * .42; if (this.heat <= .25) this.hot = 0; } this.ag = !!this.gh; if (this.ag && !this.hot) { this.heat += dt * .26; if (this.heat >= 1) { this.hot = 1; this.ev.push({ t: 'hot' }); } const L = this.U(this.gt); if (L && !this.goff && len(L) < GR) { this.aim = L; L.gt = (L.gt || 0) + dt; const H = this.seat.gun || this.mg, p = (L.F.msl ? H ? GK.msl : .85 : L.k === 'drone' ? .9 : L.F.heli ? .42 : .3) * (1.25 - len(L) / GR * .6) * (L.id === this.mk.g ? 1.3 : 1) * (H ? 1 : this.bot) / (L.F.msl ? 1 : this.gz0 || 1); if (L.F.msl ? this.chew(L, p * dt) : this.rnd() < 1 - Math.exp(-p * dt)) this.kill(L, 'gun'); } } else if (!this.hot) this.heat = Math.max(0, this.heat - dt * .3);
  }
  end(why) { this.over = { why, win: this.mixed ? why === 'clear' : this.kind === 'fleet' ? why !== 'dead' && why !== 'quit' && this.sm >= this.m0 - this.slack : why !== 'dead' && why !== 'quit' && this.leak + (why === 'clear' ? 0 : this.left) <= this.allow }; this.ev.push({ t: 'over' }); }
  /* ---------- 傳給隊友的資料 ---------- */
  snap(ev) {
    const E = e => [e.id, e.k, r1(e.x), r1(e.y), r1(e.z), r3(e.yaw), r3(e.pitch), r3(e.roll), e.st === 'out' ? 1 : 0, e.hp, ...(e.F.ship ? [e.due ? Math.max(.1, r1(e.due - this.t)) : 0, e.jam ? 1 : 0] : [])]; return { t: r3(this.t), hp: r1(this.hp), am: this.ammo, us: this.used, cd: r3(this.cd), lk: r3(this.lk), mt: this.tgt, he: r3(this.heat), ho: this.hot ? 1 : 0, ag: this.ag ? 1 : 0, ai: this.aim?.id || 0, mk: [this.mk.a, this.mk.g], jm: r3(this.jam), sk: [r1(this.sk), r1(this.xc)], dc: [this.dc, r1(this.dcd), r1(this.fog)], ac: [r1(this.ac.jam), r1(this.ac.fix), r1(this.ac.sup)], ks: [this.kills.j16, this.kills.j20, this.kills.drone, this.kills.n], st: [this.st.msl, this.st.gun, this.st.cmd], lf: this.left, le: this.leak, ov: this.over ? [this.over.why, this.over.win ? 1 : 0] : 0,
      ...(this.P && { wv: (w => [this.wv, r1(this.pre), w.n, w.l, w.f, w.r, w.d, w.still ? 1 : 0])(this.wvi) }), ...(this.kind === 'fleet' && { fl: [this.sm, this.land] }), ...(this.two && { c3: RK.map(r => { const q = this.car[r]; return [q.tgt, r3(q.lk), r3(q.cd), this.in3[r]]; }) }), rs: this.rs, dn: this.down.map(E), f: this.foes.filter(e => this.live(e)).map(E), m: this.inb.map(E), s: this.shots.map(s => [s.id, s.to, r1(s.x), r1(s.y), r1(s.z), r3(s.dx), r3(s.dy), r3(s.dz), r1(s.v), r3(s.t)]), ev: ev.filter(e => e.t !== 'over').map(e => [e.t, e.e?.id || 0, e.s?.id || 0, e.m?.id || 0, e.by || e.a || '']) };
  }
}
const NUM = a => Array.isArray(a) && a.every((x, i) => i === 1 || Number.isFinite(x)) && a.length > 8;
// 每個人自己看到的戰場：介面和 AASim 一樣，畫面程式直接拿來畫。core 只有房主有
export class CoopView extends CoopSim {
  constructor(cfg, role, core = null) { super(cfg); this.down = []; this.role = role; this.core = core; this.foes = []; this.inb = []; this.shots = []; this.seat = core?.seat || this.seat; this.old = 0; this.nl = this.n0; this.act = null; this.gun = 0; }
  // 主線要帶回的數字由伺服器算好
  tale() { return this.tl || super.tale(); }
  // 操作方式：彈道飛彈那一段，三個位子都照飛彈手操作
  get mr() { return this.two ? 'msl' : this.role; }
  get best() { return this.pick(this.mr); }
  get wvi() { return this.core ? this.core.wvi : this.wd || { n: 0, l: 0, f: 0, r: 0, d: 0, still: false }; }
  get left() { return this.core ? this.core.left : this.nl ?? this.n0; }
  get land() { return this.core ? this.core.land : this.lnd ?? this.l0; }
  can(e) { return this.mr === 'gun' ? len(e) < 2000 && !e.F.ship : this.mr === 'msl' ? !e.F.msl && super.can(e) : true; }
  range(e) { return this.mr === 'gun' ? GR : this.mr === 'cmd' ? 1e5 : super.range(e); }
  auto() { const b = this.best; if (b) { this.tgt = b.id; this.lk = 0; } }
  // 自己的瞄準與按住快砲，交給房主
  get want() { return this.mr === 'msl' ? [this.tgt, this.off ? 1 : 0, this.gun ? 1 : 0] : this.role === 'gun' ? [this.tgt, this.off ? 1 : 0, this.gun ? 1 : 0] : [0, 0, 0]; }
  static put(core, role, w) { if (!Array.isArray(w)) return; if (core.two) return void (core.car[role] && core.as(role, () => { if (core.tgt !== w[0]) { core.tgt = +w[0] || 0; core.lk = 0; } core.off = !!w[1]; })); if (role === 'msl') { if (core.tgt !== w[0]) { core.tgt = +w[0] || 0; core.lk = 0; } core.off = !!w[1]; core.mg = w[2] && !core.seat.gun ? 1 : 0; } if (role === 'gun') { core.gt = +w[0] || 0; core.goff = !!w[1]; core.gh = !!w[2]; } }
  step(dt) {
    const C = this.core; if (C) { if (!this.over) CoopView.put(C, this.role, this.want); C.step(dt); for (const k of ['t', 'hp', 'ammo', 'used', 'cd', 'sk', 'xc', 'dc', 'dcd', 'fog', 'heat', 'hot', 'ag', 'aim', 'jam', 'leak', 'foes', 'inb', 'shots', 'kills', 'mk', 'ac', 'st', 'rs', 'down', 'wv', 'pre', 'log', 'sm']) this[k] = C[k]; this.ev.push(...C.ev); this.out?.(C.ev, dt); C.ev.length = 0; if (this.role === 'msl') this.lk = C.lk; this.over = C.over; }
    else if (!this.over) { this.old += dt; if (this.old > 1.6) dt = 0; this.t += dt; this.pre = Math.max(0, (this.pre || 0) - dt); this.cd = Math.max(0, this.cd - dt); this.tick(dt); this.jam = Math.max(0, this.jam - dt); for (const k in this.ac) this.ac[k] = Math.max(0, this.ac[k] - dt); this.glide(dt); }
    if (this.over) return; if (this.mr === 'gun' && this.L.spot && !this.man) { const b = this.best, q = this.U(this.tgt); if (b && b.F.msl && len(b) < 1300 && q !== b && !(q?.F.msl && len(q) < 1300)) { this.tgt = b.id; this.lk = 0; } } const T = this.U(this.tgt); if (!T) { if (this.tgt) { this.tgt = 0; this.wt = .6; } if ((this.wt = (this.wt || 0) - dt) <= 0) this.auto(); } else if (this.mr === 'msl') { if (!C) this.lock(T, dt); } else this.lk = len(T) < this.range(T) && !this.off ? 1 : 0;
  }
  glide(dt) { const k = 1 - Math.exp(-7 * dt); for (const e of [...this.foes, ...this.inb]) { const q = e.q; for (const a of ['x', 'y', 'z']) { q[a] += q['v' + a] * dt; e[a] += q['v' + a] * dt; e[a] += (q[a] - e[a]) * k; } e.yaw += wrap(q.yaw - e.yaw) * k; e.pitch += (q.pitch - e.pitch) * k; e.roll += (q.roll - e.roll) * k; } for (const s of this.shots) { const q = s.q; s.t += dt; for (const a of ['x', 'y', 'z']) { const v = s['d' + a] * s.v * dt; q[a] += v; s[a] += v; s[a] += (q[a] - s[a]) * k; } } }
  // 收到房主的資料：對位、補上新出現的、把事件換回自己手上的物件
  take(d) {
    if (this.core || this.over || !d || !Array.isArray(d.f) || !Array.isArray(d.m) || !Array.isArray(d.s) || !Number.isFinite(d.t) || d.t < this.last) return; const gap = Math.max(.05, d.t - (this.last ?? d.t - .16)); this.last = d.t; this.old = 0; if (Math.abs(this.t - d.t) > .4) this.t = d.t; else this.t += (d.t - this.t) * .2;
    const old = new Map([...this.foes, ...this.inb, ...this.shots].map(e => [e.id, e])), up = a => { if (!NUM(a) || !Object.hasOwn(FOE, a[1])) return null; const [id, k, x, y, z, yaw, pitch, roll, out] = a, F = this.fo(k); let e = old.get(id); if (!e) { e = { id, k, F, hp: 1, x, y, z, yaw, pitch, roll, q: { x, y, z, vx: -Math.sin(yaw) * Math.cos(pitch) * F.spd, vy: 0, vz: -Math.cos(yaw) * Math.cos(pitch) * F.spd } }; old.set(id, e); } else { const q = e.q; q.vx = (x - q.sx) / gap; q.vy = (y - q.sy) / gap; q.vz = (z - q.sz) / gap; q.x = x; q.y = y; q.z = z; } if (F.heli) e.to ||= { x: 0, y: -1e4, z: 0 }; Object.assign(e.q, { sx: x, sy: y, sz: z, yaw, pitch, roll }); if (F.ship) { if (+a[9] > 0) e.hp = +a[9]; e.due = a[10] > 0 ? this.t + a[10] : 0; e.jam = a[11]; } e.st = out ? 'out' : F.msl ? 'msl' : 'in'; return e; };
    if (Array.isArray(d.dn)) this.down = d.dn.slice(0, 20).map(a => { const e = up(a); if (e) { e.gone = 1; e.x = e.q.x; e.y = e.q.y; e.z = e.q.z; } return e; }).filter(Boolean); if (d.rs !== undefined) this.rs = +d.rs || 0;
    this.foes = d.f.slice(0, 60).map(up).filter(Boolean); this.inb = d.m.slice(0, 40).map(up).filter(Boolean); this.shots = d.s.slice(0, 40).map(a => { if (!NUM(a)) return null; const [id, to, x, y, z, dx, dy, dz, v, t] = a; let s = old.get(id); if (!s) { s = { id, x, y, z, q: {}, t }; old.set(id, s); } s.q.x = x; s.q.y = y; s.q.z = z; return Object.assign(s, { to, dx, dy, dz, v }); }).filter(Boolean);
    const N = (x, o) => Number.isFinite(x) ? x : o; this.hp = N(d.hp, this.hp); this.ammo = N(d.am, 0); if (Array.isArray(d.sk)) { this.sk = N(d.sk[0], 0); this.xc = N(d.sk[1], 0); } if (Array.isArray(d.dc)) { this.dc = N(d.dc[0], 0); this.dcd = N(d.dc[1], 0); this.fog = N(d.dc[2], 0); } this.used = N(d.us, 0); this.cd = N(d.cd, 0); this.heat = N(d.he, 0); this.hot = d.ho; this.ag = !!d.ag; this.aim = this.U(d.ai) || null; this.jam = N(d.jm, 0); this.leak = N(d.le, 0); this.nl = N(d.lf, 0); if (Array.isArray(d.mk)) this.mk = { a: d.mk[0], g: d.mk[1] }; if (Array.isArray(d.ac)) this.ac = { jam: N(d.ac[0], 0), fix: N(d.ac[1], 0), sup: N(d.ac[2], 0) }; if (Array.isArray(d.ks)) this.kills = { j16: N(d.ks[0], 0), j20: N(d.ks[1], 0), drone: N(d.ks[2], 0), n: N(d.ks[3], 0) }; if (Array.isArray(d.st)) this.st = { msl: N(d.st[0], 0), gun: N(d.st[1], 0), cmd: N(d.st[2], 0) };
    if (this.two && Array.isArray(d.c3)) { const q = d.c3[RK.indexOf(this.role)]; RK.forEach((r, i) => { const a = d.c3[i]; if (Array.isArray(a)) { this.in3[r] = a[3] ? 1 : 0; this.car[r].tgt = N(a[0], 0); } }); if (Array.isArray(q)) this.cd = N(q[2], 0); this.me3 = this.role; }
    if (Array.isArray(d.fl)) { this.sm = N(d.fl[0], 0); this.lnd = N(d.fl[1], 0); }
    if (Array.isArray(d.wv) && d.wv.length > 7 && d.wv.every(Number.isFinite)) { const [w, pre, n, l, f, r, dd, still] = d.wv; this.wv = Math.min(2, Math.max(0, w | 0)); if (Math.abs(this.pre - pre) > .3 || !pre) this.pre = pre; this.wd = { n, l, f, r, d: dd, still: !!still }; }
    for (const a of (Array.isArray(d.ev) ? d.ev.slice(0, 60) : [])) { if (!Array.isArray(a)) continue; const [t, e, s, m, x] = a, q = { t, e: old.get(e), s: old.get(s), m: old.get(m), by: x, a: x }; if (['kill', 'cut', 'fool', 'miss', 'flare', 'mark', 'launch', 'down', 'leak', 'land', 'dam', 'block'].includes(t) && !q.e || ['fire', 'miss', 'fizz', 'dam', 'block'].includes(t) && !q.s || t === 'launch' && !q.m || t === 'aid' && !Object.hasOwn(AID, x) || t === 'leak' && !/^(m\d{1,2}|g|o|n|h)$/.test(x) || !['kill', 'cut', 'fool', 'decoy', 'miss', 'flare', 'mark', 'launch', 'fire', 'fizz', 'aid', 'hit', 'hot', 'down', 'leak', 'dam', 'block'].includes(t)) continue; if (t === 'kill' || t === 'cut') q.e.hp = 0; if (t === 'kill' || t === 'leak') this.note(t, q.e, x); this.ev.push(q); }
    if (d.tl && typeof d.tl === 'object') this.tl = d.tl; if (Array.isArray(d.ov)) { this.over = { why: ['clear', 'dead', 'time', 'quit', 'leak'].includes(d.ov[0]) ? d.ov[0] : 'time', win: !!d.ov[1] }; this.ev.push({ t: 'over' }); }
  }
}
