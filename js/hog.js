// 刺蝟戰略：飛彈庫存、逐次選擇武器，以及登陸艦隊、無人機群、彈道飛彈、漁船群四種事件。純邏輯，掛在 War 上
// 庫存與命中率都是遊戲平衡用的虛構數字。src：bat 天弓陣地、ar 共用庫存、gun 不耗彈、unit 艦上彈藥
import { lvN, RATE, PKL } from './scale.js';
import { PORTS } from './redars.js';
export const ARMS = {
  tk3: { n: '天弓三型', src: 'bat', img: 'img/u_tk3.webp', at: 'sam', per: [.6, 1, 2], pk: { air: .3, drone: .75, bm: .42 }, bad: { drone: '打無人機太浪費' } },
  tk2: { n: '天弓二型', src: 'ar', st: 20, cap: 24, re: 5, img: 'img/u_tk2.webp', per: [.6, 1, 2], pk: { air: .26, drone: .6 }, bad: { drone: '打無人機太浪費' } },
  pac3: { n: '愛國者三型', us: 1, src: 'ar', st: 19, cap: 20, re: 3, img: 'img/u_pac3.webp', per: [.6, 1, 2], pk: { air: .42, bm: .68, drone: .85 }, bad: { air: '留給彈道飛彈更划算', drone: '打無人機太浪費' } },
  tc2: { n: '陸射劍二', src: 'ar', st: 20, cap: 24, re: 6, img: 'img/u_ls2.webp', per: [.6, 1, 2], pk: { drone: .62 }, mob: 1 },
  stg: { n: '刺針', us: 1, src: 'ar', st: 36, cap: 40, re: 10, img: 'img/u_stingTW.webp', per: [.6, 1, 2], pk: { drone: .4 } },
  gun: { n: '35 快砲', src: 'gun', img: 'img/u_gdf.webp', per: [1, 1, 1], pk: { drone: .28 }, once: 1 },
  hf3: { n: '雄風三型', src: 'ar', st: 14, cap: 16, re: 2, img: 'img/u_hf3.webp', fix: [2, 4, 6], dmg: 2, pk: { fleet: .56 } },
  hf2: { n: '雄風二型', src: 'ar', st: 34, cap: 38, re: 6, img: 'img/u_hf2.webp', fix: [4, 8, 12], dmg: 1, pk: { fleet: .42 } },
  // 機動載具：射完就轉移陣地。lo 只打得到登陸艦
  hms: { n: '海馬士', us: 1, src: 'ar', st: 18, cap: 18, re: 6, img: 'img/u_himars.webp', fix: [3, 6, 12], dmg: 1, pk: { fleet: .5, shore: .42 }, mob: 1, lo: 1, note: '只打登陸艦' },
  // 海馬士也能裝戰術飛彈：只打對岸集結區，用完不補
  atac: { n: 'ATACMS 飛彈', us: 1, src: 'ar', st: 6, cap: 6, re: 0, img: 'img/u_himars.webp', fix: [2, 2, 2], dmg: 1, pk: {}, note: '只打對岸集結區' },
  harp: { n: '岸置魚叉', us: 1, src: 'ar', st: 20, cap: 20, re: 4, img: 'img/u_harp.webp', fix: [4, 6, 10], dmg: 1, pk: { fleet: .46 }, mob: 1 },
  lt2: { n: '雷霆 2000', src: 'ar', st: 48, cap: 60, re: 24, img: 'img/u_lt2000.webp', fix: [12, 24, 36], dmg: .3, pk: { fleet: .26, shore: .16 }, mob: 1, lo: 1, note: '只打登陸艦' },
  ave: { n: '復仇者', us: 1, src: 'ar', st: 24, cap: 32, re: 8, img: 'img/u_avenger.webp', per: [.6, 1, 2], pk: { drone: .46 }, mob: 1 },
  // 裝甲部隊：數量就是還能作戰的輛數
  m1: { n: 'M1A2T 戰車', us: 1, src: 'veh', key: 'm1a2t', st: 12, cap: 12, re: 2, img: 'img/u_m1a2t.webp', fix: [4, 8, 12], pk: { shore: .4 } },
  cm: { n: 'CM-34 雲豹', src: 'veh', key: 'cm34', st: 12, cap: 12, re: 3, img: 'img/u_cm34.webp', fix: [4, 8, 12], pk: { shore: .3 } },
  // 金門守軍的戰車，只在金門海灘用
  m60: { n: 'M60A3 戰車', us: 1, src: 'veh', key: 'm60a3', st: 8, cap: 8, re: 2, img: 'img/u_m60a3.webp', fix: [2, 4, 6], pk: {} },
  jf1: { n: '勁蜂一型', src: 'ar', st: 36, cap: 40, re: 12, img: 'img/u_jf1.webp', fix: [6, 12, 18], dmg: .34, pk: { fleet: .42, shore: .4 }, uav: 1 },
  ch: { n: '劍翔', src: 'ar', st: 10, cap: 12, re: 4, img: 'img/u_ch.webp', fix: [2, 4, 6], dmg: 0, pk: { fleet: .4 }, uav: 1, note: '壓制護衛艦雷達' },
  kq: { n: '快奇無人艇', src: 'ar', st: 8, cap: 10, re: 3, img: 'img/u_kq.webp', fix: [2, 4, 6], dmg: 1.2, pk: { fleet: .4 }, uav: 1, note: '想定' },
  hs2: { n: '海劍二', src: 'unit', u: 'tuo', f: 'am', img: 'img/u_tuo.webp', each: 5, pk: { air: .3, drone: .55 } },
  sm2: { n: '標準二型', src: 'unit', u: 'kee', f: 'am', img: 'img/u_kee.webp', each: 5, pk: { air: .38, drone: .7 } },
  tuoS: { n: '雄風二型、三型', src: 'unit', u: 'tuo', f: 'as', img: 'img/u_tuo.webp', each: 4, dmg: 1.3, pk: { fleet: .48 } },
  kh6S: { n: '雄風二型', src: 'unit', u: 'kh6', f: 'as', img: 'img/u_kh6.webp', each: 4, dmg: 1, pk: { fleet: .46 } },
  keeS: { n: '艦射魚叉', src: 'unit', u: 'kee', f: 'as', img: 'img/u_kee.webp', each: 4, dmg: 1, pk: { fleet: .46 } }
};
export const QN = ['節約', '標準', '齊射'];
export const EVN = { fleet: '登陸艦隊', drone: '無人機群', bm: '東風-16 彈道飛彈', fish: '不明漁船群', shore: '兩棲部隊搶灘' };
export const UN = { bm: '枚', fleet: '艘', shore: '輛' };
const LIMIT = { fleet: 3, drone: 2, bm: 2, fish: 5, shore: 3 };
// 漁船線索：前五個可疑，後四個正常。單一可疑線索不能當證據
export const CLUES = ['船位訊號關閉', '編隊直線前進', '甲板多支天線', '跟著軍艦走', '沒有漁具', '正在下網', '甲板有漁獲', '單獨作業', '返航中'];
// 三種戰術對命中率的影響：[武器, 目標, 倍率]。台灣之盾強在防空，刺蝟反擊強在打軍艦
const DOCPK = { shield: (w, k) => k === 'fleet' ? .85 : { tk3: 1.22, tk2: 1.15, pac3: 1.12 }[w] || 1, porcupine: (w, k) => k === 'fleet' ? ARMS[w].mob || ARMS[w].uav || /^hf/.test(w) ? 1.2 : 1 : /^(tk|pac)/.test(w) ? .85 : 1 };
// 六次事件的組合：選什麼戰術，紅軍就從你的弱點和你要守的地方下手
const BAG = { shield: ['drone', 'bm', 'bm', 'solo', 'drone', 'fleet'], porcupine: ['fleet', 'fleet', 'fish', 'fleet', 'solo', 'drone'] }, FIRST = { shield: 'drone' };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sum = o => Object.values(o).reduce((a, b) => a + b, 0);
export const Hog = {
  hogInit() {
    this.aidInit(); const s = this.s; s.ar ??= {}; for (const [k, w] of Object.entries(ARMS)) if (w.src === 'ar' || w.src === 'veh') s.ar[k] ??= w.st; s.chip ??= 100; s.fl ??= { sunk: 0, leak: 0, guide: 0, hm: 0 }; s.ev ??= null; s.evp ??= null; s.bag ??= []; for (const b of s.battles || []) b.n0 ??= b.j16 + b.j20; s.last ??= ''; this.redInit();
    for (const [k, u] of Object.entries(this.C.units)) { s.units[k] ??= { n: u.c, at: u.b, to: null, fat: 0, am: u.am || 0 }; if (u.sea) s.units[k].as ??= u.as || 0; }
  },
  stock(w, z) { const W = ARMS[w]; return W.src === 'bat' ? this.s.sam[z ? this.sam(z) : 'c'] : W.src === 'gun' ? 99 : W.src === 'unit' ? this.s.units[W.u].n > 0 ? this.s.units[W.u][W.f] : 0 : this.s.ar[w]; },
  spend(w, z, n) { const W = ARMS[w]; if (W.src === 'bat') this.s.sam[this.sam(z)] -= n; else if (W.src === 'unit') this.s.units[W.u][W.f] -= n; else if (W.src === 'ar') this.s.ar[w] -= n; },
  // 這次能用哪些武器。艦艇要在同一片海域才打得到
  arms(t, kind) { return Object.keys(ARMS).filter(w => { const W = ARMS[w]; return W.pk[kind] && !(W.once && t.used?.[w]) && (W.src !== 'unit' || this.ship(t, W.u)) && !(W.lo && kind === 'fleet' && !t.v.some(v => v.t === 'l' && v.hp > 0)); }); },
  // 軍艦在現場就能打；不在現場可以調過來，每艘船每回合只能換一次海域
  ship(t, k) { const u = this.s.units[k]; return u.n > 0 && t.k !== 'bm' && (u.at === t.z || u.mv !== this.s.turn && !(this.s.battles || []).some(b => b.z === u.at && b.st === 'open' && b !== t)); },
  sail(t, w) { const W = ARMS[w]; if (W.src !== 'unit') return; const u = this.s.units[W.u]; if (u.at !== t.z) { u.at = t.z; u.mv = this.s.turn; u.fat = Math.min(4, u.fat + 1); } },
  count(t) { return t.k === 'fleet' ? t.v.filter(v => v.hp > 0 && !v.in).length : t.k ? t.n : t.j16 + t.j20; },
  salvo(t, w, q) { const W = ARMS[w], n = this.count(t), want = W.fix ? W.fix[q] : W.src === 'unit' ? Math.ceil(this.s.units[W.u].n * W.each * [.5, 1, 1.6][q]) : Math.ceil(n * W.per[q]); return Math.min(want, this.stock(w, t.z)); },
  pk(t, w) { const W = ARMS[w], k = t.k || 'air'; let p = W.pk[k] * (DOCPK[this.s.doc]?.(w, k) || 1) * (k === 'fleet' && this.s.amb ? 1.2 : 1); if (k === 'fleet' && W.dmg) p *= 1 - Math.max(0, t.v.filter(v => v.t === 'e' && v.hp > 0).length - t.sup) * .1; if (k === 'fleet') p *= 1 - this.s.fl.guide * .05; if (this.s.aid?.done.intel) p *= 1.1; if (this.has('rec')) p *= 1.08; p *= PKL[this.s.lv]; return clamp(p, .05, .95); },
  // 期望戰果，浮窗直接顯示
  expect(t, w, q) { const n = this.salvo(t, w, q), p = this.pk(t, w), W = ARMS[w]; return t.k === 'fleet' ? W.dmg ? Math.round(n * p * W.dmg / 2 * 10) / 10 : Math.round(n * p) : Math.round(this.count(t) * (1 - (1 - p) ** (n / Math.max(1, this.count(t))))); },
  // 同一種陸上飛彈連續發射，陣地可能被反制
  risk(t, w) { const W = ARMS[w]; return (W.src === 'bat' || W.src === 'ar' && !W.uav) && t.used?.[w] ? W.mob ? this.s.doc === 'porcupine' ? 0 : 8 : { porcupine: 12, shield: 45 }[this.s.doc] || 35 : 0; },
  volley(t, w, q) {
    const W = ARMS[w], n = this.salvo(t, w, q), out = { w, n, hit: 0, sunk: 0, back: 0 }; if (n < 1) return null; this.sail(t, w); const risk = this.risk(t, w), p = this.pk(t, w); this.spend(w, t.z, n); (t.used ??= {})[w] = (t.used[w] || 0) + n;
    for (let i = 0; i < n; i++) {
      if (!this.count(t)) break; if (this.rnd() >= p) continue; out.hit++;
      if (t.k === 'fleet') { if (!W.dmg) { t.sup++; continue; } const A = t.v.filter(v => v.hp > 0 && !v.in), L = A.filter(v => v.t === 'l'); if (W.lo && !L.length) break; const v = L.length && (W.lo || this.rnd() < .7) ? L[Math.floor(this.rnd() * L.length)] : A[Math.floor(this.rnd() * A.length)]; v.hp = Math.max(0, +(v.hp - W.dmg).toFixed(2)); if (v.hp < .05) { v.hp = 0; out.sunk++; } }
      else if (t.k) t.n--; else { const k = this.rnd() * (t.j16 + t.j20) < t.j16 ? 'j16' : 'j20'; t[k]--; t.kk = (t.kk || 0) + 1; }
    }
    if (w === 'hf3' && t.k === 'fleet' && out.hit > 1) out.lhd = this.redFar(t);
    if (risk && this.rnd() * 100 < risk) { out.back = Math.min(5, this.stock(w, t.z)); this.spend(w, t.z, out.back); }
    if (W.src === 'veh') { let k = 0; for (let i = 0; i < t.n; i++) if (this.rnd() < .13) k++; out.veh = Math.min(k, n, this.s.ar[w]); this.s.ar[w] -= out.veh; }
    if (W.src === 'unit' && t.k === 'fleet') { const E = t.v.filter(v => v.t === 'e' && v.hp > 0).length, u = this.s.units[W.u]; if (this.rnd() < .09 * E) { u.n--; out.lost = this.C.units[W.u].n; if (!u.n) u.at = this.C.units[W.u].b; } }
    if (out.veh) t.vl = (t.vl || 0) + out.veh; t.act = (t.act || 0) + 1; out.left = this.count(t); if (!t.k) { if (out.left <= t.n0 * .4) this.settle(t, { win: true, kills: 0, lost: {}, sam: 0, nav: 0 }, 'msl'); } else if (!out.left || t.act >= LIMIT[t.k]) this.evEnd(); return out;
  },
  // 親自操作飛彈陣地、軍艦打完一場的結果。敵機沒擊退時留在戰場上，可以再換別的裝備接手
  manned(t, w, o) {
    this.sail(t, w);     const W = ARMS[w], n = Math.min(o.used, this.stock(w, t.z)), out = { w, n, hit: o.kills, back: 0 }; if (W.src === 'veh') { out.veh = Math.min(o.lost || 0, this.s.ar[w]); this.s.ar[w] -= out.veh; } else if (W.src !== 'gun') this.spend(w, t.z, n); (t.used ??= {})[w] = (t.used[w] || 0) + n; (t.did ??= {})[w] = 1; if (out.veh) t.vl = (t.vl || 0) + out.veh; t.act = (t.act || 0) + 1;
    if (o.dead) { if (W.src === 'unit') { const u = this.s.units[W.u]; u.n--; out.lost = this.C.units[W.u].n; if (u.n <= 0) { u.n = 0; u.at = this.C.units[W.u].b; } } else if (W.src !== 'gun') { out.back = Math.min(5, this.stock(w, t.z)); this.spend(w, t.z, out.back); } }
    if (t.k === 'fleet') { t.sup += o.jams || 0; for (const [i, hp] of o.ships) t.v[i].hp = hp; /* 靠岸的登陸艦已經上岸，不能再從海上打；海上沒有登陸艦了，護衛艦就撤退 */ for (const i of o.ashore || []) t.v[i].in = 1; out.sunk = o.kills; out.left = this.count(t); if (!t.v.some(v => v.t === 'l' && v.hp > 0 && !v.in) || t.act >= LIMIT.fleet) this.evEnd(); } else if (t.k) { t.n = Math.max(0, t.n - o.kills); out.left = t.n; this.evEnd(); } else { t.j16 = Math.max(0, t.j16 - o.j16); t.j20 = Math.max(0, t.j20 - o.j20); t.kk = (t.kk || 0) + o.kills; out.left = this.count(t); if (out.left <= t.n0 * .4) this.settle(t, { win: true, kills: 0, lost: {}, sam: 0, nav: 0 }, 'msl'); } return out;
  },
  hold(b) { if (b.st === 'open') this.settle(b, { win: false, kills: 0, lost: {}, sam: 0, nav: 0 }, 'hold'); },
  usedText(t) { return Object.entries(t.used || {}).filter(([w]) => ARMS[w].src !== 'gun' && ARMS[w].src !== 'veh').map(([w, n]) => `${ARMS[w].n} ${n} ${w === 'kq' ? '艘' : ARMS[w].uav ? '架' : '枚'}`).join('、'); },
  // 掛魚叉出擊反艦、派機打無人機：機隊會疲勞，也可能折損
  airStrike(u) {
    const s = this.s, e = s.ev, x = s.units[u]; if (!e || e.air || x.n < 1) return null; e.air = u; const out = { w: 'agm', u, n: 0, hit: 0, sunk: 0, lost: 0 }; x.fat = Math.min(4, x.fat + 1);
    if (e.k === 'fleet') { const E = e.v.filter(v => v.t === 'e' && v.hp > 0).length, p = .5 * (1 - Math.max(0, E - e.sup) * .1); out.n = Math.min(8, x.n * 2); for (let i = 0; i < out.n; i++) { const A = e.v.filter(v => v.hp > 0 && !v.in); if (!A.length || this.rnd() >= p) continue; out.hit++; const v = A[Math.floor(this.rnd() * A.length)]; v.hp = Math.max(0, +(v.hp - 1).toFixed(2)); if (v.hp < .05) { v.hp = 0; out.sunk++; } } out.lost = Math.min(x.n, (this.rnd() < .16 * E ? 1 : 0)); }
    else { out.n = x.n; const p = { f16v: .75, m2000: .7, idf: .85 }[u] || .7; for (let i = 0; i < x.n && e.n > 0; i++) if (this.rnd() < p) { e.n--; out.hit++; } }
    if (out.lost) { x.n -= out.lost; s.blueLost += out.lost; if (!x.n) x.at = this.C.units[u].b; } e.act = (e.act || 0) + 1; out.left = this.count(e); if (!out.left || e.act >= LIMIT[e.k]) this.evEnd(); return out;
  },
  // 彈道飛彈來襲前疏散戰機
  disperse() { const e = this.s.ev; if (!e || e.k !== 'bm' || e.dis || e.chip) return; e.dis = 1; for (const [k, u] of Object.entries(this.s.units)) if (u.at === e.base && !this.C.units[k].sea) u.fat = Math.min(4, u.fat + 1); },
  /* ---------- 事件 ---------- */
  planEvent() {
    const s = this.s; s.evp = null; if (!s.turn || !s.plan.length || s.plan.length > 1) return; if (!s.bag.length) { const first = !s.bagged; s.bagged = 1; s.bag = [...(BAG[s.doc] || ['fleet', 'drone', 'fish', 'bm', 'solo', 'fleet'])]; for (let i = s.bag.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [s.bag[i], s.bag[j]] = [s.bag[j], s.bag[i]]; } if (first) s.bag.push(...s.bag.splice(s.bag.indexOf(FIRST[s.doc] || 'fleet'), 1)); }
    const k = this.redPick(s.bag.pop()); if (!k) return; const Z = Object.keys(this.C.zones), z = Z[Math.floor(this.rnd() * Z.length)]; if (k === 'solo') { const o = Z.filter(q => q !== s.plan[0].z), a = o[Math.floor(this.rnd() * o.length)], j = this.rnd() < .6; s.plan.push({ z: a, j16: +!j, j20: +j, lo: 1, hi: 1, solo: 1 }); return; } s.evp = { k, z: k === 'fleet' && this.redFerry && this.redDock()?.po ? PORTS[this.redDock().po][1] : z };
  },
  startEvent() {
    const s = this.s, { k, z, n } = s.evp, r = () => this.rnd(), e = { k, z, act: 0, used: {} }; s.evp = null; s.phase = 'event'; s.ev = e;
    if (k === 'fleet') { e.sup = 0; e.m = [3 + Math.floor(s.turn / 4), 2 + (r() < .4)]; this.redSend(e); this.evShips(e); this.aidFleet(e); e.n0 = e.v.length; }
    if (k === 'shore') { e.n0 = e.n = n; e.m = n / RATE[s.lv]; this.redSend(e); e.n0 = e.n; }
    if (k === 'drone') { e.m = 8 + Math.floor(r() * 5) + Math.floor(s.turn / 3); this.redSend(e); e.n0 = e.n = lvN(e.m, s.lv); this.redLim(e); }
    if (k === 'bm') { const B = ['hualien', 'hsinchu', 'taichung'], w = b => Object.entries(s.units).reduce((a, [u, x]) => a + (x.at === b && !this.C.units[u].sea ? x.n : 0), 0); e.base = B.sort((a, b) => w(b) - w(a))[0]; if (s.chip === 100 && r() < .45) { e.chip = 1; e.base = 'hsinchu'; } e.z = { hualien: 'south', hsinchu: 'north', taichung: 'penghu' }[e.base]; e.m = 4 + Math.floor(r() * 3); e.n0 = e.n = lvN(e.m, s.lv); this.redLim(e); }
    if (k === 'fish') { const pick = (a, n) => { a = [...a]; const o = []; while (n--) o.push(a.splice(Math.floor(r() * a.length), 1)[0]); return o; }; e.b = Array.from({ length: 8 }, () => { const t = +(r() < .42), bad = t ? 2 + (r() < .4) : +(r() < .5); return { t, c: pick([...pick([0, 1, 2, 3, 4], bad), ...pick([5, 6, 7, 8], 3 - bad)], 3), k: 1, st: 0 }; }); if (!e.b.some(b => b.t)) Object.assign(e.b[3], { t: 1, c: [0, 1, 8] }); e.n0 = 8; e.scan = 2; e.cg = 2; }
  },
  // 登陸艦隊的編組：l 登陸艦、e 護衛艦
  evShips(e) { const [l, x] = e.m, lv = this.s.lv, n = lvN(l + x, lv), L = Math.min(n - 1, lvN(l, lv)); e.v = [...Array(L).fill('l'), ...Array(n - L).fill('e')].map(t => ({ t, hp: 2 })); this.redLim(e); },
  // 難度換了，還沒開打的事件重算數量
  evFit(e) { if (e.m == null) return; if (e.k === 'fleet') { this.evShips(e); if (e.usn) this.aidCut(e); if (e.tpn) this.tpCut(e); e.n0 = e.v.length; } else if (e.n !== undefined) { e.n0 = e.n = lvN(e.m, this.s.lv); this.redLim(e); } },
  // 漁船：scan 無人機靠近看、board 海巡登檢、jam 干擾通訊、hit 無人機攻擊。st：1 已放行、2 已逼退、3 失去作用、4 遭擊中
  fish(a, ids = []) {
    const s = this.s, e = s.ev; if (e?.k !== 'fish') return null; const L = ids.map(i => e.b[i]).filter(b => b && !b.st), o = { a, n: L.length, ok: 0, civ: 0 };
    if (a === 'scan') { if (!e.scan) return null; e.scan--; e.b.forEach(b => b.k = Math.min(3, b.k + 1)); return o; }
    if (!L.length) return null; if (a === 'board') { if (!e.cg) return null; e.cg--; for (const b of L.slice(0, 3)) { b.st = b.t ? 2 : 1; b.k = 3; o.ok += b.t; } o.n = Math.min(3, L.length); }
    if (a === 'jam') { if (e.jam) return null; e.jam = 1; for (const b of L) if (b.t && this.rnd() < .7) { b.st = 3; o.ok++; } }
    if (a === 'hit') { const n = Math.min(L.length, s.ar.jf1); if (!n) return null; s.ar.jf1 -= n; e.used.jf1 = (e.used.jf1 || 0) + n; for (const b of L.slice(0, n)) if (this.rnd() < .85) { b.st = 4; b.k = 3; if (b.t) o.ok++; else { o.civ++; e.civ = (e.civ || 0) + 1; } } }
    e.act++; if (e.act >= LIMIT.fish || !e.b.some(b => b.t && !b.st)) this.evEnd(); return o;
  },
  evEnd() {
    const s = this.s, e = s.ev; if (!e) return; const Z = this.C.zones[e.z], hurt = n => Math.round(n * ({ shield: .6, porcupine: 1.2 }[s.doc] || 1) * (this.has('evac') ? .5 : 1)), add = (z, d) => { s.zones[z] = clamp(s.zones[z] + d, 0, 100); }, U = this.usedText(e), use = U ? `用掉${U}。` : ''; let win, t, d; s.ev = null;
    if (e.k === 'fleet') { const L = e.v.filter(v => v.t === 'l'), sk = L.filter(v => !v.hp).length, lk = L.length - sk, es = e.v.filter(v => v.t === 'e' && !v.hp).length; s.fl.sunk += sk; s.fl.leak += lk; win = lk <= sk; add(e.z, win ? s.doc === 'porcupine' ? 11 : 6 : -4 - lk); const us = s.doc === 'porcupine' ? this.usSoon(sk, 9) : 0, P = this.redPay(e, win), nm = e.fe ? '渡輪' : '登陸艦'; s.fl.guide = 0; s.amb = 0; t = win ? `擋下${nm}隊` : `${nm}隊突破`; d = `擊沉${nm} ${sk} 艘、護衛艦 ${es} 艘，${lk} 艘抵達近岸。${P}${use}${lk ? '載著兩棲戰車搶灘。' : ''}${us ? `美軍早到 ${us} 小時。` : ''}`; if (lk) s.evp = { k: 'shore', z: e.z, n: Math.min(10, 2 + lk * 2) }; }
    if (e.k === 'shore') { this.redPay(e); const k = e.n0 - e.n; win = e.n <= e.n0 * .34; add(e.z, win ? 3 : -2 * e.n); if (win) s.fl.leak = Math.max(0, s.fl.leak - 1); t = win ? '守住灘頭' : '敵軍占住灘頭'; d = `擊毀登陸車 ${k} 輛${e.n ? `，${e.n} 輛${win ? '退回海上' : '站穩灘頭'}` : ''}${e.vl ? `，我方損失裝甲車輛 ${e.vl} 輛` : ''}。${use}`; }
    if (e.k === 'drone') { this.redPay(e); win = e.n <= e.n0 * .3; add(e.z, win ? 5 : -hurt(Math.min(12, Math.ceil(e.n * (e.cj ? 2 : 1.3))))); const k = Z.sam, x = Math.min(s.sam[k], Math.floor(e.n / 2)); s.sam[k] -= x; const Q = e.cj ? '枚' : '架'; t = e.cj ? win ? '擋下長劍-10' : '長劍-10 突破' : win ? '擊退無人機群' : '無人機群突破'; d = `擊落 ${e.n0 - e.n} ${Q}，${e.n} ${Q}突破${x ? `，毀損天弓 ${x} 枚` : ''}。${use}`; }
    if (e.k === 'bm') this.redPay(e);
    if (e.k === 'bm' && e.chip) { win = e.n <= 1; const h = e.n; if (h) { s.chip = Math.max(10, 100 - h * 18); s.supply = Math.max(0, s.supply - 1); s.hours += 3; } add(e.z, win ? 4 : -hurt(8)); t = h ? '新竹科學園區遇襲' : '守住新竹科學園區'; d = `攔截 ${e.n0 - h} 枚，${h} 枚落地。${h ? `晶片產能剩 ${s.chip}%，全球供應鏈中斷，聯軍調度延後 3 小時，補給 -1。` : '晶片供應沒有中斷。'}${use}`; }
    else if (e.k === 'bm') { const T = Object.keys(s.units).filter(k => s.units[k].at === e.base && !this.C.units[k].sea && s.units[k].n > 0); let lost = 0; for (let i = 0; i < e.n; i++) if (!e.dis && T.length && this.rnd() < (this.has('fix') ? .2 : .45)) { const u = s.units[T[Math.floor(this.rnd() * T.length)]]; if (u.n > 1) { u.n--; lost++; s.blueLost++; } } win = e.n <= 1; const sp = e.n > 1 && s.supply > 0; if (sp) s.supply--; if (!win) add(e.z, -hurt(2 * e.n)); else add(e.z, 3); t = `${this.C.bases[e.base][0]}基地${win ? '擋下彈道飛彈' : '遭彈道飛彈命中'}`; d = `攔截 ${e.n0 - e.n} 枚，${e.n} 枚落地${lost ? `，地面損失戰機 ${lost} 架` : e.dis ? '，戰機已疏散' : ''}${sp ? '，補給 -1' : ''}。${use}`; }
    if (e.k === 'fish') { const m = e.b.filter(b => b.t), left = m.filter(b => !b.st).length, civ = e.civ || 0; s.fl.guide = Math.min(4, left); win = left <= 1 && !civ; add(e.z, win ? 5 : -2 * left); if (civ) { s.hours += 3 * civ; for (const z in s.zones) add(z, -3 * civ); } t = civ ? '誤擊平民漁船' : win ? '識破偽裝漁船' : '偽裝漁船混入近海'; d = `${m.length} 艘偽裝船，處置 ${m.length - left} 艘。${civ ? `誤擊 ${civ} 艘漁船，聯軍延後 ${3 * civ} 小時，三個空域 -${3 * civ}。` : ''}${left ? '剩下的會替登陸艦隊指路。' : ''}${use}`; }
    s.log.push({ z: e.z, win, how: 'ev', t: `${Z.n}：${t}`, d }); this.finish();
  },
  // 參謀代打事件：照常識用便宜的武器，不浪費
  staffEvent() {
    let g = 0; const e = this.s.ev; if (!e) return; if (e.k === 'fish') { this.fish('scan'); this.fish('scan'); const bad = () => e.b.map((b, i) => [b, i]).filter(([b]) => !b.st && b.c.filter(c => c < 5).length > 1).map(q => q[1]); if (bad().length) this.fish('board', bad()); if (this.s.ev && bad().length) this.fish('board', bad()); if (this.s.ev) this.evEnd(); return; }
    if (e.k === 'bm') this.disperse(); const P = { fleet: this.s.doc === 'porcupine' ? ['harp', 'hms', 'hf2', 'jf1', 'hf3'] : ['hf2', 'harp', 'jf1', 'hf3', 'hms'], shore: ['m1', 'hms', 'cm', 'lt2', 'jf1'], drone: ['gun', 'tc2', 'ave', 'stg'], bm: ['pac3', 'tk3'] }[e.k]; while (this.s.ev === e && g++ < 4) { const w = P.find(w => !e.used[w] && this.salvo(e, w, 1) > 0); if (!w) break; this.volley(e, w, 1); } if (this.s.ev === e) this.evEnd();
  },
  // 事件交給參謀的勝算：拿目前戰況的副本，讓參謀各打一次
  staffOdds() { const s = this.s, key = JSON.stringify([s.ev, s.sam, s.ar, s.units]); if (this._so?.[0] === key) return this._so[1]; const J = JSON.stringify(s); let w = 0; for (let i = 0; i < 80; i++) { const c = new this.constructor(JSON.parse(J)), n = c.s.log.length; c.s.seed = i * 7919 + 13; c.staffEvent(); w += !!c.s.log[n]?.win; } const o = Math.round(w / .8); this._so = [key, o]; return o; },
  // 部署建議：一支主力去最可能被打的空域，其餘照顧掌握度低的地方
  advise() { const s = this.s, C = this.C, J = Object.keys(C.units).filter(k => !C.units[k].sea && s.units[k].n > 0).sort((a, b) => s.units[a].fat - s.units[b].fat || s.units[b].n - s.units[a].n), T = [...s.plan].sort((a, b) => b.hi - a.hi); J.forEach((k, i) => this.order(k, s.units[k].fat > 2 && J.length > 1 || !T.length ? C.units[k].b : T[i === 1 && T[1] ? 1 : 0].z)); if (T[0]) for (const k of ['tuo', 'kee', 'burke']) if (s.units[k]?.n > 0) this.order(k, s.units[k].am > 5 ? T[0].z : C.units[k].b); if (s.units.kh6?.n > 0) this.order('kh6', s.evp?.k === 'fleet' ? s.evp.z : C.units.kh6.b); },
  bare() { const s = this.s; return s.plan.filter(p => !Object.entries(s.units).some(([k, u]) => !this.C.units[k].sea && u.n > 0 && (u.to || u.at) === p.z)); },
  himars() { const s = this.s; if (s.phase !== 'land' || s.ar.atac < 2) return false; s.ar.atac -= 2; s.fl.hm++; return true; }
};
