// 多人連線：開房間、選位子、開打。戰況由遊戲伺服器計算（server/），網頁只送操作、照資料畫
import { pill } from './guide.js';
import { Net } from './net.js';
import { CoopView, ROLES, RK, AID, coTotal } from './coop-sim.js';
import { FieldView } from './field-net.js';
import { KIT, LV } from './aa-sim.js';
import { JointView, POSTS, POSTN } from './joint.js';
import { StreetView, SK } from './street-co.js';
import { HC } from './street-sim.js';
import { CITY } from './street-map.js';
import { TOWN, isTown, nextTown, VER, PLACE, BATTLE, T6, T10, JMAP, PLANES, JETS, fieldCfg, isVs, seatsOf, sideOf, can, mission as check } from './rules.js';
import { lever, bindLever, getLevel } from './lever.js';
import { PIC } from './aa.js';
import { T3, SIDE3, campOf } from './tri.js';
import { TriUI } from './triui.js';
import { LAY } from './sites.js';
const SITE = /(^|\.)9taiwan\.com$/.test(location.hostname), ON = SITE ? 4 : 1, $ = i => document.getElementById(i), UNIT = { air: '敵機', drone: '無人機', heli: '直升機', fleet: '敵艦' }, un = k => k === 'fleet' ? '艘' : '架', NAME = '多人連線';
const town = m => m && isTown(m.city) ? { city: m.city, jav: m.jav ? 1 : 0 } : null, mission = m => m?.city ? town(m) : check(m, (k, n) => Object.hasOwn(LAY, k) && (n === undefined || !!LAY[k].mini && Object.hasOwn(LAY[k].mini, n)));
const TEAM = { BLUE: ['藍軍', '守住海灘', 'img/u_m1a2t.webp'], RED: ['紅軍', '掩護登陸', 'img/u_t99a.webp'] }, AIRT = { BLUE: ['藍軍', `${PLANES} 架`, 'img/u_f16v.webp'], RED: ['紅軍', `${PLANES} 架`, 'img/u_j16.webp'] };
// 海陸空聯合作戰的崗位：載具、任務、圖
const RSEA = [['殲-15T', '打敵機，搶制空', 'j15t'], ['052D', '護送登陸艦', 's052'], ['055', '打飛機、攔飛彈', 's055'], ['05 兩棲車、99A', '搶下灘頭', 't99a'], ['093 核潛艦', '躲在水下打軍艦', 'sub093']];
const JP = {
  west: { BLUE: [['F-16V', '打敵機，搶制空', 'f16v'], ['沱江級', '擊沉登陸艦', 'tuo'], ['天弓三型', '打飛機、攔飛彈', 'tk3'], ['M1A2T', '守住灘頭', 'm1a2t']], RED: [['殲-16', '打敵機，搶制空', 'j16'], ['052D', '護送登陸艦', 's052'], ['紅旗-9B', '打飛機、攔飛彈', 'hq9b'], ['05 兩棲車、99A', '搶下灘頭', 't99a']] },
  hl: { BLUE: [['台灣 F-16V', '打敵機，搶制空', 'f16v'], ['美國 勃克級', '擊沉登陸艦', 'burke'], ['台灣 天弓三型', '打飛機、攔飛彈', 'tk3'], ['台灣 M1A2T', '守住灘頭', 'm1a2t'], ['美國 維吉尼亞級', '從水下打登陸艦', 'ssn774']], RED: RSEA },
  oki: { BLUE: [['日本 F-15J', '打敵機，搶制空', 'f15j'], ['日本 摩耶級', '擊沉登陸艦', 'maya'], ['日本 愛國者', '打飛機、攔飛彈', 'pac3'], ['日本 10 式', '守住灘頭', 'type10'], ['美國 維吉尼亞級', '從水下打登陸艦', 'ssn774']], RED: RSEA }
};
const JN = { f16v: 'F-16V', idf: 'IDF 經國號', m2000: '幻象 2000', j16: '殲-16', j15t: '殲-15T', j20: '殲-20' };
const len = e => Math.hypot(e.x, e.y, e.z);
export class Coop {
  // o：play(設定)、stop()、back() 回大廳、snd、touch
  constructor(o) {
    this.o = o; this.tri = new TriUI(this); let id = ''; try { id = sessionStorage.getItem('fs_cid') || ''; } catch { } if (!/^[a-z0-9]{8}$/.test(id)) { id = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => 'abcdefghijklmnopqrstuvwxyz012345'[b & 31]).join(''); try { sessionStorage.setItem('fs_cid', id); } catch { } } this.id = id;
    const e = this.e = document.createElement('section'); e.id = 'coop'; e.hidden = true; e.setAttribute('aria-label', NAME); document.body.append(e);
    e.onclick = q => { const b = q.target.closest('button'); if (b && !b.disabled) this.click(b.dataset.a, b.dataset.v); }; bindLever(e, k => { if (!this.host || this.R.st !== 'lobby') return; this.net.send('set', { a: 'lv', v: k }); this.o.snd.tone({ easy: 420, mid: 560, hard: 760 }[k], .07, .07); }, 1); e.onsubmit = q => { q.preventDefault(); this.click('join'); }; e.addEventListener('keydown', q => q.stopPropagation());
    addEventListener('pagehide', () => this.net?.send('by')); setInterval(() => this.beat(), 1000); setInterval(() => this.bar(), 80);
  }
  get host() { return !!this.R && this.R.host === this.id; }
  get role() { return this.R && Object.keys(this.R.seats).find(r => this.R.seats[r] === this.id); }
  // 分兩邊對打（戰車、空對空）
  get tank() { return isVs(this.R?.bt); }
  get all4() { return this.R?.bt === 'all'; }
  get air() { return this.R?.bt === 'air'; }
  get str() { return this.R?.bt === 'street'; }
  get war3() { return this.R?.bt === 'tri'; }
  // 網址帶房號就直接加入
  link() { const m = /[?&]room=(\d{5})\b/.exec(location.search); if (!m) return false; try { history.replaceState(null, '', location.pathname); } catch { } this.show(); this.join(m[1]); return true; }
  /* ---------- 主線 ---------- */
  can(c) { return c.kind === 'inf' ? '' : can(c); }
  // 房間已經開著：主線畫面上顯示房號和人數
  badge() { return this.host && this.R.story ? `房間 ${this.room}　${this.count} 人` : ''; }
  get count() { return Object.values(this.R.seats).filter(Boolean).length; }
  // 主線的一場戰鬥帶進房間。back：從戰場進來的，返回時改成自己打
  story(c, cap, back) { const m = mission(c.street ? { city: c.city, jav: c.jav } : c.aa); if (!m) return; const keep = this.host && this.R.st === 'lobby' && !this.tank && !this.war3; if (!keep) this.leave(); this.pl = { c, cap, back }; this.m = m; if (keep) { this.last = null; this.net.send('mi', { m, st: 1 }); this.show(); } else { this.show(); this.open(); } }
  // 返回主線，房間留著，朋友在房間裡等
  off() { const p = this.pl; this.pl = this.m = null; this.e.hidden = true; if (this.host) this.net.send('mi', { m: null, st: 1 }); else this.leave(); if (p?.back) this.o.solo(p.c, p.cap); }
  show(msg = '') { this.msg = msg; this.e.hidden = false; this.draw(); }
  click(a, v) {
    this.o.snd.tone(620, .05, .05); if (a === 'back' && this.pl) return this.off(); if (a === 'close' && this.pl) { const p = this.pl; this.leave(); this.pl = p; return this.off(); } if (a === 'back') { if (this.room) { this.leave(); this.show(); } else { this.e.hidden = true; } } if (a === 'open') this.open(); if (a === 'join') { const c = $('cocode').value.replace(/\D/g, ''); if (c.length === 5) this.join(c); else { this.msg = '房號是 5 個數字'; this.note(); } }
    if (a === 'share') this.share(); if (a === 'seat') this.net.send('tk', { r: v }); if (this.host && (a === 'site' || a === 'bt' || a === 'map' || a === 'city')) { this.last = null; this.net.send('set', { a, v }); } if (a === 'city' && this.host) this.keep(v); if (a === 'main' && this.host) { this.last = null; this.net.send('mi', { m: null, st: 1 }); this.e.hidden = true; this.o.main(); } if (a === 'go' && this.host) this.net.send('go');
  }
  // 記住下一個要守的地方，下次開房間從那裡開始
  keep(k) { try { localStorage.setItem('fs_town', k); } catch { } }
  get town() { try { const k = localStorage.getItem('fs_town'); return Object.hasOwn(TOWN, k) ? k : ''; } catch { return ''; } }
  async share() { const url = `${location.origin}${location.pathname}?room=${this.room}`, text = `海峽72小時　${NAME}，房號 ${this.room}`; try { if (this.o.touch && navigator.share) await navigator.share({ title: '海峽72小時', text, url }); else { await navigator.clipboard.writeText(`${text}\n${url}`); this.msg = '已複製連結，貼給朋友'; this.note(); } } catch (e) { if (e?.name !== 'AbortError') { this.msg = `把房號 ${this.room} 告訴朋友`; this.note(); } } }
  /* ---------- 房間 ---------- */
  connect(room) { this.net?.close(); this.room = room; this.t0 = Date.now(); this.pc = 0; this.bad = 0; this.net = new Net(room, this.id, m => this.recv(m), s => { if (s === 'off') this.bad++; if (s === 'on') { this.bad = 0; this.t0 = Date.now(); this.hi(); } this.draw(); }); }
  hi() { this.net.send('hi', { v: VER, mk: this.making ? 1 : 0, lv: getLevel() }); }
  // 開房間：房號被別人用了就換一個
  open(n = 0) { this.R = null; this.msg = ''; this.making = n + 1; this.connect(String(10000 + crypto.getRandomValues(new Uint32Array(1))[0] % 90000)); this.draw(); }
  // 進度：連上之前最多走到 70%，連上之後往 98% 走
  bar() { const e = this.e.querySelector('.xb'); if (!e || this.R || !this.net) return; const ok = this.net.ok, t = Date.now() - this.t0; this.pc = Math.max(this.pc || 0, ok ? 70 + 28 * (1 - Math.exp(-t / 500)) : 70 * (1 - Math.exp(-t / 2200))); const n = Math.round(this.pc); e.firstElementChild.firstElementChild.style.width = n + '%'; e.querySelector('b').textContent = n + '%'; e.querySelector('span').textContent = ok ? this.making ? '正在準備房間' : '正在進房間' : '正在連線'; }
  lost() { this.web = !SITE; this.fail(SITE ? '連不上遊戲伺服器，請檢查網路' : '這個頁面不能連線'); }
  join(room) { this.R = null; this.msg = ''; this.making = 0; this.connect(room); this.draw(); }
  fail(msg) { const p = this.pl; this.leave(); this.pl = p; this.show(msg); }
  leave() { this.tri.close(); this.net?.send('by'); this.net?.close(); this.net = this.R = null; this.room = ''; this.making = 0; this.view = null; this.pl = this.m = null; }
  recv(m) {
    if (m.k === 'used' && this.making) return this.making < 5 ? this.open(this.making) : this.fail('請再試一次'); if (m.k === 'full') return this.shut('房間滿了'); if (m.k === 'old') return this.shut('版本不同，請重新整理網頁'); if (m.k === 'idle') return this.shut('太久沒開打，房間已關閉'); if (m.k === 'dup') return this.shut('已在另一個分頁進入這個房間');
    // 離開太久房間被收掉：房主用同一個房號重開，其他人回到入口
    if (m.k === 'none') { if (this.host && !this.view) { this.R = null; this.making = 1; return this.hi(); } return this.shut(this.R ? '房間已關閉' : '找不到這個房間，請確認房號'); }
    if (m.k === 'rm' && m.R) { const r = m.R, had = this.R, bt = Object.hasOwn(BATTLE, r.bt) ? r.bt : 'land', map = Object.hasOwn(JMAP, r.map) ? r.map : 'west', S = r.seats || {}; if (!LV[r.lv] || !PLACE[r.site]) return; this.R = { host: r.host, seats: Object.fromEntries(seatsOf(bt, map).map(k => [k, typeof S[k] === 'string' ? S[k] : ''])), lv: r.lv, site: r.site, st: r.st === 'play' ? 'play' : 'lobby', m: mission(r.m), bt, map, city: isTown(r.city) ? r.city : 'raohe', story: r.story ? 1 : 0, gid: +r.gid || 0, n: +r.n || 1 }; this.making = 0; if (!had && this.m && this.host) this.net.send('mi', { m: this.m, st: 1 }); else if (!had && this.host && r.st !== 'play' && this.town && this.town !== r.city) this.net.send('set', { a: 'city', v: this.town }); if (had && had.host !== this.id && this.host) this.msg = '房主離開了，現在由你當房主'; return this.begin() || this.draw(); }
    if (m.k === 'tr' && this.war3) return this.tri.take(m.d); if (m.k === 'off' && this.view) { this.toast = `${this.nm(m.r)}離線，電腦接手`; const fv = this.tank || this.war3 || this.str; if (fv) this.o.tip?.(this.toast); this.toast = fv ? '' : this.toast; } if (m.k === 's' && this.view && m.g === this.vg) this.view.take(m.d);
  }
  // 房間沒了：主線的房主要把這一場收尾，其他人回入口
  shut(msg) { const V = this.view; if (V && this.str) { const p = this.pl; if (p) { this.view = null; this.leave(); this.o.stop(1); return p.c.done(null); } this.o.stop(); return this.fail(msg); } if (V && this.pl) { V.over = { why: 'quit', win: false }; V.ev.push({ t: 'over' }); this.net.close(); this.end0 = msg; return; } if (V) this.o.stop(); this.fail(msg); }
  beat() { if (!this.net || this.R) return; if (!this.net.ok && this.bad > ON || Date.now() - this.t0 > 12e3) this.lost(); }
  /* ---------- 開打 ---------- */
  begin() { const R = this.R; if (this.war3 && R.st === 'play' && this.role) { this.last = null; this.e.hidden = true; this.tri.open(); return true; } if (R.st !== 'play' || !this.role || this.view || this.done === R.gid) return false; this.fight(); return true; }
  fight() {
    const R = this.R, role = this.vr = this.role; this.vg = R.gid; this.w1 = this.wt = 0; this.lw = ''; this.e.hidden = true; this.say = '';
    if (this.tank) { const side = sideOf(role); const air = this.air, ST = seatsOf(R.bt, R.map), lv = ST.some(r => r[0] === 'b' && R.seats[r]) && ST.some(r => r[0] === 'r' && R.seats[r]) ? 'mid' : R.lv; this.view = new (this.all4 ? JointView : FieldView)(fieldCfg(R.bt, lv, null, R.map), this.id, side, (k, d) => this.net?.send(k, d)); return this.o.play({ where: air ? '台灣海峽' : this.all4 && R.map !== 'west' ? JMAP[R.map] : '西部海岸', ...(air && { dog: [JETS.BLUE[0], JETS.RED[0]] }), co: this, side, view: this.view, done: win => win === null ? this.quit() : this.end({ win }) }); }
    if (this.str) { this.vc = R.city; const c = { city: R.city, lv: R.lv, n: 15, jav: R.m ? R.m.jav : +(R.city === 'dadao') }; this.view = new StreetView({ ...c, seats: SK.filter(r => R.seats[r]) }, role, (k, d) => this.net?.send(k, d)); return this.o.play({ ...c, street: 1, where: CITY[R.city].n, co: this, view: this.view, map: this.pl ? 1 : 0, h: this.pl?.c.h, done: r => { if (!r) return this.quit(); this.end(r); } }, !!this.pl); }
    const V = this.view = new CoopView({ lv: R.lv, n: R.n, m: R.m }, role); V.old = 9; this.o.play({ ...(R.m || { w: 'tk3', kind: 'air', site: R.site, where: PLACE[R.site] }), co: this, done: r => this.end(r) }, !!this.pl);
  }
  // 三方戰略中親自打的那一戰，打完回到地圖
  fight3(d) {
    if (this.view || this.done === d.gid) return; const side = sideOf(this.role), p = d.pend, air = p.k === 'air', all = p.k === 'all'; this.vg = d.gid; this.w1 = 0; this.e.hidden = this.tri.e.hidden = true; const cfg = fieldCfg(all ? 'all' : air ? 'air' : 'tank', d.lv, p); this.view = new (all ? JointView : FieldView)(cfg, this.id, side, (k, q) => this.net?.send(k, q));
    this.o.play({ where: this.tri.zn(p.z), ...(air && { dog: [cfg.team.jets.BLUE[0], cfg.team.jets.RED[0]] }), co: this, side, view: this.view, done: win => { this.done = this.vg; this.view = null; if (win === null) { this.net?.send('t', { a: 'out' }); this.o.stop(); } this.tri.back(); } });
  }
  // 直升機降落點、海平面由畫面決定，開打前告訴伺服器
  lay(z, y) { this.net?.send('lay', { z: z || [], y }); }
  // 每一格先問：第一包資料來了才開始
  tick(dt) {
    const V = this.view, N = this.net; if (V.last === undefined) { if ((this.w1 -= dt) <= 0) { this.w1 = 1; N?.send('rdy'); } return false; } if (this.tank || this.war3 || this.str) return true;
    if (this.role && this.role !== this.vr) { V.role = this.vr = this.role; this.aa?.dress(); } const w = JSON.stringify(V.want); this.wt += dt; if (w !== this.lw && this.wt > .12 || this.wt > 1) { this.wt = 0; this.lw = w; N?.send('in', { w: V.want }); } return true;
  }
  act(a, i) { const V = this.view, v = a === 'sk' ? V.role !== 'msl' ? '' : V.xc > 0 ? 'cool' : V.KS?.k === 'salvo' && V.ammo < 1 ? 'empty' : V.KS?.k === 'salvo' && V.lk < 1 ? 'lock' : 'ok' : V.role === 'msl' && a === 'fire' ? V.ammo < 1 ? 'empty' : V.cd > 0 ? 'reload' : !V.U(i) ? 'none' : V.lk < 1 ? len(V.U(i)) > V.range(V.U(i)) ? 'far' : 'lock' : 'ok' : AID[a] && V.ac[a] > 0 ? 'cd' : a === 'fix' && V.hp >= 100 ? 'full' : a === 'sup' && V.rs === 0 ? 'dry' : a === 'mark' && !V.U(i) ? 'none' : 'ok'; if (v === 'ok') { this.net.send('do', { a, i }); if (a === 'fire') V.cd = V.K.cd; if (a === 'sk') V.xc = V.KS.cd; if (AID[a]) V.ac[a] = AID[a].cd; } return v; }
  who(r) { const s = this.R?.seats[r]; return s === this.id ? '你' : s ? '隊友' : '電腦'; }
  // 在軍艦上，快砲手操作的是方陣砲
  nm(r, w = this.view?.m?.w || this.R?.m?.w) { return this.str && SK.includes(r) ? `${r[1]} 號士兵` : T3.includes(r) ? SIDE3[r].n : this.all4 && T10.includes(r) ? `${TEAM[sideOf(r)][0]}${POSTN[POSTS[r[1] - 1]]}` : T6.includes(r) ? `${TEAM[sideOf(r)][0]} ${r[1]} 號` : r === 'gun' && KIT[w]?.sea ? '方陣砲手' : ROLES[r]?.n || ''; }
  chips() { return RK.map(r => `<i class="${r === this.vr ? 'me' : ''}">${this.nm(r)} <b>${this.who(r)}</b></i>`).join(''); }
  hint() {
    const V = this.view, T = V.U(V.tgt); if (this.toast) { const t = this.toast; this.toast = ''; return t; } if (V.last === undefined) return '等隊友載入'; if (!this.net?.ok) return '連線中斷，正在重連'; if (V.old > 1.5) return '等伺服器回應';
    if (V.role === 'msl') return null; if (V.role === 'gun') return V.hot ? '過熱，放開等它降溫' : V.ag ? '' : V.kind === 'fleet' && !T ? '等來襲飛彈靠近' : T && len(T) < 1100 ? `按住 ${this.aa.K.gunN}` : '等它再近一點';
    const c = V.ac, n = V.inb.length; return V.hp < 70 && c.fix <= 0 ? '按「搶修」' : V.ammo < 4 && c.sup <= 0 && V.rs !== 0 ? '飛彈快用完，按「補彈」' : n > 1 && c.jam <= 0 ? '敵彈來襲，按「干擾」' : T && T.id !== V.mk.a && T.id !== V.mk.g ? '按「標記」，隊友會先打它' : '換目標，再標記下一個';
  }
  tag(e, on) { const V = this.view, m = e.id === V.mk.a || e.id === V.mk.g, km = (len(e) / 1000).toFixed(1); if (V.role === 'msl' || !on) return null; return `<b>${e.F.n}</b> ${km} km<br>${V.role === 'gun' ? on === 2 ? len(e) > 1100 ? '太遠' : V.lk < 1 ? '沒瞄準' : V.ag && !V.hot ? '射擊中' : '可以開砲' : '' : m ? '已標記' : V.kind === 'fleet' ? e.F.msl ? '標記給方陣砲' : '標記給飛彈手' : V.kind !== 'air' ? '標記給隊友' : e.F.msl || e.k === 'drone' ? '標記給快砲手' : '標記給飛彈手'}`; }
  // 主線的房主撤出：結束這一場；其他人撤出：離開房間
  quit() { if (this.pl && this.view && this.str && this.net?.ok) { const V = this.view, p = this.pl; this.pl = this.m = null; this.view = null; this.leave(); return p.c.done(null); } if (this.pl && this.view && this.net?.ok) return this.net.send('quit'); if (this.pl && this.view) return this.shut('連線中斷'); this.o.stop(); this.leave(); this.show(); }
  end(r) {
    this.done = this.vg; const V = this.view, p = this.pl; this.last = this.str ? { str: 1, win: r.win, k: r.k, mk: r.mk, c: this.vc } : V instanceof FieldView ? { tank: 1, left: V.team && V.left, win: r.win, k: V.players.local.k, kills: V.kills, why: V.over?.why } : { ...r, st: { ...V.st }, kn: V.kind, w: V.w }; this.view = null;
    if (p) { const back = V.tale?.() || {}, m = this.end0; this.pl = this.m = null; if (m) { this.end0 = ''; this.leave(); } return p.c.done({ ...r, ...back }); } if (this.str && !p && r.win && this.host) this.keep(nextTown(this.vc)); if (!this.begin()) this.show();
  }
  /* ---------- 畫面 ---------- */
  note() { const n = this.e.querySelector('.xn'); if (n) n.textContent = this.msg; }
  // 三方戰略的座位
  thrones() { const R = this.R; return `<div class="xs x3">${T3.map(r => { const s = R.seats[r], me = s === this.id, S = SIDE3[r]; return `<button data-a="seat" data-v="${r}" class="${campOf(r)} ${me ? 'me' : s ? 'on' : ''}"${s || R.st === 'play' ? ' disabled' : ''}><i style="background-image:url(${S.im})"></i><b>${S.n}</b><span>${S.job}</span><em>${me ? '你' : s ? '朋友' : '電腦，點這裡換過來'}</em></button>`; }).join('')}</div>`; }
  // 戰車對戰的座位：藍軍、紅軍各三個
  posts() { const R = this.R; return `<div class="xt x4${R.map === 'west' ? '' : ' x5'}">${Object.entries(JP[R.map]).map(([f, L]) => `<section class="${f}"><h3>${TEAM[f][0]}<small>${TEAM[f][1]}</small></h3><div>${L.map(([n, t, im], i) => { const r = (f === 'RED' ? 'r' : 'b') + (i + 1), s = R.seats[r], me = s === this.id; return `<button data-a="seat" data-v="${r}" class="${me ? 'me' : s ? 'on' : ''}"${s || R.st === 'play' ? ' disabled' : ''}><i style="background-image:url(img/u_${im}.webp)"></i><span><b>${POSTN[POSTS[i]]}</b><small>${n}</small><small>${t}</small></span><em>${me ? '你' : s ? '朋友' : '電腦'}</em></button>`; }).join('')}</div></section>`).join('')}</div>`; }
  teams() { const R = this.R; return `<div class="xt">${Object.entries(this.air ? AIRT : TEAM).map(([f, [n, t, im]]) => `<section class="${f}"><i style="background-image:url(${im})"></i><h3>${n}<small>${t}</small></h3><div>${T6.filter(r => sideOf(r) === f).map(r => { const s = R.seats[r], me = s === this.id; return `<button data-a="seat" data-v="${r}" aria-label="${this.nm(r)}${this.air ? ' ' + JN[JETS[f][r[1] - 1]] : ''}" class="${me ? 'me' : s ? 'on' : ''}"${s || R.st === 'play' ? ' disabled' : ''}><b>${me ? '你' : s ? '朋友' : '電腦'}</b>${this.air ? `<small>${JN[JETS[f][r[1] - 1]]}</small>` : s ? '' : '<small>點這裡加入</small>'}</button>`; }).join('')}</div></section>`).join('')}</div>`; }
  // 巷戰：三名士兵，其他三名由電腦
  squad() { const R = this.R; return `<div class="xs sq">${SK.map(r => { const s = R.seats[r], me = s === this.id; return `<button data-a="seat" data-v="${r}" class="${me ? 'me' : s ? 'on' : ''}"${s || R.st === 'play' ? ' disabled' : ''}><i style="background-image:url(${CITY[R.city].img})"></i><b>${this.nm(r)}</b><em>${me ? '你' : s ? '朋友' : '電腦'}</em></button>`; }).join('')}</div>`; }
  draw() {
    if (this.e.hidden) return; const R = this.R, H = this.host, top = t => `<header><button data-a="back">返回</button><h2>${t}</h2></header>`; let h;
    if (!this.room) h = `${top(NAME)}<div class="xh"><p>三個人一起守陣地、守軍艦、打巷戰，或分兩邊對打：戰車、戰機、海陸空、三方戰略。<br>不用註冊，空位由電腦補上。</p><button class="go" data-a="open">開房間</button><form><label for="cocode">朋友給的房號</label><div><input id="cocode" inputmode="numeric" pattern="[0-9]*" maxlength="5" autocomplete="off" placeholder="5 個數字"><button data-a="join" type="button">加入</button></div></form><p class="xn" role="status"></p>${this.web ? '<a href="https://strait.9taiwan.com" target="_blank" rel="noopener">到網站玩多人連線</a>' : ''}</div>`;
    else if (!R) h = `${top(NAME)}<div class="xh"><h3>${this.making ? '正在開房間' : `加入房間 ${this.room}`}</h3><div class="xb"><i><u></u></i><b>0%</b><span>正在連線</span></div></div>`;
    else {
      const pick = (a, O, v) => `<div class="xp" role="group">${Object.entries(O).map(([k, n]) => `<button data-a="${a}" data-v="${k}" aria-pressed="${k === v}"${H && !((a === 'bt' || a === 'map') && this.count > (a === 'map' ? seatsOf('all', k) : seatsOf(k, R.map)).length) ? '' : ' disabled'}>${n.n || n}</button>`).join('')}</div>`, L = this.last, n = this.count, W3 = this.war3, TK = this.tank || W3, two = TK && ['BLUE', 'RED'].every(f => seatsOf(R.bt, R.map).some(r => sideOf(r) === f && R.seats[r]));
      const M = R.m, foe = M && coTotal(M, n), im = r => r === 'gun' && M && KIT[M.w].sea ? 'img/u_tuo.webp' : r === 'msl' && M ? `img/u_${PIC[M.w]}.webp` : ROLES[r].im, job = r => r === 'msl' && M ? `鎖定${UNIT[M.kind]}，發射${KIT[M.w].m || KIT[M.w].n}` : r === 'gun' && M && (KIT[M.w].sea || M.kind === 'fleet') ? `用${KIT[M.w].sea ? '方陣砲' : ' 35 快砲 '}打下來襲飛彈` : r === 'gun' && M && M.kind !== 'air' ? `把靠近的${UNIT[M.kind]}打下來` : ROLES[r].t, wait = R.story && !M; const cut = L?.st ? Math.max(0, L.st.msl + L.st.gun - L.kills) : 0; h = `<header><button data-a="back">返回</button><div class="xc"><span>房號</span><b>${this.room}</b><button data-a="share">邀請朋友</button></div></header><div class="xr">${L ? L.str ? `<p class="xl ${L.win ? 'w' : ''}">${CITY[L.c].n}${L.win ? '守住了' : '失守'}<br>${SK.map((q, i) => R.seats[q] || L.k[i] ? `${this.nm(q)} ${L.k[i]}` : '').filter(Boolean).join('，')}，電腦隊友 ${L.mk}</p>` : L.tank ? `<p class="xl ${L.win ? 'w' : ''}">${L.win ? '你這一方獲勝' : '對方獲勝'}　${L.why}<br>你${L.left ? '擊落' : '擊毀'} ${L.k}，${L.left ? `剩下藍軍 ${L.left.BLUE} 架，紅軍 ${L.left.RED} 架` : `藍軍擊毀 ${L.kills.BLUE}，紅軍擊毀 ${L.kills.RED}`}</p>` : `<p class="xl ${L.win ? 'w' : ''}">${L.win ? '守住了' : L.dead ? '陣地被毀' : L.kn === 'fleet' ? '登陸艦還在' : '敵機還在'}　${L.kn === 'fleet' ? '擊沉' : '擊落'} ${L.kills} ${un(L.kn)}${cut && !(R.story && L.leak !== undefined && L.kn !== 'air') ? `，攔下飛彈 ${cut} 枚` : ''}<br>飛彈手 ${L.st.msl}，${this.nm('gun', L.w)} ${L.st.gun}，指揮手支援 ${L.st.cmd} 次</p>` : ''}${R.st === 'play' ? '' : pill(wait ? H ? '回地圖選戰場' : '等房主選戰場' : H ? W3 ? '選一方，再按「開始」' : this.all4 ? '選一個崗位，再按「開始」' : TK ? '選藍軍或紅軍，再按「開始」' : this.str ? '邀朋友進來，再按「開始」' : '點想坐的位子，再按「開始」' : W3 ? '選一方，等房主開始' : this.all4 ? '選一個崗位，等房主開始' : TK ? '選藍軍或紅軍，等房主開始' : this.str ? '你們同一隊，等房主開始' : '點想坐的位子，等房主開始')}${W3 ? this.thrones() : this.all4 ? this.posts() : TK ? this.teams() : this.str ? this.squad() : `<div class="xs">${RK.map(r => { const s = R.seats[r], me = s === this.id; return `<button data-a="seat" data-v="${r}" class="${me ? 'me' : s ? 'on' : ''}"${s || R.st === 'play' ? ' disabled' : ''}><i style="background-image:url(${im(r)})"></i><b>${this.nm(r)}</b><span>${job(r)}</span><em>${me ? '你' : s ? '隊友' : '電腦，點這裡換過來'}</em></button>`; }).join('')}</div>`}${H && !R.story && !TK && n <= 3 ? '<button class="xk" data-a="main"><b>一起打主線</b><small>朋友留在房間，每場一起上</small></button>' : ''}<div class="xq${TK ? ' tk' : ''}${this.str ? ' st' : ''}">${R.story ? '' : pick('bt', BATTLE, R.bt)}${this.all4 ? pick('map', JMAP, R.map) : ''}${this.str ? `${R.story ? '' : pick('city', TOWN, R.city)}<div class="xm"><b>${L?.str && L.win && L.c !== R.city ? '下一個地方：' : ''}${CITY[R.city].n}</b><strong>敵兵 ${HC[R.lv][0]} 人</strong><span>打倒 ${HC[R.lv][1]} 人就守住，我方倒 ${HC[R.lv][2]} 人就失守</span></div>` : R.story || M ? M ? `<div class="xm"><b>${M.where || '主線戰場'}</b><strong>${UNIT[M.kind]} ${foe} ${un(M.kind)}</strong><span>${M.kind === 'fleet' ? n > 1 ? `${n} 人上場，護衛艦多 ${n - 1} 艘` : '每多一人，護衛艦多 1 艘' : n > 1 ? `${n} 人上場，敵人多 ${(n - 1) * 3} 架` : '每多一人，敵人多 3 架'}</span></div>` : '<div class="xm"><b>主線進行中</b><span>房主在地圖上選下一個戰場</span></div>' : TK ? '' : pick('site', PLACE, R.site)}${two ? '<p class="xf">兩方都有真人，公平對戰，不分難度</p>' : lever(R.lv, { h: 1, off: !H })}</div><p class="xn" role="status"></p>${H && this.pl ? '<button class="xz" data-a="close">關閉房間，自己打</button>' : ''}${H ? `<button class="go" data-a="go"${this.net.ok ? '' : ' disabled'}>${this.net.ok ? `開始　${n} 人` : '重新連線中'}</button>` : `<p class="xw">${this.net.ok ? R.st === 'play' ? '這一場還在打，結束後一起開下一場' : wait ? '等房主選下一場' : '等房主按開始' : '重新連線中'}</p>`}</div>`;
    }
    const c = $('cocode'), v = c?.value, foc = document.activeElement === c && c; if (this.e.innerHTML !== h) { this.e.innerHTML = h; this.bar(); if (v && $('cocode')) { $('cocode').value = v; if (foc) $('cocode').focus(); } } this.note();
  }
}
