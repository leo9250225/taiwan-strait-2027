// 戰役狀態與場景狀態機。純資料邏輯，不碰畫面，方便移植到其他引擎。
export function initialState(def) { return Object.fromEntries(Object.entries(def.state).map(([k, d]) => [k, d.initial])); }
// 效果寫法："*0.7" 是倍率，"+55"／"-30" 是增減，數字或其他字串是直接設定
export function applyEffects(def, state, effects = {}) {
  const s = { ...state };
  for (const [k, e] of Object.entries(effects)) { const d = def.state[k]; let v = typeof e === 'string' && /^[+-]\d+(\.\d+)?$/.test(e) ? s[k] + +e : typeof e === 'string' && /^\*\d*\.?\d+$/.test(e) ? Math.round(s[k] * +e.slice(1)) : e; if (typeof v === 'number') v = Math.min(d.max, Math.max(d.min, v)); s[k] = v; }
  return s;
}
export class Machine {
  constructor(def, onEnter) { this.def = def.machine; this.state = this.def.initial; this.onEnter = onEnter; }
  can(to) { return this.def.transitions[this.state]?.includes(to); }
  go(to) { if (!this.can(to)) { console.warn(`狀態機拒絕 ${this.state} → ${to}`); return false; } const from = this.state; this.state = to; this.onEnter?.(to, from); return true; }
}
// 戰役數值如何影響飛行任務。drop = 每波少幾架敵機
export function missionMods(s, node, blue) {
  const clash = node === 'clash';
  // 藍方看的是自己的能源，還有紅方的制空與彈藥
  if (blue) return { fewer: 0, drop: s.Red_Ammo_Stockpile < 60 ? 1 : 0, extra: s.Initial_Air_Control > 65 ? 1 : 0, missileRate: 1, ammo: s.Blue_Energy_Level < 50 ? .75 : 1, fuel: Math.round(70 + s.Blue_Energy_Level * .3), coalition: clash ? 0 : s.Coalition_Response_Hours * 12, yj: 5 };
  const drop = (s.Korea_US_Forces === 'LOCKED_ON_PENINSULA' ? 1 : 0) + (s.Blue_Energy_Level < 60 ? 1 : 0);
  return { fewer: Math.max(0, Math.round((s.Initial_Air_Control - 50) / 17)), drop: clash ? drop : 0, missileRate: +(1.5 - s.Global_Alert / 100).toFixed(2), ammo: +(1 - Math.max(0, s.Resource_Strain - 20) / 130).toFixed(2), fuel: Math.round(100 - Math.max(0, s.Resource_Strain - 20) * .75), coalition: clash ? 0 : s.Coalition_Response_Hours * 12, yj: Math.floor(s.Red_Ammo_Stockpile / 20) };
}
