// 指揮中心的戰局：回合制，一回合 6 小時。純邏輯，不碰畫面，可在 Node 執行
// 每個陣營各存一份進度
export const saveKey = side => side === 'US' ? 'warUS' : 'war';
export const HOURS = 72, SAMMAX = 25, STEP = 6, LANDAT = 18;
// 兩個陣營共用同一套規則，差異全部寫在這裡。units.q 是空戰能力（TW 相對 F-16V、US 相對 F/A-18E）；red 的 j16、j20 是「主力／精銳」兩個欄位
export const SIDES = {
  TW: {
    bases: { hualien: ['花蓮', 121.61, 24.02], hsinchu: ['新竹', 120.94, 24.82], taichung: ['台中', 120.62, 24.26], zuoying: ['左營', 120.27, 22.7] },
    zones: { penghu: { n: '澎湖空域', x: 119.45, y: 23.62, r: .5, w: .46, k: 1.3, sam: 'c' }, north: { n: '北部海空域', x: 120.95, y: 25.62, r: .46, w: .28, k: 1, sam: 'n' }, south: { n: '西南空域', x: 119.22, y: 22.25, r: .46, w: .26, k: .9, sam: 's' } }, z0: { penghu: 58, north: 76, south: 62 },
    units: {
      f16v: { n: 'F-16V', b: 'hualien', c: 8, q: 1, w: 'AIM-120', img: 'img/j_f16v.webp' }, m2000: { n: '幻象 2000-5', b: 'hsinchu', c: 6, q: .86, w: 'MICA', img: 'img/j_m2000.webp' },
      idf: { n: '經國號', b: 'taichung', c: 6, q: .78, w: '天劍二型', img: 'img/j_idf.webp' }, tuo: { n: '沱江級', b: 'zuoying', c: 2, sea: 1, q: 0, w: '海劍二', am: 24, img: 'img/u_tuo.webp' }
    }, sea: 'tuo', lead: ['f16v'],
    sn: '天弓三型', ss: '天弓', sams: { n: ['北部天弓三型', 121.42, 25.02], c: ['中部天弓三型', 120.5, 24.1], s: ['南部天弓三型', 120.33, 22.78] },
    red: { j16: { k: 'j16', n: '殲-16', q: 1 }, j20: { k: 'j20', n: '殲-20', q: 1.3 } }, fields: { north: ['龍田', 119.45, 25.58], penghu: ['惠安', 118.8, 25.03], south: ['漳州', 117.75, 24.45] }, ace: { me: 'f16v', foe: 'j20' }, rf: 84, size: 9,
    plans: { shield: { n: '台灣之盾', t: '防空優先', d: '天弓三型命中率提高' }, porcupine: { n: '刺蝟反擊', t: '保存戰力', d: '我方戰機損失減少' }, resilience: { n: '韌性動員', t: '外交求援', d: '聯軍提早 6 小時，多 1 份補給' } },
    steps: [['決策', 'm_camp'], ['部署', 'm_cmd'], ['出擊', 'm_fly'], ['纏鬥', 'm_dog'], ['守灘', 'm_field']], final: 'beach',
    down: { penghu: '紅方掌握澎湖上空，海峽的門戶被打開。', north: '台北上空失去掩護，聯軍的北側航線被切斷。', south: '左營與南部機場暴露在紅方火力下。' }, end: { time: ['聯軍抵達', '你守住了海峽的天空，聯軍艦隊從東側進場。'], red: ['紅方停止出擊', '紅方戰機損失過重，暫停空中攻勢。'] }
  },
  US: {
    bases: { cvn: ['華盛頓號', 124.94, 23.35], izumo: ['出雲號', 124.75, 24.6] },
    zones: { east: { n: '花蓮外海', x: 122.9, y: 23.75, r: .5, w: .44, k: 1.3, sam: 'c', hurt: 11 }, north: { n: '與那國北側', x: 123.15, y: 25.45, r: .46, w: .3, k: 1, sam: 'n', hurt: 6 }, bashi: { n: '巴士海峽', x: 121.6, y: 21.98, r: .44, w: .26, k: .9, sam: 's', hurt: 6, noace: 1 } }, z0: { east: 54, north: 58, bashi: 52 },
    units: {
      fa18e: { n: 'F/A-18E', b: 'cvn', c: 10, q: 1, w: 'AIM-120', img: 'img/j_fa18e.webp' }, f35c: { n: 'F-35C', b: 'cvn', c: 6, q: 1.3, w: 'AIM-120', img: 'img/j_f35c.webp' },
      f35b: { n: 'F-35B', b: 'izumo', c: 5, q: 1.2, w: 'AIM-120', img: 'img/j_f35b.webp' }, burke: { n: '伯克級', b: 'cvn', c: 2, sea: 1, q: 0, w: '標準二型', am: 24, img: 'img/u_burke.webp' }
    }, sea: 'burke', lead: ['fa18e', 'f35c'],
    sn: '標準六型', ss: 'SM-6', sams: { n: ['北翼護衛艦', 123.68, 25.2], c: ['船團護衛艦', 123.48, 23.95], s: ['南翼護衛艦', 122.18, 22.12] },
    red: { j16: { k: 'j15r', n: '殲-15T', q: 1 }, j20: { k: 'j35r', n: '殲-35', q: 1.25 } }, fields: { north: ['福建艦', 124.85, 26.05], east: ['福建艦', 124.85, 26.05], bashi: ['山東艦', 119.3, 21.55] }, ace: { me: 'fa18e', foe: 'j15t' }, rf: 108, size: 9,
    plans: { surge: { n: '雷霆馳援', t: '航艦全速前出', d: '船團走得更快，但中彈損傷較重' }, denial: { n: '外圍拒止', t: '核潛艦先出手', d: '紅方機隊減少，船團走得稍慢' }, global: { n: '全球聯動', t: '同步制裁', d: '紅方戰機每回合減少，多 1 份補給' } },
    steps: [['決策', 'm_us1'], ['部署', 'm_cmd'], ['出擊', 'm_us3'], ['纏鬥', 'm_us4'], ['決戰', 'm_us5']], final: 'clash', convoy: 290, subAt: 3,
    down: { east: '紅方控制花蓮外海，船團進不了港。', north: '北側航線被切斷，出雲號被迫後撤。', bashi: '紅方艦艇穿出巴士海峽，繞到船團後方。' }, end: { time: ['台灣防線瓦解', '船團沒能在 72 小時內趕到。'], red: ['紅方艦隊撤退', '紅方艦載機損失過重，航艦退出戰區。'], goal: ['船團抵達花蓮', '封鎖被打開，補給和援軍開始上岸。'], sunk: ['船團被擊潰', '運輸船損失過重，馳援行動中止。'] }
  }
};
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export class War {
  constructor(saved, seed = Date.now() % 1e9, side = 'TW') {
    const C = this.C = SIDES[saved ? saved.side || 'TW' : side];
    this.s = saved || { v: 1, side, turn: 0, hours: HOURS, seed, supply: 5, sam: { n: 25, c: 25, s: 25 }, red: { f: C.rf, lost: 0 }, blueLost: 0, zones: { ...C.z0 }, units: Object.fromEntries(Object.entries(C.units).map(([k, u]) => [k, { n: u.c, at: u.b, to: null, fat: 0, am: u.am || 0 }])), phase: 'plan', battles: [], log: [], over: null };
    const d = this.s; d.what ??= 'beach'; d.doc ??= ''; d.land ??= 0; d.ace ??= -9; d.pend ??= null; if (C.convoy) { d.dist ??= C.convoy; d.cv ??= 100; d.sub ??= 0; d.adv ??= 0; } if (!saved) this.plan();
  }
  rnd() { let t = this.s.seed = (this.s.seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  // 開局決策
adopt(k) { const s = this.s; if (s.doc || !this.C.plans[k]) return; s.doc = k; if (k === 'resilience') { s.hours -= 6; s.supply += 1; } if (k === 'denial') { s.red.f -= 24; this.plan(); } if (k === 'global') s.supply += 1; }
  // 目前走到主線的哪一步
  get step() { const s = this.s; return !s.doc && !s.turn ? 0 : s.phase === 'land' ? s.what === 'sub' ? 2 : 4 : s.pend ? 3 : s.phase === 'battle' ? 2 : 1; }
  // 第 1 天 06:00 開始
  get clock() { const h = 6 + this.s.turn * STEP; return { day: 1 + Math.floor(h / 24), h: h % 24 }; }
  get air() { return Math.round(Object.entries(this.C.zones).reduce((a, [k, z]) => a + this.s.zones[k] * z.w, 0)); }
  // 航艦跟著船團往花蓮走
  base(k) { const b = this.C.bases[k]; return k === 'cvn' ? [b[0], 122.02 + this.s.dist / 101, 23.75 - this.s.dist * .0014] : b; }
  zone(u) { const a = this.s.units[u].at; return this.C.zones[a] ? a : null; }
  // 下一回合紅方要打哪裡；玩家只看得到概略架數
  plan() {
    const s = this.s, size = Math.min(s.red.f, Math.round(this.C.size + s.turn * .55 + this.rnd() * 4)), p = this.rnd(), ks = Object.keys(this.C.zones), wt = ks.map(k => this.C.zones[k].w + (70 - s.zones[k]) * .004), pick = L => { let r = this.rnd() * L.reduce((a, k) => a + Math.max(.05, wt[ks.indexOf(k)]), 0); for (const k of L) if ((r -= Math.max(.05, wt[ks.indexOf(k)])) < 0) return k; return L[0]; };
    const a = s.turn ? pick(ks) : ks[0], two = s.turn > 0 && size > 8 && p < .62, b = two && pick(ks.filter(k => k !== a)), n = two ? Math.ceil(size * .6) : Math.min(size, 10), mk = (z, n) => { const j20 = Math.round(n * (.2 + this.rnd() * .25)) * !this.C.zones[z].noace; return { z, j20, j16: n - j20 }; };
    s.plan = size < 1 ? [] : [mk(a, n), ...(b ? [mk(b, Math.max(2, size - n))] : [])]; for (const q of s.plan) { const n = q.j16 + q.j20, o = this.rnd() < .5 ? 0 : 1; q.lo = Math.max(1, n - 1 - o); q.hi = n + 2 - o; }
  }
  intel(z) { return this.s.plan.find(p => p.z === z) || null; }
  order(u, to) { const x = this.s.units[u]; if (this.s.phase !== 'plan' || x.n <= 0 || !(this.C.zones[to] || to === this.C.units[u].b)) return false; x.to = to === x.at ? null : to; return true; }
  refill(k) { const s = this.s; if (s.phase !== 'plan' || s.supply < 1 || s.sam[k] >= SAMMAX) return false; s.supply--; s.sam[k] = Math.min(SAMMAX, s.sam[k] + 5); return true; }
  at(z) { return Object.keys(this.C.units).filter(k => this.s.units[k].at === z && this.s.units[k].n > 0); }
  // 執行：雙方同時行動
  execute() {
    const s = this.s; if (s.phase !== 'plan') return false; for (const u of Object.values(s.units)) { if (u.to) { u.at = u.to; u.to = null; } } s.log = []; s.battles = s.plan.map(p => ({ z: p.z, j16: p.j16, j20: p.j20, st: 'open' })); s.phase = 'battle';
    for (const b of s.battles) if (!this.at(b.z).length) this.unopposed(b); if (s.battles.every(b => b.st !== 'open')) this.finish(); return true;
  }
  open() { return this.s.battles.find(b => b.st === 'open') || null; }
  sam(z) { return this.C.zones[z].sam; }
  side(b) { return this.at(b.z).map(k => { const u = this.s.units[k], t = this.C.units[k]; return { k, n: t.sea ? 0 : u.n, q: t.q * (1 - u.fat * .12), ships: t.sea ? u.n : 0, am: u.am }; }); }
  // 一場空戰。rng 可換成估算用亂數；不改動戰局
  fight(b, rng) {
    const A = this.side(b).map(a => ({ ...a, l: 0 })), R = { j16: b.j16, j20: b.j20 }, n0 = R.j16 + R.j20, bn = () => A.reduce((s, a) => s + a.n, 0), b0 = bn(), rn = () => R.j16 + R.j20, killR = () => { const k = rng() * rn() < R.j16 ? 'j16' : 'j20'; R[k]--; }; let sam = 0, nav = 0;
    const st = this.s.sam[this.sam(b.z)], sh = A.find(a => a.ships);
    for (let i = 0, m = Math.min(st, b0 ? Math.ceil(n0 * .8) : n0); i < m && rn() > n0 * .4; i++) { sam++; if (rng() < (this.s.doc === 'shield' ? .37 : .3)) killR(); }
    if (sh) for (let i = 0, m = Math.min(sh.am, sh.ships * 3); i < m && rn() > n0 * .4; i++) { nav++; if (rng() < .3) killR(); }
    for (let t = 0; t < 8 && bn() > b0 * .5 && rn() > n0 * .4; t++) {
      const bp = A.reduce((s, a) => s + a.n * a.q, 0), rp = R.j16 * this.C.red.j16.q + R.j20 * this.C.red.j20.q, hit = p => Math.floor(p * .125 * (.4 + rng() * 1.2) + rng()), hr = hit(bp), hb = hit(rp * (this.s.doc === 'porcupine' ? .78 : 1));
      for (let i = 0; i < hr && rn() > 0; i++) killR(); for (let i = 0; i < hb && bn() > 0; i++) { let r = rng() * bn(); const a = A.find(a => (r -= a.n) < 0); if (a) { a.n--; a.l++; } }
    }
    const win = b0 > 0 && rn() <= n0 * .4 || b0 > 0 && bn() > b0 * .5 && rn() / n0 < bn() / b0; return { win, kills: n0 - rn(), lost: Object.fromEntries(A.filter(a => a.l).map(a => [a.k, a.l])), sam, nav };
  }
  odds(b) { if (!this.side(b).some(a => a.n)) return 0; let w = 0, x = (this.s.turn + 1) * 7919 + b.j16 * 31 + b.j20; const r = () => { x = (x + 0x6D2B79F5) | 0; let t = Math.imul(x ^ x >>> 15, 1 | x); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; for (let i = 0; i < 300; i++) w += this.fight(b, r).win; return Math.round(w / 3); }
  // 增援：還在基地待命的機隊才趕得到
  spare(b) { return Object.keys(this.C.units).filter(k => !this.C.units[k].sea && this.s.units[k].n > 0 && !this.zone(k) && !b.sent); }
  reinforce(b, u) { if (b.st !== 'open' || !this.spare(b).includes(u)) return false; this.s.units[u].at = b.z; b.sent = 1; return true; }
  settle(b, r, how) {
    const s = this.s, Z = this.C.zones[b.z]; b.st = how; b.r = r; s.sam[this.sam(b.z)] = Math.max(0, s.sam[this.sam(b.z)] - r.sam); if (r.nav && s.units[this.C.sea].at === b.z) s.units[this.C.sea].am = Math.max(0, s.units[this.C.sea].am - r.nav);
    for (const [k, n] of Object.entries(r.lost)) { const u = s.units[k], d = Math.min(u.n, n); u.n -= d; s.blueLost += d; if (u.n <= 0) u.at = this.C.units[k].b; } s.red.f = Math.max(0, s.red.f - r.kills); s.red.lost += r.kills;
    const d = how === 'left' ? -16 : r.win ? 12 : how === 'none' ? r.kills >= (b.j16 + b.j20) * .4 ? -13 : -17 : -18; b.d = d; s.zones[b.z] = clamp(s.zones[b.z] + d, 0, 100); if (r.win) { if (!this.C.convoy) s.hours -= 2; } else if (this.C.convoy) { b.hurt = Math.round(Z.hurt * (s.doc === 'surge' ? 1.25 : 1)); s.cv = Math.max(0, s.cv - b.hurt); } const L = Object.entries(r.lost).map(([k, n]) => `${this.C.units[k].n} ${n} 架`).join('、');
    s.log.push({ z: b.z, win: r.win, how, t: `${Z.n}：${how === 'left' ? '已撤離' : r.win ? '擊退紅方' : '未能守住'}`, d: `擊落 ${r.kills} 架${L ? `，損失 ${L}` : '，我方無損失'}${r.sam ? `，用掉${this.C.sn} ${r.sam} 枚` : ''}${r.nav ? `、${this.C.units[this.C.sea].w} ${r.nav} 枚` : ''}${b.hurt ? `，船團受損 ${b.hurt}%` : ''}` });
    if (this.s.battles.every(b => b.st !== 'open')) this.finish();
  }
  auto(b) { if (b.st !== 'open') return null; const r = this.fight(b, () => this.rnd()); this.settle(b, r, 'staff'); return r; }
  retreat(b) { if (b.st !== 'open') return; for (const k of this.at(b.z)) this.s.units[k].at = this.C.units[k].b; this.settle(b, { win: false, kills: 0, lost: {}, sam: 0, nav: 0 }, 'left'); }
  unopposed(b) { const r = this.fight(b, () => this.rnd()); this.settle(b, { ...r, win: false, lost: {} }, 'none'); }
  // 親自出擊：經國號、幻象與軍艦先牽制一部分敵機，其餘由玩家面對
  lead(b) { return this.C.lead.find(k => this.s.units[k].n > 0 && this.zone(k) === b.z) || null; }
  sortie(b) {
    const u = this.s.units, C = this.C, me = this.lead(b) || C.lead[0], T = this.at(b.z), sea = T.includes(C.sea), n0 = b.j16 + b.j20, help = T.filter(k => k !== me && !C.units[k].sea).reduce((a, k) => a + u[k].n * C.units[k].q * .5, 0), all = Math.ceil(n0 * .6), need = Math.max(2, all - Math.floor(help)), types = []; for (let i = 0; i < need; i++) types.push(i % 3 === 2 && b.j20 > Math.floor(i / 3) ? C.red.j20.k : C.red.j16.k);
    return { me, jets: u[me].n, need, types, held: all - need, sam: this.s.sam[this.sam(b.z)], ships: sea ? u[C.sea].n : 0, nav: sea ? u[C.sea].am : 0, hours: this.s.hours, h: this.clock.h, tx: { jet: C.units[me].n, sam: C.sn, nav: C.units[C.sea].w, ship: C.convoy ? '舒普號' : '塔江艦' } };
  }
  canFly(b) { return this.lead(b) ? '' : `需要 ${this.C.lead.map(k => this.C.units[k].n).join(' 或 ')} 在場`; }
  flown(b, o) { if (b.st !== 'open') return; const { held, me } = this.sortie(b), lost = o.lost ? { [me]: o.lost } : {}; if (!o.win) for (const k of this.at(b.z)) this.s.units[k].at = this.C.units[k].b; this.settle(b, { win: !!o.win, kills: Math.min(b.j16 + b.j20, o.kills + (o.win ? held : 0)), lost, sam: o.sam, nav: o.nav || 0 }, 'self'); if (o.win && b.j20 && !this.s.over && this.s.units[this.C.ace.me].n > 0 && this.s.turn - this.s.ace > 3) this.s.pend = b.z; }
  // 親自打贏後，紅方領隊會咬上來單挑。win 為 null 代表脫離
  duel(win) {
    const s = this.s, z = s.pend; s.pend = null; if (!z) return; s.ace = s.turn; if (win === null) return; const me = this.C.ace.me, u = s.units[me]; if (win) { s.red.f = Math.max(0, s.red.f - 1); s.red.lost++; s.zones[z] = Math.min(100, s.zones[z] + 6); } else { u.n = Math.max(0, u.n - 1); s.blueLost++; s.zones[z] = Math.max(1, s.zones[z] - 6); if (!u.n) u.at = this.C.units[me].b; }
    s.log.push({ z, win, how: 'ace', t: `雙機纏鬥：${win ? `擊落${this.C.red[this.C.ace.foe === 'j20' ? 'j20' : 'j16'].n} 領隊` : '座機被擊落'}`, d: `${this.C.zones[z].n}掌握度 ${win ? '+6' : '-6'}` });
  }
  // 特殊戰鬥（登陸戰、反潛、航艦決戰）交給參謀的勝算。制空越好、軍艦還在，越有把握
  landOdds() { const s = this.s, n = s.units[this.C.sea].n; if (s.what === 'sub') return 55 + n * 8; if (s.what === 'clash') return Math.round(clamp(this.air * .8 + s.units.f35c.n * 1.5 + n * 3, 10, 88)); return Math.round(clamp(2 + this.air * .8 + n * 4, 10, 90)); }
  // 帶進聯合戰場的戰況
  landing() { const s = this.s, m = s.sam.n + s.sam.c + s.sam.s; return { Initial_Air_Control: 100 - this.air, Taiwan_Air_Defense: m < 25 ? 'DAMAGED' : m < 45 ? 'FATIGUED' : 'INTACT', Red_Ammo_Stockpile: clamp(100 - s.red.lost, 40, 100), Coalition_Response_Hours: s.hours }; }
  // 灘頭雙方火力：制空越高，紅軍越難上岸
  get punch() { const a = clamp(this.air, 35, 85) - 60; return { BLUE: +(.45 + a * .0035).toFixed(3), RED: +(2.05 - a * .016).toFixed(3) }; }
  landed(win, how = 'self', lost = 0) {
    const s = this.s; if (s.phase !== 'land') return; if (s.what !== 'beach') return this.fought(win, how, lost); s.land = win ? 1 : 2; for (const k in s.zones) s.zones[k] = clamp(s.zones[k] + (win ? 6 : -20), 0, 100); if (win) s.hours = Math.max(0, s.hours - 3); s.log = [{ z: 'penghu', win, how, t: win ? '登陸戰：守住灘頭' : '登陸戰：紅軍建立灘頭堡', d: win ? '登陸部隊撤回，三個空域的掌握度 +6' : '機場受到砲擊，三個空域的掌握度 -20' }]; s.phase = 'plan'; this.judge();
  }
  // 特殊戰鬥由哪一型戰機出動：不管派駐在哪，挑還有飛機的主力
  get escort() { return this.C.lead.find(k => this.s.units[k].n > 0) || this.C.lead[0]; }
  // 美國線的兩場特殊戰鬥：反潛、航艦決戰
  fought(win, how, lost) {
    const s = this.s, all = d => { for (const k in s.zones) s.zones[k] = clamp(s.zones[k] + d, 1, 100); }; s.phase = 'plan'; if (lost) { const u = s.units[this.escort], n = Math.min(u.n, lost); u.n -= n; s.blueLost += n; }
    if (s.what === 'sub') { s.sub = 1; if (win) s.zones.bashi = clamp(s.zones.bashi + 10, 0, 100); else s.cv = Math.max(0, s.cv - 22); s.log = [{ z: 'bashi', win, how, t: win ? '反潛：潛艦被逼退' : '反潛：船團中魚雷', d: win ? '巴士海峽掌握度 +10' : '船團受損 22%' }]; this.judge(); return; }
    s.land = win ? 1 : 2; if (win) { all(8); s.dist = Math.max(0, s.dist - 30); s.red.f = Math.max(0, s.red.f - 8); } else { all(-16); s.cv = Math.max(0, s.cv - 24); } s.log = [{ z: 'east', win, how, t: win ? '航艦決戰：福建艦退出戰區' : '航艦決戰：我方航艦受創', d: win ? '船團多前進 30 公里，掌握度 +8' : '船團受損 24%，掌握度 -16' }]; this.judge();
  }
  finish() {
    const s = this.s; for (const [k, u] of Object.entries(s.units)) { if (this.C.zones[u.at]) { u.fat = Math.min(4, u.fat + 1); if (!s.battles.some(b => b.z === u.at)) s.zones[u.at] = Math.min(100, s.zones[u.at] + (this.C.units[k].sea ? 3 : 6)); } else { u.fat = Math.max(0, u.fat - 2); if (this.C.units[k].sea) u.am = this.C.units[k].am; } }
    s.turn++; if (this.C.convoy) { s.adv = Math.min(s.dist, Math.round(clamp(16 + (this.air - 40) * .58, 7, 40) * ({ surge: 1.13, denial: .95 }[s.doc] || 1))); s.dist -= s.adv; if (s.doc === 'global') s.red.f = Math.max(0, s.red.f - 2); } s.hours = Math.max(0, s.hours - STEP); if (s.turn % 2 === 0) s.supply = Math.min(9, s.supply + 1); s.phase = 'plan'; this.judge();
  }
  // 判定勝敗；最後階段一定會先遇到登陸戰
  judge() {
    const s = this.s;
    const C = this.C, E = C.end, over = (win, [t, d]) => { s.over = { win, t, d }; }, fight = w => { s.phase = 'land'; s.what = w; s.plan = []; }, jets = Object.keys(C.units).reduce((a, k) => a + (C.units[k].sea ? 0 : s.units[k].n), 0), down = Object.keys(C.zones).find(k => s.zones[k] <= 0);
    if (down) over(false, [`${C.zones[down].n}失守`, C.down[down]]); else if (this.air < 25) over(false, ['失去制空權', C.convoy ? '三條航道都壓不住了，船團被迫折返。' : '三個空域都壓不住了，聯軍無法進場。']); else if (!jets) over(false, ['戰機耗盡', '已經沒有可以升空的戰機。']); else if (C.convoy && s.cv <= 0) over(false, E.sunk);
    else if (C.subAt && !s.sub && s.turn >= C.subAt && !s.land) return fight('sub'); else if (!s.land && (s.hours <= LANDAT || s.red.f < 8 || C.convoy && s.dist <= 90)) return fight(C.final);
    else if (C.convoy && s.dist <= 0) over(true, E.goal); else if (s.hours <= 0) over(!C.convoy, E.time); else if (s.red.f < 8) over(true, E.red);
    if (s.over) s.phase = 'over'; else this.plan();
  }
}
