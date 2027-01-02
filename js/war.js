// 指揮中心的戰局：回合制，一回合 6 小時。純邏輯，不碰畫面，可在 Node 執行
import { Hog, ARMS } from './hog.js';
import { Oki } from './oki.js';
import { Front } from './front.js';
import { AidMix, FrdMix, TwpMix } from './aid.js';
import { OpsMix } from './ops.js';
import { RedMix } from './redars.js';
import { Atk, AZ } from './cnline.js';
import { lvN, RATE, KQ, LVP } from './scale.js';
// 每個陣營各存一份進度
const LOST = '船團抵達前，防線失守';
export const saveKey = side => ({ US: 'warUS', CN: 'warCN' })[side] || 'war';
export const HOURS = 72, SAMMAX = 25, STEP = 6, LANDAT = 18;
// 兩個陣營共用同一套規則，差異全部寫在這裡。units.q 是空戰能力（TW 相對 F-16V、US 相對 F/A-18E）；red 的 j16、j20 是「主力／精銳」兩個欄位
export const SIDES = {
  TW: {
    bases: { hualien: ['花蓮', 121.61, 24.02], hsinchu: ['新竹', 120.94, 24.82], taichung: ['台中', 120.62, 24.26], zuoying: ['左營', 120.27, 22.7], suao: ['蘇澳', 121.87, 24.59] },
    zones: { penghu: { n: '澎湖空域', x: 119.45, y: 23.62, r: .5, w: .46, k: 1.3, sam: 'c' }, north: { n: '北部海空域', x: 120.95, y: 25.62, r: .46, w: .28, k: 1, sam: 'n' }, south: { n: '西南空域', x: 119.22, y: 22.25, r: .46, w: .26, k: .9, sam: 's' } }, z0: { penghu: 58, north: 76, south: 62 },
    units: {
      f16v: { n: 'F-16V', b: 'hualien', c: 8, q: 1, w: 'AIM-120', img: 'img/j_f16v.webp' }, m2000: { n: '幻象 2000-5', b: 'hsinchu', c: 6, q: .86, w: 'MICA', img: 'img/j_m2000.webp' },
      idf: { n: '經國號', b: 'taichung', c: 6, q: .78, w: '天劍二型', img: 'img/j_idf.webp' }, tuo: { n: '沱江級', b: 'zuoying', on: 'penghu', c: 2, sea: 1, q: 0, w: '海劍二', am: 32, as: 24, img: 'img/u_tuo.webp' },
      kh6: { n: '光華六號', b: 'zuoying', c: 4, sea: 1, q: 0, w: '雄風二型', as: 16, img: 'img/u_kh6.webp' }, kee: { n: '基隆級', b: 'suao', c: 2, sea: 1, q: 0, w: '標準二型', am: 20, as: 8, img: 'img/u_kee.webp' }
    }, sea: 'tuo', hog: 1, luck: .5, lead: ['f16v', 'm2000', 'idf'],
    sn: '天弓三型', ss: '天弓', sams: { n: ['北部天弓三型', 121.42, 25.02], c: ['中部天弓三型', 120.5, 24.1], s: ['南部天弓三型', 120.33, 22.78] },
    red: { j16: { k: 'j16', n: '殲-16', q: 1 }, j20: { k: 'j20', n: '殲-20', q: 1.3 } }, fields: { north: ['龍田', 119.45, 25.58], penghu: ['惠安', 118.8, 25.03], south: ['漳州', 117.75, 24.45] }, ace: { me: 'f16v', foe: 'j20' }, rf: 90, size: 9.8,
    plans: { shield: { n: '台灣之盾', t: '守機場和城市', g: '敵機、飛彈很難進來', b: '陣地固定，會被鎖定', u: '守住桃園機場就較肯來', im: 'tk3_fire' }, porcupine: { n: '刺蝟反擊', t: '開飛彈車打登陸艦', g: '紅軍還沒上岸就先打', b: '防空較弱，城市會受損', u: '每擊沉一艘，早 1 小時', im: 'u_harp' }, resilience: { n: '韌性動員', t: '疏散、搶修、求援', g: '部隊自動打，較省事', b: '損失多，失守要打巷戰', u: '最早到，約 60～66 小時', im: 'rhbx' } },
    steps: [['決策', 'm_camp'], ['部署', 'm_cmd'], ['出擊', 'm_fly'], ['纏鬥', 'm_dog'], ['守灘', 'm_field']], final: 'beach', frAt: 4,
    down: { penghu: '紅軍掌握澎湖上空，海峽的門戶被打開。', north: '台北上空失去掩護，聯軍的北側航線被切斷。', south: '左營與南部機場暴露在紅軍火力下。' }, end: { time: ['聯軍抵達', '你守住了海峽的天空，聯軍艦隊從東側進場。'], red: ['紅軍停止出擊', '紅軍戰機損失過重，暫停空中攻勢。'] }
  },
  US: {
    bases: { cvn: ['華盛頓號', 124.94, 23.35], izumo: ['出雲號', 124.75, 24.6], naha: ['那霸', 127.65, 26.2] },
    zones: { east: { n: '花蓮外海', x: 122.9, y: 23.75, r: .5, w: .44, k: 1.3, sam: 'c', hurt: 11 }, north: { n: '與那國北側', x: 123.15, y: 25.45, r: .46, w: .3, k: 1, sam: 'n', hurt: 6 }, bashi: { n: '巴士海峽', x: 121.6, y: 21.98, r: .44, w: .26, k: .9, sam: 's', hurt: 6, noace: 1 } }, z0: { east: 54, north: 58, bashi: 52 },
    units: {
      fa18e: { n: 'F/A-18E', b: 'cvn', c: 10, q: 1, w: 'AIM-120', img: 'img/j_fa18e.webp' }, f35c: { n: 'F-35C', b: 'cvn', c: 6, q: 1.3, w: 'AIM-120', img: 'img/j_f35c.webp' },
      f35b: { n: 'F-35B', b: 'izumo', c: 0, join: 5, q: 1.2, w: 'AIM-120', img: 'img/j_f35b.webp' }, f15j: { n: 'F-15J', b: 'naha', c: 0, join: 6, q: 1, w: 'AAM-4B', img: 'img/j_f15j.webp' }, burke: { n: '伯克級', b: 'cvn', c: 2, sea: 1, q: 0, w: '標準二型', am: 24, img: 'img/u_burke.webp' }
    }, sea: 'burke', luck: .25, lead: ['fa18e', 'f35c'],
    sn: '標準六型', ss: 'SM-6', sams: { n: ['北翼護衛艦', 123.68, 25.2], c: ['船團護衛艦', 123.48, 23.95], s: ['南翼護衛艦', 122.18, 22.12] },
    red: { j16: { k: 'j15r', n: '殲-15T', q: 1 }, j20: { k: 'j35r', n: '殲-35', q: 1.25 } }, fields: { north: ['福建艦', 124.85, 26.05], east: ['福建艦', 124.85, 26.05], bashi: ['山東艦', 119.3, 21.55] }, ace: { me: 'fa18e', foe: 'j15t' }, rf: 108, size: 10,
    plans: { surge: { n: '雷霆馳援', t: '航艦全速前出', g: '船團走得更快', b: '中彈時損傷較重', im: 'u_cvn73' }, denial: { n: '外圍拒止', t: '核潛艦先出手', g: '紅軍機隊一開始就變少', b: '船團走得稍慢', im: 'u_ssn774' }, global: { n: '全球聯動', t: '找各國一起制裁', g: '紅軍每回合變弱，補給 +1', b: '效果慢，前幾回合最難', im: 'u_typhoon' } }, plU: '台灣',
    steps: [['決策', 'm_us1'], ['部署', 'm_cmd'], ['出擊', 'm_us3'], ['纏鬥', 'm_us4'], ['決戰', 'm_us5']], final: 'clash', convoy: 290, subAt: 3, okiAt: 1, usAt: 4,
    down: { east: '紅軍控制花蓮外海，船團進不了港。', north: '北側航線被切斷，出雲號被迫後撤。', bashi: '紅軍艦艇穿出巴士海峽，繞到船團後方。' }, end: { time: ['台灣防線瓦解', '船團沒能在 72 小時內趕到。'], red: ['紅軍艦隊撤退', '紅軍艦載機損失過重，航艦退出戰區。'], goal: ['船團抵達花蓮', '封鎖被打開，補給和援軍開始上岸。'], sunk: ['船團被擊潰', '運輸船損失過重，馳援行動中止。'] }
  },
  // 紅軍：先搶三個空域的制空，登陸艦隊什麼時候出海由玩家決定，聯軍到之前占住一座城市。red 的 j16、j20 欄位放藍軍的主力與精銳
  CN: {
    bases: { longtian: ['龍田', 119.45, 25.58], huian: ['惠安', 118.8, 25.03], zhangzhou: ['漳州', 117.75, 24.45], xiamen: ['廈門外海', 118.45, 24.3], pingtan: ['平潭外海', 120.02, 25.3] },
    zones: { penghu: { n: '澎湖空域', x: 119.45, y: 23.62, r: .5, w: .46, k: 1.3, sam: 'c' }, north: { n: '北部海空域', x: 120.95, y: 25.62, r: .46, w: .28, k: 1, sam: 'n' }, south: { n: '西南空域', x: 119.22, y: 22.25, r: .46, w: .26, k: .9, sam: 's' } }, z0: { penghu: 48, north: 38, south: 46 },
    units: {
      j16: { n: '殲-16', b: 'huian', c: 10, q: 1, w: '霹靂-15', img: 'img/j_j16.webp' }, j20: { n: '殲-20', b: 'longtian', c: 6, q: 1.3, w: '霹靂-15', img: 'img/j_j20.webp' }, su35: { n: '蘇-35', b: 'zhangzhou', c: 6, q: 1.05, w: 'R-77-1', img: 'img/j_su35.webp' },
      s055: { n: '055 驅逐艦', b: 'xiamen', c: 1, sea: 1, q: 0, w: '海紅旗-9B', am: 24, img: 'img/u_s055.webp' }, s052: { n: '052D', b: 'pingtan', c: 2, sea: 1, q: 0, w: '海紅旗-9B', am: 24, img: 'img/u_s052.webp' }
    }, sea: 's055', atk: 1, luck: .4, lead: ['j16', 'j20', 'su35'],
    sn: '紅旗-9B', ss: '紅旗-9B', sams: { n: ['龍田紅旗-9B', 119.55, 25.72], c: ['惠安紅旗-9B', 118.65, 24.88], s: ['漳州紅旗-9B', 117.65, 24.28] },
    red: { j16: { k: 'f16v', n: 'F-16V', q: 1 }, j20: { k: 'm2000', n: '幻象 2000-5', q: .95 } }, fields: { north: ['新竹', 120.94, 24.82], penghu: ['清泉崗', 120.62, 24.26], south: ['台南', 120.2, 22.95] }, ace: { me: 'j16', foe: 'f16v' }, rf: 84, size: 8.6,
    plans: { blitz: { n: '雷霆斬首', t: '飛彈先打，馬上搶制空', g: '三個空域掌握度 +9', b: '時間少 6 小時', u: '提早到，只剩 66 小時', im: 'u_df16' }, siege: { n: '圍而不打', t: '封鎖港口，等對手變弱', g: '台軍戰機每次少派四分之一', b: '登陸要晚一回合', u: '照原訂時間，72 小時', im: 'u_s055' }, feint: { n: '聲東擊西', t: '佯動東岸，主攻桃園', g: '前三回合敵機少一半', b: '三個空域掌握度 -3', u: '被騙往東岸，晚 6 小時', im: 'u_s071' } }, plU: '聯軍',
    steps: [['決策', 'm_cn1'], ['部署', 'm_cn2'], ['出擊', 'm_cn3'], ['纏鬥', 'm_dog'], ['登陸', 'm_cn5']], final: 'beach',
    down: { penghu: '澎湖上空壓不住，登陸艦隊過不了海峽。', north: '北部空域被台軍守住，登陸艦隊的北側沒有掩護。', south: '西南空域沒有搶下，登陸艦隊的側面沒有保護。' }, end: { time: ['聯軍抵達', '聯軍艦隊進場，登陸行動中止。'], goal: ['搶占成功', '聯軍還沒到，任務完成。'] }
  }
};
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export class War {
  constructor(saved, seed = Date.now() % 1e9, side = 'TW') {
    const C = this.C = SIDES[saved ? saved.side || 'TW' : side];
    this.s = saved || { v: 1, side, turn: 0, hours: HOURS, seed, supply: 5, sam: { n: 25, c: 25, s: 25 }, red: { f: C.rf, lost: 0 }, blueLost: 0, zones: { ...C.z0 }, units: Object.fromEntries(Object.entries(C.units).map(([k, u]) => [k, { n: u.c, at: u.on || u.b, to: null, fat: 0, am: u.am || 0 }])), phase: 'plan', battles: [], log: [], over: null };
    const d = this.s; d.lv ??= 'mid'; d.what ??= 'beach'; d.doc ??= ''; d.land ??= 0; d.ace ??= -9; d.pend ??= null; d.isl ??= {}; d.frc ??= 0; if (d.fr?.pick === 'yongan') Object.assign(d.fr, { pick: '', step: 0, note: '' }); if (d.stf === 'yo') { d.stf = 'zw'; for (const l of d.log) l.t = l.t.replace('永安', '竹圍'); } if (C.convoy) { d.dist ??= C.convoy; d.cv ??= 100; d.sub ??= 0; d.adv ??= 0; for (const [k, u] of Object.entries(C.units)) d.units[k] ??= { n: d.turn ? 4 : u.c, at: u.b, to: null, fat: 0, am: 0 }; d.oki ??= d.turn ? { st: 'done', hp: 100 } : null; } if (C.hog) this.hogInit(); if (C.atk) this.atkInit(); if (!saved) this.plan();
  }
  rnd() { let t = this.s.seed = (this.s.seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  // 開局決策
adopt(k) { const s = this.s; if (s.doc || !this.C.plans[k]) return; s.doc = k; if (this.C.atk) return this.atkPlan(k); if (k === 'resilience') { s.hours -= 6; s.supply += 1; } if (k === 'porcupine' && this.C.hog) for (const [w, n] of [['hms', 6], ['lt2', 12], ['hf2', 4], ['hf3', 2]]) s.ar[w] = Math.min(ARMS[w].cap, s.ar[w] + n); if (k === 'denial') { s.red.f -= 24; this.plan(); } if (k === 'global') s.supply += 1; }
  // 目前走到主線的哪一步
  get step() { const s = this.s; return !s.doc && !s.turn ? 0 : s.phase === 'land' ? s.what === 'beach' || s.what === 'clash' || this.C.atk && s.what === 'street' ? 4 : 2 : s.pend ? 3 : s.phase === 'battle' || s.phase === 'event' ? 2 : 1; }
  // 第 1 天 06:00 開始
  get clock() { const h = 6 + this.s.turn * STEP; return { day: 1 + Math.floor(h / 24), h: h % 24 }; }
  get air() { return Math.round(Object.entries(this.C.zones).reduce((a, [k, z]) => a + this.s.zones[k] * z.w, 0)); }
  // 航艦跟著船團往花蓮走
  base(k) { const b = this.C.bases[k]; return k === 'cvn' ? [b[0], 122.02 + this.s.dist / 101, 23.75 - this.s.dist * .0014] : b; }
  zone(u) { const a = this.s.units[u].at; return this.C.zones[a] ? a : null; }
  // 下一回合紅軍要打哪裡；玩家看得到確定架數與機型
  plan() {
    if (this.C.atk) return this.atkGar(); const s = this.s, size = Math.min(Math.round(s.red.f / RATE[s.lv]), Object.keys(s.isl).length + Math.round((this.C.size + s.turn * .55 + this.rnd() * 4) * (this.C.atk ? this.atkK : 1))), p = this.rnd(), ks = Object.keys(this.C.zones), wt = ks.map(k => this.C.zones[k].w + (70 - s.zones[k]) * .004), pick = L => { let r = this.rnd() * L.reduce((a, k) => a + Math.max(.05, wt[ks.indexOf(k)]), 0); for (const k of L) if ((r -= Math.max(.05, wt[ks.indexOf(k)])) < 0) return k; return L[0]; };
    const a = s.turn ? pick(ks) : ks[0], two = s.turn > 0 && size > 8 && p < (this.C.hog ? .42 : .62), b = two && pick(ks.filter(k => k !== a)), n = two ? Math.ceil(size * .6) : Math.min(size, 10), mk = (z, n) => { const j20 = Math.round(n * (.2 + this.rnd() * .25)) * !this.C.zones[z].noace; return { z, j20, j16: n - j20, m: [n - j20, j20] }; };
    s.plan = size < 1 ? [] : [mk(a, n), ...(b ? [mk(b, Math.max(2, size - n))] : [])]; for (const q of s.plan) { const n = q.j16 + q.j20, o = this.rnd() < .5 ? 0 : 1; q.o = o; q.lo = Math.max(1, n - 1 - o); q.hi = n + 2 - o; if (s.lv !== 'mid') this.fit(q); } if (this.C.hog) this.planEvent();
  }
  // 難度換了：還沒開打的敵人照新的難度重算數量。m 是中級的數量，cut 是作戰計畫已經先打下的
  fit(q) { if (!q.m || q.solo) return; const t = q.m[0] + q.m[1], n = lvN(t, this.s.lv); q.j20 = Math.min(n, Math.round(q.m[1] * n / t)); q.j16 = n - q.j20; for (let i = 0; i < (q.cut || 0) && q.j16 + q.j20 > 1; i++) if (q.j16) q.j16--; else q.j20--; const k = q.j16 + q.j20; if (q.st) q.n0 = k; else { q.lo = Math.max(1, k - 1 - (q.o || 0)); q.hi = k + 2 - (q.o || 0); } }
  level(lv) {
    const s = this.s, a = s.lv; if (!RATE[lv] || a === lv || s.over) return false; s.lv = lv; s.red.f = Math.round(s.red.f * RATE[lv] / RATE[a]); this.redLevel(a); for (const q of s.plan) this.fit(q); for (const b of s.battles || []) if (b.st === 'open' && !b.act && !b.kk && !b.sent) this.fit(b);
    if (s.ev && !s.ev.act && !s.ev.air) this.evFit?.(s.ev); if (s.oki?.step === 1) s.oki.bm = lvN(6, lv); return true;
  }
  intel(z) { return this.s.plan.find(p => p.z === z) || null; }
  order(u, to) { const x = this.s.units[u]; if (this.s.phase !== 'plan' || x.n <= 0 || !(this.C.zones[to] || to === this.C.units[u].b)) return false; x.to = to === x.at ? null : to; return true; }
  refill(k) { const s = this.s, W = ARMS[k]; if (this.C.hog && W?.src === 'ar') { const { re, cap } = W; if (W.us || s.phase !== 'plan' || s.supply < 1 || s.ar[k] >= cap) return false; s.supply--; s.ar[k] = Math.min(cap, s.ar[k] + re); return true; } if (s.phase !== 'plan' || s.supply < 1 || s.sam[k] >= SAMMAX) return false; s.supply--; s.sam[k] = Math.min(SAMMAX, s.sam[k] + 5); return true; }
  at(z) { return Object.keys(this.C.units).filter(k => this.s.units[k].at === z && this.s.units[k].n > 0); }
  // 執行：雙方同時行動
  execute() {
    const s = this.s; if (s.phase !== 'plan') return false; if (this.opsOn) this.opsSet(this.opsBest()); for (const u of Object.values(s.units)) { if (u.to) { u.at = u.to; u.to = null; } } s.log = []; s.battles = (this.C.atk ? this.atkHits() : s.plan).map(p => ({ z: p.z, j16: p.j16, j20: p.j20, n0: p.j16 + p.j20, solo: p.solo || 0, m: p.m, cut: p.cut, st: 'open' })); s.phase = 'battle';
    if (!this.C.hog && !this.C.atk) for (const b of s.battles) if (!this.at(b.z).length) this.unopposed(b); if (s.battles.every(b => b.st !== 'open')) this.finish(); return true;
  }
  open() { return this.s.battles.find(b => b.st === 'open') || null; }
  sam(z) { return this.C.zones[z].sam; }
  side(b) { return this.at(b.z).map(k => { const u = this.s.units[k], t = this.C.units[k]; return { k, n: t.sea ? 0 : u.n, q: t.q * (1 - u.fat * .12), ships: t.sea ? u.n : 0, am: u.am }; }); }
  // 一場空戰。rng 可換成估算用亂數；不改動戰局
  // 戰況好壞整場固定一次（luck 是幅度），多派一型飛機勝算會逐步上升，不會從 0% 跳到 100%
  fight(b, rng) {
    const luck = () => Math.exp(this.C.luck * 2 * (rng() + rng() + rng() - 1.5)), lb = luck(), lr = luck();
    const A = this.side(b).map(a => ({ ...a, l: 0 })), R = { j16: b.j16, j20: b.j20 }, n1 = R.j16 + R.j20, n0 = b.n0 || n1, bn = () => A.reduce((s, a) => s + a.n, 0), b0 = bn(), rn = () => R.j16 + R.j20, killR = () => { const k = rng() * rn() < R.j16 ? 'j16' : 'j20'; R[k]--; }; let sam = 0, nav = 0;
    const st = this.s.sam[this.sam(b.z)], nv = {};
    for (let i = 0, m = Math.min(st, b0 ? Math.ceil(n1 * .8) : n1); i < m && rn() > n0 * .4; i++) { sam++; if (rng() < ({ shield: .35, porcupine: .27 }[this.s.doc] || .3)) killR(); }
    for (const sh of A.filter(a => a.ships && a.am > 0)) for (let i = 0, m = Math.min(sh.am, sh.ships * 3); i < m && rn() > n0 * .4; i++) { nav++; nv[sh.k] = (nv[sh.k] || 0) + 1; if (rng() < .3) killR(); }
    for (let t = 0; t < 8 && bn() > b0 * .5 && rn() > n0 * .4; t++) {
      const bp = A.reduce((s, a) => s + a.n * a.q, 0), rp = (R.j16 * this.C.red.j16.q + R.j20 * this.C.red.j20.q) * KQ[this.s.side][this.s.lv], hit = p => Math.floor(p * .125 * (.4 + rng() * 1.2) + rng()), hr = hit(bp * lb), hb = hit(rp * lr * ({ porcupine: .78, resilience: { easy: .8, mid: 1.05, hard: 1.1 }[this.s.lv] }[this.s.doc] || 1));
      for (let i = 0; i < hr && rn() > 0; i++) killR(); for (let i = 0; i < hb && bn() > 0; i++) { let r = rng() * bn(); const a = A.find(a => (r -= a.n) < 0); if (a) { a.n--; a.l++; } }
    }
    const win = b0 > 0 && rn() <= n0 * .4 || b0 > 0 && bn() > b0 * .5 && rn() / n0 < bn() / b0; return { win, nv, left: rn(), kills: n1 - rn(), lost: Object.fromEntries(A.filter(a => a.l).map(a => [a.k, a.l])), sam, nav };
  }
  odds(b) { const none = !this.side(b).some(a => a.n); if (none && !this.C.hog) return 0; let w = 0, x = (this.s.turn + 1) * 7919 + b.j16 * 31 + b.j20; const r = () => { x = (x + 0x6D2B79F5) | 0; let t = Math.imul(x ^ x >>> 15, 1 | x); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; for (let i = 0; i < 300; i++) { const f = this.fight(b, r); w += none ? f.left <= (b.n0 || 1) * .4 : f.win; } return Math.round(w / 3); }
  // 增援：還在基地待命的機隊才趕得到
  spare(b) { return Object.keys(this.C.units).filter(k => !this.C.units[k].sea && this.s.units[k].n > 0 && !this.zone(k) && (b.sent || 0) < (this.C.hog ? 2 : 1)); }
  reinforce(b, u) { if (b.st !== 'open' || !this.spare(b).includes(u)) return false; this.s.units[u].at = b.z; b.sent = (b.sent || 0) + 1; return true; }
  settle(b, r, how) {
    const s = this.s, Z = this.C.zones[b.z]; b.st = how; b.r = r; s.sam[this.sam(b.z)] = Math.max(0, s.sam[this.sam(b.z)] - r.sam); if (r.nav) { let q = r.nav; for (const k of [this.C.sea, ...Object.keys(this.C.units)]) { const u = s.units[k]; if (!this.C.units[k].sea || u.at !== b.z) continue; const d = Math.min(u.am, r.nv ? r.nv[k] || 0 : q); u.am -= d; q -= d; if (q <= 0) break; } } const K = r.kills + (b.kk || 0), hog = this.C.hog, n0 = b.n0 || b.j16 + b.j20;
    for (const [k, n] of Object.entries(r.lost)) { const u = s.units[k], d = Math.min(u.n, n); u.n -= d; s.blueLost += d; if (u.n <= 0) u.at = this.C.units[k].b; } s.red.f = Math.max(0, s.red.f - K); s.red.lost += K;
    const d = b.solo ? r.win ? 5 : -6 : how === 'hold' ? -16 + Math.round(12 * K / n0) : how === 'left' ? -16 : this.C.atk ? r.win ? this.atkGain(n0) : -AZ.lose : r.win ? 12 : how === 'none' ? K >= n0 * .4 ? -13 : -17 : -18; b.d = d; s.zones[b.z] = clamp(s.zones[b.z] + d, 0, 100); if (this.C.atk) { if (!r.win) s.hours = Math.max(0, s.hours - 1); } else if (r.win) { if (!this.C.convoy) s.hours -= 2; } else if (this.C.convoy) { b.hurt = Math.round(Z.hurt * (s.doc === 'surge' ? 1.25 : 1)); s.cv = Math.max(0, s.cv - b.hurt); } const L = Object.entries(r.lost).map(([k, n]) => `${this.C.units[k].n} ${n} 架`).join('、');
    s.log.push({ z: b.z, win: r.win, how, t: `${Z.n}：${how === 'left' ? '已撤離' : how === 'hold' ? '你選擇保留戰力' : r.win ? this.C.atk ? '擊退台軍戰機' : '擊退紅軍' : this.C.atk ? '沒有搶下' : '未能守住'}`, d: `擊落 ${K} 架${L ? `，損失 ${L}` : '，我軍無損失'}${hog && b.used ? `，用掉${this.usedText(b)}` : ''}${r.sam ? `${hog && b.used ? '、' : '，用掉'}${this.C.sn} ${r.sam} 枚` : ''}${r.nav ? `、${hog ? '艦射防空飛彈' : this.C.units[this.C.sea].w} ${r.nav} 枚` : ''}${hog ? `。掌握度 ${d > 0 ? '+' : ''}${d}` : ''}${b.hurt ? `，船團受損 ${b.hurt}%` : ''}` });
    if (this.s.battles.every(b => b.st !== 'open')) this.finish();
  }
  auto(b, jets) { if (b.st !== 'open') return null; if (this.C.hog && !jets && !this.side(b).some(a => a.n)) { const r = this.fight(b, () => this.rnd()); this.settle(b, { ...r, win: r.left <= (b.n0 || 1) * .4 }, 'none'); return r; } const r = this.fight(b, () => this.rnd()); this.settle(b, r, jets ? 'jets' : 'staff'); return r; }
  retreat(b) { if (b.st !== 'open') return; for (const k of this.at(b.z)) this.s.units[k].at = this.C.units[k].b; this.settle(b, { win: false, kills: 0, lost: {}, sam: 0, nav: 0 }, 'left'); }
  unopposed(b) { const r = this.fight(b, () => this.rnd()); this.settle(b, { ...r, win: false, lost: {} }, 'none'); }
  // 韌性動員：戰鬥交給部隊自動打，只有巷戰留給玩家。回傳打了幾段，戰報合併在 log
  get selfRun() { const s = this.s; return s.doc === 'resilience' && !s.over && (s.phase === 'battle' || s.phase === 'event' || s.phase === 'land' && s.what !== 'street'); }
  autoRun() {
    const s = this.s; if (!this.selfRun) return 0; let L = [...s.log], n = 0;
    while (this.selfRun && n++ < 20) {
      const o = s.log, k = o.length; if (s.phase === 'battle') { const b = this.open(); if (!b) { this.finish(); continue; } this.auto(b); } else if (s.phase === 'event') this.staffEvent(); else this.landed(this.rnd() * 100 < this.landOdds(), 'staff');
      L = s.log === o ? L.concat(o.slice(k)) : L.concat(s.log.filter(l => !L.includes(l)));
    }
    s.log = L; return n;
  }
  // 親自出擊：經國號、幻象與軍艦先牽制一部分敵機，其餘由玩家面對
  lead(b) { return this.C.lead.find(k => this.s.units[k].n > 0 && this.zone(k) === b.z) || null; }
  sortie(b, pick) {
    const u = this.s.units, C = this.C, me = pick || b.me || this.lead(b) || C.lead[0], T = this.at(b.z), sea = T.includes(C.sea), n0 = b.j16 + b.j20, floor = b.n0 ? Math.floor(b.n0 * .4) : 0, help = T.filter(k => k !== me && !C.units[k].sea).reduce((a, k) => a + u[k].n * C.units[k].q * .5, 0), all = C.hog ? Math.max(1, n0 - floor) : Math.ceil(n0 * .6), need = Math.min(n0, Math.max(2, all - Math.floor(help))), types = []; for (let i = 0; i < need; i++) types.push((i % 3 === 2 && b.j20 > Math.floor(i / 3) || i >= b.j16 && b.j20) ? C.red.j20.k : C.red.j16.k);
    return { me, jets: u[me].n, need, types, held: all - need, sam: this.s.sam[this.sam(b.z)], ships: sea ? u[C.sea].n : 0, nav: sea ? u[C.sea].am : 0, hours: this.s.hours, h: this.clock.h, tx: { jet: C.units[me].n, sam: C.sn, nav: C.units[C.sea].w, ship: C.atk ? '055 驅逐艦' : C.convoy ? '舒普號' : '塔江艦' } };
  }
  canFly(b) { return this.lead(b) ? '' : `需要 ${this.C.lead.map(k => this.C.units[k].n).join(' 或 ')} 在場`; }
  flown(b, o) { if (b.st !== 'open') return; const { held, me } = this.sortie(b), lost = o.lost ? { [me]: o.lost } : {}; if (!o.win) for (const k of this.at(b.z)) this.s.units[k].at = this.C.units[k].b; this.settle(b, { win: !!o.win, kills: Math.min(b.j16 + b.j20, o.kills + (o.win ? Math.max(0, held) : 0)), lost, sam: o.sam, nav: o.nav || 0 }, 'self'); this.s.pm = me; if (o.win && b.j20 && !b.solo && !o.dog && !this.s.over && this.s.units[me].n > 0 && this.s.turn - this.s.ace > 3) this.s.pend = b.z; }
  get acer() { return this.C.hog && this.s.pm || this.C.ace.me; }
  // 親自打贏後，紅軍領隊會咬上來單挑。win 為 null 代表脫離
  duel(win) {
    const s = this.s, z = s.pend; s.pend = null; if (!z) return; s.ace = s.turn; if (win === null) return; const me = this.acer, u = s.units[me]; if (win) { s.red.f = Math.max(0, s.red.f - 1); s.red.lost++; s.zones[z] = Math.min(100, s.zones[z] + 6); } else { u.n = Math.max(0, u.n - 1); s.blueLost++; s.zones[z] = Math.max(1, s.zones[z] - 6); if (!u.n) u.at = this.C.units[me].b; }
    s.log.push({ z, win, how: 'ace', t: `雙機纏鬥：${win ? `擊落${this.C.red[this.C.ace.foe === 'j20' ? 'j20' : 'j16'].n} 領隊` : '座機被擊落'}`, d: `${this.C.zones[z].n}掌握度 ${win ? '+6' : '-6'}` });
  }
  // 特殊戰鬥（登陸戰、反潛、航艦決戰）交給參謀的勝算。制空越好、軍艦還在，越有把握
  landOdds() { if (this.C.atk) return this.atkOdds(); const s = this.s, n = s.units[this.C.sea].n, D = LVP[s.lv]; if (s.what === 'street') return { easy: 62, mid: 46, hard: 30 }[s.lv]; if (s.what === 'sub') return clamp(55 + n * 8 + D, 10, 90); if (s.what === 'oki') return s.oki.step === 3 ? this.nhOdds(this.nhLeft()[0]) : this.okiOdds(s.oki.st === 'tw' ? 'tw' : 'jp'); if (s.what === 'front') return s.fr.pick ? this.frOdds(s.fr.pick) : Math.round(this.frSites().reduce((a, k) => a + this.frOdds(k, false), 0) / this.frSites().length); if (s.what === 'clash') return Math.round(clamp(this.air * .8 + s.units.f35c.n * 1.5 + n * 3 + D, 10, 88)); return Math.round(clamp(2 + this.air * .8 + n * 4 + (this.C.hog ? (s.fl.sunk - s.fl.leak) * 2 + s.fl.hm * 4 - (s.raid?.done.para ? 6 : 0) + (this.redLift ? 0 : 8) : 0) + D, 10, 90)); }
  // 帶進聯合戰場的戰況
  landing() { const s = this.s, m = s.sam.n + s.sam.c + s.sam.s; return { Initial_Air_Control: 100 - this.air, Taiwan_Air_Defense: m < 25 ? 'DAMAGED' : m < 45 ? 'FATIGUED' : 'INTACT', Red_Ammo_Stockpile: clamp(100 - s.red.lost, 40, 100), Coalition_Response_Hours: s.hours }; }
  // 灘頭雙方火力：制空越高，紅軍越難上岸
  get punch() { const a = clamp(this.air, 35, 85) - 60; return { BLUE: +(.45 + a * .0035).toFixed(3), RED: +(2.05 - a * .016 + (this.C.hog ? clamp((this.s.fl.leak - this.s.fl.sunk) * .04, -.3, .3) - this.s.fl.hm * .07 + (this.s.raid?.done.para ? .06 : 0) - (this.redLift ? 0 : .08) : 0)).toFixed(3) }; }
  landed(win, how = 'self', lost = 0, o = null) {
    const s = this.s; if (s.phase !== 'land') return; if (this.C.atk) return this.atkDone(win, how, o || {}); if (s.what === 'oki') return this.okiStaff(win); if (s.what === 'front') return this.frStaff(); if (s.what === 'street') return this.streeted(win, how, o); if (s.what !== 'beach') return this.fought(win, how, lost); s.land = win ? 1 : 2; for (const k in s.zones) s.zones[k] = clamp(s.zones[k] + (win ? 6 : -20), 0, 100); if (win) s.hours = Math.max(0, s.hours - 3); s.log = [{ z: 'penghu', win, how, t: win ? '登陸戰：守住灘頭' : '登陸戰：紅軍建立灘頭堡', d: win ? '登陸部隊撤回，三個空域的掌握度 +6' : '機場受到砲擊，三個空域的掌握度 -20' }]; if (!win && this.streetGo()) return; s.phase = 'plan'; this.judge();
  }
  // 制空、制海都丟了，灘頭又失守，紅軍才進得了城：小艇溯淡水河打大稻埕、溯基隆河打饒河街，或從桃園海岸推進到火車站
  // from 'ap'：桃園機場失守，敵軍衝進航廈的出境車道
  // from 'zw'：竹圍漁港失守，敵軍直接推進到桃園車站；沒有 from 是最後的登陸戰失守
  streetGo(from) { const s = this.s; if (!this.C.hog || (from === 'ap' ? s.apb : from ? s.street : s.stb) || this.air < 25 || !from && this.air >= 60 || s.hours <= 0 || Object.values(s.zones).some(v => v <= 0) || !Object.keys(this.C.units).some(k => !this.C.units[k].sea && s.units[k].n > 0)) return false; s.phase = 'land'; s.what = 'street'; s.stf = from || ''; if (!from) s.stb = 1; if (from === 'ap') s.apb = 1; s.city = from === 'ap' ? 'tyap' : from ? 'tyst' : ['dadao', 'raohe', 'typz', ...(s.street ? [] : ['tyst'])][Math.floor(this.rnd() * (s.street ? 3 : 4))]; s.plan = []; s.evp = null; return true; }
  // 守住：紅軍退回河上，多撐 6 小時；失守：聯軍晚 3 小時
  // 上一場巷戰只差一點：紅軍也傷得重，下一場巷戰人數少兩成
  get stN() { return this.s.soft ? 12 : 15; }
  streeted(win, how, o) { this.s.soft = o?.near ? 1 : 0; const s = this.s, yo = !!s.stf, G = yo ? 3 : 8, H = s.stf === 'ap' ? -2 : yo ? 0 : -6; if (s.stf !== 'ap') s.street = win ? 1 : 2; else if (win) s.apl = 0; for (const k in s.zones) s.zones[k] = clamp(s.zones[k] + (win ? G + 3 * (o?.took || 0) : -6), 1, 100); s.hours = Math.max(0, s.hours + (win ? H : 3)); s.log = [{ z: 'north', win, how, t: `${{ tyst: '桃園車站', typz: '桃園平鎮', tyap: '桃園機場', raohe: '饒河街' }[s.city] || '大稻埕'}巷戰：${win ? '守住了' : '失守'}`, d: `${o ? `擊倒 ${o.kills} 人，救回 ${o.saved} 名隊友${o.lost ? `，失去 ${o.lost} 名` : ''}。` : ''}${o?.took ? `奪回 ${o.took} 條街。` : ''}${win ? `${H ? `聯軍早 ${-H} 小時，` : ''}掌握度 +${G + 3 * (o?.took || 0)}` : `${o?.near ? '差一點就守住，下一場巷戰敵兵少兩成。' : ''}聯軍晚 3 小時，掌握度 -6`}` }, ...(yo ? s.log : [])]; s.stf = ''; s.phase = 'plan'; s.what = 'beach'; this.judge(); }
  // 特殊戰鬥由哪一型戰機出動：不管派駐在哪，挑還有飛機的主力
  get escort() { return this.C.lead.find(k => this.s.units[k].n > 0) || this.C.lead[0]; }
  // 美國線的兩場特殊戰鬥：反潛、航艦決戰
  fought(win, how, lost) {
    const s = this.s, all = d => { for (const k in s.zones) s.zones[k] = clamp(s.zones[k] + d, 1, 100); }; s.phase = 'plan'; if (lost) { const u = s.units[this.escort], n = Math.min(u.n, lost); u.n -= n; s.blueLost += n; }
    if (s.what === 'sub') { s.sub = 1; if (win) s.zones.bashi = clamp(s.zones.bashi + 10, 0, 100); else s.cv = Math.max(0, s.cv - 22); s.log = [{ z: 'bashi', win, how, t: win ? '反潛：潛艦被逼退' : '反潛：船團中魚雷', d: win ? '巴士海峽掌握度 +10' : '船團受損 22%' }]; this.judge(); return; }
    s.land = win ? 1 : 2; if (win) { all(8); s.dist = Math.max(0, s.dist - 30); s.red.f = Math.max(0, s.red.f - 8); } else { all(-16); s.cv = Math.max(0, s.cv - 24); } s.log = [{ z: 'east', win, how, t: win ? '航艦決戰：福建艦退出戰區' : '航艦決戰：我軍航艦受創', d: win ? '船團多前進 30 公里，掌握度 +8' : '船團受損 24%，掌握度 -16' }]; this.judge();
  }
  finish() {
    const s = this.s; if (s.evp) return this.startEvent(); for (const [k, u] of Object.entries(s.units)) { if (this.C.zones[u.at]) { if (s.tw !== 'shield' || s.turn % 3) u.fat = Math.min(4, u.fat + 1); if (!this.C.atk && !s.battles.some(b => b.z === u.at)) s.zones[u.at] = Math.min(100, s.zones[u.at] + (this.C.units[k].sea ? 3 : 6)); } else { u.fat = Math.max(0, u.fat - 2); if (this.C.units[k].sea) { u.am = this.C.units[k].am || 0; if (this.C.hog) u.as = this.C.units[k].as || 0; } } }
    if (this.C.atk) this.atkFade(); const rec = this.has('rec'); s.turn++; this.aidTick(); this.redTick(); this.raidTick(rec); this.frdTick(); if (this.C.convoy) { s.adv = Math.min(s.dist, Math.round(clamp(16 + (this.air - 40) * .58, 7, 40) * ({ surge: 1.13, denial: .95 }[s.doc] || 1) * (s.tw === 'porcupine' ? 1.07 : 1))); s.dist -= s.adv; if (s.doc === 'global') s.red.f = Math.max(0, s.red.f - 2); } s.hours = Math.max(0, s.hours - STEP); if (s.turn % 2 === 0) s.supply = Math.min(9, s.supply + 1); s.phase = 'plan'; this.judge();
  }
  // 判定勝敗；最後階段一定會先遇到登陸戰
  judge() {
    if (this.C.atk) return this.atkJudge(); const s = this.s;
    const C = this.C, E = C.end, over = (win, [t, d]) => { s.over = { win, t, d }; }, fight = w => { s.phase = 'land'; s.what = w; s.plan = []; s.evp = null; }, jets = Object.keys(C.units).reduce((a, k) => a + (C.units[k].sea ? 0 : s.units[k].n), 0), down = Object.keys(C.zones).find(k => s.zones[k] <= 0);
    if (down) over(false, C.convoy ? [`${C.zones[down].n}失守`, C.down[down]] : [LOST, `${C.zones[down].n}失守。${C.down[down]}`]); else if (this.air < 25) over(false, C.convoy ? ['失去制空權', '三條航道都壓不住了，船團被迫折返。'] : [LOST, '失去制空權。三個空域都壓不住了，聯軍無法進場。']); else if (!jets) over(false, C.convoy ? ['戰機耗盡', '已經沒有可以升空的戰機。'] : [LOST, '戰機耗盡，已經沒有可以升空的戰機。']); else if (C.convoy && s.cv <= 0) over(false, E.sunk);
    else if (C.okiAt && !s.oki && s.turn >= C.okiAt) { this.okiStart(); return fight('oki'); } else if (C.frAt && !s.frc && !s.frh && !s.land && s.turn >= C.frAt - 2 && s.hours > LANDAT && s.red.f >= 8) return this.frStart('hl'); else if (C.frAt && !s.frc && !s.land && s.turn >= C.frAt && s.hours > LANDAT && s.red.f >= 8) return this.frStart('city'); else if (C.frAt && s.frc === 1 && !s.frp && !s.land && s.turn > (s.frt ?? 0) && s.turn >= C.frAt + 1 && s.hours > LANDAT && s.red.f >= 8) return this.frStart('port'); else if (C.frAt && s.frc === 1 && !s.land && s.turn >= C.frAt + 2 && s.hours > LANDAT && s.red.f >= 8) return this.frStart('tao'); else if (C.frAt && s.frc === 2 && !s.land && s.hours > LANDAT && s.red.f >= 8 && (s.turn >= C.frAt + 4 || s.hours - STEP <= LANDAT)) return this.frStart('tpe'); else if (C.subAt && !s.sub && s.turn >= C.subAt && !s.land) return fight('sub'); else if (C.usAt && !s.frj && !s.land && s.turn >= C.usAt && s.hours > 0) return this.frStart('usj'); else if (!s.land && (s.hours <= LANDAT || s.red.f < 8 || C.convoy && s.dist <= 90)) return fight(C.final);
    else if (C.convoy && s.dist <= 0) over(true, s.oki?.hp < 45 ? ['慘勝：船團抵達花蓮', '台灣守住了，但沖繩基地失去作用，後續援軍得繞遠路。'] : E.goal); else if (s.hours <= 0) over(!C.convoy, E.time); else if (s.red.f < 8) over(true, E.red);
    if (s.over) s.phase = 'over'; else this.plan();
  }
}
Object.defineProperties(War.prototype, Object.getOwnPropertyDescriptors({ ...Hog, ...Oki, ...AidMix })); Object.defineProperties(War.prototype, Object.getOwnPropertyDescriptors(OpsMix)); Object.defineProperties(War.prototype, Object.getOwnPropertyDescriptors(FrdMix)); Object.defineProperties(War.prototype, Object.getOwnPropertyDescriptors(TwpMix)); Object.defineProperties(War.prototype, Object.getOwnPropertyDescriptors(Front)); Object.defineProperties(War.prototype, Object.getOwnPropertyDescriptors(RedMix)); Object.defineProperties(War.prototype, Object.getOwnPropertyDescriptors(Atk));
