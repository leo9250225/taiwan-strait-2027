// 巷戰規則：不碰畫面，測試和之後的連線都跑同一份
import { ST, CITY, gp, gy } from './street-map.js';
import { lvN } from './scale.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), hyp = Math.hypot;
// sh 同時開火人數、aim 舉槍到開火幾秒、eh 每發打中機率、dm 傷害、go 前進多快、mk 隊友命中、dn 隊友中彈機率、ml 衝到面前幾秒出手
export const LV = { easy: { hp: 9, sh: 4, aim: 1.1, eh: 1, dm: 28, go: 1.27, mk: .07, dn: .06, ml: 1.35 }, mid: { hp: 8, sh: 5, aim: .95, eh: .68, dm: 21, go: 1.18, mk: .12, dn: .08, ml: 1.1 }, hard: { hp: 7, sh: 5, aim: .85, eh: .75, dm: 23, go: 1.2, mk: .18, dn: .1, ml: .9 } };
export const MAG = 30, ROF = .115, DRAG = 2.4, BLEED = 22;
export class StreetSim {
  // jav 帶來的標槍、n 上岸人數（中級的數字）
  constructor({ city = 'dadao', lv = 'mid', n = 15, jav = 1, rnd = Math.random } = {}) { Object.assign(this, { city, lv, rnd, jav }); this.C = CITY[city]; this.L = { ...LV[lv] }; this.L.eh *= this.C.ez?.[lv] ?? 1; this.L.sh += this.C.sh?.[lv] ?? 0; this.L.dm *= this.C.dm?.[lv] ?? 1; this.i = 0; this.left = lvN(n, lv); this.n0 = this.left; this.kills = 0; this.mates = [0, 1, 2].map(id => ({ id, st: 'ok' })); this.saved = 0; this.lost = 0; this.over = null; this.ev = []; this.ph = 'pick'; this.hist = []; this.safe = 0; }
  get opts() { return this.atk ? [this.lostK()] : this.C.line[this.i]; } get S() { return ST[this.k]; } get okm() { return this.mates.filter(m => m.st === 'ok'); }
  // 往前推進：守住後追擊，奪回上一條丟掉的街。敵兵躲在掩體後面，多幾個人來接應
  lostK(i = this.i) { return [...this.hist].reverse().find(h => this.C.line[i]?.includes(h[0]))?.[0] || this.C.line[i][0]; }
  get canAdv() { return !!this.over?.win && this.i > 0 && !this.C.evac && this.okm.length > 0; }
  adv() { if (!this.canAdv) return false; this.won = this.over; this.over = null; this.left = this.left + Math.round(lvN(5, this.lv)); this.n0 += Math.round(lvN(5, this.lv)); this.i--; this.atk = 1; this.ph = 'pick'; return true; }
  // 開始守一關：地點 k、位置 p
  begin(k = this.opts[0], p = 0) {
    this.k = k; this.p = ST[k].pos[p]; this.ph = 'play'; this.t = 0; this.hp = 100; this.mag = MAG; this.rl = 0; this.cd = 0; this.heat = 0; this.duck = 0; this.w = 'gun'; this.lock = 0; this.drag = 0; this.yaw = 0; this.pit = 0; this.need = Math.max(1, Math.ceil(this.left * .8)); this.k0 = 0; this.br = 0; this.dnt = 9; this.px = this.p.x; this.mv = null; this.stay = 0; this.was = 1; this.sw = 0; this.mel = 0;
    this.inn = 0; this.cap = ST[k].roof?.[this.lv]; const S = this.S, B = S.boat && !this.atk ? Math.ceil(this.left / 4) : 0; this.boats = Array.from({ length: B }, (_, i) => { const [x, z] = gp(S, ...S.sp[i % S.sp.length]); return { id: i, x, z1: z - 6, z: z - 44 - i * 26, st: 'in', n: Math.min(4, this.left - i * 4) }; });
    this.foes = Array.from({ length: this.left }, (_, i) => { const [x, z] = gp(S, ...S.sp[i % S.sp.length]); return { id: i, x: x + (this.rnd() - .5) * 1.2, z: z - (S.boat ? 0 : this.rnd() * 3), y: 0, hp: this.L.hp, r: -1, st: 'off', t: S.boat ? 1e9 : .5 + i * 1.7 * (1.1 - this.L.go * .2), b: S.boat ? Math.floor(i / 4) : -1 }; });
    if (this.atk) this.foes.forEach((f, i) => { const r = i % 3 ? 1 : 0, c = S.cov[r][i % S.cov[r].length], [x, z] = gp(S, c[0], c[1], c[3]); f.b = -1; f.t = i * .5; f.x = x; f.z = z - (c[2] ? .5 : 0); if (i < 6) { f.r = r; f.st = 'cov'; f.h = c[2] || 0; f.tx = f.x; f.tz = f.z; f.t = 1 + i * .6; } else { [f.x, f.z] = gp(S, ...S.sp[i % S.sp.length]); f.t = 5 + (i - 6) * 3; } });
  }
  get up() { return this.foes.filter(f => f.st !== 'off' && f.st !== 'down' && f.st !== 'in'); }
  get alive() { return this.foes.filter(f => f.st !== 'down' && f.st !== 'in').length; }
  // 敵兵胸口的高度；躲著的時候只露出一點
  low(f) { const h = Math.min(f.h || 0, .9); return f.st === 'cov' ? h ? -(1.6 - h) : -.42 : f.st === 'aim' || f.st === 'fire' ? h ? -Math.max(0, .75 - h) : -.42 : 0; }
  chest(f) { return 1.3 + this.low(f) + gy(this.S, f.x, f.z); }
  shown(f) { return f.st === 'off' || f.st === 'down' ? 0 : f.st === 'cov' ? f.h ? this.p.k === 'side' || this.p.k === 'hoop' ? .3 : .08 : .2 : f.st === 'run' ? .5 : .92; }
  dir(x, y, z) { const X = x - this.px, d = hyp(X, z); return [Math.atan2(X, -z), Math.atan2(y - this.S.H, d), d]; }
  // 跑位：換到左邊或右邊的掩體。跑的時候不能開火、容易中彈；到了以後，原本瞄準你的人要重新找你
  side(d) { const L = [...this.S.pos].sort((a, b) => a.x - b.x); return L[L.indexOf(this.p) + d]; }
  move(d) { const q = this.side(d); if (this.ph !== 'play' || this.mv || !q || this.duck > .9 && this.near()) return false; this.mv = q; this.stay = 0; this.ev.push({ t: 'move', d }); return true; }
  // 衝到面前的敵兵
  near() { return this.foes.find(f => f.st === 'mel') || this.foes.find(f => f.st === 'run' && f.r > 2 && f.z > -8.5); }
  // 準星對著某個敵兵時的命中率
  pk(f) { const [a, b, d] = this.dir(f.x, this.chest(f), f.z), Z = this.S, e = hyp((a - this.yaw) * d, (b - this.pit) * d * .75); return Math.min(.97, clamp(1.04 - d * (Z.roof ? .0025 : .0045), .45, .96) * Math.exp(-((e / (Z.tol || .62)) ** 2)) * this.shown(f) * this.p.hit * (1 - this.heat * .45)); }
  best() { let b = null, p = 0; for (const f of this.up) { const q = this.pk(f); if (q > p) { p = q; b = f; } } return [b, p]; }
  boatAt() { let b = null, m = .09; for (const o of this.boats) if (o.st === 'in') { const [a, , d] = this.dir(o.x, .4, o.z), e = Math.abs(a - this.yaw); if (d < 110 && e < m) { m = e; b = o; } } return b; }
  kill(f, by) { f.st = 'down'; f.t = 0; this.left--; this.kills++; this.k0++; this.ev.push({ t: 'kill', id: f.id, by }); }
  // I：yaw pit 瞄準、fire 開火、duck 躲、jav 拿標槍、drag 拖隊友
  step(dt, I) {
    if (this.ph !== 'play') return; const L = this.L, R = this.rnd; this.t += dt; this.yaw = I.yaw; this.pit = I.pit; const dragging = I.drag && this.mates.some(m => m.st === 'down'); this.duck = clamp(this.duck + (I.duck ? 7 : -5) * dt, 0, 1); if (this.mv) { const e = this.mv.x - this.px, v = 1.4 * dt; this.duck = 0; if (Math.abs(e) <= v) { this.px = this.mv.x; this.p = this.mv; this.mv = null; for (const f of this.foes) if (f.tg === 'me' && (f.st === 'aim' || f.st === 'fire')) { f.st = 'cov'; f.t = .7 + R(); } } else this.px += Math.sign(e) * v; } else this.stay += dt; const hid = this.duck > .6, tap = I.fire && !this.was, close = this.near(); this.was = I.fire; this.sw -= dt; if (close && tap && this.sw <= 0) { this.sw = .55; this.mel++; this.kill(close, 'mel'); this.ev.push({ t: 'mel', id: close.id }); } this.w = I.jav && this.jav > 0 ? 'jav' : 'gun'; this.cd -= dt; this.heat = Math.max(0, this.heat - dt * 1.1);
    if (this.rl > 0) { this.rl -= dt; if (this.rl <= 0) { this.mag = MAG; this.ev.push({ t: 'ready' }); } } else if (this.mag <= 0 || hid && this.mag < 18) { this.rl = 1.7; this.ev.push({ t: 'reload' }); }
    if (hid) this.hp = Math.min(100, this.hp + 9 * dt);
    if (this.w === 'jav') { const b = this.boatAt(); this.lock = b && !hid ? Math.min(1, this.lock + dt / .9) : Math.max(0, this.lock - dt * 2); if (I.fire && this.lock >= 1 && b && this.cd <= 0) { this.jav--; this.cd = 1.6; this.lock = 0; b.st = 'sunk'; const G = this.foes.filter(f => f.b === b.id); this.ev.push({ t: 'jav', x: b.x, z: b.z, n: G.length }); for (const f of G) this.kill(f, 'jav'); } }
    else if (I.fire && !close && !this.mv && !hid && !dragging && this.rl <= 0 && this.mag > 0 && this.cd <= 0) { this.cd = ROF; this.mag--; const [f, p] = this.best(); this.heat = Math.min(1, this.heat + .075); let hit = 0; if (f && R() < p) { hit = 1; if (--f.hp <= 0) this.kill(f, 'me'); else if (f.st === 'aim' || f.st === 'fire') { f.st = 'cov'; f.t = 1 + R(); } } this.ev.push({ t: 'shot', hit, id: f?.id }); }
    // 小艇靠岸，人才下得來
    for (const b of this.boats) if (b.st === 'in') { b.z += 5.2 * L.go * dt; if (b.z >= b.z1) { b.st = 'land'; this.foes.filter(f => f.b === b.id && f.st === 'off').forEach((f, i) => { f.t = i * .7; }); this.ev.push({ t: 'land', id: b.id }); } }
    const hot = this.foes.filter(f => f.st === 'aim' || f.st === 'fire').length, max = this.S.narrow ? 5 : 7; let n = hot;
    for (const f of this.foes) {
      if (f.st === 'in') continue; if (f.st === 'down') { f.t += dt; continue; } f.t -= dt;
      if (f.st === 'off') { if (f.t <= 0 && this.up.length < max) this.next(f); continue; }
      if (f.st === 'run') { if (f.r > 2 && !this.S.roof) f.tx = this.px + .25; const dx = f.tx - f.x, dz = f.tz - f.z, d = hyp(dx, dz), v = 3.6 * (this.S.fast || 1) * L.go * (f.r > 2 ? 1.25 : 1) * dt; if (d <= v) { f.x = f.tx; f.z = f.tz; if (f.r > 2 && this.S.roof) { f.st = 'in'; this.inn++; this.ev.push({ t: 'inside', n: this.cap - this.inn }); if (this.inn >= this.cap) { this.lose('in'); return; } continue; } if (f.r > 2) { f.st = 'mel'; f.t = L.ml; this.br++; this.ev.push({ t: 'breach', id: f.id }); continue; } f.st = 'cov'; f.t = .5 + R() * 1.6; } else { f.x += dx / d * v; f.z += dz / d * v; } continue; }
      if (f.st === 'mel') { f.x += clamp(this.px + .25 - f.x, -3 * dt, 3 * dt); if (f.t <= 0) { f.t = L.ml + .45; this.hp -= 32; this.ev.push({ t: 'struck', id: f.id }); if (this.hp <= 0) { this.lose('hit'); return; } } continue; }
      if (f.st === 'cov' && f.t <= 0) { if (R() < (this.atk ? .08 : .3) * L.go || !this.atk && f.r === 0 && R() < .35) this.next(f); else if (n < L.sh) { n++; f.st = 'aim'; f.t = L.aim * (.8 + R() * .5); f.tg = R() < .72 || !this.okm.length ? 'me' : 'mate'; this.ev.push({ t: 'aim', id: f.id, me: f.tg === 'me' }); } else f.t = .4 + R() * .8; }
      else if (f.st === 'aim' && f.t <= 0) { f.st = 'fire'; f.t = 1.1; f.s = 0; }
      else if (f.st === 'fire') { f.s -= dt; if (f.s <= 0) { f.s = .2; const d = hyp(f.x, f.z), ok = R() < L.eh * (this.S.eh || 1) * clamp(1.25 - d / 90, .6, 1.15) * this.p.ev * (this.mv ? 1.3 : 1 + clamp((this.stay - 10) / 20, 0, .4)) * (dragging ? .6 : 1); if (f.tg === 'me') { const h = ok && !hid; this.ev.push({ t: 'in', id: f.id, h }); if (h) { this.hp -= L.dm * (.8 + R() * .4); if (this.hp <= 0) { this.lose('hit'); return; } } } else { this.ev.push({ t: 'in', id: f.id, h: 0, m: 1 }); if (this.dnt <= 0 && R() < L.dn) { const m = this.okm[0]; if (m) { m.st = 'down'; m.t = BLEED; this.dnt = 16; this.drag = 0; this.ev.push({ t: 'mdown', id: m.id }); } } } } if (f.t <= 0) { f.st = 'cov'; f.t = 1.2 + R() * 1.8; } }
    }
    if (this.C.evac) { this.safe = Math.min(1, this.safe + dt / this.C.evac * (hot > 2 ? .75 : 1.15)); if (this.safe >= 1) return this.win(); }
    this.dnt -= dt; for (const m of this.mates) if (m.st === 'down') { if (dragging) { this.drag += dt / DRAG; if (this.drag >= 1) { m.st = 'safe'; this.saved++; this.drag = 0; this.ev.push({ t: 'saved', id: m.id }); } } else this.drag = Math.max(0, this.drag - dt); if (m.st === 'down' && (m.t -= dt) <= 0) { m.st = 'lost'; this.lost++; this.drag = 0; this.ev.push({ t: 'mlost', id: m.id }); } }
    for (const m of this.okm) { m.c = (m.c ?? 2 + R() * 3) - dt; if (m.c <= 0) { m.c = 2.2 + R() * 1.6; const U = this.up.filter(f => f.st !== 'cov'); const f = U[Math.floor(R() * U.length)]; if (f) { const h = R() < L.mk; this.ev.push({ t: 'mshot', id: m.id, f: f.id, h }); if (h) this.kill(f, 'mate'); } } }
    if (!this.C.evac && this.k0 >= this.need || !this.alive) { if (this.C.evac) this.safe = 1; this.win(); }
  }
  // 往前一排找空的掩體；第四排就是我方防線
  next(f) { const S = this.S; f.r++; if (f.r > 2 && S.roof) { [f.tx, f.tz] = gp(S, ...S.enter[f.x < 0 ? 0 : 1]); f.h = 0; } else if (f.r > 2) { f.tx = clamp(f.x * .5, -2.4, 2.4); f.tz = -5.9; } else { const T = S.cov[f.r].map(c => [...gp(S, c[0], c[1], c[3]), c[2]]).filter(c => !this.foes.some(o => o !== f && o.st !== 'down' && o.st !== 'off' && hyp(o.tx - c[0], o.tz - c[1]) < .6)), c = T[Math.floor(this.rnd() * T.length)] || gp(S, 800 + this.rnd() * 400, S.cov[f.r][0][1], S.cov[f.r][0][3]); f.tx = c[0]; f.tz = c[1] - (c[2] ? .5 : 0); f.h = c[2] || 0; } f.st = 'run'; f.t = 9; }
  win() { this.ph = 'done'; const run = this.alive; if (this.atk) this.took = (this.took || 0) + 1; this.atk = 0; this.over = { win: true, run }; this.hist.push([this.k, 1]); this.ev.push({ t: 'win', run }); }
  // 守不住：退到下一關，紅方多一艘小艇的人；沒有下一關就是失守
  lose(why) { this.atk = 0; this.won = null; this.hist.push([this.k, 0]); for (const m of this.mates) if (m.st === 'down') { if (why === 'back') { m.st = 'safe'; this.saved++; } else { m.st = 'lost'; this.lost++; } } this.i++; this.ev.push({ t: 'lose', why }); if (this.i >= this.C.line.length) { this.ph = 'done'; this.over = { win: false, why }; } else { this.left += why === 'back' ? 0 : Math.round(lvN(3, this.lv)); this.n0 += why === 'back' ? 0 : Math.round(lvN(3, this.lv)); this.ph = 'pick'; } }
  back() { if (this.ph === 'play' && this.i < this.C.line.length - 1) this.lose('back'); }
}
