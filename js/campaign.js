// 戰役流程：把狀態機的每個狀態接到畫面
import { live } from './live.js';
import { Machine, initialState, applyEffects, missionMods } from './state.js';
import { localGame, FACTIONS } from './room.js';
import { MODE_INFO, DUEL, REGIONAL, widen } from './intervention.js';
import { Bunker } from './prologue.js';
import { Tactical } from './tactical.js';
import { Sandbox } from './sandbox.js';
import { natMap } from './natmap.js';
const $ = i => document.getElementById(i);
export class Campaign {
  constructor(o) {
    this.o = o; this.active = false; this.gl = true; const get = f => fetch(`data/${f}.json`).then(r => { if (!r.ok) throw Error(f); return r.json(); });
    this.ready = Promise.all([get('campaign'), get('arsenal'), get('phase1')]).then(([c, a, p1]) => { this.d = c; this.ars = a; this.p1 = p1; this.fsm = new Machine(c, (s, f) => this.enter(s, f)); this.P = c.phases; this.setSide('CN'); const sv = o.store.get('camp2', null); this.state = initialState(c); if (sv && this.P[sv.node] && Object.keys(c.state).every(k => k in sv.state)) this.sv = sv; this.cont(); $('disc').textContent = c.disclaimer; });
    const go = f => async () => { try { await this.ready; } catch (e) { console.warn(e); return; } o.snd.init(); f(); };
    $('camp').onclick = go(() => this.pickSide()); $('sdx').onclick = () => { $('sides').hidden = true; }; $('sdo').onclick = e => { const b = e.target.closest('button'); if (!b) return; $('sides').hidden = true; this.setSide(b.dataset.s); this.begin(); }; $('camp3').onclick = go(() => this.scene3(true)); $('rechoose').onclick = $('tcamp').onclick = () => { $('tend').hidden = true; this.tac?.stop(); this.begin(); }; $('nexts').onclick = () => this.advance(); $('campc').onclick = go(() => { if (!this.sv) { this.setSide('CN'); return this.begin(); } this.setSide(this.sv.side || 'CN'); this.join(this.sv); this.fsm.go('TRANSITION'); }); $('tagain').onclick = () => this.scene3(this.solo); $('tmenu').onclick = $('tquit').onclick = $('leave').onclick = () => { this.toMenu(); o.menu(); };
    $('nextl').onclick = () => this.nextLine(); $('auto').onclick = () => { this.auto = !this.auto; $('auto').setAttribute('aria-pressed', this.auto); }; $('skip').onclick = () => this.skip(); $('auth').onclick = () => { if (this.pick && this.fsm.state === 'DECISION') this.net.dispatchAction({ actionType: 'LOCK_DECISION', payload: { choice: this.pick.id } }); }; $('c2go').onclick = () => { if (this.P[this.node].kind === 'tactical') this.scene3(false); else this.fsm.go('MISSION'); }; $('c2j').onclick = () => { this.o.crew(this.side, 1); this.crewBtn(); $('c2go').textContent = `駕駛${this.sp(this.o.jetName())}出擊`; }; $('c2fb').onclick = () => { this.via = 1; this.fsm.go('MISSION'); }; $('c2sb').onclick = () => this.fsm.go('SANDBOX'); $('sbq').onclick = $('smq').onclick = () => { this.toMenu(); o.menu(); }; $('smgo').onclick = () => { if (this.net.dispatchAction({ actionType: 'CONTINUE' }).ok) { this.save(); this.fsm.go('TRANSITION'); } }; $('smre').onclick = () => this.begin(); $('natb').onclick = $('sbna').onclick = () => { const h = $('nat').hidden; this.natOn = h; $('natb').classList.remove('hot'); $('nat').hidden = !h; $('natb').setAttribute('aria-expanded', h); }; $('natx').onclick = () => { this.natOn = false; $('nat').hidden = true; $('natb').setAttribute('aria-expanded', false); };
    $('opts').onclick = e => { const b = e.target.closest('button'); if (b) this.choose(b.dataset.id); }; $('opts').addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b && this.bk) { const c = this.pro.choices.find(c => c.id === b.dataset.id); this.bk.hover = c?.holo || c?.id; } }); $('opts').addEventListener('pointerleave', () => { if (this.bk) this.bk.hover = this.pick?.holo || this.pick?.id || null; });
    addEventListener('keydown', e => { if (!this.active || !this.bkOn) return; if ((e.code === 'Space' || e.code === 'Enter') && e.target.tagName !== 'BUTTON') { e.preventDefault(); this.fsm.state === 'BRIEFING' ? this.nextLine() : this.fsm.state === 'ESTABLISH' && this.skip(); } });
  }
  size(a) { this.asp = a; if (this.bk) { this.bk.cam.aspect = a; this.bk.cam.updateProjectionMatrix(); } }
  // 所有數值只從 STATE_SYNC 進來；介面只送指令，不直接改狀態
  join(saved) { this.net?.off?.(); this.net = localGame(this.d, this.S.faction, saved, { battleDef: this.p1 }); this.net.listen(v => this.onSync(v)); }
  onSync(v) { this.view = v; this.state = v.world; this.node = v.nodes[v.viewer]; if (v.stage === 'BATTLEFIELD' && this.fsm.state === 'DECISION') this.fsm.go('ALERT'); else if (this.fsm.state === 'DECISION') this.drawSlots(); if (this.fsm.state === 'SANDBOX') { this.sb.sync(v); if (v.stage === 'PHASE1_SUMMARY') this.sumT = 1.8; } this.nations(); }
  canSand() { return /^PHASE_1_[ABC]$/.test(this.node); }
  canField() { return /^PHASE_1/.test(this.node); }
  // 12 國狀態燈號
  nations() { const l = this.view?.nations, k = JSON.stringify(l); if (!l || k === this.nk) return; this.nk = k; if (this.nold) for (const n of l) { const o = this.nold[n.id]; if (o && o !== n.on + n.text) { n.hot = 1; $('natb').classList.add('hot'); } } this.nold = Object.fromEntries(l.map(n => [n.id, n.on + n.text])); natMap($('natm'), l); $('natl').innerHTML = [['blue', '藍方與外圍陣營'], ['red', '紅軍與支援軸心']].map(([s, t]) => [t, l.filter(n => n.side === s && !n.standby)]).filter(q => q[1].length).map(([t, q]) => `<h3>${t}</h3>` + q.map(n => `<p class="${n.side} ${n.on}${n.hot ? ' hot' : ''}"><b>${n.name}</b><span>${n.text}</span></p>`).join('')).join(''); }
  slotName(f) { return Object.values(this.d.sides).find(s => s.faction === f).name; }
  drawSlots() { $('slots').innerHTML = FACTIONS.map(f => { const s = this.view.slots[f]; return `<span class="${s.isReady ? 'ok' : ''}">${this.slotName(f)}　${s.isYou ? '你' : s.isAI ? 'AI' : s.isOccupied ? '玩家' : '空位'}${s.isReady ? '　已鎖定' : ''}</span>`; }).join(''); }
  reveal() { const v = this.view, nm = f => { const s = Object.values(this.d.sides).find(s => s.faction === f); return this.P[s.prologue].choices.find(c => c.id === v.slots[f].lockedChoice)?.label.split('：')[1]; }; const [mn, mt] = MODE_INFO[v.interventionMode]; $('rev').innerHTML = FACTIONS.map(f => `<p><b>${this.slotName(f)}</b>${nm(f)}</p>`).join('') + v.combos.map(c => `<p class="cb"><b>${c.name}</b>${c.text}</p>`).join('') + `<p class="cb"><b>${mn}</b>${mt}</p>`; }
  // 大廳直接指定陣營
  async enterAs(s) { try { await this.ready; } catch (e) { console.warn(e); return; } this.o.snd.init(); this.setSide(s); this.begin(); }
  setSide(s) { this.side = s; this.S = this.d.sides[s]; this.pro = this.P[this.S.prologue]; }
  pickSide() { $('sdo').innerHTML = Object.entries(this.d.sides).map(([k, s]) => `<button data-s="${k}" style="--sc:${s.color}"><b>${s.name}</b><em>${s.room}</em><span>${s.text}</span></button>`).join(''); $('sides').hidden = false; $('sdo').firstChild.focus(); }
  save(clear) { this.sv = clear ? null : { interventionMode: this.view.interventionMode, start: this.view.start, mods: this.view.mods, state: this.state, node: this.node, side: this.side }; this.o.store.set('camp2', this.sv); this.cont(); }
  cont() { $('campc').hidden = false; $('campc').textContent = '另一種：三選一戰役'; if (this.sv) { const n = this.P[this.sv.node], s = this.sv.side || 'CN'; $('campc').textContent = `繼續：${this.d.sides[s].name}　${n.fly?.[s]?.title || n.title}`; }; }
  advance() { if (!this.net.dispatchAction({ actionType: 'BATTLE_RESULT', payload: { win: this.won, out: this.out } }).ok) return; if (this.view.stage === 'PHASE1_SUMMARY') return this.fsm.go('SUMMARY'); this.save(); this.fsm.go('TRANSITION'); }
  stage() { this.o.hideMenu(); this.bk ||= new Bunker(this.o.touch); this.bk.tint(this.S.tint); this.size(innerWidth / innerHeight); this.active = this.gl = this.bkOn = true; this.o.view(this.bk); $('scene1').hidden = false; this.hum(1); }
  begin() { if (this.fsm.state !== 'ESTABLISH') this.fsm.go('ESTABLISH'); }
  sp(n) { return /^[A-Z]/.test(n) ? ` ${n} ` : n; }
  crewBtn() { const c = /tactical|hunt/.test(this.def().kind) ? { n: 1 } : this.o.crew(this.side); $('c2j').hidden = c.n < 2; if (c.next) $('c2j').textContent = `換乘${this.sp(c.next).trimEnd()}`; }
  toMenu() { if (!this.fsm) return; if (this.fsm.state !== 'MENU') this.fsm.go('MENU'); }
  replay() { return this.fsm.go('MISSION'); }
  show(...ids) { for (const i of ['say', 'dec', 'tm', 'card2', 'skip', 'vars', 'sum']) $(i).hidden = !ids.includes(i); }
  // 背景圖：data/campaign.json 的 backdrops 填了路徑才顯示，沒填就維持 3D 場景
  bg(k) { const u = this.d.backdrops?.[k] || '', e = $('sbg'); if (e.dataset.u === u) return; e.dataset.u = u; if (u) e.style.backgroundImage = `url("${u}")`; e.classList.toggle('on', !!u); live(e, u); }
  enter(s, from) {
    const o = this.o, d = this.d; this.t = 0;
    this.bg(['ESTABLISH', 'BRIEFING', 'DECISION', 'ALERT', 'TRANSITION', 'SUMMARY'].includes(s) ? 'room_' + this.side : null); if (s !== 'SANDBOX') this.sb?.stop(); const nb = ['BRIEFING', 'DECISION', 'TRANSITION', 'SANDBOX', 'SUMMARY'].includes(s); $('natb').hidden = !nb || s === 'SANDBOX'; $('nat').hidden = !nb || !(this.natOn ?? (s === 'DECISION' && innerWidth > 1100)) || s === 'TRANSITION';
    if (s === 'MENU') { this.active = this.bkOn = false; this.tac?.stop(); $('scene1').hidden = $('tend').hidden = true; this.hum(0); o.view(null); return; }
    if (s === 'ESTABLISH') { this.stage(); this.bk.reset(); this.pick = null; this.auto = false; $('auto').setAttribute('aria-pressed', false); this.join(); this.vars(); document.body.classList.remove('redalert'); this.show('skip'); $('cap').textContent = ''; }
    if (s === 'BRIEFING') { this.bg('room_' + this.side); this.li = -1; this.show('say', 'skip', 'vars'); $('cap').textContent = ''; this.nextLine(); }
    if (s === 'DECISION') { this.bg('room_' + this.side); this.show('dec', 'vars'); this.bk.cut('decide'); this.drawSlots(); this.drawOpts(); $('auth').disabled = true; $('chg').textContent = '選一個方案，先看它會怎麼改變局勢。'; }
    if (s === 'ALERT') { this.save(); this.reveal(); this.vars(); this.show('tm', 'vars'); document.body.classList.add('redalert'); this.bk.redT = 1; this.bk.hover = this.pick.holo || this.pick.id; this.bk.cut('alert'); this.alarm = 0; }
    if (s === 'TRANSITION') { this.show(); this.carded = false; if (from !== 'ALERT') { this.stage(); $('cap').textContent = ''; document.body.classList.add('redalert'); this.bk.red = this.bk.redT = 1; this.bk.hover = null; this.bk.hm.uniforms.up.value = 1; this.t = 3; } this.bk.cut('dive'); if (from !== 'ALERT') this.bk.st -= 3; }
    if (s === 'SANDBOX') { this.bkOn = this.gl = false; this.active = true; $('scene1').hidden = true; this.hum(.5); this.sumT = 0; this.sb ||= new Sandbox(this.p1, { snd: o.snd, pause: p => this.net.transport.room.paused = p, order: p => this.net.dispatchAction({ actionType: 'BATTLE_ORDER', payload: p }) }); const r = this.net.dispatchAction({ actionType: 'START_SANDBOX' }); if (!r.ok) { console.warn(r.error); this.toMenu(); return o.menu(); } this.sb.start(this.view); }
    if (s === 'SUMMARY') { this.stage(); $('cap').textContent = ''; document.body.classList.remove('redalert'); this.bk.cut('decide'); this.save(); this.summary(); this.show('sum'); $('smgo').focus({ preventScroll: true }); $('sum').scrollTop = 0; }
    if (s === 'MISSION') { const n = this.mission(); this.active = this.bkOn = false; $('scene1').hidden = true; this.hum(0); o.view(null); if (this.via) { this.via = 0; o.field({ side: this.side === 'CN' ? 'RED' : 'BLUE', country: this.side, mode: n.interventionMode, world: n.state, done: win => { this.missionEnd(win, { Global_Alert: Math.min(100, this.state.Global_Alert + 8), Red_Ammo_Stockpile: Math.max(0, this.state.Red_Ammo_Stockpile - 10) }); this.advance(); } }); } else if (from === 'TRANSITION') o.launch(n); }
    if (s === 'PHASE_3') { this.bkOn = false; $('scene1').hidden = $('tend').hidden = true; this.hum(.5); o.hideMenu(); this.active = true; this.gl = false; this.tac ||= new Tactical(this.ars, o.snd, sim => this.tacEnd(sim)); this.tac.start(this.solo ? { ...initialState(d) } : this.state); }
  }
  // 藍方飛行任務：以同一個戰場為底，套上 fly（共用）與 fly.TW／fly.US（各自的說明與編隊）
  def(node = this.node) { const n = this.P[node]; return this.side === 'CN' || !n.fly ? n : { ...n, key_events: [], ...n.fly, ...(n.fly[this.side] || {}), blue: 1, side: this.side, home: n.fly.kind !== 'clash' }; }
  // 美軍玩家出擊本身就是介入；單挑時敵軍只有台灣，擴大後第二戰起混編美軍
  war() { return this.side === 'US' ? widen(this.view.interventionMode, REGIONAL) : this.view.interventionMode; }
  mission() { const n = { ...this.def() }, w = n.interventionMode = this.war(); if (!n.blue && n.force === 'tw' && w !== DUEL && /\d$/.test(this.node)) n.force = 'mix'; return { ...n, id: this.node + (n.blue ? '_' + this.side : ''), state: { ...this.state }, mods: missionMods(this.state, n.kind, n.blue) }; }
  missionEnd(win, out) { this.fsm.go('RESULT'); this.out = out; this.won = win; const c = this.P[this.node], n = this.def(this.side === 'TW' && c.phase1End ? 'PHASE_3_AMPHIBIOUS_LANDING' : c.next_node), nt = (n.subtitle ? n.subtitle + '　' : '') + n.title; $('nexts').hidden = false; $('nexts').textContent = win ? `下一戰：${nt}` : `${this.side === 'CN' ? '帶傷推進' : '退守'}：${nt}`; $('nexts').className = win ? 'go' : 'btn'; $('again').className = win ? 'btn' : 'go'; if (win) $('nexts').focus(); }
  scene3(solo) { this.solo = solo; this.fsm.go('PHASE_3'); }
  tacEnd(s) { const w = s.over === 'win', S = s.stats; $('tet').textContent = w ? '守住了' : '防線瓦解'; $('tes').textContent = w ? '六波攻勢全數擋下，海峽仍在你手中。' : S.landed > 2 ? '太多登陸艦搶灘。早點派沱江級攔截，反艦殺傷區也別停火。' : '太多飛彈漏接。優先替快沒彈藥的陣地補給，有電戰機時改派反電戰。'; if (w && !this.solo) this.save(true); $('ted').innerHTML = [['防禦完整度', Math.ceil(s.integrity) + '%'], ['攔截來襲目標', S.intercept], ['漏接', S.leak], ['擊沉紅軍艦艇', S.sunk], ['搶灘的登陸艦', S.landed]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); $('tend').hidden = false; $('tagain').focus(); }
  // 序章介面
  vars(next) {
    const d = this.d.state; $('vars').innerHTML = Object.entries(d).filter(([, x]) => x.panel).map(([k, x]) => { const a = this.state[k], b = next?.[k] ?? a, p = v => (v - x.min) / (x.max - x.min) * 100; return `<div class="${b !== a ? 'ch' : ''}"><span>${this.S.labels?.[k] || x.label}</span><b>${a}${b !== a ? ` → ${b}` : ''}${x.unit ? ' ' + x.unit : ''}</b><i><u style="width:${p(Math.min(a, b))}%"></u><s style="width:${Math.abs(p(b) - p(a))}%"></s></i></div>`; }).join('');
  }
  nextLine() {
    if (this.fsm.state !== 'BRIEFING') return; const b = this.pro.briefing; if (this.li >= 0 && this.tw < b[this.li].line.length) { this.tw = 999; $('line').textContent = b[this.li].line; return; }
    if (++this.li >= b.length) return this.fsm.go('DECISION'); this.tw = 0; this.hold = 0; $('spk').textContent = b[this.li].speaker; $('line').textContent = ''; $('nextl').textContent = this.li === b.length - 1 ? '開始決策' : '下一段'; this.bk.cut('brief', this.li); this.beep();
  }
  skip() { const s = this.fsm.state; if (s === 'ESTABLISH') { this.bk.t = Math.max(this.bk.t, 12); this.fsm.go('BRIEFING'); } else if (s === 'BRIEFING') this.fsm.go('DECISION'); }
  drawOpts() { $('opts').innerHTML = this.pro.choices.map(c => `<button data-id="${c.id}" aria-pressed="${this.pick?.id === c.id}"><b>${c.label}</b><em>${c.type}</em><span>${c.text}</span></button>`).join(''); }
  choose(id) { this.pick = this.pro.choices.find(c => c.id === id); this.bk.hover = this.pick.holo || id; this.drawOpts(); $('opts').querySelector(`[data-id="${id}"]`).focus(); this.vars(applyEffects(this.d, this.state, this.pick.effects)); $('chg').textContent = `${this.pick.note}。${this.pick.next_node ? `下一幕「${this.P[this.pick.next_node].title}」` : '鎖定後揭曉三方決策，進入戰術沙盤'}`; $('auth').disabled = false; this.o.snd.tone(480, .12, .07, 'sine'); }
  card() {
    const n = this.def(), S = this.state, m = missionMods(S, n.kind, n.blue), cn = this.side === 'CN', e = [], D = this.d.state; this.carded = true; this.bg((n.map || this.node).split('_')[0] in (this.d.backdrops || {}) ? n.map.split('_')[0] : this.node); this.show('card2'); $('c2s').textContent = n.stamp; $('c2t').textContent = n.title + (n.subtitle ? `／${n.subtitle}` : ''); $('c2g').innerHTML = n.objectives.map(x => `<b>${x}</b>`).join(''); $('c2i').hidden = !n.image; if (n.image) { const f = $('c2i'); f.children[0].src = n.image; f.children[0].alt = f.children[1].textContent = n.image_label; } $('c2f').hidden = !n.factions; if (n.factions) $('c2f').innerHTML = [['紅軍', n.factions.RED], ['藍方', n.factions.BLUE]].map(([a, b]) => `<p><b>${a}</b>${b.join('、')}</p>`).join(''); e.push(n.kind === 'tactical' && this.S.brief || n.brief);
    if (n.kind === 'tactical') { e.push(`台灣防空網${D.Taiwan_Air_Defense.values[S.Taiwan_Air_Defense]}，藍方能源 ${S.Blue_Energy_Level}%`); e.push(`紅軍彈藥庫存 ${S.Red_Ammo_Stockpile}%，美軍航艦剩 ${S.US_Carrier_HP}%，${S.Coalition_Response_Hours} 小時後${this.side === 'CN' ? '重返' : '抵達'}`); }
    else if (n.blue) { if (m.extra) e.push('紅軍握有制空優勢，前兩波多 1 架敵機'); if (m.drop) e.push('紅軍彈藥見底，每波少 1 架敵機'); if (m.ammo < 1 || m.fuel < 90) e.push(`能源吃緊：彈藥 ${Math.round(m.ammo * 100)}%，燃油 ${m.fuel}%`); if (m.coalition) e.push(`聯軍 ${S.Coalition_Response_Hours} 小時後抵達`); }
    else if (n.kind === 'clash') { e.push(`彈藥庫存 ${S.Red_Ammo_Stockpile}%，可發射鷹擊-20 共 ${m.yj} 枚`); if (S.Korea_US_Forces !== 'AVAILABLE') e.push('駐韓美軍困在半島，每波少 1 架敵機'); if (S.Blue_Energy_Level < 60) e.push('藍方能源吃緊，每波再少 1 架敵機'); }
    else { if (m.fewer) e.push(`制空優勢：前兩波敵機最多各少 ${m.fewer} 架`); if (m.ammo < 1) e.push(`資源吃緊：彈藥 ${Math.round(m.ammo * 100)}%，燃油 ${m.fuel}%`); e.push(`外部勢力 ${S.Coalition_Response_Hours} 小時後介入，遊戲中約 ${Math.round(m.coalition / 60 * 10) / 10} 分鐘`); }
    if (n.kind !== 'clash' && n.kind !== 'tactical') { const w = this.war(), [a, b] = MODE_INFO[w]; e.push(`${a}：${b}`); } $('c2fb').hidden = !this.canField();
    $('c2e').innerHTML = e.map(x => `<li>${x}</li>`).join(''); if (n.kind !== 'tactical') this.o.crew(this.side); $('c2go').textContent = n.kind === 'tactical' ? (this.side === 'CN' ? '接手藍方指揮' : '開始指揮') : `駕駛${n.kind === 'hunt' ? this.side === 'US' ? ' P-8A ' : ' P-3C ' : this.sp(this.o.jetName())}出擊`; $('c2sb').hidden = !this.canSand(); this.crewBtn(); $('c2sb').textContent = '用戰術沙盤指揮'; $('c2go').focus({ preventScroll: true }); $('card2').scrollTop = 0;
  }
  // 第一階段結算
  summary() {
    const v = this.view, m = v.summary, red = this.side === 'CN', win = (m.winner === 'red') === red, D = this.d.state, L = this.S.labels || {}, fmt = (k, x) => D[k].values && !Array.isArray(D[k].values) ? D[k].values[x] : `${x}${D[k].unit ? ' ' + D[k].unit : ''}`;
    $('smt').textContent = win ? '第一階段：達成目標' : '第一階段：未達目標'; $('sum').className = win ? 'win' : ''; $('smw').textContent = `${m.why}。`; $('sml').innerHTML = m.lines.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
    $('smv').innerHTML = Object.keys(D).filter(k => k !== 'Selected_Branch' && m.before && m.before[k] !== v.world[k]).map(k => `<div><dt>${L[k] || D[k].label}</dt><dd>${fmt(k, m.before[k])} → ${fmt(k, v.world[k])}</dd></div>`).join('') || '<div><dt>局勢沒有變化</dt><dd></dd></div>';
    $('smgo').textContent = this.side !== 'TW' ? '進入西太平洋對決' : '進入海峽之盾';
  }
  // 音效
  hum(k) { const s = this.o.snd; if (!s.c) return; if (this.hc !== s.c) { this.hg = null; this.hc = s.c; } if (!this.hg && k) { const c = s.c, g = this.hg = c.createGain(); g.gain.value = 0; for (const [f, a] of [[50, .5], [100.7, .22], [151, .1]]) { const o = c.createOscillator(), q = c.createGain(); o.frequency.value = f; q.gain.value = a; o.connect(q).connect(g); o.start(); } const n = c.createBufferSource(), f = c.createBiquadFilter(), q = c.createGain(); n.buffer = s.nb; n.loop = true; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .6; q.gain.value = .13; n.connect(f).connect(q).connect(g); n.start(); g.connect(s.m); } this.hg?.gain.setTargetAtTime(k * .2, s.c.currentTime, .4); }
  beep() { for (let i = 0; i < 5; i++) (this.bq ||= []).push({ s: i * .085, f: [1180, 1560, 990, 1320][Math.random() * 4 | 0] }); }
  sound(dt) { const s = this.o.snd; this.tk = (this.tk || 0) + dt; if (this.tk > 1) { this.tk -= 1; this.to = !this.to; s.noise(.035, this.to ? 5200 : 3900, 2500, .16, 6, 'bandpass'); } if ((this.bn = (this.bn ?? 5) - dt) < 0) { this.bn = 6 + Math.random() * 7; this.beep(); } if (this.bq?.length) this.bq = this.bq.filter(b => (b.s -= dt) > 0 || s.tone(b.f, .05, .028, 'sine')); }
  update(dt) {
    if (this.fsm.state === 'DECISION') this.net.transport.tick(dt);
    if (this.fsm.state === 'SANDBOX') { if (this.sumT > 0) { if ((this.sumT -= dt) <= 0) return this.fsm.go('SUMMARY'); } else this.net.transport.tick(dt); return this.sb.update(dt); }
    if (this.fsm.state === 'PHASE_3') return this.tac.update(dt); if (!this.bkOn) return; this.t += dt; const s = this.fsm.state, bk = this.bk; this.sound(dt); bk.update(dt); if (s === 'ESTABLISH') { const c = this.pro.establish.caption.join('\n'); $('cap').textContent = c.slice(0, Math.max(0, (this.t - .8) * 26)); if (this.t > Math.min(5, this.pro.establish.seconds)) { this.dr = 0; this.fsm.go('BRIEFING'); } }
    if (s === 'BRIEFING') { const l = this.pro.briefing[this.li].line; if (this.tw < l.length) { this.tw += dt * 15; $('line').textContent = l.slice(0, this.tw); } else if (this.auto && (this.hold += dt) > 1.8) this.nextLine(); }
    if (s === 'ALERT') { const A = this.pro.alert, k = Math.min(1, this.t / A.seconds), n = Math.round(A.countdownFrom * (this.t < 2 ? 1 - this.t / A.countdownFrom : (1 - 2 / A.countdownFrom) * (1 - ((this.t - 2) / (A.seconds - 2)) ** 1.6))), z = Math.max(0, n); $('tmn').textContent = `T-MINUS 00:${String(z / 60 | 0).padStart(2, '0')}:${String(z % 60).padStart(2, '0')}`; if ((this.alarm -= dt) < 0) { this.alarm = .62; this.al = !this.al; this.o.snd.tone(this.al ? 620 : 465, .5, .09, 'sawtooth'); } if (k >= 1) this.fsm.go('TRANSITION'); }
    if (s === 'TRANSITION' && this.t > 3.6 && !this.carded) this.card();
  }
}
