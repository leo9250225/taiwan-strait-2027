// 指揮中心的戰局：回合制，一回合 6 小時。純邏輯，不碰畫面，可在 Node 執行
export const BASES = { hualien: ['花蓮', 121.61, 24.02], hsinchu: ['新竹', 120.94, 24.82], taichung: ['台中', 120.62, 24.26], zuoying: ['左營', 120.27, 22.7] };
export const ZONES = { penghu: { n: '澎湖空域', x: 119.45, y: 23.62, r: .5, w: .46, k: 1.3, sam: 'c', fly: 1 }, north: { n: '北部海空域', x: 120.95, y: 25.62, r: .46, w: .28, k: 1, sam: 'n', fly: 1 }, south: { n: '西南空域', x: 119.22, y: 22.25, r: .46, w: .26, k: .9, sam: 's', fly: 1 } };
// q：空戰能力（相對 F-16V）
export const UNITS = {
  f16v: { n: 'F-16V', b: 'hualien', c: 8, q: 1, w: 'AIM-120', img: 'img/j_f16v.webp' }, m2000: { n: '幻象 2000-5', b: 'hsinchu', c: 6, q: .86, w: 'MICA', img: 'img/j_m2000.webp' },
  idf: { n: '經國號', b: 'taichung', c: 6, q: .78, w: '天劍二型', img: 'img/j_idf.webp' }, tuo: { n: '沱江級', b: 'zuoying', c: 2, sea: 1, q: 0, w: '海劍二', am: 24, img: 'img/u_tuo.webp' }
};
export const SAMS = { n: ['北部天弓三型', 121.42, 25.02], c: ['中部天弓三型', 120.5, 24.1], s: ['南部天弓三型', 120.33, 22.78] };
export const RED = { j16: { n: '殲-16', q: 1 }, j20: { n: '殲-20', q: 1.3 } }, FIELDS = { north: ['龍田', 119.45, 25.58], penghu: ['惠安', 118.8, 25.03], south: ['漳州', 117.75, 24.45] };
export const HOURS = 72, SAMMAX = 25, STEP = 6;
// 開局決策，影響整場仗
export const PLANS = {
  shield: { n: '台灣之盾', t: '防空優先', d: '天弓三型命中率提高' },
  porcupine: { n: '刺蝟反擊', t: '保存戰力', d: '我方戰機損失減少' },
  resilience: { n: '韌性動員', t: '外交求援', d: '聯軍提早 6 小時，多 1 份補給' }
};
export const LANDAT = 18;
// 主線的五步，大廳與指揮所共用
export const STEPS = [['決策', 'm_camp'], ['部署', 'm_cmd'], ['出擊', 'm_fly'], ['纏鬥', 'm_dog'], ['守灘', 'm_field']];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export class War {
  constructor(saved, seed = Date.now() % 1e9) {
    this.s = saved || { v: 1, turn: 0, hours: HOURS, seed, supply: 5, sam: { n: 25, c: 25, s: 25 }, red: { f: 84, lost: 0 }, blueLost: 0, zones: { penghu: 58, north: 76, south: 62 }, units: Object.fromEntries(Object.entries(UNITS).map(([k, u]) => [k, { n: u.c, at: u.b, to: null, fat: 0, am: u.am || 0 }])), phase: 'plan', battles: [], log: [], over: null };
    const d = this.s; d.doc ??= ''; d.land ??= 0; d.ace ??= -9; d.pend ??= null; if (!saved) this.plan();
  }
  rnd() { let t = this.s.seed = (this.s.seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  // 開局決策
  adopt(k) { if (this.s.doc || !PLANS[k]) return; this.s.doc = k; if (k === 'resilience') { this.s.hours -= 6; this.s.supply += 1; } }
  // 目前走到主線的哪一步
  get step() { const s = this.s; return !s.doc && !s.turn ? 0 : s.phase === 'land' ? 4 : s.pend ? 3 : s.phase === 'battle' ? 2 : 1; }
  // 第 1 天 06:00 開始
  get clock() { const h = 6 + this.s.turn * STEP; return { day: 1 + Math.floor(h / 24), h: h % 24 }; }
  get air() { return Math.round(Object.entries(ZONES).reduce((a, [k, z]) => a + this.s.zones[k] * z.w, 0)); }
  base(u) { return BASES[UNITS[u].b]; }
  zone(u) { const a = this.s.units[u].at; return ZONES[a] ? a : null; }
  // 下一回合紅方要打哪裡；玩家只看得到概略架數
  plan() {
    const s = this.s, size = Math.min(s.red.f, Math.round(9 + s.turn * .55 + this.rnd() * 4)), p = this.rnd(), ks = Object.keys(ZONES), wt = ks.map(k => ZONES[k].w + (70 - s.zones[k]) * .004), pick = L => { let r = this.rnd() * L.reduce((a, k) => a + Math.max(.05, wt[ks.indexOf(k)]), 0); for (const k of L) if ((r -= Math.max(.05, wt[ks.indexOf(k)])) < 0) return k; return L[0]; };
    const a = s.turn ? pick(ks) : 'penghu', two = s.turn > 0 && size > 8 && p < .62, b = two && pick(ks.filter(k => k !== a)), n = two ? Math.ceil(size * .6) : Math.min(size, 10), mk = (z, n) => { const j20 = Math.round(n * (.2 + this.rnd() * .25)); return { z, j20, j16: n - j20 }; };
    s.plan = size < 1 ? [] : [mk(a, n), ...(b ? [mk(b, Math.max(2, size - n))] : [])]; for (const q of s.plan) { const n = q.j16 + q.j20, o = this.rnd() < .5 ? 0 : 1; q.lo = Math.max(1, n - 1 - o); q.hi = n + 2 - o; }
  }
  intel(z) { return this.s.plan.find(p => p.z === z) || null; }
  order(u, to) { const x = this.s.units[u]; if (this.s.phase !== 'plan' || x.n <= 0 || !(ZONES[to] || to === UNITS[u].b)) return false; x.to = to === x.at ? null : to; return true; }
  refill(k) { const s = this.s; if (s.phase !== 'plan' || s.supply < 1 || s.sam[k] >= SAMMAX) return false; s.supply--; s.sam[k] = Math.min(SAMMAX, s.sam[k] + 5); return true; }
  at(z) { return Object.keys(UNITS).filter(k => this.s.units[k].at === z && this.s.units[k].n > 0); }
  // 執行：雙方同時行動
  execute() {
    const s = this.s; if (s.phase !== 'plan') return false; for (const u of Object.values(s.units)) { if (u.to) { u.at = u.to; u.to = null; } } s.log = []; s.battles = s.plan.map(p => ({ z: p.z, j16: p.j16, j20: p.j20, st: 'open' })); s.phase = 'battle';
    for (const b of s.battles) if (!this.at(b.z).length) this.unopposed(b); if (s.battles.every(b => b.st !== 'open')) this.finish(); return true;
  }
  open() { return this.s.battles.find(b => b.st === 'open') || null; }
  sam(z) { return ZONES[z].sam; }
  side(b) { return this.at(b.z).map(k => { const u = this.s.units[k], t = UNITS[k]; return { k, n: t.sea ? 0 : u.n, q: t.q * (1 - u.fat * .12), ships: t.sea ? u.n : 0, am: u.am }; }); }
  // 一場空戰。rng 可換成估算用亂數；不改動戰局
  fight(b, rng) {
    const A = this.side(b).map(a => ({ ...a, l: 0 })), R = { j16: b.j16, j20: b.j20 }, n0 = R.j16 + R.j20, bn = () => A.reduce((s, a) => s + a.n, 0), b0 = bn(), rn = () => R.j16 + R.j20, killR = () => { const k = rng() * rn() < R.j16 ? 'j16' : 'j20'; R[k]--; }; let sam = 0, nav = 0;
    const st = this.s.sam[this.sam(b.z)], sh = A.find(a => a.ships);
    for (let i = 0, m = Math.min(st, b0 ? Math.ceil(n0 * .8) : n0); i < m && rn() > n0 * .4; i++) { sam++; if (rng() < (this.s.doc === 'shield' ? .37 : .3)) killR(); }
    if (sh) for (let i = 0, m = Math.min(sh.am, sh.ships * 3); i < m && rn() > n0 * .4; i++) { nav++; if (rng() < .3) killR(); }
    for (let t = 0; t < 8 && bn() > b0 * .5 && rn() > n0 * .4; t++) {
      const bp = A.reduce((s, a) => s + a.n * a.q, 0), rp = R.j16 * RED.j16.q + R.j20 * RED.j20.q, hit = p => Math.floor(p * .125 * (.4 + rng() * 1.2) + rng()), hr = hit(bp), hb = hit(rp * (this.s.doc === 'porcupine' ? .78 : 1));
      for (let i = 0; i < hr && rn() > 0; i++) killR(); for (let i = 0; i < hb && bn() > 0; i++) { let r = rng() * bn(); const a = A.find(a => (r -= a.n) < 0); if (a) { a.n--; a.l++; } }
    }
    const win = b0 > 0 && rn() <= n0 * .4 || b0 > 0 && bn() > b0 * .5 && rn() / n0 < bn() / b0; return { win, kills: n0 - rn(), lost: Object.fromEntries(A.filter(a => a.l).map(a => [a.k, a.l])), sam, nav };
  }
  odds(b) { if (!this.side(b).some(a => a.n)) return 0; let w = 0, x = (this.s.turn + 1) * 7919 + b.j16 * 31 + b.j20; const r = () => { x = (x + 0x6D2B79F5) | 0; let t = Math.imul(x ^ x >>> 15, 1 | x); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; for (let i = 0; i < 300; i++) w += this.fight(b, r).win; return Math.round(w / 3); }
  // 增援：還在基地待命的機隊才趕得到
  spare(b) { return Object.keys(UNITS).filter(k => !UNITS[k].sea && this.s.units[k].n > 0 && !this.zone(k) && !b.sent); }
  reinforce(b, u) { if (b.st !== 'open' || !this.spare(b).includes(u)) return false; this.s.units[u].at = b.z; b.sent = 1; return true; }
  settle(b, r, how) {
    const s = this.s, Z = ZONES[b.z]; b.st = how; b.r = r; s.sam[this.sam(b.z)] = Math.max(0, s.sam[this.sam(b.z)] - r.sam); if (r.nav && s.units.tuo.at === b.z) s.units.tuo.am = Math.max(0, s.units.tuo.am - r.nav);
    for (const [k, n] of Object.entries(r.lost)) { const u = s.units[k], d = Math.min(u.n, n); u.n -= d; s.blueLost += d; if (u.n <= 0) u.at = UNITS[k].b; } s.red.f = Math.max(0, s.red.f - r.kills); s.red.lost += r.kills;
    const d = how === 'left' ? -16 : r.win ? 12 : how === 'none' ? r.kills >= (b.j16 + b.j20) * .4 ? -13 : -17 : -18; b.d = d; s.zones[b.z] = clamp(s.zones[b.z] + d, 0, 100); if (r.win) s.hours -= 2; const L = Object.entries(r.lost).map(([k, n]) => `${UNITS[k].n} ${n} 架`).join('、');
    s.log.push({ z: b.z, win: r.win, how, t: `${Z.n}：${how === 'left' ? '已撤離' : r.win ? '擊退紅方' : '未能守住'}`, d: `擊落 ${r.kills} 架${L ? `，損失 ${L}` : '，我方無損失'}${r.sam ? `，用掉天弓三型 ${r.sam} 枚` : ''}${r.nav ? `、海劍二 ${r.nav} 枚` : ''}` });
    if (this.s.battles.every(b => b.st !== 'open')) this.finish();
  }
  auto(b) { if (b.st !== 'open') return null; const r = this.fight(b, () => this.rnd()); this.settle(b, r, 'staff'); return r; }
  retreat(b) { if (b.st !== 'open') return; for (const k of this.at(b.z)) this.s.units[k].at = UNITS[k].b; this.settle(b, { win: false, kills: 0, lost: {}, sam: 0, nav: 0 }, 'left'); }
  unopposed(b) { const r = this.fight(b, () => this.rnd()); this.settle(b, { ...r, win: false, lost: {} }, 'none'); }
  // 親自出擊：經國號、幻象與軍艦先牽制一部分敵機，其餘由玩家面對
  sortie(b) {
    const u = this.s.units, T = this.at(b.z), n0 = b.j16 + b.j20, help = T.filter(k => k !== 'f16v' && !UNITS[k].sea).reduce((a, k) => a + u[k].n * UNITS[k].q * .5, 0), all = Math.ceil(n0 * .6), need = Math.max(2, all - Math.floor(help)), types = []; for (let i = 0; i < need; i++) types.push(i % 3 === 2 && b.j20 > Math.floor(i / 3) ? 'j20' : 'j16');
    return { jets: u.f16v.n, need, types, held: all - need, sam: this.s.sam[this.sam(b.z)], ships: T.includes('tuo') ? u.tuo.n : 0, nav: T.includes('tuo') ? u.tuo.am : 0, hours: this.s.hours, h: this.clock.h };
  }
  canFly(b) { return !ZONES[b.z].fly ? '這一區先由參謀指揮' : this.zone('f16v') !== b.z || this.s.units.f16v.n < 1 ? '需要 F-16V 在場' : ''; }
  flown(b, o) { if (b.st !== 'open') return; const held = this.sortie(b).held, lost = o.lost ? { f16v: o.lost } : {}; if (!o.win) for (const k of this.at(b.z)) this.s.units[k].at = UNITS[k].b; this.settle(b, { win: !!o.win, kills: Math.min(b.j16 + b.j20, o.kills + (o.win ? held : 0)), lost, sam: o.sam, nav: o.nav || 0 }, 'self'); if (o.win && b.j20 && !this.s.over && this.s.units.f16v.n > 0 && this.s.turn - this.s.ace > 3) this.s.pend = b.z; }
  // 親自打贏後，殲-20 領隊會咬上來單挑。win 為 null 代表脫離
  duel(win) {
    const s = this.s, z = s.pend; s.pend = null; if (!z) return; s.ace = s.turn; if (win === null) return; const u = s.units.f16v; if (win) { s.red.f = Math.max(0, s.red.f - 1); s.red.lost++; s.zones[z] = Math.min(100, s.zones[z] + 6); } else { u.n = Math.max(0, u.n - 1); s.blueLost++; s.zones[z] = Math.max(1, s.zones[z] - 6); if (!u.n) u.at = UNITS.f16v.b; }
    s.log.push({ z, win, how: 'ace', t: `雙機纏鬥：${win ? '擊落殲-20 領隊' : '座機被擊落'}`, d: `${ZONES[z].n}掌握度 ${win ? '+6' : '-6'}` });
  }
  // 登陸戰。制空越好、雄三還在，參謀越守得住
  landOdds() { const s = this.s; return Math.round(clamp(2 + this.air * .8 + s.units.tuo.n * 4, 10, 90)); }
  // 帶進聯合戰場的戰況
  landing() { const s = this.s, m = s.sam.n + s.sam.c + s.sam.s; return { Initial_Air_Control: 100 - this.air, Taiwan_Air_Defense: m < 25 ? 'DAMAGED' : m < 45 ? 'FATIGUED' : 'INTACT', Red_Ammo_Stockpile: clamp(100 - s.red.lost, 40, 100), Coalition_Response_Hours: s.hours }; }
  // 灘頭雙方火力：制空越高，紅軍越難上岸
  get punch() { const a = clamp(this.air, 35, 85) - 60; return { BLUE: +(.45 + a * .0035).toFixed(3), RED: +(2.05 - a * .016).toFixed(3) }; }
  landed(win, how = 'self') {
    const s = this.s; if (s.phase !== 'land') return; s.land = win ? 1 : 2; for (const k in s.zones) s.zones[k] = clamp(s.zones[k] + (win ? 6 : -20), 0, 100); if (win) s.hours = Math.max(0, s.hours - 3); s.log = [{ z: 'penghu', win, how, t: win ? '登陸戰：守住灘頭' : '登陸戰：紅軍建立灘頭堡', d: win ? '登陸部隊撤回，三個空域的掌握度 +6' : '機場受到砲擊，三個空域的掌握度 -20' }]; s.phase = 'plan'; this.judge();
  }
  finish() {
    const s = this.s; for (const [k, u] of Object.entries(s.units)) { if (ZONES[u.at]) { u.fat = Math.min(4, u.fat + 1); if (!s.battles.some(b => b.z === u.at)) s.zones[u.at] = Math.min(100, s.zones[u.at] + (UNITS[k].sea ? 3 : 6)); } else { u.fat = Math.max(0, u.fat - 2); if (UNITS[k].sea) u.am = UNITS[k].am; } }
    s.turn++; s.hours = Math.max(0, s.hours - STEP); if (s.turn % 2 === 0) s.supply = Math.min(9, s.supply + 1); s.phase = 'plan'; this.judge();
  }
  // 判定勝敗；最後階段一定會先遇到登陸戰
  judge() {
    const s = this.s;
    const jets = ['f16v', 'm2000', 'idf'].reduce((a, k) => a + s.units[k].n, 0); const down = Object.keys(ZONES).find(k => s.zones[k] <= 0); if (down) s.over = { win: false, t: `${ZONES[down].n}失守`, d: { penghu: '紅方掌握澎湖上空，海峽的門戶被打開。', north: '台北上空失去掩護，聯軍的北側航線被切斷。', south: '左營與南部機場暴露在紅方火力下。' }[down] }; else if (this.air < 25) s.over = { win: false, t: '失去制空權', d: '三個空域都壓不住了，聯軍無法進場。' }; else if (!jets) s.over = { win: false, t: '戰機耗盡', d: '已經沒有可以升空的戰機。' }; else if (!s.land && (s.hours <= LANDAT || s.red.f < 8)) { s.phase = 'land'; s.plan = []; return; } else if (s.hours <= 0) s.over = { win: true, t: '聯軍抵達', d: '你守住了海峽的天空，聯軍艦隊從東側進場。' }; else if (s.red.f < 8) s.over = { win: true, t: '紅方停止出擊', d: '紅方戰機損失過重，暫停空中攻勢。' };
    if (s.over) s.phase = 'over'; else this.plan();
  }
}
