// 第三場面的模擬核心。座標用經緯度，時間用秒。不碰畫面，可單獨測試。
const dist = (a, b) => Math.hypot((a.x - b.x) * .91, a.y - b.y);
export class Sim {
  constructor(def, st, rnd = Math.random) {
    this.d = def; this.R = rnd; this.t = 0; this.wave = 0; this.integrity = def.integrity; this.supply = def.supply.start; this.hours = st.Coalition_Response_Hours; this.ac = st.Initial_Air_Control; this.strain = st.Resource_Strain; this.alert = st.Global_Alert; this.ammoK = .65 + .35 * (st.Red_Ammo_Stockpile ?? 100) / 100; this.enK = .7 + .3 * (st.Blue_Energy_Level ?? 100) / 100; this.usHP = st.US_Carrier_HP ?? 100; if ((st.CN_Carrier_HP ?? 100) < 70) this.ac = Math.max(0, this.ac - 15); const td = { DAMAGED: [.7, .85], FATIGUED: [1, .75] }[st.Taiwan_Air_Defense] || [1, 1];
    this.blue = []; this.red = []; this.shots = []; this.fx = []; this.log = []; this.q = []; this.mission = null; this.killzoneAuto = true; this.over = null; this.nextWave = 4; this.stats = { intercept: 0, leak: 0, sunk: 0, landed: 0, salvos: 0 }; this.id = 0;
    for (const u of def.blue) if (u.deploy && u.id !== 'csg') u.deploy.forEach((p, i) => this.blue.push({ id: ++this.id, k: u.id, n: i, u, x: p[0], y: p[1], hx: p[0], hy: p[1], hp: u.id === 'shield' ? u.stats.hp * td[0] : u.stats.hp, ammo: u.id === 'shield' ? Math.round(u.stats.ammo * td[1]) : u.stats.ammo, cd: 0, exposed: 0 }));
  }
  say(t, side) { this.log.push({ t: this.t, text: t, side }); }
  def(k) { return this.d.blue.find(u => u.id === k); }
  jam() { let j = 0; for (const r of this.red) if (r.k === 'ew') j += this.d.red.ew.jam; if (this.mission === 'ew') j *= .15; return Math.min(.5, j); }
  boom(x, y, r = 1, c = 0) { this.fx.push({ x, y, r, c, t: 0 }); }
  spawnWave() {
    const w = this.d.waves.list[this.wave++], R = this.R, press = (1.12 + this.ac / 180) * (.52 + this.alert / 190) * (1 - Math.max(0, this.strain - 20) / 200) * this.ammoK; this.say(`紅方第 ${this.wave} 波攻勢`, 'r');
    const put = (k, x, y, o = {}) => { const D = this.d.red[k]; this.red.push({ id: ++this.id, k, x, y, hp: D.hp || 1, max: D.hp || 1, seen: k !== 'sub', cd: 6 + R() * 6, ...o }); };
    for (const k of ['drone', 'df16', 'df17']) { const n = Math.round((w[k] || 0) * press); for (let i = 0; i < n; i++) this.q.push({ s: R() * 13, f: () => { const y = 24.2 + R() * 2; put(k, 117.6 + (y - 24.2) * .75 + R() * .3, y, { tgt: this.pick() }); } }); }
    for (const k of ['landing', 'escort']) for (let i = 0; i < (w[k] || 0); i++) { const b = [[120.95, 25], [120.5, 24.3], [120.1, 23.5], [120.2, 22.8]][(this.wave + i * (k === 'escort' ? 2 : 1)) % 4]; put(k, 118.6 + R() * .5 - (b[1] < 24 ? .5 : 0), b[1] + .35 + R() * .3, { gx: b[0] - (k === 'escort' ? .5 : 0), gy: b[1] }); }
    for (let i = 0; i < (w.sub || 0); i++) put('sub', 122.3 + R(), 21.6, { gx: 122.9, gy: 23.2 }); for (let i = 0; i < (w.ew || 0); i++) { put('ew', 118.4, 24.4 + i, { a: R() * 6 }); this.say('殲-16D 電戰機升空，攔截率下降', 'r'); }
  }
  pick() { const o = this.blue.filter(b => b.hp > 0 && (b.k === 'shield' || (b.k === 'killzone' && b.exposed > 0))); if (this.R() < .34 && o.length) return o[this.R() * o.length | 0]; return { city: 1, x: 120.6 + this.R() * .9, y: 23 + this.R() * 1.9 }; }
  hurtRed(r, d) { if (r.dead) return; r.hp -= d; if (r.hp <= 0) { r.dead = 1; this.boom(r.x, r.y, r.k === 'landing' || r.k === 'escort' ? 2.4 : 1, 1); if (['landing', 'escort', 'sub'].includes(r.k)) { this.stats.sunk++; this.say(`擊沉${this.d.red[r.k].name}`, 'b'); } } }
  salvo(b, t, n, dmg, hit) { this.stats.salvos++; for (let i = 0; i < n; i++) this.q.push({ s: i * .14, f: () => this.shots.push({ x: b.x, y: b.y, tgt: t, v: .85, dmg, hit: hit - (this.d.red[t.k].defense || 0) * .6, side: 'b', b: (this.R() - .5) * .5 }) }); }
  // 玩家指令
  resupply(id) { const b = this.blue.find(b => b.id === id), s = this.d.supply; if (!b || b.hp <= 0 || this.supply < s.resupplyCost || b.ammo >= b.u.stats.ammoMax) return false; this.supply -= s.resupplyCost; b.ammo = Math.min(b.u.stats.ammoMax, b.ammo + s.resupplyAmmo); return true; }
  repair() { const s = this.d.supply; if (this.supply < s.repairCost || this.integrity >= 100) return false; this.supply -= s.repairCost; this.integrity = Math.min(100, this.integrity + s.repair); return true; }
  order(id, tid) { const b = this.blue.find(b => b.id === id), t = this.red.find(r => r.id === tid); if (!b || !t || b.k !== 'corvette' || b.hp <= 0 || !['landing', 'escort'].includes(t.k)) return false; b.tgt = t; return true; }
  setMission(m) { if (!this.csg?.on) return false; this.mission = this.mission === m ? null : m; return true; }
  step(dt) {
    if (this.over) return; const d = this.d, R = this.R; this.t += dt; this.supply = Math.min(d.supply.max, this.supply + d.supply.perSecond * this.enK * dt);
    if (this.q.length) { const due = []; this.q = this.q.filter(x => (x.s -= dt) > 0 || !due.push(x)); due.forEach(x => x.f()); }
    if (this.wave < d.waves.list.length && (this.nextWave -= dt) <= 0) { this.nextWave = d.waves.every; this.spawnWave(); }
    // 觸發：倒數歸零 → 打擊群進場
    if (this.hours > 0) this.hours = Math.max(0, this.hours - dt / d.secondsPerHour);
    if (this.hours <= 0 && !this.csg) { const u = this.def('csg'); this.csg = { id: ++this.id, k: 'csg', u, x: u.deploy[0][0], y: u.deploy[0][1], hp: u.stats.hp * Math.max(.35, this.usHP / 100), cd: 0, sc: 6, n: 0 }; this.blue.push(this.csg); this.say('美軍航母打擊群自台灣東部海域進場', 'b'); }
    const jam = this.jam(), air = 1.08 - this.ac / 420;
    if (this.mission === 'cap') this.ac = Math.max(0, this.ac - 1.7 * dt); else if (this.csg?.on) this.ac = Math.max(0, this.ac - .25 * dt);
    const incoming = this.red.filter(r => !r.dead && (r.k === 'drone' || r.k === 'df16' || r.k === 'df17'));
    for (const b of this.blue) {
      if (b.hp <= 0) continue; const S = b.u.stats; b.cd -= dt; b.exposed = Math.max(0, b.exposed - dt);
      if (b.k === 'shield') { b.ammo = Math.max(0, b.ammo - S.drainPerSecond * dt); if (b.cd <= 0 && b.ammo >= 1) { const t = incoming.filter(r => !r.lock && dist(r, b) < S.range).sort((p, q) => dist(p, p.tgt) - dist(q, q.tgt))[0]; if (t) { b.ammo--; b.cd = S.reload; t.lock = 1; this.shots.push({ x: b.x, y: b.y, tgt: t, v: 1.9, hit: S.hit[t.k] * (1 - jam) * air, side: 'b', aa: 1, b: 0 }); } } }
      if (b.k === 'killzone' && b.cd <= 0 && this.killzoneAuto) { const t = this.red.filter(r => !r.dead && (r.k === 'landing' || r.k === 'escort') && dist(r, b) < S.range).sort((p, q) => (q.k === 'landing') - (p.k === 'landing') || dist(p, b) - dist(q, b))[0]; if (t) { b.cd = S.reload; b.exposed = S.exposed; this.salvo(b, t, S.salvo, S.damage, S.hit * (1 - jam * .4)); this.say('反艦殺傷區飽和齊射', 'b'); } }
      if (b.k === 'corvette') { if (b.tgt?.dead) b.tgt = null; const go = b.tgt && b.cd <= 0 ? b.tgt : { x: b.hx, y: b.hy }, D = dist(go, b); if (b.tgt && b.cd <= 0 && D < S.range) { this.salvo(b, b.tgt, S.salvo, S.damage, S.hit); b.cd = S.reload; this.say('沱江級突擊齊射', 'b'); } else if (D > .03) { const v = Math.min(D, S.speed * dt) / D; b.dx = go.x - b.x; b.dy = go.y - b.y; b.x += b.dx * v; b.y += b.dy * v; } if (b.cd > 0 && D < .05) b.hp = Math.min(S.hp, b.hp + 2 * dt); }
      if (b.k === 'csg') {
        const st = b.u.station, D = Math.hypot(st[0] - b.x, st[1] - b.y); if (D > .05) { b.x += (st[0] - b.x) / D * S.speed * dt; b.y += (st[1] - b.y) / D * S.speed * dt; } if (!b.on && D < 2.2) { b.on = 1; this.mission = 'cap'; this.say('聯軍空中聯隊就位，預設執行制空', 'b'); }
        if (b.on) { if (b.cd <= 0) { const t = incoming.filter(r => !r.lock && dist(r, b) < S.range)[0]; if (t) { b.cd = S.reload; t.lock = 1; this.shots.push({ x: b.x, y: b.y, tgt: t, v: 2.2, hit: S.hit * (1 - jam), side: 'b', aa: 1, b: 0 }); } } if ((b.sc -= dt) < 0) { b.sc = S.strikeEvery; const t = this.red.filter(r => !r.dead && (r.k === 'landing' || r.k === 'escort')).sort((p, q) => dist(p, b) - dist(q, b))[0]; if (t) this.shots.push({ x: b.x, y: b.y, tgt: t, v: .95, dmg: S.strikeDamage, hit: .8, side: 'b', b: .3 }); } }
      }
    }
    for (const r of this.red) {
      if (r.dead) continue; const D = d.red[r.k]; r.cd -= dt;
      if (r.tgt) { const L = dist(r.tgt, r), v = D.speed * dt; if (L <= v + .02) { r.dead = 1; this.stats.leak++; this.boom(r.tgt.x, r.tgt.y, 1.5, 0); if (r.tgt.city || r.tgt.hp <= 0) this.integrity -= D.damage; else { r.tgt.hp -= D.damage * 3; this.integrity -= D.damage * .3; if (r.tgt.hp <= 0) this.say(`${r.tgt.u.name}陣地遭摧毀`, 'r'); } } else { r.x += (r.tgt.x - r.x) / L * v; r.y += (r.tgt.y - r.y) / L * v; } }
      else if (r.k === 'ew') { r.a += dt * .3; r.x = 118.5 + Math.cos(r.a) * .4; r.y = 24.6 + Math.sin(r.a) * .5; r.life = (r.life || 0) + dt; if (this.mission === 'ew' && (r.hp -= dt / 14) <= 0) { r.dead = 1; this.boom(r.x, r.y, 1, 1); this.say('F-35C 擊落殲-16D 電戰機', 'b'); } else if (r.life > 55) r.dead = 1; }
      else { const L = Math.hypot(r.gx - r.x, r.gy - r.y); if (L > .04) { r.x += (r.gx - r.x) / L * D.speed * dt; r.y += (r.gy - r.y) / L * D.speed * dt; } else if (r.k === 'landing') { r.dead = 1; this.integrity -= D.damage; this.stats.landed++; this.boom(r.x, r.y, 2, 0); this.say('071 型登陸艦搶灘成功', 'r'); }
        if (r.k === 'escort' && r.cd < 0) { r.cd = 3.4; const c = this.blue.find(b => b.k === 'corvette' && b.hp > 0 && dist(b, r) < .75); if (c) this.shots.push({ x: r.x, y: r.y, tgt: c, v: 1, dmg: 22, hit: 1 - c.u.stats.evasion, side: 'r', b: 0 }); r.life = (r.life || 0) + 3.4; if (r.life > 95) { r.dead = 1; this.say('054A 型護衛艦撤離', 'b'); } }
        if (r.k === 'sub') { if (this.mission === 'asw') { r.seen = 1; r.hp -= dt * 7; if (r.hp <= 0) { r.hp = 1; this.hurtRed(r, 2); } } if (r.cd < 0) { r.cd = 9; const t = this.csg?.hp > 0 && dist(this.csg, r) < 1.8 ? this.csg : this.blue.find(b => b.k === 'corvette' && b.hp > 0 && dist(b, r) < 1.6); if (t) { r.seen = 1; this.shots.push({ x: r.x, y: r.y, tgt: t, v: .5, dmg: 26, hit: .8 * (1 - (t.u.stats.evasion || 0) * .6), side: 'r', b: 0 }); } r.life = (r.life || 0) + 9; if (r.life > 90) r.dead = 1; } } }
    }
    for (const s of this.shots) { const L = dist(s.tgt, s), v = s.v * dt; if ((s.tgt.dead || (s.side === 'r' && s.tgt.hp <= 0)) || L <= v + .02) { s.x_ = 1; if (s.tgt.dead) continue; const ok = R() < s.hit; if (s.side === 'r') { if (ok) { s.tgt.hp -= s.dmg; this.boom(s.tgt.x, s.tgt.y, 1.3, 0); if (s.tgt.hp <= 0) this.say(`${s.tgt.u.name}失去戰力`, 'r'); } } else if (s.aa) { if (ok) { this.stats.intercept++; s.tgt.dead = 1; this.boom(s.tgt.x, s.tgt.y, .8, 1); } else s.tgt.lock = 0; } else if (ok) { this.hurtRed(s.tgt, s.dmg); this.boom(s.tgt.x, s.tgt.y, .9, 1); } } else { s.px = s.x; s.py = s.y; s.x += (s.tgt.x - s.x) / L * v; s.y += (s.tgt.y - s.y) / L * v + s.b * dt * .25 * Math.min(1, L); } }
    this.shots = this.shots.filter(s => !s.x_); this.red = this.red.filter(r => !r.dead); this.fx = this.fx.filter(f => (f.t += dt) < 1);
    if (this.integrity <= 0) { this.integrity = 0; this.over = 'lose'; } else if (this.wave >= d.waves.list.length && !this.q.length && !this.red.some(r => r.tgt || r.k === 'landing')) this.over = 'win';
  }
}
