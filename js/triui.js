// 三方戰略對戰的畫面：地圖上選地點、派兵，三方一起揭曉。戰況由伺服器算，這裡只送命令和播放結果
import { pill } from './guide.js';
import { dock, bindDock } from './dock.js';
import { POSTN, TRI_POST } from './joint.js';
import { T3, ZK, ZONE, SIDE3, LK, TURNS, WIN, canGo, campOf } from './tri.js';
const MAP = { src: 'img/map_us.webp', x: 124.7489, y1: 37.4, w: 3620, h: 3260, k: 200 }, BOX = [118.1, 128.7, 21.55, 26.75], $ = i => document.getElementById(i), px = lon => (lon - MAP.x) * .91 * MAP.k + MAP.w / 2, py = lat => (MAP.y1 - lat) * MAP.k, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sn = U => U.s || U.n;
export class TriUI {
  constructor(co) {
    this.co = co; const e = this.e = document.createElement('section'); e.id = 'tri'; e.hidden = true; e.setAttribute('aria-label', '三方戰略');
    e.innerHTML = `<div class="tw"><img alt="" draggable="false"></div><div class="tz">${ZK.map(z => `<button data-a="zone" data-v="${z}"></button>`).join('')}</div><div class="tf"></div><header></header><div class="tp"></div>`; document.body.append(e);[this.w, this.z, this.f, this.h, this.p] = e.children; this.img = this.w.firstElementChild;
    e.addEventListener('click', q => { const b = q.target.closest('button'); if (b && !b.disabled) this.act(b.dataset.a, b.dataset.v, b.dataset.n); else if (this.tl) this.skip(); }); bindDock(e, co.o.snd); addEventListener('resize', () => this.on && this.size()); setInterval(() => this.beat(), 250); this.ss = {};
  }
  get on() { return !this.e.hidden; }
  get me() { return this.co.role; }
  // 灘頭戰用台灣的戰車，美國玩家只看戰果
  get sit() { return this.me === 'US' && this.d?.pend?.k === 'land'; }
  get blue() { return campOf(this.me) === 'BLUE'; }
  zn(z) { return ZONE[z]?.n || ''; }
  open() { if (this.live) return; this.live = 1; this.d = null; this.sel = this.co.role === 'US' ? 'east' : 'north'; this.n = this.t0 = 0; this.log = []; this.bye = 0; this.e.hidden = false; if (!this.img.src) { this.img.src = MAP.src; this.img.width = MAP.w; this.img.height = MAP.h; } this.size(); }
  close() { this.live = 0; this.e.hidden = true; this.f.innerHTML = ''; clearTimeout(this.tm); this.tl = null; this.d = null; this.ss = {}; }
  // 伺服器的資料
  take(d) {
    if (!this.live || !d) return; const o = this.d; this.d = d; this.end = Date.now() + d.left; if (!o || o.turn !== d.turn || d.ph === 'plan' && o.ph !== 'plan') { this.n = 0; this.log = []; this.moved = 0; this.f.innerHTML = ''; clearTimeout(this.tm); this.tl = null; if (d.ph === 'plan' && o) this.co.o.snd.tone(520, .2, .08, 'sine'); }
    if (d.ph === 'fight' && !this.sit) { this.skip(1); if (!this.co.view && this.co.done !== d.gid) return this.co.fight3(d); } if (d.ph !== 'plan' && this.on && !this.co.view) this.play(); this.draw();
  }
  // 從 3D 戰場回來
  back() { if (!this.live) return; this.e.hidden = false; this.size(); if (this.d?.ph !== 'plan') this.play(); this.draw(); }
  /* ---------- 操作 ---------- */
  act(a, v, n) {
    const d = this.d, s = this.co.o.snd, send = m => this.co.net?.send('t', m); if (a === 'bye') { if (this.bye || d?.over) return this.leave(); this.bye = 1; setTimeout(() => { this.bye = 0; this.draw(); }, 3500); return this.draw(); } if (a === 'home') { this.close(); this.co.show(); return; } if (!d) return;
    if (a === 'zone') { if (d.ph === 'plan') { this.sel = v; s.tone(480, .06, .05, 'sine'); this.draw(); } else this.skip(); } if (a === 'put' && !d.ok.includes(this.me)) { const o = d.o[this.me], q = o[this.sel] ||= {}, k = clamp(+n, -(q[v] || 0), this.free(v)); if (!k) return; q[v] = (q[v] || 0) + k; if (!q[v]) delete q[v]; s.tone(k > 0 ? 760 : 420, .06, .05, 'sine'); send({ a: 'put', u: v, z: this.sel, n: k }); this.draw(); }
    if (a === 'staff') send(d.ph === 'vote' ? { a: 'v', v: 0 } : { a: 'staff' }); if (a === 'go') { if (d.ph === 'plan') { if (d.ok.includes(this.me)) return; d.ok.push(this.me); send({ a: 'ok', v: 1 }); } else { d.v[this.me] = 1; send({ a: 'v', v: 1 }); } this.draw(); } if (a === 'undo') { d.ok = d.ok.filter(q => q !== this.me); send({ a: 'ok', v: 0 }); this.draw(); }
  }
  leave() { const me = this.co.loc; this.close(); this.co.leave(); if (me) this.co.again(); else this.co.show(); }
  free(k) { const d = this.d; return d.st[this.me][k] - Object.values(d.o[this.me]).reduce((a, q) => a + (q[k] || 0), 0); }
  /* ---------- 播放結果 ---------- */
  // 先飛過去，再一件一件報
  play() {
    const d = this.d; if (!d.tl || this.tl) return; if (!this.moved) { this.moved = 1; this.fly(d.mv || []); this.co.o.snd.noise(1.2, 500, 140, .3); this.tl = 1; this.tm = setTimeout(() => { this.tl = null; this.play(); }, 1700); return; }
    const q = d.tl[this.n]; if (!q) { this.at = ''; return this.draw(); } this.n++; const l = this.line(q); if (!l) return this.play(); this.log.push(l); this.at = q.z; this.tl = 1; this.boom(q); this.tm = setTimeout(() => { this.tl = null; this.play(); }, 1150); this.draw();
  }
  // 點畫面就直接看結果
  skip(q) { if (!this.d?.tl) return; clearTimeout(this.tm); this.tl = null; this.moved = 1; for (const t of this.d.tl.slice(this.n)) { const l = this.line(t); if (l) this.log.push(l); } this.n = this.d.tl.length; this.at = ''; this.f.innerHTML = ''; if (!q) this.draw(); }
  get busy() { return !!this.tl || !!this.d?.tl && this.n < this.d.tl.length; }
  fly(mv) { this.f.innerHTML = mv.map(([s, k, z, n], i) => { const [a, b] = SIDE3[s].base, A = this.xy(a, b), B = this.xy(ZONE[z].x, ZONE[z].y), U = SIDE3[s].units[k], j = (i % 3 - 1) * 16; return `<i class="${campOf(s)}" style="--x0:${A[0]}px;--y0:${A[1]}px;--x1:${B[0] + j}px;--y1:${B[1] + (campOf(s) === 'RED' ? -20 : 20)}px;animation-delay:${i % 4 * .09}s"><img src="${U.im}" alt=""><b>${n}</b></i>`; }).join(''); setTimeout(() => { if (this.moved) this.f.innerHTML = ''; }, 2100); }
  boom(q) { const s = this.co.o.snd; if (q.k === 'sup') return s.tone(q.ok ? 660 : 240, .18, .07, 'sine'); s.noise(q.k === 'land' ? .7 : .45, q.k === 'air' ? 900 : 320, 70, .45); const [x, y] = this.xy(ZONE[q.z].x, ZONE[q.z].y), e = document.createElement('u'); e.style.cssText = `left:${x}px;top:${y}px`; this.f.append(e); setTimeout(() => e.remove(), 900); }
  // 一件事的文字；good 是對自己這一方好不好
  line(q) {
    const z = this.zn(q.z), R = (t, good) => ({ z, t, c: good === undefined ? '' : good === this.blue ? 'w' : 'l' }), me = q.me ? '（親自打）' : '';
    if (q.k === 'bm') return R(`東風-16 <b>${q.n}</b> 枚，攔下 <b>${q.cut}</b> 枚${q.dmg ? `，基地損壞 <b>${q.dmg}%</b>` : ''}${q.sam ? `，毀掉防空飛彈 <b>${q.sam}</b> 枚` : ''}${q.jet ? `，F-16V <b>${q.jet}</b> 架` : ''}`, q.cut * 2 >= q.n);
    if (q.k === 'air') return !q.r0 ? null : !q.b0 ? R(`殲-16 <b>${q.r0}</b> 架闖入，沒有飛機攔截${q.lr ? `，防空飛彈擊落 <b>${q.lr}</b> 架` : ''}`, false) : R(`空戰${me}　聯軍 <b>${q.b0}</b> 架對殲-16 <b>${q.r0}</b> 架，聯軍損失 <b>${q.lb}</b>，擊落 <b>${q.lr}</b>`, q.sup > 0 ? true : q.sup < 0 ? false : undefined);
    if (q.k === 'sea') return R(`登陸艦${me} <b>${q.n}</b> 艘，擊沉 <b>${q.k2}</b> 艘${q.n > q.k2 ? `，<b>${q.n - q.k2}</b> 艘上岸` : ''}`, q.k2 * 2 >= q.n);
    if (q.k === 'land') return q.f ? R(`灘頭戰${me}　${this.me === 'CN' ? '打下來了' : '守軍失守'}`, false) : R(q.t ? `灘頭戰${me}　守軍剩 <b>${q.g}</b>，登陸部隊剩 <b>${q.t}</b>` : `灘頭戰${me}　登陸部隊全滅，守軍剩 <b>${q.g}</b>`, !q.t ? true : undefined);
    if (q.k === 'hit') return R(`基地遭空襲，損壞 <b>${q.dmg}%</b>`, false); if (q.k === 'sup') return R(q.ok ? '補給送到台灣，飛彈和飛機補充' : q.why === 'cn' ? '補給被殲-16 擋住' : '沒有美軍戰機護送，補給沒到', !!q.ok); return null;
  }
  /* ---------- 地圖 ---------- */
  size() { const W = innerWidth, H = innerHeight, side = W > H, pw = side ? Math.min(400, W * .44) : 0; this.e.classList.toggle('sd', side); this.e.style.setProperty('--pw', pw + 'px'); const top = this.h.offsetHeight || 84, ph = side ? 0 : this.p.offsetHeight || 330, w = W - pw, h = Math.max(150, H - top - ph), bw = px(BOX[1]) - px(BOX[0]), bh = py(BOX[2]) - py(BOX[3]), S = this.S = Math.max(Math.min((w - 8) / bw, (h - 8) / bh), W / MAP.w * .8); this.ox = w / 2 - (px(BOX[0]) + bw / 2) * S; this.oy = top + h / 2 - (py(BOX[3]) + bh / 2) * S; this.img.style.transform = `translate(${this.ox}px,${this.oy}px) scale(${S})`; ZK.forEach((z, i) => { const [x, y] = this.xy(ZONE[z].x, ZONE[z].y), b = this.z.children[i], hw = 41; b.style.left = clamp(x, hw + 2, w - hw - 2) + 'px'; b.style.top = Math.min(y, H - ph - 36) + 'px'; }); }
  xy(lon, lat) { return [this.ox + px(lon) * this.S, this.oy + py(lat) * this.S]; }
  set(e, k, h) { if (this.ss[k] === h) return false; this.ss[k] = h; e.innerHTML = h; return true; }
  beat() { if (!this.on || !this.d) return; const b = this.e.querySelector('.tc'); if (!b) return; const n = Math.max(0, Math.ceil((this.end - Date.now()) / 1e3)), t = this.co.net?.ok ? n : '斷線'; if (b.textContent !== '' + t) b.textContent = t; b.classList.toggle('hot', n <= 10); }
  draw() {
    const d = this.d; if (!this.on || !d || !this.me) return; const me = this.me, plan = d.ph === 'plan', ok = d.ok.includes(me), foe = this.blue ? ['CN'] : ['TW', 'US'], timer = d.ph !== 'over' && d.ph !== 'fight';
    const F = s => Object.entries(SIDE3[s].units).map(([k, U]) => `<span>${sn(U)} <b>${d.st[s][k]}</b></span>`).join(''); let re = this.set(this.h, 'h', `<div class="t1"><button data-a="bye">${this.bye ? '確定離開？' : '離開'}</button><b>第 ${d.turn}／${TURNS} 回合</b>${timer ? '<em class="tc"></em>' : ''}<span class="to">${T3.map(s => `<i class="${campOf(s)}${s === me ? ' me' : ''}">${SIDE3[s].n}${plan ? d.ok.includes(s) ? ' ✓' : ' …' : ''}</i>`).join('')}</span></div><div class="te">${foe.map(s => `<p><strong>${foe.length > 1 ? SIDE3[s].n : '紅軍'}</strong>${F(s)}</p>`).join('')}</div>`);
    ZK.forEach((z, i) => { const Z = d.z[z], b = this.z.children[i], q = d.o[me][z] || {}, al = Object.keys(d.o).filter(s => s !== me && d.o[s][z]), down = Z?.f || z === 'oki' && d.oki <= 0; const h = `<b>${ZONE[z].n}</b>${down ? `<em>${this.me === 'CN' ? '打下了' : '失守'}</em>` : Z ? `<small>守軍 ${Z.g}${Z.t ? `<em>登陸 ${Z.t}</em>` : ''}</small>` : z === 'oki' ? `<small>基地 ${d.oki}%</small>` : '<small>補給線</small>'}${plan ? `<span>${Object.entries(q).map(([k, n]) => `<u><img src="${SIDE3[me].units[k].im}" alt="">${n}</u>`).join('')}${al.map(s => `<u class="al">${SIDE3[s].n} ${Object.values(d.o[s][z]).reduce((a, n) => a + n, 0)}</u>`).join('')}</span>` : ''}`; this.set(b, 'z' + z, h); b.className = `${plan && this.sel === z ? 'on' : ''} ${down ? 'dn' : ''} ${this.at === z ? 'war' : ''} ${Z?.t ? 'hot' : ''}`; });
    re = this.set(this.p, 'p', plan ? this.planUI(d, ok) : d.ph === 'over' && !this.busy ? this.overUI(d) : this.showUI(d)) || re; const L = this.p.querySelector('.tl'); if (L) L.scrollTop = 1e4; const H = this.p.offsetHeight + this.h.offsetHeight; if (H !== this.ph) { this.ph = H; this.size(); } this.beat();
  }
  planUI(d, ok) {
    const me = this.me, S = SIDE3[me], z = this.sel, q = d.o[me][z] || {}, down = d.z[z]?.f || z === 'oki' && d.oki <= 0, any = Object.values(d.o[me]).some(o => Object.keys(o).length); if (ok) return `<h3>命令已送出</h3><p class="tq">等${T3.filter(s => !d.ok.includes(s)).map(s => SIDE3[s].n).join('、') || '揭曉'}</p><button class="tu" data-a="undo">改命令</button>`;
    const row = ([k, U]) => { const go = canGo(me, k, z), n = q[k] || 0, f = this.free(k); return `<div class="tr${go && !down ? '' : ' no'}"><i style="background-image:url(${U.im})"></i><div><b>${U.n}</b><small>${go ? `${U.d}` : U.why}</small><small class="fr">剩 <b>${f}</b> ${U.u}</small></div>${go && !down ? `<button data-a="put" data-v="${k}" data-n="${-U.by}" aria-label="${U.n} 減少"${n ? '' : ' disabled'}>−</button><strong>${n}</strong><button data-a="put" data-v="${k}" data-n="${U.by}" aria-label="${U.n} 增加"${f ? '' : ' disabled'}>＋</button><button class="al" data-a="put" data-v="${k}" data-n="99" aria-label="${U.n} 全部派出"${f ? '' : ' disabled'}>全派</button>` : ''}</div>`; };
    return `<h3>${this.zn(z)}<small>${down ? me === 'CN' ? '已經打下，選別的地方' : '已失守，選別的地方' : d.turn === 1 && !any ? '點地圖換地點，按＋派兵' : z === 'east' ? me === 'CN' ? '擋住補給' : '守住，補給才到得了' : z === 'oki' ? me === 'CN' ? '打掉基地也算拿下一處' : '基地全毀就算失守' : ''}</small></h3><div class="tg">${Object.entries(S.units).map(row).join('')}</div>${dock({ a: 'staff', t: '自動安排', on: 1 }, { a: 'go', t: any ? '三方一起揭曉' : '先派兵', on: +any })}`;
  }
  showUI(d) {
    const p = d.pend, me = this.me, v = d.ph === 'vote' && p && !this.sit && (!this.busy || this.end - Date.now() < 14e3), T = this.log.map((l, i) => `<li class="${l.c}${i === this.log.length - 1 ? ' nw' : ''}"><i>${l.z}</i><span>${l.t}</span></li>`).join('') || '<li class="nw"><span>三方同時行動</span></li>';
    if (v) return `<h3 class="big">${this.zn(p.z)}${p.k === 'all' ? '登陸戰' : p.k === 'air' ? '空戰' : '灘頭戰'}<small>${p.k === 'all' ? this.blue ? `敵機 <em>${p.r}</em>　登陸艦 <em>${p.ship}</em>` : `敵機 <em>${p.b}</em>　守軍 <em>${p.g}</em>` : p.k === 'air' ? `聯軍 ${p.b} 架　${p.n > p.r ? '第一批' : ''}殲-16 <em>${p.rn || p.r}</em> 架${p.rn > p.r ? `，含後援 ${p.rn - p.r} 架` : ''}` : `紅軍登陸車 <em>${p.rn || p.r}</em> 輛`}</small></h3><p class="tq">${d.v[me] === 0 ? '等其他人決定' : p.k === 'all' ? `海陸空一起打，約 4 分半。你先坐${POSTN[TRI_POST[me]]}，可以換` : '有人按「親自打」，大家一起進戰場'}</p>${dock({ a: 'staff', t: '電腦算結果', on: +(d.v[me] === undefined) }, { a: 'go', t: '親自打', on: 1 })}`;
    return `<h3>${d.ph === 'fight' ? this.sit ? '台灣正在打灘頭戰' : '戰鬥進行中' : '揭曉'}<small>大陸已拿下 ${d.took}／${WIN} 處</small></h3><ol class="tl">${T}</ol>${d.ph === 'show' && !this.busy ? `<button class="go" data-a="go"${d.v[me] ? ' disabled' : ''}>${d.v[me] ? '等其他人' : '下一回合'}</button>` : ''}`;
  }
  overUI(d) { const w = d.over.w === campOf(this.me); return `<h3 class="big ${w ? 'w' : 'l'}">${w ? '你這一方獲勝' : '對方獲勝'}<small>${d.over.why}</small></h3><p class="tq">${this.me === 'CN' ? '還沒打下' : '守住'} ${LK.filter(z => !d.z[z].f).map(z => this.zn(z)).join('、') || '無'}　沖繩基地 ${d.oki}%　補給送到 ${d.sup} 次</p><button class="go" data-a="home">回到房間</button>`; }
}
