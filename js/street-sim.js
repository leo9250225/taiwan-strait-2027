// 巷戰規則：不碰畫面，測試和之後的連線都跑同一份
import { ST, CITY, gp, gy } from './street-map.js';
import { lvN } from './scale.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), hyp = Math.hypot;
// sh 同時開火人數、aim 舉槍到開火幾秒、eh 每發打中機率、dm 傷害、go 前進多快、mk 隊友命中、dg 敵兵被打偏時閃開的機率、dn 隊友中彈機率、ml 衝到面前幾秒出手、rk 火箭筒 [每幾人一具, 兩發最少隔幾秒, 瞄準幾秒, 傷害]
export const LV = { easy: { hp: 9, sh: 4, aim: 1.1, eh: .55, dm: 28, go: 1.27, mk: .06, dg: .14, dn: .06, ml: 1.35, rk: [6, 13, 2.8, 30] }, mid: { hp: 8, sh: 5, aim: .95, eh: .36, dm: 21, go: 1.18, mk: .057, dg: .22, dn: .08, ml: 1.1, rk: [5, 10, 2.3, 36] }, hard: { hp: 7, sh: 5, aim: .85, eh: .32, dm: 23, go: 1.2, mk: .067, dg: .3, dn: .1, ml: .9, rk: [4, 8, 1.9, 42] } };
// 人數定勝敗：[敵兵人數, 打倒幾人守住, 我方倒幾人失守]；我方一班 6 人，你倒下由隊友接手
export const HC = { easy: [10, 7, 5], mid: [15, 11, 4], hard: [20, 16, 3] }, TEAM = 6;
export const MAG = 30, ROF = .115, DRAG = 2.4, BLEED = 22, ROLL = .55, REST = 3.2;
export class StreetSim {
  // jav 帶來的標槍、n 上岸人數（中級的數字）
  constructor({ city = 'dadao', lv = 'mid', n = 15, jav = 1, rnd = Math.random } = {}) { Object.assign(this, { city, lv, rnd, jav }); this.C = CITY[city]; this.L = { ...LV[lv] }; this.L.eh *= this.C.ez?.[lv] ?? 1; this.L.sh += this.C.sh?.[lv] ?? 0; this.L.dm *= this.C.dm?.[lv] ?? 1; this.i = 0; this.left = Math.max(3, Math.round(HC[lv][0] * n / 15)); this.goal = Math.max(2, Math.round(HC[lv][1] * n / 15)); this.lim = HC[lv][2]; this.downs = 0; this.n0 = this.left; this.kills = 0; this.mates = [0, 1, 2, 3, 4].map(id => ({ id, st: 'ok' })); this.saved = 0; this.lost = 0; this.over = null; this.ev = []; this.ph = 'pick'; this.hist = []; this.safe = 0; }
  get opts() { return this.atk ? [this.lostK()] : this.C.line[this.i]; } get S() { return ST[this.k]; } get okm() { return this.mates.filter(m => m.st === 'ok'); }
  // 往前推進：守住後追擊，奪回上一條丟掉的街。敵兵躲在掩體後面，多幾個人來接應
  lostK(i = this.i) { return [...this.hist].reverse().find(h => this.C.line[i]?.includes(h[0]))?.[0] || this.C.line[i][0]; }
  get canAdv() { return !!this.over?.win && this.i > 0 && !this.C.evac && this.okm.length > 0; }
  adv() { if (!this.canAdv) return false; this.won = this.over; this.over = null; this.left = this.left + Math.round(lvN(5, this.lv)); this.n0 += Math.round(lvN(5, this.lv)); this.goal = this.kills + Math.ceil(this.left * .6); this.i--; this.atk = 1; this.ph = 'pick'; return true; }
  // 開始守一關：地點 k、位置 p
  begin(k = this.opts[0], p = 0) {
    this.k = k; this.p = ST[k].pos[p]; this.ph = 'play'; this.t = 0; this.hp = 100; this.mag = MAG; this.rl = 0; this.cd = 0; this.heat = 0; this.duck = 0; this.w = 'gun'; this.lock = 0; this.drag = 0; this.yaw = 0; this.pit = 0; this.inv = 0; this.k0 = 0; this.br = 0; this.dnt = 9; this.px = this.p.x; this.mv = null; this.stay = 0; this.was = 1; this.sw = 0; this.mel = 0; this.pz = 0; this.tier = 0; this.fw = 0; this.rks = []; this.rkT = 7; this.ro = 0; this.roc = 0; this.ox = 0; this.lie = 0; this.pe = 0; this.help = 0; for (const m of this.mates) Object.assign(m, { x: 0, tx: 0, mt: 3 + m.id * 2.5 + this.rnd() * 3, run: 0 });
    { const Q = this.S.cov[1].map(c => -gp(this.S, c[0], c[1], c[3])[1]); this.leg = clamp((Q.reduce((a, b) => a + b, 0) / Q.length - 11.5) / 2, 2.2, 4.5); }
    const L0 = this.L.rk; this.inn = 0; this.cap = ST[k].roof?.[this.lv]; const S = this.S, B = S.boat && !this.atk ? Math.ceil(this.left / 4) : 0; this.boats = Array.from({ length: B }, (_, i) => { const [x, z] = gp(S, ...S.sp[i % S.sp.length]); return { id: i, x, z1: z - 6, z: z - 44 - i * 26, st: 'in', n: Math.min(4, this.left - i * 4) }; });
    this.foes = Array.from({ length: this.left }, (_, i) => { const [x, z] = gp(S, ...S.sp[i % S.sp.length]); return { id: i, x: x + (this.rnd() - .5) * 1.2, z: z - (S.boat ? 0 : this.rnd() * 3), y: 0, hp: this.L.hp, r: -1, st: 'off', t: S.boat ? 1e9 : .5 + i * 1.7 * (1.1 - this.L.go * .2), b: S.boat ? Math.floor(i / 4) : -1 }; });
    this.foes.forEach((f, i) => { f.rk = i % L0[0] === 2 ? 1 : 0; });
    if (this.atk) this.foes.forEach((f, i) => { const r = i % 3 ? 1 : 0, c = S.cov[r][i % S.cov[r].length], [x, z] = gp(S, c[0], c[1], c[3]); f.b = -1; f.t = i * .5; f.x = x; f.z = z - (c[2] ? .5 : 0); if (i < 6) { f.r = r; f.st = 'cov'; f.h = c[2] || 0; f.tx = f.x; f.tz = f.z; f.t = 1 + i * .6; } else { [f.x, f.z] = gp(S, ...S.sp[i % S.sp.length]); f.t = 5 + (i - 6) * 3; } });
  }
  get up() { return this.foes.filter(f => f.st !== 'off' && f.st !== 'down' && f.st !== 'in'); }
  get alive() { return this.foes.filter(f => f.st !== 'down' && f.st !== 'in').length; }
  // 敵兵胸口的高度；躲著的時候只露出一點
  low(f) { if (f.pr && f.st !== 'run' && f.st !== 'mel') return -.85; const h = Math.min(f.h || 0, .9); return f.st === 'cov' ? h ? -(1.6 - h) : -.42 : f.st === 'aim' || f.st === 'fire' ? h ? -Math.max(0, .75 - h) : -.42 : 0; }
  chest(f) { return 1.3 + this.low(f) + gy(this.S, f.x, f.z); }
  shown(f) { return f.dv > 0 && f.st !== 'down' ? .3 : this.vis(f); }
  // 敵兵閃躲：有掩體就縮回去，沒掩體或跑步中就往旁邊滾
  dodge(f) { if (f.dv > 0 || f.dcd > this.t || f.rkt || f.st === 'mel' || f.r > 2 || this.rnd() > this.L.dg) return; f.dcd = this.t + 4; if (f.st !== 'run' && f.h) { f.st = 'cov'; f.t = .8 + this.rnd(); } else { f.dv = .5; f.dd = f.x > this.px + 2.5 ? -1 : f.x < this.px - 2.5 ? 1 : this.rnd() < .5 ? -1 : 1; } this.ev.push({ t: 'dodge', id: f.id }); }
  vis(f) { return f.st === 'off' || f.st === 'down' ? 0 : f.st === 'cov' ? f.h ? this.p.k === 'side' || this.p.k === 'hoop' ? .3 : .08 : .2 : f.st === 'run' ? .5 : .92; }
  // 前進：全班往前衝到下一道掩體，靠太近的敵兵會往後退；越往前，越早把他們打退
  get canGo() { return this.ph === 'play' && this.tier < 2 && !this.S.roof && !this.mv && !this.fw; }
  forward() { if (!this.canGo || this.near() || this.mates.some(m => m.st === 'down')) return false; this.tier++; this.goal = Math.max(this.kills + 1, this.goal - 1); this.fw = 1; this.stay = 0; const z = -this.leg * this.tier - 10.6; for (const f of this.up) if (f.r < 3 && f.z > z || f.r < 3 && f.tz > z) { f.r = this.tier > 1 ? -1 : 0; f.rkt = 0; this.next(f); } this.ev.push({ t: 'fwd', n: this.tier }); return true; }
  // 再打倒幾人就守住、我方再倒幾人就失守
  get togo() { return Math.max(0, this.goal - this.kills); } get spare() { return Math.max(0, this.lim - this.downs); }
  dir(x, y, z) { z -= this.pz; const X = x - this.px, d = hyp(X, z); return [Math.atan2(X, -z), Math.atan2(y - this.S.H, d), d]; }
  // 跑位：換到左邊或右邊的掩體。跑的時候不能開火、容易中彈；到了以後，原本瞄準你的人要重新找你
  side(d) { const L = [...this.S.pos].sort((a, b) => a.x - b.x); return L[L.indexOf(this.p) + d]; }
  move(d) { const q = this.side(d); if (this.ph !== 'play' || this.mv || !q || this.duck > .9 && this.near()) return false; this.mv = q; this.stay = 0; this.ev.push({ t: 'move', d }); return true; }
  // 翻滾：往旁邊滾開，滾的時候很難打中，瞄準你的人要重新找你；ROLL 秒滾完，REST 秒後才能再滾
  get canRoll() { return this.ph === 'play' && this.roc <= 0 && !this.mv && !this.fw && !this.near(); }
  roll(d = 0) { if (!this.canRoll) return false; d = Math.sign(d) || (this.ox > 0 ? -1 : 1); if (d === this.ox) d = -d; this.ro = ROLL; this.roc = REST; this.rd = d; this.ox = this.ox ? 0 : d; this.stay = 0; this.ev.push({ t: 'roll', d }); return true; }
  // 這一發對你還有幾成機會：趴下、蹲著打不到；探頭射擊、翻滾只露出一點
  get open() { return this.ro > 0 ? .1 : this.lie > .6 ? 0 : this.duck > .6 ? this.pe > 0 ? .35 : 0 : 1; }
  // 衝到面前的敵兵
  near() { return this.foes.find(f => f.st === 'mel') || this.foes.find(f => f.st === 'run' && f.r > 2 && f.z > this.pz - 8.5); }
  // 準星對著某個敵兵時的命中率
  pk(f) { const [a, b, d] = this.dir(f.x, this.chest(f), f.z), Z = this.S, e = hyp((a - this.yaw) * d, (b - this.pit) * d * .75); return Math.min(.97, clamp(1.04 - d * (Z.roof ? .0025 : .0045), .45, .96) * Math.exp(-((e / (Z.tol || .62)) ** 2)) * this.shown(f) * this.p.hit * (1 - this.heat * .45) * [1, 1.2, 1.4][this.tier || 0] * (this.duck > .6 ? .8 : 1)); }
  best() { let b = null, p = 0; for (const f of this.up) { const q = this.pk(f); if (q > p) { p = q; b = f; } } return [b, p]; }
  boatAt() { let b = null, m = .09; for (const o of this.boats) if (o.st === 'in') { const [a, , d] = this.dir(o.x, .4, o.z), e = Math.abs(a - this.yaw); if (d < 110 && e < m) { m = e; b = o; } } return b; }
  kill(f, by) { f.st = 'down'; f.t = 0; this.left--; this.kills++; this.k0++; this.ev.push({ t: 'kill', id: f.id, by }); }
  // I：yaw pit 瞄準、fire 開火、duck 躲、jav 拿標槍、drag 拖隊友
  step(dt, I) {
    if (this.ph !== 'play') return; const L = this.L, R = this.rnd; this.t += dt; this.inv -= dt; this.yaw = I.yaw; this.pit = I.pit; const dragging = I.drag && this.mates.some(m => m.st === 'down'); this.duck = clamp(this.duck + (I.duck ? 7 : -5) * dt, 0, 1); this.lie = clamp(this.lie + (I.prone && !this.near() ? 5 : -3) * dt, 0, 1); this.pe -= dt; this.roc -= dt; if (this.ro > 0 && (this.ro -= dt) <= 0) for (const f of this.foes) if (f.tg === 'me' && !f.rkt && (f.st === 'aim' || f.st === 'fire')) { f.st = 'cov'; f.t = .5 + R() * .8; } if (this.mv || this.fw) { this.lie = 0; this.ox = 0; } if (this.mv) { const e = this.mv.x - this.px, v = 1.4 * dt; this.duck = 0; if (Math.abs(e) <= v) { this.px = this.mv.x; this.p = this.mv; this.mv = null; for (const f of this.foes) if (f.tg === 'me' && (f.st === 'aim' || f.st === 'fire')) { f.st = 'cov'; f.t = .7 + R(); } } else this.px += Math.sign(e) * v; } else if (this.fw) { this.duck = 0; const z = -this.leg * this.tier; this.pz = Math.max(z, this.pz - 3.1 * dt); if (this.pz <= z) { this.fw = 0; for (const f of this.foes) if (f.tg === 'me' && f.st === 'aim' && !f.rkt) { f.st = 'cov'; f.t = .8 + R(); } this.ev.push({ t: 'there', n: this.tier }); } } else this.stay += dt; const flat = this.lie > .6, hid = flat || this.duck > .6, tap = I.fire && !this.was, close = this.near(); this.was = I.fire; this.sw -= dt; if (close && tap && this.sw <= 0) { this.sw = .55; this.mel++; this.kill(close, 'mel'); this.ev.push({ t: 'mel', id: close.id }); } this.w = I.jav && this.jav > 0 ? 'jav' : 'gun'; this.cd -= dt; this.heat = Math.max(0, this.heat - dt * 1.1);
    if (this.rl > 0) { this.rl -= dt; if (this.rl <= 0) { this.mag = MAG; this.ev.push({ t: 'ready' }); } } else if (this.mag <= 0 || hid && this.mag < 18 && !I.fire) { this.rl = 1.7; this.ev.push({ t: 'reload' }); }
    if (hid) this.hp = Math.min(100, this.hp + (flat ? 14 : this.pe > 0 ? 0 : 9) * dt);
    if (this.w === 'jav') { const b = this.boatAt(); this.lock = b && !hid ? Math.min(1, this.lock + dt / .9) : Math.max(0, this.lock - dt * 2); if (I.fire && this.lock >= 1 && b && this.cd <= 0) { this.jav--; this.cd = 1.6; this.lock = 0; b.st = 'sunk'; const G = this.foes.filter(f => f.b === b.id); this.ev.push({ t: 'jav', x: b.x, z: b.z, n: G.length }); for (const f of G) this.kill(f, 'jav'); } }
    else if (I.fire && !close && !this.mv && !this.fw && !flat && this.ro <= 0 && !dragging && this.rl <= 0 && this.mag > 0 && this.cd <= 0) { this.cd = ROF; this.mag--; if (hid) this.pe = .45; const [f, p] = this.best(); this.heat = Math.min(1, this.heat + .075); let hit = 0; if (f && R() < p) { hit = 1; if (--f.hp <= 0) this.kill(f, 'me'); else if (f.st === 'aim' || f.st === 'fire') { f.st = 'cov'; f.t = 1 + R(); } } else if (f && p > .15) this.dodge(f); this.ev.push({ t: 'shot', hit, id: f?.id }); }
    // 小艇靠岸，人才下得來
    for (const b of this.boats) if (b.st === 'in') { b.z += 5.2 * L.go * dt; if (b.z >= b.z1) { b.st = 'land'; this.foes.filter(f => f.b === b.id && f.st === 'off').forEach((f, i) => { f.t = i * .7; }); this.ev.push({ t: 'land', id: b.id }); } }
    const hot = this.foes.filter(f => f.st === 'aim' || f.st === 'fire').length, max = this.S.narrow ? 5 : 7; let n = hot;
    for (const f of this.foes) {
      if (f.st === 'in') continue; if (f.st === 'down') { f.t += dt; continue; } if (f.dv > 0) { f.dv -= dt; const m = f.dd * 2.6 * dt; f.x += m; if (f.st !== 'run') { f.tx += m; if (f.dv <= 0) { f.pr = 1; f.st = 'cov'; f.t = .5 + R(); } } continue; } f.t -= dt;
      if (f.st === 'off') { if (f.t <= 0 && this.up.length < max) this.next(f); continue; }
      if (f.st === 'run') { f.pr = 0; if (f.r > 2 && !this.S.roof) { f.tx = this.px + .25; f.tz = this.pz - 5.9; } const dx = f.tx - f.x, dz = f.tz - f.z, d = hyp(dx, dz), v = 3.6 * (this.S.fast || 1) * L.go * (f.r > 2 ? 1.25 : 1) * dt; if (d <= v) { f.x = f.tx; f.z = f.tz; if (f.r > 2 && this.S.roof) { f.st = 'in'; this.inn++; this.ev.push({ t: 'inside', n: this.cap - this.inn }); if (this.inn >= this.cap) { this.lose('in'); return; } continue; } if (f.r > 2) { f.st = 'mel'; f.t = L.ml; this.br++; this.ev.push({ t: 'breach', id: f.id }); continue; } f.st = 'cov'; f.t = .5 + R() * 1.6; } else { f.x += dx / d * v; f.z += dz / d * v; } continue; }
      if (f.st === 'mel') { f.x += clamp(this.px + .25 - f.x, -3 * dt, 3 * dt); if (f.t <= 0) { f.t = L.ml + .45; this.hp -= 32; this.ev.push({ t: 'struck', id: f.id }); if (this.hp <= 0) { this.fall('hit'); return; } } continue; }
      if (f.st === 'cov' && f.t <= 0) { if (f.sh && !this.S.roof && R() < .25) { f.sh = 0; f.r--; this.next(f); } else if (R() < (this.atk ? .08 : .3) * L.go || !this.atk && f.r === 0 && R() < .35) this.next(f); else if (f.rk && this.rkT <= 0) { f.rkt = 1; f.st = 'aim'; f.t = L.rk[2]; f.tg = R() < .8 || !this.okm.length ? 'me' : 'mate'; this.rkT = L.rk[1] + L.rk[2]; this.ev.push({ t: 'rkaim', id: f.id, me: f.tg === 'me' }); } else if (n < L.sh) { n++; f.st = 'aim'; f.rkt = 0; f.t = L.aim * (.8 + R() * .5); f.tg = R() < .86 || !this.okm.length ? 'me' : 'mate'; this.ev.push({ t: 'aim', id: f.id, me: f.tg === 'me' }); } else f.t = .4 + R() * .8; }
      else if (f.st === 'aim' && f.t <= 0 && f.rkt) { f.rkt = 0; f.st = 'cov'; f.t = 2.5 + R() * 2; const d = hyp(f.x - this.px, f.z - this.pz); this.rks.push({ id: f.id, x: f.x, y: this.chest(f) + .3, z: f.z, t: 0, T: .45 + d / 42, me: f.tg === 'me' }); this.ev.push({ t: 'rkgo', id: f.id }); }
      else if (f.st === 'aim' && f.t <= 0) { f.st = 'fire'; f.t = 1.4; f.s = 0; }
      else if (f.st === 'fire') { f.s -= dt; if (f.s <= 0) { f.s = .16; const d = hyp(f.x, f.z - this.pz), ok = R() < L.eh * [1, 1.3, 1.7][this.tier] * (this.S.eh || 1) * clamp(1.25 - d / 90, .6, 1.15) * this.p.ev * (this.mv || this.fw ? .85 : 1 + clamp((this.stay - 10) / 20, 0, .4)) * (dragging ? .6 : 1); if (f.tg === 'me') { const h = ok && this.inv <= 0 && R() < this.open; this.ev.push({ t: 'in', id: f.id, h }); if (h) { this.hp -= L.dm * (.8 + R() * .4); if (this.hp <= 0) { this.fall('hit'); return; } } } else { this.ev.push({ t: 'in', id: f.id, h: 0, m: 1 }); { const q = this.okm[f.id % Math.max(1, this.okm.length)]; if (q) q.dk = 1.3; } if (this.dnt <= 0 && R() < L.dn * .4) { const m = this.okm[0]; if (m && this.mdn(m)) return; } } } if (f.t <= 0) { f.st = 'cov'; f.t = .8 + R() * 1.4; f.sh = 1; } }
    }
    if (this.C.evac) { this.safe = Math.min(1, this.safe + dt / this.C.evac * (hot > 2 ? .75 : 1.15)); if (this.safe >= 1) return this.win(); }
    // 火箭彈：看得到它飛過來，躲好只會震一下
    this.rkT -= dt; for (const q of this.rks) if ((q.t += dt) >= q.T) { q.done = 1; const mv = this.mv || this.fw, hurt = !q.me ? 0 : flat ? 3 : hid ? 14 : this.ro > 0 ? 6 : mv && R() < .6 ? 6 : L.rk[3]; this.ev.push({ t: 'rkhit', me: q.me, h: hurt > 14 }); if (q.me) { if (this.inv <= 0) this.hp -= hurt; this.stay = Math.max(this.stay, 15); if (this.hp <= 0) { this.rks = this.rks.filter(o => !o.done); this.fall('rk'); return; } } else if (this.dnt <= 0 && R() < .3 && this.okm.length) { const m = this.okm[Math.floor(R() * this.okm.length)]; if (this.mdn(m)) return; } } this.rks = this.rks.filter(q => !q.done);
    // 隊友會自己救人：你沒空的時候，另一個人去拖
    { const dn = this.mates.find(m => m.st === 'down'), hp = !!dn && !dragging && dn.t < BLEED - 6 && this.okm.length > 0; if (hp !== !!this.help) { this.help = hp ? this.okm[0].id + 1 : 0; if (hp) this.ev.push({ t: 'help' }); } }
    this.dnt -= dt; for (const m of this.mates) if (m.st === 'down') { if (dragging || this.help) { this.drag += dt / DRAG * (dragging ? 1 : .32); if (this.drag >= 1) { m.st = 'safe'; this.saved++; this.drag = 0; this.ev.push({ t: 'saved', id: m.id }); } } else this.drag = Math.max(0, this.drag - dt); if (m.st === 'down' && (m.t -= dt) <= 0) { m.st = 'lost'; this.lost++; this.drag = 0; this.ev.push({ t: 'mlost', id: m.id }); } }
    // 隊友：自己換位置、互相掩護。先打衝過來的，再打扛火箭筒的；沒打中也能把對方壓回掩體
    for (const m of this.okm) {
      if (m.x !== m.tx) { const e = m.tx - m.x, v = 2.6 * dt; m.x = Math.abs(e) <= v ? m.tx : m.x + Math.sign(e) * v; continue; } if ((m.mt -= dt) <= 0) { m.mt = 6 + R() * 6; if (this.help !== m.id + 1) m.tx = (R() - .5) * .8; } if (this.help === m.id + 1) continue;
      if (m.dk > 0) { m.dk -= dt; continue; } m.c = (m.c ?? 2 + R() * 3) - dt; if (m.c <= 0) { m.c = 1.8 + R() * 1.6; const U = this.up.filter(f => f.st !== 'cov'), f = U.find(f => f.r > 2) || U.find(f => f.rkt) || U[Math.floor(R() * U.length)]; if (f) { const h = R() < L.mk * (1 + this.tier * .15) * (f.r > 2 || this.fw ? 1.6 : 1), s = !h && (f.st === 'aim' || f.st === 'fire') && !f.rkt && R() < .12; this.ev.push({ t: 'mshot', id: m.id, f: f.id, h }); if (h) { this.mk = (this.mk || 0) + 1; this.kill(f, 'mate'); } else if (s) { f.st = 'cov'; f.t = 1 + R(); } } }
    }
    if (this.kills >= this.goal || !this.alive) { if (this.C.evac) this.safe = 1; this.win(); }
  }
  // 往前一排找空的掩體；第四排就是我方防線
  next(f) { const S = this.S; f.r++; while (f.r > 0 && f.r < 3 && !S.cov[f.r].some(c => gp(S, c[0], c[1], c[3])[1] < this.pz - (this.fw ? this.leg : 0) - 10.6)) f.r++; if (f.r > 2 && S.roof) { [f.tx, f.tz] = gp(S, ...S.enter[f.x < 0 ? 0 : 1]); f.h = 0; } else if (f.r > 2) { f.tx = clamp(f.x * .5, -2.4, 2.4); f.tz = this.pz - 5.9; } else { const T = S.cov[f.r].map(c => [...gp(S, c[0], c[1], c[3]), c[2]]).filter(c => (S.roof || c[1] < this.pz - (this.fw ? this.leg : 0) - 10.6) && !this.foes.some(o => o !== f && o.st !== 'down' && o.st !== 'off' && hyp(o.tx - c[0], o.tz - c[1]) < .6)), c = T[Math.floor(this.rnd() * T.length)] || gp(S, 800 + this.rnd() * 400, S.cov[f.r][0][1], S.cov[f.r][0][3]); f.tx = c[0]; f.tz = c[1] - (c[2] ? .5 : 0); f.h = c[2] || 0; } f.st = 'run'; f.t = 9; }
  win() { this.ph = 'done'; const run = this.alive; if (this.atk) this.took = (this.took || 0) + 1; this.atk = 0; this.over = { win: true, run }; this.hist.push([this.k, 1]); this.ev.push({ t: 'win', run }); }
  // 隊友倒下：算我方一人，到上限就失守
  mdn(m) { m.st = 'down'; m.t = BLEED; this.dnt = 34; this.drag = 0; this.downs++; this.ev.push({ t: 'mdown', id: m.id }); if (this.downs < this.lim) return false; this.lose('men'); return true; }
  // 你倒下：算我方一人。還有人就由隊友接手；前面的街守不住，退到下一條，最後一條就原地接手
  fall(why) {
    this.downs++; this.hp = 0; const m = this.okm.at(-1); if (this.downs >= this.lim || !m) { this.lost++; return this.lose('men'); } if (this.okm.length > 1) this.saved++; else this.lost++; m.st = 'you'; if (this.i < this.C.line.length - 1) return this.lose(why);
    this.hp = 100; this.inv = 2.5; this.mag = MAG; this.rl = 0; this.heat = 0; this.mv = null; this.fw = 0; this.stay = 0; this.pz = -this.leg * this.tier * (this.S.roof ? 0 : 1); for (const f of this.foes) if (f.tg === 'me' && (f.st === 'aim' || f.st === 'fire')) { f.st = 'cov'; f.t = 1 + this.rnd(); } else if (f.st === 'mel' || f.st === 'run' && f.r > 2) { f.r = 0; this.next(f); } this.ev.push({ t: 'swap', why });
  }
  // 這條街守不住：退到下一關；沒有下一關，或我方倒下的人到上限，就是失守
  lose(why) { this.atk = 0; this.won = null; this.hist.push([this.k, 0]); for (const m of this.mates) if (m.st === 'down') { if (why !== 'men') { m.st = 'safe'; this.saved++; } else { m.st = 'lost'; this.lost++; } } this.i++; this.ev.push({ t: 'lose', why }); if (this.i >= this.C.line.length || this.downs >= this.lim) { this.ph = 'done'; this.over = { win: false, why }; } else { this.ph = 'pick'; } }
  back() { if (this.ph === 'play' && this.i < this.C.line.length - 1) this.lose('back'); }
}
