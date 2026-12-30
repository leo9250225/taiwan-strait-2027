// 聯合戰場裝備庫。數值是遊戲用的虛構比例，型號與武器依公開資料（見 docs/裝備依據.md）
// type：jet 戰機、heavy 大型機、uav 無人機、loiter 自殺式無人機、sam 防空飛彈、aaa 近迫砲（併在 sam）、tank 戰車、ifv 步戰車、ship 艦艇、missile 來襲飛彈
import { COUNTRY } from './tags.js';
const J = (country, branch, model, name, o) => ({ type: 'jet', country, branch, model, name, hp: 100, speed: 1, turn: 1, range: 2600, msl: 6, gun: 1, cm: 12, intercept: 0, r: 9, ...o });
export const ARSENAL = {
  /* 藍軍：空中 */
  f16v: J('TW', 'ROCAF', 'F-16V', 'F-16V', { w: 'AIM-120', turn: 1.1 }), idf: J('TW', 'ROCAF', 'IDF', 'IDF 經國號', { w: '天劍二型', hp: 85, speed: .95, turn: 1.06, msl: 4 }), m2000: J('TW', 'ROCAF', 'Mirage 2000', '幻象 2000-5', { w: 'MICA', hp: 88, speed: 1.05, turn: 1.04, msl: 4 }),
  f35c: J('US', 'USN', 'F-35C', 'F-35C', { w: 'AIM-120', gun: 0, stealth: .55, turn: 1.02 }), fa18e: J('US', 'USN', 'F/A-18E', 'F/A-18E', { w: 'AIM-120', hp: 110, speed: .97, msl: 8 }), f35b: J('JP', 'JASDF', 'F-35B', 'F-35B', { w: 'AIM-120', gun: 0, stealth: .55 }), typhoon: J('UK', 'RAF', 'Typhoon', '颱風戰機', { w: 'Meteor', speed: 1.05, turn: 1.1 }),
  p8a: { type: 'heavy', country: 'US', branch: 'USN', model: 'P-8A', name: 'P-8A 海上巡邏機', hp: 130, speed: .6, turn: .25, range: 0, cm: 6, r: 18, role: 'scan' }, mq9b: { type: 'uav', country: 'US', branch: 'USMC', model: 'MQ-9B', name: 'MQ-9B', hp: 40, speed: .36, turn: .4, range: 1500, w: 'AGM-114', msl: 4, r: 9, role: 'agm' }, teng: { type: 'uav', country: 'TW', branch: 'ROCAF', model: '騰雲', name: '騰雲無人機', hp: 38, speed: .36, turn: .4, range: 0, r: 9, role: 'scan' },
  /* 藍軍：地面與海上 */
  pac3: { type: 'sam', country: 'TW', branch: 'ROCAF', model: 'PAC-3', name: '愛國者三型', w: 'PAC-3 MSE', gunN: '35 快砲', hp: 160, range: 4600, msl: 8, cdm: 5, mspd: 620, intercept: .92, vsBM: 1, gun: 1, cm: 0, r: 16 }, tk3: { type: 'sam', country: 'TW', branch: 'ROCAF', model: '天弓三型', name: '天弓三型', w: '天弓三型', gunN: '35 快砲', hp: 160, range: 5400, msl: 6, cdm: 6.5, mspd: 640, intercept: .88, vsBM: 1, gun: 1, cm: 0, r: 16 },
  ls2: { type: 'sam', country: 'TW', branch: 'ROCA', model: '陸劍二', name: '陸射劍二', w: '天劍二型', hp: 90, range: 2600, msl: 8, cdm: 5, mspd: 520, intercept: .78, cm: 0, r: 10, ai: 1 }, sting: { type: 'sam', country: 'US', branch: 'USMC', model: 'Stinger', name: '刺針飛彈組', w: '刺針', hp: 45, range: 1500, msl: 4, cdm: 8, mspd: 460, intercept: .5, cm: 0, r: 6, ai: 1, soft: 1 },
  m1a2t: { type: 'tank', country: 'TW', branch: 'ROCA', model: 'M1A2T', name: 'M1A2T 戰車', w: '120 公厘主砲', gunN: '同軸機槍', hp: 220, speed: 15, range: 1700, dmg: 78, cdm: 5.2, shells: 40, cm: 4, r: 5 }, cm34: { type: 'ifv', country: 'TW', branch: 'ROCA', model: 'CM-34', name: 'CM-34 雲豹', gunN: '30 公厘機砲', hp: 95, speed: 22, range: 1200, acan: 1, cm: 4, r: 5 }, type10: { type: 'tank', country: 'JP', branch: 'JGSDF', model: 'Type 10', name: '10 式戰車', w: '120 公厘主砲', gunN: '同軸機槍', hp: 190, speed: 18, range: 1600, dmg: 74, cdm: 4, shells: 36, cm: 4, r: 5, ai: 1 },
  altius: { type: 'loiter', country: 'TW', branch: 'ROCA', model: 'ALTIUS-600M', name: 'ALTIUS-600M 自殺式無人機', hp: 12, speed: 62, range: 5000, dmg: 120, cm: 0, r: 3 },
  tuo: { type: 'ship', country: 'TW', branch: 'ROCN', model: '沱江級', name: '沱江級', w: '海劍二', gunN: '76 公厘艦砲', hp: 230, speed: 16, range: 2200, msl: 8, cdm: 9, mspd: 500, intercept: .7, gun: 1, cm: 0, r: 22 }, burke: { type: 'ship', country: 'US', branch: 'USN', model: 'DDG-85', name: '伯克級「麥坎貝爾號」', w: '標準二型', hp: 320, speed: 9, range: 4200, msl: 24, cdm: 7, mspd: 560, intercept: .82, gun: 1, cm: 0, r: 40 }, maya: { type: 'ship', country: 'JP', branch: 'JMSDF', model: '摩耶級', name: '摩耶級神盾艦', w: '標準二型', hp: 330, speed: 9, range: 4200, msl: 24, cdm: 7, mspd: 560, intercept: .82, gun: 1, cm: 0, r: 40 }, patrol: { type: 'ship', country: 'PH', branch: 'PCG', model: '巡邏艇', name: '菲律賓巡邏艇', hp: 110, speed: 11, range: 0, gun: 0, cm: 0, r: 20, role: 'rescue' },
  /* 紅軍：空中 */
  j16: J('CN', 'PLAAF', 'J-16', '殲-16', { w: '霹靂-15', hp: 108, msl: 8, turn: .99 }),
  j20: J('CN', 'PLAAF', 'J-20', '殲-20', { w: '霹靂-15', gun: 0, stealth: .6, speed: 1.04, turn: 1.04 }), j16d: J('CN', 'PLAAF', 'J-16D', '殲-16D', { w: '霹靂-15', gun: 0, jam: 1, hp: 105, msl: 4, turn: .98 }), j15t: J('CN', 'PLAN', 'J-15T', '殲-15T', { w: '霹靂-15', hp: 105, msl: 8 }), su35: J('RU', 'VKS', 'Su-35', '蘇-35', { w: 'R-77', hp: 105, turn: 1.14, msl: 8 }),
  h6n: { type: 'heavy', country: 'CN', branch: 'PLAAF', model: 'H-6N', name: '轟-6N', hp: 170, speed: .62, turn: .2, range: 0, cm: 6, r: 22, role: 'bomb', guess: 1 }, wz7: { type: 'uav', country: 'CN', branch: 'PLAAF', model: 'WZ-7', name: '無偵-7', hp: 40, speed: .5, turn: .35, range: 0, r: 12, role: 'scan' }, gj11: { type: 'uav', country: 'CN', branch: 'PLAAF', model: 'GJ-11', name: '攻擊-11', hp: 48, speed: .7, turn: .5, range: 1700, w: '精準導引炸彈', msl: 4, stealth: .6, r: 8, role: 'agm' },
  /* 紅軍：海上（海陸空聯合作戰） */
  s052: { type: 'ship', country: 'CN', branch: 'PLAN', model: '052D', name: '052D 驅逐艦', w: '紅旗-9B', gunN: '130 公厘艦砲', hp: 260, speed: 14, range: 2600, msl: 10, cdm: 8, mspd: 540, intercept: .74, gun: 1, cm: 0, r: 34 }, s071: { type: 'ship', country: 'CN', branch: 'PLAN', model: '071', name: '071 型登陸艦', hp: 520, speed: 12, range: 0, gun: 0, cm: 0, r: 42 },
  /* 紅軍：地面 */
  hq9b: { type: 'sam', country: 'CN', branch: 'PLA', model: 'HQ-9B', name: '紅旗-9B', w: '紅旗-9B', gunN: '陸盾-2000', hp: 160, range: 5400, msl: 8, cdm: 6, mspd: 640, intercept: .88, vsBM: 1, gun: 1, cm: 0, r: 16 }, hq16: { type: 'sam', country: 'CN', branch: 'PLA', model: 'HQ-16', name: '紅旗-16', w: '紅旗-16', gunN: '陸盾-2000', hp: 120, range: 3000, msl: 6, cdm: 5, mspd: 540, intercept: .78, gun: 1, cm: 0, r: 13 },
  t99a: { type: 'tank', country: 'CN', branch: 'PLA', model: '99A', name: '99A 戰車', w: '125 公厘主砲', gunN: '同軸機槍', hp: 215, speed: 15, range: 1700, dmg: 76, cdm: 4.6, shells: 42, cm: 4, r: 5 }, z05: { type: 'ifv', country: 'CN', branch: 'PLANMC', model: '05 兩棲車', name: '05 式兩棲步戰車', gunN: '30 公厘機砲', hp: 85, speed: 19, range: 1100, acan: 1, amph: 1, cm: 4, r: 5 },
  loiterCN: { type: 'loiter', country: 'CN', branch: 'PLA', model: '巡飛彈', name: '巡飛彈（自殺式無人機）', hp: 12, speed: 62, range: 5000, dmg: 110, cm: 0, r: 3 }, loiterKP: { type: 'loiter', country: 'KP', branch: 'KPA', model: '自殺無人機', name: '北韓自殺式無人機', hp: 10, speed: 56, range: 5000, dmg: 90, cm: 0, r: 3 },
  /* 來襲飛彈 */
  cj10: { type: 'missile', country: 'CN', branch: 'PLARF', model: 'CJ-10', name: '長劍-10', hp: 8, speed: 150, dmg: 60, r: 6 }, df16: { type: 'missile', country: 'CN', branch: 'PLARF', model: 'DF-16', name: '東風-16', hp: 14, speed: 300, dmg: 85, bm: 1, r: 7 }, tlam: { type: 'missile', country: 'US', branch: 'USN', model: 'Tomahawk', name: '戰斧飛彈', hp: 8, speed: 150, dmg: 60, r: 6 }, atacms: { type: 'missile', country: 'TW', branch: 'ROCA', model: 'ATACMS', name: 'ATACMS', hp: 14, speed: 300, dmg: 80, bm: 1, r: 7 },
};
ARSENAL.stingTW = { ...ARSENAL.sting, country: 'TW', branch: 'ROCA' };
for (const [k, u] of Object.entries(ARSENAL)) { u.id = k; u.faction = COUNTRY[u.country][1]; }
// 不直接出現在戰場上的國家支援。at 首次生效秒數，every 間隔
export const SUPPORT = [
  { country: 'PH', name: '基地支援', text: '每 45 秒替藍軍飛彈陣地補彈', at: 45, every: 45, do: 'resupply', side: 'BLUE' },
  { country: 'UK', name: '機載電戰', text: '每 60 秒干擾 10 秒，紅軍飛彈更容易偏掉', at: 40, every: 60, do: 'jamB', side: 'BLUE' },
  { country: 'AU', name: '海上巡邏協同', text: '每 50 秒標出全部紅軍 12 秒', at: 30, every: 50, do: 'scanB', side: 'BLUE' },
  { country: 'KR', name: '半島牽制', text: '北韓無人機的間隔變長', side: 'BLUE' }, { country: 'IN', name: '麻六甲封鎖', text: '紅軍飛彈補充變慢', side: 'BLUE' }, { country: 'EU', name: '經濟制裁', text: '紅軍每波遠程飛彈少 1 枚', side: 'BLUE' },
  { country: 'RU', name: '遠程偵察支援', text: '每 50 秒標出全部藍軍 12 秒；日本海牽制讓日軍增援變慢', at: 35, every: 50, do: 'scanR', side: 'RED' }, { country: 'KP', name: '火砲牽制、無人機', text: '每 38 秒放出 2 架自殺式無人機', at: 28, every: 38, do: 'kp', side: 'RED' }, { country: 'PK', name: '印度洋牽制', text: '印度封鎖效果減半', side: 'RED' },
];
// F1／F2／F3 可以操控的載具
export const CREW = { BLUE: { AIR: ['f16v', 'f35c', 'idf', 'm2000'], SAM: ['pac3', 'tk3'], ARMOR: ['m1a2t', 'cm34', 'altius'] }, RED: { AIR: ['j20', 'j16d'], SAM: ['hq9b', 'hq16'], ARMOR: ['t99a', 'z05', 'loiterCN'] } };

// 有核對過外形的裝備照片（img/u_代號.webp）。外形有誤或還沒做的不列，圖鑑會標「圖片待補」
export const PHOTO = new Set('f16v idf m2000 pac3 tk3 m1a2t cm34 teng tuo s052 s071 f35c fa18e p8a burke mq9b type10 maya typhoon patrol j20 j15t h6n wz7 gj11 hq9b hq16 t99a z05 loiterCN df16 cj10 su35 loiterKP gdf ld2000 p3c mk46 mk54'.split(' '));
// 還沒有參考照片，先用遊戲 3D 模型拍的圖，圖鑑會標「3D 模型」
export const RENDER = new Set('f35b ls2 sting stingTW altius j16 j16d tlam atacms'.split(' ')); for (const k of RENDER) PHOTO.add(k);
// 防空陣地附屬火砲，在戰場上跟著飛彈陣地一起出現
export const ANNEX = [{ id: 'gdf', faction: 'BLUE', country: 'TW', name: '35 公厘雙管快砲', note: '配屬愛國者、天弓陣地' }, { id: 'p3c', faction: 'BLUE', country: 'TW', name: 'P-3C 反潛機', note: '反潛任務座機，投 MK 46 魚雷' }, { id: 'mk46', faction: 'BLUE', country: 'TW', name: 'MK 46 魚雷', note: 'P-3C 空投，追擊潛艦' }, { id: 'mk54', faction: 'BLUE', country: 'US', name: 'Mk 54 魚雷', note: 'P-8A 空投，追擊潛艦' }, { id: 'ld2000', faction: 'RED', country: 'CN', name: '陸盾-2000', note: '配屬紅旗-9B、紅旗-16 陣地' }];
