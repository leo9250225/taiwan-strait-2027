// 巷戰規則：不碰畫面，測試和之後的連線都跑同一份
import { ST, CITY, turn, gp, gy } from './street-map.js';
import { lvN } from './scale.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), hyp = Math.hypot;
// sh 同時開火人數、aim 舉槍到開火幾秒、eh 每發打中機率、dm 傷害、go 前進多快、mk 隊友命中、dg 敵兵被打偏時閃開的機率、dn 隊友中彈機率、ml 衝到面前幾秒出手、rk 火箭筒 [每幾人一具, 兩發最少隔幾秒, 瞄準幾秒, 傷害]
export const LV = { easy: { hp: 6, sh: 7, aim: .7, eh: 3, dm: 58, go: 1.8, mk: .022, dg: .5, dn: .12, ml: 1.2, rk: [6, 13, 2.8, 30] }, mid: { hp: 7, sh: 7, aim: .65, eh: 1.5, dm: 35, go: 1.6, mk: .036, dg: .4, dn: .09, ml: 1, rk: [5, 10, 2.3, 36] }, hard: { hp: 6, sh: 7, aim: .7, eh: .85, dm: 30, go: 1.35, mk: .044, dg: .4, dn: .1, ml: .85, rk: [4, 8, 1.9, 42] } };
// 每座城市、每級再乘多少難度：普通玩家約 65、40、15% 勝。用 TUNE=1 tests/streetlv.mjs 量
export const HD = { dadao: { easy: 15.59, mid: 9.6, hard: 7.6 }, raohe: { easy: 13.18, mid: 13.18, hard: 4.56 }, nahast: { easy: 8.47, mid: 5.2, hard: 1.29 }, nahalane: { easy: 22.13, mid: 9.8, hard: 3.96 }, tyap: { easy: 9.6, mid: 5.16, hard: 2.05 }, typz: { easy: 11.41, mid: 5.52, hard: 2.16 }, tyst: { easy: 5, mid: 1.9, hard: 1.85 }, cn_dadao: { easy: 4.2, mid: 1.45, hard: 1.6 }, cn_raohe: { easy: 2.1, mid: 1.4, hard: 1.2 }, cn_tyap: { easy: 2.8, mid: 1.3, hard: 1.25 }, cn_typz: { easy: 1, mid: .64, hard: .6 }, tyst3: { mid: 8.84, hard: 6.63, easy: 8.84 }, cn_tyst3: { easy: 3, mid: 2, hard: 1 } };
// 從第幾關開始打，各要多強（沒寫的用上面那個）：關卡輪流出場，每個起點都要差不多難。用 tests/turnlv.mjs 算
export const HS = { tyst: { easy: { 1: 1.47, 2: 13.98, 3: 13.48, 4: 12.1, 5: 10.86 }, mid: { 2: 16.8, 3: 16.8, 4: 9.44, 5: 11, 6: 5.92 }, hard: { 2: 13.66, 3: 13.66, 4: 6.65, 5: 5.76, 6: 5.36 } }, tyst3: { mid: { 1: 1.0, 2: 7.38, 3: 6.17, 4: 8.84, 5: 10, 6: 16 }, hard: { 1: 1.0, 2: 2.1, 3: 3.11, 4: 3.73, 5: 6.63, 6: 8.53 }, easy: { 1: 1.0, 2: 8.84, 3: 8.53, 4: 8.53, 5: 15, 6: 9.5 } }, cn_tyst3: { easy: { 4: 4.3 }, mid: { 1: 3, 4: .62 }, hard: { 0: 1.56, 1: 2.2, 2: 1.2, 3: 1.2, 4: .55, 6: 2.3 } } };
// 台軍守、紅軍攻：台軍大多待在掩體後面。[躲多久才探頭的倍數, 往前衝的機率, 在旁邊換掩體的機率]
const RED = globalThis.process?.env?.RED ? process.env.RED.split(',').map(Number) : [1.6, .16, .28];
if (globalThis.process?.env?.HDV) globalThis.HDX = +process.env.HDV;
// hp 中幾發倒下。中彈會頓住 STUN 秒、躲不掉，趁這時候補槍；沒補到，他就縮回掩體
export const STUN = .45;
if (globalThis.process?.env?.LVX) for (const [k, v] of Object.entries(JSON.parse(process.env.LVX))) Object.assign(LV[k], v);
// 人數定勝敗：[敵兵人數, 打倒幾人守住, 我軍倒幾人失守]；我軍一班 6 人，你倒下由隊友接手
// 換彈匣幾秒：打完自動換，越難越慢；剩 LOW 發就提醒先躲
export const RELOAD = { easy: 1.7, mid: 2.2, hard: 2.8 }, LOW = 8;
export const HC = { easy: [10, 7, 5], mid: [15, 11, 4], hard: [20, 16, 3] }, TEAM = 6;
// 換武器：0 步槍、1 手榴彈、2 火箭、3 班用機槍、4 狙擊槍。每場每人帶多少，退到下一關不補；手榴彈最遠丟 NFAR 公尺
export const AMMO = { easy: [0, 2, 2, 100, 4], mid: [0, 2, 2, 100, 4], hard: [0, 2, 2, 100, 4] }, NFAR = 42, BLAST = [0, 4, 3.4];
// 抗彈板擋幾發、狙擊手瞄準幾秒和傷害、兩次狙擊最少隔幾秒、手榴彈落地後幾秒炸
export const PLATE = { easy: 2, mid: 2, hard: 1 }, SNP = { easy: [2.6, 46, 9], mid: [2.2, 54, 8], hard: [1.9, 62, 7] }, FUSE = { easy: 1.4, mid: 1.15, hard: .95 };
// 刺槍術：敵兵貼到身上幾秒後自動刺出去、被對方撥開的機率；自己按開火一定刺中，也更快
export const BAY = { easy: [.45, 0], mid: [.6, .25], hard: [.7, .4] };
// 隊友各拿什麼：3 機槍、4 狙擊槍、2 火箭加步槍、1 手榴彈加步槍、0 步槍
export const ROLE = [3, 4, 2, 1, 0];
export const MAG = 30, ROF = .115, DRAG = 2.4, BLEED = 22, ROLL = .7, REST = 1.8, CHAIN = 4;
// 每一名玩家士兵自己的狀態。規則裡的 this.hp、this.px…… 都是「現在這一位」（this.A）的
const PRO = +(globalThis.process?.env?.PRO || .4); // 趴著開槍時露出多少
const ACT = ['hp', 'mag', 'rl', 'cd', 'heat', 'duck', 'w', 'lock', 'yaw', 'pit', 'inv', 'px', 'p', 'mv', 'stay', 'was', 'sw', 'mel', 'pz', 'tier', 'fw', 'ro', 'roc', 'rn', 'rd', 'ox', 'lie', 'pe', 'dg', 'hid', 'flat', 'wp', 'am', 'tq', 'arm', 'rc', 'sup', 'nt'];
export const DOWN = 10, CLIMB = 8; // 衝進樓裡的敵兵幾秒後從樓梯口上來
// 分頭防守：兩個路口同時打。LF 是每個路口各自一份的狀態，換到另一個路口時整組換掉；倒下、打倒的人數兩邊一起算
export const XT = 3, HOLD = 10;
// 兩邊同時打時每個路口的強弱：sh 同時開火人數、eh 打中你的機率、dn 隊友中彈、mk 隊友命中（以上是倍數）、gap 敵兵多久來一個。用 tests/duo.mjs 調；dg 我軍多久最多倒一人；co 是連線 1、2、3 位玩家時敵火的倍數
export const DUO = { easy: { dg: 0.521, sh: 1.38, eh: 4.7, dn: 8.1, mk: 0.31, gap: 1.16, co: [.85, .034, .028], more: 3 }, mid: { dg: 0.612, sh: 0.9, eh: 1.78, dn: 1.13, mk: 0.33, gap: 1.2, co: [.22, .095, .075], more: 7 }, hard: { dg: 1, sh: .5, eh: .36, dn: .095, mk: .65, gap: 1.7, co: [.1, .14, .13], more: 9 } };
if (globalThis.process?.env?.DUO) for (const [k, v] of Object.entries(JSON.parse(process.env.DUO))) Object.assign(DUO[k], v);
const LF = ['k', 'foes', 'boats', 'rks', 'mates', 'left', 'leg', 'dnt', 'rkT', 'help', 'drag', 't', 'k0', 'sd', 'br', 'fw1', 'bn', 'occ', 'clr', 'ra', 'thr', 'bul', 'nds', 'ndT', 'snT', 'mgT'], ALL = new Set(['win', 'lose', 'rad', 'swap']);
export class StreetSim {
  // jav 帶來的標槍、n 上岸人數（中級的數字）
  constructor({ city = 'dadao', lv = 'mid', n = 15, jav = 1, sh = 0, w3 = 0, rnd = Math.random } = {}) { Object.assign(this, { city, lv, rnd, jav, sh }); this.C = turn(CITY[city], sh, w3); const hk = this.hk = w3 && this.C.hk || city; this.L = { ...LV[lv] }; this.L.eh *= this.C.ez?.[lv] ?? 1; if (n > 15) { this.L.eh *= (15 / n) ** (lv === 'mid' ? 3 : 2); this.L.dm *= (15 / n) ** .6; } this.L.sh += this.C.sh?.[lv] ?? 0; this.L.dm *= this.C.dm?.[lv] ?? 1; this.L.tol = this.C.tl?.[lv] ?? 1; { const d = 1 + ((globalThis.HDX ?? HS[hk]?.[lv]?.[this.C.st] ?? HD[hk]?.[lv] ?? 1) - 1) * clamp(1 - (n - 15) / (lv === 'hard' ? 28 : 12), .1, 1), r = d ** .5, L = this.L; L.hp = Math.min(L.hp + (lv === 'mid' ? 1 : 2) + (lv === 'easy' ? clamp((d - 6) * .4, 0, 4) : lv === 'mid' ? clamp((d - 6) * .3, 0, 2) : 0), L.hp * r); L.mk /= r; L.eh *= d ** .6; L.dn *= d; L.dm *= d ** .12; L.gap = 34 / Math.max(1, d) ** .25; L.aim /= d ** .3; L.pz = Math.min(1, d ** -.32) * (this.C.foe ? RED[0] : 1); L.sh += Math.min(3, Math.round(Math.log2(Math.max(1, d)) * 1.2)); } this.P = [{ i: 0, num: 0, on: 1, dn: 0, out: 0, kl: 0, am: [...AMMO[lv]] }]; this.me = 0; this.A = this.P[0]; this.co = 0; this.i = this.C.s0 || 0; this.duo = 0; this.ln = 0; this.l3 = this.C.l3?.[0] || ''; this.left = Math.max(3, Math.round(HC[lv][0] * n / 15)); this.goal = Math.max(2, Math.round(HC[lv][1] * n / 15)); this.lim = HC[lv][2]; this.downs = 0; this.n0 = this.left; this.kills = 0; this.mates = [0, 1, 2, 3, 4].map(id => ({ id, num: id + 1, st: 'ok' })); this.saved = 0; this.lost = 0; this.over = null; this.ev = []; this.ph = 'pick'; this.hist = []; this.safe = 0; }
  get opts() { return this.atk ? [this.lostK()] : this.roads; } get roads() { const L = this.C.line[this.i] || []; return this.l3 && this.i === this.C.duo ? [...L, this.l3] : L; } get S() { return ST[this.k]; } // 還能打的玩家、最前面的人在哪裡、倒在地上等人救的是誰
  up1(a) { return a.on && !a.dn && !a.out && this.inl(a) && !(a.xt > 0); } inl(a) { return !this.duo || a.ln === this.ln; } get liv() { return this.P.filter(a => this.up1(a)); } get fz() { return Math.min(...this.P.map(a => this.up1(a) ? a.pz - (a.fw ? this.leg : 0) : 0)); }
  get fell() { return this.mates.find(m => m.st === 'down') || this.P.find(a => a.on && a.dn > 0 && this.inl(a)); }
  say(e) { e.a ??= this.A.i; if (this.duo) e.ln = ALL.has(e.t) ? -1 : this.ln; this.ev.push(e); }
  as(i, f) { const o = this.A, l = this.ln; this.use(this.P[i].ln); this.A = this.P[i]; const v = f(); this.A = o; this.use(l); return v; }
  // 換到第 j 個路口來算
  use(j) { if (!this.duo || j === undefined || j === this.ln) return; const a = this.lan[this.ln] ||= {}, b = this.lan[j]; for (const k of LF) { a[k] = this[k]; this[k] = b[k]; } this.ln = j; }
  get duoAt() { return this.i === this.C.duo && !this.atk; } // 分三路時先守哪一路，也輪流
  get stg() { const n = this.C.cnt; return this.C.no[this.i] ?? this.i + 1; } // 這一關在這個地方排第幾
  get at0() { return this.duoAt ? this.opts[this.C.dl % this.opts.length] : this.opts[0]; }
  get LD() { const D = DUO[this.lv], L = this.L, n = this.P.filter(a => a.on).length, c = this.co ? D.co[n - 1] : 1; return { ...L, sh: Math.max(2, Math.round(L.sh * D.sh)), eh: (c === 1 ? L.eh : Math.min(2, L.eh)) * D.eh * c, dm: L.dm * (c < 1 ? c ** .15 : 1), dn: L.dn * D.dn * c, mk: L.mk * D.mk / c ** .5 }; }
  // 其他幾條路的同一項
  far(k) { return this.duo && this.lan ? this.lan.filter((_, j) => j !== this.ln).flatMap(o => o[k] ?? []) : []; }
  get leftAll() { return this.left + this.far('left').reduce((a, b) => a + b, 0); }
  // 兩個路口現在的樣子：敵兵、我軍還能打的人、快被占住幾秒
  get duos() { if (!this.duo) return []; const l = this.ln, R = []; for (const j of this.lan.keys()) { this.use(j); R.push({ k: this.k, left: this.left, men: this.liv.length + this.okm.length, occ: this.occ || 0 }); } this.use(l); return R; }
  // 敵兵怎麼分兩路：選路口的時候就看得到
  get spl() { const n = this.left; if (this.sp_?.reduce((a, b) => a + b, 0) !== n) { const m = this.roads.length, a = Array(m).fill(Math.floor(n / m)); for (let i = 0; i < n % m; i++) a[i]++; if (a[m - 1] > 2 && a[0] === a[m - 1]) { a[0]++; a[m - 1]--; } for (let i = m - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } this.sp_ = a; } return this.sp_; }
  // 分兩路開打：w 每位玩家守哪個路口、p 站哪個位置
  open2(w, p) {
    const N = this.spl, ok = this.okm, Z = this.roads, G = Z.map(() => []), c = Z.map(() => 0); for (const a of this.P) { a.ln = Math.max(0, Math.min(Z.length - 1, w[a.i] | 0)); a.xt = 0; if (a.on && !a.out) c[a.ln]++; } for (const m of ok) { const T = Z.map((_, j) => (c[j] + G[j].length) * 100 - N[j]), j = T.indexOf(Math.min(...T)); G[j].push(m); } for (const m of this.mates) if (m.st !== 'ok') G[0].push(m);
    this.duo = 1; this.lan = Z.map(() => ({})); for (const j of Z.keys()) { this.ln = j; this.mates = G[j]; this.left = N[j]; this.occ = this.clr = this.ra = 0; this.begin(Z[j], p); for (const f of this.foes) f.t *= DUO[this.lv].gap; this.dnt = (16 + this.rnd() * 14) * DUO[this.lv].dg; const o = this.lan[j]; for (const k of LF) o[k] = this[k]; } this.use(this.P[this.me].ln); this.say({ t: 'rad', m: 'two' });
  }
  // 兩個路口併回一隊
  fold() { if (!this.duo) return; this.left = this.leftAll; this.mates = [...this.mates, ...this.far('mates')]; this.bn = Math.max(this.bn, ...this.far('bn')); this.duo = 0; for (const a of this.P) { a.xt = 0; a.ln = 0; } this.ln = 0; }
  put2(a, j) { const L = j === this.ln ? this : this.lan[j]; Object.assign(a, { ln: j, xt: 0, p: ST[L.k].pos[0], px: ST[L.k].pos[0].x, pz: 0, tier: 0, mv: null, fw: 0, ro: 0, ox: 0, stay: 0, lie: 0, duck: 0, inv: Math.max(a.inv || 0, 1.5) }); }
  // 援軍一到，敵兵先被壓回掩體，隊友喘口氣
  press(j) { const l = this.ln; this.use(j); this.occ = 0; this.dnt = Math.max(this.dnt, 22); for (const f of this.foes) if (f.st === 'aim' || f.st === 'fire' || f.st === 'mel') { f.st = 'cov'; f.rkt = 0; f.t = 2 + this.rnd() * 2; if (f.r > 2) { f.r = 1; f.h = 0; f.tx = f.x; f.tz = f.z -= 5; } } this.use(l); }
  // 兩個路口輪流算；跑去支援的人這時候不在任何一邊
  step2(dt, I) {
    for (const a of this.P) if (a.xt > 0 && (a.xt -= dt) <= 0) { this.put2(a, a.to); a.inv = 3; { const k = a.ln === this.ln ? this.k : this.lan[a.ln].k; if (a.sup && !a.sup.has(k)) { this.supply(a, k); this.say({ t: 'sup', a: a.i }); } } this.press(a.ln); this.say({ t: 'rad', m: 'come', a: a.i, k: a.ln !== this.ln ? this.lan[a.ln].k : this.k }); }
    for (const j of this.lan.keys()) { this.use(j); this.t += dt; for (const a of this.P) if (this.up1(a)) { this.A = a; this.act(dt, Array.isArray(I) ? I[a.i] : I); } this.world(dt); if (this.ph !== 'play') break; this.watch(dt); if (this.ph !== 'play') break; }
    this.A = this.P[this.me]; this.use(this.A.ln);
  }
  // 路口沒人守，或只剩電腦隊友又被敵兵圍住，滿 HOLD 秒就失守；清空的路口，隊友會過去幫另一邊
  watch(dt) {
    this.ra -= dt; if (!this.alive) { if (!this.clr) this.say({ t: 'rad', m: 'clr', k: this.k }); this.clr += dt; this.occ = 0; if (this.clr > 4 && this.okm.length) { const L = this.okm, O = this.lan.filter((o, j) => j !== this.ln && o.left > 0); this.mates = O.length ? this.mates.filter(m => m.st !== 'ok') : this.mates; if (O.length) for (const m of L) { O.sort((a, b) => a.mates.filter(q => q.st === 'ok').length / a.left - b.mates.filter(q => q.st === 'ok').length / b.left); O[0].mates.push(Object.assign(m, { x: 0, tx: 0, z: 0, tr: 0, run: 0, dk: 0 })); } } return; }
    const n = this.liv.length, d = n + this.okm.length, U = this.up, x = U.length && (!d || !n && U.filter(f => f.r > 1).length > d + 1); if (!x) { this.occ = Math.max(0, this.occ - dt * 1.5); return; } if (!this.occ && this.ra <= 0) { this.ra = 8; this.say({ t: 'rad', m: 'occ', k: this.k }); } if ((this.occ += dt) >= HOLD) this.lose('lane');
  }
  pick() { const L = this.liv; return L.length ? L[Math.floor(this.rnd() * L.length)].i : -1; }
  onme(f) { return f.tg === 'me' && (f.a || 0) === this.A.i; }
  get okm() { return this.mates.filter(m => m.st === 'ok'); }
  // 往前推進：守住後追擊，奪回上一條丟掉的街。敵兵躲在掩體後面，多幾個人來接應
  lostK(i = this.i) { return [...this.hist].reverse().find(h => this.C.line[i]?.includes(h[0]))?.[0] || this.C.line[i][0]; }
  get canAdv() { return !!this.over?.win && this.i > 0 && !this.C.evac && this.okm.length + +!!this.farm > 0; }
  get ahead() { return this.left + Math.round(lvN(5, this.lv)); } // 往前推進會遇到幾人
  adv() { if (!this.canAdv) return false; this.fold(); this.won = this.over; this.over = null; this.left = this.left + Math.round(lvN(5, this.lv)); this.n0 += Math.round(lvN(5, this.lv)); this.goal = this.kills + Math.ceil(this.left * .6); this.i--; this.atk = 1; this.ph = 'pick'; return true; }
  // 換到一條新的街就補齊：步槍彈匣、四種武器、抗彈板。同一關裡來回跑，每條街只補一次
  kitOf() { return [...AMMO[this.lv]]; }
  supply(a, k) { a.am = this.kitOf(); a.mag = MAG; a.rl = 0; a.arm = this.pl; a.sup.add(k); }
  // 開始守一關：地點 k、位置 p
  begin(k = this.opts[0], p = 0) {
    if (this.duoAt && !this.duo && !this.vw) return this.open2(this.P.map(() => Math.max(0, this.opts.indexOf(k))), p);
    this.k = k; this.ph = 'play'; this.t = 0; this.k0 = 0; this.drag = 0; this.dnt = 9; this.br = 0; this.fw1 = 0; this.sd = 0; this.rks = []; this.thr = []; this.bul = []; this.nds = []; this.ndT = 5; this.snT = 4; this.mgT = 6; this.rkT = 7; this.help = 0; this.bn = (this.bn || 0) + 1;
    for (const a of this.P) { if (!this.vw && !this.inl(a)) continue; if (a.out && a.on) this.take(a); Object.assign(a, { dn: 0, hp: 100, mag: MAG, rl: 0, cd: 0, heat: 0, duck: 0, w: 'gun', lock: 0, yaw: 0, pit: 0, inv: 0, p: ST[k].pos[Array.isArray(p) ? p[a.i] || 0 : p] || ST[k].pos[0], mv: null, stay: 0, was: 1, sw: 0, mel: 0, pz: 0, tier: 0, fw: 0, ro: 0, roc: 0, rd: 0, ox: 0, lie: 0, pe: 0, dg: 0, hid: 0, flat: 0, wp: 0, tq: 0, rc: 0, nt: 0 }); a.px = a.p.x; if (!this.xs || !a.sup) a.sup = new Set(); if (!a.sup.has(k)) { this.supply(a, k); if (this.bn > 1 && (this.hist.length || !this.duo)) this.say({ t: 'sup', a: a.i }); } }
    for (const m of this.mates) Object.assign(m, { x: 0, tx: 0, z: 0, tr: 0, gt: 5 + this.rnd() * 9, mt: 3 + m.id * 2.5 + this.rnd() * 3, run: 0, w: ROLE[m.id % 5], n: [0, 1, 1, 0, 0][ROLE[m.id % 5]] });
    { const Q = this.S.cov[1].map(c => -gp(this.S, c[0], c[1], c[3])[1]); this.leg = clamp((Q.reduce((a, b) => a + b, 0) / Q.length - 11.5) / 2, 2.2, 4.5); }
    const L0 = this.L.rk; const S = this.S, bn = this.lv === 'easy' ? 2 : this.lv === 'mid' ? 3 : 4, B = S.boat && !this.atk ? Math.ceil(this.left / bn) : 0; this.boats = Array.from({ length: B }, (_, i) => { const [x, z] = gp(S, ...S.sp[i % S.sp.length]); return { id: i, x, z1: z - 6, z: z - 13 - i * (bn * 4 + 10), st: 'in', n: Math.min(bn, this.left - i * bn) }; });
    this.foes = Array.from({ length: this.left }, (_, i) => { const [x, z] = gp(S, ...S.sp[i % S.sp.length]); return { id: i, x: x + (this.rnd() - .5) * 1.2, z: z - (S.boat ? 0 : this.rnd() * 3), y: 0, hp: this.L.hp, r: -1, st: 'off', t: S.boat ? 1e9 : .5 + i * 1.7 * (1.1 - this.L.go * .2) * (1 - .22 * this.nx), b: S.boat ? Math.floor(i / bn) : -1 }; });
    /* 敵兵也分工：火箭、機槍、狙擊、手榴彈，其他拿步槍；樓頂丟不上手榴彈 */ this.foes.forEach((f, i) => { f.rk = i % L0[0] === 2 ? 1 : 0; f.w = f.rk ? 2 : i % 7 === 3 ? 3 : i % 9 === 5 ? 4 : i % 6 === 4 && !S.roof ? 1 : 0; });
    if (!this.atk && this.C.foe) this.setup();
    if (this.atk) this.foes.forEach((f, i) => { const r = i % 3 ? 1 : 0, c = S.cov[r][i % S.cov[r].length], [x, z] = gp(S, c[0], c[1], c[3]); f.b = -1; f.t = i * .5; f.x = x; f.z = z - (c[2] ? .5 : 0); if (i < 6) { f.r = r; f.st = 'cov'; f.h = c[2] || 0; f.tx = f.x; f.tz = f.z; f.t = 1 + i * .6; } else { [f.x, f.z] = gp(S, ...S.sp[i % S.sp.length]); f.t = 5 + (i - 6) * 3; } });
  }
  // 紅軍打過去的時候，台軍早就守在掩體後面：前幾個一開始就在位置上，其他人之後才趕來
  setup() { const S = this.S, n = { easy: 4, mid: 5, hard: 6 }[this.lv] + this.nx, U = new Set(), C = S.cov.flatMap((r, j) => S.up || j < 2 ? r.map(c => [j, c]) : []); this.foes.forEach((f, i) => { if (i >= n) { f.t = 5 + (i - n) * 2.2; return; } const Q = C.filter(c => !U.has(c)), H = Q.filter(c => c[1][2]), L = H.length ? H : Q; if (!L.length) return; const q = L[Math.floor(this.rnd() * L.length)], [x, z] = gp(S, q[1][0], q[1][1], q[1][3]); U.add(q); Object.assign(f, { r: q[0], st: 'cov', h: q[1][2] || 0, x, z: z - (q[1][2] ? .5 : 0), t: 1.4 + i, b: -1 }); f.tx = f.x; f.tz = f.z; }); }
  // 守在高處的敵兵只在同一層換位置，不會跳下來
  hop(f) { const S = this.S, l = f.st === 'off' ? null : gy(S, f.x, f.z), T = S.cov.flatMap((r, j) => r.map(c => [...gp(S, c[0], c[1], c[3]), c[2], j, c[3]])).filter(c => (l === null || Math.abs(c[4] - l) < 1) && !this.foes.some(o => o !== f && o.st !== 'down' && o.st !== 'off' && hyp(o.tx - c[0], o.tz - c[1]) < .6)), q = f.st === 'off' ? T.filter(c => hyp(c[0] - f.x, c[1] - f.z) < 9) : T, c = (q.length ? q : T)[Math.floor(this.rnd() * (q.length || T.length))]; if (!c) { if (f.st === 'off') f.t = 1; else { f.st = 'cov'; f.t = 1 + this.rnd(); } return; } if (f.st === 'off' && hyp(c[0] - f.x, c[1] - f.z) > 9) { f.x = c[0] + Math.sign(c[0]) * 2.2; f.z = c[1]; } Object.assign(f, { r: c[3], tx: c[0], tz: c[1] - .5, h: c[2] || 0, st: 'run', t: 9 }); }
  // 三個人一起時火箭多，炸開小一點、每人少一片抗彈板，初級才不會一下就結束
  bls(k) { return BLAST[k] * (this.nx > 1 ? .72 : 1); }
  get pl() { return this.nx > 1 ? 1 : PLATE[this.lv]; }
  get nx() { return this.co ? Math.max(0, this.P.filter(a => a.on).length - 1) : 0; }
  get fhp() { return this.fh || this.L.hp; }
  // 樓裡還有幾個敵兵沒上來
  get inn() { return this.foes?.filter(f => f.st === 'in').length || 0; }
  get up() { return this.foes.filter(f => f.st !== 'off' && f.st !== 'down' && f.st !== 'in'); }
  get alive() { return this.foes.filter(f => f.st !== 'down').length; }
  // 敵兵胸口的高度；躲著的時候只露出一點
  low(f) { if (f.pr && f.st !== 'run' && f.st !== 'mel') return -.85; const h = Math.min(f.h || 0, .9); return f.st === 'cov' ? h ? -(1.6 - h) : -.42 : f.st === 'aim' || f.st === 'fire' ? h ? -Math.max(0, .75 - h) : -.42 : 0; }
  chest(f) { return f.rf ? this.S.H - .35 : 1.3 + this.low(f) + gy(this.S, f.x, f.z); }
  shown(f) { return f.st === 'down' ? 0 : f.hs > 0 || f.fl > this.t ? .95 : f.dv > 0 ? .3 : this.vis(f); }
  // 敵兵閃躲：有掩體就縮回去，沒掩體或跑步中就往旁邊滾
  dodge(f) { if (this.vw || f.dv > 0 || f.hs > 0 || f.dcd > this.t || f.rkt || f.st === 'mel' || f.r > 2 || this.rnd() > this.L.dg) return; f.dcd = this.t + 4; if (f.st !== 'run' && f.h) { f.st = 'cov'; f.t = .8 + this.rnd(); } else { f.dv = .5; f.dd = f.x > this.px + 2.5 ? -1 : f.x < this.px - 2.5 ? 1 : this.rnd() < .5 ? -1 : 1; } this.say({ t: 'dodge', id: f.id }); }
  vis(f) { return f.st === 'off' || f.st === 'down' ? 0 : f.st === 'cov' ? f.h ? this.p.k === 'side' || this.p.k === 'hoop' ? .3 : .08 : +(globalThis.process?.env?.VC || .6) : f.st === 'run' ? .5 : .92; }
  // 前進：只有你自己往前衝，隊友各自決定要不要跟上；靠太近的敵兵會往後退，越往前越早把他們打退
  get canGo() { return this.ph === 'play' && this.tier < 2 && !this.S.roof && !this.S.up && !this.mv && !this.fw; }
  forward() { if (!this.canGo || this.near() || this.fell) return false; this.tier++; this.rc++; this.fw = 1; this.stay = 0; this.say({ t: 'fwd', n: this.tier }); if (this.vw || this.tier <= this.fw1) return true; this.fw1 = this.tier; if (!this.nog) this.goal = Math.max(this.kills + 1, this.goal - 1); const z = -this.leg * this.tier - 10.6; for (const f of this.up) if (f.r < 3 && f.z > z || f.r < 3 && f.tz > z) { f.r = this.tier > 1 ? -1 : 0; f.rkt = 0; this.next(f); } return true; }
  // 再打倒幾人就守住、我軍再倒幾人就失守
  // 我軍現在還有幾人：真人加電腦隊友，三路都算
  get ours() { return this.duo && this.ph === 'play' ? this.duos.reduce((n, d) => n + d.men, 0) : this.P.filter(p => p.on && !p.out && (this.ph !== 'play' || !(p.dn > 0))).length + this.okm.length; }
  get togo() { return Math.max(0, this.goal - this.kills); } get spare() { return Math.max(0, this.lim - this.downs); }
  dir(x, y, z) { z -= this.pz; const X = x - this.px, d = hyp(X, z); return [Math.atan2(X, -z), Math.atan2(y - this.S.H, d), d]; }
  // 跑位：換到左邊或右邊的掩體。跑的時候不能開火、容易中彈；到了以後，原本瞄準你的人要重新找你
  side(d) { const L = [...this.S.pos].sort((a, b) => a.x - b.x); return L[L.indexOf(this.p) + d]; }
  move(d) { const q = this.side(d); if (this.ph !== 'play' || this.mv || !q || this.duck > .9 && this.near()) return false; this.mv = q; this.rc++; this.stay = 0; this.say({ t: 'move', d }); return true; }
  // 翻滾：往旁邊滾開，滾的時候很難打中，瞄準你的人要重新找你；ROLL 秒滾完；按住可以連滾 CHAIN 次，之後休息 REST 秒
  get chain() { return this.roc > 0 && this.rn < CHAIN && this.roc > REST - ROLL - .35; }
  get canRoll() { return this.ph === 'play' && (this.roc <= 0 || this.chain) && !(this.ro > 0) && !this.mv && !this.fw && !this.near(); }
  roll(d = 0) { if (!this.canRoll) return false; const c = this.chain; d = Math.sign(d) || (c ? this.rd : this.ox > 0 ? -1 : 1); const go = e => { const q = this.side(e); return q && !this.ox && Math.abs(q.x - this.px) < 3.2 ? q : null; }; if (d === this.ox) d = -d; const q = go(d); this.rn = c ? this.rn + 1 : 1; this.ro = ROLL; this.rc++; this.roc = REST; this.rd = d; if (q) { this.p = q; this.px = q.x; } else this.ox = this.ox ? 0 : d; this.stay = 0; this.say({ t: 'roll', d }); return true; }
  // 這一發對你還有幾成機會：趴下、蹲著打不到；探頭射擊、翻滾只露出一點
  get open() { return this.ro > 0 ? .1 : this.lie > .6 ? this.pe > 0 ? PRO : 0 : this.duck > .6 ? this.pe > 0 ? .35 : 0 : 1; }
  // 衝到面前的敵兵
  near() { const i = this.A.i, m = f => (f.a || 0) === i; return this.foes.find(f => f.st === 'mel' && m(f)) || this.foes.find(f => f.st === 'run' && f.r > 2 && m(f) && (f.rf ? f.rx < 2.6 : f.z > this.pz - 8.5)); }
  // 準星對著某個敵兵時的命中率
  pk(f) { const [a, b, d] = this.dir(f.x, this.chest(f), f.z), Z = this.S, e = hyp((a - this.yaw) * d, (b - this.pit) * d * .75), w = this.wp; /* 機槍要趴著或蹲著架好才準；狙擊槍不怕遠、怕太近 */ return Math.min(.97, (w === 4 ? d < 14 ? .6 : 1 : w === 3 ? this.lie > .6 ? 1 : this.duck > .6 ? .9 : .78 : 1) * (w === 4 ? 1 : clamp(1.04 - d * (Z.roof ? .0025 : .0045), .45, .96)) * Math.exp(-((e / ((Z.tol || .62) * (w === 4 ? .85 : 1) * (this.L.tol || 1))) ** 2) - (this.au || 0)) * this.shown(f) * this.p.hit * (1 - this.heat * .45) * [1, 1.2, 1.4][this.tier || 0] * (this.lie > .6 ? .9 : this.duck > .6 ? .8 : 1)); }
  // 連線時由玩家的畫面決定瞄著誰、準星偏多少，網路慢一點也打得到
  best1(I) { if (I.g === undefined) return this.best(); const f = this.foes[I.g]; if (!f || !['run', 'cov', 'aim', 'fire'].includes(f.st)) return [null, 0]; const [a, b, d] = this.dir(f.x, this.chest(f), f.z), y = this.yaw, p = this.pit; this.yaw = a + I.e / d; this.pit = b; const q = this.pk(f); this.yaw = y; this.pit = p; return [f, q]; }
  best() { let b = null, p = 0; for (const f of this.up) { const q = this.pk(f); if (q > p) { p = q; b = f; } } return [b, p]; }
  // 手榴彈和火箭落在哪裡：準心旁邊有敵兵就是他的位置，沒有就是準心指的路面。回傳 [x, z, 距離, 敵兵]
  tgG() { let b = null, m = .1; for (const f of this.up) { if (f.rf || f.st === 'mel') continue; const [y, p] = this.dir(f.x, this.chest(f), f.z), e = hyp(y - this.yaw, (p - this.pit) * .6); if (e < m) { m = e; b = f; } } return b; }
  spot(I) { const f = I?.g === undefined ? this.tgG() : this.up.includes(this.foes[I.g]) ? this.foes[I.g] : null, h = this.S.H; if (f) return [f.x, f.z, hyp(f.x - this.px, f.z - this.pz), f]; if (this.S.up) { const [b] = this.S.cov.flat().map(c => { const [x, z] = gp(this.S, c[0], c[1], c[3]), [y, p] = this.dir(x, c[3] + .9, z); return [hyp(y - this.yaw, p - this.pit), x, z]; }).sort((a, b) => a[0] - b[0]); if (b[0] < .22) return [b[1], b[2], hyp(b[1] - this.px, b[2] - this.pz), null]; } const d = clamp(this.pit < -.02 ? h / Math.tan(-this.pit) : 99, 9, this.wp === 1 ? NFAR : 70); return [this.px + Math.sin(this.yaw) * d, this.pz - Math.cos(this.yaw) * d, d, null]; }
  // 這一下會炸到幾個人
  hitN(x, z, k = this.wp) { return this.up.filter(f => !f.rf && hyp(f.x - x, f.z - z) < this.bls(k) * .8 && this.lvl(f, x, z)).length; } lvl(f, x, z) { return !this.S.up || Math.abs(gy(this.S, f.x, f.z) - gy(this.S, x, z)) < 2.4; }
  toss(I) {
    const k = this.wp, [x, z, d, f] = this.spot(I); this.tq = 0; if (k === 1 && (this.S.up || d > NFAR + .5)) { this.say({ t: 'far' }); return; } if (k === 2 && this.lie > .6) { this.say({ t: 'nolie' }); return; }
    this.am[k]--; this.cd = .8; this.amT = this.t; if (this.hid) this.pe = .7; const T = k === 1 ? .6 + d / 40 : .1 + d / 95; if (!this.vw) this.thr.push({ id: this.tid = (this.tid || 0) + 1, k, x, z, t: 0, T, u: k === 1 ? T + .8 : T, a: this.A.i }); if (this.vw) Object.assign(this, { tsT: this.t + .3, tsW: k, tsG: f ? f.id : -1 }); this.say({ t: 'toss', k, x, z }); this.wp = 0;
  }
  // 手榴彈落地：旁邊的敵兵跑開，離開掩體
  flee(f, q) { const S = this.S, C = S.cov[clamp(f.r, 0, 2)].map(c => [...gp(S, c[0], c[1], c[3]), c[2]]), X = C.map(c => c[0]), P = C.filter(c => !c[2] && hyp(c[0] - q.x, c[1] - q.z) > 3.4 && hyp(c[0] - f.x, c[1] - f.z) < 9 && !this.foes.some(o => o !== f && o.st !== 'down' && o.st !== 'off' && hyp(o.tx - c[0], o.tz - c[1]) < .6)).sort((a, b) => hyp(a[0] - f.x, a[1] - f.z) - hyp(b[0] - f.x, b[1] - f.z))[0]; let s = Math.sign(f.x - q.x) || (this.rnd() < .5 ? -1 : 1), x = f.x + s * 4; if (x > Math.max(...X) + 1 || x < Math.min(...X) - 1) x = f.x - s * 4; [f.tx, f.tz] = P || [x, f.z + .6]; Object.assign(f, { st: 'run', t: 9, h: 0, pr: 0, rkt: 0, dv: 0, fl: this.t + 2.6 }); this.say({ t: 'flee', id: f.id }); }
  boom(q) { const k = q.k, r = this.bls(k), R = this.rnd; this.A = this.P[q.a || 0]; let n = 0; this.say({ t: 'boom', k, x: q.x, z: q.z }); for (const f of this.up) { if (f.rf || !this.lvl(f, q.x, q.z)) continue; const d = hyp(f.x - q.x, f.z - q.z); if (d > r * 1.6) continue; if (R() < clamp((k === 1 ? 1.2 : 1.35) - d / r, 0, .95)) { n++; if (q.m !== undefined) this.mk = (this.mk || 0) + 1; this.kill(f, q.m !== undefined ? 'mate' : k === 1 ? 'nade' : 'rkt'); } else if (f.st !== 'mel') { f.hs = 1.1; f.dv = 0; f.hp = Math.max(1, f.hp - 2); this.say({ t: 'ouch', id: f.id, n: f.hp }); } } return n; }
  // 換成手榴彈或火箭時，自動瞄準先找誰：火箭兵、躲在掩體後面的、擠在一起的
  aimF(k) { if (k === 1 && this.S.up) return null; const D = f => hyp(f.x - this.px, f.z - this.pz), U = this.up.filter(f => !f.rf && f.st !== 'mel' && f.r < 3 && (k !== 1 || D(f) < NFAR - 1 && D(f) > 8)), v = f => U.filter(o => hyp(o.x - f.x, o.z - f.z) < 2.7).length + (f.h && f.st !== 'run' ? 1.5 : 0) + (k === 2 && f.rk ? 2 : 0) + (k === 2 && f.rkt ? 3 : 0) - (f.st === 'run' ? 1 : 0) - D(f) * .004; return U.map(f => [v(f), f]).sort((a, b) => b[0] - a[0])[0]?.[1] || null; }
  // 現在換哪一種最有用：[武器, 為什麼]。按鈕的提示和測試用的玩家都看這個
  sug() {
    const U = this.up.filter(f => !f.rf && f.st !== 'mel' && f.r < 3), am = this.am; if (!U.length || this.ph !== 'play') return null; const D = f => hyp(f.x - this.px, f.z - this.pz), G = f => U.filter(o => hyp(o.x - f.x, o.z - f.z) < 2.7).length, rk = U.find(f => f.rkt), big = U.map(f => [G(f), f]).sort((a, b) => b[0] - a[0])[0], hr = U.find(f => f.rk && f.h && f.st !== 'run'), hide = U.filter(f => f.h && f.st !== 'run'), best = A => A.map(f => [G(f), f]).sort((a, b) => b[0] - a[0] || D(a[1]) - D(b[1]))[0];
    if (am[2] > 0 && rk) return [2, '火箭兵，換火箭打他', rk]; if (am[2] > 0 && big[0] > 2) return [2, `${big[0]} 人擠在一起，換火箭`, big[1]]; if (am[2] > 0 && hr) return [2, '火箭兵躲在後面，換火箭', hr];
    const g = am[1] > 0 && !this.S.up && best(hide.filter(f => D(f) < NFAR - 1 && D(f) > 9)); if (g) return [1, g[0] > 1 ? `${g[0]} 人躲在後面，丟手榴彈` : '躲在後面，丟手榴彈', g[1]];
    const sn = am[4] > 0 && U.find(f => f.w === 4 && f.st !== 'run' && this.shown(f) > .5); if (sn) return [4, '狙擊手，換狙擊槍打他', sn];
    const far = am[4] > 0 && U.filter(f => D(f) > (this.S.roof ? 45 : 32) && this.shown(f) > .5)[0]; if (far) return [4, '距離遠，換狙擊槍', far]; if (am[3] > 0 && U.filter(f => this.shown(f) > .4).length > 3) return [3, '敵兵成群，換機槍', U[0]]; return null;
  }
  boatAt() { let b = null, m = .09; for (const o of this.boats) if (o.st === 'in') { const [a, , d] = this.dir(o.x, .4, o.z), e = Math.abs(a - this.yaw); if (d < 110 && e < m) { m = e; b = o; } } return b; }
  kill(f, by) { if (this.vw) return; if (by !== 'mate') this.A.kl++; f.st = 'down'; f.t = 0; this.left--; this.kills++; this.k0++; this.say({ t: 'kill', id: f.id, by }); }
  // I：yaw pit 瞄準、fire 開火、duck 躲、jav 拿標槍、drag 拖隊友
  // 每位玩家先動，再換敵兵、火箭彈和電腦隊友
  step(dt, I) { if (this.ph !== 'play') return; if (this.duo) return this.step2(dt, I); this.t += dt; for (const a of this.P) if (this.up1(a)) { this.A = a; this.act(dt, Array.isArray(I) ? I[a.i] : I); } this.world(dt); this.A = this.P[this.me]; }
  act(dt, I) {
    const L = this.L, R = this.rnd, mine = f => f.tg === 'me' && (f.a || 0) === this.A.i, F = this.fell; this.inv -= dt; this.yaw = I.yaw; this.pit = I.pit; const dragging = this.dg = I.drag && !!F && F !== this.A; this.duck = clamp(this.duck + (I.duck ? 7 : -5) * dt, 0, 1); this.lie = clamp(this.lie + (I.prone && !this.near() ? 5 : -3) * dt, 0, 1); this.pe -= dt; this.roc -= dt;
    const lose1 = (t, r, k) => { if (!this.vw) for (const f of this.foes) if (mine(f) && (f.st === 'aim' || f.st === 'fire') && !k(f)) { f.st = 'cov'; f.t = t + R() * r; } };
    if (this.ro > 0 && (this.ro -= dt) <= 0) lose1(.5, .8, f => f.rkt); if (this.mv || this.fw) { this.lie = 0; this.ox = 0; }
    if (this.mv) { const e = this.mv.x - this.px, v = (this.S.cd ? 3.2 : 1.4) * dt; this.duck = 0; if (Math.abs(e) <= v) { this.px = this.mv.x; this.p = this.mv; this.mv = null; lose1(.7, 1, () => 0); } else this.px += Math.sign(e) * v; } else if (this.fw) { this.duck = 0; const z = -this.leg * this.tier; this.pz = Math.max(z, this.pz - 3.1 * dt); if (this.pz <= z) { this.fw = 0; lose1(.8, 1, f => f.rkt || f.st === 'fire'); this.say({ t: 'there', n: this.tier }); } } else this.stay += dt;
    const flat = this.flat = this.lie > .6, hid = this.hid = flat || this.duck > .6, tap = I.fire && !this.was, close = this.near(); this.was = I.fire; this.sw -= dt; if (close && tap && this.sw <= 0) { this.sw = .55; this.mel++; this.kill(close, 'mel'); this.say({ t: 'mel', id: close.id }); } this.nt = close?.st === 'mel' ? (this.nt || 0) + dt : 0; if (!this.vw && this.nt >= BAY[this.lv][0] && this.sw <= 0) { if (R() < BAY[this.lv][1]) { this.sw = .7; this.say({ t: 'par', id: close.id }); } else { this.sw = .55; this.nt = 0; this.mel++; this.kill(close, 'mel'); this.say({ t: 'mel', id: close.id, au: 1 }); } } this.w = I.jav && this.jav > 0 ? 'jav' : 'gun'; this.cd -= dt; this.heat = Math.max(0, this.heat - dt * 1.1);
    { let q = I.wp | 0; if (q && (this.w === 'jav' || !(this.am[q] > 0))) q = 0; if (q !== (this.wp || 0)) { this.wp = q; this.cd = Math.max(this.cd, .35); this.tq = 0; } this.tq = tap && !close ? .5 : (this.tq || 0) - dt; } const w = this.wp, free = !close && !this.mv && !this.fw && this.ro <= 0 && !dragging && this.cd <= 0;
    if (this.rl > 0) { this.rl -= dt; if (this.rl <= 0) { this.mag = MAG; this.say({ t: 'ready' }); } } else if (this.mag <= 0 || hid && this.mag < 18 && !I.fire || I.load && this.mag < MAG) { this.rl = RELOAD[this.lv] ?? 2.2; this.say({ t: 'reload' }); }
    if (hid) this.hp = Math.min(100, this.hp + (this.pe > 0 ? 0 : flat ? 14 : 9) * dt);
    if (this.w === 'jav') { const b = this.boatAt(); this.lock = b && !hid ? Math.min(1, this.lock + dt / .9) : Math.max(0, this.lock - dt * 2); if (I.fire && this.lock >= 1 && b && this.cd <= 0 && !this.vw) { this.jav--; this.cd = 1.6; this.lock = 0; b.st = 'sunk'; const G = this.foes.filter(f => f.b === b.id); this.say({ t: 'jav', x: b.x, z: b.z, n: G.length }); for (const f of G) this.kill(f, 'jav'); } }
    else if (w === 1 || w === 2) { if (this.tq > 0 && free) this.toss(I); }
    else if (I.fire && free && (w || this.rl <= 0 && this.mag > 0)) { this.cd = w === 4 ? 1.5 : w === 3 ? .085 : ROF; if (w) { this.am[w]--; this.amT = this.t; } else this.mag--; if (hid) this.pe = .45; const [f, p] = this.best1(I); this.heat = Math.min(1, this.heat + (w === 4 ? 0 : w === 3 ? .04 : .075)); let hit = 0; /* 機槍掃過去，旁邊正要開火的敵兵會縮回掩體 */ if (w === 3 && f && p > .08 && !this.vw) for (const o of this.up) if (!o.rf && !o.rkt && (o.st === 'aim' || o.st === 'fire') && hyp(o.x - f.x, o.z - f.z) < 4 && R() < (o === f ? .03 : .08)) { o.st = 'cov'; o.t = 1.5 + R() * 1.2; } if (f && R() < p) { hit = 1; if (!this.vw) { if (w === 4) f.hp = 0; else f.hp--; if (f.hp <= 0) this.kill(f, w === 4 ? 'snp' : 'me'); else { if (f.st !== 'mel' && !(f.hs > 0)) f.hs = STUN; f.dv = 0; this.say({ t: 'ouch', id: f.id, n: f.hp }); } } } else if (f && p > .15) this.dodge(f); this.say({ t: 'shot', hit, id: f?.id, ...(w && { w }) }); }
  }
  world(dt) {
    const L = this.duo ? this.LD : this.L, R = this.rnd, dragging = this.P.some(a => this.up1(a) && a.dg);
    // 小艇靠岸，人才下得來
    for (const b of this.boats) if (b.st === 'in') { b.z += 5.2 * L.go * dt; if (b.z >= b.z1) { b.st = 'land'; this.foes.filter(f => f.b === b.id && f.st === 'off').forEach((f, i) => { f.t = i * .7; }); this.say({ t: 'land', id: b.id }); } }
    const hot = this.foes.filter(f => f.st === 'aim' || f.st === 'fire').length, max = (this.S.narrow ? 5 : 7) + this.nx; /* 朋友越多，敵兵同時上來的也越多 */ let n = hot;
    for (const f of this.foes) {
      // 從樓梯口上來，沿著女兒牆衝向一名玩家；同時最多兩人
      if (f.st === 'in') { f.up -= dt; const i = f.up <= 0 && this.foes.filter(q => q.rf && q.st !== 'down').length < 2 ? this.pick() : -1; if (i >= 0) { Object.assign(f, { st: 'run', r: 3, a: i, rf: R() < .5 ? -1 : 1, rx: 6, h: 0, pr: 0, dv: 0, t: 9 }); this.say({ t: 'stair', id: f.id, a: i }); } continue; }
      if (f.rf && (f.a === undefined || !this.up1(this.P[f.a])) && f.st !== 'down') { f.st = 'in'; f.rf = 0; f.up = 2; continue; } if (f.st === 'down') { f.t += dt; continue; } if (f.a === undefined || !this.up1(this.P[f.a])) { const i = this.pick(); if (i >= 0) f.a = i; if (f.tg === 'me' && (f.st === 'aim' || f.st === 'fire')) { f.st = 'cov'; f.rkt = 0; f.t = .8; } if (i < 0 && (f.st === 'mel' || f.r > 2 && !this.S.roof)) { f.st = 'cov'; f.r = 2; f.h = 0; f.t = 2; f.tx = f.x; f.tz = f.z; } } this.A = this.P[f.a || 0];
      if (f.st === 'down') { f.t += dt; continue; } if (f.hs > 0) { if ((f.hs -= dt) <= 0 && (f.st === 'aim' || f.st === 'fire')) { f.st = 'cov'; f.rkt = f.gr = 0; f.t = 1 + R(); } continue; } if (f.dv > 0) { f.dv -= dt; const m = f.dd * 2.6 * dt; f.x += m; if (f.st !== 'run') { f.tx += m; if (f.dv <= 0) { f.pr = 1; f.st = 'cov'; f.t = .5 + R(); } } continue; } f.t -= dt;
      if (f.st === 'off') { if (f.t <= 0 && this.up.length < max) this.next(f); continue; }
      if (f.st === 'run') { f.pr = 0; if (f.rf) { f.rx -= 2.7 * L.go ** .5 * dt; f.x = this.px + f.rf * f.rx; f.z = this.pz - 4.2; if (f.rx <= .95) { f.st = 'mel'; f.t = L.ml; this.br++; this.say({ t: 'breach', id: f.id }); } continue; } if (f.r > 2 && !this.S.roof) { f.tx = this.px + .25; f.tz = this.pz - 5.9; } const dx = f.tx - f.x, dz = f.tz - f.z, d = hyp(dx, dz), v = 3.6 * (this.S.fast || 1) * L.go * (f.r > 2 ? 1.25 : 1) * dt; if (d <= v) { f.x = f.tx; f.z = f.tz; if (f.r > 2 && this.S.roof) { f.st = 'in'; f.up = CLIMB; this.say({ t: 'inside' }); continue; } if (f.r > 2) { f.st = 'mel'; f.t = L.ml; this.br++; this.say({ t: 'breach', id: f.id }); continue; } f.st = 'cov'; f.t = (.5 + R() * 1.6) * L.pz; } else { f.x += dx / d * v; f.z += dz / d * v; } continue; }
      if (f.st === 'mel') { if (f.rf) f.x = this.px + f.rf * f.rx; else f.x += clamp(this.px + .25 - f.x, -3 * dt, 3 * dt); if (f.t <= 0) { f.t = L.ml + .45; this.hp -= 32; this.say({ t: 'struck', id: f.id }); if (this.hp <= 0) { this.fall('hit'); return; } } continue; }
      if (f.st === 'cov' && f.t <= 0) { f.gr = 0; if (f.w === 4 && this.left > 3) { /* 狙擊手留在後面，慢慢瞄 */ if (this.snT <= 0 && n < L.sh) { n++; const q = SNP[this.lv]; f.st = 'aim'; f.rkt = 0; f.t = q[0] * (.9 + R() * .25); this.snT = f.t + q[2]; f.tg = this.tgt(f, .8); this.say({ t: 'aim', id: f.id, me: f.tg === 'me', w: 4 }); } else f.t = .6 + R(); } else if (f.sh && !this.S.roof && R() < .25) { f.sh = 0; f.r--; this.next(f); } else if (R() < (this.atk ? .08 : this.C.foe ? RED[1] : .3) * L.go || !this.atk && !this.C.foe && f.r === 0 && R() < .35) this.next(f); else if (this.C.foe && !this.S.up && f.r < 3 && R() < RED[2] && this.shift(f)) { /* 守的人在附近換掩體 */ } else if (f.rk && this.rkT <= 0) { f.rkt = 1; f.st = 'aim'; f.t = L.rk[2]; f.tg = this.tgt(f, .8); this.rkT = L.rk[1] + L.rk[2]; this.say({ t: 'rkaim', id: f.id, me: f.tg === 'me' }); } else if (f.w === 1 && this.ndT <= 0 && hyp(f.x - this.px, f.z - this.pz) < NFAR + 6) { f.gr = 1; f.rkt = 0; f.st = 'aim'; f.t = .9; f.tg = this.tgt(f, .8); this.ndT = L.rk[1] * .75 + 1; } else if (n < L.sh) { n++; f.st = 'aim'; f.rkt = 0; f.t = L.aim * (.8 + R() * .5) * (f.w === 3 ? 1.35 : 1); f.tg = this.tgt(f, .86); this.say({ t: 'aim', id: f.id, me: f.tg === 'me' }); } else f.t = (.4 + R() * .8) * L.pz; }
      else if (f.st === 'aim' && f.t <= 0 && f.rkt) { f.rkt = 0; f.st = 'cov'; f.t = 2.5 + R() * 2; const d = hyp(f.x - this.px, f.z - this.pz); this.rks.push({ id: f.id, x: f.x, y: this.chest(f) + .3, z: f.z, t: 0, T: .45 + d / 42, me: f.tg === 'me', a: this.A.i }); this.say({ t: 'rkgo', id: f.id }); }
      else if (f.st === 'aim' && f.t <= 0 && f.gr) { f.gr = 0; f.st = 'cov'; f.t = 2.5 + R() * 2; const d = hyp(f.x - this.px, f.z - this.pz), T = .75 + d / 38, me = f.tg === 'me'; this.nds.push({ id: this.nid = (this.nid || 0) + 1, f: f.id, x0: f.x, y0: this.chest(f) + .4, z0: f.z, x: this.px + (me ? (R() - .5) * .9 : (R() < .5 ? -1 : 1) * 2.8), z: this.pz - (me ? 5.2 : 7.8), t: 0, T, u: T + FUSE[this.lv], me, a: this.A.i, rc: this.rc }); this.say({ t: 'ndgo', id: f.id, me }); }
      else if (f.st === 'aim' && f.t <= 0 && f.w === 4) { f.st = 'cov'; f.t = 3 + R() * 2; const d = hyp(f.x - this.px, f.z - this.pz); if (f.tg === 'me') this.shoot(f, d, R() < .92, SNP[this.lv][1]); else { this.say({ t: 'in', id: f.id, h: 0, m: 1, w: 4 }); if (this.dnt <= 0 && R() < .35) { const m = this.okm[0]; if (m && this.mdn(m)) return; } } }
      else if (f.st === 'aim' && f.t <= 0) { f.st = 'fire'; f.t = f.w === 3 ? 2.5 : 1.4; f.s = 0; }
      else if (f.st === 'fire') { f.s -= dt; if (f.s <= 0) { const mg = f.w === 3; f.s = mg ? .1 : .16; const d = hyp(f.x, f.z - this.pz), ok = R() < L.eh * (mg ? .5 : 1) * [1, 1.3, 1.7][this.tier] * (this.S.eh || 1) * clamp(1.25 - d / 90, .6, 1.15) * this.p.ev * (this.mv || this.fw ? .85 : 1 + clamp((this.stay - 10) / 20, 0, .4)) * (this.dg ? .6 : 1); if (f.tg === 'me') this.shoot(f, d, ok, L.dm * (.8 + R() * .4) * (mg ? .8 : 1)); else { this.say({ t: 'in', id: f.id, h: 0, m: 1, w: f.w }); { const q = this.okm[f.id % Math.max(1, this.okm.length)]; if (q) q.dk = 1.3; } if (this.dnt <= 0 && R() < L.dn * .4) { const m = this.okm[0]; if (m && this.mdn(m)) return; } } } if (f.t <= 0) { f.st = 'cov'; f.t = (.8 + R() * 1.4) * L.pz; f.sh = 1; } }
    }
    if (this.C.evac) { this.safe = Math.min(1, this.safe + dt / this.C.evac * (hot > 2 ? .75 : 1.15)); if (this.safe >= 1) return this.win(); }
    // 我軍丟出去的手榴彈、打出去的火箭
    for (const q of this.thr) { q.t += dt; if (q.k === 1 && !q.ld && q.t >= q.T) { q.ld = 1; this.A = this.P[q.a || 0]; this.say({ t: 'bounce', x: q.x, z: q.z }); for (const f of this.up) if (!f.rf && f.st !== 'mel' && f.r < 3 && hyp(f.x - q.x, f.z - q.z) < 4.4 && R() < .5) this.flee(f, q); } if (q.t >= q.u) { q.done = 1; this.boom(q); } } if (this.thr.some(q => q.done)) this.thr = this.thr.filter(q => !q.done);
    // 敵兵的子彈：飛到才算。躲在掩體後面被掩體擋下；露出來先由抗彈板擋
    this.snT -= dt; this.ndT -= dt; for (const q of this.bul) if ((q.t += dt) >= q.T) { q.done = 1; this.A = this.P[q.a]; if (!this.up1(this.A)) continue; const op = this.open, hit = q.ok && this.inv <= 0 && R() < op; if (!hit) { this.say({ t: 'by', id: q.id, k: op < .5 && this.hid ? 1 : 0, w: q.w }); continue; } const p = this.arm > 0 ? 1 : 0; if (p) this.arm--; this.hp -= q.dm * (p ? .5 : 1); this.say({ t: 'hurt', id: q.id, p, w: q.w }); if (this.hp <= 0) { this.bul = []; this.fall('hit'); return; } } if (this.bul.some(q => q.done)) this.bul = this.bul.filter(q => !q.done);
    // 敵兵的手榴彈：掩體擋不住，滾開或跑開才躲得掉；趴著傷得輕
    for (const q of this.nds) { q.t += dt; if (!q.ld && q.t >= q.T) { q.ld = 1; this.A = this.P[q.a]; this.say({ t: 'ndld', id: q.id, me: q.me }); } if (q.t < q.u) continue; q.done = 1; this.A = this.P[q.a]; if (q.me && !this.up1(this.A)) continue; const away = this.rc !== q.rc || this.ro > 0 || this.mv || this.fw, hurt = !q.me ? 0 : away ? 0 : (this.flat ? .45 : 1) * L.rk[3] * 1.1; this.say({ t: 'ndhit', id: q.id, me: q.me, h: hurt > 1, x: q.x, z: q.z }); if (q.me) { if (this.inv <= 0) this.hp -= hurt; if (this.hp <= 0) { this.nds = []; this.fall('nd'); return; } } else if (this.dnt <= 0 && R() < .3 && this.okm.length) { const m = this.okm[Math.floor(R() * this.okm.length)]; if (this.mdn(m)) return; } } if (this.nds.some(q => q.done)) this.nds = this.nds.filter(q => !q.done);
    // 火箭彈：看得到它飛過來，躲好只會震一下
    this.rkT -= dt; for (const q of this.rks) if ((q.t += dt) >= q.T) { q.done = 1; this.A = this.P[q.a || 0]; if (q.me && !this.up1(this.A)) continue; const flat = this.flat, hid = this.hid, mv = this.mv || this.fw, hurt = !q.me ? 0 : flat ? 3 : hid ? 14 : this.ro > 0 ? 6 : mv && R() < .6 ? 6 : L.rk[3]; this.say({ t: 'rkhit', me: q.me, h: hurt > 14 }); if (q.me) { if (this.inv <= 0) this.hp -= hurt; this.stay = Math.max(this.stay, 15); if (this.hp <= 0) { this.rks = this.rks.filter(o => !o.done); this.fall('rk'); return; } } else if (this.dnt <= 0 && R() < .3 && this.okm.length) { const m = this.okm[Math.floor(R() * this.okm.length)]; if (this.mdn(m)) return; } } this.rks = this.rks.filter(q => !q.done);
    // 救人：有人按住「拖回來」，或電腦隊友看沒人去，就自己過去。倒下的玩家救回來就能再站起來
    const lf = m => m.st ? m.t : m.dn, F = this.fell; { const hp = !!F && !dragging && lf(F) < (F.st ? BLEED - 6 : DOWN - 3) && this.okm.length > 0; if (hp !== !!this.help) { this.help = hp ? this.okm[0].id + 1 : 0; if (hp) this.say({ t: 'help' }); } }
    this.dnt -= dt; if (F && (dragging || this.help)) { this.drag += dt / DRAG * (dragging ? 1 : .32); if (this.drag >= 1) { this.drag = 0; this.saved++; if (F.st) { F.st = 'safe'; this.say({ t: 'saved', id: F.id }); } else { Object.assign(F, { dn: 0, hp: 60, inv: 2.5, duck: 1, mag: MAG, rl: 0, heat: 0 }); this.say({ t: 'pup', a: F.i }); } } } else this.drag = Math.max(0, this.drag - dt);
    for (const m of this.mates) if (m.st === 'down' && (m.t -= dt) <= 0) { m.st = 'lost'; this.lost++; if (m === F) this.drag = 0; this.say({ t: 'mlost', id: m.id }); }
    for (const a of this.P) if (a.on && a.dn > 0 && this.inl(a) && (a.dn -= dt) <= 0) { a.dn = 0; this.lost++; if (a === F) this.drag = 0; if (this.take(a)) this.say({ t: 'swap', a: a.i }); else { a.out = 1; this.say({ t: 'out', a: a.i }); } }
    // 隊友：自己換位置、互相掩護。先打衝過來的，再打扛火箭筒的；沒打中也能把對方壓回掩體
    const front = -Math.max(0, ...this.liv.map(a => a.fw ? 0 : a.tier)); for (const m of this.okm) {
      if ((m.gt -= dt) <= 0) { m.gt = 4 + R() * 7; if (m.tr < -front && this.help !== m.id + 1 && !(m.dk > 0) && R() < .75) m.tr++; } { const z = -(this.leg || 0) * m.tr; m.run = m.z > z + .02; if (m.run) { m.z = Math.max(z, m.z - 3.4 * dt); continue; } }
      if (m.x !== m.tx) { const e = m.tx - m.x, v = 2.6 * dt; m.x = Math.abs(e) <= v ? m.tx : m.x + Math.sign(e) * v; continue; } if ((m.mt -= dt) <= 0) { m.mt = 6 + R() * 6; if (this.help !== m.id + 1) m.tx = (R() - .5) * .8; } if (this.help === m.id + 1) continue;
      if (m.dk > 0) { m.dk -= dt; continue; } m.c = (m.c ?? 2 + R() * 3) - dt; if (m.c <= 0) this.mfire(m, L);
    }
    if (this.kills >= this.goal || !this.alive) { if (this.C.evac) this.safe = 1; this.win(); }
  }
  // 隊友開火：機槍掃得密、壓得住人；狙擊慢、準，先打火箭兵和對方的狙擊手；帶火箭、手榴彈的每條街用一兩發，打躲著的和擠在一起的
  mfire(m, L) {
    const R = this.rnd, w = m.w ??= ROLE[m.id % 5], U = this.up.filter(f => f.st !== 'cov'); this.A = this.liv[0] || this.A; m.c = w === 3 ? 1 + R() * .9 : w === 4 ? 3.3 + R() * 1.6 : 1.8 + R() * 1.6;
    if ((w === 1 || w === 2) && m.n > 0 && this.t > this.mgT && !this.nds.length) { const f = this.aimF(w), G = f ? this.hitN(f.x, f.z, w) : 0; if (f && (G > 1 || f.h || f.rk || f.w > 2) && R() < .5) { m.n--; this.mgT = this.t + 14; m.c = 2.5; const o = R() < .55 ? 0 : 3.2 + R() * 1.5, d = hyp(f.x - this.px, f.z - this.pz), T = w === 1 ? .6 + d / 40 : .1 + d / 95; this.thr.push({ id: this.tid = (this.tid || 0) + 1, k: w, x: f.x + (R() < .5 ? -o : o), z: f.z, t: 0, T, u: w === 1 ? T + .8 : T, a: this.A.i, m: m.id }); this.say({ t: 'mtoss', id: m.id, k: w }); return; } }
    const f = U.find(f => f.rf) || U.find(f => f.r > 2) || U.find(f => f.rkt) || w === 4 && U.find(f => f.w === 4 && f.st === 'aim') || U[Math.floor(R() * U.length)]; if (!f) return; const h = R() < L.mk * (w === 3 ? .55 : w === 4 ? 1.75 : 1) * (1 + m.tr * .15) * (f.rf ? 3 : f.r > 2 || this.liv.some(a => a.fw) ? 1.6 : 1), hot = q => (q.st === 'aim' || q.st === 'fire') && !q.rkt && !q.gr; this.say({ t: 'mshot', id: m.id, f: f.id, h, w: w > 2 ? w : 0 }); if (h) { this.mk = (this.mk || 0) + 1; this.kill(f, 'mate'); } else for (const q of w === 3 ? this.up.filter(q => hyp(q.x - f.x, q.z - f.z) < 3) : [f]) if (hot(q) && R() < (w === 3 ? .1 : .08)) { q.st = 'cov'; q.t = 1 + R(); }
  }
  // 敵兵朝你開槍：子彈飛 T 秒才到，這段時間躲好、趴下或滾開都來得及
  shoot(f, d, ok, dm) { dm = Math.min(dm, 80); const T = Math.min(.34, .07 + d / 240); this.bul.push({ id: f.id, a: this.A.i, t: 0, T, ok, dm, w: f.w }); this.say({ t: 'in', id: f.id, T, w: f.w }); }
  // 往前一排找空的掩體；第四排就是我軍防線
  shift(f) { const S = this.S, T = S.cov[f.r].map(c => [...gp(S, c[0], c[1], c[3]), c[2]]).filter(c => c[1] < this.fz - 10.6 && hyp(c[0] - f.x, c[1] - f.z) > 1.2 && hyp(c[0] - f.x, c[1] - f.z) < 9 && !this.foes.some(o => o !== f && o.st !== 'down' && o.st !== 'off' && hyp(o.tx - c[0], o.tz - c[1]) < .6)), c = T[Math.floor(this.rnd() * T.length)]; if (!c) return false; Object.assign(f, { tx: c[0], tz: c[1] - (c[2] ? .5 : 0), h: c[2] || 0, st: 'run', t: 9 }); return true; }
  next(f) { const S = this.S; if (S.up) return this.hop(f); f.r++; while (f.r > 0 && f.r < 3 && !S.cov[f.r].some(c => gp(S, c[0], c[1], c[3])[1] < this.fz - 10.6)) f.r++; if (f.r > 2 && S.roof) { [f.tx, f.tz] = gp(S, ...S.enter[f.x < 0 ? 0 : 1]); f.h = 0; } else if (f.r > 2) { const L = this.liv; if (L.length > 1) f.a = L.sort((a, b) => a.pz - b.pz || a.px - b.px)[Math.floor(this.rnd() * L.length)].i; this.A = this.P[f.a || 0]; f.tx = clamp(f.x * .5, -2.4, 2.4); f.tz = this.pz - 5.9; } else { const T = S.cov[f.r].map(c => [...gp(S, c[0], c[1], c[3]), c[2]]).filter(c => (S.roof || c[1] < this.fz - 10.6) && !this.foes.some(o => o !== f && o.st !== 'down' && o.st !== 'off' && hyp(o.tx - c[0], o.tz - c[1]) < .6)), c = T[Math.floor(this.rnd() * T.length)] || gp(S, 800 + this.rnd() * 400, S.cov[f.r][0][1], S.cov[f.r][0][3]); f.tx = c[0]; f.tz = c[1] - (c[2] ? .5 : 0); f.h = c[2] || 0; } f.st = 'run'; f.t = 9; }
  win() { if (this.duo && this.kills < this.goal) return; this.ph = 'done'; const run = this.alive + this.far('foes').filter(f => f.st !== 'down' && f.st !== 'in').length; if (this.atk) this.took = (this.took || 0) + 1; this.atk = 0; this.over = { win: true, run }; this.hist.push([this.k, 1]); this.say({ t: 'win', run }); }
  // 隊友倒下：算我軍一人，到上限就失守
  mdn(m) { m.st = 'down'; m.t = BLEED; this.dnt = this.L.gap * (this.duo ? DUO[this.lv].dg : 1); this.drag = 0; this.downs++; this.sd++; this.say({ t: 'mdown', id: m.id }); if (this.downs >= this.lim) { this.lose('men'); return true; } if (this.co && !this.duo && this.sd > 1 && this.i < this.C.line.length - 1) { this.lose('hit'); return true; } return false; }
  // 瞄準玩家還是隊友；有好幾位玩家就挑一位
  tgt(f, k) { const me = this.liv.length && (this.rnd() < k || !this.okm.length); if (me) { f.a = this.pick(); this.A = this.P[f.a]; } return me ? 'me' : 'mate'; }
  get farl() { let b = -1, n = 0; if (this.duo) this.lan?.forEach((o, j) => { const c = j === this.ln ? 0 : o.mates.filter(m => m.st === 'ok').length; if (c > n) { n = c; b = j; } }); return b; } get farm() { return this.lan?.[this.farl]?.mates.filter(m => m.st === 'ok').at(-1); }
  // 接手一名電腦隊友；這邊沒人了就接手另一個路口的
  take(a) { const o = this.okm.at(-1), l = this.farl, m = o || this.farm; if (!m) return false; m.st = 'you'; Object.assign(a, { out: 0, dn: 0, hp: 100, inv: 2.5, mag: MAG, arm: this.pl, rl: 0, heat: 0, mv: null, fw: 0, stay: 0, duck: 0, lie: 0 }); if (!o) { this.put2(a, l); return true; } if (this.leg) a.pz = -this.leg * (a.tier || 0) * (this.S?.roof ? 0 : 1); return true; }
  // 連線：玩家倒下先躺著等人來救，時間到才接手隊友；同一條街倒下兩人就退到下一條
  fallco(why) { const A = this.A; this.downs++; this.sd++; this.hp = 0; if (this.downs >= this.lim) return this.lose('men'); if (!this.duo && this.sd > 1 && this.i < this.C.line.length - 1) return this.lose(why); Object.assign(A, { dn: DOWN, mv: null, fw: 0, ro: 0, dg: 0 }); if (A.tier) A.pz = -this.leg * A.tier; for (const f of this.foes) if (f.a === A.i) { if (f.st === 'aim' || f.st === 'fire') { f.st = 'cov'; f.rkt = 0; f.t = 1 + this.rnd(); } } this.say({ t: 'pdown', why }); }
  // 你倒下：算我軍一人。還有人就由隊友接手；前面的街守不住，退到下一條，最後一條就原地接手
  fall(why) {
    if (this.vw) return; if (this.co) return this.fallco(why); this.downs++; this.hp = 0; const o = this.okm.at(-1), l = this.farl, m = o || this.farm; if (this.downs >= this.lim || !m) { this.lost++; return this.lose('men'); } if (this.okm.length > 1 || this.duo) this.saved++; else this.lost++; m.st = 'you'; if (!this.duo && this.i < this.C.line.length - 1) return this.lose(why); if (!o) this.put2(this.A, l);
    this.hp = 100; this.inv = 2.5; this.mag = MAG; this.arm = this.pl; this.rl = 0; this.heat = 0; this.mv = null; this.fw = 0; this.stay = 0; if (o) this.pz = -this.leg * this.tier * (this.S.roof ? 0 : 1); for (const f of this.foes) if (f.tg === 'me' && (f.st === 'aim' || f.st === 'fire')) { f.st = 'cov'; f.t = 1 + this.rnd(); } else if (f.rf && f.st !== 'down') { f.st = 'in'; f.rf = 0; f.up = 4; } else if (f.st === 'mel' || f.st === 'run' && f.r > 2) { f.r = 0; this.next(f); } this.say({ t: 'swap', why });
  }
  // 這條街守不住：退到下一關；沒有下一關，或我軍倒下的人到上限，就是失守
  // 跑到相通的另一條街：體力、子彈、敵兵人數都照舊，敵兵會追過來
  canCross(k) { if (this.duo) return this.ph === 'play' && this.up1(this.A) && k !== this.k && this.opts.includes(k) && this.t > 1.5 && !this.mv && !this.fw && !this.ro && !this.near(); return this.ph === 'play' && !this.co && !this.vw && !!this.opts.includes(k) && this.t > 5 && !this.mv && !this.fw && !this.ro && !this.near() && !this.fell; }
  cross(k) { if (!this.canCross(k)) return false; if (this.duo) { Object.assign(this.A, { xt: XT, to: this.roads.indexOf(k), dg: 0, duck: 0, lie: 0 }); this.say({ t: 'go2' }); return true; } const { hp, mag, w } = this, a = this.atk, Q = this.S.roof && ST[k].roof ? this.foes.filter(f => f.st === 'in' || f.rf && f.st !== 'down').map(f => f.rf ? 2 : f.up) : []; const A = this.A, had = A.sup?.has(k), { am, arm } = A; this.nog = 1; this.xs = 1; this.begin(k, 0); this.xs = 0; this.foes.slice(this.foes.length - Q.length).forEach((f, i) => { f.st = 'in'; f.up = Math.max(1.5, Q[i]); }); Object.assign(this.A, { hp, w, ...(had && { mag, am, arm }) }); this.atk = a; return true; }
  lose(why) {
    // 前一關失守、敵兵要分三路了：後面又跟上一批
    this.mor = 0; if (!this.duo && !this.atk && this.C.duo && this.i + 1 === this.C.duo && this.downs < this.lim) { const m = Math.min(this.kills, { easy: 3, mid: 4, hard: 6 }[this.lv]); this.left += m; this.n0 += m; this.goal += Math.round(m * .8); this.mor = m; }
    if (this.duo && this.downs < this.lim) { this.fold(); const m = DUO[this.lv].more; this.left += m; this.n0 += m; this.goal += Math.round(m * .8); this.mor = m; } this.nog = 0; this.a0 = this.atk; this.atk = 0; this.won = null; this.hist.push([this.k, 0]); for (const a of this.P) if (a.on && a.dn > 0) { a.dn = 0; if (why !== 'men') this.saved++; else this.lost++; } for (const m of [...this.mates, ...this.far('mates')]) if (m.st === 'down') { if (why !== 'men') { m.st = 'safe'; this.saved++; } else { m.st = 'lost'; this.lost++; } } this.i++; this.say({ t: 'lose', why }); if (this.i >= this.C.line.length || this.downs >= this.lim) { this.ph = 'done'; this.over = { win: false, why, near: this.part >= .6 ? 1 : 0 }; } else { this.ph = 'pick'; } }
  // 離守住還差多少：打倒的人數，國際通也看民眾進屋
  get part() { return Math.max(this.kills / this.goal, this.C.evac ? this.safe || 0 : 0); }
  // 重整再打：每場一次。預備隊補上，我軍回到 6 人；已經打倒的敵兵不會回來，從失守的那一關接著打
  get canRe() { return this.ph === 'done' && !this.co && !this.re && !!this.over && !this.over.win; }
  regroup() { if (!this.canRe) return false; this.re = 1; this.fold(); this.i--; this.hist.pop(); this.atk = this.a0 || 0; this.d0 = (this.d0 || 0) + this.downs; this.downs = 0; this.over = null; this.ph = 'pick'; for (const m of this.mates) Object.assign(m, { st: 'ok', dk: 0 }); return true; }
  back() { if (!this.duo && this.ph === 'play' && this.i < this.C.line.length - 1) this.lose('back'); }
  // 3D 街這一關：帶多少人進去。還有下一關時，我軍剩最後一人可以倒就先退，不會在同一條街打到輸
  w3in(k = this.opts[0]) { const s = this.spare; this.k = k; this.ph = 'w3'; return { n: this.left, goal: Math.min(this.left, this.togo), lim: s > 2 && this.i < this.C.line.length - 1 ? s - 1 : s, team: TEAM - this.downs }; }
  // 出來怎麼算：打倒、倒下的人數接回來。守住就結束，守不住退到下一關
  w3out(r) {
    this.kills += r.kills; this.mk = (this.mk || 0) + r.mk; this.P[0].kl += r.kills - r.mk; this.left = Math.max(0, this.left - r.kills); this.downs += r.downs; for (let i = 0; i < r.downs; i++) { const m = this.okm.at(-1); if (i < r.me) { this.saved++; if (m) m.st = 'you'; } else { this.lost++; if (m) m.st = 'lost'; } }
    this.ph = 'play'; if (!r.win) return this.lose('men'); this.ph = 'done'; if (this.atk) this.took = (this.took || 0) + 1; this.atk = 0; this.over = { win: true, run: this.left }; this.hist.push([this.k, 1]);
  }
}
for (const k of ACT) Object.defineProperty(StreetSim.prototype, k, { get() { return this.A[k]; }, set(v) { this.A[k] = v; } });
