// 12 國連動狀態：純規則。一回合 = 結束一場戰鬥
import { applyEffects } from './state.js';
import { active, GLOBAL, DUEL } from './intervention.js';
export function nationStatus(w, mods = {}, mode = DUEL) {
  const C = w.Selected_Branch === 'C_DIVERSION', eu = mode === GLOBAL, pinned = !mods.freeIndia, us = w.Coalition_Response_Hours <= 6, N = (id, name, side, on, text) => active(mode, id) ? { id, name, side, on, text } : { id, name, side, on: 'off', text: 'STANDBY（觀望中）', standby: true };
  return [
    N('TW', '台灣', 'blue', 'on', { INTACT: '防空網完整', DAMAGED: '防空網受損', FATIGUED: '防空網疲乏' }[w.Taiwan_Air_Defense]), N('US', '美國', 'blue', us ? 'on' : 'wait', us ? '即將參戰' : `${w.Coalition_Response_Hours} 小時後介入`), N('JP', '日本', 'blue', us ? 'on' : 'wait', '協防，20% 兵力遭俄羅斯牽制'),
    N('AU', '澳洲', 'blue', 'on', '提供區域基地'), N('PH', '菲律賓', 'blue', 'on', '巴士海峽反潛'), N('UK', '英國', 'blue', 'on', '情報共享，聯軍偵測 +15%'), N('EU', '歐盟', 'blue', eu ? 'on' : 'wait', eu ? '全面制裁，紅方彈藥每回合 −10%' : ''),
    N('KR', '韓國', 'blue', C ? 'off' : 'wait', C ? '與駐韓美軍困在半島' : '待命'), N('IN', '印度', 'blue', 'on', pinned ? '封鎖麻六甲，部分兵力遭巴基斯坦牽制' : '封鎖麻六甲，切斷紅方 25% 海上能源補給'),
    N('RU', '俄羅斯', 'red', 'on', '日本海牽制，供應陸上能源'), N('KP', '北韓', 'red', 'on', C ? '半島危機，鎖定韓美兵力' : '在半島施壓，牽制駐韓美軍'), N('PK', '巴基斯坦', 'red', pinned ? 'on' : 'off', pinned ? '印度洋牽制印度海空軍' : '印度洋牽制被外交抵銷')];
}
export function endTurn(def, w, mods = {}, mode = DUEL) { let a = 0; if (mode === GLOBAL) a += 10; a += mods.redAmmoTurn || 0; return applyEffects(def, w, { Red_Ammo_Stockpile: '-' + a, ...(mods.freeIndia && { Resource_Strain: '+10' }) }); }
