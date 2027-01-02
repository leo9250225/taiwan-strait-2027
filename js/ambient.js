// 場景音效與配樂。配樂是 tools/music.py 合成的原創曲（music/），雨聲、腳步、機器聲與無線電即時合成。
// 人聲用裝置內建的語音唸，裝置沒有該語言的聲音就略過；之後有錄好的聲音或影片再換掉
const R = (a, b) => a + Math.random() * (b - a), $ = i => document.getElementById(i), on = e => e && !e.hidden;
export const MIX = { // 每個場景各層的音量
  menu: {}, gate: { rain: .55, step: 1.2, horn: 1 }, gatev: {}, room: { hum: .3, chat: 1.2, beep: 1, step: .3 }, map: { hum: .12, ping: 1, chat: .5 }, fight: {}, off: {} };
export const SONG = { menu: ['theme', 1.15], gate: ['theme', .7], gatev: ['theme', .45], room: ['tense', .8], map: ['tense', .8], fight: ['battle', .55] }, PRE = .25, LEN = { theme: 40, tense: 30, battle: 16 * 4 * 60 / 132 }; // 每首前後各多存 0.25 秒，循環點取在中間，壓縮格式也不會有接縫
const SAY = { TW: { l: 'zh-TW', vid: [[0, '快！全員進入指揮所！']], gate: '動作快！全員進入指揮所！', room: ['大批敵機接近海峽中線。請指揮官下令。'] }, US: { l: 'en-US', vid: [[0, '快！全部進去！', 'Move! Everyone inside!'], [1.75, '快、快、快！', 'Go, go, go!'], [2.52, '各站回報！', 'All stations, report.']], gate: 'Move! Everyone inside!', zg: '快！全部進去！', zr: '多批敵機正在接近海峽，等待您的命令。', room: ['Multiple hostile contacts, closing on the strait. Awaiting your orders.'] }, CN: { l: 'zh-CN', gate: '快！全部進入指揮所！', room: ['各單位已經就位，等待命令。'] } };
export class Ambient {
  // side：目前陣營；fight：正在戰鬥；camp：紅色指揮所戰役是否在進行
  constructor(snd, side, fight, camp) { this.s = snd; this.side = side; this.fight = fight; this.camp = camp; this.song = {}; this.cur = 'off'; this.next = {}; setInterval(() => this.tick(), 90); }
  scene() { if (document.hidden || $('title') && !$('title').classList.contains('off')) return 'off'; if (this.fight()) return 'fight'; if (this.camp()) return 'map'; const w = document.querySelector('.cut.walk'); if (w) return w.classList.contains('v') ? 'gatev' : 'gate'; if (document.querySelector('.cut')) return 'map'; const c = $('cmd'); if (on(c)) return c.classList.contains('in') ? 'room' : 'map'; return on($('menu')) && !$('menu').hidden ? 'menu' : 'off'; }
  build() {
    const c = this.s.c, m = this.m = c.createGain(); m.gain.value = 1.4; m.connect(this.s.m); this.L = {}; const lay = k => { const g = this.L[k] = c.createGain(); g.gain.value = 0; g.connect(m); return g; };
    const nz = (k, type, f, q, g = 1) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.s.nb; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; a.gain.value = g; s.connect(b).connect(a).connect(this.L[k] || lay(k)); s.start(0, Math.random()); return b; };
    nz('rain', 'highpass', 1800, .3, .16); nz('rain', 'bandpass', 520, .5, .22);
    for (const [f, a] of [[50, .4], [100.6, .16], [151, .07]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.value = a; o.connect(g).connect(this.L.hum || lay('hum')); o.start(); } nz('hum', 'bandpass', 430, .6, .14);
    for (const k of ['step', 'horn', 'chat', 'beep', 'ping']) lay(k);
  }
  // 一個短音：f0→f1，經過濾波後送到指定的層
  hit(k, { f0, f1 = f0, t, g, type = 'sine', at = 0, bp, q = 1, atk = .004 }) { const c = this.s.c, n = c.currentTime + at, a = c.createGain(); let o; if (type === 'noise') { o = c.createBufferSource(); o.buffer = this.s.nb; const b = c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, n); b.frequency.exponentialRampToValueAtTime(f1, n + t); o.connect(b).connect(a); } else { o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + t); if (bp) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = bp; b.Q.value = q; o.connect(b).connect(a); } else o.connect(a); } a.gain.setValueAtTime(.0001, n); a.gain.exponentialRampToValueAtTime(g, n + atk); a.gain.exponentialRampToValueAtTime(.0001, n + t); a.connect(this.L[k]); o.start(n, type === 'noise' ? Math.random() : undefined); o.stop(n + t + .02); }
  every(k, a, b, f) { const n = this.s.c.currentTime; if (!MIX[this.cur][k]) { delete this.next[k]; return; } if ((this.next[k] ??= n + a * .3) <= n) { this.next[k] = n + R(a, b); f(); } }
  // 換歌時交叉淡入；同一首只調音量，不從頭播
  async music(k) {
    const c = this.s.c, [id, g] = SONG[k] || [], T = this.song; for (const j in T) if (T[j].g && j !== id) T[j].g.gain.setTargetAtTime(0, c.currentTime, .5); if (!id) { this.now = ''; return; } this.now = id; this.vol = g;
    const q = T[id] ||= {}; if (q.b && !q.g) { q.g = c.createGain(); q.g.gain.value = 0; q.g.connect(this.m); } if (q.g) { if (q.g.gain.value < .01) this.play(q); return q.g.gain.setTargetAtTime(g, c.currentTime, .6); } if (q.wait) return; q.wait = 1;
    try { const r = await fetch(`music/${id}.mp3`); if (!r.ok) throw 0; q.b = await new Promise((y, n) => r.arrayBuffer().then(a => c.decodeAudioData(a, y, n), n)); if (c !== this.s.c) { q.wait = 0; q.len = LEN[id]; return this.now === id && this.m && this.c === this.s.c ? this.music(Object.keys(SONG).find(j => SONG[j][0] === id)) : 0; } q.g = c.createGain(); q.g.gain.value = 0; q.g.connect(this.m); q.len = LEN[id]; this.play(q); if (this.now === id) q.g.gain.setTargetAtTime(this.vol, c.currentTime, .4); } catch { q.wait = 0; }
  }
  play(q) { const c = this.s.c; try { q.s?.stop(); } catch { } const s = q.s = c.createBufferSource(); s.buffer = q.b; s.loop = true; s.loopStart = PRE; s.loopEnd = PRE + q.len; s.connect(q.g); s.start(0, PRE); }
  duck(on) { const q = this.song[this.now]; q?.g?.gain.setTargetAtTime(this.vol * (on ? .35 : 1), this.s.c.currentTime, .2); }
  // 無線電裡聽不清楚的通話聲
  chat() { let t = .06; this.hit('chat', { type: 'noise', f0: 2400, t: .05, g: .1 }); const p = R(105, 190); for (let i = 0, n = R(5, 13) | 0; i < n; i++) { const d = R(.07, .17), q = R(420, 1700); this.hit('chat', { type: 'sawtooth', f0: p * R(.9, 1.15), f1: p * R(.85, 1.1), t: d, g: .16, at: t, bp: q, q: 4, atk: .02 }); this.hit('chat', { type: 'noise', f0: q * 1.6, t: d * .5, g: .03, at: t, q: 3 }); t += d * R(.85, 1.6); } this.hit('chat', { type: 'noise', f0: 1900, t: .09, g: .09, at: t + .05 }); }
  tick() {
    const s = this.s, k = this.scene(); if (!s.c || s.c.state !== 'running') return; const re = this.c && this.c !== s.c; if (re) { this.m = null; this.next = {}; for (const j in this.song) this.song[j].g = this.song[j].s = null; } this.c = s.c; if (!this.m) this.build(); const c = s.c, n = c.currentTime;
    if (k !== this.cur || re) { const again = k === this.cur; this.cur = k; this.music(k); for (const l in this.L) this.L[l].gain.setTargetAtTime(MIX[k][l] || 0, n, k === 'off' ? .12 : .5); if (k === 'gate' && !again) { this.hit('horn', { type: 'noise', f0: 130, f1: 60, t: 1.4, g: .5, atk: .1 }); this.hit('horn', { type: 'square', f0: 74, f1: 58, t: 1.1, g: .1, bp: 210, q: 2, atk: .2 }); } if (!again) this.voice(k); }
    if (k === 'off') return; if (k === 'gatev') this.line();
    this.every('step', .3, .36, () => { this.hit('step', { type: 'noise', f0: R(500, 900), f1: 160, t: .1, g: .5, q: .8 }); if (k === 'gate') this.hit('step', { type: 'noise', f0: 2600, f1: 1200, t: .16, g: .16 }); });
    this.every('horn', .95, .95, () => this.hit('horn', { type: 'sawtooth', f0: 430, f1: 620, t: .7, g: .1, bp: 900, q: .8, atk: .1 })); this.every('beep', 1.4, 4.5, () => { const f = [1180, 1560, 990][Math.random() * 3 | 0]; for (let i = 0; i < 3; i++) this.hit('beep', { f0: f, t: .06, g: .045, at: i * .1 }); }); this.every('ping', 3.2, 3.2, () => this.hit('ping', { f0: 1240, f1: 1210, t: 1.3, g: .05 })); this.every('chat', 3.5, 8, () => this.chat());
  }
  voice(k) { const w = window.speechSynthesis; if (k === 'gatev') { this.told = 0; this.cue = -1; return this.line(); } // 影片自己有人聲，只上字幕
    if (k !== 'gate' && k !== 'room') { const e = $('vsub'); if (e) e.className = ''; return k === 'map' || w?.cancel(); } if (k === 'gate') this.told = 0; const q = SAY[this.side()] || SAY.TW, t = k === 'gate' ? q.gate : this.told ? '' : q.room[0]; if (!t) return; this.told = k === 'room'; this.sub((k === 'gate' ? q.zg : q.zr) || t, k); this.say(t, q.l, k === 'gate' ? 1.25 : 1.05); }
  // 進場影片的字幕：照影片播到哪一秒換句，一直留到影片結束
  line() { const c = (SAY[this.side()] || SAY.TW).vid || SAY.TW.vid, t = document.querySelector('.cut.walk video')?.currentTime || 0; let i = 0; while (c[i + 1] && t >= c[i + 1][0]) i++; if (i === this.cue) return; this.cue = i; this.sub(c[i][1], 'gate', c[i][2]); }
  // 人聲一律配中文字幕；靜音時也會出現。之後換成影片裡的人聲，字幕照用
  sub(t, k, en) { let e = $('vsub'); if (!e) { e = document.createElement('p'); e.id = 'vsub'; e.setAttribute('role', 'status'); document.body.append(e); } e.textContent = t; if (en) { const s = document.createElement('small'); s.lang = 'en'; s.textContent = en; e.append(s); } e.className = 'on ' + k; clearTimeout(this.st); if (this.cur === 'gatev') return; this.st = setTimeout(() => e.className = '', k === 'gate' ? 2300 : 4200); }
  say(t, l, rate = 1) { const w = window.speechSynthesis; if (!w) return; const v = w.getVoices().filter(x => x.lang.replace('_', '-').startsWith(l)); if (!v.length || !this.s.on) return; const u = new SpeechSynthesisUtterance(t); u.lang = l; u.voice = v.find(x => /premium|enhanced|natural/i.test(x.name + x.voiceURI)) || v[0]; u.rate = rate; u.volume = 1; u.onstart = () => this.duck(1); u.onend = u.onerror = () => this.duck(0); w.speak(u); this.last = t; }
}
