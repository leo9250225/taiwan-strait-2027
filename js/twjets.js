// 主線才會派出的台灣座機：經國號、幻象 2000-5。機庫不列，由指揮中心指派
import * as THREE from 'three';
import * as A from './aircraft.js';
import { buildUnit } from './field-models.js';
const { M, merge, gearLeg, mesh } = A, V = (x, y, z) => new THREE.Vector3(x, y, z);
const rig = (k, L, tip, [n, m, mx]) => () => { const root = buildUnit(k), gear = new THREE.Group(), hook = new THREE.Group(); mesh(merge([gearLeg(0, n - L / 2, -.5, -1.95, .3), gearLeg(mx, m - L / 2, -.4, -1.95, .4), gearLeg(-mx, m - L / 2, -.4, -1.95, .4)]), M.plain, gear); hook.visible = false; root.add(gear, hook); return { root, folds: [], gear, gearH: 1.95, hook, burners: root.children.filter(c => c.flame), tips: [V(tip[0], 0, tip[1] - L / 2), V(-tip[0], 0, tip[1] - L / 2)], probe: V(0, .9, -3), L }; };
Object.assign(A.JETS, {
  idf: { name: '經國號', en: 'F-CK-1 經國號', side: 'TW', role: '防空', only: 1, hp: 88, speed: .96, turn: 1.12, aam: 6, asm: 0, w: ['天劍二型', '萬劍彈', '萬劍彈', '萬劍彈'], sk: 'agile', skill: '急轉閃避', skillInfo: '7 秒內轉得更快，甩開追來的飛彈', build: rig('idf', 14.2, [4.3, 10.4], [4.8, 8.8, 1.1]) },
  m2000: { name: '幻象 2000-5', en: 'Mirage 2000-5', side: 'TW', role: '制空', only: 1, hp: 92, speed: 1.07, turn: 1.08, aam: 6, asm: 0, w: ['MICA', 'MICA', 'MICA', 'MICA'], sk: 'dash', skill: '高速攔截', skillInfo: '7 秒全速衝刺，不耗燃油', build: rig('m2000', 14.4, [4.6, 12.6], [4.9, 9.2, 1.5]) },
  // 美國線沖繩：嘉手納的 F-15EX，僚機是那霸的 F-15J
  f15ex: { name: 'F-15EX', en: 'F-15EX 鷹式 II', side: 'US', role: '制空', only: 1, hp: 118, speed: 1.08, turn: 1.08, aam: 12, asm: 0, w: ['AIM-120', 'AIM-120', 'AIM-120', 'AIM-120'], sk: 'salvo', skill: '齊射', skillInfo: '一次向最多 4 個目標發射飛彈', build: rig('f15ex', 19.4, [6.5, 13.4], [5.6, 11.6, 1.4]) },
  f15j: { name: 'F-15J', en: 'F-15J', side: 'JP', role: '制空', only: 1, hp: 105, speed: 1.05, turn: 1.06, aam: 8, asm: 0, w: ['AAM-4B', 'AAM-4B', 'AAM-4B', 'AAM-4B'], sk: 'radar', skill: '遠程鎖定', skillInfo: '7 秒內鎖得更遠更快', build: rig('f15j', 19.4, [6.5, 13.4], [5.6, 11.6, 1.4]) }
});
