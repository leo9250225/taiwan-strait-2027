// 紅軍主線：先搶三個空域的制空，登陸艦什麼時候出海由玩家決定；聯軍抵達前，登陸部隊占住一座城市的路口就贏。規則掛在 War 上，畫面掛在 Command 上
import { pill } from './guide.js';
import { lvs } from './lever.js';
import { dock, versus, cards, menVs, k2 } from './dock.js';
import { lvN, LVP, RATE } from './scale.js';
import { HC } from './street-sim.js';
import { AASim } from './aa-sim.js';
import { RED } from './redars.js';
import { svg } from './icons.js';
import { cut } from './media.js';
import { FRD, TWA } from './aid.js';
// 第一波要幾艘登陸艦才夠載一個營
export const NEED = 3;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), MID3 = { north: ['海峽北側', [119.3, 25.18], [120.48, 24.98], 0, 8], penghu: ['海峽中線', [118.95, 25.0], [119.92, 24.5], 1, 11], south: ['海峽南側', [117.9, 24.35], [119.0, 23.2], -1, 6] };
// 藍軍以守為主：戰機守在海峽中線，不飛到對岸；登陸艦出海時，從台灣岸上打雄風三型。MID3 是藍軍守的三條線：名稱、我軍起飛的基地、藍軍守的位置、守軍多幾架、打通後那個空域多掌握多少
// 登陸成功後要占的城市。p 地圖位置、k 守軍強弱、go 占住的好處
export const TAKE = {
  cn_tyap: { n: '桃園機場', im: 'img/ap_mrt.webp', p: [121.232, 25.078], k: 2, d: '守軍較少' }, cn_tyst: { n: '桃園車站', im: 'img/ty_br.webp', p: [121.313, 24.989], k: 0, d: '切斷鐵路' },
  cn_typz: { n: '平鎮', im: 'img/ty_hos_r.webp', p: [121.21, 24.93], k: 1, d: '切斷往台北的大路' },
  cn_dadao: { n: '大稻埕', im: 'img/dd_gaten.webp', p: [121.51, 25.06], k: -3, d: '沿淡水河進城' }, cn_raohe: { n: '饒河街夜市', im: 'img/st_alley.webp', p: [121.575, 25.051], k: -5, d: '沿基隆河進城' },
  kh_port: { n: '高雄港', im: 'img/sp_kport.webp', p: [120.29, 22.6], k: 0, d: '讓後續部隊進港卸載', aa: ['kaohsiung', 'kport'] }, kh_city: { n: '高雄市區', im: 'img/sp_kcity.webp', p: [120.31, 22.62], k: -3, d: '控制港口旁的大路', aa: ['kaohsiung', 'kcity'] }
};
// 登陸灘頭，紅軍自己選。more：守在那裡的台軍戰車比 16 輛多幾輛；h：開過去多花幾小時；t：上岸以後能打的地方；site：戰車戰場的地景
export const LDZ = {
  zw: { n: '竹圍沙灘', c: '桃園', im: 'img/sp_zsand.webp', p: [121.24, 25.12], from: [119.7, 24.95], more: 0, h: 0, d: '離台北最近', t: ['cn_tyap', 'cn_tyst', 'cn_dadao', 'cn_raohe'], site: 'zhuwei', mini: 'zsand', lx: -560 },
  nan: { n: '南寮海灘', c: '新竹', im: 'img/sp_nan.webp', p: [120.92, 24.85], from: [119.5, 24.75], more: -2, h: 4, d: '守軍少，慢 4 小時', t: ['cn_typz', 'cn_tyst'], site: 'hsinchu', mini: 'nan' },
  kh: { n: '高雄港旁海灘', c: '高雄', im: 'img/sp_kquay.webp', p: [120.26, 22.6], from: [118.9, 22.7], more: 1, h: 2, d: '守軍多，能搶港口', t: ['kh_port', 'kh_city'], site: 'kaohsiung', mini: 'kquay' }
};
// 選空域卡片上的圖：澎湖看島，北邊是新竹的幻象，南邊是台南的戰機
const ZIM = { penghu: 'img/bg_penghu.webp', north: 'img/j_m2000.webp', south: 'img/j_f16v.webp' };
// 三個空域台軍各派多少：澎湖是門戶，守得最多。上一回合打過的地方會加派，其他地方變少
const GAR = { penghu: 1, north: .8, south: .66 };
// 空戰打贏加多少、打輸扣多少、沒打的空域每回合掉多少
export const AZ = { base: 9, per: .9, lose: 13, fade: 2, g: 1.3 };
// 五場關鍵戰。p 鏡頭、from→to 箭頭、foe 是不是藍軍出手
export const CNB = {
  base: { h: '台軍戰機擋在海峽中線', im: 'ship', cap: '055 驅逐艦　', wait: '先打通海峽中線' },
  conv: { p: { x: 122.6, y: 23.9 }, from: [121.4, 21.6], to: [122.5, 23.75], n: '鷹擊-18', h: '美軍運補船隊開往花蓮', im: 'ship', cap: '055 驅逐艦　花蓮外海', wait: '先攔運補船隊' },
  esc: { foe: 1, p: { x: 119.95, y: 24.75 }, from: [120.72, 24.62], to: [119.8, 24.8], n: '雄風三型', h: '登陸艦隊出海，台軍從岸上發射雄風三型', im: 'ship', cap: '055 驅逐艦　掩護登陸艦隊', wait: '先護住登陸艦隊' },
  beach: { p: { x: 120.75, y: 24.95 }, from: [119.5, 24.75], to: [120.95, 25.08], n: '登陸艦隊', h: '登陸艦隊抵達桃園外海', im: 'land', cap: '兩棲車下水，衝向灘頭', wait: '先打登陸戰' },
  street: { p: { x: 121.4, y: 25.03 }, from: [121.0, 25.2], n: '登陸部隊', h: '灘頭站穩了，台軍正要反攻', cap: '趕往', wait: '先占住路口' }
};
export const Atk = {
  atkInit() { const s = this.s; s.ck ??= {}; s.ld ??= 'zw'; s.tgt ??= ''; s.hit ??= ''; if (s.phase === 'plan' && s.plan?.length && s.plan.length < 3) this.atkGar(); s.tk ??= {}; s.fl ??= { sunk: 0 }; this.redInit(); },
  atkPlan(k) { const s = this.s; if (k === 'blitz') { s.hours -= 6; for (const z in s.zones) s.zones[z] = clamp(s.zones[z] + 9, 0, 100); } if (k === 'siege') s.supply += 1; if (k === 'feint') { s.hours += 6; for (const z in s.zones) s.zones[z] = clamp(s.zones[z] - 3, 0, 100); } if (k !== 'blitz') this.plan(); },
  // 藍軍這回合派多少：封鎖讓飛機和油料變少，佯動把主力騙去東岸
  get atkK() { const s = this.s; return s.doc === 'siege' ? +(globalThis.process?.env?.SG || .76) : s.doc === 'feint' && s.turn < 3 ? +(globalThis.process?.env?.FT || .45) : 1; },
  /* ---------- 選戰場：三個空域都有台軍守，紅軍每回合挑一處打 ---------- */
  atkGar() {
    const s = this.s, ks = Object.keys(this.C.zones), T = (this.C.size + s.turn * .55 + this.rnd() * 3) * this.atkK * AZ.g, cap = s.red.f / RATE[s.lv] / 3;
    s.tgt = ''; s.plan = cap < 1 ? [] : ks.map(z => { const n = Math.max(2, Math.round(Math.min(cap * 1.6, 13, T * GAR[z] * (.88 + this.rnd() * .24) * (!s.hit ? 1 : s.hit === z ? 1.25 : .9)))), j20 = Math.round(n * (.2 + this.rnd() * .25)), q = { z, j20, j16: n - j20, m: [n - j20, j20], o: 0, lo: n, hi: n }; if (s.lv !== 'mid') this.fit(q); return q; });
  },
  // 有派戰機去的地方才會打起來
  atkHits() { const s = this.s, L = s.plan.filter(p => this.at(p.z).some(k => !this.C.units[k].sea)); s.hit = L[0]?.z || ''; return L; },
  atkGain: n => Math.round(AZ.base + n * AZ.per),
  // 這回合沒打的空域，台軍補回來一點
  atkFade() { const s = this.s; for (const z in s.zones) if (!s.battles.some(b => b.z === z)) s.zones[z] = Math.max(Math.min(5, s.zones[z]), s.zones[z] - AZ.fade); },
  // 派去 z 的勝算，add 是再多派一支
  atkP(z, add) { const s = this.s, p = this.intel(z), U = s.units, at = Object.entries(U).map(([k, u]) => [u, u.at]); if (!p) return 0; for (const [k, u] of Object.entries(U)) u.at = k === add ? z : u.to || u.at; const o = this.odds({ ...p, n0: p.j16 + p.j20 }); for (const [u, a] of at) u.at = a; return o; },
  // 參謀排兵：全部先回基地，再一支一支加派到有把握為止；軍艦有飛彈就跟著去
  atkSend(z) {
    const s = this.s, U = s.units, C = this.C.units, J = Object.keys(C).filter(k => !C[k].sea && U[k].n > 0); s.tgt = z; for (const k of Object.keys(C)) this.order(k, C[k].b); for (const k in C) if (C[k].sea && U[k].n > 0 && U[k].am > 5 && k === this.C.sea) this.order(k, z); let o = 0;
    for (const tired of [0, 1]) while (o < (tired ? 50 : 76)) { const L = J.filter(k => (U[k].to || U[k].at) !== z && (tired || U[k].fat < 3)).map(k => [k, this.atkP(z, k)]).sort((a, b) => b[1] - a[1]); if (!L.length || L[0][1] <= o + 2) break; this.order(L[0][0], z); o = L[0][1]; } return o;
  },
  // 參謀建議打哪裡：勝算、打贏能拿多少、那個空域有多重要
  atkBest() {
    const s = this.s, keep = Object.fromEntries(Object.entries(s.units).map(([k, u]) => [k, u.to])), t = s.tgt; let best = '', v = -1e9; this.oz = {}; for (const p of s.plan) { const o = (this.oz[p.z] = this.atkSend(p.z)) / 100, n = p.j16 + p.j20, x = (o * Math.min(this.atkGain(n), 100 - s.zones[p.z]) - (1 - o) * AZ.lose) * (this.C.zones[p.z].w + (s.zones[p.z] < 30 ? .25 : 0)); if (x > v) { v = x; best = p.z; } }
    for (const [k, u] of Object.entries(s.units)) u.to = keep[k]; s.tgt = t; this.ob = best; this.ot = s.turn; return best;
  },
  atkAuto() { const z = this.atkBest(); if (z) this.atkSend(z); },
  // 第幾回合起登陸艦可以出海
  get atkFrom() { return this.s.doc === 'siege' ? 5 : 4; },
  get atkShips() { return this.s.rs.s071; },
  get atkWhy() { const s = this.s; return s.phase !== 'plan' || s.over ? '現在不行' : this.atkShips < NEED ? '登陸艦不夠' : s.turn < this.atkFrom ? `第 ${this.atkFrom + 1} 回合起` : ''; },
  atkLaunch() { if (this.atkWhy) return false; this.atkTo('esc'); return true; },
  atkTo(w) { const s = this.s; s.phase = 'land'; s.what = w; s.plan = []; if (w === 'base') { s.bz ??= Object.keys(s.zones).sort((a, b) => s.zones[a] - s.zones[b])[0]; } },
  atkJudge() {
    const s = this.s, C = this.C, over = (win, t, d) => { s.over = { win, t, d }; }, down = Object.keys(C.zones).find(k => s.zones[k] <= 0), jets = Object.keys(C.units).reduce((a, k) => a + (C.units[k].sea ? 0 : s.units[k].n), 0);
    if (down) over(false, `${C.zones[down].n}沒有搶下`, C.down[down]); else if (this.air < 25) over(false, '失去制空權', '三個空域都壓不住，登陸艦隊不敢出海。'); else if (!jets) over(false, '戰機耗盡', '沒有戰機掩護，登陸行動取消。');
    else if (s.hours <= 0) over(false, ...C.end.time); else if (this.atkShips < NEED && s.land !== 1) over(false, '登陸艦隊不足', '剩下的登陸艦載不動第一波部隊，行動中止。');
    else if (!s.ck.base && s.turn >= 1) return this.atkTo('base'); else if (!s.ck.conv && s.turn >= 3) return this.atkTo('conv'); else if (s.hours <= 18 && s.turn >= this.atkFrom) return this.atkTo('esc');
    if (s.over) s.phase = 'over'; else this.plan();
  },
  /* ---------- 關鍵戰 ---------- */
  // 敵機幾架、我軍飛彈幾枚
  atkFoe() { if (this.s.what === 'street') { const n = { easy: 8, mid: 9, hard: 11 }[this.s.lv] || 9; return { n, j16: n, j20: 0 }; } const n = this.s.what === 'esc' ? lvN(9, this.s.lv) : ({ easy: 9, mid: 10, hard: 13 }[this.s.lv] || 10) + (MID3[this.s.bz]?.[3] || 0); return { n, j16: n, j20: 0 }; },
  atkOdds() {
    const s = this.s, D = LVP[s.lv] * 1.4, sea = s.units.s055.n * 5 + s.units.s052.n * 3; if (s.what === 'base') return Math.round(clamp(60 - (MID3[s.bz]?.[3] || 0) * 4 + D, 10, 90)); if (s.what === 'conv') return Math.round(clamp(42 + sea + D, 10, 90)); if (s.what === 'esc') return Math.round(clamp(20 + sea + this.air * .45 + D, 10, 92));
    if (s.what === 'street') return Math.round(clamp({ easy: 62, mid: 48, hard: 34 }[s.lv] + (TAKE[s.city]?.k || 0) * 1.5, 10, 90)); return Math.round(clamp(this.air * .78 + Math.min(8, this.atkShips) * 2 - 6 - LDZ[s.ld].more * 2 + (this.frd.done.para ? 6 : 0) + D, 10, 90));
  },
  // 登陸戰雙方火力：制空越高、登陸艦越多，越容易上岸
  // 玩家自己開 05 式兩棲步戰車搶灘：難度越高，守軍火力越強（node tests/redbeach.mjs 量過，普通玩家約 65／40／15）
  get atkDuel() { const p = this.atkPunch, [b, r] = { easy: [1.25, .9], mid: [1.65, .75], hard: [2.4, .57] }[this.s.lv] || [1.65, .75]; return { BLUE: +(p.BLUE * b).toFixed(3), RED: +(p.RED * r).toFixed(3) }; },
  get atkPunch() { const a = clamp(this.air, 35, 90) - 60, q = clamp(this.atkShips - 5, -3, 3); return { BLUE: +(.45 - a * .003 - q * .012).toFixed(3), RED: +(1.6 + a * .012 + q * .05 + (this.frd.done.para ? .12 : 0)).toFixed(3) }; },
  atkWorld() { const s = this.s; return { Initial_Air_Control: this.air, Taiwan_Air_Defense: s.red.f < this.C.rf * .35 ? 'DAMAGED' : s.red.f < this.C.rf * .65 ? 'FATIGUED' : 'INTACT', Red_Ammo_Stockpile: clamp(Math.round(s.rs.phl / this.redCap('phl') * 100), 40, 100), Coalition_Response_Hours: s.hours }; },
  atkDone(win, how = 'self', r = {}) {
    const s = this.s, w = s.what, all = d => { for (const k in s.zones) s.zones[k] = clamp(s.zones[k] + d, 1, 100); }, log = (z, t, d, k = []) => { s.log = [{ z, win, how, t, d }, ...k]; }; if (s.phase !== 'land') return; s.phase = 'plan';
    if (w === 'base') { s.ck.base = win ? 1 : 2; const z = s.bz, N = MID3[z][0]; if (win) { const k = lvN(5, s.lv); s.red.f = Math.max(0, s.red.f - k); s.red.lost += k; s.zones[z] = clamp(s.zones[z] + MID3[z][4], 0, 100); } else { s.zones[z] = clamp(s.zones[z] - 10, 1, 100); for (const k of ['j16', 'su35']) { const u = s.units[k], n = Math.min(u.n, 2); u.n -= n; s.blueLost += n; } } log(z, win ? `${N}打通了` : `${N}沒打通`, win ? `${this.C.zones[z].n}掌握度 +${MID3[z][4]}` : `我軍損失 4 架戰機，${this.C.zones[z].n}掌握度 -10`); }
    else if (w === 'conv') { s.ck.conv = win ? 1 : 2; s.hours = Math.max(1, s.hours + (win ? 6 : -6)); log('north', win ? '運補船隊折返' : '運補船隊抵達花蓮', win ? '聯軍晚 6 小時到' : '聯軍早 6 小時到'); }
    else if (w === 'esc') { s.esc = win ? 1 : 2; const n = Math.min(this.atkShips, win ? 0 : 2); this.redTake('s071', n); s.hours = Math.max(1, s.hours - 2); log('penghu', win ? '登陸艦隊通過海峽' : `登陸艦沉了 ${n} 艘`, win ? '一艘都沒少' : `還剩 ${this.atkShips} 艘`); if (this.atkShips >= NEED) { this.atkTo('beach'); return; } }
    else if (w === 'beach') { const B = LDZ[s.ld]; s.hours = Math.max(0, s.hours - B.h); const n = Math.min(this.atkShips, win ? 1 : 3); this.redTake('s071', n); this.redTake('phl', 10); s.try = (s.try || 0) + 1; s.hours = Math.max(0, s.hours - (win ? 2 : 6)); if (win) { s.land = 1; log(s.ld === 'kh' ? 'south' : 'north', `${B.n}搶灘成功`, '接著選一個地方占住'); this.atkTo('street'); s.city = ''; return; } all(-5); log(s.ld === 'kh' ? 'south' : 'north', `${B.n}沒有打下來`, `登陸艦損失 ${n} 艘，還剩 ${this.atkShips} 艘`); }
    else if (w === 'street') { const T = TAKE[s.city]; s.tk[s.city] = win ? 1 : 2; if (win) { s.log = [{ z: 'north', win, how, t: `占住${T.n}`, d: '後續部隊開始上岸' }]; s.over = { win: true, t: this.C.end.goal[0], d: `登陸部隊占住${T.n}。${this.C.end.goal[1]}` }; s.phase = 'over'; return; } s.hours = Math.max(0, s.hours - 6); const again = Object.keys(s.tk).length < 2 && this.atkCities().length > 0 && s.hours > 0; log('north', `${T.n}沒有占住`, again ? '部隊退回灘頭，還能再打一處' : '部隊被趕回海上'); s.city = ''; if (again) { this.atkTo('street'); return; } s.over = { win: false, t: s.hours > 0 ? '登陸部隊被趕回海上' : this.C.end.time[0], d: s.hours > 0 ? '兩處都沒有占住，灘頭撐不下去。' : this.C.end.time[1] }; s.phase = 'over'; return; }
    this.atkJudge();
  },
  // 交給參謀：還沒選城市就挑守軍最少的
  atkStaff() { const s = this.s; if (s.what === 'street' && !TAKE[s.city]) s.city = this.atkCities()[0]; const w = this.rnd() * 100 < this.atkOdds(); this.atkDone(w, 'staff'); return w; },
  atkCities() { return LDZ[this.s.ld].t.filter(k => !this.s.tk[k]).sort((a, b) => TAKE[b].k - TAKE[a].k); }
};
export const AtkUI = {
  atkB() { const s = this.war.s, B = CNB[s.what]; if (s.what === 'base') { const [n, from, to] = MID3[s.bz]; return { ...B, p: { x: from[0] * .15 + to[0] * .85 + .1, y: from[1] * .15 + to[1] * .85 }, from, to: [0, 1].map(i => from[i] + (to[i] - from[i]) * .74), hold: to, c: this.war.atkFoe().n, n: '', cap: B.cap + n }; } if (s.what === 'beach') { const L = LDZ[s.ld]; return { ...B, p: { x: L.p[0] * .7 + L.from[0] * .3, y: L.p[1] * .7 + L.from[1] * .3 }, from: L.from, to: L.p, cap: `兩棲車下水，衝向${L.n}` }; } if (s.what === 'street') { const c = TAKE[this.ck] || TAKE[this.war.atkCities()[0]], z = LDZ[s.ld].p; return { ...B, p: c ? { x: (c.p[0] + z[0]) / 2, y: (c.p[1] + z[1]) / 2 } : B.p, from: z, to: c ? c.p : TAKE.cn_tyap.p, im: '', src: c?.im, cap: B.cap + (c?.n || '') }; } return B; },
  atkUI() {
    const w = this.war, s = w.s, k = s.what, B = this.atkB(), p = w.atkOdds(), q = w.atkFoe(), go = (t, on = 1) => dock({ a: 'atstaff', p }, { a: 'atgo', on, t }, k2('atco', '找朋友一起打'));
    const last = s.log.map(l => `<div class="lg ${l.win ? 'ok' : 'bad'}"><b>${l.t}</b></div>`).join(''), H = `<h2 class="r">${B.h}</h2>`;
    if (k === 'base') return `${H}${versus(['F-16V', q.n, '架', `守在${MID3[s.bz][0]}`], ['海紅旗-9B', this.atkAmmo(), '枚', '沒打通，少 4 架戰機'])}${pill(`選一段打過去，打通後<b>${w.C.zones[s.bz].n} +${MID3[s.bz][4]}%</b>`)}${cards(Object.entries(MID3).map(([v, M]) => { const b = s.bz; s.bz = v; const o = w.atkOdds(), n = w.atkFoe().n; s.bz = b; return { a: 'atb', v, im: ZIM[v], n: M[0], d: `台軍 ${n} 架<br>勝算 ${o}%`, on: v === b }; }), 'tall')}${lvs()}${go(`打通${MID3[s.bz][0]}`)}`;
    if (k === 'conv') return `${H}${versus(['美軍運補船隊', 5, '艘', '油輪、運輸船，兩艘護衛'], ['鷹擊-18', 24, '枚', `055 驅逐艦 ${s.units.s055.n} 艘`])}${pill('攔下來，聯軍<b>晚 6 小時</b>到')}${lvs()}${go('親自攔船隊')}`;
    if (k === 'esc') return `${H}${versus(['雄風三型', q.n, '枚', '從台灣岸上發射'], ['登陸艦', w.atkShips, '艘', '沒擋住就沉 2 艘'])}${pill('用<b>海紅旗-9B</b>攔下飛彈，護住登陸艦')}${lvs()}${go('親自護航')}`;
    if (k === 'beach') return `${H}${versus(['台軍戰車', 16 + LDZ[s.ld].more, '輛', `守在${LDZ[s.ld].n}`], ['登陸車', 20, '輛', `衝過 <u class="g">5</u> 輛就上岸`])}${last}${pill(w.air >= 60 ? `制空 ${w.air}%，<b>空中有掩護</b>` : `制空只有 ${w.air}%，<b>上岸比較難</b>`)}${cards(Object.entries(LDZ).map(([v, Q]) => { const b = s.ld; s.ld = v; const o = w.atkOdds(); s.ld = b; return { a: 'atl', v, im: Q.im, n: Q.n, d: `${Q.d}<br>勝算 ${o}%`, on: v === b }; }), 'tall')}${lvs()}${go(`搶灘${LDZ[s.ld].n}`)}`;
    const L = w.atkCities(); if (!L.includes(this.ck)) this.ck = L[0]; const c = this.ck, T = TAKE[c], [hn, hg, hl] = HC[s.lv] || HC.easy; s.city = c; const pp = w.atkOdds(), q3 = T.aa && w.atkFoe();
    return `${H}${T.aa ? versus(['台軍戰機', q3.n, '架', `飛來搶回${T.n}`], ['紅旗-9B', this.atkAmmo(), '枚', '護住上岸的部隊']) : menVs(hn, hg, 6, hl)}${last}${pill(`先占住<b>${T.n}</b>，${T.d}`)}${cards(LDZ[s.ld].t.map(v => { const q = TAKE[v]; s.city = v; const o = w.atkOdds(), no = !!s.tk[v]; return { a: 'atc', v, im: q.im, n: q.n, d: no ? '沒有占住' : `${q.aa ? '防空戰' : '巷戰'}　勝算 ${o}%`, on: v === c, no, rec: v === L[0] }; }))}${(s.city = c, lvs())}${dock({ a: 'atstaff', p: pp }, { a: 'atgo', t: `占住${T.n}` }, k2('atco', '找朋友一起打'))}`;
  },
  atkAmmo() { const q = this.war.atkFoe(), K = q.n, d = this.war.s.what === 'esc' ? 'drone' : 'air'; return Math.max(Math.round(K * (d === 'air' ? 2.4 : 1.8)), AASim.least?.(this.war.s.what === 'street' ? 'hq9b' : 'hq9s', d, K, K) || 0); },
  // 選這回合要打的空域：點卡片或直接點地圖，參謀照著派戰機，想換再點機隊
  atkPick(z) { const w = this.war; if (!w.intel(z)) return; w.atkSend(z); this.sel = this.rep = null; this.pz = null; this.save(); this.o.snd.tone(620, .07, .06, 'sine'); this.ui(); this.aim(); },
  atkCards() { const w = this.war, s = w.s, p = this.foc; if (!w.oz || w.ot !== s.turn) w.atkBest(); return cards(s.plan.map(q => ({ a: 'atz', v: q.z, im: ZIM[q.z], n: this.Z[q.z].n, d: `台軍 ${q.j16 + q.j20} 架<br>勝算 ${Math.min(98, q === p && this.mine(q.z) ? w.atkP(q.z) : w.oz[q.z] || 0)}%`, on: q === p, rec: q.z === w.ob })), 'tall'); },
  atkPlanUI(last) {
    const w = this.war, s = w.s, p = this.foc, n = p.j16 + p.j20, go = Object.entries(s.units).filter(([k, u]) => !this.U[k].sea && u.n > 0 && (u.to || u.at) === p.z), o = go.length ? w.atkP(p.z) : 0, up = Math.min(w.atkGain(n), 100 - Math.round(s.zones[p.z]));
    this.ptip = go.length ? `打贏 <b>+${up}%</b>，打輸 <b>−${AZ.lose}%</b>` : '還沒派戰機，<b>點下面的機隊</b>';
    return `<div class="ph0 atp">${last || (this.wide ? '' : '<p class="ath">這回合要打哪一處？<b>由你選</b></p>')}${this.wide ? '' : this.atkCards()}${versus(['台軍戰機', n, '架', `守在${this.short(p.z)}`], ['我軍戰機', this.mine(p.z), '架', go.length ? `勝算 <u class="g">${o > 98 ? '98%+' : o + '%'}</u>` : '還沒派'])}${pill(this.ptip)}${this.atkBtn()}${lvs()}</div>`;
  },
  // 還沒選的地方，地圖上用小圈標出來
  atkDots(g) { const s = this.war.s, k = s.what, L = k === 'base' ? Object.entries(MID3).filter(([v]) => v !== s.bz).map(([, M]) => [M[0], M[2]]) : k === 'beach' ? Object.entries(LDZ).filter(([v]) => v !== s.ld).map(([, Q]) => [Q.n, Q.p]) : k === 'street' ? LDZ[s.ld].t.filter(v => v !== this.ck && !s.tk[v]).map(v => [TAKE[v].n, TAKE[v].p]) : []; g.font = '700 13px "Noto Sans TC",sans-serif'; for (const [n, p] of L) { const x = this.X(p[0]), y = this.Y(p[1]); g.strokeStyle = '#ffd98a'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 7, 0, 7); g.stroke(); g.fillStyle = '#ffe9c0'; g.shadowColor = '#000'; g.shadowBlur = 6; g.fillText(n, x, y + 19); g.shadowBlur = 0; } },
  atkLook() { const B = this.atkB(); return this.look(B.p, this.war.s.what === 'street' ? this.wide ? 1.6 : 2.2 : this.wide ? 1.12 : 1.45); },
  atkAct(a, v) {
    const w = this.war, s = w.s, k = s.what; if (a === 'ars' || a === 'aid' || a === 'aask') { this.hact(a, v); return 1; } if (a === 'go' || a === 'advise') this.ars = 0; if (a === 'launch') { if (w.atkLaunch()) { this.ars = 0; this.o.snd.tone(150, .5, .14, 'sawtooth'); this.after(); } return 1; } if (s.phase === 'plan') { if (a === 'atz') { this.atkPick(v); return 1; } if (a === 'advise') { const z = s.tgt || w.atkBest(); if (z) w.atkSend(z); this.save(); this.execute(); return 1; } } if (s.phase !== 'land') return 0; if (a === 'atb' || a === 'atl') { s[a === 'atb' ? 'bz' : 'ld'] = v; this.save(); this.o.snd.tone(700, .05, .05, 'sine'); this.ui(); this.glide(this.atkLook(), .4); return 1; } if (a === 'atc') { this.ck = v; this.o.snd.tone(700, .05, .05, 'sine'); this.ui(); return 1; }
    if (a === 'atstaff') { const B = this.atkB(); if (k === 'street') s.city = this.ck; w.atkStaff(); this.save(); this.cutting = 1; cut(document.body, B.src || this.K.M[B.im], () => { this.cutting = 0; this.after(); }, B.cap, this.tag(k === 'beach' || k === 'street' ? 4 : 2)); return 1; }
    if (a !== 'atgo' && a !== 'atco') return 0; this.atkGo(a === 'atco'); return 1;
  },
  atkCfg() {
    const w = this.war, s = w.s, k = s.what, h = w.clock.h, sea = h === 12 ? 'ocean_d' : h === 0 ? 'ocean_n' : 'ocean', q = w.atkFoe();
    if (k === 'base') return { aa: { go: 1, w: 'hq9s', kind: 'air', j16: q.j16, j20: q.j20, n: q.n, n0: q.n, ammo: this.atkAmmo(), where: MID3[s.bz][0], sea, ez: [.15, 1, .6], lx: 1, lim: [2, 3, 2] } };
    if (k === 'conv') return { aa: { go: 1, w: 'yj18s', kind: 'fleet', v: ['l', 'l', 'l', 'e', 'e'].map(t => ({ t, hp: 2 })), n: 5, n0: 5, ammo: 24, where: '花蓮外海', sea } };
    if (k === 'esc') return { aa: { go: 1, w: 'hq9s', kind: 'drone', cj: 1, n: q.n, n0: q.n, lim: [1, 2, 2], ammo: this.atkAmmo(), where: '台灣海峽', sea } };
    if (k === 'street' && TAKE[this.ck]?.aa) { const [site, mini] = TAKE[this.ck].aa; return { aa: { go: 1, w: 'hq9b', kind: 'air', j16: q.j16, j20: q.j20, n: q.n, n0: q.n, ammo: this.atkAmmo(), where: TAKE[this.ck].n, site, mini, sea } }; } if (k === 'street') { const n = 15; return { street: 1, main: 1, city: this.ck, n, jav: this.ck === 'cn_dadao' ? 1 : 0, lv: s.lv, h }; } return null;
  },
  atkGo(co) {
    const w = this.war, s = w.s, k = s.what, B = this.atkB(), at = B.p; if (k === 'street') s.city = this.ck; this.save();
    if (k === 'beach' && co) return this.o.coop().story({ tank: { side: 'RED', p: w.atkPunch.RED / 1.6, where: LDZ[s.ld].n, more: LDZ[s.ld].more, site: LDZ[s.ld].site, mini: LDZ[s.ld].mini }, done: win => { w.atkDone(!!win); this.show(at); } }, B.cap);
    if (k === 'beach') return this.away(this.K.M.land, B.cap, 4, { side: 'RED', mode: 'DUEL_ONLY', world: w.atkWorld(), bias: w.atkDuel, site: LDZ[s.ld].site, mini: LDZ[s.ld].mini, more: LDZ[s.ld].more, lx: LDZ[s.ld].lx, lead: 'z05', done: win => { w.atkDone(!!win); this.show(at); } });
    const c = { ...this.atkCfg(), done: r => { const win = r ? !!r.win : w.rnd() * 100 < w.atkOdds(); w.atkDone(win, r ? 'self' : 'staff'); this.show(at); } }; if (co) return this.o.coop().story(c, B.cap); this.away(B.src || this.K.M[B.im], B.cap, k === 'street' ? 4 : 2, c);
  },
  // 登陸按鈕：制空夠了才建議，不夠也可以硬上
  atkBtn() { const w = this.war, y = w.atkWhy; return `<button class="lnch${y ? '' : ' on'}" data-a="launch" ${y ? 'disabled' : ''}>${svg('ship')}<b>登陸艦隊出海</b><small>${y || (w.air >= 60 ? '制空夠了，可以登陸' : `制空 ${w.air}%，到 60% 較有把握`)}</small></button>`; },
  // 紅軍彈藥：打掉一個少一個
  atkArs() { const t = (k, i, n) => `<button data-a="${k}" aria-pressed="${this.ars === k}">${svg(i)}${n}</button>`; return `<div class="atab">${t('ars', 'msl', '彈藥庫')}${t('aid', 'aid', '友邦支援')}<button class="btn ax" data-a="${this.ars}" data-v="x" aria-label="關閉">✕</button></div>${this.ars === 'aid' ? this.frdUI() : this.redUI()}`; },
  // 友邦支援：由易到難，只能牽制；下面寫台灣那邊談成了什麼
  frdUI() {
    const w = this.war, f = w.frd, r = this.aidR, best = w.frdBest(), T = Object.keys(TWA).filter(k => f.tw[k]);
    return `${pill(best ? `友邦只幫忙牽制，這回合先找<b>${FRD[best].n}</b>` : '友邦只幫忙牽制，<b>每回合請求一次</b>')}<ul class="ars aid frd">${Object.entries(FRD).map(([k, A], i) => { const why = w.frdWhy(k), p = w.frdOdds(k), me = r?.k === k, wait = me && !r.end, done = f.done[k]; return `<li data-k="${k}" class="${wait ? 'wait' : me ? r.ok ? 'yes' : 'no' : ''}${done ? ' done' : ''}${why && !me && !done ? ' off' : ''}"><i class="fic">${i + 1}</i><b>${A.n}</b><span>${A.d}</span>${wait ? '<em class="wvs"><i></i><i></i><i></i><i></i><i></i></em><em class="st">呼叫中</em>' : me ? `<em class="st">${r.ok ? '同意' : '這次沒談成'}</em>` : why ? `<em class="st">${done ? '支援中' : why}</em>` : `<button class="btn ask${best === k ? ' rec' : ''}" data-a="aask" data-v="${k}">請求<small>成功率 ${p}%</small></button>`}</li>`; }).join('')}</ul>${T.length ? `<div class="ht"><h3>台灣找到的盟軍</h3></div><ul class="ars aid frd">${T.map(k => `<li class="off"><i class="fic b">盟</i><b>${TWA[k].n}</b><span>${TWA[k].d}</span></li>`).join('')}</ul>` : ''}<p class="fine">聯軍還有 ${w.s.hours} 小時到。成功率是遊戲設定。</p>`;
  }
};
