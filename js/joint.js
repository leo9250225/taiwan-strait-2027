// 海陸空聯合作戰：藍紅各四個崗位（空、海、防空、陸），打同一片西岸；花蓮、沖繩多一個潛艦崗位，美軍、日本一起守。
// mix：伺服器和網頁共用的部分；JointSim 在伺服器算戰況；JointView 在網頁照著畫
import { FieldSim, isAir, enemyOf, FAR, PERI, DEEP } from './field-sim.js';
import { FieldView } from './field-net.js';
import { ARSENAL } from './arsenal.js';
import { on } from './skills.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot;
const dirOf = (yaw, p) => [-Math.sin(yaw) * Math.cos(p), Math.sin(p), -Math.cos(yaw) * Math.cos(p)], veh = u => u.type === 'tank' || u.type === 'ifv';
export const POSTS = ['AIR', 'SEA', 'SAM', 'ARMOR', 'SUB'], POSTN = { AIR: '空軍', SEA: '海軍', SAM: '防空', ARMOR: '陸軍', SUB: '潛艦' };
// 每個戰場的兵力。crew：崗位可以操作的載具；jet、ship、sam、veh：開場的順序。花蓮、沖繩沒有對岸，紅軍防空由 055 擔任
const RSEA = { AIR: ['j15t', 'j16'], SEA: ['s052'], SAM: ['s055'], ARMOR: ['t99a', 'z05'], SUB: ['sub093'] };
export const JM = {
  west: { crew: { BLUE: { AIR: ['f16v', 'idf', 'fa18e'], SEA: ['tuo'], SAM: ['tk3', 'pac3'], ARMOR: ['m1a2t', 'cm34'] }, RED: { AIR: ['j16'], SEA: ['s052'], SAM: ['hq9b'], ARMOR: ['t99a', 'z05'] } }, jet: [['f16v', 'f16v', 'idf'], ['j16']], ship: ['tuo', 'tuo'], sam: ['tk3', 'pac3'], veh: ['m1a2t', 'm1a2t', 'm1a2t', 'cm34'] },
  hl: { sea: 1, crew: { BLUE: { AIR: ['f16v', 'fa18e'], SEA: ['burke'], SAM: ['tk3', 'pac3'], ARMOR: ['m1a2t', 'cm34'], SUB: ['ssn774'] }, RED: RSEA }, jet: [['f16v', 'fa18e', 'f16v'], ['j15t', 'j16']], ship: ['burke', 'burke'], sam: ['tk3', 'pac3'], veh: ['m1a2t', 'm1a2t', 'm1a2t', 'cm34'] },
  oki: { sea: 1, crew: { BLUE: { AIR: ['f15j', 'f15ex', 'f35b'], SEA: ['maya', 'burke'], SAM: ['pac3j', 'pac3u'], ARMOR: ['type10'], SUB: ['ssn774'] }, RED: RSEA }, jet: [['f15j', 'f15ex', 'f35b'], ['j15t', 'j16']], ship: ['maya', 'burke'], sam: ['pac3j', 'pac3u'], veh: ['type10', 'type10', 'type10', 'type10'] }
};
// 玩家選美國時，美軍裝備先排
const JMU = { hl: { jet: [['fa18e', 'f16v', 'fa18e'], ['j15t', 'j16']] }, oki: { jet: [['f15ex', 'f15j', 'f15ex'], ['j15t', 'j16']], ship: ['burke', 'burke'], sam: ['pac3u', 'pac3u'] } };
// 三個階段：搶制空、海上攔截（登陸艦隊出發）、灘頭決戰（登陸艦靠岸）
export const PH = [0, 80, 190], PHN = ['', '搶制空', '海上攔截', '灘頭決戰'], NEED4 = 6, TIME4 = 360, LAND = 4, LOAD = 5;
// 反艦飛彈與空對地武器：名稱、威力
export const ASM = { tuo: ['雄風三型', 90, 420], s052: ['鷹擊-18', 62, 380], s055: ['鷹擊-18', 62, 380], burke: ['標準六型', 72, 460], maya: ['17 式反艦飛彈', 72, 380] };
const AGM = { BLUE: { ship: ['魚叉', 74], land: ['AGM-65 小牛', 78] }, RED: { ship: ['鷹擊-83K', 58], land: ['空地-88', 78] } }, SDB = { ship: ['風暴破壞者', 60], land: ['風暴破壞者', 74] }, AGK = { f15ex: SDB, f35b: SDB };
// 反潛飛彈：軍艦看到潛艦才打得到；TOR 是潛艦的魚雷
const ASW = { burke: '垂直發射反潛火箭', maya: '07 式反潛火箭', s052: '魚-8 反潛飛彈', s055: '魚-8 反潛飛彈' }, TOR = 118;
// 潛艦下潛幾秒、發射後曝光幾秒、多近會被軍艦聽到
export const DIVE = 9, SHOW = 8, HEAR = 750;
// 這一場的兵力。沒有 p 就是自由開房；p 是三方戰略派到那裡的兵力：聯軍 b 架（其中美軍 us 架）、紅軍 r 架、登陸艦 ship 艘、防空飛彈 sam、反艦飛彈 asm、守軍 g、已上岸 t
export const TRI_POST = { TW: 'SEA', US: 'AIR', CN: 'AIR' }, plan4 = p => p?.k ? { b: p.b, us: p.us, r: p.r, tuo: 1 + Math.min(3, Math.ceil(p.asm / 3)), s052: 3, sam: p.sam >= 4 ? 2 : 1, veh: Math.min(12, Math.max(5, p.g * 2)), van: Math.min(8, 2 + p.t * 2), land: p.ship, load: 4, need: 5, time: 270, ph: [0, 40, 110], jw: 14 } : { b: 14 + (p?.up?.f === 'BLUE' ? p.up.rd * 2 : 0), us: 0, r: 14 + (p?.up?.f === 'RED' ? p.up.rd * 2 : 0), tuo: 4, s052: 3, sam: 2, veh: 12, van: 6, land: LAND, load: LOAD, need: NEED4, time: TIME4, ph: PH, jw: 5 };
const SPD = { tuo: 27, s052: 24, s055: 22, burke: 25, maya: 25, s071: 35, ssn774: 25, sub093: 25 }, GUN = 2300;
export const postOf = u => u.type === 'jet' ? 'AIR' : u.type === 'sub' ? 'SUB' : u.key === 's055' ? 'SAM' : u.type === 'ship' ? 'SEA' : u.type === 'sam' ? 'SAM' : 'ARMOR';

const mix = B => class extends B {
  setup() {
    const C = this.C = plan4(this.J); const M = this.M = { ...(JM[this.J.map] || JM.west), ...(this.own === 'US' && JMU[this.J.map]) }; this.modes = POSTS.filter(m => M.crew.BLUE[m]); this.need = C.need; this.time = C.time; this.sunk = 0; this.ph = 1; const v = this.vs || 1; this.bias = { BLUE: .62 / v, RED: .62 * v }; this.fixed = true; this.allied = true; this.fxT = {}; this.raidT = 26; this.vanT = 22;
    // stock：還沒上場的；back：等著補上的
    const nb = Math.min(3, C.b), nr = Math.min(3, C.r), nt = Math.min(2, C.tuo), nv = Math.min(4, C.veh), nz = Math.min(3, C.van); this.stock = { BLUE: { jet: C.b - nb, ship: C.tuo - nt, veh: C.veh - nv }, RED: { jet: C.r - nr, ship: C.s052 - 2, veh: C.van - nz, land: C.land } }; this.back = [];
    // jk：聯軍戰機的機種順序，美軍有派就輪流上
    this.jk = this.J.k && Array.from({ length: C.b }, (_, i) => i % 2 === 1 && i >> 1 < C.us || i >= 2 * (C.b - C.us) ? 'fa18e' : 'f16v');
    for (let i = 0; i < nb; i++) this.put(this.jk ? this.jk.shift() : M.jet[0][i % M.jet[0].length], (i - 1) * 700, 300 + i * 120, 620 + i * 60); for (let i = 0; i < nr; i++) this.put(M.jet[1][i % M.jet[1].length], (1 - i) * 700, -3700 - i * 120, 640 + i * 60);
    for (const s of [-1, 1]) { if (s < 0 || nt > 1) this.put(M.ship[+(s > 0)], s * 650, -760); this.put('s052', s * 800, -3350); if (s < 0 || C.sam > 1) this.put(M.sam[+(s > 0)], s * 790, 1660); if (!M.sea) this.put('hq9b', s * 780, FAR - 1150); }
    // 潛艦各一艘，另外各有一艘可以補
    if (M.sea) { this.put('s055', 0, FAR + 620); this.put('ssn774', 1500, -1150); this.put('sub093', -1500, -2900); this.stock.BLUE.sub = this.stock.RED.sub = 1; }
    [[-160, 640], [380, 700], [-620, 760], [120, 540]].slice(0, nv).forEach(([x, z], i) => this.put(M.veh[i], x, z)); for (let i = 0; i < nz; i++) this.put('z05', (i - 1) * 330, -330 - i * 50);
  }
  put(k, x, z, y) { const u = this.spawn(k, x, z, y); if (u.type === 'sub') { u.cx = u.cm; u.v = 0; u.seen = 0; u.dive = 0; } if (u.type === 'ship') { u.cm = u.cx = k === 's071' ? 3 : 6; u.asm = u.ax = ASM[k] ? 4 : 0; u.v = 0; if (k === 's071') u.load = this.C.load; } if (u.type === 'jet') u.inv = 2; return u; }
  crew(f, mode) { const K = this.M.crew[f][mode] || []; return this.units.filter(u => !u.dead && u.faction === f && K.includes(u.key) && this.mine(u)).sort((a, b) => K.indexOf(a.key) - K.indexOf(b.key) || a.id - b.id); }
  // 同一方的真人已經坐了哪些崗位
  held(f, me) { return new Set(this.units.filter(u => !u.dead && u.ctl && u.ctl !== me && u.faction === f).map(postOf)); }
  // 各方剩下的飛機、軍艦、車輛：還沒上場、還在船上的都算
  tally() { const n = (f, q) => this.units.filter(u => !u.dead && u.faction === f && q(u)).length, S = this.stock, a = f => [S[f].jet + n(f, u => u.type === 'jet'), S[f].ship + (S[f].land || 0) + n(f, u => u.type === 'ship'), S[f].veh + (S[f].land || 0) * this.C.load + n(f, veh) + this.units.reduce((s, u) => s + (!u.dead && u.faction === f && u.load || 0), 0)], s = f => (S[f].sub || 0) + n(f, u => u.type === 'sub'); return [...a('BLUE'), ...a('RED'), this.ph, s('BLUE'), s('RED')]; }
  mark(u) { const t = u.ctl && this.U(this.players[u.ctl]?.inp.tg); return t && t.faction !== u.faction ? t : this.near(u, e => e.type === 'jet')?.e; }
  locks(P, dt) {
    const u = this.U(P.unit); if (!u) return; const D = this.D(u), T = u.type, ship = T === 'ship' || T === 'sub'; P.lead = null; if (veh(u)) return void (P.lock = {});
    const f = T === 'jet' ? dirOf(u.yaw, u.pitch) : dirOf(u.az, u.el), L = [], cone = T === 'jet' ? .9 : ship ? .95 : .968; for (const e of this.units) if (!e.dead && e.faction !== u.faction && (T === 'sam' ? isAir(e) : T === 'sub' ? u.dive <= 0 && (e.type === 'ship' || this.heard(u, e)) : ship ? isAir(e) || e.type === 'ship' || e.type === 'sub' && e.seen > 0 : e.type !== 'missile' && e.type !== 'sub' && !(D.noag && !isAir(e))) && !this.hid(u, e)) { const dx = e.x - u.x, dy = e.y - u.y, dz = e.z - u.z, d = hyp(dx, dy, dz), R = T === 'jet' ? 3000 : T === 'sub' ? D.range : ship && !isAir(e) ? e.type === 'sub' ? 2600 : 3200 : D.range; if (d > R * (isAir(e) ? this.reach(u, e) : 1)) continue; let c = (dx * f[0] + dy * f[1] + dz * f[2]) / d; if (ship && !isAir(e)) c = Math.cos(wrap(Math.atan2(-dx, -dz) - u.az)); if (c > cone) L.push({ e, s: c - d / R * .06 + (P.lock[e.id] ? .02 : 0) + (P.inp.tg === e.id ? .2 : 0) }); }
    L.sort((a, b) => b.s - a.s); const N = {}; for (const { e } of L.slice(0, T === 'sam' ? 4 : 1)) { const o = P.lock[e.id]; N[e.id] = { k: Math.min(1, (o?.k || 0) + dt / .6 * this.quick(u, e)) }; if (N[e.id].k >= 1 && (o?.k || 0) < 1) this.emit('lock', { p: P.id }); } P.lock = N;
  }
  // 軍艦：玩家開船、轉砲；電腦各有任務
  ship(u, dt) {
    const I = u.ctl && this.players[u.ctl]?.inp, max = SPD[u.key] || 12; let thr = 1, st = 0;
    if (I) { thr = I.y; st = -I.x; const az = Number.isFinite(I.az) ? I.az : u.az, el = Number.isFinite(I.el) ? I.el : u.el; u.az = wrap(u.az + clamp(wrap(az - u.az) * 8, -1.7, 1.7) * dt); u.el = clamp(u.el + clamp((el - u.el) * 8, -1.2, 1.2) * dt, -.1, 1.25); u.cd.gun = Math.max(0, (u.cd.gun || 0) - dt); if (I.gun && u.cd.gun <= 0) { u.cd.gun = .2; this.gun(u, dirOf(u.az, u.el), { range: GUN, dmg: 5, ap: .5, assist: .9975 }); } }
    else [thr, st] = this.sail(u, dt); u.v = damp(u.v || 0, thr * max * (thr < 0 ? .4 : 1), .5, dt); u.yaw = wrap(u.yaw + clamp(st, -1, 1) * .24 * dt * (.35 + Math.abs(u.v) / max)); const f = dirOf(u.yaw, 0), nx = clamp(u.x + f[0] * u.v * dt, -2600, 2600), nz = clamp(u.z + f[2] * u.v * dt, FAR + 300, -260); u.vx = (nx - u.x) / dt; u.vz = (nz - u.z) / dt; u.x = nx; u.z = nz; u.y = 0; u.roll = damp(u.roll || 0, -st * .05, 1, dt);
  }
  sail() { return [0, 0]; }
  // 聽不聽得到對方潛艦：剛開火、離得近，或已經被發現
  heard(u, e) { return e.type === 'sub' && !(e.dive > 0) && !on(e, 'silent') && (e.seen > 0 || hyp(e.x - u.x, e.z - u.z) < 950); }
  // 潛艦：潛望鏡深度航行，深潛時誰都看不到，也不能開火
  sub(u, dt) {
    const I = u.ctl && this.players[u.ctl]?.inp, max = SPD[u.key]; let thr = 1, st = 0; u.dive = Math.max(0, (u.dive || 0) - dt); u.seen = u.dive > 0 ? 0 : Math.max(0, (u.seen || 0) - dt);
    if (I) { thr = I.y; st = -I.x; const az = Number.isFinite(I.az) ? I.az : u.az; u.az = wrap(u.az + clamp(wrap(az - u.az) * 8, -1.7, 1.7) * dt); u.el = 0; } else [thr, st] = this.stalk(u, dt);
    u.v = damp(u.v || 0, thr * max * (thr < 0 ? .4 : u.dive > 0 ? 1.15 : 1), .5, dt); u.yaw = wrap(u.yaw + clamp(st, -1, 1) * .3 * dt * (.35 + Math.abs(u.v) / max)); const f = dirOf(u.yaw, 0), nx = clamp(u.x + f[0] * u.v * dt, -2600, 2600), nz = clamp(u.z + f[2] * u.v * dt, FAR + 250, -430); u.vx = (nx - u.x) / dt; u.vz = (nz - u.z) / dt; u.vy = 0; u.x = nx; u.z = nz; u.y = damp(u.y, u.dive > 0 ? DEEP : PERI, 1.4, dt); u.pitch = clamp((u.dive > 0 ? DEEP : PERI) - u.y, -8, 8) * .012; u.roll = 0;
  }
  stalk() { return [0, 0]; }
};

export class JointSim extends mix(FieldSim) {
  dispatch(q) {
    const P = this.players[q.playerId], p = q.payload || {}; if (q.type === 'TAKE' && P) { if (!POSTS.includes(p.mode)) return { ok: false, why: 'type' }; if (!p.any && p.mode !== P.mode && this.held(P.faction, P.id).has(p.mode)) return { ok: false, why: 'held' }; if (P.dead > 0 && !P.unit) { P.mode = p.mode; return { ok: true }; } } return super.dispatch(q);
  }
  launch(u, t, o = {}) {
    const air = isAir(t), m = super.launch(u, t, air ? {} : { ...o, agm: 1 }); if (air) return m; if (t.type === 'sub') return Object.assign(m, { n: ASW[u.key], dmg: 88, max: 330, asm: 1, agm: 0, life: 14 }); if (u.type === 'ship') { const [n, d, s] = ASM[u.key]; Object.assign(m, { n, dmg: d, max: s, asm: 1, agm: 0, life: 16 }); } else if (u.type === 'jet') { const [n, d] = (AGK[u.key] || AGM[u.faction])[t.type === 'ship' ? 'ship' : 'land']; Object.assign(m, { n, dmg: d }); } return m;
  }
  fire(u, P) {
    if (u.type === 'sub') { const t = Object.keys(P.lock).map(id => this.U(+id)).find(Boolean); if (u.dive > 0) return { ok: false, why: 'dive' }; if (u.cd.m > 0) return { ok: false, why: 'reload' }; if (u.msl < 1) return { ok: false, why: 'empty' }; if (!t) return { ok: false, why: 'lock' }; this.torpedo(u, t); u.cd.m = 5; return { ok: true }; }
    if (u.type !== 'ship') return super.fire(u, P); const t = Object.entries(P.lock).filter(([, l]) => l.k >= 1).map(([id]) => this.U(+id)).find(Boolean); if (u.cd.m > 0) return { ok: false, why: 'reload' }; if (!t) return { ok: false, why: 'lock' }; const a = isAir(t) ? 'msl' : 'asm'; if (u[a] < 1) return { ok: false, why: 'empty' }; u[a]--; u.cd.m = isAir(t) ? 1.4 : 2.6; this.launch(u, t); return { ok: true };
  }
  torpedo(u, t) {
    u.msl--; if (!on(u, 'silent')) u.seen = SHOW; const f = dirOf(u.az, 0), m = { id: ++this.id, k: 'msl', tor: 1, own: u.id, by: u.ctl, fac: u.faction, tgt: t.id, x: u.x + f[0] * 60, y: -3, z: u.z + f[2] * 60, dx: f[0], dy: 0, dz: f[2], s: 60, max: 105, dmg: TOR * (t.type === 'sub' ? .8 : 1), n: this.D(u).w, t: 0, life: 34 }; this.shots.push(m); this.emit('launch', { u: u.id, m: m.id, x: m.x, y: 1, z: m.z }); return m;
  }
  counter(u) { if (u.type !== 'sub') return super.counter(u); if (u.cm <= 0 || u.cd.c > 0 || u.dive > 0) return { ok: false, why: 'empty' }; u.cm--; u.cd.c = DIVE + 4; u.dive = DIVE; u.seen = 0; for (const m of this.shots) if (m.tgt === u.id) m.lost = 1; this.emit('dive', { u: u.id }); return { ok: true }; }
  // 電腦潛艦：靠近敵艦發射魚雷，被發現就深潛
  stalk(u, dt) {
    const E = this.units.filter(e => !e.dead && e.faction !== u.faction && (e.type === 'ship' || this.heard(u, e))).map(e => ({ e, d: hyp(e.x - u.x, e.z - u.z) - (e.load ? 900 : 0) - (e.type === 'sub' ? 1200 : 0) })).sort((a, b) => a.d - b.d)[0], t = E?.e, inb = this.inbound(u); if (u.cm > 0 && !(u.cd.c > 0) && !(u.dive > 0) && (inb && inb.d < 900 || u.seen > 0 && this.near(u, e => e.type === 'ship', 1500)) && this.rnd(0, 1) < dt * .5) this.counter(u);
    if (!t) return [.5, clamp(wrap((u.x > 0 ? Math.PI / 2 : -Math.PI / 2) - u.yaw), -1, 1)]; const dx = t.x - u.x, dz = t.z - u.z, d = hyp(dx, dz), a = Math.atan2(-dx, -dz); u.az = a; if (d < 1900 && !(u.dive > 0) && u.msl > 0 && u.cd.s <= 0) { u.cd.s = this.rnd(15, 22); this.torpedo(u, t); }
    return d > 1250 ? [1, clamp(wrap(a - u.yaw) * 1.6, -1, 1)] : [.7, clamp(wrap(a + (u.ph > 4.5 ? 1.9 : -1.9) - u.yaw) * 1.6, -1, 1)];
  }
  hurt(e, d, by, n) {
    if (e.ctl && e.type === 'ship') d *= 1.7; if (by?.ctl) d *= (this.vs || 1) ** (by.faction === 'BLUE' ? -.3 : .3); const was = e.dead; super.hurt(e, d, by, n); if (was || !e.dead) return; const T = e.type, S = this.stock[e.faction], R = (k, s, wait) => { if (s && S[s] <= 0) return; if (s) S[s]--; this.back.push({ k, s, x: e.x, t: this.t + wait }); };
    if (T === 'jet') R(e.faction === 'BLUE' && this.jk?.length ? this.jk.shift() : e.key, 'jet', this.C.jw); else if (T === 'sam') R(e.key, '', 38); else if (e.key === 's071') { this.sunk++; if (e.load) this.emit('msg', { t: `登陸艦沉了，少 ${e.load} 輛戰車上岸`, f: e.faction }); } else if (e.key === 's055') R(e.key, '', 34); else if (T === 'sub') { R(e.key, 'sub', 24); this.emit('msg', { t: `${e.faction === 'BLUE' ? '藍軍' : '紅軍'}潛艦被擊沉`, f: e.faction }); } else if (T === 'ship') R(e.key, 'ship', 18); else if (veh(e) && e.faction === 'BLUE') R(e.key, 'veh', 11);
    if (postOf(e) === 'SAM' && !this.units.some(u => !u.dead && postOf(u) === 'SAM' && u.faction === e.faction)) this.emit('msg', { t: `${e.faction === 'BLUE' ? '藍軍' : '紅軍'}防空全毀，敵機可以低空攻擊`, f: e.faction });
  }
  // 電腦戰機挑目標：對方防空還在就先打飛機；防空沒了或天上沒對手，就去炸船和車
  prey(u) {
    const E = enemyOf(u.faction), a = this.near(u, e => e.type === 'jet' && !(e.ctl && this.hunt(e, u) > this.L.hunt)), sam = this.units.some(e => !e.dead && postOf(e) === 'SAM' && e.faction === E), low = this.D(u).noag ? 0 : !a || (sam ? this.rnd(0, 1) < .2 : a.d > 900 && this.rnd(0, 1) < .7); const c = low && this.near(u, e => veh(e) || e.type === 'ship' || (e.type === 'sam' && this.rnd(0, 1) < .3)); return c || a || this.near(u, e => e.type === 'missile' && !this.D(e).bm);
  }
  sail(u, dt) {
    const go = (x, z, near = 200) => { const dx = x - u.x, dz = z - u.z, d = hyp(dx, dz); return [d > near ? 1 : .25, clamp(wrap(Math.atan2(-dx, -dz) - u.yaw) * 1.6, -1, 1)]; };
    if (u.key === 's071') { if (u.z > -520 || u.dock) { u.dock = 1; if (u.load && (u.lt = (u.lt ?? 1) - dt) <= 0) { u.lt = 3.2; if (this.units.filter(q => !q.dead && veh(q) && q.faction === 'RED').length < 12) { u.load--; const h = u.load === 1 || u.load === 3; this.put(h ? 't99a' : 'z05', u.x + this.rnd(90), h ? 45 : -330); } } return [0, 0]; } const m = this.inbound(u); if (m && m.d < 700 && u.cm > 0 && u.cd.c <= 0 && this.rnd(0, 1) < dt * .5) this.counter(u); return go(u.lane, -300, 0); }
    const E = this.units.filter(e => !e.dead && e.type === 'ship' && e.faction !== u.faction), t = E.map(e => ({ e, d: hyp(e.x - u.x, e.z - u.z) - (e.load ? 1100 : 0) })).sort((a, b) => a.d - b.d)[0], D = this.D(u), blue = u.faction === 'BLUE'; u.az = t ? Math.atan2(-(t.e.x - u.x), -(t.e.z - u.z)) : u.yaw;
    const sb = u.asm > 0 && u.cd.s <= 0 && this.near(u, e => e.type === 'sub' && e.seen > 0, 2300); if (sb) { u.asm--; u.cd.s = this.rnd(9, 14); this.launch(u, sb.e); }
    else if (t && t.d < 2400 && u.asm > 0 && u.cd.s <= 0) { u.asm--; u.cd.s = this.rnd(8, 13); this.launch(u, t.e); }
    if (u.cd.m <= 0 && u.msl > 0) { const n = this.near(u, e => isAir(e) && !this.D(e).bm, D.range); if (n && n.d > 350) { u.msl--; u.cd.m = D.cdm * this.rnd(1, 1.6); this.launch(u, n.e); } }
    if (u.cd.g <= 0) { u.cd.g = .3; const n = this.near(u, e => e.type === 'jet' || e.type === 'ship' || (!blue && veh(e)), 1500); if (n) { this.gun(u, [(n.e.x - u.x) / n.d, (n.e.y - u.y - 6) / n.d, (n.e.z - u.z) / n.d], { range: 1600, dmg: 6, ap: .4, assist: .996 }); if (this.rnd(0, 1) < .16) u.cd.g = this.rnd(2, 4); } }
    const inb = this.inbound(u); if (inb && inb.d < 1000 && u.cm > 0 && u.cd.c <= 0 && this.rnd(0, 1) < dt * .7) this.counter(u);
    const s = Math.sin(this.t * .06 + u.ph); if (u.key === 's055') return go(900 * s, FAR + 700 + 200 * s); const L = this.units.filter(e => !e.dead && e.key === 's071'), lead = L.length ? Math.max(...L.map(e => e.z)) : -3300; return blue ? go(Math.sign(u.x || 1) * (700 + 500 * s), this.ph === 1 ? -900 - 200 * s : clamp(lead + 1300, -1900, -450)) : go(Math.sign(u.x || 1) * (900 + 400 * s), this.ph === 1 ? -3000 + 300 * s : clamp(lead + 420, -3300, -700));
  }
  director(dt) {
    // 軍艦的聲納：潛艦靠得太近、又沒有深潛，就會被發現
    if (this.M.sea) for (const u of this.units) if (!u.dead && u.type === 'sub' && !(u.dive > 0) && !on(u, 'silent')) { const n = this.near(u, e => e.type === 'ship' && e.key !== 's071', HEAR); if (n) { if (!(u.seen > 0)) this.emit('msg', { t: `${u.faction === 'BLUE' ? '藍軍' : '紅軍'}潛艦被發現`, f: u.faction }); u.seen = Math.max(u.seen, 3); } }
    const S = this.stock, C = this.C, go = n => { this.ph = n; this.emit('phase', { n }); };
    if (this.ph === 1 && this.t >= C.ph[1]) { go(2); S.RED.land = 0; for (let i = 0; i < C.land; i++) { const u = this.put('s071', (i - (C.land - 1) / 2) * (C.land > 4 ? 460 : 620), FAR + 420 - (i % 2) * 260); u.lane = u.x; u.yaw = Math.PI; } } if (this.ph === 2 && (this.t >= C.ph[2] || this.units.some(u => u.dock))) go(3);
    for (const b of this.back) if (this.t >= b.t) { b.done = 1; const D = ARSENAL[b.k], B = D.faction === 'BLUE', x = this.rnd(700); if (D.type === 'jet') this.put(b.k, x, B ? 1300 : -4300, 700); else if (D.type === 'sam') this.put(b.k, b.x, B ? 1660 : FAR - 1150); else if (D.type === 'ship') this.put(b.k, Math.sign(x) * 900, B ? -420 : FAR + 420); else if (D.type === 'sub') this.put(b.k, Math.sign(x) * 1500, B ? -700 : FAR + 600); else this.put(b.k, clamp(b.x + this.rnd(150), -900, 900), 1120); } this.back = this.back.filter(b => !b.done);
    // 先遣隊：登陸艦來之前，兩棲車先上
    if ((this.vanT -= dt) <= 0) { this.vanT = 24; if (S.RED.veh > 0) { S.RED.veh--; this.put('z05', this.rnd(600), -420); } }
    if ((this.raidT -= dt) <= 0) { this.raidT = 38; const pick = L => L[Math.floor(this.rnd(0, L.length - .01))], b = this.units.filter(u => !u.dead && u.faction === 'BLUE' && (u.type === 'sam' || u.type === 'tank')), r = this.units.filter(u => !u.dead && u.key === 'hq9b'); for (let i = 0; i < 3 && b.length; i++) { const t = pick(b), h = i === 2; this.spawn(h ? 'df16' : 'cj10', h ? t.x + this.rnd(500) : this.rnd(1500), h ? FAR - 1600 : FAR - 700, h ? 3300 : 220, Math.PI).goal = t.id; } for (let i = 0; i < 2 && r.length; i++) { const t = pick(r); this.spawn('atacms', t.x + this.rnd(500), 1800, 3300, 0).goal = t.id; } this.emit('raid', {}); }
    if ((this.ammoT -= dt) <= 0) { this.ammoT = 7; for (const u of this.units) if (!u.dead) { const D = this.D(u); if (D.msl && u.msl < D.msl) u.msl++; if (u.ax && u.asm < u.ax && (u.am = (u.am || 0) + 1) >= 2) { u.am = 0; u.asm++; } if (u.cx && u.cm < u.cx && this.rnd(0, 1) < .3) u.cm++; } }
  }
  // 三方戰略要的結果：剩下的飛機、擊沉的登陸艦
  get res() { const c = this.tally(); return { b: c[0], r: c[3], sunk: this.sunk }; }
  judge() { if (this.breach >= this.need) return this.end('RED', `紅軍 ${this.need} 輛戰車突破防線`); if (this.t >= this.time) return this.end('BLUE', '灘頭守住了，時間到'); if (this.tally()[5] <= 0) this.end('BLUE', '紅軍登陸部隊全部被消滅'); }
}

export class JointView extends mix(FieldView) {
  setup() { super.setup(); this.cnt = this.tally(); }
  tally() { return this.cnt || super.tally(); }
  take(d) { super.take(d); const P = this.players.local, u = this.U(P.unit); if (!u) { if (!P.unit) this.on = 0; return; } P.mode = postOf(u); this.ev = this.ev.filter(e => e.e !== 'take' || e.own && e.u === u.id); if (this.on !== u.id) { this.on = u.id; this.emit('take', { p: 'local', u: u.id, own: 1 }); } }
  dispatch(q) { const P = this.players.local; if (q.type === 'TAKE' && !P.unit) P.mode = q.payload.mode; return super.dispatch(q); }
}
