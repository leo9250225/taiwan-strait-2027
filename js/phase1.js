// 第一階段戰術沙盤：權威模擬，純資料。this.s 全部可序列化，可在伺服器執行
const R2 = (a, b) => Math.hypot((a.x - b.x) * .91, a.y - b.y), cl = (x, a, b) => Math.min(b, Math.max(a, x)), CN = 'ZHONGNANHAI_CN', BLUE = ['HENGSHAN_TW', 'PENTAGON_US'];
const along = (p, k) => { const n = p.length - 1, i = Math.min(n - 1, Math.floor(k * n)), f = cl(k * n - i, 0, 1), s = f * f * (3 - 2 * f); return { x: p[i][0] + (p[i + 1][0] - p[i][0]) * (i === n - 1 ? s : f), y: p[i][1] + (p[i + 1][1] - p[i][1]) * f }; };
export class Phase1 {
  constructor(def, branch, world, mods = {}, ai = {}, rnd = Math.random) {
    this.def = def; this.d = def[branch]; this.R = rnd; this.ai = ai; this.mods = mods; const P = def.points, ac = world.Initial_Air_Control, hrs = world.Coalition_Response_Hours, d = this.d;
    this.seconds = d.seconds || cl(85 + hrs * 12, 115, 165); const side = x => ({ pts: P.start, cd: {} });
    this.rate = { [CN]: P.regen * 1.45 * (.7 + .3 * world.Red_Ammo_Stockpile / 100) * (1 - Math.max(0, world.Resource_Strain - 20) / 260), HENGSHAN_TW: P.regen * (.75 + .25 * world.Blue_Energy_Level / 100) * (1 + (mods.regen || 0)), PENTAGON_US: P.regen * .8 };
    for (const f in this.rate) this.rate[f] *= f === CN ? d.rates[0] : d.rates[1]; const base = (d.intercept || 0) * (1 + (mods.intercept || 0)) * ({ DAMAGED: .8, FATIGUED: .9 }[world.Taiwan_Air_Defense] || 1) - (ac - 50) / 400;
    this.k = { base, ammoUse: 1 + (mods.ammoUse || 0), detect: 1.15 };
    this.s = { branch, t: 0, left: this.seconds, hours: hrs, over: null, why: '', alert: world.Global_Alert, energy: 0, side: { [CN]: side(), HENGSHAN_TW: side(), PENTAGON_US: side() }, fx: [], log: [], shots: [], buffs: {}, stat: { fired: 0, hit: 0, shot: 0 }, id: 0 };
    const s = this.s; if (branch === 'A_BLITZ') { s.front = 0; s.ammo = d.ammo; s.targets = d.targets.map(t => ({ ...t, hp: 100, zone: 0 })); }
    if (branch === 'B_BLOCKADE') s.ships = d.routes.map((r, i) => ({ id: 'e' + (i + 1), n: `能源船 ${i + 1}`, p: 0, stop: 0, shield: 0, state: 'wait', x: r[0][0], y: r[0][1] }));
    if (branch === 'C_DIVERSION') { s.heat = d.heat; s.low = 0; for (const k of ['sub', 'h6']) s[k] = { n: d[k].n, p: 0, det: 0, state: 'wait', x: d[k].path[0][0], y: d[k].path[0][1] }; s.hint = null; s.pings = []; }
    this.aiT = { [CN]: 2, HENGSHAN_TW: 4, PENTAGON_US: 6 };
  }
  say(side, text) { this.s.log.push({ i: ++this.s.id, side, text }); if (this.s.log.length > 12) this.s.log.shift(); }
  boom(x, y, c = 0, r = 1) { this.s.fx.push({ i: ++this.s.id, x, y, c, r, t: 0 }); }
  on(k) { return (this.s.buffs[k]?.t || 0) > 0; } buff(k, t, v = 1) { this.s.buffs[k] = { t, v }; }
  // 指令。回傳錯誤訊息，成功則回傳 undefined
  order(f, { card, target, method, x, y } = {}) {
    const s = this.s, d = this.d; if (s.over) return '戰鬥已結束'; const c = d.decks[f]?.find(c => c.id === card), me = s.side[f]; if (!c) return '沒有這項能力'; if (me.pts < c.cost) return '指揮點不夠'; if (me.cd[c.id] > 0) return '還在準備中';
    let o, m; if (c.pick === 'obj') { o = s.targets.find(t => t.id === target); if (!o || o.hp <= 0) return '選一個還沒全毀的目標'; if (f === CN && o.f > s.front) return `要先突破${d.fronts[s.front]}`; }
    if (c.pick === 'ship') { o = s.ships.find(t => t.id === target && t.state === 'go'); if (!o) return '選一艘航行中的能源船'; } if (c.pick === 'point') { if (!Number.isFinite(x) || !Number.isFinite(y)) return '點選海面'; x = cl(x, 116, 128); y = cl(y, 20, 28); }
    if (c.method) { m = d.methods.find(q => q.id === method); if (!m) return '選一種處置方式'; } if (c.kind === 'hunt' && s[c.who].state !== 'go') return '轟炸機還沒出現'; if (c.kind === 'clean' && s[c.who].state !== 'go') return '轟炸機還沒出發';
    me.pts -= c.cost; me.cd[c.id] = c.cd; this.play(f, c, o, m, x, y); if (c.alert) this.bump(c.alert); if (c.energy) s.energy += c.energy;
  }
  bump(n) { this.s.alert = cl(this.s.alert + n, 0, 100); }
  drain(f, n) { for (const g of f === CN ? BLUE : [CN]) this.s.side[g].pts = Math.max(0, this.s.side[g].pts - (f === CN ? n * .6 : n)); }
  play(f, c, o, m, x, y) {
    const s = this.s, R = this.R, M = this.mods, red = f === CN, sd = red ? 'r' : 'b', jet = 1 + (c.jet && !red ? M.jetSurvive || 0 : 0), ship = 1 + (c.ship && !red ? M.antiShip || 0 : 0); let t = c.name + (o ? `　${o.n}` : '');
    switch (c.kind) {
      case 'strike': for (let i = 0; i < c.n; i++) { const y0 = cl(o.y + (R() - .5) * 2.4, 23.6, 26.4), x0 = 117.2 + (y0 - 23.4) * .75 - R() * .5; s.shots.push({ i: ++s.id, k: c.id, bm: c.bm || 0, x: x0, y: y0, to: o.id, v: c.v * (.9 + R() * .2), dmg: c.dmg, ev: c.evade, wait: i * .28, chk: 0 }); } s.stat.fired += c.n; break;
      case 'jam': if (this.on('cap')) t += '　遭制空戰機驅離'; else this.buff('jam', c.t, c.k); break;
      case 'link': this.buff('link', c.t, c.k); break; case 'cap': this.buff('cap', c.t * jet); if (this.on('jam')) s.buffs.jam.t = 0; { let n = 5; for (const q of s.shots) if (q.k === 'drone' && n-- > 0) { q.dead = 1; s.stat.shot++; this.boom(q.x, q.y, 1, .6); } } break;
      case 'drain': this.drain(f, c.k * ship); if (red && this.on('cap')) s.buffs.cap.t = 0; this.boom(red ? 120.6 : 119.2, red ? 23.4 : 24.4, red ? 0 : 1, 1.6); break;
      case 'resupply': s.ammo = Math.min(this.d.ammo, s.ammo + c.k); break; case 'zone': o.zone = c.t; break; case 'repair': o.hp = Math.min(100, o.hp + c.k); this.boom(o.x, o.y, 1); break;
      case 'bmd': { let n = c.k; for (const q of s.shots) if (q.bm && !q.dead && q.wait <= 0 && n > 0) { n--; q.dead = 1; s.stat.shot++; this.boom(q.x, q.y, 1); } t += `　擊落 ${c.k - n} 枚`; break; }
      case 'stop': { this.bump(m.alert); const g = m.stop * (o.shield > 0 ? .42 / (1 + (M.antiShip || 0)) : 1); o.stop += g; o.push = 1.2; t = `海警船對${o.n}${m.name}${o.shield > 0 ? '　遭伴航艦阻擋' : ''}`; this.halt(o); break; }
      case 'stopnear': { const q = s.ships.filter(q => q.state === 'go').sort((a, b) => b.p - a.p)[0]; if (q) { q.stop += c.stop * (q.shield > 0 ? .45 : 1); q.push = 1; t += `　${q.n}`; this.halt(q); } break; }
      case 'slow': this.buff('slow', c.t); break; case 'haste': this.buff('haste', c.t); break; case 'unshield': for (const q of s.ships) q.shield = 0; break;
      case 'shield': o.shield = c.t * ship; break; case 'shieldn': s.ships.filter(q => q.state === 'go' && q.shield <= 0).sort((a, b) => b.stop - a.stop).slice(0, c.n).forEach(q => q.shield = c.t); break; case 'boost': o.p = Math.min(.99, o.p + c.k); break; case 'alert': this.bump(c.k); break;
      case 'heat': s.heat = cl(s.heat + c.k * (c.k < 0 ? this.k.detect : 1), 0, 100); break; case 'quiet': this.buff('quiet', c.t); break; case 'clean': s[c.who].det = Math.max(0, s[c.who].det - c.k); break; case 'hunt': this.expose(c.who, c.k * jet); break;
      case 'sonar': { const r = c.r * this.k.detect, hit = s.sub.state === 'go' && R2({ x, y }, s.sub) < r; s.pings.push({ i: ++s.id, x, y, r, t: 0, hit: hit && !this.on('quiet') }); if (hit && !this.on('quiet')) { this.expose('sub', c.k); s.contact = 6; t += '　接觸！'; } else t += '　無接觸'; break; }
    }
    this.say(sd, t);
  }
  halt(q) { if (q.stop < 100) return; q.state = 'stopped'; this.boom(q.x, q.y, 0, 1.2); this.say('r', `${q.n}停航受檢`); }
  expose(w, n) { const u = this.s[w]; u.det = Math.min(100, u.det + n); if (u.det >= 100) { u.state = 'out'; this.boom(u.x, u.y, 1, 2); this.say('b', `${u.n}暴露，被迫撤離`); } }
  end(w, why) { if (!this.s.over) Object.assign(this.s, { over: w, why }); }
  tick(dt) {
    const s = this.s, d = this.d; if (s.over) return; s.t += dt; s.left = Math.max(0, this.seconds - s.t); s.hoursLeft = s.hours * s.left / this.seconds;
    for (const f in s.side) { const a = s.side[f]; a.pts = Math.min(this.def.points.max, a.pts + this.rate[f] * dt * (f === 'HENGSHAN_TW' && this.standby ? 1.4 : 1) * (f === CN && s.t < 45 ? 1 + (this.mods.twPressure || 0) : 1)); for (const k in a.cd) a.cd[k] = Math.max(0, a.cd[k] - dt); if (f === 'PENTAGON_US' && this.standby && this.ai[f]) continue; if (this.ai[f] && (this.aiT[f] -= dt) <= 0) { this.aiT[f] = 2.2 + this.R() * 3; const o = this.think(f); if (o) this.order(f, o); } }
    for (const k in s.buffs) s.buffs[k].t = Math.max(0, s.buffs[k].t - dt); for (const f of s.fx) f.t += dt; s.fx = s.fx.filter(f => f.t < 1);
    this[{ A_BLITZ: 'stepA', B_BLOCKADE: 'stepB', C_DIVERSION: 'stepC' }[s.branch]](dt);
  }
  stepA(dt) {
    const s = this.s, d = this.d, R = this.R; for (const t of s.targets) t.zone = Math.max(0, t.zone - dt);
    for (const q of s.shots) { if (q.dead || (q.wait -= dt) > 0) continue; const t = s.targets.find(t => t.id === q.to), L = R2(q, t), v = q.v * dt; q.vx = (t.x - q.x) / L * q.v; q.vy = (t.y - q.y) / L * q.v;
      if (!q.chk && L < .55) { q.chk = 1; const p = this.k.base + (t.zone > 0 ? .25 : 0) + (this.on('link') ? s.buffs.link.v : 0) - (this.on('jam') ? s.buffs.jam.v : 0) - q.ev; if (s.ammo >= 1 && t.hp > 0) { s.ammo = Math.max(0, s.ammo - this.k.ammoUse); if (R() < cl(p, .05, .92)) { q.dead = 1; s.stat.shot++; this.boom(q.x, q.y, 1, .7); continue; } } }
      if (L <= v + .01) { q.dead = 1; if (t.hp > 0) { t.hp = Math.max(0, t.hp - q.dmg); s.stat.hit++; this.boom(t.x, t.y, 0, q.bm ? 1.5 : .8); if (!t.hp) this.say('r', `${t.n}失去功能`); } } else { q.x += q.vx * dt; q.y += q.vy * dt; } }
    s.shots = s.shots.filter(q => !q.dead); while (s.front < 2 && s.targets.filter(t => t.f <= s.front).every(t => t.hp <= 0)) { s.front++; this.say('r', `戰線推進到${d.fronts[s.front]}`); }
    if (s.targets.every(t => t.hp <= 0)) this.end('red', '雷達與跑道全數癱瘓'); else if (!s.left) this.end('blue', '美日介入，防線守住了');
  }
  stepB(dt) {
    const s = this.s, d = this.d; if (s.alert > d.calm[0]) s.alert -= d.calm[1] * dt; s.ships.forEach((q, i) => { q.shield = Math.max(0, q.shield - dt); if (q.state === 'wait' && s.t > 2 + i * 10) { q.state = 'go'; this.say('b', `${q.n}進入航道`); } if (q.state !== 'go') return; q.stop = Math.max(0, q.stop - 1.1 * dt); const r = d.routes[i], pt = d.ports[r[2]]; q.p += dt / 62 * (this.on('slow') ? .5 : 1) * (this.on('haste') ? 1.45 : 1) * (1 - q.stop / 220); const a = along([r[0], r[1], [pt[1], pt[2]]], Math.min(1, q.p)); q.x = a.x; q.y = a.y; if (q.p >= 1) { q.state = 'home'; this.boom(q.x, q.y, 1); this.say('b', `${q.n}抵達${pt[0]}`); } });
    const st = s.ships.filter(q => q.state === 'stopped').length, hm = s.ships.filter(q => q.state === 'home').length; if (s.alert >= d.alertMax) this.end('blue', '警戒值突破 75，封鎖行動被迫中止'); else if (st >= d.need) this.end('red', `攔下 ${st} 艘能源船，封鎖線成立`); else if (hm > d.ships - d.need) this.end('blue', `${hm} 艘能源船平安進港`); else if (!s.left) this.end(st > hm ? 'red' : 'blue', `攔下 ${st} 艘，進港 ${hm} 艘`);
  }
  stepC(dt) {
    const s = this.s, d = this.d; s.heat = cl(s.heat - d.decay * dt, 0, 100); s.low = s.heat < d.heatMin ? s.low + dt : Math.max(0, s.low - dt * .5); s.contact = Math.max(0, (s.contact || 0) - dt); for (const p of s.pings) p.t += dt; s.pings = s.pings.filter(p => p.t < 3);
    for (const k of ['sub', 'h6']) { const u = s[k], D = d[k]; if (u.state === 'wait' && s.t >= D.start) { u.state = 'go'; if (k === 'h6') this.say('r', `${u.n}升空，繞道巴士海峽`); } if (u.state !== 'go') continue; u.det = Math.max(0, u.det - 1.1 * dt); u.p += dt / D.time * (k === 'sub' && this.on('quiet') ? .55 : 1); const a = along(D.path, Math.min(1, u.p)); u.x = a.x; u.y = a.y; if (u.p >= 1) { u.state = 'done'; this.say('r', `${u.n}抵達伏擊點`); } }
    if ((this.hT = (this.hT ?? 6) - dt) <= 0) { this.hT = 9; if (s.sub.state === 'go') s.hint = { x: s.sub.x + (this.R() - .5) * 1.5, y: s.sub.y + (this.R() - .5) * 1.1, r: 1.05 }; }
    const U = [s.sub, s.h6]; if (s.low > d.grace) this.end('blue', '佯動被看穿，外部兵力回防'); else if (U.every(u => u.state === 'out')) this.end('blue', '潛艦與轟炸機都被逼退'); else if (U.every(u => u.state === 'done' || u.state === 'out')) this.end('red', U.every(u => u.state === 'done') ? '兩路兵力都抵達伏擊點' : '一路兵力抵達伏擊點'); else if (!s.left) this.end('blue', '紅軍沒能及時抵達伏擊點');
  }
  // 簡單 AI：從能用的能力挑最合用的
  think(f) {
    const s = this.s, d = this.d, me = s.side[f], R = this.R, ok = d.decks[f].filter(c => me.pts >= c.cost && !(me.cd[c.id] > 0)), g = id => ok.find(c => c.id === id), sh = (s.ships || []).filter(q => q.state === 'go'), byP = sh.slice().sort((a, b) => b.p + b.stop / 80 - a.p - a.stop / 80); if (!ok.length) return null;
    if (s.branch === 'A_BLITZ') { const T = s.targets.filter(t => t.hp > 0 && t.f <= s.front).sort((a, b) => a.hp - b.hp)[0]; if (f === CN) { if (!T) return null; if (g('ew') && s.shots.length > 4) return { card: 'ew' }; if (g('df')) return { card: 'df', target: T.id }; if (g('phl') && R() < .6) return { card: 'phl', target: T.id }; if (g('drone') && R() < .35) return { card: 'drone', target: T.id }; if (g('j20') && R() < .3) return { card: 'j20' }; return null; }
      const thr = T && s.targets.filter(t => t.hp > 0).map(t => ({ t, n: s.shots.filter(q => q.to === t.id).length })).sort((a, b) => b.n - a.n)[0]; if (g('sam') && s.ammo < 24) return { card: 'sam' }; if (g('sm3') && s.shots.filter(q => q.bm && q.wait <= 0).length > 1) return { card: 'sm3' }; if (g('f35') && (this.on('jam') || s.shots.filter(q => q.k === 'drone').length > 4)) return { card: 'f35' }; if (g('nas') && thr?.n > 2 && thr.t.zone <= 0) return { card: 'nas', target: thr.t.id }; if (g('fix') && T?.hp < 70) return { card: 'fix', target: T.id }; if (g('e2d') && s.shots.length > 5) return { card: 'e2d' }; if (g('hf') && me.pts > 8) return { card: 'hf' }; return null; }
    if (s.branch === 'B_BLOCKADE') { if (!byP[0]) return null; if (f === CN) { const room = d.alertMax - s.alert - 4, q = byP.find(q => q.shield <= 0) || byP[0]; if (g('jdt') && sh.filter(q => q.shield > 0).length > 1 && room > 6) return { card: 'jdt' }; if (g('ccg')) return { card: 'ccg', target: q.id, method: q.stop > 48 || room < 14 ? 'water' : room > 26 ? 'board' : 'warn' }; if (g('ffg') && room > 8 && R() < .5) return { card: 'ffg' }; if (g('ddg') && sh.length > 2 && room > 14 && R() < .4) return { card: 'ddg' }; return null; }
      const q = sh.filter(q => q.shield <= 0).sort((a, b) => b.stop + b.p * 60 - a.stop - a.p * 60)[0]; for (const id of f === 'HENGSHAN_TW' ? ['cga'] : ['ddg']) if (q && g(id)) return { card: id, target: q.id }; if (g('p3c') && sh.length > 2) return { card: 'p3c' }; if (g('p8') && sh.length > 2) return { card: 'p8' }; if (g('alt') && byP[0].p > .5) return { card: 'alt', target: byP[0].id }; if (g('fon') && sh.length > 2 && R() < .4) return { card: 'fon' }; return null; }
    if (f === CN) { if (s.heat < 74) { if (g('gj11')) return { card: 'gj11' }; if (g('wz7')) return { card: 'wz7' }; } if (g('quiet') && s.sub.det > 35) return { card: 'quiet' }; if (g('j20') && s.h6.state === 'go' && s.h6.det > 30) return { card: 'j20' }; if (g('wz7') && s.heat < 88) return { card: 'wz7' }; return null; }
    if (g('f16') && s.h6.state === 'go') return { card: 'f16' }; if (s.hint && s.sub.state === 'go' && R() < .6) for (const id of ['ssn', 'p8', 'p3c']) if (g(id)) return { card: id, x: s.hint.x + (R() - .5) * .9, y: s.hint.y + (R() - .5) * .7 }; if (g('e2k') && R() < .5) return { card: 'e2k' }; if (g('ea') && R() < .5) return { card: 'ea' }; return null;
  }
  outcome() { const s = this.s, A = s.targets, B = s.ships; return { winner: s.over, why: s.why, alert: Math.round(s.alert), energy: s.energy, lines: A ? [['失去功能的雷達', `${A.filter(t => t.k === 'radar' && t.hp <= 0).length}/4`], ['失去功能的跑道', `${A.filter(t => t.k === 'runway' && t.hp <= 0).length}/2`], ['紅軍發射', s.stat.fired], ['藍方攔截', s.stat.shot], ['命中', s.stat.hit]] : B ? [['攔下的能源船', B.filter(q => q.state === 'stopped').length], ['進港的能源船', B.filter(q => q.state === 'home').length], ['國際警戒值', Math.round(s.alert)]] : [['誘敵熱度', Math.round(s.heat) + '%'], ...[s.sub, s.h6].map(u => [u.n, { done: '抵達伏擊點', out: '被迫撤離', go: '途中', wait: '未出發' }[u.state]])] }; }
}
// 情報迷霧：藍方看不到潛艦、轟炸機在出現前的位置與紅軍指揮點；紅軍看不到藍方指揮點
export function filterBattle(b, viewer, share) {
  if (!b) return b; const s = { ...b, side: Object.fromEntries(Object.entries(b.side).filter(([f]) => share(f))) };
  if (viewer !== CN && s.sub) { if (!(s.contact > 0) && s.sub.state !== 'out') s.sub = { n: s.sub.n, det: s.sub.det, state: s.sub.state === 'done' ? 'done' : 'hidden' }; if (s.h6.state === 'wait') s.h6 = { n: s.h6.n, det: 0, state: 'wait' }; if (s.buffs.quiet) { s.buffs = { ...s.buffs }; delete s.buffs.quiet; } s.log = s.log.filter(l => !/靜默/.test(l.text)); }
  else delete s.hint; return s;
}
