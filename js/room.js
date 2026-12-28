// 三席位房間：權威狀態、指令、結算、情報迷霧。不碰畫面，瀏覽器與 Node 都能跑。
// 單機用 LocalTransport；連線時把 Room 搬到伺服器，換一個 transport 就好。
import { initialState, applyEffects } from './state.js';
import { Phase1, filterBattle } from './phase1.js';
import { nationStatus, endTurn } from './nations.js';
import { interventionMode, widen, active, DUEL, REGIONAL, MODE_INFO } from './intervention.js';
export const FACTIONS = ['ZHONGNANHAI_CN', 'HENGSHAN_TW', 'PENTAGON_US'], ALLIES = ['HENGSHAN_TW', 'PENTAGON_US'];
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), clone = o => JSON.parse(JSON.stringify(o));
const isAlly = f => ALLIES.includes(f);
// 第一階段之後：中美航艦對決，台灣直接進海峽之盾
const after = f => f === 'HENGSHAN_TW' ? 'PHASE_3_AMPHIBIOUS_LANDING' : 'PHASE_2_PACIFIC_CLASH';
export const RoomState = (roomId, def) => ({ roomId, stage: 'FACTION_SELECT', turn: 1, timeLeft: null, seq: 0, clock: 0, intelSharing: true, slots: Object.fromEntries(FACTIONS.map(f => [f, { playerId: null, isAI: true, isReady: false, lockedChoice: null }])), revealed: false, interventionMode: DUEL, combos: [], mods: {}, world: initialState(def), start: null, nodes: {}, battle: null, summary: null, units: [], chat: [] });

/* 每位玩家只拿得到自己該看到的資料。送出去之前一定要先過這個函式 */
export function getFilteredViewForFaction(full, viewer) {
  if (!FACTIONS.includes(viewer)) throw Error('未知陣營'); const s = clone(full), share = f => f === viewer || (full.intelSharing && isAlly(f) && isAlly(viewer));
  for (const f of FACTIONS) { const a = s.slots[f]; s.slots[f] = { isAI: a.isAI, isReady: a.isReady, isOccupied: a.isAI || a.playerId !== null, isYou: f === viewer, lockedChoice: s.revealed || share(f) ? a.lockedChoice : null }; if (f !== viewer) delete s.nodes[f]; }
  s.units = s.units.filter(u => share(u.faction) || u.detectedBy?.some(share)).map(({ detectedBy, target, ...u }) => share(u.faction) ? { ...u, target } : u);
  if (!isAlly(viewer)) { delete s.chat; delete s.intelSharing; } s.battle = filterBattle(s.battle, viewer, share); return { ...s, viewer, Selected_Faction: viewer, Current_Layer: s.stage, nations: nationStatus(s.world, full.revealed ? full.mods : {}, full.interventionMode) };
}

/* 三方決策合併：依 CN、US、TW 順序套用效果，再套組合加成 */
export function resolveStrategyTurn(def, choices) {
  let w = initialState(def); const find = f => { const s = Object.values(def.sides).find(s => s.faction === f); return def.phases[s.prologue].choices.find(c => c.id === choices[f]); };
  const mods = {}; for (const f of ['ZHONGNANHAI_CN', 'PENTAGON_US', 'HENGSHAN_TW']) { const c = find(f); w = applyEffects(def, w, c.effects); for (const [k, v] of Object.entries(c.mods || {})) mods[k] = (mods[k] || 0) + v; }
  const ids = Object.values(choices), combos = def.resolution.combos.filter(c => c.when.every(x => ids.includes(x))); for (const c of combos) w = applyEffects(def, w, c.effects);
  w.Coalition_Response_Hours = Math.max(def.resolution.minHours, w.Coalition_Response_Hours); w.Selected_Branch = choices.ZHONGNANHAI_CN;
  return { world: w, start: { ...w }, interventionMode: interventionMode(w, choices.PENTAGON_US), mods, combos: combos.map(({ name, text }) => ({ name, text })), nodes: Object.fromEntries(FACTIONS.map(f => [f, find('ZHONGNANHAI_CN').next_node])) };
}

export class Room {
  constructor(roomId, def, { turnSeconds = null, rnd = Math.random, battleDef = null } = {}) { this.def = def; this.battleDef = battleDef; this.turnSeconds = turnSeconds; this.rnd = rnd; this.s = RoomState(roomId, def); this.subs = new Map(); this.syncT = 0; }
  choices(f) { return this.def.phases[Object.values(this.def.sides).find(s => s.faction === f).prologue].choices; }
  // from 由連線層認證後帶入，不採信封包自己寫的身分
  handle(raw, from) {
    const no = error => ({ ok: false, error }); let a; try { a = typeof raw === 'string' ? JSON.parse(raw) : clone(raw); } catch { return no('封包格式錯誤'); }
    const s = this.s; if (!a || typeof a !== 'object' || a.roomId !== s.roomId) return no('房間不符'); if (!FACTIONS.includes(a.faction)) return no('未知陣營'); if (!own(HANDLERS, a.actionType)) return no('未知指令');
    if (typeof from !== 'string' || !from) return no('未登入'); if (a.actionType !== 'JOIN' && s.slots[a.faction].playerId !== from) return no('這不是你的席位');
    const p = a.payload && typeof a.payload === 'object' ? a.payload : {}, e = HANDLERS[a.actionType](this, a.faction, p, from); if (e) return no(e); this.sync(); return { ok: true, seq: s.seq };
  }
  // 介入程度跟著警戒值往上走；沙盤進行中看即時警戒值
  widen(m) { const s = this.s, o = s.interventionMode; s.interventionMode = widen(o, m); if (o !== s.interventionMode) { const [n, t] = MODE_INFO[s.interventionMode]; this.sim?.say('a', `介入升級　${n}：${t}`); } if (this.sim) this.sim.standby = !active(s.interventionMode, 'US'); }
  watch() { const s = this.s; if (s.revealed && s.stage !== 'STRATEGY_ROOM') this.widen(interventionMode({ ...s.world, Global_Alert: s.battle && !s.battle.over ? s.battle.alert : s.world.Global_Alert }, s.slots.PENTAGON_US.lockedChoice)); }
  startStrategy() { const s = this.s; s.interventionMode = DUEL; s.stage = 'STRATEGY_ROOM'; s.revealed = false; s.combos = []; s.timeLeft = this.turnSeconds; for (const f of FACTIONS) { const a = s.slots[f]; a.isReady = false; a.lockedChoice = null; if (a.isAI) this.autoPick(f); } }
  autoPick(f) { const c = this.choices(f), a = this.s.slots[f]; a.lockedChoice = c[Math.min(c.length - 1, this.rnd() * c.length | 0)].id; a.isReady = true; }
  tryResolve() { const s = this.s; if (!FACTIONS.every(f => s.slots[f].isReady)) return; const r = resolveStrategyTurn(this.def, Object.fromEntries(FACTIONS.map(f => [f, s.slots[f].lockedChoice]))); Object.assign(s, r, { revealed: true, timeLeft: null, stage: 'BATTLEFIELD' }); }
  // 三方共用的戰術沙盤：呼叫一次就依紅方方案開戰
  enterBattlefield(branch) { const s = this.s; this.sim = new Phase1(this.battleDef, branch, s.world, s.mods, Object.fromEntries(FACTIONS.map(f => [f, s.slots[f].isAI])), this.rnd); s.battle = this.sim.s; this.sim.standby = !active(s.interventionMode, 'US'); this.syncT = 0; }
  endSandbox() { const s = this.s, o = this.sim.outcome(), D = this.battleDef[s.world.Selected_Branch]; this.sim = null; let w = applyEffects(this.def, s.world, { Global_Alert: o.alert, Blue_Energy_Level: '-' + o.energy, Coalition_Response_Hours: '*0.5' }); w = this.settle(w, D.result[o.winner]); s.world = w; for (const f of FACTIONS) s.nodes[f] = after(f); this.summarize(o.winner, o.why, o.lines); }
  // 結算共用：能源消耗倍率、航母受擊風險、各國每回合效果
  settle(w, fx, turn = true) { const m = this.s.mods, e = { ...fx }; if (/^-/.test(e.Blue_Energy_Level) && m.energyUse) e.Blue_Energy_Level = String(Math.round(+e.Blue_Energy_Level * (1 + m.energyUse))); w = applyEffects(this.def, w, e); return turn ? endTurn(this.def, w, m, this.s.interventionMode) : w; }
  summarize(winner, why, lines) { const s = this.s, m = s.mods; if (this.rnd() < Math.max(0, .2 + (m.carrierRisk || 0))) { s.world = applyEffects(this.def, s.world, { US_Carrier_HP: '-15' }); lines = [...lines, ['美軍航艦', '途中受擊 −15%']]; } s.summary = { winner, why, lines, before: s.start }; s.stage = 'PHASE1_SUMMARY'; for (const f of FACTIONS) s.slots[f].isReady = s.slots[f].isAI; }
  // 策略層負責倒數；戰場層負責推進單位並定時同步
  tick(dt) {
    const s = this.s; s.clock += dt; if (s.stage === 'STRATEGY_ROOM' && s.timeLeft !== null) { const b = Math.ceil(s.timeLeft); s.timeLeft = Math.max(0, s.timeLeft - dt); if (!s.timeLeft) { for (const f of FACTIONS) if (!s.slots[f].isReady) this.autoPick(f); this.tryResolve(); this.sync(); } else if (Math.ceil(s.timeLeft) !== b) this.sync(); }
    if (this.sim && !this.paused) { this.sim.tick(dt); if (this.sim.s.over) { this.endSandbox(); this.sync(); } else if ((this.syncT += dt) >= .1) { this.syncT = 0; this.sync(); } }
    if (s.stage === 'BATTLEFIELD' && s.units.length) { for (const u of s.units) { u.x += (u.vx || 0) * dt; u.y += (u.vy || 0) * dt; u.z += (u.vz || 0) * dt; } if ((this.syncT += dt) >= .1) { this.syncT = 0; this.sync(); } }
  }
  subscribe(faction, playerId, cb) { if (this.s.slots[faction]?.playerId !== playerId) throw Error('這不是你的席位'); this.subs.set(faction, cb); this.push(faction); return () => this.subs.delete(faction); }
  push(f) { this.subs.get(f)?.(JSON.stringify({ type: 'STATE_SYNC', seq: this.s.seq, state: getFilteredViewForFaction(this.s, f) })); }
  sync() { this.watch(); this.s.seq++; for (const f of this.subs.keys()) this.push(f); }
}
const HANDLERS = {
  JOIN(r, f, p, from) { const a = r.s.slots[f]; if (r.s.stage !== 'FACTION_SELECT') return '已經開局'; if (a.playerId && a.playerId !== from) return '席位已有人'; if (FACTIONS.some(x => x !== f && r.s.slots[x].playerId === from)) return '一人只能坐一席'; Object.assign(a, { playerId: from, isAI: false, isReady: false }); },
  SET_READY(r, f, p) { const s = r.s; if (s.stage !== 'FACTION_SELECT') return '已經開局'; s.slots[f].isReady = p.ready !== false; if (FACTIONS.every(x => s.slots[x].isAI || s.slots[x].isReady)) r.startStrategy(); },
  LOCK_DECISION(r, f, p) { const a = r.s.slots[f]; if (r.s.stage !== 'STRATEGY_ROOM') return '現在不能決策'; if (a.isReady) return '已經鎖定'; if (!r.choices(f).some(c => c.id === p.choice)) return '沒有這個方案'; a.lockedChoice = p.choice; a.isReady = true; r.tryResolve(); },
  SET_INTEL_SHARING(r, f, p) { if (!isAlly(f)) return '只有藍方同盟能用'; r.s.intelSharing = !!p.on; },
  ALLIED_CHAT(r, f, p) { if (!isAlly(f)) return '只有藍方同盟能用'; const t = typeof p.text === 'string' ? p.text.trim().slice(0, 200) : ''; if (!t) return '訊息是空的'; r.s.chat.push({ faction: f, text: t, at: +r.s.clock.toFixed(1) }); if (r.s.chat.length > 50) r.s.chat.shift(); },
  // 原型先由客戶端回報戰果；連線版改由伺服器的戰場模擬產生
  BATTLE_RESULT(r, f, p) { const s = r.s, n = r.def.phases[s.nodes[f]]; if (s.stage !== 'BATTLEFIELD' || s.battle || !n?.next_node) return '沒有進行中的戰鬥'; const out = {}; for (const [k, v] of Object.entries(p.out || {})) if (own(r.def.state, k) && Number.isFinite(v)) out[k] = v; s.world = r.settle(applyEffects(r.def, s.world, out), isAlly(f) && p.win ? n.fly?.win || {} : n.exit_modifiers, !!n.phase1End || n.kind === 'clash'); if (!p.win && !isAlly(f)) s.world = applyEffects(r.def, s.world, r.def.loss_penalty); s.nodes[f] = n.phase1End ? after(f) : n.next_node; if (f === 'PENTAGON_US') r.widen(REGIONAL); if (isAlly(f)) s.mods.flyWins = (s.mods.flyWins || 0) + (p.win ? 1 : 0); if (n.phase1End && isAlly(f)) { const w = s.mods.flyWins; r.summarize(w > 1 ? 'blue' : 'red', w > 2 ? '三個戰場全部守住' : w > 1 ? '守住兩個戰場' : '多數戰場失守', [['守住的戰場', `${w}/3`], ['聯軍抵達', `${s.world.Coalition_Response_Hours} 小時`]]); } else if (n.phase1End) r.summarize(p.win ? 'red' : 'blue', p.win ? '三個戰場全部突破' : '帶傷突破，損失慘重', [['外部介入', `${s.world.Coalition_Response_Hours} 小時`], ['國際警戒值', Math.round(s.world.Global_Alert)]]); },
  START_SANDBOX(r, f) { const s = r.s; if (s.stage !== 'BATTLEFIELD' || !r.battleDef || !/^PHASE_1_[ABC]$/.test(s.nodes[f] || '')) return '現在不能開戰'; if (r.sim) return; r.enterBattlefield(s.world.Selected_Branch); },
  BATTLE_ORDER(r, f, p) { if (!r.sim) return '沒有進行中的戰鬥'; const e = r.sim.order(f, p); if (!e && f === 'PENTAGON_US') r.widen(REGIONAL); return e; },
  CONTINUE(r, f) { const s = r.s; if (s.stage !== 'PHASE1_SUMMARY') return '還沒結算'; s.slots[f].isReady = true; if (FACTIONS.every(x => s.slots[x].isReady)) { s.stage = 'BATTLEFIELD'; s.battle = null; s.turn++; r.widen(REGIONAL); if (s.world.Global_Alert < 70) s.world = applyEffects(r.def, s.world, { Global_Alert: 70 }); /* 航艦決戰與登陸都已超出單挑 */ } }
};

/* 單機傳輸層：介面與 WebSocket 版相同（send、onSync、tick） */
export class LocalTransport {
  constructor(room, playerId) { this.room = room; this.id = playerId; }
  send(packet) { return this.room.handle(packet, this.id); }
  onSync(faction, cb) { return this.room.subscribe(faction, this.id, m => cb(JSON.parse(m).state)); }
  tick(dt) { this.room.tick(dt); }
}
export class RoomClient {
  constructor(transport, roomId, faction) { Object.assign(this, { transport, roomId, faction, view: null }); }
  listen(cb) { this.off?.(); this.off = this.transport.onSync(this.faction, v => { this.view = v; cb?.(v); }); }
  dispatchAction({ actionType, payload = {}, roomId = this.roomId, faction = this.faction, timestamp = Date.now() }) { return this.transport.send(JSON.stringify({ roomId, faction, actionType, payload, timestamp })); }
}
// 單機開局：玩家坐一席，其餘交給 AI。saved 用來接續存檔
export function localGame(def, faction, saved, opt) {
  const room = new Room('LOCAL', def, opt), c = new RoomClient(new LocalTransport(room, 'local-player'), 'LOCAL', faction); c.dispatchAction({ actionType: 'JOIN' }); c.dispatchAction({ actionType: 'SET_READY' });
  if (saved) Object.assign(room.s, { stage: 'BATTLEFIELD', revealed: true, world: { ...saved.state }, start: { ...(saved.start || saved.state) }, mods: { ...saved.mods }, interventionMode: saved.interventionMode || interventionMode(saved.state), nodes: { [faction]: saved.node } }); c.listen(); return c;
}
