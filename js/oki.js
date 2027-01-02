// 美國線：沖繩基地遭攻擊。救台灣、守沖繩或分兵由美國玩家決定，選完親自打一邊，另一邊交給參謀
import { pill } from './guide.js';
import { lvs } from './lever.js';
import { dock, versus, cards, k2 } from './dock.js';
import { cut } from './media.js';
import { lvN, LVP } from './scale.js';
export const SPOT = { jp: { x: 127.77, y: 26.4 }, tw: { x: 122.6, y: 23.95 }, mid: { x: 124.9, y: 25.2 }, nh: { x: 127.68, y: 26.21 } };
// 那霸四個小戰場：at 敵人幾分鐘後到
export const NAHA = {
  air: { n: '機場航廈', at: 10, img: 'img/nh_air.webp', u: '枚', k: '東風-16', d: '保護停機坪，漏掉的會炸壞跑道', go: '攔截飛彈' },
  run: { n: '跑道', at: 25, img: 'img/nh_run.webp', u: '架', k: '敵機', d: 'F-15J 緊急起飛迎戰', go: 'F-15J 起飛' },
  st: { n: '國際通', at: 45, img: 'img/nh_st.webp', u: '人', k: '敵兵', d: '守到 48 名民眾都進屋', go: '守國際通', city: 'nahast' },
  lane: { n: '石板巷', at: 60, img: 'img/nh_lane.webp', u: '人', k: '敵兵', d: '擋住滲透小隊', go: '守石板巷', city: 'nahalane' }
};
// 嘉手納三個小戰場：自己守一處，另外兩處由守軍打。hit 是每漏一枚（架）基地受損多少
export const KAD = {
  run: { n: '跑道', mini: 'krun', img: 'img/kd_run.webp', u: '枚', k: '東風-16', w: 'pac3u', arm: '愛國者三型', im: 'img/u_pac3.webp', kind: 'bm', hit: 9, d: '飛機還排在跑道上，來不及起飛' },
  coast: { n: '海岸公路', mini: 'kcoast', img: 'img/kd_coast.webp', u: '枚', k: '長劍-10', w: 'ave', arm: '復仇者', im: 'img/u_avenger.webp', kind: 'drone', cj: 1, hit: 4, d: '巡弋飛彈貼著海面飛來' },
  view: { n: '展望台', mini: 'kview', img: 'img/kd_view.webp', u: '架', k: '無人機', w: 'ave', arm: '復仇者', im: 'img/u_avenger.webp', kind: 'drone', hit: 3, d: '無人機要撞停機坪上的戰機' }
};
const KK = Object.keys(KAD);
const NK = Object.keys(NAHA);
// 顯示用：三種兵力分配
export const SPLIT = {
  tw: { n: '主力救台灣', img: 'img/j_fa18e.webp', d: '沖繩只剩基地自己的防空，可能重創。' },
  jp: { n: '主力守沖繩', img: 'img/j_f15ex.webp', d: '台灣少了援軍，可能少撐 12 小時。' },
  both: { n: '兵力分兩邊', img: 'img/u_burke.webp', d: '兩邊都有支援，但都只有一半兵力。' }
};
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const Oki = {
  okiStart() { this.s.oki = { st: 'ask', hp: 100, bm: lvN(6, this.s.lv), step: 1, side: '' }; },
  // 某個分配下，兩個戰場各自的參謀勝算
  okiOdds(front, side = this.s.oki.side || 'both') { const f = side === 'both' ? 1 : side === front ? 2 : 0; return Math.round(clamp((front === 'tw' ? [32, 54, 76] : [26, 50, 76])[f] + (front === 'tw' ? (this.air - 54) * .4 : 0) - (front === 'jp' ? (100 - this.s.oki.hp) * .5 : 0) + LVP[this.s.lv], 5, 95)); },
  okiChoose(side) { const o = this.s.oki; if (o?.st !== 'ask' || !['tw', 'jp', 'both'].includes(side)) return false; o.side = side; o.st = side === 'both' ? 'pick' : side; return true; },
  okiPick(f) { const o = this.s.oki; if (o?.st !== 'pick' || !['tw', 'jp'].includes(f)) return false; o.st = f; return true; },
  // 帶進戰場的兵力：分兵時各少一半
  okiPacN() { return Math.ceil(this.s.oki.bm * (this.s.oki.side === 'both' ? 1.7 : 2.2)); },
  okiSortie(me) {
    const o = this.s.oki, half = o.side === 'both', jp = o.st === 'jp', C = this.C, n = lvN(jp ? 7 : 6, this.s.lv), need = Math.min(n, lvN(jp ? 5 : 4, this.s.lv)), types = Array.from({ length: need }, (_, i) => i % 3 === 2 ? jp ? 'j20' : C.red.j20.k : jp ? 'j16' : C.red.j16.k), k = jp ? 'f15ex' : this.s.units[me]?.n > 0 ? me : this.escort;
    return { me: k, n, need, types, held: 0, jets: jp ? half ? 2 : 4 : Math.min(half ? 2 : 4, this.s.units[k].n), sam: jp ? half ? 3 : 6 : this.s.sam.c, ships: jp ? 0 : 1, nav: jp ? 0 : 8, hours: this.s.hours, h: this.clock.h, tx: { jet: jp ? 'F-15EX' : C.units[k].n, sam: jp ? '愛國者三型' : C.sn, nav: '標準二型', ship: '舒普號' } };
  },
  // 第一階段：嘉手納三處同時遭攻擊。自己守一處，其餘由守軍打，漏掉的合計成基地受損
  kdN(k) { const lv = this.s.lv; return k === 'run' ? this.s.oki.bm : lvN(k === 'coast' ? 5 : 7, lv); },
  kdAmmo(k) { const n = this.kdN(k); return k === 'run' ? this.okiPacN() : n * 2 + 4; },
  okiBm(leak, k = 'run') { const o = this.s.oki, p = { easy: .1, mid: .16, hard: .24 }[this.s.lv] || .16; o.kd = {}; for (const q of KK) { if (q === k) { o.kd[q] = leak; continue; } let m = 0; for (let i = 0; i < this.kdN(q); i++) m += this.rnd() < p; o.kd[q] = m; } o.leak = leak; o.hp = Math.max(28, 100 - KK.reduce((a, q) => a + o.kd[q] * KAD[q].hit, 0)); o.step = 2; },
  // 自己打完一邊，另一邊由參謀接手，兩邊結果一起寫回戰局
  okiEnd(front, win, how = 'self', r = {}) {
    const s = this.s, o = s.oki, other = front === 'jp' ? 'tw' : 'jp', w2 = this.rnd() * 100 < this.okiOdds(other), R = { [front]: win, [other]: w2 }, U = s.units, C = this.C, own = front === 'jp' && how === 'self';
    if (r.lost && front === 'tw' && U[r.me]) { const n = Math.min(U[r.me].n, r.lost); U[r.me].n -= n; s.blueLost += n; } if (front === 'tw' && r.sam) s.sam.c = Math.max(0, s.sam.c - r.sam); if (r.kills) { s.red.f = Math.max(0, s.red.f - r.kills); s.red.lost += r.kills; }
    o.hp = R.jp ? own || o.step > 1 ? o.hp : 82 : Math.max(20, Math.min(o.hp, 80) - 50); const j = C.units.f15j, n15 = clamp(Math.round(j.join * o.hp / 100), 2, j.join); U.f15j.n = n15; U.f35b.n = C.units.f35b.join;
    if (R.tw) { s.dist = Math.max(0, s.dist - 20); for (const k in s.zones) s.zones[k] = clamp(s.zones[k] + 3, 1, 100); } else { s.hours = Math.max(0, s.hours - 12); s.zones.east = clamp(s.zones.east - 10, 1, 100); }
    const L = { jp: { z: 'north', win: R.jp, how, t: R.jp ? '沖繩：守住嘉手納' : '沖繩：基地重創', d: `基地剩 ${o.hp}%。日本全面參戰，F-15J ${n15} 架、F-35B ${U.f35b.n} 架加入` }, tw: { z: 'east', win: R.tw, how, t: R.tw ? '台灣東部：補給船抵達花蓮' : '台灣東部：補給船折返', d: R.tw ? '船團前進 20 公里，三條航道掌握度 +3' : '台灣少撐 12 小時，花蓮外海掌握度 -10' } };
    s.log = [L[front], L[other]]; o.st = 'done'; o.r = R; s.phase = 'plan'; this.judge(); return R;
  },
  // 嘉手納打完，敵人轉打那霸：四個地方依序遭攻擊
  nhStart(win, r) { const s = this.s; s.oki.jw = { win, r }; s.oki.step = 3; s.oki.nh = {}; },
  nhN(k) { const lv = this.s.lv; return k === 'air' ? lvN(4, lv) : k === 'run' ? lvN(5, lv) : lvN(12, lv); },
  nhLeft() { return NK.filter(k => !(k in this.s.oki.nh)); },
  // 飛彈炸到跑道，能起飛的 F-15J 變少
  nhJets() { const a = this.s.oki.nh.air; return a === 0 ? 2 : 4; },
  nhOdds(k) { const h = this.s.oki.nh; return Math.round(clamp({ air: 56, run: 52, st: 54, lane: 58 }[k] + (this.s.oki.hp - 70) * .15 - (k === 'run' && h.air === 0 ? 14 : 0) - (k === 'lane' && h.st === 0 ? 10 : 0) + LVP[this.s.lv] * 1.6, 8, 92)); },
  // 選後面的地方，前面還沒守的就由當地守軍自己打（勝算少 15%）
  nhGo(k) { const o = this.s.oki; for (const q of NK.slice(0, NK.indexOf(k))) if (!(q in o.nh)) o.nh[q] = +(this.rnd() * 100 < this.nhOdds(q) - 15); },
  // 四個地方都有結果，才把整個沖繩的結果寫回戰局
  nhSet(k, win) { const o = this.s.oki; this.nhGo(k); o.nh[k] = +!!win; if (!this.nhLeft().length) this.nhEnd(); },
  nhEnd(how = 'self') {
    const s = this.s, o = s.oki, j = this.C.units.f15j; for (const k of NK) if (!(k in o.nh)) o.nh[k] = +(this.rnd() * 100 < this.nhOdds(k)); const h = o.nh, w = NK.filter(k => h[k]), l = NK.filter(k => !h[k]), R = this.okiEnd('jp', o.jw.win, how, o.jw.r), U = s.units.f15j;
    U.n = clamp(U.n + (h.air + h.run - 1), 1, j.join + 1); const km = (h.st + h.lane) * 5; s.dist = Math.max(0, s.dist - km);
    s.log = [{ z: 'north', win: w.length > 1, how, t: `那霸：守住 ${w.length} 處`, d: `${l.length ? `失守 ${l.map(k => NAHA[k].n).join('、')}。` : '四處全部守住。'}F-15J ${U.n} 架加入${km ? `，那霸港照常補給，船團多走 ${km} 公里` : ''}` }, { ...s.log[0], d: s.log[0].d.split('。')[0] + '，日本全面參戰' }, s.log[1]]; delete o.jw; this.judge(); return R;
  },
  // 全部交給參謀：還沒選就分兵
  okiStaff(win) { const o = this.s.oki; if (o.step === 3) return this.nhEnd('staff'); if (o.st === 'ask') this.okiChoose('both'); if (o.st === 'pick') o.st = 'jp'; const f = o.st; return this.okiEnd(f, win ?? this.rnd() * 100 < this.okiOdds(f), 'staff'); }
};
const $ = id => document.getElementById(id), img = (s, c = '') => `<img src="${s}" alt="" class="${c}">`  , bar = (n, v) => `<div class="okb"><span>${n}</span><i><u style="width:${v}%"></u></i><b>${v}%</b></div>`;
export const OkiUI = {
  okiUI() {
    $('cmtip').hidden = true;
    const w = this.war, o = w.s.oki, sel = this.oks;
    if (o.st === 'ask') { const sum = k => w.okiOdds('tw', k) + w.okiOdds('jp', k), B = Object.keys(SPLIT).reduce((a, k) => sum(k) > sum(a) ? k : a), sel = this.oks = SPLIT[this.oks] ? this.oks : B, S = SPLIT[sel]; return `${versus(['沖繩、花蓮來襲', o.bm, '枚', '東風-16，後面還有戰機'], ['台灣守住', w.okiOdds('tw', sel), '%', `沖繩守住 ${w.okiOdds('jp', sel)}%`])}${pill(sel === B ? `兵力有限，建議<b>${S.n}</b>` : `改成<b>${S.n}</b>，建議是${SPLIT[B].n}`)}${cards(Object.entries(SPLIT).map(([k, q]) => ({ a: 'oks', v: k, im: q.img, n: q.n, d: `台 ${w.okiOdds('tw', k)}%　沖 ${w.okiOdds('jp', k)}%`, on: sel === k, rec: B === k })))}<p class="okd">${S ? S.d : '百分比是參謀預估的守住機率。'}</p>${dock({ a: 'okstaff', t: '兵力分兩邊' }, { a: 'okgo', on: sel ? 1 : 0, t: S ? S.n : '先選一種' }, sel === 'jp' ? this.okCo() : '')}`; }
    if (o.st === 'pick') { const B = w.okiOdds('jp') < w.okiOdds('tw') ? 'jp' : 'tw', N = { tw: '台灣東部', jp: '沖繩' }, sel = this.oks = N[this.oks] ? this.oks : B; return `${versus(sel === 'jp' ? ['東風-16', o.bm, '枚', '飛向沖繩'] : ['敵機', lvN(6, w.s.lv), '架', '撲向補給船'], ['參謀勝算', w.okiOdds(sel), '%', N[sel]])}${pill(sel === B ? `<b>${N[sel]}</b>比較危險，你親自去` : `改打<b>${N[sel]}</b>，比較危險的是${N[B]}`)}${cards([['tw', '台灣東部', 'img/j_fa18e.webp', '護送補給船'], ['jp', '沖繩', 'img/u_pac3.webp', '攔飛彈']].map(([k, n, im, t]) => ({ a: 'oks', v: k, im, n, d: `${t}　${w.okiOdds(k)}%`, on: sel === k, rec: B === k })))}${sel === 'jp' ? lvs() : ''}${dock({ a: 'okstaff', t: '兩邊都交出去' }, { a: 'okgo', on: sel ? 1 : 0, t: sel ? sel === 'tw' ? '前往台灣東部' : `去沖繩攔截 ${o.bm} 枚` : '先選一邊' }, sel === 'jp' ? this.okCo() : '')}`; }
    if (o.step === 3) {
      const L = w.nhLeft(); if (!L.includes(this.oks)) this.oks = L[0]; const k = this.oks, N = NAHA[k], sk = L.slice(0, L.indexOf(k));
      return `${versus([N.k, w.nhN(k), N.u, `${N.at} 分鐘後到${N.n}`], ['守軍勝算', w.nhOdds(k) - 15, '%', `還剩 ${L.length} 處要守`])}${pill(sk.length ? `先守<b>${N.n}</b>，前面 ${sk.length} 處交給守軍` : k === 'run' && w.nhJets() < 4 ? '跑道被炸，只能起飛 <b>2 架</b>' : N.d)}${cards(NK.map(q => { const Q = NAHA[q], r = o.nh[q], dn = q in o.nh; return { a: 'oks', v: q, im: Q.img, n: Q.n, d: dn ? r ? '守住了' : '失守' : `${Q.at} 分　守 ${w.nhOdds(q) - 15}%`, on: k === q, no: dn }; }))}${lvs()}${dock({ a: 'nhstaff', p: w.nhOdds(k) }, { a: 'okgo', t: N.go }, k === 'run' ? '' : this.okCo())}`;
    }
    const p = w.okiOdds(o.st); if (o.st === 'jp' && o.step === 1) { const k = this.oks = KAD[this.oks] ? this.oks : 'run', q = KAD[k]; return `${versus([q.k, w.kdN(k), q.u, `飛向嘉手納${q.n}`], [q.arm, w.kdAmmo(k), '枚', `漏一${q.u}基地受損 ${q.hit}%`])}${pill(k === 'run' ? '<b>跑道</b>最要緊，另外兩處由守軍打' : `${q.d}，另外兩處由守軍打`)}${cards(KK.map(v => ({ a: 'oks', v, im: KAD[v].img, n: KAD[v].n, d: `${KAD[v].k} ${w.kdN(v)} ${KAD[v].u}`, on: v === k, rec: v === 'run' })))}${lvs()}${dock({ a: 'okstaff', p }, { a: 'okgo', t: `去守${q.n}` }, this.okCo())}`; }
    const q = w.okiSortie(this.okj), jp = o.st === 'jp', J = jp ? [] : this.C.lead.filter(k => w.s.units[k].n > 0);
    return `${versus(['敵機', q.n, '架', jp ? '殲-16、殲-20 飛向嘉手納' : '撲向補給船'], [jp ? 'F-15EX' : this.U[q.me].n, jp ? q.jets : Math.min(o.side === 'both' ? 2 : 4, w.s.units[q.me].n), '架', `擊退 <u class="g">${q.need}</u> 架就贏`])}${pill(`開<b>${q.tx.jet}</b>，擊退 ${q.need} 架就贏`)}${jp ? `${o.note ? `<p class="okd">${o.note}</p>` : ''}${cards([{ a: 'okp', v: 'f15', im: 'img/j_f15ex.webp', n: 'F-15EX', d: `${q.jets} 架，F-15J 同行`, on: 1 }])}${bar('嘉手納', o.hp)}` : cards(J.map(k => ({ a: 'okj', v: k, im: this.U[k].img, n: this.U[k].n, d: `${Math.min(o.side === 'both' ? 2 : 4, w.s.units[k].n)} 架出動`, on: q.me === k })))}${dock({ a: 'okstaff', p }, { a: 'okgo', t: '親自迎戰' })}`;
  },
  okiLook() { const o = this.war.s.oki, k = this.wide ? 1.12 : 1.35; return o.step === 3 ? this.look(SPOT.nh, k * 1.5) : o.st === 'jp' ? this.look(SPOT.jp, k) : o.st === 'tw' ? this.look(SPOT.tw, k) : this.look(SPOT.mid, this.wide ? .82 : .92); },
  okCo() { const C = this.o.coop?.(); return C ? k2('okco', C.badge() || '找朋友一起守') : ''; },
  okiAct(a, v) {
    const w = this.war, o = w.s.oki; if (a === 'okco') { if (o.step === 3) { this.nhPlay(this.oks, 1); return 1; } if (o.st === 'ask' || o.st === 'pick') { if (!(o.st === 'ask' ? w.okiChoose('jp') : w.okiPick('jp'))) return 1; this.oks = ''; this.save(); if (o.st === 'jp' && o.step === 1) return this.okPick(); } this.okBm(1); return 1; } if (a === 'oks') { this.oks = v; this.o.snd.tone(700, .05, .05, 'sine'); this.ui(); return 1; } if (a === 'okj') { this.okj = v; this.o.snd.tone(700, .05, .05, 'sine'); this.ui(); return 1; }
    if (a === 'okstaff') { const f = o.st === 'jp' || o.st === 'tw' ? o.st : 'jp'; w.okiStaff(); this.oks = ''; this.save(); this.cutting = 1; this.cutTo(f); return 1; }
    if (a === 'nhstaff') { const k = this.oks; w.nhSet(k, w.rnd() * 100 < w.nhOdds(k)); this.nhBack(k); return 1; }
    if (a === 'okgo' && o.step === 3) { this.nhPlay(this.oks); return 1; }
    if (a !== 'okgo') return 0; if (o.st === 'ask' || o.st === 'pick') { if (!(o.st === 'ask' ? w.okiChoose(this.oks) : w.okiPick(this.oks))) return 1; const jp = o.st === 'jp'; this.oks = ''; this.save(); if (!jp || o.step === 1) return this.okPick(); }
    if (o.st === 'jp' && o.step === 1) { this.okBm(); return 1; }
    const q = w.okiSortie(this.okj), f = o.st; this.save(); this.cutting = 1; this.glide(this.look(SPOT[f], 2.4), .7); setTimeout(() => this.flyTo(this.okiMission(q, f), `${q.tx.jet} 飛往${f === 'jp' ? '沖繩' : '花蓮外海'}`), 380); return 1;
  },
  // 決定守沖繩之後，先選嘉手納的哪一處
  okPick() { this.ui(); this.size(); this.glide(this.okiLook(), 1.2); this.o.snd.tone(300, .3, .12); return 1; },
  // 嘉手納：自己守一處，或找朋友一人開一輛發射車
  okBm(co) {
    const w = this.war, o = w.s.oki, k = KAD[this.oks] ? this.oks : 'run', q = KAD[k], n = w.kdN(k), at = `嘉手納　${q.n}`, cap = `${q.arm}　${at}`;
    const c = { aa: { go: 1, w: q.w, kind: q.kind, n, n0: n, ammo: w.kdAmmo(k), where: at, site: 'kadena', mini: q.mini, ...(q.cj && { cj: 1 }), ...(k === 'run' && { nogun: 1 }) }, done: r => { const m = r.leak + (r.why === 'clear' ? 0 : r.left); w.okiBm(m, k); this.oks = ''; const x = KK.filter(v => v !== k).map(v => `${KAD[v].n}漏 ${o.kd[v]} ${KAD[v].u}`).join('、'); o.note = `${q.n}${m ? `漏掉 ${m} ${q.u}` : '全部攔下'}。守軍那邊：${x}。`; this.show(SPOT.jp); } };
    if (co) this.o.coop().story(c, cap); else this.away(q.img, cap, 2, c);
  },
  // 打完一處：回到那霸地圖選下一處
  nhBack(k) { this.oks = ''; const o = this.war.s.oki, r = o.nh[k]; this.save(); this.o.snd.tone(r ? 660 : 200, .25, .1); this.show(SPOT.nh); },
  nhPlay(k, co) {
    const w = this.war, N = NAHA[k], lv = w.s.lv, n = w.nhN(k), end = win => { if (co) w.nhGo(k); w.nhSet(k, win); this.nhBack(k); }, go = c => co ? this.o.coop().story(c, cap) : this.away(img, cap, 2, c); if (!co) w.nhGo(k); this.save();
    const img = N.img, cap = `那霸　${N.n}`;
    if (k === 'air') return go({ aa: { go: 1, w: 'pac3', kind: 'bm', n, n0: n, ammo: n * 2 + 1, where: '那霸機場', site: 'naha', nogun: 1 }, done: r => end(r.leak + (r.why === 'clear' ? 0 : r.left) <= 1) });
    if (k !== 'run') return go({ street: 1, city: N.city, n: 12, jav: 0, lv, h: w.clock.h, done: r => end(r ? r.win : w.rnd() * 100 < w.nhOdds(k)) });
    const jets = w.nhJets(), need = Math.min(n, lvN(4, lv)), q = { me: 'f15ex', n, need, types: Array.from({ length: need }, (_, i) => i % 3 === 2 ? 'j20' : 'j16'), held: 0, jets, sam: 3, ships: 0, nav: 0, hours: w.s.hours, h: w.clock.h, tx: { jet: 'F-15EX', sam: '愛國者三型', nav: '標準二型', ship: '' } };
    this.cutting = 1; this.glide(this.look(SPOT.nh, 3), .7); setTimeout(() => cut(document.body, img, () => { this.cutting = 0; this.active = false; $('cmd').hidden = true; this.o.fly({ ...this.okiMission(q, 'jp'), title: '那霸防空戰', wing: 'f15j', done: r => end(!!r.win) }); }, `F-15EX ${jets} 架趕往那霸`, this.tag(2)), 380);
  },
  okiMission(q, f) { const jp = f === 'jp'; return { id: 'WAR_OKI', jet: q.me, title: jp ? '沖繩防空戰' : '花蓮護航戰', kind: 'sortie', blue: 1, side: 'US', home: true, map: this.sky(), objectives: [`擊退 ${q.need} 架敵機`, ...(q.jets > 1 ? [`${q.jets} 架 ${q.tx.jet} 輪番接手`] : [])], waves: Array.from({ length: Math.ceil(q.need / 3) }, (_, i) => ({ f: Math.min(3, q.need - i * 3) })), force: jp ? 'red' : 'redsea', wing: jp ? 'f15j' : 0, q, state: {}, mods: { missileRate: 1, fewer: 0, drop: 0, extra: 0, ammo: 1, fuel: 100, coalition: q.hours }, done: r => { const R = { ...r, me: q.me }; if (jp) this.war.nhStart(!!r.win, R); else this.war.okiEnd(f, !!r.win, 'self', R); this.oks = ''; this.show(jp ? SPOT.nh : SPOT[f]); } }; },
  // 地圖上的沖繩基地與日本參戰狀態；攻擊來臨時畫出兩條進攻路線
  okiDraw(g, arrow, chip) {
    const s = this.war.s, o = s.oki, X = this.X(SPOT.jp.x), Y = this.Y(SPOT.jp.y), hp = o ? o.hp : 100, c = o && o.st !== 'done' ? '#ff6a4d' : hp < 45 ? '#ffc65a' : '#9ff0c4'; g.save(); g.fillStyle = c; g.beginPath(); g.arc(X, Y, 5, 0, 7); g.fill(); g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.arc(X, Y, 11 + (o && o.st !== 'done' ? 5 * Math.abs(Math.sin(this.t * 4)) : 0), 0, 7); g.stroke(); g.shadowColor = '#000'; g.shadowBlur = 6; const lf = X > this.W - 120, tx = X + (lf ? 14 : 18), ly = Y + (lf ? 32 : 0); g.textAlign = lf ? 'right' : 'left'; g.font = '700 14px "Noto Sans TC",sans-serif'; g.fillText(`沖繩 ${hp}%`, tx, ly - 7); g.font = '600 12px "Noto Sans TC",sans-serif'; g.fillStyle = '#e6eef2'; g.fillText(`日本：${o?.st === 'done' ? '全面參戰' : '後方支援'}`, tx, ly + 10); g.restore();
    if (!o || o.st === 'done' || s.phase !== 'land') return; const J = SPOT.jp, T = SPOT.tw; if (o.step === 3) { const L = this.war.nhLeft(), k = L.includes(this.oks) ? this.oks : L[0], N = SPOT.nh; if (k) chip(arrow([124.8, 27.4], [N.x - .12, N.y + .06], '#ff6a4d', 1), this.war.nhN(k)); return; }
    if (o.st !== 'tw') chip(arrow([121.3, 28.6], [J.x - .35, J.y + .2], '#ff6a4d', 1), o.st === 'jp' && o.step > 1 ? lvN(7, s.lv) : o.bm); if (o.st !== 'jp') chip(arrow([124.6, 26.2], [T.x + .3, T.y + .35], '#ff6a4d', 1), lvN(6, s.lv));
  }
};
