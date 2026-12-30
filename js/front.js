// 台灣線：金門、馬祖開場，以及新竹、台中、高雄、澎湖同時遭攻擊。玩家在地圖上點一處親自守，其他交給參謀
import { dock } from './dock.js';
import { ARMS } from './hog.js';
// kind：bm 彈道飛彈、drone 無人機、air 戰機、fleet 登陸艦隊、shore 登陸車。arms 是這一段能親自操作的裝備；cost 是每漏掉一個，守備度掉多少
export const SITES = {
  kinmen: { n: '金門', x: 118.36, y: 24.45, z: 'penghu', base: 56, from: [118.05, 24.95], img: 'img/u_stingTW.webp', tag: '守住聚落與海灘', st: [{ kind: 'drone', n: 10, arms: ['stg'], cost: 7, t: '飛向金門守軍' }] },
  matsu: { n: '馬祖', x: 119.95, y: 26.16, z: 'north', base: 60, from: [119.5, 26.55], img: 'img/u_stingTW.webp', tag: '守住雷達與港口', st: [{ kind: 'drone', n: 7, arms: ['stg'], cost: 10, t: '飛向馬祖守軍' }] },
  hsinchu: { n: '新竹', x: 120.97, y: 24.81, dx: 26, z: 'north', base: 54, from: [119.9, 25.5], img: 'img/u_m1a2t.webp', tag: '晶片廠、空軍基地', st: [{ kind: 'bm', n: 6, arms: ['pac3', 'tk3'], cost: 9, t: '飛向晶片廠' }, { kind: 'drone', n: 9, arms: ['ave', 'tc2', 'gun'], cost: 4, t: '跟在飛彈後面進來' }, { kind: 'shore', n: 8, arms: ['m1', 'cm'], cost: 5, t: '從南寮上岸' }] },
  taoyuan: { n: '桃園機場', x: 121.23, y: 25.08, z: 'north', base: 63, from: [120.1, 25.75], img: 'img/u_avenger.webp', tag: '援軍進出的大門', mini: 1, st: [{ s: 'runway', m: '跑道', at: 10, lim: 2, base: 54, px: [86, 4], kind: 'heli', n: 8, arms: ['ave', 'stg', 'tc2'], cost: 0, t: '載著空中突擊旅，要搶跑道' }, { s: 'hall', m: '航廈', at: 15, lim: 3, base: 64, px: [-76, 62], kind: 'drone', n: 8, arms: ['ave', 'tc2', 'gun'], cost: 0, t: '要炸毀塔台和航廈' }, { s: 'beach', m: '竹圍海灘', at: 45, lim: 2, base: 58, px: [-72, -60], kind: 'shore', n: 7, arms: ['m1', 'cm'], cost: 0, t: '從竹圍上岸，衝向機場' }] },
  taipei: { n: '台北', x: 121.53, y: 25.04, z: 'north', base: 60, from: [120.6, 25.75], img: 'img/u_stingTW.webp', tag: '政府與首都', mini: 1, bon: 6, st: [{ s: 'gov', m: '總統府', at: 10, lim: 2, base: 56, px: [-80, 62], kind: 'heli', n: 8, arms: ['stg', 'ave', 'tc2'], cost: 0, t: '載著特戰隊，要降落在府前大道' }, { s: 'stn', m: '台北車站', at: 25, lim: 2, base: 58, px: [-80, -60], kind: 'shore', n: 7, arms: ['m1', 'cm'], cost: 0, t: '從淡水河岸上來，衝向車站' }, { s: 'tower', m: '101', at: 50, lim: 3, base: 62, px: [84, 4], kind: 'drone', n: 9, arms: ['tc2', 'ave', 'gun'], cost: 0, t: '飛向信義區，要癱瘓通訊' }] },
  taichung: { n: '台中', x: 120.62, y: 24.22, dx: 34, z: 'penghu', base: 60, from: [119.3, 24.75], img: 'img/j_idf.webp', tag: '清泉崗機場', st: [{ kind: 'bm', n: 5, arms: ['pac3', 'tk3'], cost: 10, t: '飛向清泉崗機場' }, { kind: 'drone', n: 8, arms: ['ave', 'tc2', 'gun'], cost: 5, t: '飛向跑道' }] },
  kaohsiung: { n: '高雄', x: 120.32, y: 22.62, z: 'south', base: 60, from: [118.7, 22.9], img: 'img/u_himars.webp', tag: '左營軍港、煉油廠', st: [{ kind: 'air', n: 7, arms: ['tk3', 'pac3'], cost: 8, t: '撲向左營軍港' }, { kind: 'fleet', n: 5, arms: ['harp', 'hms', 'tuoS'], cost: 7, t: '開往高雄港' }] },
  penghu: { n: '澎湖', x: 119.58, y: 23.57, dx: -30, z: 'penghu', base: 57, from: [118.6, 24.2], img: 'img/u_harp.webp', tag: '海峽的門戶', st: [{ kind: 'drone', n: 9, arms: ['stg'], cost: 5, t: '飛向澎湖守軍' }, { kind: 'fleet', n: 4, arms: ['harp', 'tuoS'], cost: 9, t: '逼近澎湖本島' }] }
};
export const WAVES = { kinma: ['kinmen', 'matsu'], city: ['hsinchu', 'taichung', 'kaohsiung', 'penghu'], tao: ['taoyuan'], tpe: ['taipei'] };
// 跑道怎麼處理：cut 是直升機少幾架，win、lose 是聯軍抵達時間的變化（小時）
export const RUNWAY = { shut: { n: '封閉跑道', t: ['直升機少 2 架', '聯軍晚 2 小時'], cut: 2, win: 2, lose: 2 }, open: { n: '保持暢通', t: ['直升機 8 架全來', '守住了，聯軍早 4 小時'], cut: 0, win: -4, lose: 0 } };
export const KN = { bm: ['東風-16', '枚'], drone: ['無人機', '架'], heli: ['直升機', '架'], air: ['敵機', '架'], fleet: ['敵艦', '艘'], shore: ['登陸車', '輛'] };
const HOLD = 60, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), n2 = (n, u) => `${n} ${u}`;
// 小戰場：at 敵軍幾分鐘後到、lim 最多放過幾個、base 守軍自己守住的底數、px 地圖上的位置。每晚到 5 分鐘就先被突破 1 個，打一場 15 分鐘，三處守住兩處就算守住
export const FIGHT = 15, LATE = 5, WALK = { 'hall-runway': 5, 'beach-runway': 10, 'beach-hall': 10, hall: 5, runway: 5, beach: 15, 'gov-stn': 5, 'gov-tower': 15, 'stn-tower': 15, gov: 5, stn: 5, tower: 15 }, walk = (a, b) => a === b ? 0 : WALK[a ? [a, b].sort().join('-') : b];
// 失守的後果，事先寫給玩家看
export const LOSE = { kinmen: '之後紅方每回合多 1 架', matsu: '之後紅方每回合多 1 架', hsinchu: '晶片停產，聯軍晚 3 小時', taichung: '損失經國號 2 架', kaohsiung: '南部天弓毀損 8 枚', penghu: '澎湖空域掌握度 -12', taoyuan: '聯軍晚 3 小時，北部掌握度 -8', taipei: '政府轉移指揮所，聯軍晚 3 小時，北部掌握度 -10' };
export const Front = {
  frStart(k) { const s = this.s; s.fr = { k, pick: '', step: 0, hp: 100, note: '', n: 0 }; s.phase = 'land'; s.what = 'front'; s.plan = []; s.evp = null; if (k === 'tpe') this.frPick('taipei'); },
  frSites() { return WAVES[this.s.fr.k]; },
  frStages(k = this.s.fr.pick) { const c = RUNWAY[this.s.fr.rw]?.cut || 0; return SITES[k].st.map(t => t.kind === 'heli' && c ? { ...t, n: t.n - c } : t); },
  frRunway(v) { const f = this.s.fr; if (f.k !== 'tao' || f.pick || !RUNWAY[v]) return false; f.rw = v; return true; },
  // 參謀守住這個地方的機率；主力（玩家選的那處）多 14%
  frOdds(k, main = this.s.fr.pick === k) { const f = this.s.fr; if (SITES[k].mini) { const [a, b, c] = [0, 1, 2].map(i => this.frSubOdds(i) / 100); return Math.round((a * b + a * c + b * c - 2 * a * b * c) * 100); } return Math.round(clamp(SITES[k].base + (this.air - 62) * .45 + (f.rw === 'shut' ? 6 : 0) + (main ? 14 : 0) - (main ? (100 - f.hp) * .4 : 0), 10, 90)); },
  // 現在趕去第 i 個小戰場：w 路程、late 晚到幾分、lost 已經被突破幾個、no 來不及
  frSub(i) { const f = this.s.fr, t = this.frStages()[i], w = walk(f.at || '', t.s), arr = (f.min || 0) + w, late = Math.max(0, arr - t.at), lost = Math.min(t.n, Math.ceil(late / LATE)); return { t, w, arr, late, lost, no: lost > t.lim, done: f.sb?.[t.s], p: this.frSubOdds(i) }; },
  frSubOdds(i) { const f = this.s.fr, t = SITES[f.pick || this.frSites()[0]].st[i], b = f.sb?.[t.s]; return b ? b.w * 100 : Math.round(clamp(t.base + (this.air - 62) * .45 + (f.rw === 'shut' ? 6 : 0), 10, 90)); },
  frMove(s) { const f = this.s.fr, i = this.frStages().findIndex(t => t.s === s); if (i < 0 || f.step >= 0) return false; const q = this.frSub(i); if (q.done || q.no) return false; f.min = Math.max(q.arr, q.t.at); f.at = s; f.step = i; f.late = q.lost; return true; },
  frGarrison(i) { const f = this.s.fr, t = this.frStages(f.pick || this.frSites()[0])[i]; f.sb ??= {}; const w = +(this.rnd() * 100 < this.frSubOdds(i)); f.sb[t.s] = { w, me: 0 }; return w; },
  // 沒去的小戰場由守軍決定，回傳整個機場有沒有守住
  frMini() { const f = this.s.fr, st = this.frStages(this.frSites()[0]); st.forEach((t, i) => { if (!f.sb?.[t.s]) this.frGarrison(i); }); const n = st.filter(t => f.sb[t.s].w).length; f.all = n === st.length; f.sum = st.map(t => `${t.m}${f.sb[t.s].w ? '守住' : '失守'}`).join('、'); return n > 1; },
  frPick(k) { const f = this.s.fr; if (this.s.what !== 'front' || f.pick || !this.frSites().includes(k) || f.k === 'tao' && !f.rw) return false; f.pick = k; f.step = SITES[k].mini ? -1 : 0; f.hp = 100; if (SITES[k].mini) Object.assign(f, { min: 0, at: '', sb: {}, late: 0 }); return true; },
  get frNow() { const f = this.s.fr; if (!f?.pick) return null; const t = this.frStages()[f.step]; return t && f.late ? { ...t, n: t.n - f.late } : t || null; },
  // 高雄空襲：殲-20 兩架，其餘殲-16
  frFoe(t) { return t.kind === 'air' ? { j20: 2, j16: t.n - 2 } : t.kind === 'fleet' ? { v: [...Array(t.n - 2).fill('l'), 'e', 'e'].map(q => ({ t: q, hp: 2 })) } : t.kind === 'heli' ? { z8: Math.floor(t.n / 3) } : {}; },
  frArms() { const t = this.frNow, z = SITES[this.s.fr.pick].z; return t.arms.map(w => ({ w, n: this.stock(w, z) })); },
  // 打完一段：left 是突破或沒擋下的數量
  frDone(left, r = {}) {
    const s = this.s, f = s.fr, t = this.frNow, S = SITES[f.pick], W = ARMS[r.w], [n, u] = KN[t.kind]; left = clamp(left, 0, t.n);
    if (W?.src === 'veh') s.ar[r.w] = Math.max(0, s.ar[r.w] - (r.lost || 0)); else if (W && W.src !== 'gun') this.spend(r.w, S.z, Math.min(r.used || 0, this.stock(r.w, S.z)));
    if (r.dead) f.hp -= 10; f.hp = Math.max(0, f.hp - left * t.cost); if (t.kind === 'bm') f.bm = left; if (t.kind === 'air') { const k = Math.min(s.red.f, r.kills || 0); s.red.f -= k; s.red.lost += k; } if (t.kind === 'fleet' && r.kills) s.fl.sunk += Math.min(2, r.kills);
    if (S.mini) { const all = left + (f.late || 0), w = +(all <= t.lim); f.sb[t.s] = { w, me: 1, left: all }; f.note = `${t.m}${w ? '守住了' : '失守'}，${all ? `被突破 ${all} ${u}` : '一個都沒放過'}。`; f.min += FIGHT; f.step = -1; f.late = 0; if (this.frStages().every(q => f.sb[q.s])) { this.frEnd(null, 'self'); return true; } return false; }
    f.note = left ? `${n}擋下 ${n2(t.n - left, u)}，${left} ${u}突破。` : `${n}全部擋下。`; f.step++; if (f.step >= S.st.length) { this.frEnd(f.hp >= HOLD, 'self'); return true; } return false;
  },
  // 這一段交給參謀
  frStaffStep() { if (SITES[this.s.fr.pick].mini) { const f = this.s.fr, i = f.step, w = this.frGarrison(i), t = this.frStages()[i]; f.note = `${t.m}交給守軍，${w ? '守住了' : '失守'}。`; f.step = -1; f.late = 0; if (this.frStages().every(q => f.sb[q.s])) { this.frEnd(null, 'staff'); return true; } return false; } const p = this.frOdds(this.s.fr.pick) / 100, t = this.frNow, q = clamp(p + (this.rnd() - .5) * .5, .05, 1); return this.frDone(Math.round(t.n * (1 - q) * .8)); },
  // 整場交給參謀：還沒選就平均分兵，沒有主力加成
  frStaff(win) { const f = this.s.fr; return this.frEnd(win ?? (f.pick && !SITES[f.pick].mini ? this.rnd() * 100 < this.frOdds(f.pick) : null), 'staff'); },
  frEnd(win, how) {
    if (this.s.fr.k === 'tao') this.s.fr.rw ||= 'shut';
    const s = this.s, f = s.fr, add = (z, d) => { s.zones[z] = clamp(s.zones[z] + d, 1, 100); }, L = [], kin = f.k === 'kinma'; s.isl ??= {};
    for (const k of this.frSites()) {
      const S = SITES[k], me = f.pick === k, w = S.mini ? this.frMini() : me && win !== null ? win : this.rnd() * 100 < this.frOdds(k, false); let d = w ? `${this.C.zones[S.z].n}掌握度 +${kin ? 2 : S.bon || 4}` : LOSE[k]; add(S.z, w ? kin ? 2 : S.bon || 4 : -1);
      if (!w) { if (kin) s.isl[k] = 1; if (k === 'hsinchu') { s.chip = Math.min(s.chip, 55); s.hours += 3; } if (k === 'taichung') { const u = s.units.idf, n = Math.min(2, Math.max(0, u.n - 1)); u.n -= n; s.blueLost += n; if (!n) d = '跑道受損'; } if (k === 'kaohsiung') s.sam.s = Math.max(0, s.sam.s - 8); if (k === 'penghu') add('penghu', -9); if (k === 'taoyuan') { s.hours += 3; add('north', -7); } if (k === 'taipei') { s.hours += 3; add('north', -9); } }
      else if (k === 'taipei' && f.all) { s.hours = Math.max(1, s.hours - 2); d += '，三處都守住，聯軍早 2 小時'; }
      else if (k === 'hsinchu' && me && f.bm) { s.chip = Math.min(s.chip, 100 - f.bm * 6); d += `，晶片產能剩 ${s.chip}%`; }
      if (k === 'taoyuan') { const R = RUNWAY[f.rw], h = w ? R.win - (f.all ? 2 : 0) : R.lose; s.hours = Math.max(1, s.hours + h); d = `${R.n}。${w ? `${d}，聯軍${h ? `${h < 0 ? '早' : '晚'} ${Math.abs(h)} 小時` : '準時到'}` : `聯軍晚 ${h + 3} 小時，北部掌握度 -8`}`; }
      L.push({ z: S.z, win: w, how: S.mini ? Object.values(f.sb).some(q => q.me) ? 'self' : 'staff' : me ? how : 'staff', t: `${S.n}：${w ? '守住了' : kin ? '失守' : '遭突破'}`, d: `${S.mini ? `${f.sum}。` : me && how === 'self' ? `你親自守，守備度 ${f.hp}%。` : ''}${d}` });
    }
    L.sort((a, b) => (b.how === 'self') - (a.how === 'self')); s.log = L; s.fr = { k: f.k, st: 'done' }; if (!kin) s.frc = { tao: 2, tpe: 3 }[f.k] || 1; s.phase = 'plan'; s.what = 'beach'; this.judge(); return L;
  }
};
const $ = id => document.getElementById(id), img = s => `<img src="${s}" alt="">`;
const VEH = w => ARMS[w].src === 'veh';
export const FrontUI = {
  frUI() {
    $('cmtip').hidden = true; const w = this.war, f = w.s.fr, L = w.frSites(), kin = f.k === 'kinma';
    if (f.k === 'tao' && !f.pick) return `<h2 class="r">桃園機場遭攻擊</h2><div class="frs"><p>${w.frStages('taoyuan').map(t => `<b>${t.m}<br>${KN[t.kind][0]} ${t.n}</b>`).join('')}</p></div><p class="okd">先決定跑道怎麼處理</p><div class="okc n2 rw">${Object.entries(RUNWAY).map(([k, r]) => `<button data-a="frr" data-v="${k}" aria-pressed="${f.rw === k}"><b>${r.n}</b>${r.t.map(q => `<span>${q}</span>`).join('')}</button>`).join('')}</div>${dock({ a: 'frstaff', p: w.frOdds('taoyuan') }, { a: 'frgo', on: f.rw ? 1 : 0, t: f.rw ? '前往桃園機場' : '先選跑道' })}`;
    if (!f.pick) { const S = this.frs; return `<h2 class="r">${kin ? '金門、馬祖同時遭攻擊' : '四個地方同時遭攻擊'}</h2><div class="frs">${S ? `<strong>${SITES[S].n}</strong><p>${SITES[S].st.map(t => `<b>${KN[t.kind][0]} ${t.n}</b>`).join('')}</p>` : `<p>點地圖上的${kin ? '島' : '城市'}，選一處親自守</p>`}</div><p class="okd">${S ? `失守：${LOSE[S]}` : '百分比是參謀守住的機率。'}</p>${dock({ a: 'frstaff', t: '全部交給參謀' }, { a: 'frgo', on: S ? 1 : 0, t: S ? `前往${SITES[S].n}` : '先選一處' })}`; }
    if (SITES[f.pick].mini) { f.sb ??= {}; f.min ??= 0; f.late ??= 0; } if (SITES[f.pick].mini && f.step < 0) return this.frMiniUI();
    const S = SITES[f.pick], mi = S.mini, t = w.frNow, [n, u] = KN[t.kind], A = w.frArms(), cur = A.find(a => a.w === this.frw && a.n > 0) || A.find(a => a.n > 0), ST = w.frStages(), many = ST.length > 1;
    return `${many ? `<ol class="frt">${ST.map((x, i) => mi ? this.frLi(x, i) : `<li class="${i < f.step ? 'ok' : i === f.step ? 'on' : ''}">${KN[x.kind][0]}<b>${x.n}</b></li>`).join('')}</ol>` : ''}<div class="okn"><b>${n}</b><strong>${t.n}</strong><b>${u}</b><span>${t.t}</span></div>${mi ? f.late ? `<p class="okd">晚到了，已經突破 ${f.late} ${u}。</p>` : '' : f.note ? `<p class="okd">${f.note}</p>` : ''}<div class="okc n${A.length}">${A.map(a => `<button data-a="frw" data-v="${a.w}" ${a.n > 0 ? '' : 'disabled'} aria-pressed="${cur?.w === a.w}">${img(ARMS[a.w].img)}<b>${ARMS[a.w].n.replace(' 戰車', '').replace('CM-34 ', '').replace('雄風二型、三型', '雄風飛彈')}</b><span>${a.w === 'gun' ? '不限彈藥' : a.n > 0 ? `剩 ${a.n} ${VEH(a.w) ? '輛' : '枚'}` : VEH(a.w) ? '沒有車了' : '飛彈用完'}</span></button>`).join('')}</div>${many && !mi ? `<div class="okb"><span>${S.n}</span><i><u style="width:${f.hp}%"></u></i><b>${f.hp}%</b></div>` : ''}<p class="ls">${mi ? `最多再放過 ${t.lim - f.late} ${u}，不然${t.m}就失守。` : `每突破 1 ${u}，守備度 -${t.cost}%，低於 ${HOLD}% 就失守。`}</p>${this.frCo(cur, t)}${dock({ a: 'frstep', p: mi ? w.frSubOdds(f.step) : w.frOdds(f.pick) }, { a: 'frgo', on: cur ? 1 : 0, t: cur ? `親自迎戰 ${t.n} ${u}` : '飛彈用完了' })}`;
  },
  frLi(x, i) { const f = this.war.s.fr, b = f.sb[x.s]; return `<li class="${b ? b.w ? 'ok' : 'no' : i === f.step || f.step < 0 && this.frs === x.s ? 'on' : ''}">${x.m}<b>${b ? b.w ? '守住' : '失守' : x.n}</b></li>`; },
  // 選下一個小戰場：敵人多少、幾分鐘後到、趕不趕得上
  frMiniUI() {
    const w = this.war, f = w.s.fr, S = SITES[f.pick], ST = w.frStages(), Q = ST.map((_, i) => w.frSub(i)), open = Q.filter(q => !q.done && !q.no); if (!open.some(q => q.t.s === this.frs)) this.frs = open.sort((a, b) => a.t.at - b.t.at)[0]?.t.s || ''; const q = Q.find(q => q.t.s === this.frs), won = Q.filter(q => q.done?.w).length;
    const [n, u] = q ? KN[q.t.kind] : [], gap = q && q.t.at - f.min;
    return `<h2 class="r">${f.k === 'tpe' && !f.min ? '台北遭攻擊' : `${S.n}　守住 ${won} 處`}</h2><ol class="frt">${ST.map((x, i) => this.frLi(x, i)).join('')}</ol>${f.note ? `<p class="okd">${f.note}</p>` : ''}${q ? `<div class="okn"><b>${n}</b><strong>${q.t.n}</strong><b>${u}</b><span>${q.t.t}</span></div><div class="mrw"><p><b>${gap > 0 ? `${gap} 分` : '已經到了'}</b><span>敵軍抵達</span></p><p><b>${q.w} 分</b><span>你趕過去</span></p><p class="${q.lost ? 'l' : 'g'}"><b>${q.lost ? `突破 ${q.lost} ${u}` : '趕得上'}</b><span>${q.lost ? `晚到 ${q.late} 分` : '到了就開打'}</span></p></div><p class="ls">最多放過 ${q.t.lim} ${u}。不去的話，守軍有 ${q.p}% 守住。三處守住兩處，${S.n}就守住。</p>` : '<p class="okd">其他地方來不及趕去，交給守軍。</p>'}${dock({ a: 'frstaff', t: '剩下交給守軍' }, { a: 'frgo', on: q ? 1 : 0, t: q ? `前往${q.t.m}` : '來不及了' })}`;
  },
  // 這一場能不能找朋友一起打
  frCo(cur, t) { const C = this.o.coop?.(); if (!C || !cur) return ''; const no = C.can({ w: cur.w, kind: t.kind }), R = C.badge(); return `<button class="cob" data-a="frco" ${no ? 'disabled' : ''}><b>${R || '找朋友一起守'}</b><span>${no || (R ? '按這裡讓大家一起上場' : '最多 3 人，用房號加入')}</span></button>`; },
  frLook() { const f = this.war.s.fr; if (f.pick) return this.look(SITES[f.pick], this.wide ? 1.9 : 2); if (f.k === 'tao') return this.look(SITES.taoyuan, this.wide ? 1.7 : 1.8); return f.k === 'kinma' ? this.look({ x: 119.2, y: 25.35 }, this.wide ? 1.25 : clamp(Math.min(this.W / 3.3, this.H / 2.6) / this.home().S, 1, 2.2)) : this.look({ x: 120.15, y: 23.72 }, this.wide ? 1.15 : clamp(Math.min(this.W / 3.1, this.H / 3.1) / this.home().S, 1, 2.2)); },
  frAct(a, v) {
    const w = this.war, f = w.s.fr, beep = () => this.o.snd.tone(700, .05, .05, 'sine'); if (a === 'frr') { if (w.frRunway(v)) { beep(); this.ui(); } return 1; } if (a === 'frs') { if (f.pick || f.k === 'tao') return 1; this.frs = v; beep(); this.ui(); this.size(); this.glide(this.frLook(), .4); return 1; } if (a === 'frw') { this.frw = v; beep(); this.ui(); return 1; }
    const M = this.K.M, cutTo = (im, cap) => { this.save(); this.cutting = 1; this.cutBack(im, cap); };
    if (a === 'frm') { if (f.step >= 0) return 1; const q = w.frStages().findIndex(t => t.s === v), c = w.frSub(q); if (!c.done && !c.no) { this.frs = v; beep(); this.ui(); } return 1; }
    if (a === 'frstaff') { w.frStaff(); this.frs = ''; cutTo(M.sam, '各地守軍接戰'); return 1; }
    if (a === 'frstep') { const t = w.frNow, S = SITES[f.pick]; w.frStaffStep(); cutTo({ fleet: M.ship, shore: M.land || M.sam }[t.kind] || M.sam, `${S.n}守軍接戰`); return 1; }
    if (a !== 'frgo' && a !== 'frco') return 0; if (f.pick && SITES[f.pick].mini && f.step < 0) { if (!w.frMove(this.frs)) return 1; this.frw = ''; f.note = ''; this.save(); this.ui(); this.size(); this.o.snd.tone(300, .3, .12); return 1; }
    if (!f.pick) { if (!w.frPick(f.k === 'tao' ? 'taoyuan' : this.frs)) return 1; this.frs = this.frw = ''; this.save(); this.ui(); this.size(); this.glide(this.frLook(), 1.2); this.o.snd.tone(300, .3, .12); return 1; }
    const S = SITES[f.pick], t = w.frNow, A = w.frArms(), c = A.find(q => q.w === this.frw && q.n > 0) || A.find(q => q.n > 0), site = f.pick, back = () => this.show(S); if (!c) return 1; const W = ARMS[c.w], at = S.mini ? `${S.n}　${t.m}` : S.n, cap = `${W.n}　${at}`; if (a === 'frco' && this.o.coop().can({ w: c.w, kind: t.kind })) return 1;
    if (VEH(c.w)) { this.away(M.land || 'img/u_m1a2t.webp', cap, 2, { mode: 'DUEL_ONLY', site, mini: t.s, shut: f.rw === 'shut', world: w.landing(), bias: w.punch, raid: t.n, tanks: { m1a2t: Math.min(8, w.s.ar.m1), cm34: Math.min(6, w.s.ar.cm) }, lead: W.key, done: (win, sim) => { const left = sim ? sim.units.filter(u => u.faction === 'RED' && u.type === 'ifv' && !u.dead).length + sim.breach : t.n, l = sim?.lostBy || {}, o = c.w === 'm1' ? 'cm' : 'm1'; w.s.ar[o] = Math.max(0, w.s.ar[o] - (l[ARMS[o].key] || 0)); w.frDone(win ? Math.min(left, sim?.breach ?? 0) : left, { w: c.w, lost: l[W.key] || 0 }); back(); } }); return 1; }
    const h = w.clock.h, sea = W.src === 'unit'; const cfg = { aa: { w: c.w, kind: t.kind, n: t.n, n0: t.n, ...w.frFoe(t), sup: 0, ammo: c.n, where: at, site, mini: t.s, shut: f.rw === 'shut', g20: c.w === 'stg', sea: h === 12 ? 'ocean_d' : h === 0 ? 'ocean_n' : 'ocean' }, done: r => { const gone = t.kind === 'bm' || t.kind === 'drone' || t.kind === 'heli' ? r.leak + (r.why === 'clear' ? 0 : r.left) : r.win ? 0 : r.left; w.frDone(gone, { w: c.w, used: r.used, kills: r.kills, dead: r.dead }); back(); } }; if (a === 'frco') this.o.coop().story(cfg, cap); else this.away(sea ? M.ship : M.sam, cap, 2, cfg); return 1;
  },
  // 地圖上可以直接點的戰場
  frPins() { return Object.entries(SITES).map(([k, q]) => `<button class="fp" data-a="frs" data-v="${k}" hidden><b>${q.n}</b><span></span></button>`).join('') + Object.entries(SITES).filter(([, q]) => q.mini).flatMap(([k, q]) => q.st.map(t => `<button class="fp mi" data-a="frm" data-k="${k}" data-v="${t.s}" hidden><b>${t.m}</b><span></span></button>`)).join(''); },
  frPlace() {
    const s = this.war.s, on = s.phase === 'land' && s.what === 'front' && !this.mv, f = s.fr; $('cmd').classList.toggle('fr', on);
    for (const b of this.fpb) { if (b.dataset.k) { const K0 = b.dataset.k, S = SITES[K0], show = on && f.pick === K0; b.hidden = !show; if (!show) continue; const i = S.st.findIndex(t => t.s === b.dataset.v), c = this.war.frSub(i), [n, u] = KN[c.t.kind], here = f.step === i, gap = c.t.at - f.min; b.classList.toggle('on', here || f.step < 0 && this.frs === c.t.s); b.classList.toggle('no', !c.done && c.no && !here); b.classList.toggle('ok', !!c.done?.w); b.classList.toggle('bad', c.done?.w === 0); b.lastChild.textContent = c.done ? c.done.w ? '守住了' : '失守' : here ? `${n} ${this.war.frNow.n} ${u}` : c.no ? '來不及趕去' : `${n} ${c.t.n} ${u}　${gap > 0 ? `${gap} 分後到` : '已開打'}`; b.style.transform = `translate(${this.X(S.x) + c.t.px[0]}px,${this.Y(S.y) + c.t.px[1]}px) translate(-50%,-50%)`; continue; } const k = b.dataset.v, q = SITES[k], show = on && WAVES[f.k].includes(k) && (!f.pick || f.pick === k && !q.mini); b.hidden = !show; if (!show) continue; b.classList.toggle('on', (f.pick || this.frs) === k); b.lastChild.textContent = f.pick ? `${KN[this.war.frNow.kind][0]} ${this.war.frNow.n} ${KN[this.war.frNow.kind][1]}` : `來襲 ${this.war.frStages(k).reduce((a, t) => a + t.n, 0)}　參謀 ${this.war.frOdds(k, false)}%`; b.style.transform = `translate(${this.X(q.x) + (f.pick ? 0 : (q.dx || 0))}px,${this.Y(q.y)}px) translate(-50%,-50%)`; }
  },
  // 小戰場之間的路和分鐘數，藍點是我方主力
  frRoads(g, S) {
    const f = this.war.s.fr, P = t => [this.X(S.x) + t.px[0], this.Y(S.y) + t.px[1]], ST = S.st, C = [this.X(S.x) - 118, this.Y(S.y) - 20]; g.save(); g.lineCap = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 14px "Noto Sans TC",sans-serif'; const L = []; for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) L.push([P(ST[i]), P(ST[j]), walk(ST[i].s, ST[j].s)]);
    for (const [a, b] of L) { g.strokeStyle = 'rgba(4,14,22,.75)'; g.lineWidth = 7; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.strokeStyle = '#8fe3ff'; g.lineWidth = 3; g.setLineDash([2, 8]); g.stroke(); g.setLineDash([]); } for (const [a, b, m] of L) { const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; g.fillStyle = 'rgba(4,14,22,.88)'; g.beginPath(); g.roundRect(x - 21, y - 11, 42, 22, 11); g.fill(); g.fillStyle = '#d8f3ff'; g.fillText(`${m} 分`, x, y); }
    const T = f.at ? P(ST.find(t => t.s === f.at)) : null; if (T) { T[1] += 38; this.mep ||= T; this.mep = [this.mep[0] + (T[0] - this.mep[0]) * .12, this.mep[1] + (T[1] - this.mep[1]) * .12]; const [x, y] = this.mep; g.fillStyle = '#1f8fe0'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.roundRect(x - 27, y - 11, 54, 22, 11); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillText('我方', x, y); } else this.mep = null; g.restore();
  },
  frDraw(g, arrow) { const f = this.war.s.fr; if (f.pick && SITES[f.pick].mini) { const S = SITES[f.pick]; arrow(S.from, [S.x + (S.from[0] - S.x) * .45, S.y + (S.from[1] - S.y) * .45], '#ff6a4d', 1); return this.frRoads(g, S); } for (const k of WAVES[f.k]) { if (f.pick && f.pick !== k) continue; const S = SITES[k], x = this.X(S.x), y = this.Y(S.y), p = this.t * .9 % 1; arrow(S.from, [S.x + (S.from[0] - S.x) * .2, S.y + (S.from[1] - S.y) * .2], '#ff6a4d', 1); g.strokeStyle = '#ff6a4d'; g.globalAlpha = 1 - p; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y, 34 + p * 24, 0, 7); g.stroke(); g.globalAlpha = 1; } }
};
