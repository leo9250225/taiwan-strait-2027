// 台灣線：金門、馬祖開場，以及新竹、台中、高雄、澎湖同時遭攻擊。玩家在地圖上點一處親自守，其他交給參謀
import { dock } from './dock.js';
import { ARMS } from './hog.js';
// kind：bm 彈道飛彈、drone 無人機、air 戰機、fleet 登陸艦隊、shore 登陸車。arms 是這一段能親自操作的裝備；cost 是每漏掉一個，守備度掉多少
export const SITES = {
  kinmen: { n: '金門', x: 118.36, y: 24.45, z: 'penghu', base: 56, from: [118.05, 24.95], img: 'img/u_stingTW.webp', tag: '守住聚落與海灘', st: [{ kind: 'drone', n: 10, arms: ['stg'], cost: 7, t: '飛向金門守軍' }] },
  matsu: { n: '馬祖', x: 119.95, y: 26.16, z: 'north', base: 60, from: [119.5, 26.55], img: 'img/u_stingTW.webp', tag: '守住雷達與港口', st: [{ kind: 'drone', n: 7, arms: ['stg'], cost: 10, t: '飛向馬祖守軍' }] },
  hsinchu: { n: '新竹', x: 120.97, y: 24.81, dx: 26, z: 'north', base: 54, from: [119.9, 25.5], img: 'img/u_m1a2t.webp', tag: '晶片廠、空軍基地', st: [{ kind: 'bm', n: 6, arms: ['pac3', 'tk3'], cost: 9, t: '飛向晶片廠' }, { kind: 'drone', n: 9, arms: ['ave', 'tc2', 'gun'], cost: 4, t: '跟在飛彈後面進來' }, { kind: 'shore', n: 8, arms: ['m1', 'cm'], cost: 5, t: '從南寮上岸' }] },
  taoyuan: { n: '桃園機場', x: 121.23, y: 25.08, z: 'north', base: 63, from: [120.1, 25.75], img: 'img/u_avenger.webp', tag: '援軍進出的大門', st: [{ kind: 'drone', n: 8, arms: ['ave', 'tc2', 'gun'], cost: 4, t: '先來破壞雷達' }, { kind: 'heli', n: 8, arms: ['ave', 'stg', 'tc2'], cost: 7, t: '載著空中突擊旅，要搶跑道' }, { kind: 'shore', n: 7, arms: ['m1', 'cm'], cost: 5, t: '從竹圍上岸，衝向機場' }] },
  taichung: { n: '台中', x: 120.62, y: 24.22, dx: 34, z: 'penghu', base: 60, from: [119.3, 24.75], img: 'img/j_idf.webp', tag: '清泉崗機場', st: [{ kind: 'bm', n: 5, arms: ['pac3', 'tk3'], cost: 10, t: '飛向清泉崗機場' }, { kind: 'drone', n: 8, arms: ['ave', 'tc2', 'gun'], cost: 5, t: '飛向跑道' }] },
  kaohsiung: { n: '高雄', x: 120.32, y: 22.62, z: 'south', base: 60, from: [118.7, 22.9], img: 'img/u_himars.webp', tag: '左營軍港、煉油廠', st: [{ kind: 'air', n: 7, arms: ['tk3', 'pac3'], cost: 8, t: '撲向左營軍港' }, { kind: 'fleet', n: 5, arms: ['harp', 'hms', 'tuoS'], cost: 7, t: '開往高雄港' }] },
  penghu: { n: '澎湖', x: 119.58, y: 23.57, dx: -30, z: 'penghu', base: 57, from: [118.6, 24.2], img: 'img/u_harp.webp', tag: '海峽的門戶', st: [{ kind: 'drone', n: 9, arms: ['stg'], cost: 5, t: '飛向澎湖守軍' }, { kind: 'fleet', n: 4, arms: ['harp', 'tuoS'], cost: 9, t: '逼近澎湖本島' }] }
};
export const WAVES = { kinma: ['kinmen', 'matsu'], city: ['hsinchu', 'taichung', 'kaohsiung', 'penghu'], tao: ['taoyuan'] };
// 跑道怎麼處理：cut 是直升機少幾架，win、lose 是聯軍抵達時間的變化（小時）
export const RUNWAY = { shut: { n: '封閉跑道', t: ['直升機少 2 架', '聯軍晚 2 小時'], cut: 2, win: 2, lose: 2 }, open: { n: '保持暢通', t: ['直升機 8 架全來', '守住了，聯軍早 4 小時'], cut: 0, win: -4, lose: 0 } };
export const KN = { bm: ['東風-16', '枚'], drone: ['無人機', '架'], heli: ['直升機', '架'], air: ['敵機', '架'], fleet: ['敵艦', '艘'], shore: ['登陸車', '輛'] };
const HOLD = 60, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), n2 = (n, u) => `${n} ${u}`;
// 失守的後果，事先寫給玩家看
export const LOSE = { kinmen: '之後紅方每回合多 1 架', matsu: '之後紅方每回合多 1 架', hsinchu: '晶片停產，聯軍晚 3 小時', taichung: '損失經國號 2 架', kaohsiung: '南部天弓毀損 8 枚', penghu: '澎湖空域掌握度 -12', taoyuan: '聯軍晚 3 小時，北部掌握度 -8' };
export const Front = {
  frStart(k) { const s = this.s; s.fr = { k, pick: '', step: 0, hp: 100, note: '', n: 0 }; s.phase = 'land'; s.what = 'front'; s.plan = []; s.evp = null; },
  frSites() { return WAVES[this.s.fr.k]; },
  frStages(k = this.s.fr.pick) { const c = RUNWAY[this.s.fr.rw]?.cut || 0; return SITES[k].st.map(t => t.kind === 'heli' && c ? { ...t, n: t.n - c } : t); },
  frRunway(v) { const f = this.s.fr; if (f.k !== 'tao' || f.pick || !RUNWAY[v]) return false; f.rw = v; return true; },
  // 參謀守住這個地方的機率；主力（玩家選的那處）多 14%
  frOdds(k, main = this.s.fr.pick === k) { const f = this.s.fr; return Math.round(clamp(SITES[k].base + (this.air - 62) * .45 + (f.rw === 'shut' ? 6 : 0) + (main ? 14 : 0) - (main ? (100 - f.hp) * .4 : 0), 10, 90)); },
  frPick(k) { const f = this.s.fr; if (this.s.what !== 'front' || f.pick || !this.frSites().includes(k) || f.k === 'tao' && !f.rw) return false; f.pick = k; f.step = 0; f.hp = 100; return true; },
  get frNow() { const f = this.s.fr; return f?.pick ? this.frStages()[f.step] : null; },
  // 高雄空襲：殲-20 兩架，其餘殲-16
  frFoe(t) { return t.kind === 'air' ? { j20: 2, j16: t.n - 2 } : t.kind === 'fleet' ? { v: [...Array(t.n - 2).fill('l'), 'e', 'e'].map(q => ({ t: q, hp: 2 })) } : t.kind === 'heli' ? { z8: Math.floor(t.n / 3) } : {}; },
  frArms() { const t = this.frNow, z = SITES[this.s.fr.pick].z; return t.arms.map(w => ({ w, n: this.stock(w, z) })); },
  // 打完一段：left 是突破或沒擋下的數量
  frDone(left, r = {}) {
    const s = this.s, f = s.fr, t = this.frNow, S = SITES[f.pick], W = ARMS[r.w], [n, u] = KN[t.kind]; left = clamp(left, 0, t.n);
    if (W?.src === 'veh') s.ar[r.w] = Math.max(0, s.ar[r.w] - (r.lost || 0)); else if (W && W.src !== 'gun') this.spend(r.w, S.z, Math.min(r.used || 0, this.stock(r.w, S.z)));
    if (r.dead) f.hp -= 10; f.hp = Math.max(0, f.hp - left * t.cost); if (t.kind === 'bm') f.bm = left; if (t.kind === 'air') { const k = Math.min(s.red.f, r.kills || 0); s.red.f -= k; s.red.lost += k; } if (t.kind === 'fleet' && r.kills) s.fl.sunk += Math.min(2, r.kills);
    f.note = left ? `${n}擋下 ${n2(t.n - left, u)}，${left} ${u}突破。` : `${n}全部擋下。`; f.step++; if (f.step >= S.st.length) { this.frEnd(f.hp >= HOLD, 'self'); return true; } return false;
  },
  // 這一段交給參謀
  frStaffStep() { const p = this.frOdds(this.s.fr.pick) / 100, t = this.frNow, q = clamp(p + (this.rnd() - .5) * .5, .05, 1); return this.frDone(Math.round(t.n * (1 - q) * .8)); },
  // 整場交給參謀：還沒選就平均分兵，沒有主力加成
  frStaff(win) { const f = this.s.fr; return this.frEnd(win ?? (f.pick ? this.rnd() * 100 < this.frOdds(f.pick) : null), 'staff'); },
  frEnd(win, how) {
    if (this.s.fr.k === 'tao') this.s.fr.rw ||= 'shut';
    const s = this.s, f = s.fr, add = (z, d) => { s.zones[z] = clamp(s.zones[z] + d, 1, 100); }, L = [], kin = f.k === 'kinma'; s.isl ??= {};
    for (const k of this.frSites()) {
      const S = SITES[k], me = f.pick === k, w = me && win !== null ? win : this.rnd() * 100 < this.frOdds(k, false); let d = w ? `${this.C.zones[S.z].n}掌握度 +${kin ? 2 : 4}` : LOSE[k]; add(S.z, w ? kin ? 2 : 4 : -1);
      if (!w) { if (kin) s.isl[k] = 1; if (k === 'hsinchu') { s.chip = Math.min(s.chip, 55); s.hours += 3; } if (k === 'taichung') { const u = s.units.idf, n = Math.min(2, Math.max(0, u.n - 1)); u.n -= n; s.blueLost += n; if (!n) d = '跑道受損'; } if (k === 'kaohsiung') s.sam.s = Math.max(0, s.sam.s - 8); if (k === 'penghu') add('penghu', -9); if (k === 'taoyuan') { s.hours += 3; add('north', -7); } }
      else if (k === 'hsinchu' && me && f.bm) { s.chip = Math.min(s.chip, 100 - f.bm * 6); d += `，晶片產能剩 ${s.chip}%`; }
      if (k === 'taoyuan') { const R = RUNWAY[f.rw], h = w ? R.win : R.lose; s.hours = Math.max(1, s.hours + h); d = `${R.n}。${w ? `${d}，聯軍${h < 0 ? '早' : '晚'} ${Math.abs(h)} 小時` : `聯軍晚 ${h + 3} 小時，北部掌握度 -8`}`; }
      L.push({ z: S.z, win: w, how: me ? how : 'staff', t: `${S.n}：${w ? '守住了' : kin ? '失守' : '遭突破'}`, d: `${me && how === 'self' ? `你親自守，守備度 ${f.hp}%。` : ''}${d}` });
    }
    L.sort((a, b) => (b.how === 'self') - (a.how === 'self')); s.log = L; s.fr = { k: f.k, st: 'done' }; if (!kin) s.frc = f.k === 'tao' ? 2 : 1; s.phase = 'plan'; s.what = 'beach'; this.judge(); return L;
  }
};
const $ = id => document.getElementById(id), img = s => `<img src="${s}" alt="">`;
const VEH = w => ARMS[w].src === 'veh';
export const FrontUI = {
  frUI() {
    $('cmtip').hidden = true; const w = this.war, f = w.s.fr, L = w.frSites(), kin = f.k === 'kinma';
    if (f.k === 'tao' && !f.pick) return `<h2 class="r">桃園機場遭攻擊</h2><div class="frs"><p>${w.frStages('taoyuan').map(t => `<b>${KN[t.kind][0]} ${t.n}</b>`).join('')}</p></div><p class="okd">先決定跑道怎麼處理</p><div class="okc n2 rw">${Object.entries(RUNWAY).map(([k, r]) => `<button data-a="frr" data-v="${k}" aria-pressed="${f.rw === k}"><b>${r.n}</b>${r.t.map(q => `<span>${q}</span>`).join('')}</button>`).join('')}</div>${dock({ a: 'frstaff', p: w.frOdds('taoyuan') }, { a: 'frgo', on: f.rw ? 1 : 0, t: f.rw ? '前往桃園機場' : '先選跑道' })}`;
    if (!f.pick) { const S = this.frs; return `<h2 class="r">${kin ? '金門、馬祖同時遭攻擊' : '四個地方同時遭攻擊'}</h2><div class="frs">${S ? `<strong>${SITES[S].n}</strong><p>${SITES[S].st.map(t => `<b>${KN[t.kind][0]} ${t.n}</b>`).join('')}</p>` : `<p>點地圖上的${kin ? '島' : '城市'}，選一處親自守</p>`}</div><p class="okd">${S ? `失守：${LOSE[S]}` : '百分比是參謀守住的機率。'}</p>${dock({ a: 'frstaff', t: '全部交給參謀' }, { a: 'frgo', on: S ? 1 : 0, t: S ? `前往${SITES[S].n}` : '先選一處' })}`; }
    const S = SITES[f.pick], t = w.frNow, [n, u] = KN[t.kind], A = w.frArms(), cur = A.find(a => a.w === this.frw && a.n > 0) || A.find(a => a.n > 0), ST = w.frStages(), many = ST.length > 1;
    return `${many ? `<ol class="frt">${ST.map((x, i) => `<li class="${i < f.step ? 'ok' : i === f.step ? 'on' : ''}">${KN[x.kind][0]}<b>${x.n}</b></li>`).join('')}</ol>` : ''}<div class="okn"><b>${n}</b><strong>${t.n}</strong><b>${u}</b><span>${t.t}</span></div>${f.note ? `<p class="okd">${f.note}</p>` : ''}<div class="okc n${A.length}">${A.map(a => `<button data-a="frw" data-v="${a.w}" ${a.n > 0 ? '' : 'disabled'} aria-pressed="${cur?.w === a.w}">${img(ARMS[a.w].img)}<b>${ARMS[a.w].n.replace(' 戰車', '').replace('CM-34 ', '')}</b><span>${a.w === 'gun' ? '不限彈藥' : a.n > 0 ? `剩 ${a.n} ${VEH(a.w) ? '輛' : '枚'}` : VEH(a.w) ? '沒有車了' : '飛彈用完'}</span></button>`).join('')}</div>${many ? `<div class="okb"><span>${S.n}</span><i><u style="width:${f.hp}%"></u></i><b>${f.hp}%</b></div>` : ''}<p class="ls">每突破 1 ${u}，守備度 -${t.cost}%，低於 ${HOLD}% 就失守。</p>${dock({ a: 'frstep', p: w.frOdds(f.pick) }, { a: 'frgo', on: cur ? 1 : 0, t: cur ? `親自迎戰 ${t.n} ${u}` : '飛彈用完了' })}`;
  },
  frLook() { const f = this.war.s.fr; if (f.pick) return this.look(SITES[f.pick], this.wide ? 1.9 : 2); if (f.k === 'tao') return this.look(SITES.taoyuan, this.wide ? 1.7 : 1.8); return f.k === 'kinma' ? this.look({ x: 119.2, y: 25.35 }, this.wide ? 1.25 : clamp(Math.min(this.W / 3.3, this.H / 2.6) / this.home().S, 1, 2.2)) : this.look({ x: 120.15, y: 23.72 }, this.wide ? 1.15 : clamp(Math.min(this.W / 3.1, this.H / 3.1) / this.home().S, 1, 2.2)); },
  frAct(a, v) {
    const w = this.war, f = w.s.fr, beep = () => this.o.snd.tone(700, .05, .05, 'sine'); if (a === 'frr') { if (w.frRunway(v)) { beep(); this.ui(); } return 1; } if (a === 'frs') { if (f.pick || f.k === 'tao') return 1; this.frs = v; beep(); this.ui(); this.size(); this.glide(this.frLook(), .4); return 1; } if (a === 'frw') { this.frw = v; beep(); this.ui(); return 1; }
    const M = this.K.M, cutTo = (im, cap) => { this.save(); this.cutting = 1; this.cutBack(im, cap); };
    if (a === 'frstaff') { w.frStaff(); this.frs = ''; cutTo(M.sam, '各地守軍接戰'); return 1; }
    if (a === 'frstep') { const t = w.frNow, S = SITES[f.pick]; w.frStaffStep(); cutTo({ fleet: M.ship, shore: M.land || M.sam }[t.kind] || M.sam, `${S.n}守軍接戰`); return 1; }
    if (a !== 'frgo') return 0; if (!f.pick) { if (!w.frPick(f.k === 'tao' ? 'taoyuan' : this.frs)) return 1; this.frs = this.frw = ''; this.save(); this.ui(); this.size(); this.glide(this.frLook(), 1.2); this.o.snd.tone(300, .3, .12); return 1; }
    const S = SITES[f.pick], t = w.frNow, A = w.frArms(), c = A.find(q => q.w === this.frw && q.n > 0) || A.find(q => q.n > 0), site = f.pick, back = () => this.show(S); if (!c) return 1; const W = ARMS[c.w], cap = `${W.n}　${S.n}`;
    if (VEH(c.w)) { this.away(M.land || 'img/u_m1a2t.webp', cap, 2, { mode: 'DUEL_ONLY', site, shut: f.rw === 'shut', world: w.landing(), bias: w.punch, raid: t.n, tanks: { m1a2t: Math.min(8, w.s.ar.m1), cm34: Math.min(6, w.s.ar.cm) }, lead: W.key, done: (win, sim) => { const left = sim ? sim.units.filter(u => u.faction === 'RED' && u.type === 'ifv' && !u.dead).length + sim.breach : t.n, l = sim?.lostBy || {}, o = c.w === 'm1' ? 'cm' : 'm1'; w.s.ar[o] = Math.max(0, w.s.ar[o] - (l[ARMS[o].key] || 0)); w.frDone(win ? Math.min(left, sim?.breach ?? 0) : left, { w: c.w, lost: l[W.key] || 0 }); back(); } }); return 1; }
    const h = w.clock.h, sea = W.src === 'unit'; this.away(sea ? M.ship : M.sam, cap, 2, { aa: { w: c.w, kind: t.kind, n: t.n, n0: t.n, ...w.frFoe(t), sup: 0, ammo: c.n, where: S.n, site, shut: f.rw === 'shut', g20: c.w === 'stg', sea: h === 12 ? 'ocean_d' : h === 0 ? 'ocean_n' : 'ocean' }, done: r => { const gone = t.kind === 'bm' || t.kind === 'drone' || t.kind === 'heli' ? r.leak + (r.why === 'clear' ? 0 : r.left) : r.win ? 0 : r.left; w.frDone(gone, { w: c.w, used: r.used, kills: r.kills, dead: r.dead }); back(); } }); return 1;
  },
  // 地圖上可以直接點的戰場
  frPins() { return Object.entries(SITES).map(([k, q]) => `<button class="fp" data-a="frs" data-v="${k}" hidden><b>${q.n}</b><span></span></button>`).join(''); },
  frPlace() {
    const s = this.war.s, on = s.phase === 'land' && s.what === 'front' && !this.mv, f = s.fr; $('cmd').classList.toggle('fr', on);
    for (const b of this.fpb) { const k = b.dataset.v, q = SITES[k], show = on && WAVES[f.k].includes(k) && (!f.pick || f.pick === k); b.hidden = !show; if (!show) continue; b.classList.toggle('on', (f.pick || this.frs) === k); b.lastChild.textContent = f.pick ? `${KN[this.war.frNow.kind][0]} ${this.war.frNow.n} ${KN[this.war.frNow.kind][1]}` : `來襲 ${this.war.frStages(k).reduce((a, t) => a + t.n, 0)}　參謀 ${this.war.frOdds(k, false)}%`; b.style.transform = `translate(${this.X(q.x) + (f.pick ? 0 : (q.dx || 0))}px,${this.Y(q.y)}px) translate(-50%,-50%)`; }
  },
  frDraw(g, arrow) { const f = this.war.s.fr; for (const k of WAVES[f.k]) { if (f.pick && f.pick !== k) continue; const S = SITES[k], x = this.X(S.x), y = this.Y(S.y), p = this.t * .9 % 1; arrow(S.from, [S.x + (S.from[0] - S.x) * .2, S.y + (S.from[1] - S.y) * .2], '#ff6a4d', 1); g.strokeStyle = '#ff6a4d'; g.globalAlpha = 1 - p; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y, 34 + p * 24, 0, 7); g.stroke(); g.globalAlpha = 1; } }
};
