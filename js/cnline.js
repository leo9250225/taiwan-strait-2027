// 紅軍主線：先搶三個空域的制空，登陸艦什麼時候出海由玩家決定；聯軍抵達前，登陸部隊占住一座城市的路口就贏。規則掛在 War 上，畫面掛在 Command 上
import { pill } from './guide.js';
import { lvs } from './lever.js';
import { dock, versus, cards, menVs, k2 } from './dock.js';
import { lvN, LVP } from './scale.js';
import { HC } from './street-sim.js';
import { AASim } from './aa-sim.js';
import { RED } from './redars.js';
import { svg } from './icons.js';
import { cut } from './media.js';
import { FRD, TWA } from './aid.js';
// 第一波要幾艘登陸艦才夠載一個營
export const NEED = 3;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), MID3 = { north: ['海峽北側', [119.3, 25.18], [120.48, 24.98]], penghu: ['海峽中線', [118.95, 25.0], [119.92, 24.5]], south: ['海峽南側', [117.9, 24.35], [119.0, 23.2]] };
// 藍軍以守為主：戰機守在海峽中線，不飛到對岸；登陸艦出海時，從台灣岸上打雄風三型。MID3 是藍軍守的三條線：名稱、我軍起飛的基地、藍軍守的位置
// 登陸成功後要占的城市。p 地圖位置、k 守軍強弱、go 占住的好處
export const TAKE = {
  cn_tyap: { n: '桃園機場', im: 'img/ap_mrt.webp', p: [121.232, 25.078], k: 2, d: '守軍較少' }, cn_tyst: { n: '桃園車站', im: 'img/ty_br.webp', p: [121.313, 24.989], k: 0, d: '切斷鐵路' },
  cn_dadao: { n: '大稻埕', im: 'img/dd_gaten.webp', p: [121.51, 25.06], k: -3, d: '沿淡水河進城' }, cn_raohe: { n: '饒河街夜市', im: 'img/st_alley.webp', p: [121.575, 25.051], k: -5, d: '沿基隆河進城' }
};
// 五場關鍵戰。p 鏡頭、from→to 箭頭、foe 是不是藍軍出手
export const CNB = {
  base: { h: '台軍戰機守住海峽中線', im: 'ship', cap: '055 驅逐艦　', wait: '先打通海峽中線' },
  conv: { p: { x: 122.6, y: 23.9 }, from: [121.4, 21.6], to: [122.5, 23.75], n: '鷹擊-18', h: '美軍運補船隊開往花蓮', im: 'ship', cap: '055 驅逐艦　花蓮外海', wait: '先攔運補船隊' },
  esc: { foe: 1, p: { x: 119.95, y: 24.75 }, from: [120.72, 24.62], to: [119.8, 24.8], n: '雄風三型', h: '登陸艦隊出海，台軍從岸上發射雄風三型', im: 'ship', cap: '055 驅逐艦　掩護登陸艦隊', wait: '先護住登陸艦隊' },
  beach: { p: { x: 120.75, y: 24.95 }, from: [119.5, 24.75], to: [120.95, 25.08], n: '登陸艦隊', h: '登陸艦隊抵達桃園外海', im: 'land', cap: '兩棲車下水，衝向灘頭', wait: '先打登陸戰' },
  street: { p: { x: 121.4, y: 25.03 }, from: [121.0, 25.2], n: '登陸部隊', h: '灘頭站穩了，台軍正要反攻', cap: '趕往', wait: '先占住路口' }
};
export const Atk = {
  atkInit() { const s = this.s; s.ck ??= {}; s.tk ??= {}; s.fl ??= { sunk: 0 }; this.redInit(); },
  atkPlan(k) { const s = this.s; if (k === 'blitz') { s.hours -= 6; for (const z in s.zones) s.zones[z] = clamp(s.zones[z] + 9, 0, 100); } if (k === 'siege') s.supply += 1; if (k === 'feint') { s.hours += 6; for (const z in s.zones) s.zones[z] = clamp(s.zones[z] - 3, 0, 100); } if (k !== 'blitz') this.plan(); },
  // 藍軍這回合派多少：封鎖讓飛機和油料變少，佯動把主力騙去東岸
  get atkK() { const s = this.s; return s.doc === 'siege' ? +(globalThis.process?.env?.SG || .76) : s.doc === 'feint' && s.turn < 3 ? +(globalThis.process?.env?.FT || .45) : 1; },
  // 第幾回合起登陸艦可以出海
  get atkFrom() { return this.s.doc === 'siege' ? 5 : 4; },
  get atkShips() { return this.s.rs.s071; },
  get atkWhy() { const s = this.s; return s.phase !== 'plan' || s.over ? '現在不行' : this.atkShips < NEED ? '登陸艦不夠' : s.turn < this.atkFrom ? `第 ${this.atkFrom + 1} 回合起` : ''; },
  atkLaunch() { if (this.atkWhy) return false; this.atkTo('esc'); return true; },
  atkTo(w) { const s = this.s; s.phase = 'land'; s.what = w; s.plan = []; if (w === 'base') { s.bz ??= ['penghu', 'north', 'south'][Math.floor(this.rnd() * 3)]; } },
  atkJudge() {
    const s = this.s, C = this.C, over = (win, t, d) => { s.over = { win, t, d }; }, down = Object.keys(C.zones).find(k => s.zones[k] <= 0), jets = Object.keys(C.units).reduce((a, k) => a + (C.units[k].sea ? 0 : s.units[k].n), 0);
    if (down) over(false, `${C.zones[down].n}沒有搶下`, C.down[down]); else if (this.air < 25) over(false, '失去制空權', '三個空域都壓不住，登陸艦隊不敢出海。'); else if (!jets) over(false, '戰機耗盡', '沒有戰機掩護，登陸行動取消。');
    else if (s.hours <= 0) over(false, ...C.end.time); else if (this.atkShips < NEED && s.land !== 1) over(false, '登陸艦隊不足', '剩下的登陸艦載不動第一波部隊，行動中止。');
    else if (!s.ck.base && s.turn >= 1) return this.atkTo('base'); else if (!s.ck.conv && s.turn >= 3) return this.atkTo('conv'); else if (s.hours <= 18 && s.turn >= this.atkFrom) return this.atkTo('esc');
    if (s.over) s.phase = 'over'; else this.plan();
  },
  /* ---------- 關鍵戰 ---------- */
  // 敵機幾架、我軍飛彈幾枚
  atkFoe() { const n = this.s.what === 'esc' ? lvN(9, this.s.lv) : { easy: 9, mid: 10, hard: 13 }[this.s.lv] || 10; return { n, j16: n, j20: 0 }; },
  atkOdds() {
    const s = this.s, D = LVP[s.lv] * 1.4, sea = s.units.s055.n * 5 + s.units.s052.n * 3; if (s.what === 'base') return Math.round(clamp(60 + D, 10, 90)); if (s.what === 'conv') return Math.round(clamp(42 + sea + D, 10, 90)); if (s.what === 'esc') return Math.round(clamp(20 + sea + this.air * .45 + D, 10, 92));
    if (s.what === 'street') return Math.round(clamp({ easy: 62, mid: 48, hard: 34 }[s.lv] + (TAKE[s.city]?.k || 0) * 1.5, 10, 90)); return Math.round(clamp(this.air * .78 + Math.min(8, this.atkShips) * 2 - 6 + (this.frd.done.para ? 6 : 0) + D, 10, 90));
  },
  // 登陸戰雙方火力：制空越高、登陸艦越多，越容易上岸
  get atkPunch() { const a = clamp(this.air, 35, 90) - 60, q = clamp(this.atkShips - 5, -3, 3); return { BLUE: +(.45 - a * .003 - q * .012).toFixed(3), RED: +(1.6 + a * .012 + q * .05 + (this.frd.done.para ? .12 : 0)).toFixed(3) }; },
  atkWorld() { const s = this.s; return { Initial_Air_Control: this.air, Taiwan_Air_Defense: s.red.f < this.C.rf * .35 ? 'DAMAGED' : s.red.f < this.C.rf * .65 ? 'FATIGUED' : 'INTACT', Red_Ammo_Stockpile: clamp(Math.round(s.rs.phl / this.redCap('phl') * 100), 40, 100), Coalition_Response_Hours: s.hours }; },
  atkDone(win, how = 'self', r = {}) {
    const s = this.s, w = s.what, all = d => { for (const k in s.zones) s.zones[k] = clamp(s.zones[k] + d, 1, 100); }, log = (z, t, d, k = []) => { s.log = [{ z, win, how, t, d }, ...k]; }; if (s.phase !== 'land') return; s.phase = 'plan';
    if (w === 'base') { s.ck.base = win ? 1 : 2; const z = s.bz, N = MID3[z][0]; if (win) { const k = lvN(5, s.lv); s.red.f = Math.max(0, s.red.f - k); s.red.lost += k; s.zones[z] = clamp(s.zones[z] + 8, 0, 100); } else { s.zones[z] = clamp(s.zones[z] - 10, 1, 100); for (const k of ['j16', 'su35']) { const u = s.units[k], n = Math.min(u.n, 2); u.n -= n; s.blueLost += n; } } log(z, win ? `${N}打通了` : `${N}沒打通`, win ? `${this.C.zones[z].n}掌握度 +8` : `我軍損失 4 架戰機，${this.C.zones[z].n}掌握度 -10`); }
    else if (w === 'conv') { s.ck.conv = win ? 1 : 2; s.hours = Math.max(1, s.hours + (win ? 6 : -6)); log('north', win ? '運補船隊折返' : '運補船隊抵達花蓮', win ? '聯軍晚 6 小時到' : '聯軍早 6 小時到'); }
    else if (w === 'esc') { s.esc = win ? 1 : 2; const n = Math.min(this.atkShips, win ? 0 : 2); this.redTake('s071', n); s.hours = Math.max(1, s.hours - 2); log('penghu', win ? '登陸艦隊通過海峽' : `登陸艦沉了 ${n} 艘`, win ? '一艘都沒少' : `還剩 ${this.atkShips} 艘`); if (this.atkShips >= NEED) { this.atkTo('beach'); return; } }
    else if (w === 'beach') { const n = Math.min(this.atkShips, win ? 1 : 3); this.redTake('s071', n); this.redTake('phl', 10); s.try = (s.try || 0) + 1; s.hours = Math.max(0, s.hours - (win ? 2 : 6)); if (win) { s.land = 1; log('north', '搶灘成功', '接著占住一座城市的路口'); this.atkTo('street'); s.city = ''; return; } all(-5); log('north', '搶灘失敗', `登陸艦損失 ${n} 艘，還剩 ${this.atkShips} 艘`); }
    else if (w === 'street') { const T = TAKE[s.city]; s.tk[s.city] = win ? 1 : 2; if (win) { s.log = [{ z: 'north', win, how, t: `占住${T.n}`, d: '後續部隊開始上岸' }]; s.over = { win: true, t: this.C.end.goal[0], d: `登陸部隊占住${T.n}。${this.C.end.goal[1]}` }; s.phase = 'over'; return; } s.hours = Math.max(0, s.hours - 6); const again = Object.keys(s.tk).length < 2 && s.hours > 0; log('north', `${T.n}沒有占住`, again ? '部隊退回灘頭，還能再打一座城市' : '部隊被趕回海上'); s.city = ''; if (again) { this.atkTo('street'); return; } s.over = { win: false, t: s.hours > 0 ? '登陸部隊被趕回海上' : this.C.end.time[0], d: s.hours > 0 ? '兩座城市都沒有占住，灘頭撐不下去。' : this.C.end.time[1] }; s.phase = 'over'; return; }
    this.atkJudge();
  },
  // 交給參謀：還沒選城市就挑守軍最少的
  atkStaff() { const s = this.s; if (s.what === 'street' && !TAKE[s.city]) s.city = this.atkCities()[0]; const w = this.rnd() * 100 < this.atkOdds(); this.atkDone(w, 'staff'); return w; },
  atkCities() { return Object.keys(TAKE).filter(k => !this.s.tk[k]).sort((a, b) => TAKE[b].k - TAKE[a].k); }
};
export const AtkUI = {
  atkB() { const s = this.war.s, B = CNB[s.what]; if (s.what === 'base') { const [n, from, to] = MID3[s.bz]; return { ...B, p: { x: from[0] * .15 + to[0] * .85 + .1, y: from[1] * .15 + to[1] * .85 }, from, to: [0, 1].map(i => from[i] + (to[i] - from[i]) * .74), hold: to, c: this.war.atkFoe().n, n: '', cap: B.cap + n }; } if (s.what === 'street') { const c = TAKE[this.ck]; return { ...B, to: c ? c.p : TAKE.cn_tyap.p, im: '', src: c?.im, cap: B.cap + (c?.n || '') }; } return B; },
  atkUI() {
    const w = this.war, s = w.s, k = s.what, B = this.atkB(), p = w.atkOdds(), q = w.atkFoe(), go = (t, on = 1) => dock({ a: 'atstaff', p }, { a: 'atgo', on, t }, k2('atco', '找朋友一起打'));
    const last = s.log.map(l => `<div class="lg ${l.win ? 'ok' : 'bad'}"><b>${l.t}</b></div>`).join(''), H = `<h2 class="r">${B.h}</h2>`;
    if (k === 'base') return `${H}${versus(['F-16V', q.n, '架', `守在${MID3[s.bz][0]}`], ['海紅旗-9B', this.atkAmmo(), '枚', '沒打通，少 4 架戰機'])}${pill('打退攔截機，<b>我軍戰機才過得去</b>')}${lvs()}${go('親自打通中線')}`;
    if (k === 'conv') return `${H}${versus(['美軍運補船隊', 5, '艘', '油輪、運輸船，兩艘護衛'], ['鷹擊-18', 24, '枚', `055 驅逐艦 ${s.units.s055.n} 艘`])}${pill('攔下來，聯軍<b>晚 6 小時</b>到')}${lvs()}${go('親自攔船隊')}`;
    if (k === 'esc') return `${H}${versus(['雄風三型', q.n, '枚', '從台灣岸上發射'], ['登陸艦', w.atkShips, '艘', '沒擋住就沉 2 艘'])}${pill('用<b>海紅旗-9B</b>攔下飛彈，護住登陸艦')}${lvs()}${go('親自護航')}`;
    if (k === 'beach') return `${H}${versus(['台軍戰車', 16, '輛', '灘頭還有飛彈'], ['登陸車', 20, '輛', `衝過 <u class="g">5</u> 輛就上岸`])}${last}${pill(w.air >= 60 ? `制空 ${w.air}%，<b>空中有掩護</b>` : `制空只有 ${w.air}%，<b>上岸比較難</b>`)}${lvs()}${go('親自搶灘')}`;
    const L = w.atkCities(); if (!L.includes(this.ck)) this.ck = L[0]; const c = this.ck, T = TAKE[c], [hn, hg, hl] = HC[s.lv] || HC.easy; s.city = c; const pp = w.atkOdds();
    return `${H}${menVs(hn, hg, 6, hl)}${last}${pill(`先占住<b>${T.n}</b>，${T.d}`)}${cards(Object.entries(TAKE).map(([v, q]) => { s.city = v; const o = w.atkOdds(), no = !!s.tk[v]; return { a: 'atc', v, im: q.im, n: q.n, d: no ? '沒有占住' : `勝算 ${o}%`, on: v === c, no, rec: v === L[0] }; }))}${(s.city = c, lvs())}${dock({ a: 'atstaff', p: pp }, { a: 'atgo', t: `占住${T.n}` }, k2('atco', '找朋友一起打'))}`;
  },
  atkAmmo() { const q = this.war.atkFoe(), K = q.n, d = this.war.s.what === 'esc' ? 'drone' : 'air'; return Math.max(Math.round(K * (d === 'air' ? 2.4 : 1.8)), AASim.least?.('hq9s', d, K, K) || 0); },
  atkLook() { const B = this.atkB(); return this.look(B.p, this.war.s.what === 'street' ? this.wide ? 1.6 : 2.2 : this.wide ? 1.12 : 1.45); },
  atkAct(a, v) {
    const w = this.war, s = w.s, k = s.what; if (a === 'ars' || a === 'aid' || a === 'aask') { this.hact(a, v); return 1; } if (a === 'go' || a === 'advise') this.ars = 0; if (a === 'launch') { if (w.atkLaunch()) { this.ars = 0; this.o.snd.tone(150, .5, .14, 'sawtooth'); this.after(); } return 1; } if (s.phase !== 'land') return 0; if (a === 'atc') { this.ck = v; this.o.snd.tone(700, .05, .05, 'sine'); this.ui(); return 1; }
    if (a === 'atstaff') { const B = this.atkB(); if (k === 'street') s.city = this.ck; w.atkStaff(); this.save(); this.cutting = 1; cut(document.body, B.src || this.K.M[B.im], () => { this.cutting = 0; this.after(); }, B.cap, this.tag(k === 'beach' || k === 'street' ? 4 : 2)); return 1; }
    if (a !== 'atgo' && a !== 'atco') return 0; this.atkGo(a === 'atco'); return 1;
  },
  atkCfg() {
    const w = this.war, s = w.s, k = s.what, h = w.clock.h, sea = h === 12 ? 'ocean_d' : h === 0 ? 'ocean_n' : 'ocean', q = w.atkFoe();
    if (k === 'base') return { aa: { go: 1, w: 'hq9s', kind: 'air', j16: q.j16, j20: q.j20, n: q.n, n0: q.n, ammo: this.atkAmmo(), where: MID3[s.bz][0], sea, ez: [.15, 1, .6], lx: 1, lim: [2, 3, 2] } };
    if (k === 'conv') return { aa: { go: 1, w: 'yj18s', kind: 'fleet', v: ['l', 'l', 'l', 'e', 'e'].map(t => ({ t, hp: 2 })), n: 5, n0: 5, ammo: 24, where: '花蓮外海', sea } };
    if (k === 'esc') return { aa: { go: 1, w: 'hq9s', kind: 'drone', cj: 1, n: q.n, n0: q.n, lim: [1, 2, 2], ammo: this.atkAmmo(), where: '台灣海峽', sea } };
    if (k === 'street') { const n = 15; return { street: 1, main: 1, city: this.ck, n, jav: this.ck === 'cn_dadao' ? 1 : 0, lv: s.lv, h }; } return null;
  },
  atkGo(co) {
    const w = this.war, s = w.s, k = s.what, B = this.atkB(), at = B.p; if (k === 'street') s.city = this.ck; this.save();
    if (k === 'beach' && co) return this.o.coop().story({ tank: { side: 'RED', p: w.atkPunch.RED / 1.6, where: '台灣西岸' }, done: win => { w.atkDone(!!win); this.show(at); } }, B.cap);
    if (k === 'beach') return this.away(this.K.M.land, B.cap, 4, { side: 'RED', mode: 'DUEL_ONLY', world: w.atkWorld(), bias: w.atkPunch, lead: 'z05', done: win => { w.atkDone(!!win); this.show(at); } });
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
