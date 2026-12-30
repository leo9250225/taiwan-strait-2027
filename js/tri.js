// 三方戰略對戰的規則：台灣、美國同一邊，對大陸。同時暗中下令，一起揭曉。純邏輯，伺服器算，網頁只看自己那一份
export const T3 = ['TW', 'US', 'CN'], campOf = s => s === 'CN' ? 'RED' : 'BLUE', TURNS = 8, PLAN = 60, WIN = 2;
// 地點：land 可以登陸。沖繩是基地，用完好程度計算
export const ZONE = {
  north: { n: '北部', x: 121.1, y: 25.85, land: 1 }, mid: { n: '澎湖', x: 119.35, y: 23.95, land: 1 }, south: { n: '南部', x: 119.75, y: 22.05, land: 1 },
  east: { n: '花蓮外海', x: 123.4, y: 23.5 }, oki: { n: '沖繩', x: 127.75, y: 26.3 }
};
export const ZK = Object.keys(ZONE), LK = ZK.filter(z => ZONE[z].land);
// c 起始數量、by 點一次派多少、cap 上限、go 能去的地方（沒寫就是都能去）、keep 打完會回來
export const SIDE3 = {
  TW: { n: '台灣', job: '守住本島和澎湖', im: 'img/room_tw.webp', base: [121.2, 24.2], units: {
    jet: { n: 'F-16V', u: '架', c: 14, by: 2, cap: 16, keep: 1, im: 'img/j_f16v.webp', go: [...LK, 'east'], why: '只守台灣', d: '搶制空，可再出動' },
    sam: { n: '天弓三型', u: '枚', c: 20, by: 2, cap: 24, im: 'img/u_tk3.webp', go: LK, why: '射程不到', d: '攔飛彈、打飛機' },
    asm: { n: '雄風三型', u: '枚', c: 16, by: 2, cap: 20, im: 'img/u_hf3.webp', go: LK, why: '沒有登陸艦', d: '打登陸艦' },
    tank: { n: 'M1A2T', u: '輛', c: 6, by: 1, cap: 6, im: 'img/u_m1a2t.webp', go: LK, why: '只能守陸地', d: '加入守軍' } } },
  US: { n: '美國', job: '護送補給，或守沖繩', im: 'img/room_us.webp', base: [126.2, 24.2], units: {
    jet: { n: 'F/A-18E', u: '架', c: 12, by: 2, cap: 14, keep: 1, im: 'img/j_fa18e.webp', d: '守外海，護送補給' },
    sam: { n: '標準六型', u: '枚', c: 14, by: 2, cap: 16, im: 'img/u_burke.webp', d: '攔飛彈、打飛機' },
    asm: { n: '魚叉飛彈', u: '枚', c: 8, by: 2, cap: 10, im: 'img/j_fa18e.webp', go: LK, why: '沒有登陸艦', d: 'F/A-18E 發射，打登陸艦' } } },
  CN: { n: '大陸', job: `拿下 ${WIN} 處`, im: 'img/room_cn.webp', base: [118.2, 25.6], units: {
    jet: { n: '殲-16', u: '架', c: 26, by: 2, cap: 26, keep: 1, im: 'img/j_j16.webp', d: '搶制空，可再出動' },
    bm: { n: '東風-16', u: '枚', c: 20, by: 2, cap: 20, im: 'img/u_df16.webp', go: [...LK, 'oki'], why: '沒有固定陣地', d: '打飛彈陣地或沖繩' },
    ship: { n: '071 登陸艦', s: '登陸艦', u: '艘', c: 9, by: 1, cap: 9, keep: 1, im: 'img/u_s071.webp', go: LK, why: '這裡不登陸', d: '送部隊上岸' } } }
};
export const canGo = (s, k, z) => { const U = SIDE3[s]?.units[k]; return !!U && Object.hasOwn(ZONE, z) && (!U.go || U.go.includes(z)); };
// 電腦那一方的強弱：真人那一方的命中率倍數
const HELP = { easy: 1.18, mid: 1, hard: .88 };
export class Tri {
  constructor(seed = 1, help = 1, who = 'BLUE') {
    this.sd = seed; this.help = help; this.who = who; this.turn = 1; this.ph = 'plan'; this.over = null; this.log = []; this.pend = null; this.fights = 0; this.lastF = ''; this.oki = 100; this.sup = 0;
    this.st = Object.fromEntries(T3.map(s => [s, Object.fromEntries(Object.entries(SIDE3[s].units).map(([k, u]) => [k, u.c]))]));
    this.z = Object.fromEntries(LK.map(z => [z, { g: 4, t: 0, f: 0 }])); this.dn = Object.fromEntries(T3.map(s => [s, 0])); this.clear();
  }
  static help(lv) { return HELP[lv] || 1; }
  clear() { this.o = Object.fromEntries(T3.map(s => [s, {}])); this.ok = {}; }
  rnd() { let t = this.sd = (this.sd + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  hit(p, camp) { return this.rnd() < p * (this.who === camp ? this.help : 1); }
  /* ---------- 下令 ---------- */
  used(s, k) { return Object.values(this.o[s]).reduce((a, q) => a + (q[k] || 0), 0); }
  free(s, k) { return this.st[s][k] - this.used(s, k); }
  // 派兵；n 是負的就是收回
  put(s, k, z, n) {
    if (this.ph !== 'plan' || this.ok[s] || !canGo(s, k, z) || this.z[z]?.f || z === 'oki' && this.oki <= 0) return false; const q = this.o[s][z] ||= {}, d = Math.max(-(q[k] || 0), Math.min(this.free(s, k), Math.trunc(n) || 0)); if (!d) return false; q[k] = (q[k] || 0) + d; if (!q[k]) delete q[k]; if (!Object.keys(q).length) delete this.o[s][z]; return true;
  }
  wipe(s, z) { if (this.ph !== 'plan' || this.ok[s]) return; if (z) delete this.o[s][z]; else this.o[s] = {}; }
  // 參謀：會看守軍、灘頭部隊、剩下的回合來分配，帶一點變化
  staff(s) {
    if (this.ph !== 'plan') return; this.o[s] = {}; const ok = this.ok[s]; delete this.ok[s]; const L = LK.filter(z => !this.z[z].f), left = TURNS - this.turn + 1, S = this.st[s], put = (k, z, n) => n > 0 && this.put(s, k, z, Math.round(n)), r = () => .6 + this.rnd() * .8, pick = (A, w) => A.map(a => [a, w(a) * r()]).sort((a, b) => b[1] - a[1]).map(a => a[0]);
    if (s === 'CN') {
      const T = pick(L, z => 6 - this.z[z].g + this.z[z].t * 1.5), a = T[0], b = T[1], okiGo = this.oki > 0 && this.rnd() < (this.oki < 60 ? .7 : .35), m = Math.ceil(S.bm / Math.max(2, left - 1)); if (!a) return;
      if (okiGo) put('bm', 'oki', m * .7); put('bm', a, okiGo ? m * .5 : m); const go = this.turn > 1 || this.rnd() < .5, two = b && this.rnd() < .4; if (go) { put('ship', a, two ? S.ship * .6 : S.ship * .85); if (two) put('ship', b, S.ship * .4); }
      put('jet', a, S.jet * (two ? .45 : .6)); if (two) put('jet', b, S.jet * .3); if (this.rnd() < .5) put('jet', 'east', S.jet * .22); if (okiGo && this.rnd() < .4) put('jet', 'oki', S.jet * .2); put('jet', a, this.free(s, 'jet'));
    } else {
      const T = pick(L, z => 5 - this.z[z].g + this.z[z].t * 2), use = k => Math.ceil(S[k] / Math.max(1.6, left * .62));
      if (s === 'TW') { const w = [.45, .33, .22]; T.forEach((z, i) => { put('jet', z, S.jet * w[i]); put('sam', z, use('sam') * w[i] * 1.2); put('asm', z, use('asm') * w[i] * 1.25); }); if (S.tank && (this.turn > 1 || this.rnd() < .5)) put('tank', T[0], Math.ceil(S.tank / 3)); if (T[0]) put('jet', T[0], this.free(s, 'jet')); }
      else { const e = this.rnd() < .8; if (e) put('jet', 'east', S.jet * .5); if (this.oki > 0) { put('sam', 'oki', use('sam') * .6); if (this.rnd() < .4) put('jet', 'oki', S.jet * .3); } if (T[0]) { put('jet', T[0], this.free(s, 'jet')); put('sam', T[0], use('sam') * .5); put('asm', T[0], use('asm') * .7); if (T[1]) put('asm', T[1], use('asm') * .5); } }
    }
    if (ok) this.ok[s] = 1;
  }
  /* ---------- 揭曉 ---------- */
  // 三方都定案：扣掉飛彈、排好這一回合的步驟
  go() {
    if (this.ph !== 'plan') return; this.ph = 'run'; this.tl = []; this.f3 = 0; const q = (s, z, k) => this.o[s][z]?.[k] || 0; this.w = Object.fromEntries(ZK.map(z => [z, { z, tw: q('TW', z, 'jet'), us: q('US', z, 'jet'), cn: q('CN', z, 'jet'), sam: q('TW', z, 'sam') + q('US', z, 'sam'), asm: q('TW', z, 'asm') + q('US', z, 'asm'), bm: q('CN', z, 'bm'), ship: q('CN', z, 'ship'), sup: 0 }]));
    this.mv = T3.flatMap(s => Object.entries(this.o[s]).flatMap(([z, a]) => Object.entries(a).map(([k, n]) => [s, k, z, n]))); for (const s of T3) for (const k of ['sam', 'asm', 'bm', 'tank']) if (this.st[s][k] !== undefined) this.st[s][k] -= this.used(s, k); for (const z of LK) this.z[z].g += q('TW', z, 'tank');
    const size = z => this.w[z].ship * 3 + Math.min(this.w[z].tw + this.w[z].us, this.w[z].cn); this.steps = ZK.filter(z => { const w = this.w[z]; return w.tw + w.us + w.cn + w.bm + w.ship + (this.z[z]?.t || 0) > 0; }).sort((a, b) => size(b) - size(a)).flatMap(z => [['bm', z], ['air', z], ['sea', z], ['land', z]]);
  }
  // 往下算，遇到可以親自打的大戰就停下來（pend）。can：有真人想打時才停
  run(can = () => false) {
    while (!this.pend && this.steps.length) { const [k, z] = this.steps[0], w = this.w[z], b = w.tw + w.us; // 登陸艦三艘以上、兩邊都有戰機：空、海、陸合成一場
      if (!this.f3 && this.fights < 3 && k === 'air' && w.ship >= 3 && b >= 2 && w.cn >= 2 && !this.z[z].f && can('all')) { const m = Math.min(8, b); return this.pend = { k: 'all', z, b: m, us: Math.round(m * w.us / b), r: Math.min(8, w.cn), n: w.cn, ship: Math.min(6, w.ship), sam: w.sam, asm: w.asm, g: this.z[z].g, t: this.z[z].t }; }
      if (!this.f3 && this.fights < 3 && (k === 'air' && Math.min(b, w.cn) >= 4 && (this.lastF !== 'air' || !this.steps.some(q => q[0] === 'sea' && this.w[q[1]].ship)) && can('air') || k === 'land' && this.lastF !== 'land' && this.z[z] && this.z[z].t >= 2 && this.z[z].g > 0 && can('land'))) { this.pend = k === 'air' ? { k, z, b: Math.min(8, b), r: Math.min(8, w.cn), n: w.cn } : { k, z, b: this.z[z].g, r: Math.min(18, 5 + this.z[z].t * 3) }; return this.pend; } this.steps.shift(); this[k](w, z); }
    if (!this.pend) this.done(); return this.pend;
  }
  say(z, k, d) { this.tl.push({ z, k, ...d }); }
  // 親自打的結果；null 是交給參謀。每回合最多問一次，一場最多親自打 3 次
  fought(r) {
    const p = this.pend; if (!p) return; this.pend = null; this.steps.shift(); this.f3 = 1; const w = this.w[p.z]; if (!r) { this[p.k === 'all' ? 'air' : p.k](w, p.z); return; } this.fights++; this.lastF = p.k;
    const lb = Math.max(0, Math.min(p.b, p.b - r.b)), lr = Math.max(0, Math.min(p.r, p.r - r.r)); if (p.k === 'air') this.air(w, p.z, [lb, lr, r.win]);
    // 聯合作戰：一場打完空、海、陸三步。擊沉的登陸艦不會回來；守住了，已上岸的也清光
    else if (p.k === 'all') { this.steps = this.steps.filter(q => q[1] !== p.z); this.air(w, p.z, [lb, lr, r.win]); const k = Math.min(w.ship, r.sunk || 0); this.st.CN.ship -= k; this.z[p.z].t += w.ship - k; this.say(p.z, 'sea', { n: w.ship, k2: k, asm: w.asm, me: 1 }); this.land(w, p.z, r.win, 1); }
    else this.land(w, p.z, r.win);
  }
  bm(w, z) {
    if (!w.bm) return; let n = w.bm, cut = 0, use = 0; for (let i = 0; i < n; i++) if (w.sam > 0) { w.sam--; use++; if (this.hit(.62, 'BLUE')) cut++; } let k = 0; for (let i = 0; i < n - cut; i++) if (this.hit(.75, 'RED')) k++;
    if (z === 'oki') { const d = Math.min(this.oki, k * 9); this.oki -= d; return this.say(z, 'bm', { n, cut, dmg: d }); } let sam = 0, jet = 0; for (let i = 0; i < k; i++) if (w.sam > 0) { const d = Math.min(2, w.sam); w.sam -= d; sam += d; } else if (w.tw > 0 && this.rnd() < .6) { w.tw--; this.st.TW.jet--; jet++; } else if (this.z[z].g > 1 && this.rnd() < .35) this.z[z].g--; this.say(z, 'bm', { n, cut, sam, jet });
  }
  lose(w, n) { let tw = 0; for (let i = 0; i < n; i++) if (w.tw && this.rnd() * (w.tw + w.us) < w.tw) { w.tw--; this.st.TW.jet--; tw++; } else if (w.us) { w.us--; this.st.US.jet--; } return tw; }
  air(w, z, got) {
    let b0 = w.tw + w.us, r0 = w.cn; if (!b0 && !r0) return; let lb = 0, lr = 0, sk = 0; if (got) { [lb, lr] = got; this.lose(w, lb); w.cn -= lr; this.st.CN.jet -= lr; r0 = Math.min(8, r0); b0 = Math.min(8, b0); }
    else { for (let i = 0, m = Math.min(w.sam, w.cn); i < m; i++) { w.sam--; if (this.hit(.34, 'BLUE') && w.cn) { w.cn--; sk++; } } let b = b0, r = w.cn; for (let t = 0; t < 4 && b && r; t++) { let kb = 0, kr = 0; for (let i = 0; i < b; i++) if (this.hit(.13, 'BLUE')) kr++; for (let i = 0; i < r; i++) if (this.hit(.12, 'RED')) kb++; kb = Math.min(kb, b); kr = Math.min(kr, r); b -= kb; r -= kr; if (b < b0 * .5 || r < r0 * .5) break; } lb = b0 - b; lr = r0 - r; this.lose(w, lb); w.cn = r; this.st.CN.jet -= lr; }
    const b = w.tw + w.us; w.sup = got ? got[2] ? 1 : -1 : b === w.cn ? 0 : b > w.cn ? 1 : -1; this.say(z, 'air', { b0, r0, lb, lr, sk, sup: w.sup, me: got ? 1 : 0 }); if (z === 'oki' && w.sup < 0 && this.oki > 0) { const d = Math.min(this.oki, w.cn * 2); this.oki -= d; if (d) this.say(z, 'hit', { dmg: d }); }
  }
  sea(w, z) { if (!w.ship) return; let n = w.ship, k = 0; for (let i = 0; i < w.asm && k < n; i++) if (this.hit(w.sup < 0 ? .3 : .42, 'BLUE')) k++; if (w.sup > 0) for (let i = 0; i < (w.tw + w.us) / 2 && k < n; i++) if (this.hit(.22, 'BLUE')) k++; this.st.CN.ship -= k; this.z[z].t += n - k; this.say(z, 'sea', { n, k2: k, asm: w.asm }); }
  land(w, z, got, big) {
    const q = this.z[z]; if (!q || q.f || !q.t) return; const g0 = q.g, t0 = q.t; if (got === true) { q.t = 0; if (q.g > 1) q.g--; } else if (got === false) { q.g = Math.max(0, q.g - (big ? 4 : 3)); q.t = Math.max(1, q.t - 1); }
    else for (let i = 0; i < 2 && q.g && q.t; i++) { let a = 0, b = 0; for (let j = 0; j < q.g; j++) if (this.hit(w.sup > 0 ? .5 : .4, 'BLUE')) a++; for (let j = 0; j < q.t; j++) if (this.hit(w.sup < 0 ? .29 : .21, 'RED')) b++; q.t = Math.max(0, q.t - a); q.g = Math.max(0, q.g - b); }
    if (!q.g && q.t) q.f = 1; else if (!q.g) q.g = 1; this.say(z, 'land', { t0, lt: t0 - q.t, lg: Math.max(0, g0 - q.g), g: q.g, t: q.t, f: q.f, me: got === undefined ? 0 : 1 });
  }
  // 回合結束：補給、沖繩修理、勝負
  get took() { return LK.filter(z => this.z[z].f).length + (this.oki <= 0 ? 1 : 0); }
  done() {
    const e = this.w.east, S = this.st, add = (s, k, n) => { S[s][k] = Math.min(SIDE3[s].units[k].cap, S[s][k] + n); }; if (e.us > 0 && e.sup >= 0) { this.sup++; add('TW', 'sam', 3); add('TW', 'asm', 3); add('TW', 'jet', 1); this.say('east', 'sup', { ok: 1 }); } else this.say('east', 'sup', { ok: 0, why: e.cn > 0 ? 'cn' : 'none' });
    if (this.oki >= 50) { add('US', 'jet', 1); add('US', 'sam', 1); add('US', 'asm', 1); } else if (this.oki <= 0 && !this.okd) { this.okd = 1; S.US.jet = Math.max(0, S.US.jet - 3); }
    const end = (w, why) => { this.over = { w, why }; }; if (this.took >= WIN) end('RED', `大陸拿下${[...LK.filter(z => this.z[z].f), ...(this.oki <= 0 ? ['oki'] : [])].map(z => ZONE[z].n).join('、')}`); else if (S.CN.ship <= 0 && !LK.some(z => this.z[z].t) && this.oki > 0) end('BLUE', '登陸艦全部沉沒'); else if (this.turn >= TURNS) end('BLUE', '守滿 72 小時，聯軍抵達'); this.ph = this.over ? 'over' : 'show';
  }
  next() { if (this.ph !== 'show') return; this.turn++; this.ph = 'plan'; this.clear(); }
  // 給某一方看的內容：對手的命令在揭曉前看不到，剩餘總數是雷達和情報給的確切數字
  view(s) {
    const mine = campOf(s), see = q => campOf(q) === mine; return { turn: this.turn, ph: this.ph, st: this.st, z: this.z, oki: this.oki, sup: this.sup, took: this.took, o: Object.fromEntries(T3.filter(see).map(q => [q, this.o[q]])), ok: T3.filter(q => this.ok[q]), ...(this.ph === 'plan' ? {} : { mv: this.mv, tl: this.tl, pend: this.pend }), over: this.over };
  }
}
