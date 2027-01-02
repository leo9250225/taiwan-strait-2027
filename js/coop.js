// 多人連線：開房間、選位子、開打。戰況由遊戲伺服器計算（server/），網頁只送操作、照資料畫
import { endGo } from './endcard.js';
import { foe, own, atk, seeAs } from './side.js';
import { pill } from './guide.js';
import { Net, LocalNet } from './net.js';
import { versus, menVs, cards, seg } from './dock.js';
import { tankN } from './host.js';
import { CoopView, ROLES, RK, AID, coTotal, loadOf } from './coop-sim.js';
import { FieldView } from './field-net.js';
import { DECOY, KIT, LV, gunS, coGun, cjN } from './aa-sim.js';
import { JointView, POSTS, POSTN, LAND, NEED4 } from './joint.js';
import { StreetView, SK } from './street-co.js';
import { HC } from './street-sim.js';
import { CITY } from './street-map.js';
import { SKILL } from './skills.js';
import { turnOf } from './turns.js';
import { invite } from './invite.js';
import { TOWNS, isTown, nextTown, VER, PLACE, PLACES, LANDW, BATTLE, T6, T10, JMAP, PLANES, JETS, ROUNDS, TOP, FAR, MANY, grow, more, fieldCfg, storyTank, raidN, NATS, PLAYS, MAPS, blueOf, seatOk, hostOk, jetsOf, jetsFor, isVs, seatsOf, sideOf, can, mission as check } from './rules.js';
import { lever, bindLever, getLevel, setLevel } from './lever.js';
import { PIC, gunPic } from './aa.js';
import { T3, SIDE3, campOf } from './tri.js';
import { TriUI } from './triui.js';
import { LAY } from './sites.js';
const SITE = /(^|\.)9taiwan\.com$/.test(location.hostname), ON = SITE ? 4 : 1, $ = i => document.getElementById(i), UNIT = { air: '敵機', drone: '無人機', heli: '直升機', fleet: '敵艦', bm: '東風-16' }, un = (k, cj) => k === 'fleet' ? '艘' : k === 'bm' || cj ? '枚' : '架', CAR = ['一', '二', '三'], NAME = '多人連線';
const town = m => m && isTown(m.city) ? { city: m.city, jav: m.jav ? 1 : 0 } : null, mission = m => m?.city ? town(m) : check(m, (k, n) => Object.hasOwn(LAY, k) && (n === undefined || !!LAY[k].mini && Object.hasOwn(LAY[k].mini, n)));
const TEAM = { BLUE: ['藍軍', '守住海灘', 'u_m1a2t'], RED: ['紅軍', '掩護登陸', 'u_t99a'] }, AIRT = { BLUE: ['藍軍', '', 'u_f16v'], RED: ['紅軍', '', 'u_j16'] };
// 八種玩法的圖和一句話，順序就是畫面上的順序
// 別人傳來的資料：只留數字、布林和乾淨的文字
const clean = (v, d = 0) => d > 9 ? null : typeof v === 'string' ? v.slice(0, 200).replace(/[<>&"'`\\]/g, '') : typeof v === 'number' ? Number.isFinite(v) ? Math.max(-1e9, Math.min(1e9, v)) : 0 : typeof v === 'boolean' || v === null ? v : Array.isArray(v) ? v.slice(0, 200).map(q => clean(q, d + 1)) : typeof v === 'object' ? Object.fromEntries(Object.entries(v).slice(0, 200).filter(([k]) => /^\w{1,24}$/.test(k) && !/^(__proto__|constructor|prototype)$/.test(k)).map(([k, q]) => [k, clean(q, d + 1)])) : null;
const PLAY = [['air', 'dogfight', '戰機對戰機'], ['land', 'u_tk3', '飛彈打敵機'], ['sea', 'u_burke', '軍艦打敵機'], ['ship', 'u_tuo', '飛彈打敵艦'], ['tank', 'u_m1a2t', '灘頭擋登陸'], ['street', 'ty_br', '一條街一條街守'], ['all', 'bg_landing', '三種武器一起守'], ['tri', 'bg_kinma', '台灣、美國、紅軍']];
// 巷戰的城市照地區分；還沒做好的列出來，變灰不能選
const REGT = { c: ['中部'], s: ['南部'], o: ['離島'] }, REGS = { TW: { n: ['北部', ['tyst', 'typz', 'tyap', 'raohe', 'dadao'], ['台北車站', '台北港', '淡水', '板橋']], ...REGT }, CN: { n: ['北部', ['cn_tyst', 'cn_typz', 'cn_tyap', 'cn_raohe', 'cn_dadao'], ['台北車站', '台北港', '淡水', '板橋']], ...REGT }, US: { n: ['沖繩', ['nahast', 'nahalane'], []], j: ['日本本土'] } }, CIM = { typz: 'ty_hos', tyst: 'ty_br', tyap: 'ap_dep', raohe: 'rhg', dadao: 'dd_gate' };
// 其他玩法的地點：圖、放大倍率和位置（同一張地圖切不同的地方）
const SPOT = { taoyuan: ['ap_dep'], penghu: ['bg_penghu'], taichung: ['map_tw', 4.2, '53% 44%'], kaohsiung: ['map_tw', 4.2, '49% 78%'], west: ['bg_landing'], hl: ['map_us', 5.4, '30% 90%'], oki: ['nh_air'], naha: ['nh_air'], kadena: ['kd_run'], kview: ['kd_view'], kcoast: ['kd_coast'], iwakuni: ['sp_iwa'], osan: ['sp_osan'], cnbeach: ['sp_cnbeach'], cnair: ['sp_cnair'], cnport: ['sp_cnport'] }, ONE = { sea: ['台灣海峽', 'bg_penghu'], ship: ['台灣海峽', 'bg_penghu'], tank: ['西部海岸', 'bg_landing'], air: ['台灣海峽', 'dogfight'], tri: ['台灣、沖繩', 'map_us'] };
const big = (at, im, n, d, c = '', no = 0) => `<button class="big ${c}" ${at}${no ? ' disabled' : ''}><img src="img/${im}.webp" alt="" class="${/^[ujs]_/.test(im) ? 'ct' : ''}" draggable="false"><b>${n}</b><small>${d}</small></button>`;
// 有些玩法，換一方就換戰場
const ONEN = { US: { tank: ['沖繩海岸', 'nh_air'] }, CN: { ship: ['花蓮外海', 'map_us'] } };
// 海陸空聯合作戰的崗位：載具、任務、圖
const RSEA = [['殲-15T', '打敵機，搶制空', 'j15t'], ['052D', '護送登陸艦', 's052'], ['055', '打飛機、攔飛彈', 's055'], ['05 兩棲車、99A', '搶下灘頭', 't99a'], ['093 核潛艦', '躲在水下打軍艦', 'sub093']];
const JP = {
  west: { BLUE: [['F-16V', '打敵機，搶制空', 'f16v'], ['沱江級', '擊沉登陸艦', 'tuo'], ['天弓三型', '打飛機、攔飛彈', 'tk3'], ['M1A2T', '守住灘頭', 'm1a2t']], RED: [['殲-16', '打敵機，搶制空', 'j16'], ['052D', '護送登陸艦', 's052'], ['紅旗-9B', '打飛機、攔飛彈', 'hq9b'], ['05 兩棲車、99A', '搶下灘頭', 't99a']] },
  hl: { BLUE: [['台灣 F-16V', '打敵機，搶制空', 'f16v'], ['美國 伯克級', '擊沉登陸艦', 'burke'], ['台灣 天弓三型', '打飛機、攔飛彈', 'tk3'], ['台灣 M1A2T', '守住灘頭', 'm1a2t'], ['美國 維吉尼亞級', '從水下打登陸艦', 'ssn774']], RED: RSEA },
  oki: { BLUE: [['日本 F-15J', '打敵機，搶制空', 'f15j'], ['日本 摩耶級', '擊沉登陸艦', 'maya'], ['日本 愛國者', '打飛機、攔飛彈', 'pac3'], ['日本 10 式', '守住灘頭', 'type10'], ['美國 維吉尼亞級', '從水下打登陸艦', 'ssn774']], RED: RSEA }
};
// 選美國時，美軍的崗位
const JPU = { hl: { 0: ['美國 F/A-18E', '打敵機，搶制空', 'fa18e'] }, oki: { 0: ['美國 F-15EX', '打敵機，搶制空', 'f15ex'], 1: ['美國 伯克級', '擊沉登陸艦', 'burke'], 2: ['美國 愛國者', '打飛機、攔飛彈', 'pac3u'] } }, jpOf = R => { const P = JP[R.map], U = blueOf(R) === 'US' && JPU[R.map]; return U ? { ...P, BLUE: P.BLUE.map((q, i) => U[i] || q) } : P; };
// 你選的是哪一方；那一方還沒有的玩法變灰，寫出原因
const PLIM = { US: { ship: 'us_burke', land: 'u_pac3', street: 'nh_st' }, TW: { sea: 'u_tuo' }, CN: { tank: 'u_t99a', land: 'u_hq9b', sea: 'u_s055', ship: 'u_lng' } }, NN = { TW: '台灣', US: '美國', CN: '紅軍' }, NOPE = { US: '美軍版製作中', CN: '紅軍版製作中' };
const JN = { fa18e: 'F/A-18E', f35c: 'F-35C', f15ex: 'F-15EX', f16v: 'F-16V', idf: 'IDF 經國號', m2000: '幻象 2000', j16: '殲-16', j15t: '殲-15T', j20: '殲-20' };
const len = e => Math.hypot(e.x, e.y, e.z);
export class Coop {
  // o：play(設定)、stop()、back() 回大廳、snd、touch
  constructor(o) {
    this.o = o; this.pg = 'list'; this.pf = { ch: 1 }; this.tri = new TriUI(this); let id = ''; try { id = sessionStorage.getItem('fs_cid') || ''; } catch { } if (!/^[a-z0-9]{8}$/.test(id)) { id = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => 'abcdefghijklmnopqrstuvwxyz012345'[b & 31]).join(''); try { sessionStorage.setItem('fs_cid', id); } catch { } } this.id = id;
    const e = this.e = document.createElement('section'); e.id = 'coop'; e.hidden = true; e.setAttribute('aria-label', NAME); document.body.append(e);
    e.onclick = q => { const b = q.target.closest('button'); if (b && !b.disabled) this.click(b.dataset.a, b.dataset.v); }; bindLever(e, k => { if (!this.host || this.R.st !== 'lobby') return; setLevel(k); this.net.send('set', { a: 'lv', v: k }); this.o.snd.tone({ easy: 420, mid: 560, hard: 760 }[k], .07, .07); }, 1); e.onsubmit = q => { q.preventDefault(); this.click('join'); }; e.addEventListener('keydown', q => q.stopPropagation());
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
  story(c, cap, back) { const m = mission(c.street ? { city: c.city, jav: c.jav } : c.tank ? { ...c.tank, k: 'tank' } : c.aa); if (!m) return; const keep = this.host && this.R.st === 'lobby' && (this.R.story || !this.tank) && !this.war3; if (!keep) this.leave(); this.pl = { c, cap, back }; this.m = m; if (keep) { this.last = null; this.net.send('mi', { m, st: 1 }); this.show(); } else { this.show(); this.open(); } }
  // 返回主線，房間留著，朋友在房間裡等
  off() { const p = this.pl; this.pl = this.m = null; this.e.hidden = true; if (this.host) this.net.send('mi', { m: null, st: 1 }); else this.leave(); if (p?.back) this.o.solo(p.c, p.cap); }
  // 首頁的「選玩法」：先到自己打
  modes() { this.pg = 'list'; this.last = null; this.e.hidden = false; this.solo(); }
  solo() { this.loc = 1; this.R = null; this.msg = ''; this.making = 1; this.room = '自己打'; this.net?.close(); this.t0 = Date.now(); this.bad = 0; this.net = new LocalNet(this.id, m => this.recv(m), () => this.hi(), () => this.o.held()); }
  // 打完或離開後回到同一種玩法的頁面
  again() { this.e.hidden = false; this.pg = 'mode'; this.solo(); }
  show(msg = '') { this.msg = msg; this.e.hidden = false; this.draw(); }
  click(a, v) {
    this.o.snd.tone(620, .05, .05); if (a === 'back' && this.pl) return this.off(); if (a === 'close' && this.pl) { const p = this.pl; this.leave(); this.pl = p; return this.off(); } if (a === 'back') { if (this.R && this.pg === 'mode' && this.host && !this.R.story) { this.pg = 'list'; this.last = null; return this.draw(); } const me = this.host || this.loc; if (this.room) { this.leave(); if (me) this.e.hidden = true; else this.show(); } else this.e.hidden = true; return; }
    if (a === 'sw') { if (v === (this.loc ? 'me' : 'co')) return; this.leave(); this.last = null; return v === 'me' ? this.solo() : this.open(); } if (a === 'prac') { this.leave(); this.e.hidden = true; return this.o.prac(); } if (a === 'rg') { this.rg = v; const k = (REGS[this.R?.nat] || REGS.TW)[v][1][0]; this.last = null; this.net.send('set', { a: 'city', v: k }); return this.keep(k); } if (a === 'ch' || a === 'rd') { this.last = null; return this.net.send('set', { a, v: +v }); } if (a === 'open') this.open(); if (a === 'join') { const c = $('cocode').value.replace(/\D/g, ''); if (c.length === 5) this.join(c); else { this.msg = '房號是 5 個數字'; this.note(); } }
    if (a === 'share') this.share(); if (a === 'seat') this.net.send('tk', { r: v }); if (a === 'jet') this.net.send('jet', { v }); if (a === 'bt' && this.host) { this.pg = 'mode'; this.rg = ''; } if (this.host && (a === 'site' || a === 'bt' || a === 'map' || a === 'city')) { this.last = null; this.net.send('set', { a, v }); } if (a === 'city' && this.host) this.keep(v); if (a === 'main' && this.host) { this.last = null; this.net.send('mi', { m: null, st: 1 }); this.e.hidden = true; this.o.main(); } if (a === 'go' && this.host) this.loc && this.str ? this.alone() : this.net.send('go', this.str ? { sh: turnOf(this.R.city) } : {});
  }
  // 自己打巷戰：用主線同一套單人規則，隊友由電腦操作
  alone() {
    const R = this.R, up = grow(R), rd = R.rd, c = { city: R.city, lv: R.lv, n: 15 + up.rd * MANY, jav: +(R.city === 'dadao') }; this.e.hidden = true;
    this.o.play({ ...c, street: 1, pick: 1 + R.ch, where: CITY[c.city].n, h: 12, done: r => { if (!this.R) return; this.e.hidden = false; if (getLevel() !== c.lv) this.net.send('set', { a: 'lv', v: getLevel() }); if (r) { this.last = { str: 1, win: r.win, k: [r.kills - (r.mk || 0)], mk: r.mk || 0, c: c.city, rd }; if (r.win && R.ch === 2) this.best(rd + 1); if (r.win) { const k = nextTown(c.city); this.rg = ''; this.keep(k); this.net.send('set', { a: 'city', v: k }); if (R.ch) this.net.send('set', { a: 'rd', v: R.ch === 2 ? Math.min(rd + 1, FAR - 1) : (rd + 1) % ROUNDS }); } } this.draw(); } });
  }
  // 記住下一個要守的地方，下次開房間從那裡開始
  keep(k) { try { localStorage.setItem('fs_town', k); } catch { } }
  get town() { try { const k = localStorage.getItem('fs_town'); return isTown(k) ? k : ''; } catch { return ''; } }
  // 邀請卡片：房號加一張可以點的卡片，畫面上不出現網址
  share() { this.iv = invite(this.e, this.room, !this.R || this.pg === 'list' && !this.R.story ? 'any' : this.R.story ? 'main' : this.R.bt, this.o.snd); }
  /* ---------- 房間 ---------- */
  connect(room) { this.net?.close(); this.room = room; this.t0 = Date.now(); this.pc = 0; this.bad = 0; this.net = new Net(room, this.id, m => this.recv(m), s => { if (s === 'off') this.bad++; if (s === 'on') { this.bad = 0; this.t0 = Date.now(); this.hi(); } this.draw(); }); }
  hi() { this.net?.send('hi', { v: VER, mk: this.making ? 1 : 0, lv: getLevel() }); }
  // 開房間：房號被別人用了就換一個
  open(n = 0) { this.loc = 0; this.R = null; this.msg = ''; this.making = n + 1; this.connect(String(10000 + crypto.getRandomValues(new Uint32Array(1))[0] % 90000)); this.draw(); }
  // 進度：連上之前最多走到 70%，連上之後往 98% 走
  bar() { const e = this.e.querySelector('.xb'); if (!e || this.R || !this.net) return; const ok = this.net.ok, t = Date.now() - this.t0; this.pc = Math.max(this.pc || 0, ok ? 70 + 28 * (1 - Math.exp(-t / 500)) : 70 * (1 - Math.exp(-t / 2200))); const n = Math.round(this.pc); e.firstElementChild.firstElementChild.style.width = n + '%'; e.querySelector('b').textContent = n + '%'; e.querySelector('span').textContent = ok ? this.making ? '正在準備房間' : '正在進房間' : '正在連線'; }
  lost() { if (this.loc) return; this.web = !SITE; this.fail(SITE ? '連不上遊戲伺服器，請檢查網路' : '這個頁面不能連線'); }
  join(room) { this.loc = 0; this.pg = 'mode'; this.R = null; this.msg = ''; this.making = 0; this.connect(room); this.draw(); }
  fail(msg) { const p = this.pl; this.leave(); this.pl = p; this.show(msg); }
  leave() { this.loc = 0; this.tri.close(); this.net?.send('by'); this.net?.close(); this.mp = null; this.mpS = ''; this.mapIn(); this.net = this.R = null; this.room = ''; this.making = 0; this.view = null; this.pl = this.m = null; }
  recv(m) {
    if (m.k === 'used' && this.making) return this.making < 5 ? this.open(this.making) : this.fail('請再試一次'); if (m.k === 'full') return this.shut('房間滿了'); if (m.k === 'old') return this.shut('版本不同，請重新整理網頁'); if (m.k === 'idle') return this.shut('太久沒開打，房間已關閉'); if (m.k === 'dup') return this.shut('已在另一個分頁進入這個房間');
    // 離開太久房間被收掉：房主用同一個房號重開，其他人回到入口
    if (m.k === 'none') { if (this.host && !this.view) { this.R = null; this.making = 1; return this.hi(); } return this.shut(this.R ? '房間已關閉' : '找不到這個房間，請確認房號'); }
    if (m.k === 'rm' && m.R) { const r = m.R, had = this.R, bt = Object.hasOwn(BATTLE, r.bt) ? r.bt : 'land', map = Object.hasOwn(JMAP, r.map) ? r.map : 'west', S = r.seats || {}; if (!LV[r.lv] || !PLACE[r.site]) return; this.R = { host: r.host, seats: Object.fromEntries(seatsOf(bt, map).map(k => [k, typeof S[k] === 'string' ? S[k] : ''])), lv: r.lv, ch: [0, 1, 2].includes(r.ch) ? r.ch : 0, rd: Math.min(r.ch === 2 ? FAR - 1 : ROUNDS - 1, Math.max(0, +r.rd || 0)), site: r.site, st: r.st === 'play' ? 'play' : 'lobby', m: mission(r.m), bt, map, nat: NATS.includes(r.nat) ? r.nat : 'TW', city: isTown(r.city) ? r.city : 'raohe', story: r.story ? 1 : 0, jets: Object.fromEntries(T6.map(k => [k, String(r.jets?.[k] || '').slice(0, 6)])), sd: r.sd === 'RED' || r.sd === 'BLUE' ? r.sd : '', gid: +r.gid || 0, n: +r.n || 1, sh: Math.min(9999, Math.max(0, r.sh | 0)) }; this.making = 0; if (!had && this.m && this.host) this.net.send('mi', { m: this.m, st: 1 }); else if (!had && this.host && r.st !== 'play') { const f = this.pf, set = (a, v) => v !== undefined && v !== '' && this.net.send('set', { a, v }); if (!this.m) set('nat', this.o.side?.()); if (f.bt) set('bt', f.bt); set('map', f.map); set('ch', f.ch); set('rd', f.rd); set('site', f.site); set('city', this.town); } else if (this.host && !r.story) { const { bt, map, ch, rd, site } = this.R; this.pf = { bt, map, ch, rd, site }; } if (had && had.host !== this.id && this.host) this.msg = '房主離開了，現在由你當房主'; if (this.late) endGo(); return this.begin() || this.draw(); }
    if (m.k === 'tr' && this.war3) return this.tri.take(m.d); if (m.k === 'mp' && !this.host && NATS.includes(m.c) && typeof m.s === 'string') { this.mp = m; return this.draw(); } if (m.k === 'off' && this.view) { this.toast = `${this.nm(m.r)}離線，電腦接手`; const fv = this.tank || this.war3 || this.str; if (fv) this.o.tip?.(this.toast); this.toast = fv ? '' : this.toast; } if (m.k === 's' && this.view && m.g === this.vg) this.view.take(m.d);
  }
  /* ---------- 朋友看房主的地圖 ---------- */
  get wait() { return !!this.R?.story && !this.R.m && this.R.st === 'lobby'; }
  // 房主：地圖有變就送出去，最多 1 秒多一次
  mapOut() { if (this.host && this.R?.story && this.R.m && this.R.st === 'lobby' && !this.pl && !this.view && this.o.map?.()) return this.net.send('mi', { m: null, st: 1 }); if (!this.host || !this.wait || this.count < 2 || this.mpT) return; const q = this.o.map?.(); if (!q) return; const s = JSON.stringify(q[1]); if (s === this.mpS || s.length > 14e3) return; this.mpS = s; this.net.send('mp', { c: q[0], s }); this.mpT = setTimeout(() => { this.mpT = 0; this.mapOut(); }, 1200); }
  // 朋友：畫出來。資料是別人傳來的，文字裡的符號全部拿掉才用
  mapIn() { const on = !this.host && this.wait && this.mp && !this.e.hidden; if (!on) { if (this.mpOn) { this.mpOn = 0; delete this.e.dataset.mp; this.o.watch?.(''); } return; } this.e.dataset.mp = 1; requestAnimationFrame(() => this.mpOn && this.o.mapFit?.()); if (this.mpOn === this.mp) return; this.mpOn = this.mp; try { this.o.watch?.(this.mp.c, clean(JSON.parse(this.mp.s))); } catch { this.mp = null; this.mapIn(); } }
  sheetH() { return this.e.dataset.mp && innerHeight > innerWidth ? this.e.offsetHeight : 0; }
  // 房主的戰報：最近兩件事
  news() { let s; try { s = clean(JSON.parse(this.mp.s)); } catch { return ''; } return (s.log || []).slice(-2).map(l => `<p class="${l.win ? 'ok' : 'no'}">${l.t || ''}</p>`).join(''); }
  // 房間沒了：主線的房主要把這一場收尾，其他人回入口
  shut(msg) { const V = this.view; if (V && this.str) { const p = this.pl; if (p) { this.view = null; this.leave(); this.o.stop(1); return p.c.done(null); } this.o.stop(); return this.fail(msg); } if (V && this.pl) { if (V.over) { this.net.close(); this.end0 = msg; return; } V.over = this.tank ? { winner: this.R.sd === 'RED' ? 'BLUE' : 'RED', why: '連線中斷' } : { why: 'quit', win: false }; V.ev.push(this.tank ? { e: 'over' } : { t: 'over' }); this.net.close(); this.end0 = msg; return; } if (V) this.o.stop(); this.fail(msg); }
  beat() { if (!this.net || this.R) return; if (!this.net.ok && this.bad > ON || Date.now() - this.t0 > 12e3) this.lost(); }
  /* ---------- 開打 ---------- */
  begin() { const R = this.R; if (this.war3 && R.st === 'play' && this.role) { this.last = null; this.e.hidden = true; this.tri.open(); return true; } if (R.st !== 'play' || !this.role || this.view || this.done === R.gid) return false; this.fight(); return true; }
  fight() {
    this.w0 = this.R.rd;
    const R = this.R, role = this.vr = this.role; this.vg = R.gid; this.w1 = this.wt = 0; this.lw = ''; this.e.hidden = true; this.say = '';
    const up = this.up = grow(R); if (this.tank) { const side = sideOf(role); const air = this.air, ST = seatsOf(R.bt, R.map), lv = ST.some(r => r[0] === 'b' && R.seats[r]) && ST.some(r => r[0] === 'r' && R.seats[r]) ? 'mid' : R.lv; const T = this.pt = R.story && R.m?.k === 'tank' && R.m; this.view = new (this.all4 ? JointView : FieldView)(T ? storyTank(T, R.lv, { n: this.cn = R.n, q: 1 }) : fieldCfg(R.bt, lv, null, R.map, up), this.id, side, (k, d) => this.net?.send(k, d)); return this.o.play({ where: T ? T.where || '灘頭' : air ? '台灣海峽' : this.all4 && R.map !== 'west' ? JMAP[R.map] : this.one[0], ...(T && T.site && { site: T.site, mini: T.mini, shut: T.shut }), ...(air && { dog: [up.jets.BLUE[0], up.jets.RED[0]] }), co: this, side, view: this.view, done: win => win === null ? this.quit() : this.end({ win }) }, !!this.pl); }
    if (this.str) { this.vc = R.city; const c = { city: R.city, lv: R.lv, n: 15 + up.rd * MANY, jav: R.m ? R.m.jav : +(R.city === 'dadao'), sh: R.sh, w3: 1 }; this.view = new StreetView({ ...c, seats: SK.filter(r => R.seats[r]) }, role, (k, d) => this.net?.send(k, d)); return this.o.play({ ...c, street: 1, where: CITY[R.city].n, co: this, view: this.view, map: this.pl ? 1 : 0, h: this.pl?.c.h, done: r => { if (!r) return this.quit(); this.end(r); } }, !!this.pl); }
    const V = this.view = new CoopView({ lv: R.lv, n: R.n, m: more(R.m, up.rd), rd: up.rd, w: LANDW[R.nat] }, role); V.old = 9; this.o.play({ ...(more(R.m, up.rd) || { w: LANDW[R.nat], kind: 'air', site: R.site, where: PLACE[R.site] }), co: this, done: r => this.end(r) }, !!this.pl);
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
  // 這個位子現在是電腦在操作。彈道飛彈那一段沒有快砲手
  ai(r) { return !this.bm && !this.R?.seats[r]; }
  get bm() { return (this.view ? this.view.kind : this.R?.m?.kind) === 'bm'; }
  // 操作方式：彈道飛彈那一段每個位子都是飛彈手
  get ur() { return this.bm ? 'msl' : this.vr; }
  act(a, i) { const V = this.view, v = a === 'cm' ? V.role === 'cmd' ? '' : V.cmWhy() || 'ok' : a === 'sk' ? V.mr !== 'msl' ? '' : V.xc > 0 ? 'cool' : V.KS?.k === 'salvo' && V.ammo < 1 ? 'empty' : V.KS?.k === 'salvo' && V.lk < 1 ? 'lock' : 'ok' : V.mr === 'msl' && a === 'fire' ? V.ammo < 1 ? 'empty' : V.cd > 0 ? 'reload' : !V.U(i) ? 'none' : V.lk < 1 ? len(V.U(i)) > V.range(V.U(i)) ? 'far' : 'lock' : 'ok' : AID[a] && V.ac[a] > 0 ? 'cd' : a === 'fix' && V.hp >= 100 ? 'full' : a === 'sup' && V.rs === 0 ? 'dry' : a === 'mark' && !V.U(i) ? 'none' : 'ok'; if (v === 'ok') { this.net.send('do', { a, i }); if (a === 'fire') V.cd = V.K.cd; if (a === 'sk') V.xc = V.KS.cd; if (a === 'cm') { V.dc--; V.dcd = DECOY.cd; } if (AID[a]) V.ac[a] = AID[a].cd; } return v; }
  who(r) { const s = this.R?.seats[r]; return s === this.id ? '你' : s ? '隊友' : this.bm && !this.view?.in3?.[r] ? '沒人' : '電腦'; }
  // 在軍艦上，快砲手操作的是方陣砲
  get at() { return (this.view?.m || this.R?.m)?.site; }
  nm(r, w = this.view?.w || this.R?.m?.w || this.R && LANDW[this.R.nat]) { return this.bm && RK.includes(r) ? `${CAR[RK.indexOf(r)]}號發射車` : this.str && SK.includes(r) ? `${r[1]} 號士兵` : T3.includes(r) ? SIDE3[r].n : this.all4 && T10.includes(r) ? `${TEAM[sideOf(r)][0]}${POSTN[POSTS[r[1] - 1]]}` : T6.includes(r) ? `${TEAM[sideOf(r)][0]} ${r[1]} 號` : r === 'gun' && KIT[w] && (KIT[w].sea || coGun(w, this.at) !== '35 快砲') ? gunS({ gunN: coGun(w, this.at) }) + '手' : ROLES[r]?.n || ''; }
  chips() { return RK.filter(r => !this.bm || this.who(r) !== '沒人').map(r => `<i class="${r === this.vr ? 'me' : ''}">${this.nm(r)} <b>${this.who(r)}</b></i>`).join(''); }
  hint() {
    const V = this.view, T = V.U(V.tgt); if (this.toast) { const t = this.toast; this.toast = ''; return t; } if (V.last === undefined) return '等隊友載入'; if (!this.net?.ok) return '連線中斷，正在重連'; if (V.old > 1.5) return '等伺服器回應';
    if (V.mr === 'msl') return null; if (V.role === 'gun') return V.hot ? '過熱，放開等它降溫' : V.ag ? '' : V.kind === 'fleet' && !T ? '等來襲飛彈靠近' : T && len(T) < 1100 ? `按住 ${this.aa.K.gunN}` : '等它再近一點';
    const c = V.ac, n = V.inb.length; return V.hp < 70 && c.fix <= 0 ? '按「搶修」' : V.ammo < 4 && c.sup <= 0 && V.rs !== 0 ? '飛彈快用完，按「補彈」' : n > 1 && c.jam <= 0 ? '敵彈來襲，按「干擾」' : T && T.id !== V.mk.a && T.id !== V.mk.g ? '按「標記」，隊友會先打它' : '換目標，再標記下一個';
  }
  tag(e, on) { const V = this.view, m = e.id === V.mk.a || e.id === V.mk.g, km = (len(e) / 1000).toFixed(1); if (V.mr === 'msl' || !on) return null; return `<b>${e.F.n}</b> ${km} km<br>${V.role === 'gun' ? on === 2 ? len(e) > 1100 ? '太遠' : V.lk < 1 ? '沒瞄準' : V.ag && !V.hot ? '射擊中' : '可以開砲' : '' : m ? '已標記' : V.kind === 'fleet' ? e.F.msl ? `標記給${gunS(V.K)}` : '標記給飛彈手' : V.kind !== 'air' ? '標記給隊友' : e.F.msl || e.k === 'drone' ? '標記給快砲手' : '標記給飛彈手'}`; }
  // 主線的房主撤出：結束這一場；其他人撤出：離開房間
  quit() { if (this.pl && this.view && this.str && this.net?.ok) { const V = this.view, p = this.pl; this.pl = this.m = null; this.view = null; this.leave(); return p.c.done(null); } if (this.pl && this.view && this.net?.ok) return this.net.send('quit'); if (this.pl && this.view) return this.shut('連線中斷'); const me = this.loc; this.o.stop(); this.leave(); if (me) this.again(); else this.show(); }
  // 結束卡上的成績：你和其他位子各打下多少
  score(V) {
    if (V.two) return RK.filter(r => V.in3[r]).map(r => [`${CAR[RK.indexOf(r)]}號發射車${r === V.role ? '（你）' : ''}`, V.st[r]]); if (V.st && V.role) return RK.filter(r => r !== 'cmd').map(r => [`${this.nm(r)}${r === V.role ? '（你）' : ''}`, V.st[r]]).concat(V.role === 'cmd' ? [['你支援', `${V.st.cmd} 次`]] : []);
    if (V.players?.local) { const v = this.air ? '擊落' : '擊毀'; const A = V.left ? [['藍軍剩', `${V.left.BLUE} 架`], ['紅軍剩', `${V.left.RED} 架`]] : [['藍軍' + v, V.kills.BLUE], ['紅軍' + v, V.kills.RED]]; if (sideOf(V.role) === 'RED') A.reverse(); return [[`你${v}`, V.players.local.k], ...A.map(([t, n]) => [own(t), n])]; } return [];
  }
  // 房主已經開了下一場
  get late() { return !this.loc && this.R?.st === 'play' && this.R.gid !== this.vg; }
  end(r) {
    if (this.str && !this.pl && r.win && this.R?.ch === 2) this.best(this.w0 + 1);
    this.done = this.vg; const V = this.view, p = this.pl; this.last = this.str ? { str: 1, win: r.win, k: r.k, mk: r.mk, c: this.vc } : V instanceof FieldView ? { tank: 1, left: V.team && V.left, win: r.win, k: V.players.local.k, kills: V.kills, why: V.over?.why } : { ...r, st: { ...V.st }, kn: V.kind, w: V.w }; this.view = null; this.last.rd = this.up?.rd || 0; this.rg = '';
    if (p) { const back = V.tale?.() || {}, m = this.end0; this.pl = this.m = null; if (m) { this.end0 = ''; this.leave(); } if (this.last.tank) { const T = this.pt, k = T?.n ? T.n / raidN(T, this.cn || 1) : 1; return p.c.done(!!r.win, { units: Array.from({ length: Math.round((V.tl?.live || 0) * k) }, () => ({ faction: 'RED', type: 'ifv' })), breach: r.win && T?.lim ? Math.min(T.lim, Math.round(V.breach * k)) : Math.ceil(V.breach * k), lostBy: V.tl?.lost || {} }); } return p.c.done({ ...r, ...back }); } if (this.str && !p && r.win && this.host) this.keep(nextTown(this.vc)); if (!this.begin()) this.show();
  }
  /* ---------- 畫面 ---------- */
  note() { const n = this.e.querySelector('.xn'); if (n) n.textContent = this.msg; }
  who2(r) { const s = this.R.seats[r]; return s === this.id ? '你' : s ? '朋友' : this.bm ? '沒人' : '電腦'; }
  sb(r, t, x = '') { const s = this.R.seats[r]; return [`data-a="seat" data-v="${r}" class="${s === this.id ? 'me' : s ? 'on' : ''}" ${x}`, `${t}<small>${this.who2(r)}</small>`, s === this.id, s && s !== this.id || this.R.st === 'play' || !this.mine(r)]; }
  // 這個位子我能不能坐：別國的崗位由電腦操作，房主只坐自己選的那一方
  mine(r) { return seatOk(this.R, r) && (!this.host || hostOk(this.R, r)); }
  // 選位子：巷戰三名士兵、防空三個崗位、分兩邊的對戰、三方戰略
  seats() {
    const R = this.R, off = r => R.seats[r] && R.seats[r] !== this.id || R.st === 'play' || !this.mine(r), my = f => !this.loc || f === sideOf(this.role), T = (f, L) => `<div class="tmr ${f}"><b>${R.story || this.loc ? '我軍' : TEAM[f][0]}</b>${seg(L)}</div>`; if (this.str) return this.loc ? '' : seg(SK.map(r => this.sb(r, this.nm(r))), 'two');
    if (this.war3) return cards(T3.map(r => ({ a: 'seat', v: r, im: SIDE3[r].im, n: SIDE3[r].n, d: SIDE3[r].job.split('，')[0], on: R.seats[r] === this.id, no: off(r), me: this.who2(r) })), 'st3');
    if (this.all4) { const me = this.role, J = jpOf(R), [n, t] = J[sideOf(me)][me[1] - 1]; return Object.entries(J).filter(([f]) => my(f)).map(([f, L]) => T(f, L.map((q, i) => { const r = (f === 'RED' ? 'r' : 'b') + (i + 1), s = this.sb(r, POSTN[POSTS[i]]); if (!seatOk(R, r)) s[1] = `${POSTN[POSTS[i]]}<small>${q[0].slice(0, 2)}軍隊</small>`; return s; }))).join('') + `<p class="xj">你操作 <b>${n}</b>，${t}</p>`; }
    if (this.tank) return (this.air && this.loc ? [] : ['BLUE', 'RED']).filter(my).filter(f => !R.story || !R.sd || f === R.sd).map(f => T(f, T6.filter(r => sideOf(r) === f).map(r => this.sb(r, this.air ? JN[jetsFor(R)[f][r[1] - 1]] : r[1] + ' 號車', `aria-label="${this.nm(r)}"`)))).join('') + (this.air ? this.hangar() : '');
    const M = R.m, W = M?.w || LANDW[R.nat], im = r => this.bm ? `img/u_${PIC[W]}.webp` : r === 'gun' ? `img/u_${gunPic({ ...KIT[W], gunN: coGun(W, M?.site) }, W)}.webp` : r === 'msl' ? `img/u_${PIC[W]}.webp` : R.nat === 'US' ? 'img/room_us.webp' : R.nat === 'CN' ? 'img/room_cn.webp' : ROLES[r].im, job = this.bm ? { msl: '鎖定後發射', gun: '鎖定後發射', cmd: '鎖定後發射' } : { msl: '鎖定後發射', gun: M && M.kind !== 'air' ? `打近的${M.kind === 'fleet' || M.cj ? '飛彈' : UNIT[M.kind]}` : '打下近的敵人', cmd: '搶修、補彈' }; return cards(RK.map(r => ({ a: 'seat', v: r, im: im(r), n: this.nm(r), d: job[r], on: R.seats[r] === this.id, no: off(r), me: this.who2(r) })), 'st3');
  }
  // 空戰自選戰機：自己這一方的三種，和隊友選同一種也可以
  hangar() { const R = this.R, f = sideOf(this.role), me = jetsFor(R)[f][this.role[1] - 1]; return cards(jetsOf(blueOf(R))[f].map(k => ({ a: 'jet', v: k, im: `img/j_${k}.webp`, n: JN[k], d: SKILL[k]?.n || '', on: k === me, no: R.st === 'play' })), 'st3'); }
  // 第幾場有多少敵人
  foeN(rd, n = this.count) { const R = this.R, L = Object.entries(R.seats).filter(([, id]) => id).map(q => sideOf(q[0])), b = L.filter(f => f === 'BLUE').length, r = L.length - b; return this.str ? Math.round(HC[R.lv][0] * (15 + Math.min(rd, TOP) * MANY) / 15) : this.air ? PLANES + rd : this.all4 ? 14 + rd * 2 : R.bt === 'tank' ? r && !b ? 16 + rd : R.bt === 'tank' && R.m?.n ? raidN(R.m, n) : tankN(b, r, R.lv, rd, R.nat, R.m?.p) : coTotal(more(R.m, rd), n, rd); }
  foes() {
    const R = this.R, M = R.m, n = this.count, rd = grow(R).rd, red = this.tank && sideOf(this.role) === 'RED', N = this.foeN(rd), V = (a, b) => red ? versus([foe() + '戰機', ...b.slice(1)], ['我軍戰機', ...a.slice(1)]) : versus(a, b);
    if (this.str) return menVs(N, Math.round(HC[R.lv][1] * (15 + rd * MANY) / 15), 6, HC[R.lv][2]); if (this.war3) return this.role === 'CN' ? versus(['台灣、美國', 2, '方', '聯手防守'], ['我軍', 1, '方', '你指揮']) : versus(['紅軍', 1, '方', '渡海進攻'], ['台灣、美國', 2, '方', '聯手防守']);
    if (this.air) return V(['紅軍戰機', red ? PLANES : N, '架', '先打光對方就贏'], ['我軍戰機', red ? N : PLANES, '架', '同時 3 架升空']); if (this.all4) return V(['敵機', red ? 14 : N, '架', `登陸艦 ${LAND} 艘`], ['我軍戰機', red ? N : 14, '架', `擋下登陸 6 分鐘`]);
    if (R.bt === 'tank' && R.story && M?.n) return versus(['登陸車', N, '輛', M.where || '正在搶灘'], ['我軍戰車', M.m1 + M.cm + M.m60, '輛', `衝過 <u>${Math.ceil(N * (M.lim ? (M.lim + .5) / M.n : .35))}</u> 輛就失守`]);
    if (R.bt === 'tank') return red ? versus([foe() + '戰車', 16 + rd + (R.story && M?.more || 0), '輛', '含後續增援'], ['我軍戰車', tankN(...['BLUE', 'RED'].map(f => T6.filter(r => sideOf(r) === f && R.seats[r]).length), R.lv), '輛', '衝過 <u class="g">5</u> 輛就贏']) : versus(['登陸車', N, '輛', '分批上岸'], ['我軍戰車', 16, '輛', '衝過 <u>5</u> 輛就失守']);
    const m = more(M, rd), [am, rs] = loadOf(R.lv, n, m, rd, LANDW[R.nat]); return versus([M?.cj ? cjN(KIT[M.w]) : UNIT[M?.kind || 'air'], N, un(M?.kind, M?.cj), M ? M.where || '主線戰場' : PLACE[R.site]], [KIT[M?.w || LANDW[R.nat]].n, am, '枚', rs ? `還能補 ${rs} 枚` : this.bm ? `${n} 輛發射車` : `${n} 人上場${n < 3 ? '，電腦補滿' : ''}`]);
  }
  // 地點
  spots() {
    const R = this.R, H = this.host && R.st !== 'play'; if (R.story) return ''; const c = (a, k, n, on, d, [im, sc, pos] = []) => ({ at: `data-a="${a}" data-v="${k}"${sc ? ` style="--sc:${sc};--op:${pos}"` : ''}`, im: `img/${im}.webp`, n, d, on, no: !H && !on });
    if (this.str) { const REG = REGS[R.nat], g = this.rg || 'n', [, L, W] = REG[g]; return `<div class="rgt" role="group">${Object.entries(REG).map(([k, [n, q]]) => `<button data-a="rg" data-v="${k}" aria-pressed="${k === g}"${q && H ? '' : ' disabled'}>${n}${q ? '' : '<small>製作中</small>'}</button>`).join('')}</div>${cards(L.map(k => c('city', k, CITY[k].n.replace('周邊', ''), k === R.city, `${CITY[k].line.length} 關`, [CIM[CITY[k].of || k] || CITY[k].img.slice(4, -5)])), 'spl')}${W.length ? `<p class="wt">${W.map(t => `<span>${t}</span>`).join('')}<em>製作中</em></p>` : ''}`; }
    if (R.bt === 'land') return cards(Object.entries(PLACES[R.nat]).map(([k, n]) => c('site', k, n, k === R.site, R.nat === 'CN' ? '打退反擊' : '守住陣地', SPOT[k])), 'spl'); if (this.all4) return cards(Object.entries(JMAP).map(([k, n]) => { const q = c('map', k, n, k === R.map, `每邊 ${seatsOf('all', k).length / 2} 個崗位`, SPOT[k]); if (!MAPS[R.nat].includes(k)) { q.no = 1; q.d = k === 'oki' ? '美國的戰場' : '台灣的戰場'; } else if (this.count > seatsOf('all', k).length) q.no = 1; return q; }), 'spl'); const [n, im] = this.one; return `<div class="one"><img src="img/${im}.webp" alt=""${R.bt === 'tri' ? ' style="object-position:50% 84%"' : ''}><b>${n}</b></div>`;
  }
  get one() { return ONEN[this.R.nat]?.[this.R.bt] || ONE[this.R.bt] || ONE.tank; }
  // 只打一場，或連續打五場，敵軍一場比一場多
  chain() {
    const R = this.R, H = this.host && R.st !== 'play'; if (R.story || this.war3) return ''; const two = this.tank && ['BLUE', 'RED'].every(f => seatsOf(R.bt, R.map).some(r => sideOf(r) === f && R.seats[r])); if (two) return ''; const u = this.str ? '人' : this.air || this.all4 ? '架' : R.bt === 'tank' ? '輛' : un(R.m?.kind);
    if (this.str) { const P = [['data-a="ch" data-v="1"', atk('連守五場'), R.ch === 1, !H], ['data-a="ch" data-v="2"', '奮戰到底', R.ch === 2, !H]], far = this.far; if (R.ch === 2) return `${seg(P)}<div class="rdl"><span>${atk(`守住就接著打，敵兵越來越多<br>${far ? `最遠守住<b>第 ${far} 場</b>` : '看你能守到第幾場'}`)}</span>${R.rd && H ? '<button data-a="rd" data-v="0">從第 1 場</button>' : ''}</div>`; if (R.ch === 1) return `${seg(P)}${this.five(H, u)}`; }
    return `${seg([['data-a="ch" data-v="1"', `連續打 ${ROUNDS} 場`, R.ch, !H], ['data-a="ch" data-v="0"', '只打一場', !R.ch, !H]])}${R.ch ? this.five(H, u) : ''}`;
  }
  // 奮戰到底：這支手機最遠守住第幾場
  get far() { try { return +localStorage.getItem('fs_far') || 0; } catch { return 0; } }
  best(n) { if (n > this.far) try { localStorage.setItem('fs_far', n); } catch { } }
  five(H, u) {
    const R = this.R; return `<div class="rds" role="group" aria-label="第幾場">${Array.from({ length: ROUNDS }, (_, i) => `<button data-a="rd" data-v="${i}" class="${i < R.rd ? 'ok' : ''}" aria-pressed="${i === R.rd}"${H ? '' : ' disabled'}><small>第 ${i + 1} 場</small><b>${this.foeN(i)}<em>${u}</em></b></button>`).join('')}</div>`;
  }
  result() {
    const L = this.last, R = this.R; if (!L) return ''; const cut = L.st ? Math.max(0, L.st.msl + L.st.gun - L.kills) : 0, all = R.ch === 1 && L.win && L.rd === ROUNDS - 1 && !R.story ? `<b>${ROUNDS} 場全部${atk('守住', !this.str)}</b><br>` : '';
    if (L.str) return `<p class="xl ${L.win ? 'w' : ''}">${all}${CITY[L.c].n}${atk(L.win ? '守住了' : '失守')}<br>${this.loc ? `你打倒 ${L.k[0]}` : SK.map((q, i) => R.seats[q] || L.k[i] ? `${this.nm(q)} ${L.k[i]}` : '').filter(Boolean).join('，')}，電腦隊友 ${L.mk}</p>`;
    if (L.tank) return `<p class="xl ${L.win ? 'w' : ''}">${all}${R.story ? atk(L.win ? '守住了' : '失守', L.left) : L.win ? '你這一方獲勝' : '對方獲勝'}　${own(L.why || '')}<br>你${L.left ? '擊落' : '擊毀'} ${L.k}，${own(L.left ? `剩下藍軍 ${L.left.BLUE} 架，紅軍 ${L.left.RED} 架` : `藍軍擊毀 ${L.kills.BLUE}，紅軍擊毀 ${L.kills.RED}`)}</p>`;
    return `<p class="xl ${L.win ? 'w' : ''}">${all}${L.win ? atk('守住了', 1) : L.dead ? KIT[L.w]?.sea ? '軍艦重創' : '陣地被毀' : L.why === 'leak' ? (L.kn === 'air' ? '放走太多敵機' : L.kn === 'drone' ? '漏掉太多無人機' : L.kn === 'fleet' ? `太多${KIT[L.w]?.cn ? '運補船進港' : '登陸艦靠岸'}` : '漏掉太多直升機') : L.kn === 'fleet' ? `飛彈打完了，${KIT[L.w]?.cn ? '運補船' : '登陸艦'}還在` : '敵機還在'}　${L.kn === 'fleet' ? '擊沉' : '擊落'} ${L.kills} ${un(L.kn)}${cut && !(R.story && L.leak !== undefined && L.kn !== 'air') ? `，攔下飛彈 ${cut} 枚` : ''}<br>飛彈手 ${L.st.msl}，${this.nm('gun', L.w)} ${L.st.gun}，指揮手支援 ${L.st.cmd} 次</p>`;
  }
  // 參謀一句話
  say1() {
    const R = this.R, H = this.host, L = this.last, go = t => H ? `${t}，再按「開始」` : `${t}，等房主開始`; if (R.story && !R.m) return H ? '回地圖選戰場' : '等房主選戰場'; if (L && R.ch && !R.story) { if (L.win && R.rd) return `進第 ${R.rd + 1} 場，${foe()}增加到 <b>${this.foeN(R.rd)}</b>`; if (!L.win) return `第 ${R.rd + 1} 場再打一次，${atk('守住', !this.str)}才往下`; }
    if (this.loc && this.war3) return `你是<b>${NN[R.nat]}</b>，按「開始」`; if (this.loc && this.tank && !this.all4) return go(this.air ? '選一架戰機' : '選一輛戰車'); return this.war3 ? go('選一方') : this.all4 ? go('選一個崗位') : this.tank ? go(R.story ? '選一輛戰車' : '選藍軍或紅軍') : this.str ? this.loc ? atk(`守住<b>${CITY[R.city].n}</b>`) : H ? '邀朋友進來，再按「開始」' : '同一隊，等房主開始' : go('選一個位子');
  }
  // 這個房間的我軍是不是紅軍；主線任務看任務本身（哪一方的戰車、哪座城市、哪種飛彈）
  redR(Q, r) { if (r && (this.tank || this.air || this.all4)) return sideOf(r) === 'RED'; if (this.war3) return r === 'CN'; const m = Q.story && Q.m; if (Q.story && !m) return this.wasR ?? Q.nat === 'CN'; /* 剛打完，任務已經清掉，照上一場的 */ return this.wasR = m ? m.k === 'tank' ? m.side === 'RED' : m.city ? !!CITY[m.city]?.foe : !!KIT[m.w]?.cn : Q.nat === 'CN'; }
  draw() {
    if (this.host) this.mapOut(); this.mapIn(); /* 看房主地圖會換稱呼，所以排在它後面 */
    { const Q = this.R, r = this.role; if (Q) seeAs(this.redR(Q, r), this.war3 ? 'ALL' : Q.bt === 'ship' || Q.story && Q.m?.kind === 'fleet' ? 'US' : blueOf(Q)); }
    if (this.e.hidden) return; const R = this.R, H = this.host, top = t => `<header><button data-a="back">返回</button><h2>${t}</h2></header>`; let h;
    if (!this.room) h = `${top('加入朋友')}<div class="xh"><p>八種玩法都能一起打。<br>不用註冊，空位由電腦補上。</p><button class="go" data-a="open">開房間</button><form><label for="cocode">朋友給的房號</label><div><input id="cocode" inputmode="numeric" pattern="[0-9]*" maxlength="5" autocomplete="off" placeholder="5 個數字"><button data-a="join" type="button">加入</button></div></form><p class="xn" role="status"></p>${this.web ? '<a href="https://strait.9taiwan.com" target="_blank" rel="noopener">到網站玩多人連線</a>' : ''}</div>`;
    else if (!R) h = this.loc ? '' : `${top(NAME)}<div class="xh"><h3>${this.making ? '正在開房間' : `加入房間 ${this.room}`}</h3><div class="xb"><i><u></u></i><b>0%</b><span>正在連線</span></div></div>`;
    else {
      const n = this.count, W3 = this.war3, M = R.m, wait = R.story && !M, me = this.loc, two = (this.tank || W3) && ['BLUE', 'RED'].every(f => seatsOf(R.bt, R.map).some(r => sideOf(r) === f && R.seats[r])), sw = (a, b) => seg([['data-a="sw" data-v="me"', a, me], ['data-a="sw" data-v="co"', b, !me]], 'sw'), room = me ? '' : `<div class="xc"><span>房號</span><b>${this.room}</b><button data-a="share">邀請朋友</button></div>`, back = '<button data-a="back">返回</button>';
      if (this.pg === 'list' && H && !R.story) h = `<div class="pls2"><header>${back}${me ? `<h2>選玩法</h2><em class="nt">你是${NN[R.nat]}</em>` : room}</header>${n > 1 ? '' : sw('自己打', '找朋友一起打')}${me ? '' : big('data-a="main"', 'bg_landing', '一起打主線', n > 3 ? '最多 3 人' : R.nat === 'CN' ? '搶下制空，登陸占住一座城市' : R.nat === 'US' ? '72 小時內，把船團送進花蓮' : '守住 72 小時，等聯軍到', 'mn', n > 3)}<div class="g2">${PLAY.map(([k, im, d]) => { const no = !PLAYS[R.nat].includes(k), mx = seatsOf(k, R.map).filter(r => seatOk({ ...R, bt: k }, r)).length; return big(`data-a="bt" data-v="${k}"`, PLIM[R.nat]?.[k] || im, BATTLE[k].n, no ? NOPE[R.nat] : n > mx ? `最多 ${mx} 人` : R.nat === 'CN' ? { tank: '送戰車上灘頭', street: '一條街一條街攻', all: '三種武器一起攻' }[k] || d : d, no ? 'na' : '', no || n > mx); }).join('')}</div>${me ? '<button class="pr" data-a="prac">單場練習</button>' : ''}<p class="xn" role="status"></p></div>`;
      else h = `<header>${back}<h2>${R.story ? wait && this.mpOn ? '房主的地圖' : '主線' : BATTLE[R.bt].n}</h2>${H && !R.story && n === 1 ? sw('自己打', '找朋友') : ''}</header>${room}<div class="xr"><div class="xa">${this.result()}${wait && this.mpOn ? `<div class="nws">${this.news()}</div>` : ''}${wait ? '' : this.spots() + this.foes()}</div><div class="xm2">${R.st === 'play' ? '' : pill(this.say1())}${this.seats()}${this.chain()}${two ? '<p class="xf">兩方都有真人，公平對戰，不分難度</p>' : lever(R.lv, { h: 1, off: !H })}</div><div class="xg"><p class="xn" role="status"></p>${H ? `<button class="go" data-a="go"${this.net.ok && !wait ? '' : ' disabled'}>${this.net.ok ? `${R.ch && !R.story && !W3 && !two ? `第 ${R.rd + 1} 場開始` : '開始'}${me ? '' : `　${n} 人`}` : '重新連線中'}</button>` : `<p class="xw">${this.net.ok ? R.st === 'play' ? '這一場還在打，結束後一起開下一場' : wait ? '等房主選下一場' : '等房主按開始' : '重新連線中'}</p>`}${H && this.pl ? '<button class="xz" data-a="close">關閉房間，自己打</button>' : ''}</div></div>`;
      this.e.dataset.pg = this.pg === 'list' && H && !R.story ? 'list' : 'mode';
    }
    if (!R) this.e.dataset.pg = 'in';
    const c = $('cocode'), v = c?.value, foc = document.activeElement === c && c; if (this.hh !== h) { this.hh = h; const X = this.e.querySelector('.spl'), x0 = X?.scrollLeft || 0; this.e.innerHTML = h; { const P = this.e.querySelector('.spl'), o = P?.querySelector('[aria-pressed=true]'); if (P) { P.scrollLeft = x0; if (o && (o.offsetLeft < x0 || o.offsetLeft + o.offsetWidth > x0 + P.clientWidth)) P.scrollLeft = o.offsetLeft - 20; } } this.bar(); if (v && $('cocode')) { $('cocode').value = v; if (foc) $('cocode').focus(); } } this.note();
  }
}
