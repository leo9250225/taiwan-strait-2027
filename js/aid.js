// 盟軍支援：由易到難六項，第一回合就能請求，每回合一次。成功率是遊戲設定，順序照公開兵推與外交現實排列。純邏輯，掛在 War 上
import { ARMS } from './hog.js';
// p 基本成功率。eta 幾回合後到。need 要先談成哪一項。more 可以重複請求
export const AID = {
  intel: { n: '美國衛星情報', d: '飛彈命中提高', p: 90, img: 'img/u_p8a.webp' },
  sanc: { n: '歐洲聯合制裁', d: '敵機每回合少 2 架', p: 75, img: 'img/u_typhoon.webp' },
  air: { n: '美國空運彈藥', d: '補滿美製飛彈約三成', p: 50, eta: 1, more: 1, img: 'img/u_kc46.webp' },
  sub: { n: '美國潛艦出手', d: '下一支敵艦隊少 2 艘', p: 35, more: 1, need: 'intel', img: 'img/u_ssn774.webp' },
  base: { n: '日本開放基地', d: '美軍提早 6 小時', p: 28, img: 'img/u_f15j.webp' },
  jets: { n: '日本基地戰機參戰', d: '敵機少 14 架', p: 14, need: 'base', img: 'img/u_f15ex.webp' }
};
// 美軍到達順序：衛星情報、潛艦、日本基地戰機、航艦。航艦就是守到最後的那支船團
export const ARRIVE = [['intel', '衛星情報'], ['sub', '潛艦'], ['jets', '基地戰機'], ['cv', '航艦']];
// 太平島：離高雄約 1,600 公里，相對安全，當後方據點。每 4 回合能幫一次忙；效果是遊戲設定
export const TAIP = { rec: { n: '派機偵察', d: '下一支敵艦隊少 1 艘', go: '派機偵察', img: 'img/u_p3c.webp' }, sup: { n: '後方補給', d: '補給 +1', go: '送出補給', img: 'img/u_patrol.webp' } }, TPN = 4;
export const AidMix = {
  tpWhy() { const s = this.s, n = (s.tp || 0) - s.turn; return n > 0 ? `再 ${n} 回合才能再用` : s.phase !== 'plan' ? '交戰結束後再用' : ''; },
  tpBest() { return this.s.supply < 3 ? 'sup' : 'rec'; },
  tpUse(k) { const s = this.s; if (!TAIP[k] || this.tpWhy()) return false; s.tp = s.turn + TPN; if (k === 'sup') s.supply = Math.min(9, s.supply + 1); else s.tpr = 1; return true; },
  tpCut(e) { const i = e.v.findIndex(v => v.t === 'e'); if (i >= 0 && e.v.length > 2) e.v.splice(i, 1); e.tpn = 1; },
  aidInit() { this.s.aid ??= { done: {}, fail: {}, q: [], at: -1, sub: 0 }; },
  // 打得越久、談成越多，盟友越願意；空運要有制空權才進得來
  aidOdds(k) { const s = this.s, a = s.aid, A = AID[k]; let p = A.p + Math.min(25, s.turn + Object.keys(a.done).length * 3 + (a.fail[k] || 0) * 4); if (k === 'air') p += Math.min(10, (this.air - 60) * .9); if (this.has('ask')) p += 20; if (k === 'jets' && this.s.doc === 'shield' && !this.apLost()) p += 15; p -= this.raidOff(k); return Math.round(Math.min(95, Math.max(5, p))); },
  // 桃園機場丟了，美軍戰機沒地方降落
  apLost() { return this.s.apl === 1; },
  // 台灣選的戰術帶動美軍：盾，機場守著戰機才肯來；刺蝟，沉一艘登陸艦早 1 小時；韌性，每談成一項早 2 小時。最多早 6 小時
  usSoon(n, max = 6) { const s = this.s, k = Math.min(n, max - (s.usx || 0), Math.max(0, s.hours - 1)); if (k <= 0) return 0; s.usx = (s.usx || 0) + k; s.hours -= k; return k; },
  aidWhy(k) { const s = this.s, a = s.aid, A = AID[k]; return k === 'jets' && this.apLost() && !a.done[k] ? '桃園機場失守，不能降落' : a.q.some(q => q.k === k) ? '運送中，6 小時後到' : k === 'sub' && a.sub ? '潛艦已就位' : a.done[k] && !A.more ? '已經支援' : A.need && !a.done[A.need] ? `要先有${AID[A.need].n}` : s.phase !== 'plan' ? '交戰結束後再請求' : a.at === s.turn ? '下一回合再請求' : ''; },
  aidAsk(k) {
    const s = this.s, a = s.aid; if (!AID[k] || this.aidWhy(k)) return null; const p = this.aidOdds(k), ok = this.rnd() * 100 < p; a.at = s.turn; if (!ok) { a.fail[k] = (a.fail[k] || 0) + 1; return { k, ok, p }; }
    a.done[k] = 1; a.fail[k] = 0; if (AID[k].eta) a.q.push({ k, t: s.turn + AID[k].eta }); else this.aidIn(k); const soon = s.doc === 'resilience' && k !== 'base' ? this.usSoon(2) : 0; return { k, ok, p, soon };
  },
  aidIn(k) {
    const s = this.s; if (k === 'air') { for (const [w, W] of Object.entries(ARMS)) if (W.us && W.re && W.src === 'ar') s.ar[w] = Math.max(s.ar[w], Math.min(W.cap, s.ar[w] + Math.ceil(W.cap * .3))); s.aid.got = s.turn; }
    else if (k === 'base') s.hours = Math.max(6, s.hours - 6); else if (k === 'sub') s.aid.sub = 1; else if (k === 'jets') { s.red.f = Math.max(0, s.red.f - 14); for (const z in s.zones) s.zones[z] = Math.min(100, s.zones[z] + 5); }
  },
  // 每回合結束：貨到了就入庫，制裁持續生效
  aidTick() { const s = this.s, a = s.aid; if (!a) return; a.q = a.q.filter(q => { if (q.t > s.turn) return true; this.aidIn(q.k); return false; }); if (a.done.sanc) s.red.f = Math.max(0, s.red.f - 2); },
  aidFleet(e) { const a = this.s.aid; if (this.s.tpr) { this.s.tpr = 0; this.tpCut(e); } if (!a?.sub) return; a.sub = 0; this.aidCut(e); },
  aidCut(e) { let n = 0; e.usl = 0; for (const t of ['l', 'e']) { const i = e.v.findIndex(v => v.t === t); if (i >= 0 && e.v.length > 2) { e.v.splice(i, 1); n++; if (t === 'l') e.usl = 1; } } e.usn = n; }
};
