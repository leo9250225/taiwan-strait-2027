// 盟軍介入判定：戰略層算出 interventionMode，戰場層依它決定哪些國家能上場。純規則，前後端共用
export const DUEL = 'DUEL_ONLY', REGIONAL = 'REGIONAL_WAR', GLOBAL = 'GLOBAL_COALITION', MODE_ORDER = [DUEL, REGIONAL, GLOBAL];
export const MODE_INFO = { [DUEL]: ['台海單挑', '只有台灣與中國交戰，其餘國家觀望'], [REGIONAL]: ['區域戰爭', '美日澳菲增援；俄羅斯、北韓出手牽制'], [GLOBAL]: ['全球聯軍', '12 國全面連動'] };
const R = { [DUEL]: ['TW', 'CN'] }; R[REGIONAL] = [...R[DUEL], 'US', 'JP', 'AU', 'PH', 'RU', 'KP']; R[GLOBAL] = [...R[REGIONAL], 'UK', 'EU', 'IN', 'KR', 'PK'];
export const ROSTER = R, active = (mode, c) => (R[mode] || R[DUEL]).includes(c);
// 五角大廈選 US_GLOBAL 或警戒值 85 以上：全球；封鎖且警戒值未滿 70、美軍沒有出手：單挑；其餘：區域
export function interventionMode({ Selected_Branch: b, Global_Alert: a }, us) { if (us === 'US_GLOBAL' || a >= 85) return GLOBAL; if (a < 70 && us !== 'US_SURGE' && (b === 'B_BLOCKADE' || !b || b === 'NONE')) return DUEL; return REGIONAL; }
// 戰爭只會擴大，不會因為警戒值回落而縮回去
export const widen = (a, b) => MODE_ORDER[Math.max(MODE_ORDER.indexOf(a), MODE_ORDER.indexOf(b), 0)];
