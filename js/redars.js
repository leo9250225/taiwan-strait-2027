// 紅軍彈藥庫：打掉一個少一個，沒貨就不能發射；登陸艦沉光後改用民用滾裝渡輪搶港口。數量是遊戲設定，種類照公開資料。純邏輯，掛在 War 上
import { lvN } from './scale.js';
// st 開局庫存（中級）、re 每回合補多少。渡輪是民船，可以再徵用，但要占到港口或架好水橋才能卸載；水橋三艘一組
export const RED = {
  dr: { n: '攻擊無人機', u: '架', st: 80, re: 4, d: '先來探路', img: 'img/u_loiterCN.webp' },
  df16: { n: '東風-16', u: '枚', st: 30, re: 1, d: '打機場、晶片廠', img: 'img/u_df16.webp' },
  cj10: { n: '長劍-10', u: '枚', st: 20, re: 1, d: '打雷達、陣地', img: 'img/u_cj10.webp' },
  phl: { n: 'PHL-16 火箭', u: '枚', st: 40, re: 3, d: '掩護登陸', img: 'img/u_phl16.webp' },
  s071: { n: '071 登陸艦', u: '艘', st: 8, re: 0, d: '載戰車搶灘', img: 'img/u_s071.webp' },
  s075: { n: '075 兩棲攻擊艦', u: '艘', st: 4, re: 0, d: '載直升機', img: 'img/u_s075.webp' },
  ferry: { n: '滾裝渡輪', u: '艘', st: 12, re: 1, d: '要有港口或水橋', img: 'img/u_ferry.webp' },
  bridge: { n: '水橋駁船', u: '組', st: 2, re: 0, d: '沒港口也能卸載', set: 1, img: 'img/u_wbr.webp' }
};
// 失守後會被紅軍拿去卸載的港口：小戰場代號 → [名稱, 哪一片海域]
export const PORTS = { tport: ['台中港', 'penghu'], kport: ['高雄港', 'south'], port: ['花蓮港', 'north'] };
const PHL = 10, OUT = { bm: 'df16', drone: 'dr' };
export const RedMix = {
  redCap(k) { return RED[k].set || this.C.atk ? RED[k].st : lvN(RED[k].st, this.s.lv); },
  // 每回合補多少：玩家自己是紅軍時，不隨難度變
  redRe(k) { return this.C.atk ? RED[k].re : lvN(RED[k].re, this.s.lv); },
  redInit() { const s = this.s; if (s.rs) return; s.rs = Object.fromEntries(Object.keys(RED).map(k => [k, this.redCap(k)])); s.rs.s071 = Math.max(0, s.rs.s071 - (s.fl?.sunk || 0)); s.rp = {}; },
  // 換難度：照剩下的比例重算
  redLevel(a) { const r = this.s.rs; if (!r) return; const old = this.s.lv; for (const k in RED) { this.s.lv = a; const c = this.redCap(k); this.s.lv = old; r[k] = Math.round(r[k] / c * this.redCap(k)); } },
  redTake(k, n) { const r = this.s.rs, d = Math.min(r[k], Math.max(0, Math.round(n))); r[k] -= d; return d; },
  redTick() { const r = this.s.rs; if (r) for (const k in RED) if (RED[k].re) r[k] = Math.min(this.redCap(k), r[k] + this.redRe(k)); },
  // 渡輪要在哪裡卸載：占到的港口優先，其次水橋
  redDock() { const s = this.s, p = Object.keys(PORTS).find(k => s.rp[k]); return p ? { po: p } : s.rs.bridge > 0 ? { br: 1 } : null; },
  get redFerry() { const r = this.s.rs; return !!r && r.s071 < 1; },
  // 還有沒有辦法把部隊送上岸
  get redLift() { const r = this.s.rs; return !r || r.s071 > 0 || r.ferry > 0 && !!this.redDock(); },
  redCan(k) { const r = this.s.rs; return !r || (k === 'fleet' ? this.redLift : k === 'drone' ? r.dr >= 4 || r.cj10 >= 3 : k === 'bm' ? r.df16 >= 2 : true); },
  // 抽到的攻勢沒有彈藥就換一種；飛彈排在無人機後面
  redPick(k) { const s = this.s; if (!s.rs) return k; if (k === 'bm' && !s.rdr) { const i = s.bag.lastIndexOf('drone'); if (i >= 0) { s.bag[i] = 'bm'; k = 'drone'; } } if (k === 'solo' || this.redCan(k)) return k; return ['drone', 'bm', 'fleet'].find(q => this.redCan(q)) || null; },
  // 事件開始：從庫存撥兵力。扣帳等打完，換難度才對得起來
  redSend(e) {
    const s = this.s, r = s.rs; if (!r) return; if (e.k === 'fleet' && this.redFerry) { e.fe = 1; const d = this.redDock() || {}; Object.assign(e, d); if (d.po) e.z = PORTS[d.po][1]; }
    if (e.k === 'drone') { if (r.dr < 4 || s.rdr && r.cj10 >= 4 && this.rnd() < .35) { e.cj = 1; e.m = 5 + Math.floor(this.rnd() * 3); } s.rdr = 1; } if (e.k === 'shore') { e.ph = Math.min(PHL, r.phl); if (e.ph < PHL) e.n = Math.max(2, e.n - 2); }
  },
  redLim(e) { const r = this.s.rs; if (!r) return; const cut = k => { e.n0 = e.n = Math.max(1, Math.min(e.n, r[k])); }; if (e.k === 'bm') cut('df16'); if (e.k === 'drone') cut(e.cj ? 'cj10' : 'dr'); if (e.k === 'fleet') { let n = Math.max(1, e.fe ? r.ferry : r.s071); e.v = e.v.filter(v => v.t !== 'l' || n-- > 0); if (e.fe) for (const v of e.v) if (v.t === 'l') v.y = 'ferry'; e.n0 = e.v.length; } },
  // 雄風三型夠遠夠快：命中兩枚以上，後方的 075 也會被打沉一艘
  redFar(t) { const r = this.s.rs; if (!r || t.fe || t.h75 || r.s075 < 1) return 0; t.h75 = 1; r.s075--; return 1; },
  // 打完扣帳。回傳戰報要加的一句
  redPay(e, win) {
    const s = this.s, r = s.rs; if (!r) return ''; if (e.k === 'bm') this.redTake('df16', e.n0); if (e.k === 'drone') this.redTake(e.cj ? 'cj10' : 'dr', e.n0); if (e.k === 'shore') this.redTake('phl', e.ph); if (e.k !== 'fleet') return '';
    const sk = e.v.filter(v => v.t === 'l' && !v.hp).length + (e.usl || 0); if (e.usn && !e.fe) r.s075 = Math.max(0, r.s075 - 1);
    if (e.fe) { this.redTake('ferry', sk); if (win && e.po) { delete s.rp[e.po]; return `${PORTS[e.po][0]}奪回。`; } if (win && e.br && r.bridge) { r.bridge--; return '水橋毀掉一組。'; } return ''; }
    this.redTake('s071', sk); return this.redSunk();
  },
  // 最後一艘登陸艦剛沉：只告訴台灣玩家一次。sk71：1 等視窗跳出來、2 講過了
  redSunk() { const s = this.s; if (s.sk71 || s.rs.s071 > 0) return ''; s.sk71 = 1; return this.redSee ? '' : '紅軍登陸艦已全數沉沒，改用民用渡輪，目標是搶港口。'; },
  // 庫存數字只有紅軍玩家看得到；台灣這回合選了偵察，才有這四類的粗略情報：full 充足、low 不足、out 用盡
  get redSee() { return this.s.side === 'CN'; },
  redIntel() { const r = this.s.rs; if (!r || !this.has('rec')) return null; return [['飛彈火箭', ['df16', 'cj10', 'phl'], 'phl'], ['無人機', ['dr'], 'dr'], ['登陸艦', ['s071', 's075'], 's075'], ['渡輪與水橋', ['ferry', 'bridge'], 'bridge']].map(([n, K, im]) => { const f = K.reduce((a, k) => a + r[k] / this.redCap(k), 0) / K.length; return { n, img: RED[im].img, st: f <= 0 ? 'out' : f < .5 ? 'low' : 'full' }; }); },
  /* ---------- 城市攻擊波 ---------- */
  // st：這一波所有小戰場的 [種類, 數量]。庫存不夠分，每一處就按比例少
  redWave(L) { const r = this.s.rs, o = {}; if (!r) return null; for (const [k, w] of Object.entries(OUT)) { const n = L.filter(q => q[0] === k).reduce((a, q) => a + q[1], 0); o[k] = n ? Math.min(1, r[w] / n) : 1; } o.heli = Math.round(3 * (1 - r.s075 / this.redCap('s075'))); o.fe = +this.redFerry; return o; },
  redWaveN(k, n) { const q = this.s.fr?.rr; return !q ? n : k === 'heli' ? Math.max(3, n - q.heli) : q[k] < 1 ? Math.max(1, Math.round(n * q[k])) : n; },
  // T：[小戰場代號, 種類, 數量, 守住沒, 擊沉幾艘]
  redWavePay(T, fe) { const s = this.s; if (!s.rs) return ''; for (const [k, kind, n, w, sk] of T) { if (OUT[kind]) this.redTake(OUT[kind], n); if (kind === 'shore') this.redTake('phl', PHL); if (kind === 'fleet') { this.redTake(fe ? 'ferry' : 's071', sk); if (!w && PORTS[k]) s.rp[k] = 1; } } return fe ? '' : this.redSunk(); }
};
