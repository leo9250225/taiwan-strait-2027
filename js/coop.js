// 3 人並肩作戰：開房間、選崗位、開打。房主的手機計算戰況，雲端只負責轉傳
import { pill } from './guide.js';
import { Net } from './net.js';
import { CoopSim, CoopView, ROLES, RK, AID, COKIND, coTotal } from './coop-sim.js';
import { KIT, LV } from './aa-sim.js';
import { lever, bindLever } from './lever.js';
import { PIC } from './aa.js';
import { LAY } from './sites.js';
const SITE = /(^|\.)9taiwan\.com$/.test(location.hostname), ON = SITE ? 4 : 1, $ = i => document.getElementById(i), PLACE = { taoyuan: '桃園機場', taichung: '台中', kaohsiung: '高雄', penghu: '澎湖' }, VER = 3, UNIT = { air: '敵機', drone: '無人機', heli: '直升機', fleet: '敵艦' }, un = k => k === 'fleet' ? '艘' : '架';
// 自由開房可以選的戰鬥：地對空、艦對空、艦對艦
const BATTLE = { land: { n: '地對空' }, sea: { n: '艦對空', m: { w: 'hs2', kind: 'air', j16: 6, j20: 1, ammo: 48, sea: 'ocean_d', where: '台灣海峽' } }, ship: { n: '艦對艦', m: { w: 'tuoS', kind: 'fleet', v: ['l', 'l', 'l', 'e', 'e'].map(t => ({ t, hp: 2 })), ammo: 24, sea: 'ocean_d', where: '台灣海峽' } } };
// 主線戰鬥的內容；隊友收到的也走同一個檢查
const num = (x, m = 99) => Math.min(m, Math.max(0, Math.floor(+x) || 0)), mission = m => { if (!m || typeof m !== 'object' || !Object.hasOwn(KIT, m.w) || !COKIND.includes(m.kind) || can(m)) return null; const site = typeof m.site === 'string' && Object.hasOwn(LAY, m.site) ? m.site : '', q = { w: m.w, kind: m.kind, n: num(m.n, 30), j16: num(m.j16, 20), j20: num(m.j20, 10), z8: num(m.z8, 20), ammo: num(m.ammo, 999), site, mini: site && typeof m.mini === 'string' && LAY[site].mini && Object.hasOwn(LAY[site].mini, m.mini) ? m.mini : '', shut: !!m.shut, sup: num(m.sup, 9), v: m.kind === 'fleet' && Array.isArray(m.v) ? m.v.slice(0, 12).map(q => ({ t: q?.t === 'e' ? 'e' : 'l', hp: Math.min(3, Math.max(0, +q?.hp || 0)) })) : [], sea: ['ocean', 'ocean_d', 'ocean_n'].includes(m.sea) ? m.sea : 'ocean_d', g20: !!m.g20, where: String(m.where || '').replace(/[<>&"']/g, '').slice(0, 16) }; return (q.kind === 'fleet' ? q.v.some(e => e.hp > 0 && e.t === 'l') : (q.kind === 'air' ? q.j16 + q.j20 : q.n) > 0) ? q : null; };
// 這一場能不能多人：空字串是可以，其他是原因
const can = c => { const K = KIT[c.w]; return c.kind === 'shore' || !K ? '戰車的連線，之後開放' : c.kind === 'bm' ? '彈道飛彈這一段只能自己打' : K.only ? '改選飛彈，才能一起守' : ''; };
const ORDER = ['msl', 'gun', 'cmd'], len = e => Math.hypot(e.x, e.y, e.z), seats = () => ({ msl: '', gun: '', cmd: '' });
export class Coop {
  // o：play(設定)、stop()、back() 回大廳、snd、touch
  constructor(o) {
    this.o = o; let id = ''; try { id = sessionStorage.getItem('fs_cid') || ''; } catch { } if (!/^[a-z0-9]{8}$/.test(id)) { id = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => 'abcdefghijklmnopqrstuvwxyz012345'[b & 31]).join(''); try { sessionStorage.setItem('fs_cid', id); } catch { } } this.id = id;
    const e = this.e = document.createElement('section'); e.id = 'coop'; e.hidden = true; e.setAttribute('aria-label', '3 人並肩作戰'); document.body.append(e);
    e.onclick = q => { const b = q.target.closest('button'); if (b && !b.disabled) this.click(b.dataset.a, b.dataset.v); }; bindLever(e, k => { if (!this.host || this.R.st !== 'lobby') return; this.R.lv = k; this.o.snd.tone({ easy: 420, mid: 560, hard: 760 }[k], .07, .07); this.push(); }, 1); e.onsubmit = q => { q.preventDefault(); this.click('join'); }; e.addEventListener('keydown', q => q.stopPropagation());
    addEventListener('pagehide', () => this.net?.send('by', {})); setInterval(() => this.beat(), 1000); setInterval(() => this.bar(), 80);
  }
  get host() { return !!this.R && this.R.host === this.id; }
  get role() { return this.R && RK.find(r => this.R.seats[r] === this.id); }
  // 網址帶房號就直接加入
  link() { const m = /[?&]room=(\d{5})\b/.exec(location.search); if (!m) return false; try { history.replaceState(null, '', location.pathname); } catch { } this.show(); this.join(m[1]); return true; }
  /* ---------- 主線 ---------- */
  can(c) { return can(c); }
  // 房間已經開著：主線畫面上顯示房號和人數
  badge() { return this.host && this.R.story ? `房間 ${this.room}　${RK.filter(r => this.R.seats[r]).length} 人` : ''; }
  // 主線的一場戰鬥帶進房間。back：從戰場進來的，返回時改成自己打
  story(c, cap, back) { const m = mission(c.aa); if (!m) return; const keep = this.host && this.R.st === 'lobby'; if (!keep) this.leave(); this.pl = { c, cap, back }; this.m = m; if (keep) { this.R.m = m; this.R.story = 1; this.last = null; this.push(); this.show(); } else { this.show(); this.open(); } }
  // 返回主線，房間留著，朋友在房間裡等
  off() { const p = this.pl; this.pl = this.m = null; this.e.hidden = true; if (this.host) { this.R.m = null; this.push(); } else this.leave(); if (p?.back) this.o.solo(p.c, p.cap); }
  show(msg = '') { this.msg = msg; this.e.hidden = false; this.draw(); }
  click(a, v) {
    this.o.snd.tone(620, .05, .05); if (a === 'back' && this.pl) return this.off(); if (a === 'close' && this.pl) { const p = this.pl; this.leave(); this.pl = p; return this.off(); } if (a === 'back') { if (this.room) { this.leave(); this.show(); } else { this.e.hidden = true; } } if (a === 'open') this.open(); if (a === 'join') { const c = $('cocode').value.replace(/\D/g, ''); if (c.length === 5) this.join(c); else { this.msg = '房號是 5 個數字'; this.note(); } }
    if (a === 'share') this.share(); if (a === 'seat') { if (this.host) this.sit(this.id, v); else this.net.send('tk', { r: v }); } if (this.host && (a === 'site' && PLACE[v] || a === 'bt' && BATTLE[v] && !this.R.story)) { if (a === 'bt') this.R.m = mission(BATTLE[v].m); this.last = null; this.R[a] = v; this.push(); } if (a === 'go' && this.host && this.net.ok) this.begin();
  }
  async share() { const url = `${location.origin}${location.pathname}?room=${this.room}`, text = `海峽72小時　3 人並肩作戰，房號 ${this.room}`; try { if (this.o.touch && navigator.share) await navigator.share({ title: '海峽72小時', text, url }); else { await navigator.clipboard.writeText(`${text}\n${url}`); this.msg = '已複製連結，貼給朋友'; this.note(); } } catch (e) { if (e?.name !== 'AbortError') { this.msg = `把房號 ${this.room} 告訴朋友`; this.note(); } } }
  /* ---------- 房間 ---------- */
  connect(room) { this.net?.close(); this.room = room; this.seen = new Map(); this.t0 = Date.now(); this.pc = 0; this.bad = 0; this.net = new Net(room, this.id, m => this.recv(m), s => { if (s === 'off') this.bad++; if (s === 'on') { this.bad = 0; this.t0 = Date.now(); this.net.send('hi', { v: VER }); if (this.host) this.push(); } this.draw(); }); }
  // 開房間：連線 → 確認房號沒人用 → 完成，每一步都更新進度
  open(n = 0) {
    this.R = null; this.msg = ''; this.making = 1; this.connect(String(10000 + crypto.getRandomValues(new Uint32Array(1))[0] % 90000)); this.draw(); const net = this.net, t0 = Date.now(); let on = 0;
    const go = () => {
      if (this.net !== net) return; const now = Date.now(); if (this.used) { this.used = 0; return n < 4 ? this.open(n + 1) : this.fail('請再試一次'); } if (!net.ok) { if (now - t0 > 12e3 || this.bad > ON) return this.lost(); on = 0; } else on ||= now; if (!on || now - on < 700) return setTimeout(go, 80);
      let lv = 'easy'; try { lv = localStorage.getItem('fs_lv') || lv; } catch { } this.making = 0; this.R = { host: this.id, seats: { ...seats(), msl: this.id }, lv: LV[lv] ? lv : 'easy', site: 'taoyuan', bt: 'land', st: 'lobby', gid: 0, m: this.m || null, story: this.m ? 1 : 0 }; this.push();
    }; go();
  }
  // 進度：連上之前最多走到 70%，連上之後往 98% 走
  bar() { const e = this.e.querySelector('.xb'); if (!e || this.R || !this.net) return; const ok = this.net.ok, t = Date.now() - this.t0; this.pc = Math.max(this.pc || 0, ok ? 70 + 28 * (1 - Math.exp(-t / 500)) : 70 * (1 - Math.exp(-t / 2200))); const n = Math.round(this.pc); e.firstElementChild.firstElementChild.style.width = n + '%'; e.querySelector('b').textContent = n + '%'; e.querySelector('span').textContent = ok ? this.making ? '正在準備房間' : '正在找房主' : '正在連線'; }
  lost() { this.web = !SITE; this.fail(SITE ? '連不上連線伺服器，請檢查網路' : '這個頁面不能連線'); }
  join(room) { this.R = null; this.msg = ''; this.making = 0; this.connect(room); this.draw(); }
  fail(msg) { const p = this.pl; this.leave(); this.pl = p; this.show(msg); }
  leave() { this.net?.send('by', {}); this.net?.close(); this.net = this.R = null; this.room = ''; this.making = 0; this.view = null; this.pl = this.m = null; }
  push() { if (this.host) this.net.send('rm', { R: { ...this.R, view: undefined } }); this.draw(); }
  // 房主分配座位：指定的位子被坐走就不動；沒指定就給第一個空位
  sit(id, r) { const S = this.R.seats, old = RK.find(k => S[k] === id); if (this.R.st === 'play' && old) return; const to = r ? S[r] ? '' : r : old || ORDER.find(k => !S[k]); if (!to) { if (!old) this.net.send('full', { to: id }); return; } if (old) S[old] = ''; S[to] = id; this.seatSync(); this.push(); }
  free(id) { this.seen.delete(id); const r = RK.find(k => this.R.seats[k] === id); if (r) { this.R.seats[r] = ''; this.seatSync(); this.push(); if (this.view) this.toast = `${this.nm(r)}離線，電腦接手`; } }
  seatSync() { const C = this.view?.core; if (C) for (const r of RK) { const h = this.R.seats[r] ? 1 : 0; if (C.seat[r] && !h && r === 'gun') C.gh = 0; C.seat[r] = h; } }
  recv(m) {
    const f = m.f; if (this.making) { if (m.k === 'rm') this.used = 1; return; }
    if (this.host) {
      const known = RK.find(k => this.R.seats[k] === f); if (m.k === 'by') return this.free(f); if (known) this.seen.set(f, Date.now());
      if (m.k === 'hi') { if (m.v !== VER) return this.net.send('old', { to: f }); if (!known) { this.seen.set(f, Date.now()); this.sit(f); } else if (m.a) this.push(); } if (m.k === 'tk' && known && ROLES[m.r] && Object.hasOwn(ROLES, m.r)) this.sit(f, m.r);
      const C = this.view?.core; if (C && known) { if (m.k === 'in') CoopView.put(C, known, m.w); if (m.k === 'do' && typeof m.a === 'string') C.do(known, m.a, +m.i || 0); if (m.k === 'rdy') this.rdy?.add(f); } return;
    }
    if (m.k === 'rm' && m.R && (!this.R || this.R.host === f)) {
      const r = m.R, S = r.seats || {}; if (r.host !== f || !LV[r.lv] || !PLACE[r.site]) return; this.seen.set(f, Date.now()); this.R = { host: f, seats: Object.fromEntries(RK.map(k => [k, typeof S[k] === 'string' ? S[k] : ''])), lv: r.lv, site: r.site, st: r.st === 'play' ? 'play' : 'lobby', m: mission(r.m), bt: Object.hasOwn(BATTLE, r.bt) ? r.bt : 'land', story: r.story ? 1 : 0, gid: +r.gid || 0, n: Math.min(3, Math.max(1, +r.n || 1)) }; if (this.R.st === 'play' && this.role && !this.view && this.done !== this.R.gid) return this.fight(); this.draw(); return;
    }
    if (m.to === this.id && (!this.R || this.R.host === f)) { if (m.k === 'full') return this.fail('房間滿了'); if (m.k === 'old') return this.fail('版本不同，請重新整理網頁'); }
    if (this.R?.host !== f) return; if (m.k === 'by') return this.gone(); this.seen.set(f, Date.now()); if (m.k === 's' && this.view && !this.view.core && m.g === this.R.gid) this.view.take(m.d);
  }
  gone() { if (this.view) this.o.stop(); this.fail('房主離開了，房間已關閉'); }
  beat() {
    if (!this.net) return; const now = Date.now(); this.bt = (this.bt || 0) + 1; if (!this.R) { if (!this.making && !this.net.ok && this.bad > ON) this.lost(); else if (!this.making && now - this.t0 > 8000) this.net.ok ? this.fail('找不到這個房間，請確認房號') : this.lost(); else if (!this.making && this.bt % 2 === 0) this.net.send('hi', { v: VER, a: 1 }); return; }
    if (this.host) { if (!document.hidden && this.net.ok) { for (const [id, t] of this.seen) if (now - t > (this.view ? 10e3 : 14e3)) this.free(id); } if (this.bt % 4 === 0) this.net.send('rm', { R: this.R }); }
    else { if (this.bt % 3 === 0) this.net.send('hi', { v: VER }); if (!document.hidden && now - (this.seen.get(this.R.host) || this.t0) > 30e3) this.gone(); }
  }
  /* ---------- 開打 ---------- */
  begin() { const R = this.R; R.n = RK.filter(r => R.seats[r]).length; R.gid = Date.now() % 1e9; R.st = 'play'; this.rdy = new Set(); this.push(); this.fight(); }
  fight() {
    const R = this.R, role = this.role, cfg = { lv: R.lv, n: R.n, m: R.m }, core = this.host ? new CoopSim(cfg) : null, V = this.view = new CoopView(cfg, role, core); this.vr = role; if (core) { this.seatSync(); let t = 0; const ev = []; V.out = (E, dt) => { ev.push(...E); if ((t += dt) < .16) return; t = 0; this.net.send('s', { g: R.gid, d: core.snap(ev.splice(0)) }); }; this.w0 = 0; } else { V.old = 9; }
    this.e.hidden = true; this.say = ''; this.o.play({ ...(R.m || { w: 'tk3', kind: 'air', site: R.site, where: PLACE[R.site] }), co: this, done: r => this.end(r) }, !!this.pl);
  }
  // AA 每一格先問：房主要等大家載入好，隊友要等第一包資料
  tick(dt) {
    const V = this.view, N = this.net; if (V.core) { if (this.w0 !== null) { this.w0 += dt; const all = RK.every(r => !this.R.seats[r] || this.R.seats[r] === this.id || this.rdy.has(this.R.seats[r])); if (!all && this.w0 < 9) return false; this.w0 = null; } return true; }
    if (V.last === undefined) { if ((this.w1 = (this.w1 || 0) - dt) <= 0) { this.w1 = 1; N.send('rdy', {}); } return false; }
    if (this.role && this.role !== this.vr) { V.role = this.vr = this.role; this.aa?.dress(); } const w = JSON.stringify(V.want); this.wt = (this.wt || 0) + dt; if (w !== this.lw && this.wt > .12 || this.wt > 1) { this.wt = 0; this.lw = w; N.send('in', { w: V.want }); } return true;
  }
  act(a, i) { const V = this.view; if (V.core) return V.core.do(this.vr, a, i); const v = V.role === 'msl' && a === 'fire' ? V.ammo < 1 ? 'empty' : V.cd > 0 ? 'reload' : !V.U(i) ? 'none' : V.lk < 1 ? len(V.U(i)) > V.range(V.U(i)) ? 'far' : 'lock' : 'ok' : AID[a] && V.ac[a] > 0 ? 'cd' : a === 'fix' && V.hp >= 100 ? 'full' : a === 'sup' && V.rs === 0 ? 'dry' : a === 'mark' && !V.U(i) ? 'none' : 'ok'; if (v === 'ok') { this.net.send('do', { a, i }); if (a === 'fire') V.cd = V.K.cd; if (AID[a]) V.ac[a] = AID[a].cd; } return v; }
  who(r) { const s = this.R?.seats[r]; return s === this.id ? '你' : s ? '隊友' : '電腦'; }
  // 在軍艦上，快砲手操作的是方陣砲
  nm(r, w = this.view?.m?.w || this.R?.m?.w) { return r === 'gun' && KIT[w]?.sea ? '方陣砲手' : ROLES[r].n; }
  chips() { return RK.map(r => `<i class="${r === this.vr ? 'me' : ''}">${this.nm(r)} <b>${this.who(r)}</b></i>`).join(''); }
  hint() {
    const V = this.view, T = V.U(V.tgt); if (this.toast) { const t = this.toast; this.toast = ''; return t; } if (!V.core && V.last === undefined || this.w0 !== null && V.core) return '等隊友載入'; if (!this.net.ok) return '連線中斷，正在重連'; if (!V.core && V.old > 1.5) return '等房主回來';
    if (V.role === 'msl') return null; if (V.role === 'gun') return V.hot ? '過熱，放開等它降溫' : V.ag ? '' : V.kind === 'fleet' && !T ? '等來襲飛彈靠近' : T && len(T) < 1100 ? `按住 ${this.aa.K.gunN}` : '等它再近一點';
    const c = V.ac, n = V.inb.length; return V.hp < 70 && c.fix <= 0 ? '按「搶修」' : V.ammo < 4 && c.sup <= 0 && V.rs !== 0 ? '飛彈快用完，按「補彈」' : n > 1 && c.jam <= 0 ? '敵彈來襲，按「干擾」' : T && T.id !== V.mk.a && T.id !== V.mk.g ? '按「標記」，隊友會先打它' : '換目標，再標記下一個';
  }
  tag(e, on) { const V = this.view, m = e.id === V.mk.a || e.id === V.mk.g, km = (len(e) / 1000).toFixed(1); if (V.role === 'msl' || !on) return null; return `<b>${e.F.n}</b> ${km} km<br>${V.role === 'gun' ? on === 2 ? len(e) > 1100 ? '太遠' : V.lk < 1 ? '沒瞄準' : V.ag && !V.hot ? '射擊中' : '可以開砲' : '' : m ? '已標記' : V.kind === 'fleet' ? e.F.msl ? '標記給方陣砲' : '標記給飛彈手' : V.kind !== 'air' ? '標記給隊友' : e.F.msl || e.k === 'drone' ? '標記給快砲手' : '標記給飛彈手'}`; }
  quit() { if (this.pl && this.view?.core) return this.view.core.end('quit'); this.o.stop(); this.leave(); this.show(); }
  end(r) { this.done = this.R?.gid; const V = this.view; this.last = { ...r, st: { ...V.st }, kn: V.kind, w: V.w }; this.view = null; const p = this.pl, back = p && V.tale(); if (this.host) { this.R.st = 'lobby'; if (p) this.R.m = null; this.push(); } if (p) { this.pl = this.m = null; return p.c.done({ ...r, ...back }); } this.show(); }
  /* ---------- 畫面 ---------- */
  note() { const n = this.e.querySelector('.xn'); if (n) n.textContent = this.msg; }
  draw() {
    if (this.e.hidden) return; const R = this.R, H = this.host, top = t => `<header><button data-a="back">返回</button><h2>${t}</h2></header>`; let h;
    if (!this.room) h = `${top('3 人並肩作戰')}<div class="xh"><p>三個人守同一個陣地或同一艘軍艦，也能加入朋友的主線。<br>不用註冊，空位由電腦補上。</p><button class="go" data-a="open">開房間</button><form><label for="cocode">朋友給的房號</label><div><input id="cocode" inputmode="numeric" pattern="[0-9]*" maxlength="5" autocomplete="off" placeholder="5 個數字"><button data-a="join" type="button">加入</button></div></form><p class="xn" role="status"></p>${this.web ? '<a href="https://strait.9taiwan.com" target="_blank" rel="noopener">到網站玩多人連線</a>' : ''}</div>`;
    else if (!R) h = `${top('3 人並肩作戰')}<div class="xh"><h3>${this.making ? '正在開房間' : `加入房間 ${this.room}`}</h3><div class="xb"><i><u></u></i><b>0%</b><span>正在連線</span></div></div>`;
    else {
      const pick = (a, O, v) => `<div class="xp" role="group">${Object.entries(O).map(([k, n]) => `<button data-a="${a}" data-v="${k}" aria-pressed="${k === v}"${H ? '' : ' disabled'}>${n.n || n}</button>`).join('')}</div>`, L = this.last, n = RK.filter(r => R.seats[r]).length;
      const M = R.m, foe = M && coTotal(M, n), im = r => r === 'gun' && M && KIT[M.w].sea ? 'img/u_tuo.webp' : r === 'msl' && M ? `img/u_${PIC[M.w]}.webp` : ROLES[r].im, job = r => r === 'msl' && M ? `鎖定${UNIT[M.kind]}，發射${KIT[M.w].m || KIT[M.w].n}` : r === 'gun' && M && (KIT[M.w].sea || M.kind === 'fleet') ? `用${KIT[M.w].sea ? '方陣砲' : ' 35 快砲 '}打下來襲飛彈` : r === 'gun' && M && M.kind !== 'air' ? `把靠近的${UNIT[M.kind]}打下來` : ROLES[r].t, wait = R.story && !M; const cut = L ? Math.max(0, L.st.msl + L.st.gun - L.kills) : 0; h = `<header><button data-a="back">返回</button><div class="xc"><span>房號</span><b>${this.room}</b><button data-a="share">邀請朋友</button></div></header><div class="xr">${L ? `<p class="xl ${L.win ? 'w' : ''}">${L.win ? '守住了' : L.dead ? '陣地被毀' : L.kn === 'fleet' ? '登陸艦還在' : '敵機還在'}　${L.kn === 'fleet' ? '擊沉' : '擊落'} ${L.kills} ${un(L.kn)}${cut && !(R.story && L.leak !== undefined && L.kn !== 'air') ? `，攔下飛彈 ${cut} 枚` : ''}<br>飛彈手 ${L.st.msl}，${this.nm('gun', L.w)} ${L.st.gun}，指揮手支援 ${L.st.cmd} 次</p>` : ''}${R.st === 'play' ? '' : pill(wait ? H ? '回地圖選戰場' : '等房主選戰場' : H ? '點想坐的位子，再按「開始」' : '點想坐的位子，等房主開始')}<div class="xs">${RK.map(r => { const s = R.seats[r], me = s === this.id; return `<button data-a="seat" data-v="${r}" class="${me ? 'me' : s ? 'on' : ''}"${s || R.st === 'play' ? ' disabled' : ''}><i style="background-image:url(${im(r)})"></i><b>${this.nm(r)}</b><span>${job(r)}</span><em>${me ? '你' : s ? '隊友' : '電腦，點這裡換過來'}</em></button>`; }).join('')}</div><div class="xq">${R.story ? '' : pick('bt', BATTLE, R.bt)}${R.story || M ? M ? `<div class="xm"><b>${M.where || '主線戰場'}</b><strong>${UNIT[M.kind]} ${foe} ${un(M.kind)}</strong><span>${M.kind === 'fleet' ? n > 1 ? `${n} 人上場，護衛艦多 ${n - 1} 艘` : '每多一人，護衛艦多 1 艘' : n > 1 ? `${n} 人上場，敵人多 ${(n - 1) * 3} 架` : '每多一人，敵人多 3 架'}</span></div>` : '<div class="xm"><b>主線進行中</b><span>房主在地圖上選下一個戰場</span></div>' : pick('site', PLACE, R.site)}${lever(R.lv, { h: 1, off: !H })}</div><p class="xn" role="status"></p>${H && this.pl ? '<button class="xz" data-a="close">關閉房間，自己打</button>' : ''}${H ? `<button class="go" data-a="go"${this.net.ok ? '' : ' disabled'}>${this.net.ok ? `開始　${n} 人` : '重新連線中'}</button>` : `<p class="xw">${this.net.ok ? R.st === 'play' ? '這一場還在打，結束後一起開下一場' : wait ? '等房主選下一場' : '等房主按開始' : '重新連線中'}</p>`}</div>`;
    }
    const c = $('cocode'), v = c?.value, foc = document.activeElement === c && c; if (this.e.innerHTML !== h) { this.e.innerHTML = h; this.bar(); if (v && $('cocode')) { $('cocode').value = v; if (foc) $('cocode').focus(); } } this.note();
  }
}
