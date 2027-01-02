// 一個房間：座位、設定、戰況都在這裡算。不碰網路，send(玩家, 訊息) 由外面給，方便測試
import { CoopSim, CoopView, ROLES, RK } from './coop-sim.js';
import { FieldSim, tankPool } from './field-sim.js';
import { pack } from './field-net.js';
import { JointSim, POSTS, TRI_POST } from './joint.js';
import { Tri, T3, campOf, PLAN } from './tri.js';
import { StreetCo } from './street-co.js';
import { VER, PLACES, LANDW, BATTLE, JMAP, ROUNDS, FAR, chOf, MANY, EASE, grow, more, fieldCfg, isVs, seatsOf, free, sideOf, T8, mission, isLv, isTown, TOWNS, nextTown, NATS, PLAYS, MAPS, seatOk, hostOk, natM, storyTank, jetsOf, blueOf, JETS, JETU } from './rules.js';
const ORDER = { coop: ['msl', 'gun', 'cmd'], tank: ['b1', 'r1', 'b2', 'r2', 'b3', 'r3'], all: ['b1', 'r1', 'b2', 'r2', 'b3', 'r3', 'b4', 'r4', 'b5', 'r5'], tri: ['TW', 'CN', 'US'], street: ['b1', 'b2', 'b3'] }, WAIT = 9, GONE = { lobby: 120, play: 15 }, IDLE = 1200;
// 戰車對戰的紅軍強度：VS[藍軍人數][紅軍人數]；一方全是電腦時看難度和人數
export const VS = [[], [0, 1.65, 1.32, 1.27], [0, 3.3, 2.7, 2.3], [0, 5, 4.4, 3.2]], SOLO = { BLUE: { easy: [0, 1.9, 4, 6.4], mid: [0, 2.35, 5, 7.4], hard: [0, 2.75, 5.4, 7.5] }, US: { easy: [0, 2.45, 4.7, 8], mid: [0, 2.75, 5.3, 8.9], hard: [0, 3.6, 5.9, 9.6] }, RED: { easy: [0, .74, .64, .63], mid: [0, .65, .56, .53], hard: [0, .58, .46, .42] } };
// 美軍守沖繩（US）：對岸沒有紅軍飛彈陣地，日本戰車一開始就在，紅軍要多來一點
export const power = (b, r, lv, nat) => b && r ? VS[b][r] * (nat === 'US' ? 1.15 : 1) : SOLO[b ? nat === 'US' ? 'US' : 'BLUE' : 'RED'][lv][b || r];
// 空對空的紅軍強度（電腦飛機的火力），用法同上
const AVS = [[], [0, .97, .64, .47], [0, 1.42, 1.15, .8], [0, 1.5, 1.4, 1]], ASOLO = { BLUE: { easy: [0, .97, 1.18, 1.25], mid: [0, 1.3, 1.44, 1.47], hard: [0, 1.38, 1.5, 1.66] }, RED: { easy: [0, .74, .5, .44], mid: [0, .66, .4, .11], hard: [0, .5, .38, .14] } };
export const airPower = (b, r, lv) => b && r ? AVS[b][r] : ASOLO[b ? 'BLUE' : 'RED'][lv][b || r];
// 自選戰機的強弱：把原本排的那款換成強的，電腦敵人也強一點，換成弱的就放鬆；人越多差越大。用 tests/airtune.mjs 量
const JF = { f16v: .41, idf: -.13, m2000: -.08, fa18e: -.04, f35c: .47, f15ex: -.03, j16: .38, j15t: .03, j20: -.77 }, JW = [0, .3, .5, 1];
export const jetF = (J, hum = []) => { if (!J) return 1; let s = 0; for (const r of hum) { const i = r[1] - 1, R = r[0] === 'r', k = J[R ? 'RED' : 'BLUE'][i], d = (R ? JETS.RED : J.BLUE.some(q => JETU.includes(q)) ? JETU : JETS.BLUE)[i]; s += (JF[k] || 0) - (JF[d] || 0); } return Math.exp(s * (JW[Math.min(3, hum.length)] || 0)); };
export const airSim = (seed, lv, vs, p, up) => new FieldSim({ ...fieldCfg('air', lv, p, '', up), seed, vs: vs * jetF(up?.jets, up?.hum) * EASE.air ** ((up?.rd || 0) * (up?.f === 'BLUE' ? -1 : 1)) * (up?.nat === 'US' ? up.f === 'BLUE' ? 1.08 : 1.17 : 1) });
// 主線的戰車戰（只有上岸的那幾輛）：單人的難度再乘上幾個朋友的倍數
export const STANK = { easy: [0, .9, 1, 1.4], mid: [0, .95, 2.8, 2.4], hard: [0, .85, 2.4, 1.9] };
if (globalThis.process?.env?.STANK) Object.assign(STANK, JSON.parse(process.env.STANK));
export const storySim = (seed, lv, b, r, m) => new FieldSim({ ...storyTank(m, lv, { n: b, q: STANK[lv][b] }), seed, ...(!m.n && { vs: power(b, r, lv, 'TW') * m.p }) });
// 三方戰略的灘頭戰：車輛少、時間短，紅軍強度另外一組
const RVS = [[], [0, 2.8], [0, 4.6]], RSOLO = { BLUE: { easy: [0, 3.5, 4.6], mid: [0, 4.6, 6], hard: [0, 6, 8] }, RED: { easy: [0, 1.5], mid: [0, 1.1], hard: [0, .8] } };
export const raidPower = (b, r, lv, p) => (b && r ? RVS[b][r] : RSOLO[b ? 'BLUE' : 'RED'][lv][b || r]) * (globalThis.K || 1) * (11 / p.r) ** (b ? 1.1 : .2);
// 守灘的真人比電腦準得多：實際開來的車多幾成，打完照比例折回地圖上的數量
const RX = { easy: [1, 1, 1.3], mid: [1, 1.2, 1.5], hard: [1, 1.3, 1.6] }, HX = { easy: [1, 1.26, 2.6], mid: [1, 1.06, 2.35], hard: [1, 1.3, 2.9], VS: [0, 1.2, 3.5] };
export const raidX = (b, r, lv) => r ? 1 : RX[lv][Math.min(2, b)];
// 守灘有真人時，登陸車多耐打幾倍
export const raidHx = (b, r, lv) => (b && r ? HX.VS[b] : HX[lv][b ? Math.min(2, b) : 0]) * (globalThis.X || 1);
// 三方戰略空戰的紅軍強度：RED 是大陸有真人、VS 是兩邊都有。架數少的一方火力補強，不會一開始就輸定
const MIX = { BLUE: { easy: 1.3, mid: 1.6, hard: 2.2 }, RED: { easy: 1.6, mid: 1.17, hard: .74 }, VS: [0, 1.07, 1.32] };
// 藍軍是真人時，實際升空的紅軍飛機多幾成；打完照比例折回
const MX = { easy: [1, 1.2, 1.8], mid: [1, 1.18, 1.8], hard: [1, 1.38, 2.2] };
export const mixX = (b, r, lv) => r ? 1 : MX[lv][Math.min(2, b)] * (globalThis.X || 1);
export const mixPower = (b, r, lv, p) => (b && r ? MIX.VS[b] : b ? MIX.BLUE[lv] : MIX.RED[lv]) * (globalThis.K || 1) * (p.b / p.r) ** (globalThis.E || 1.1);
// 幾成登陸車衝過防線就算失守：難度越高越少。只有一邊是真人時才看難度
const RND = { BLUE: { easy: [0, .17, .12], mid: [0, .12, .07], hard: [0, .07, .05] }, RED: { easy: [0, .25], mid: [0, .32], hard: [0, .4] } };
export const raidNd = (b, r, lv) => b && r ? .25 : RND[b ? 'BLUE' : 'RED'][lv][Math.min(2, b || r)];
export const raidSim = (seed, vs, p) => new FieldSim({ ...fieldCfg('tank', 'mid', p), seed, vs });
// 海陸空聯合作戰的紅軍強度：HB、HR 是真人帶來的加成，一方全是電腦時看難度
const HB = [1.3, 1.65, 1.95, 2.75, 3.05, 3.4], HR = [1, .78, .72, .64, .57, .5], JMK = { west: 1, hl: .91, oki: 1.09 }, JMR = { west: 1, hl: 1.25, oki: 1.28 }, JLV = { BLUE: { easy: 1.04, mid: 1.11, hard: 1.34 }, RED: { easy: 1.14, mid: 1.05, hard: .8 } };
// 只有藍軍是真人時再乘這個：人數越多崗位越齊，台灣這邊要更強的對手，沖繩要弱一點
const JN = { west: [1, 1, 1, .95, 2.2], hl: [1, 1.07, .96, 1.03, 2.15, 2.1], oki: [1, 1.03, .93, .72, .58, .48] };
export const jointPower = (b, r, lv, map = 'west') => JMK[map] * (r ? JMR[map] * (!b && r > 3 ? .85 : 1) : (b > 4 ? 1.3 : 1) * (JN[map][b] || 1)) * HB[b] * HR[r] * (b && r ? 1 : JLV[b ? 'BLUE' : 'RED'][lv]);
// 三方戰略登陸戰的紅軍強度：聯軍最多 2 個真人，大陸 1 個。派兵多寡直接影響勝率，不另外補
const DVS = [[], [0, 1.2], [0, 1.65]], DSOLO = { BLUE: { easy: [0, 2.2, 2.6], mid: [0, 2.7, 3.3], hard: [0, 3.3, 4] }, RED: { easy: [0, .97], mid: [0, .85], hard: [0, .69] } };
if (globalThis.process?.env?.HK) for (const [k, v] of Object.entries(JSON.parse(process.env.HK))) Object.assign({ SOLO, ASOLO, RSOLO: DSOLO, JLV }[k].BLUE, v);
export const dayPower = (b, r, lv, p) => (b && r ? DVS[b][r] : DSOLO[b ? 'BLUE' : 'RED'][lv][b || r]) * (globalThis.K || 1);
export const daySim = (seed, lv, vs, p) => new JointSim({ ...fieldCfg('all', lv, p), seed, vs });
export const jointSim = (seed, lv, vs, map, up) => new JointSim({ ...fieldCfg('all', lv, null, map, up), seed, vs: vs * EASE.all ** ((up?.rd || 0) * (up?.f === 'BLUE' ? -1 : 1)) });
const LAND3 = z => typeof z === 'string' ? z : '';
// 戰車對戰紅軍總共幾輛：開場的加上後續增援
export const tankN = (b, r, lv, rd = 0, nat = '', p = 1) => { const v = power(b, r, b && r ? 'mid' : lv, nat) * p; const [a, c] = tankPool(v); return 6 + rd * 4 + a + c; };
export class Room {
  constructor(send, now = () => Date.now()) { this.send = send; this.now = now; this.ps = new Map(); this.R = null; this.run = null; this.tri = null; }
  all(m) { for (const id of this.ps.keys()) this.send(id, m); }
  get seated() { return Object.values(this.R.seats).filter(Boolean); }
  role(id) { return this.R && Object.keys(this.R.seats).find(r => this.R.seats[r] === id); }
  push() { this.all({ k: 'rm', R: this.R }); }
  /* ---------- 進出 ---------- */
  // 回傳 false：不給進
  hi(id, m) {
    if (m.v !== VER) { this.send(id, { k: 'old' }); return false; } if (!this.R) { if (!m.mk) { this.send(id, { k: 'none' }); return false; } this.R = { host: id, seats: free(RK), lv: isLv(m.lv) ? m.lv : 'easy', site: 'taoyuan', map: 'west', city: 'raohe', nat: 'TW', bt: 'land', ch: 0, rd: 0, st: 'lobby', gid: 0, m: null, story: 0, sd: '', jets: {}, n: 1 }; this.use = this.now(); } else if (m.mk && !this.ps.has(id) && !this.role(id)) { this.send(id, { k: 'used' }); return false; }
    this.ps.set(id, this.now()); if (!this.role(id) && !this.sit(id)) { this.ps.delete(id); this.send(id, { k: 'full' }); return false; } this.push(); if (this.tri) this.tell(id); if (this.mp && this.R.story && !this.R.m && id !== this.R.host) this.send(id, this.mp); return true;
  }
  sit(id, r) {
    const S = this.R.seats, old = this.role(id), play = this.R.st === 'play'; if (play && old) return true; const ok = k => S[k] === '' && seatOk(this.R, k) && (id !== this.R.host || hostOk(this.R, k)), to = r ? ok(r) ? r : '' : old || ORDER[['tri', 'all', 'street'].includes(this.R.bt) ? this.R.bt : isVs(this.R.bt) ? 'tank' : 'coop'].find(ok); if (!to) return !!old; if (old) S[old] = ''; S[to] = id; if (this.run) this.enter(to, id); if (this.tri) delete this.tri.T.ok[to]; return true;
  }
  // 斷線的人先保留位子（房間裡 120 秒、打仗中 15 秒）；明確離開就馬上空出來
  bye(id) { if (!this.R || !this.ps.has(id)) return; this.ps.delete(id); const r = this.role(id); if (r) { this.R.seats[r] = ''; if (this.run) this.exit(r, id); if (this.tri) { this.fill(r); this.tell(); } } if (!this.ps.size) return this.close(); if (this.R.host === id) { this.R.host = this.seated.find(q => this.ps.has(q)) || [...this.ps.keys()][0]; if (this.R.story) { this.R.story = 0; if (this.R.st === 'lobby') this.R.m = null; } } this.push(); }
  close() { this.R = this.run = this.tri = this.mp = null; this.ps.clear(); }
  // 每秒檢查一次斷線與閒置
  sweep() { if (!this.R) return; const t = this.now(); const keep = GONE[this.R.st] * 1e3; for (const [id, at] of [...this.ps]) if (t - at > keep) this.bye(id); if (this.tri && this.R) this.clock(); if (this.R && !this.run && !this.tri && t - this.use > IDLE * (this.R.story ? 3 : 1) * 1e3) { this.all({ k: 'idle' }); this.close(); } }
  /* ---------- 訊息 ---------- */
  msg(id, m) {
    if (!m || typeof m !== 'object') return; if (m.k === 'hi') return this.hi(id, m); if (!this.R || !this.ps.has(id)) return; this.ps.set(id, this.now()); const R = this.R, own = R.host === id, lobby = R.st === 'lobby', role = this.role(id), G = this.run; if (m.k !== 'in' && m.k !== 'pg') this.use = this.now();
    if (m.k === 'pg') return this.send(id, { k: 'pg' }); if (m.k === 'by') return this.bye(id); if (m.k === 'tk' && role && Object.hasOwn(R.seats, m.r)) { this.sit(id, m.r); return this.push(); }
    // 房主在主線地圖上：把地圖的樣子轉給朋友看
    if (m.k === 'mp') { if (own && lobby && R.story && !R.m && NATS.includes(m.c) && typeof m.s === 'string' && m.s.length < 15e3) { this.mp = { k: 'mp', c: m.c, s: m.s }; for (const q of this.ps.keys()) if (q !== id) this.send(q, this.mp); } return; }
    if (m.k === 'jet') { if (role && lobby && R.bt === 'air' && jetsOf(blueOf(R))[sideOf(role)].includes(m.v)) { R.jets[role] = m.v; this.push(); } return; }
    if (m.k === 'set' && own && lobby) { if (m.a === 'lv' && isLv(m.v)) R.lv = m.v; if (m.a === 'site' && Object.hasOwn(PLACES[R.nat], m.v)) R.site = m.v; if (m.a === 'city' && !R.story && TOWNS[R.nat].includes(m.v)) R.city = m.v; if (m.a === 'nat' && !R.story && NATS.includes(m.v) && m.v !== R.nat) this.side(m.v); if (m.a === 'map' && R.bt === 'all' && MAPS[R.nat].includes(m.v)) this.battle('all', m.v); if (m.a === 'ch') { R.ch = chOf(R.bt, m.v); R.rd = 0; } if (m.a === 'rd' && R.ch && Number.isInteger(m.v) && m.v >= 0 && m.v < (R.ch === 2 ? FAR : ROUNDS)) R.rd = m.v; if (m.a === 'bt' && !R.story && m.v !== R.bt && PLAYS[R.nat].includes(m.v)) { const k = this.keep(); this.back(this.battle(m.v) ? '' : k); } return this.push(); }
    // 主線的戰鬥；m 是空的代表房主還在地圖上選
    if (m.k === 'mi' && own && lobby && m.st && isTown(m.m?.city)) { if (R.bt !== 'street' && !this.battle('street')) return; R.story = 1; R.city = m.m.city; R.m = { city: R.city, jav: m.m.jav ? 1 : 0 }; return this.push(); }
    if (m.k === 'mi' && own && lobby && m.st && m.m?.k === 'tank') { const q = mission(m.m); if (this.seated.length > 3) return; R.story = 1; R.sd = q.side; if (!this.battle('tank')) return; R.m = q; return this.push(); }
    if (m.k === 'mi' && own && lobby) { R.sd = ''; if (R.bt !== 'land' && !this.battle('land')) return; R.bt = 'land'; R.story = m.st ? 1 : 0; R.m = mission(m.m); return this.push(); }
    if (m.k === 'go' && own && lobby && !(R.story && !R.m)) { R.sh = Number.isInteger(m.sh) && m.sh > 0 && m.sh < 1e4 ? m.sh : 0; return this.begin(); } if (m.k === 't' && this.tri && role) return this.order(role, m); if (!G || !role) return;
    if (m.k === 'rdy') return void G.rdy.add(id); if (m.k === 'lay' && G.core && !G.str && G.t === null && Array.isArray(m.z) && m.z.length < 9 && m.z.every(p => Array.isArray(p) && p.length === 3 && p.every(x => Number.isFinite(x) && Math.abs(x) < 5e3))) return G.core.lay(m.z, Number.isFinite(m.y) ? m.y : 0);
    // 只有本機測試（DEV）能用：馬上分出勝負
    if (this.dev && m.k === 'dev' && G.str) { if (m.a === 'safe') { if (G.core.wk) G.core.wk.scale = () => 0, G.core.wk.L.eh = G.core.wk.L.dn = 0; return; } if (m.a === 'fall') { const i = G.core.P.findIndex(a => a.on && a.i === +m.n); if (i >= 0 && G.core.ph === 'play') G.core.as(i, () => G.core.fall('hit')); return; } return G.core.end(m.a); }
    if (this.dev && m.k === 'dev') { const C = G.core; if (m.a === 'skip' && G.sim) { for (let i = 0; i < (+m.n || 0) * 20 && !G.sim.over; i++) { G.sim.step(.05); G.sim.ev.length = 0; } return; } if (G.sim) return G.sim.end(m.a, '測試'); if (m.a === 'dead') { C.ac.fix = C.b.c = 99; C.hp = 0; } else { C.hp = 100; const one = C.foes.find(q => q.hp > 0 && !q.gone); for (const e of C.foes) if (e.hp > 0 && !e.gone) { if (m.a === 'one' && e === one) { e.gone = 1; C.leak++; } else C.kill(e, 'gun'); } } return; }
    if (m.k === 'quit' && own && R.story && G.core) return G.core.end('quit'); if (m.k === 'quit' && own && R.story && G.sim && !G.sim.over) return G.sim.end(R.sd === 'RED' ? 'BLUE' : 'RED', '房主下令撤出');
    if (G.core) { if (m.k === 'in') G.str ? G.core.put(role, m.w) : CoopView.put(G.core, role, m.w); if (m.k === 'do' && typeof m.a === 'string') G.core.do(role, m.a, +m.i || 0); }
    if (G.sim) { const S = G.sim, P = S.players[id], u = S.U(P?.unit), D = (type, payload) => S.dispatch({ playerId: id, type, payload });
      if (S.J && m.k === 'in') { const b = +m.b || 0; return void D('INPUT', { x: +m.x || 0, y: +m.y || 0, gun: !!m.g, boost: b & 1, brake: b & 2, hard: b & 4, snap: b & 8, tg: +m.t || 0, az: m.az, el: m.el }); }
      if (m.k === 'do' && m.t === 'SK') { const l = u && P.lock[+m.i]; if (l?.k > .3) P.lock = { [+m.i]: { k: 1 } }; D('SK'); return; }
      if (S.J && m.k === 'do' && m.t === 'FIRE' && u && !['tank', 'ifv'].includes(u.type)) { const K = {}; for (const i of [].concat(m.i).slice(0, 4)) if (P.lock[+i]?.k > .4) K[+i] = { k: 1 }; if (Object.keys(K).length) { P.lock = K; D('FIRE'); } return; }
      if (S.team) { const b = +m.b || 0; if (m.k === 'in') D('INPUT', { x: +m.x || 0, y: +m.y || 0, gun: !!m.g, boost: b & 1, brake: b & 2, hard: b & 4, snap: b & 8, tg: +m.t || 0 }); if (m.k === 'do' && m.t === 'FIRE' && u) { const l = P.lock[+m.i]; if (l?.k > .4) { P.lock = { [+m.i]: { k: 1 } }; D('FIRE'); } } if (m.k === 'do' && m.t === 'CM') D('CM'); return; } if (m.k === 'in') D('INPUT', { x: +m.x || 0, y: +m.y || 0, gun: !!m.g, az: m.az, el: m.el }); if (m.k === 'do' && m.t === 'FIRE') { if (u && Number.isFinite(m.az) && Number.isFinite(m.el) && Math.abs(Math.atan2(Math.sin(m.az - u.az), Math.cos(m.az - u.az))) < .12 && Math.abs(m.el - u.el) < .12) { u.az = m.az; u.el = Math.min(.34, Math.max(-.16, m.el)); } D('FIRE'); } if (m.k === 'do' && m.t === 'CM') D('CM'); if (m.k === 'do' && m.t === 'TAKE') D('TAKE', { mode: S.J ? String(m.m) : 'ARMOR' }); }
  }
  // 換一方：玩法、戰場、座位都換成那一方能用的
  side(v) { const R = this.R, old = R.nat; this.keep(); R.nat = v; R.jets = {}; if (!this.battle(PLAYS[v].includes(R.bt) ? R.bt : 'air')) { R.nat = old; return; } this.back(); R.site = Object.keys(PLACES[v])[0]; R.city = TOWNS[v][0]; }
  // 打到第幾場，每個陣營、每種玩法各記各的：換過去再換回來，接著打
  keep() { const R = this.R, k = R.nat + R.bt; (this.kp ||= {})[k] = [R.ch, R.rd]; return k; }
  back(k) { const R = this.R, o = this.kp?.[k || R.nat + R.bt]; if (o && chOf(R.bt, o[0]) === o[0]) [R.ch, R.rd] = o; else R.rd = 0; }
  // 坐在不能用的位子上的人重新排，房主先
  reseat() { const R = this.R, S = R.seats, L = Object.entries(S).filter(([r, id]) => id && !(seatOk(R, r) && (id !== R.host || hostOk(R, r)))).map(q => q[1]).sort((a, b) => (b === R.host) - (a === R.host)); for (const r in S) if (L.includes(S[r])) S[r] = ''; for (const id of L) if (!this.sit(id)) { const o = Object.keys(S).find(r => S[r] && S[r] !== R.host && hostOk(R, r) && seatOk(R, r)), q = o && S[o]; if (id === R.host && o) { S[o] = ''; this.sit(id); this.sit(q); } } }
  // 換戰鬥種類：座位不一樣就重新排
  battle(bt, map = this.R.map) { const R = this.R, L = this.seated, _ = bt === 'all' && !MAPS[R.nat].includes(map) && (map = MAPS[R.nat][0]), S = seatsOf(bt, map); if (L.length > S.filter(r => seatOk({ nat: R.nat, bt, map }, r)).length) return false; const re = seatsOf(R.bt, R.map) !== S, old = Object.entries(R.seats).filter(([, id]) => id); R.bt = bt; R.ch = chOf(bt, R.ch); const same = bt === 'all' && re && L.length && T8.every(r => r in R.seats) && map !== R.map; R.map = map; R.m = mission(natM(bt, R.nat)); if (re) { R.seats = free(S); if (same) for (const [r, id] of old) if (r in R.seats) R.seats[r] = id; for (const id of [...L].sort((a, b) => (b === R.host) - (a === R.host))) if (!this.role(id)) this.sit(id); } this.reseat(); return true; }
  /* ---------- 開打 ---------- */
  begin() {
    const R = this.R, L = Object.entries(R.seats).filter(([, id]) => id), up = grow(R); if (R.bt === 'tri') return this.start(); R.n = L.length; R.gid = this.now() % 1e9; R.st = 'play'; const G = this.run = { rdy: new Set(), w: 0, t: null, ev: [], sn: 0 };
    if (R.bt === 'street') { G.str = 1; G.core = new StreetCo({ city: R.city, lv: R.lv, n: 15 + up.rd * MANY, seats: L.map(q => q[0]), jav: R.m ? R.m.jav : +(R.city === 'dadao'), sh: R.sh, w3: 1 }); return this.push(); }
    if (isVs(R.bt)) { const n = f => L.filter(([r]) => sideOf(r) === f).length, b = n('BLUE'), r = n('RED'), T = R.story && R.bt === 'tank' && R.m; if (T?.n) T.nd = T.lim ? (T.lim + .5) / T.n : .35; G.sim = T ? storySim(1 + this.now() % 1e6, R.lv, b, r, T) : R.bt === 'all' ? jointSim(1 + this.now() % 1e6, b && r ? 'mid' : R.lv, G.vs = jointPower(b, r, R.lv, R.map), R.map, up) : R.bt === 'air' ? airSim(1 + this.now() % 1e6, b && r ? 'mid' : R.lv, G.vs = airPower(b, r, R.lv), null, { ...up, hum: L.map(q => q[0]) }) : new FieldSim({ ...fieldCfg('tank', R.lv, null, '', up), seed: 1 + this.now() % 1e6, vs: G.vs = power(b, r, R.lv, R.nat) }); } else G.core = new CoopSim({ lv: R.lv, n: R.n, m: more(R.m, up.rd), rd: up.rd, w: LANDW[R.nat] });
    for (const [r, id] of L) this.enter(r, id); this.push();
  }
  // 連續打：守住就進下一場，地點也換；五場都守住就從頭
  next() { const R = this.R, nx = (O, v) => { const L = Object.keys(O); return L[(L.indexOf(v) + 1) % L.length]; }; R.rd = R.ch === 2 ? Math.min(R.rd + 1, FAR - 1) : (R.rd + 1) % ROUNDS; if (R.bt === 'land') R.site = nx(PLACES[R.nat], R.site); if (R.bt === 'all') this.battle('all', nx(Object.fromEntries(MAPS[R.nat].map(k => [k, 1])), R.map)); }
  enter(r, id) { const G = this.run; if (G.str) return G.core.sit(r, 1); if (G.core) G.core.seat[r] = 1; else G.sim.dispatch({ playerId: id, type: 'JOIN', payload: { faction: sideOf(r), country: T3.includes(r) ? r : undefined, mode: G.sim.J ? TRI_POST[r] || POSTS[r[1] - 1] : G.sim.team ? 'AIR' : 'ARMOR', unit: G.sim.team && G.sim.units.find(u => u.faction === sideOf(r) && u.no === (T3.includes(r) ? +(r === 'US') : r[1] - 1))?.id } }); }
  exit(r, id) { const G = this.run; if (G.str) { G.core.sit(r, 0); this.all({ k: 'off', r }); } else if (G.core) { G.core.seat[r] = 0; if (r === 'gun') G.core.gh = 0; this.all({ k: 'off', r }); } else { G.sim.dispatch({ playerId: id, type: 'LEAVE' }); this.all({ k: 'off', r }); } }
  /* ---------- 三方戰略 ---------- */
  // 階段 plan 下令、vote 要不要親自打、fight 3D 戰場、show 看結果；時間到就往下走
  start() {
    const R = this.R, H = c => T3.some(s => campOf(s) === c && R.seats[s]), b = H('BLUE'), r = H('RED'), t = this.now(); R.n = this.seated.length; R.gid = t % 1e9; R.st = 'play'; this.tri = { T: new Tri(1 + t % 1e9, b && r ? 1 : Tri.help(R.lv), b ? 'BLUE' : 'RED'), lv: b && r ? 'mid' : R.lv }; this.push(); this.plan();
  }
  plan() { const G = this.tri; for (const s of T3) this.fill(s); this.phase('plan', PLAN); }
  fill(s) { const { T } = this.tri; if (this.R.seats[s] || T.ph !== 'plan') return; T.staff(s); T.ok[s] = 1; }
  phase(ph, sec) { const G = this.tri; G.ph = ph; G.until = this.now() + sec * 1e3; G.v = {}; this.tell(); }
  tell(one) { const G = this.tri; if (G.ph === 'vote') this.real3(); for (const s of T3) { const id = this.R.seats[s]; if (id && (!one || one === id)) this.send(id, { k: 'tr', d: { ...G.T.view(s), ph: G.ph, left: Math.max(0, G.until - this.now()), v: G.v, ...(G.ph === 'fight' && { gid: this.R.gid, lv: G.lv }) } }); } }
  // 揭曉後往下算；算到大戰就問要不要親自打
  go3() { const G = this.tri; if (G.T.run(k => T3.some(s => this.R.seats[s] && (k !== 'land' || s !== 'US')))) { G.v = {}; return this.phase('vote', 20); } if (!G.T.over) return this.phase('show', 30); this.phase('over', 0); this.tri = null; this.R.st = 'lobby'; this.use = this.now(); this.push(); }
  order(s, m) {
    const G = this.tri, { T } = G; if (this.dev && m.a === 'land' && G.ph === 'plan') { T.go(); T.pend = { k: 'land', z: 'mid', b: 4, r: 11 }; T.steps.unshift(['land', 'mid']); return this.fight3(); } if (this.dev && m.a === 'all' && G.ph === 'plan') { T.go(); T.w.mid.ship = 5; T.w.mid.us = T.w.mid.tw = 3; T.w.mid.cn = 8; T.steps = [['air', 'mid'], ...T.steps.filter(q => q[1] !== 'mid')]; T.pend = null; T.fights = 0; return this.go3(); } if (G.ph === 'plan') { if (m.a === 'put') T.put(s, String(m.u), String(m.z), +m.n); if (m.a === 'wipe') T.wipe(s, LAND3(m.z)); if (m.a === 'staff' && !T.ok[s]) T.staff(s); if (m.a === 'ok') { if (m.v) T.ok[s] = 1; else delete T.ok[s]; } } else if (m.a === 'out' && G.ph === 'fight' && this.run) { this.run.sim.dispatch({ playerId: this.R.seats[s], type: 'LEAVE' }); G.out[s] = 1; if (T3.every(q => !this.R.seats[q] || G.out[q])) { this.run = null; T.fought(null); this.go3(); } return; } else if (m.a === 'v' && (G.ph === 'vote' || G.ph === 'show')) G.v[s] = m.v ? 1 : 0; else return; if (!this.clock()) this.tell();
  }
  clock() {
    const G = this.tri, { T } = G, H = T3.filter(s => this.R.seats[s]), late = this.now() >= G.until; if (G.ph === 'plan' && (late || H.every(s => T.ok[s]))) { for (const s of H) if (!T.ok[s] && !Object.keys(T.o[s]).length) T.staff(s); T.go(); this.go3(); return true; }
    if (G.ph === 'vote') { const H = this.in3(); if (H.some(s => G.v[s])) { this.fight3(); return true; } if (late || H.every(s => G.v[s] === 0)) { T.fought(null); this.go3(); return true; } } if (G.ph === 'show' && (late || H.every(s => G.v[s]))) { T.next(); this.plan(); return true; } return false;
  }
  // 灘頭戰是台灣的戰車，美國玩家沒有自己的裝備可以上場，只看戰果
  in3() { const k = this.tri.T.pend?.k; return T3.filter(s => this.R.seats[s] && (k !== 'land' || s !== 'US')); }
  // 進戰場後真正會來的數量：真人越多來得越多。投票卡和戰場用同一個數字
  real3() { const G = this.tri, p = G.T.pend, H = c => this.in3().filter(s => campOf(s) === c).length, b = H('BLUE'), r = H('RED'); if (p?.k === 'land') p.rn = Math.round(p.r * raidX(b, r, G.lv)); if (p?.k === 'air') p.rn = Math.round(p.r * mixX(b, r, G.lv)); }
  fight3() {
    const R = this.R, G = this.tri, p = G.T.pend, I = this.in3(), H = c => I.filter(s => campOf(s) === c).length, b = H('BLUE'), r = H('RED'), sd = 1 + this.now() % 1e6; R.gid = this.now() % 1e9; if (p.k === 'land') { p.nd = raidNd(b, r, G.lv); p.hx = raidHx(b, r, G.lv); } this.real3(); this.run = { rdy: new Set(), w: 0, t: null, ev: [], sn: 0, sim: p.k === 'all' ? daySim(sd, G.lv, dayPower(b, r, G.lv, p), p) : p.k === 'air' ? airSim(sd, G.lv, mixPower(b, r, G.lv, p), p) : raidSim(sd, raidPower(b, r, G.lv, p), p) };
    for (const s of I) this.enter(s, R.seats[s]); G.out = Object.fromEntries(T3.filter(s => !I.includes(s)).map(s => [s, 1])); this.run.skip = T3.filter(s => G.out[s]).map(s => R.seats[s]).filter(Boolean); this.phase('fight', 0);
  }
  // 固定每 dt 秒叫一次。先等大家載入好
  tick(dt) {
    const G = this.run; if (!G) return; if (G.t === null) { G.w += dt; if (G.w < WAIT && this.seated.some(id => !G.rdy.has(id) && !G.skip?.includes(id))) return; G.t = 0; }
    const S = G.core || G.sim; S.step(dt); G.ev.push(...S.ev.splice(0)); G.t += dt; if ((G.sn += dt) < (G.core && !G.str ? .145 : .095) && !S.over) return; G.sn = 0; const ev = G.ev; G.ev = []; if (G.str) { for (const id of this.ps.keys()) this.send(id, { k: 's', g: this.R.gid, d: S.snapFor(this.role(id), ev) }); } else { const d = G.core ? S.snap(ev) : pack(S, ev); if (S.over && G.core && !G.str && this.R.m) d.tl = S.tale(); if (S.over && G.sim && this.R.story && this.R.m) d.tl = { live: S.units.filter(u => u.faction === 'RED' && u.type === 'ifv' && !u.dead).length, lost: S.lostBy }; this.all({ k: 's', g: this.R.gid, d }); }
    if (S.over && this.tri) { this.run = null; this.use = this.now(); this.tri.T.fought(S.J ? { win: S.over.winner === 'BLUE', ...S.res } : { win: S.over.winner === 'BLUE', b: Math.max(0, S.left?.BLUE ?? 0), r: Math.round(Math.max(0, S.left?.RED ?? 0) / (this.tri.T.pend.rn ? this.tri.T.pend.rn / this.tri.T.pend.r : 1)) }); return this.go3(); }
    if (S.over) { const R = this.R, up = grow(R), win = G.sim ? S.over.winner && S.over.winner !== up.f : S.over.win; this.run = null; R.st = 'lobby'; this.use = this.now(); if (R.story) R.m = null; else if (G.str && win) R.city = nextTown(R.city); if (R.ch && !R.story && win) this.next(); this.push(); }
  }
}
export { ROLES };
