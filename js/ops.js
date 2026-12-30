// 六小時作戰計畫：每回合四選二，三種戰術各有自己的四項。紅方每兩回合請求一次友邦牽制（查證後只留四項），偵察可以提早拆穿。純邏輯，掛在 War 上
import { ARMS } from './hog.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), HOME = ['tk2', 'tc2', 'hf3', 'hf2', 'jf1', 'lt2'];
export const OPS = {
  cap: { n: '攔截', d: '先打下 1～2 架', img: 'img/j_f16v.webp' },
  amo: { n: '補飛彈', d: '補最缺的四種', img: 'img/u_hf2.webp' },
  rec: { n: '偵察', d: '看紅方下一步', img: 'img/u_e2k.webp' },
  fix: { n: '修機場', d: '機隊恢復體力', img: 'img/u_idf.webp' },
  amb: { n: '埋伏', d: '打軍艦更準', img: 'img/u_himars.webp' },
  evac: { n: '疏散', d: '城市受損減半', img: 'img/ty_sta.webp' },
  ask: { n: '求援', d: '聯軍早 1 小時', img: 'img/u_kc46.webp' }
};
// 三種戰術各能做哪四件事；沒選戰術的舊進度照原本四項
export const OPSET = { shield: ['cap', 'amo', 'rec', 'fix'], porcupine: ['amb', 'amo', 'rec', 'cap'], resilience: ['evac', 'ask', 'amo', 'fix'] };
// 紅方的友邦只能牽制，不會上場打。p 是遊戲設定
export const RAID = {
  say: { n: '俄羅斯公開聲援紅方', d: '歐洲制裁變難談', no: '俄羅斯的聲援沒有回響', p: 90 },
  para: { n: '紅方拿到俄製空降裝備', d: '登陸戰會更難守', no: '俄製空降裝備沒有送到', p: 60 },
  sea: { n: '俄羅斯轟炸機飛到日本海', d: '日本更難開放基地', no: '俄羅斯轟炸機沒有出動', p: 45 },
  nk: { n: '北韓試射飛彈', d: '美軍晚 6 小時到', no: '北韓沒有動作', p: 25 }
};
const EV = { fleet: '登陸艦隊', drone: '無人機群', fish: '不明漁船', bm: '彈道飛彈' };
export const OpsMix = {
  get raid() { return this.s.raid ??= { done: {}, news: null }; },
  // 這回合還沒定計畫
  get opsOn() { const s = this.s; return !globalThis.__noOps && !!this.C.hog && s.phase === 'plan' && !s.over && s.plan.length > 0 && s.opT !== s.turn; },
  get opKeys() { return OPSET[this.s.doc] || OPSET.shield; },
  has(k) { const s = this.s; return s.opT === s.turn && !!s.ops?.includes(k); },
  // 參謀建議：飛彈見底先補，機隊累了先修，紅方快要找幫手時偵察，其餘先攔截
  opsBest() {
    const s = this.s, J = Object.keys(this.C.units).filter(k => !this.C.units[k].sea && s.units[k].n > 0), fat = J.reduce((a, k) => a + s.units[k].fat, 0) / (J.length || 1), low = Math.min(...HOME.map(k => s.ar[k] / ARMS[k].cap), ...Object.values(s.sam).map(v => v / 25)), n = Math.max(...s.plan.map(p => p.j16 + p.j20));
    const v = { cap: 1 + n * .06, rec: s.turn % 2 ? 1.7 : .9, fix: .3 + fat * .75, amo: 2.4 - low * 3, amb: s.amb ? 0 : 1.9, evac: 1.15 + (s.plan.length < 2) * .3, ask: 1.4 }; return [...this.opKeys].sort((a, b) => v[b] - v[a]).slice(0, 2);
  },
  // 定案。回傳每一項的結果給畫面用
  opsSet(L) {
    const s = this.s; if (!this.opsOn || L.length !== 2 || L[0] === L[1] || L.some(k => !this.opKeys.includes(k))) return null; s.ops = [...L]; s.opT = s.turn; const o = {};
    if (L.includes('cap')) { let k = 0; for (const p of s.plan) { const n = p.j16 + p.j20, d = p.solo || n < 3 ? 0 : n >= 9 ? 2 : 1; for (let i = 0; i < d; i++) { if (p.j16) p.j16--; else p.j20--; k++; } p.cut = d; } s.red.f = Math.max(0, s.red.f - k); s.red.lost += k; for (const u of Object.keys(this.C.units).filter(q => !this.C.units[q].sea && s.units[q].n > 0).sort((a, b) => s.units[a].fat - s.units[b].fat).slice(0, 2)) s.units[u].fat = Math.min(4, s.units[u].fat + 1); o.cap = `先打下 ${k} 架`; }
    if (L.includes('amo')) { const T = HOME.filter(k => s.ar[k] < ARMS[k].cap).sort((a, b) => s.ar[a] / ARMS[a].cap - s.ar[b] / ARMS[b].cap).slice(0, 3); for (const k of T) s.ar[k] = Math.min(ARMS[k].cap, s.ar[k] + ARMS[k].re); const q = Object.keys(s.sam).sort((a, b) => s.sam[a] - s.sam[b])[0]; s.sam[q] = Math.min(25, s.sam[q] + 6); o.amo = T.length ? `天弓、${ARMS[T[0]].n}${T.length > 1 ? '等' : ''}` : '天弓補好了'; }
    if (L.includes('fix')) { for (const [k, u] of Object.entries(s.units)) if (!this.C.units[k].sea) u.fat = Math.max(0, u.fat - 1); o.fix = '機隊恢復體力'; }
    if (L.includes('amb')) { s.amb = 1; o.amb = s.evp?.k === 'fleet' ? `在${this.C.zones[s.evp.z].n}等敵艦` : '就定位，等下一支敵艦隊'; }
    if (L.includes('evac')) { for (const z in s.zones) s.zones[z] = Math.min(100, s.zones[z] + 1); o.evac = '民眾進入防空避難處'; }
    if (L.includes('ask')) { s.hours = Math.max(1, s.hours - 1); o.ask = '聯軍早 1 小時，現在請求支援更容易成功'; }
    if (L.includes('rec')) o.rec = s.evp && EV[s.evp.k] ? `接著是${EV[s.evp.k]}，在${this.C.zones[s.evp.z].n}` : s.plan.length > 1 ? '就這兩波，沒有後續' : '沒有後續攻擊';
    return o;
  },
  // 回合結束時呼叫：第 2、4、6… 回合紅方找幫手，由易到難；沒談成下次再試
  raidTick(rec) {
    const s = this.s, R = this.raid; R.news = null; if (!this.C.hog || s.turn % 2 || s.over) return; const k = Object.keys(RAID).find(k => !R.done[k]); if (!k) return; const ok = this.rnd() * 100 < RAID[k].p * (rec ? .4 : 1);
    if (ok) { R.done[k] = 1; if (k === 'nk') s.hours += 6; } R.news = { k, ok: +ok, rec: +!!rec };
  },
  // 牽制對盟軍支援成功率的影響
  raidOff(k) { const d = this.s.raid?.done; return !d ? 0 : k === 'sanc' && d.say ? 15 : k === 'base' && d.sea ? 15 : 0; }
};
