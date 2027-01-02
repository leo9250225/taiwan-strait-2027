// 地對空、艦對空實戰：純邏輯，沒有畫面。座標以陣地或軍艦為原點，-z 是敵人來的方向。數值都是遊戲平衡用的虛構比例
// 武器代號跟著 hog.js 的 ARMS；own 是畫面上的裝備模型
import { REAL } from './reach.js';
import { AASK } from './skills.js';
export const KIT = {
  tk3: { own: 'tk3', n: '天弓三型', gunN: '35 快砲', range: 3400, spd: 640, cd: 1.5, lock: 1.2, pk: { air: .84, bm: .8, msl: .72 } },
  tk2: { own: 'tk2', n: '天弓二型', gunN: '35 快砲', range: 3200, spd: 620, cd: 1.4, lock: 1.1, pk: { air: .82, drone: .9 } },
  pac3: { own: 'pac3', n: '愛國者三型', gunN: '35 快砲', range: 2900, spd: 660, cd: 1.2, lock: 1, pk: { air: .9, bm: .94, msl: .8, drone: .95 } },
  tc2: { own: 'ls2', n: '陸射劍二', gunN: '35 快砲', range: 2000, spd: 540, cd: .9, lock: .6, pk: { drone: .92, heli: .9 } },
  stg: { own: 'stingTW', n: '刺針', gunN: '35 快砲', range: 1300, spd: 500, cd: 4, lock: 2.5, pk: { drone: .82, heli: .84 } },
  gun: { own: 'gdf', n: '35 快砲', gunN: '35 快砲', range: 900, cd: 1, lock: 1, pk: { drone: 0, heli: 0 }, only: 1 },
  hs2: { own: 'tuo', n: '海劍二', gunN: '方陣砲', sea: 1, ship: '沱江級', range: 3000, spd: 560, cd: 1.3, lock: 1, pk: { air: .84, msl: .72, drone: .92 } },
  sm2: { own: 'kee', n: '標準二型', gunN: '方陣砲', sea: 1, ship: '基隆級', range: 3400, spd: 620, cd: 1.4, lock: 1.1, pk: { air: .86, msl: .74, drone: .94 } },
  sm2u: { own: 'burke', n: '標準二型', gunN: '方陣砲', sea: 1, ship: '伯克級', range: 3400, spd: 620, cd: 1.4, lock: 1.1, pk: { air: .86, msl: .74, drone: .94 } },
  sm6u: { own: 'burke', n: '標準六型', m: '標準六型', gunN: '方陣砲', sea: 1, ship: '伯克級', range: 3900, spd: 620, cd: 1.5, lock: 1, dmg: 1.3, pk: { fleet: .94 } },
  // 機動載具：hms、lt2 是火箭，只打登陸艦；岸置魚叉全部都能打
  hms: { own: 'himars', n: '海馬士', m: '導引火箭', gunN: '35 快砲', range: 3900, spd: 620, cd: .9, lock: .9, dmg: 1, lo: 1, mob: 1, pk: { fleet: .95 } },
  lt2: { own: 'lt2000', n: '雷霆 2000', m: '火箭', gunN: '35 快砲', range: 3700, spd: 600, cd: .28, lock: .7, dmg: .65, lo: 1, mob: 1, pk: { fleet: .78 } },
  harp: { own: 'harp', n: '岸置魚叉', m: '魚叉飛彈', gunN: '35 快砲', range: 3900, spd: 540, cd: 1.5, lock: 1, dmg: 1, mob: 1, pk: { fleet: .94 } },
  ave: { own: 'avenger', n: '復仇者', m: '刺針飛彈', gunN: '12.7 機槍', range: 1500, spd: 520, cd: .9, lock: .7, mob: 1, pk: { drone: .86, heli: .86 } },
  // 反艦：打登陸艦隊。來襲的鷹擊-18 靠方陣砲擋；dmg 與 hog.js 的 tuoS 一致
  tuoS: { own: 'tuo', n: '雄風飛彈', m: '雄風飛彈', gunN: '方陣砲', sea: 1, ship: '沱江級', range: 3800, spd: 560, cd: 1.5, lock: 1, dmg: 1.3, pk: { fleet: .94 } },
  kh6S: { own: 'kh6', n: '雄風二型', m: '雄風二型', gunN: '20 機砲', sea: 1, ship: '光華六號', range: 3800, spd: 540, cd: 1.4, lock: 1, dmg: 1, pk: { fleet: .92 } },
  keeS: { own: 'kee', n: '艦射魚叉', m: '魚叉飛彈', gunN: '方陣砲', sea: 1, ship: '基隆級', range: 3900, spd: 540, cd: 1.5, lock: 1, dmg: 1.5, pk: { fleet: .95 } },
  // 無人載具：慢，但一次可以派很多。ch 只壓制護衛艦的雷達，不擊沉
  jf1: { own: 'jf1', n: '勁蜂一型', m: '勁蜂', gunN: '35 快砲', uav: 1, range: 4600, spd: 400, cd: .3, lock: .6, dmg: .5, pk: { fleet: .92 } },
  ch: { own: 'ch', n: '劍翔', m: '劍翔', gunN: '35 快砲', uav: 1, sup: 1, range: 3900, spd: 400, cd: .8, lock: .7, dmg: 0, pk: { fleet: .92 } },
  kq: { own: 'kq', n: '快奇無人艇', m: '快奇', gunN: '12.7 機槍', sea: 1, uav: 1, ship: '快奇無人艇', range: 4300, spd: 380, cd: 1.2, lock: .8, dmg: 2, pk: { fleet: .94 } },
  // 美軍陸軍的愛國者，守沖繩的空軍基地
  hmsu: { own: 'himars', n: '海馬士', m: '導引火箭', gunN: '陸基方陣', range: 3900, spd: 620, cd: .9, lock: .9, dmg: 1, lo: 1, mob: 1, pk: { fleet: .95 } },
  stgu: { own: 'sting', n: '刺針', gunN: '陸基方陣', range: 1300, spd: 500, cd: 4, lock: 2.5, pk: { drone: .82, heli: .84 } },
  pac3u: { own: 'pac3u', n: '愛國者三型', gunN: '陸基方陣', range: 2900, spd: 660, cd: 1.2, lock: 1, pk: { air: .9, bm: .94, msl: .8, drone: .95 } },
  // 紅軍：cn 代表敵人換成台灣和美軍的裝備（見 CNF）。055 打的是美軍送補給到花蓮的船隊
  hq9b: { own: 'hq9b', n: '紅旗-9B', gunN: '09 式高砲', cn: 1, range: 3400, spd: 640, cd: 1.5, lock: 1.2, pk: { air: .84, bm: .8, msl: .72 } },
  hq9s: { own: 's055', n: '海紅旗-9B', gunN: '1130 近防砲', cn: 1, sea: 1, ship: '055 驅逐艦', range: 3400, spd: 620, cd: 1.4, lock: 1.1, pk: { air: .86, msl: .74, drone: .94 } },
  yj18s: { own: 's055', n: '鷹擊-18', m: '鷹擊-18', gunN: '1130 近防砲', cn: 1, sea: 1, ship: '055 驅逐艦', range: 3900, spd: 620, cd: 1.5, lock: 1, dmg: 1.3, pk: { fleet: .94 } }
};
// 一起打的時候，復仇者車上的機槍換成旁邊的快砲給朋友操作：美軍是陸基方陣，台灣是 35 快砲
const USAT = ['yonaguni', 'japan', 'korea', 'kadena'];
export const coGun = (w, at) => w === 'ave' ? USAT.includes(at) ? '陸基方陣' : '35 快砲' : KIT[w].gunN;
const GKM = { '方陣砲': 1.5, '陸基方陣': 1.5, '1130 近防砲': 3, '12.7 機槍': 1.8, '20 機砲': 2 }, KCAP = { fleet: 120, drone: 30, heli: 25 };
// 遊戲裡的距離換成真實公里：快砲打得到的範圍照快砲，再往外拉到這款武器的射程
export const realKm = (w, kind, d, gn) => {
  const K = KIT[w], g = GKM[gn || K.gunN] || 4, far = Math.min(REAL[w]?.k || 100, KCAP[kind] || 1e9), ref = K.range * (kind === 'bm' ? 1.45 : 1); if (d <= GUN) return d / GUN * g; if (REAL[w]?.near) return K.only ? d / GUN * g : d <= ref ? g + (d - GUN) / (ref - GUN) * (4.8 - g) : 4.8 + (d - ref) * .01; return Math.min(far, g + (d - GUN) / (ref - GUN) * (far - g));
};
export const FOE = {
  j16: { n: '殲-16', u: '架', spd: 205, turn: .55, r: 9 }, j20: { n: '殲-20', u: '架', spd: 225, turn: .6, r: 9, see: .72, hard: .88 },
  drone: { n: '無人機', u: '架', spd: 78, r: 4 }, z20: { n: '直-20', u: '架', spd: 68, r: 9, heli: 1 }, z8: { n: '直-8', u: '架', spd: 58, r: 12, heli: 1 },
  // 直-20 短翼掛的導引火箭：快砲打得掉，先打下直升機就不會再來
  hs70: { n: '火箭', msl: 1, spd: 260, r: 3, dmg: 5 }, bm: { n: '東風-16', u: '枚', spd: 350, r: 6 },
  l071: { n: '071 型登陸艦', u: '艘', spd: 13, r: 40, ship: 1 }, d052: { n: '052D 驅逐艦', u: '艘', spd: 16, r: 34, ship: 1 }, d055: { n: '055 驅逐艦', u: '艘', spd: 16, r: 38, ship: 1 },
  yj18: { n: '鷹擊-18', msl: 1, spd: 225, r: 5 }, yj91: { n: '鷹擊-91', msl: 1, spd: 235, r: 4 }, cj10: { n: '長劍-10', msl: 1, spd: 200, r: 5 }, yj83: { n: '鷹擊-83K', msl: 1, spd: 215, r: 5 }
};
// 玩家是紅軍時的敵人：行為和上面同一格一樣，換成台灣和美軍的名字。F-16V 掛反輻射飛彈和魚叉，F-35C 引導戰斧，劍翔專打雷達陣地
const CNF = { j16: { n: 'F-16V' }, j20: { n: 'F-35C' }, drone: { n: '劍翔無人機' }, yj91: { n: '反輻射飛彈' }, cj10: { n: '戰斧飛彈' }, yj83: { n: '魚叉飛彈' }, yj18: { n: '標準六型' }, l071: { n: '美軍運補船' }, d052: { n: '伯克級驅逐艦' }, d055: { n: '伯克級驅逐艦' } }; for (const k in CNF) CNF[k] = { ...FOE[k], ...CNF[k] };
export const foeOf = (K, k) => K?.cn && CNF[k] || FOE[k];
// 貼著海面來的飛彈（cj）：紅軍打來的是長劍-10，台灣岸上打出去的是雄風三型
export const cjN = K => K?.cn ? '雄風三型' : '長劍-10';
// 畫面上怎麼叫敵人：船隊、算輸贏的船
export const fleetN = K => K?.cn ? '運補船隊' : '登陸艦隊';
// 難度：敵機總數不變，差在同時衝過來幾架（cap）、天上同時幾枚來襲飛彈（inb）、來襲間隔（gap，越大越疏）、敵彈傷害（dmg）與速度（sp）、時間（tm）、飛彈命中打折（hk，畫面上的命中率會照實顯示）
// gun＝電腦隊友自動操作快砲；spot＝電腦隊友報目標（2 會自動換到下一架，1 只提示）
export const LV = {
  easy: { n: '初級', cap: 4, inb: 3, gap: { drone: .9, bm: .7, heli: .35, fleet: .9 }, fs: { drone: 1.5, heli: 1.7, bm: 1.5 }, hk: .69, sk: .8, dmg: 1.65, sp: 1, tm: .97, gun: .2, spot: 2, wait: 1 },
  mid: { n: '中級', cap: 4, inb: 3, gap: { drone: .7, bm: .6, heli: .28, fleet: .85 }, fs: { drone: 1.75, heli: 2.1, bm: 1.3 }, hk: .78, sk: .8, dmg: 1.2, sp: 1.08, tm: .96, gun: 0, spot: 1 },
  hard: { n: '高級', cap: 5, inb: 4, gap: { drone: .5, bm: .5, heli: .14, fleet: .75 }, fs: { drone: 2, heli: 2.5, bm: 1.35 }, hk: .71, sk: .76, dmg: 1, sp: 1.16, tm: .94, gun: 0, spot: 0 }
};
// 單人實戰的微調：初級、中級、高級各一個，越大越好打。用 BOTH=1 tests/aalv.mjs 調到約 65、40、15% 勝；多人場不套用
if (globalThis.process?.env?.ALV) for (const [k, v] of Object.entries(JSON.parse(process.env.ALV))) Object.assign(LV[k], v);
export const EZ = {
  'air hq9b': [0.4, 0.8, 0.8],
  'air hq9s': [0.4, 0.8, 0.8],
  'air hs2': [0.4, 0.8, 0.8],
  'air pac3': [0.8, 0.4, 0.35],
  'air pac3u': [0.55, 0.4, 0.8],
  'air sm2': [0.4, 0.8, 0.8],
  'air sm2u': [0.4, 0.8, 0.8],
  'air tk3': [0.4, 0.4, 0.8],
  'bm pac3': [0.35, 1, 0.7],
  'bm tk3': [0.7, 1, 0.7],
  'drone ave': [0.35, 0.4, 0.7],
  'drone gun': [0.7, 1, 1.1],
  'drone stg': [0.35, 1, 0.7],
  'drone tc2': [0.35, 1, 1.1],
  'heli ave': [0.4, 0.4, 0.8],
  'heli stg': [0.8, 0.4, 0.35],
  'heli tc2': [0.4, 0.4, 0.8],
  'fleet harp': [0.56, 0.63, 1.03],
  'fleet hms': [0.45, 0.42, 0.74],
  'fleet lt2': [0.8, 0.88, 1.35],
  'fleet tuoS': [0.58, 0.6, 0.8],
  'fleet jf1': [0.75, 0.82, 1.45],
  'fleet keeS': [0.56, 0.76, 1],
  'fleet kh6S': [0.64, 0.76, 1.06],
  'fleet kq': [0.24, 0.31, 0.27],
  'fleet sm6u': [0.54, 0.76, 0.86],
  air: [0.4, 0.5, 0.55],
  bm: [1, 0.8, 0.9],
  drone: [0.9, 0.95, 1],
  fleet: [0.6, 0.7, 0.9],
  heli: [1.1, 1.1, 0.95],
  'drone pac3u': [0.25, 0.12, 0.12]
};
// 全部防空戰的節奏：分三波，每一波先預警倒數，倒數完剛好進射程，中間有空檔。三個數字是初級、中級、高級
// pre 預警幾秒（開場就是等這麼久，倒數完要能馬上發射，所以鎖定的時間算在倒數裡）、rest 空檔幾秒、ov 剩幾架就來下一波、tw 最久隔幾秒來下一波、wv 三波各占多少、v 進射程後多快、gap 同一波隔幾秒來一架（沒寫就照武器鎖定加裝填的時間）
// ps 敵機攻擊幾趟就返航、gun 快砲打直升機的效果、dmg 火箭多痛
// 刺針是真實節奏：發射前冷卻約 3～5 秒、換彈約 10 秒內，打一架大約 6 秒，所以兩架之間不能只隔一兩秒
export const PACE = {
  base: { pre: [2.6, 2.2, 1.8], rest: [3, 2.5, 2], ov: [1, 2, 2], tw: [12, 10, 8], wv: [.25, .35, .4], v: [1, 1, 1] },
  heli: { fs: [1.5, 1.6, 1.8], v: [1.2, 1.4, 1.6], gun: [.5, .5, .5], dmg: [.5, .6, .7] },
  drone: { v: [1.4, 1.6, 1.7], gun: [.6, .6, .6] },
  air: { ps: [1, 1, 1], tw: [8, 7, 6], v: [1, 1.15, 1.25] },
  stg: { gap: [4.2, 3.4, 2.8] }, gun: { gap: [2.4, 2, 1.7] },
  'drone stg': { v: [1.25, 1.35, 1.45], gun: [.6, .65, .75] },
  'drone tc2': { gun: [.4, .5, .5] }, 'drone hq9s': { v: [2.95, 2.3, 1.9] },
  'air pac3': { v: [1.05, 1.25, 1.25] },
  // 艦隊：同一波一起出現。sh 登陸艦出現後幾秒靠岸、st 同一波下一艘再晚幾秒靠岸、v 船速幾倍、am 帶幾倍的飛彈、gp 敵艦隔多久射一次的倍數
  fleet: { pre: [2.8, 2.4, 2], rest: [3, 2.5, 2], ov: [0, 1, 1], tw: [20, 16, 13], v: [2.6, 3, 3.4], sh: [24, 20, 19], st: [6, 5, 4.5], am: [2.4, 2.1, 1.8], gp: [.7, .6, .55] },
  'fleet tuoS': { sh: [18, 17, 17], gp: [.35, .4, .5] }, 'fleet harp': { sh: [20, 19, 19], gp: [.5, .6, .55] }, 'fleet hms': { sh: [18, 16, 17], gp: [.6, 1.15, .9] }, 'fleet lt2': { sh: [34, 32, 30], gp: [1, 1, 1.2] },
  'fleet keeS': { sh: [18, 17, 17], gp: [.35, .4, .5] }, 'fleet kh6S': { sh: [20, 19, 19], gp: [.45, .5, .55] }, 'fleet sm6u': { sh: [16, 15, 15], gp: [.35, .4, .5] }, 'fleet yj18s': { sh: [16, 15, 15], gp: [.35, .4, .5] }, 'air pac3u': { v: [1.05, 1.25, 1.25] },
  'fleet jf1': { sh: [36, 34, 32], gp: [1, 1, 1.2] }, 'fleet kq': { sh: [15, 14, 14], gp: [.4, .5, .7], am: [3, 2.6, 2.3] }
};
if (globalThis.process?.env?.PACE) for (const [k, v] of Object.entries(JSON.parse(process.env.PACE))) PACE[k] = { ...PACE[k], ...v };
// 美軍版的刺針、愛國者沿用同一款武器調好的難度
const tw = w => ({ stgu: 'stg', hmsu: 'hms' })[w] || w, kw = (k, w) => `${k} ${w === 'pac3u' && k === 'bm' ? 'pac3' : tw(w)}`;
export const paceOf = (kind, w) => ({ ...PACE.base, ...PACE[kind], ...PACE[tw(w)], ...PACE[kw(kind, w)] });
// 這一波叫什麼：最後一波一定叫最後一波；只有一架時不分波
export const wvName = (i, n) => n < 2 ? '敵人' : i === n - 1 ? '最後一波' : i ? '主力' : '前鋒';
// 為什麼漏掉：照實際發生的事寫。m＝打了幾發沒中、h＝軍艦中了但沒沉、g＝快砲打了沒下來、o＝在打別的、n＝沒打
export const missT = (c, S) => { const u = S.kind === 'fleet' ? '艘' : S.cj || S.kind === 'bm' ? '枚' : '架', go = S.K.only ? '沒有打它' : '沒有對它發射'; return c === 'h' ? '打中了，還沒沉' : c[0] === 'm' ? `打了 ${c.slice(1)} 發都沒打中` : c === 'g' ? `${S.gn || S.K.gunN}沒打下來` : S.n ? '沒有人打它' : c === 'o' ? `你在打別${u}，${go}` : go; };
export const shipN = (e, S) => e.k[0] === 'd' ? '護衛艦' : S.ln || (S.K?.cn ? '運補船' : '登陸艦');
export const sideOfFoe = e => { const a = Math.atan2(e.x, -e.z); return a < -.1 ? '左邊' : a > .1 ? '右邊' : '正前方'; };
// 砲的短名稱：35 快砲→快砲、09 式高砲→高砲
export const gunS = K => K.gunN.replace(/^[\d.]+ (式)?/, '');
// 敵人多久來一個：照這款武器鎖定加裝填一次要幾秒來排（初級、中級、高級各是幾倍）。難度不靠擠在一起來
export const FIT = { heli: [1.3, .9, .7], bm: [1.3, 1, .85], air: [1.3, 1, .85], drone: [1.3, 1.1, .95] }, beat = (K, li, kind) => (K.only ? 1.3 : K.lock + K.cd) * (FIT[kind] || FIT.drone)[li];
// 近迫砲每秒打下的機會：砲彈比飛彈快好幾倍，照準了很快就打下來
export const GK = { msl: 1.15, drone: .35, heli: .3, only: { drone: .85, heli: .7 } };
// 來襲飛彈：一架（艘）一次射幾枚、天上同時最多幾枚、兩枚到達至少隔幾秒。快砲打掉一枚大約要一秒，所以一定要隔得比一秒久，每一枚才都來得及打
export const RAIN = { easy: { sv: 1, mx: 2, sep: 2 }, mid: { sv: 1, mx: 3, sep: 1.6 }, hard: { sv: 2, mx: 4, sep: 1.3 } };
// 軍艦的干擾彈：幾發、隔幾秒、煙雲留幾秒、多遠之內有用、騙得走的機會
export const DECOY = { n: 3, cd: 7, t: 2.5, far: 800, p: .6 }, lured = m => !!m.F.msl && m.st === 'out';
// 靠近再打更準：遠處大約三成，進到射程的幾成以內就幾乎必中。級數越高，要放得越近才準。勝負看時機，不看運氣
export const CLO = { far: .82, near: [.58, .5, .43] };
// 每種武器：[要放多近才準（越小越要等近一點）, 兩架之間隔多久的倍數, 飛多快的倍數]，初級、中級、高級各一組。用 TUNE=1 tests/hardfair.mjs 調
export const CNR = {
  'air hq9b': [[0.65, 1, 1.46], [0.72, 0.85, 1.65], [1.4, 0.8, 1.59]],
  'air hq9s': [[0.65, 1, 1.46], [0.72, 0.85, 1.65], [1.4, 0.8, 1.71]],
  'air hs2': [[0.65, 1, 1.4], [0.85, 1, 1.29], [1.4, 0.8, 1.29]],
  'air pac3': [[0.9, 1, 1.46], [1.1, 1, 1.56], [1.1, 0.8, 1.48]],
  'air pac3u': [[0.65, 1, 1.46], [0.72, 1, 1.34], [1.4, 0.8, 1.48]],
  'air sm2': [[0.65, 1, 1.46], [0.72, 0.85, 1.73], [1.4, 0.8, 1.71]],
  'air sm2u': [[0.65, 1, 1.46], [0.6, 1, 1.83], [1.4, 0.8, 1.71]],
  'air tk3': [[0.9, 1, 1.46], [0.72, 1, 1.77], [1.4, 0.95, 1.71]],
  'bm pac3': [[0.55, 1, 1.17], [1, 1, 1.98], [1.45, 0.8, 1.83]],
  'bm tk3': [[0.75, 1, 1.65], [1.3, 1, 1.83], [1.45, 0.8, 1.57]],
  'drone ave': [[0.6, 1, 1.46], [1, 1, 1.56], [1.45, 0.8, 0.92]],
  'drone gun': [[0.8, 1, 0.79], [1, 1, 1.07], [1.45, 0.95, 0.73]],
  'drone stg': [[0.6, 1, 1.1], [1.3, 1.4, 1.35], [1.45, 1.4, 0.73]],
  'drone tc2': [[0.55, 1, 2.03], [1.3, 1, 2.14], [1.25, 0.8, 1.15]],
  'heli ave': [[0.65, 1, 1.46], [0.85, 1, 1.48], [1.1, 1, 1.38]],
  'heli stg': [[0.65, 1.1, 1.4], [0.85, 1.1, 1.25], [1.1, 1.1, 0.78]],
  'heli tc2': [[0.65, 1, 0.72], [0.85, 1, 1.65], [1.1, 1, 1.98]],
  'fleet harp': [[1, 1, 1.81], [1, 1, 1.75], [1, 1, 1.35]],
  'fleet hms': [[1, 1, 2], [1, 1, 2], [1, 1, 1.91]],
  'fleet jf1': [[1, 1, 2], [1, 1, 2], [1, 1, 1.72]],
  'fleet keeS': [[1, 1, 1.32], [1, 1, 1.63], [1, 1, 1.2]],
  'fleet kh6S': [[1, 1, 1.3], [1, 1, 1.63], [1, 1, 1.25]],
  'fleet kq': [[1, 1, 0.56], [1, 1, 0.56], [1, 1, 0.56]],
  'fleet lt2': [[1, 1, 2], [1, 1, 2], [1, 1, 2.5]],
  'fleet sm6u': [[1, 1, 1.19], [1, 1, 1.63], [1, 1, 1.13]],
  'fleet tuoS': [[1, 1, 1.39], [1, 1, 1.63], [1, 1, 1.15]],
  'fleet yj18s': [[1, 1, 1.25], [1, 1, 1.55], [1, 1, 1.07]],
  'drone pac3u': [[0.65, 1, 2.87], [0.65, 1, 2.39], [0.65, 1, 1.82]]
};
 const mix = (a, b, k) => a + (b - a) * k;
export const GUN = 850; const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), len = p => Math.hypot(p.x, p.y, p.z);
// 登陸艦隊每艘船的型號：護衛艦有三艘時，由 055 帶隊
export const hullOf = (v, i) => v[i].t !== 'e' ? 'l071' : v.filter(q => q.t === 'e').length > 2 && v.findIndex(q => q.t === 'e') === i ? 'd055' : 'd052';
const LI = ['easy', 'mid', 'hard'];
export class AASim {
  // w 武器、kind air|drone|bm、n0 開戰時總數、ammo 這次帶上陣的枚數
  constructor({ w, kind, j16 = 0, j20 = 0, n = 0, n0, ammo, v = [], sup = 0, aim = null, lim, lx, z8 = 0, cj = 0, lz = null, lv = 'mid', rnd = Math.random, ez }) {
    /* 上限和難度可以三級各給一個 */ if (Array.isArray(lim)) lim = lim[Math.max(0, LI.indexOf(lv))]; if (Array.isArray(ez)) ez = ez[Math.max(0, LI.indexOf(lv))]; this.L = LV[lv] || LV.mid; this.gap = this.L.gap[kind] || 1; this.fs = this.L.fs[kind] || 1;
    if (Number.isFinite(lim)) this.lim = Math.max(0, lim); const cr = new.target === AASim && CNR[kw(kind, w)]?.[Math.max(0, LI.indexOf(lv))] || [1, 1, 1]; this.cn = cr[0]; this.solo = new.target === AASim; const li = this.li = Math.max(0, LI.indexOf(lv)), P = this.P = paceOf(kind, w); this.fs = P?.fs?.[li] ?? this.fs; if (cr[2] !== 1 && this.P) { this.P = { ...this.P, v: this.P.v.map(x => x * cr[2]) }; if (kind === 'bm') this.fs *= cr[2]; if (kind === 'fleet') Object.assign(this.P, { sh: this.P.sh.map(x => x / cr[2]), st: this.P.st.map(x => x / cr[2]) }); } if (this.solo) { /* 戰略地圖上只來兩三架時：每一架更難纏，不會一下就打完 */ const nb = [4, 6, 8][li], few = Math.min(1, (n0 ?? n) / nb) ** 1.2, x = this.ez = (ez ?? (EZ[kw(kind, w)] || EZ[kind] || EZ.air)[li]) * (kind === 'air' ? few : kind === 'bm' && this.lim === undefined ? few ** .7 : 1), L = this.L, r = Math.sqrt(x); this.L = { ...L, hk: kind === 'fleet' ? L.hk : kind === 'air' ? Math.min(1.05, L.hk * Math.max(.66, r)) : Math.min(1.25, L.hk * x), sk: Math.min(1.1, L.sk * Math.max(.72, r)), dmg: L.dmg / (kind === 'air' ? x ** .7 : r), tm: L.tm * Math.max(kind === 'air' ? .66 : .8, Math.min(1.6, r)) }; if (kind === 'fleet') this.gap *= x; }
    Object.assign(this, RAIN[lv] || RAIN.mid, { qd: [] });
    if (P?.dmg) this.L = { ...this.L, dmg: P.dmg[li] };
    this.K = KIT[w]; this.w = w; this.kind = kind; this.rnd = rnd; this.ev = []; this.t = 0; this.id = 1; this.foes = []; this.inb = []; this.down = []; this.shots = []; this.hp = 100; this.cd = 0; this.lk = 0; this.tgt = 0; this.heat = 0; this.hot = 0; this.gun = 0; this.kills = { j16: 0, j20: 0, n: 0 }; this.leak = 0; this.used = 0; this.over = null; this.sk = this.xc = 0; this.dc = this.K.sea && !this.K.uav ? DECOY.n : 0; this.dcd = this.fog = 0; this.cj = cj; this.iv = (P?.gap?.[li] ?? beat(this.K, li, kind)) * cr[1]; this.gk = 1;
    if (kind === 'fleet') return this.fleet(v, sup, ammo); const T = kind === 'air' ? [...Array(j16).fill('j16'), ...Array(j20).fill('j20')] : kind === 'heli' ? [...Array(n - z8).fill('z20'), ...Array(z8).fill('z8')] : Array(n).fill(kind); this.lz = lz; this.n0 = T.length; this.need = kind === 'air' ? Math.max(1, T.length - (lx ? this.lim : this.solo ? AASim.slk(n0 || T.length, this.lim, lv) : Math.max(this.lim || 0, Math.floor((n0 || T.length) * .4)))) : T.length; this.ammo = this.am0 = Math.min(ammo, AASim.load(kind, T.length, this.need)); this.dur = kind === 'air' ? clamp(38 + this.need * 9, 50, 95) : 90; this.dur *= this.L.tm;
    for (let i = T.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [T[i], T[j]] = [T[j], T[i]]; }
    T.forEach((k, i) => { const a = kind === 'bm' ? (rnd() - .5) * .5 : (i % 2 ? 1 : -1) * (.08 + rnd() * .3), d = kind === 'drone' ? 1500 + rnd() * 250 : kind === 'bm' ? 3300 : 2900 + rnd() * 300, e = { id: this.id++, k, F: this.fo(k), hp: 1, at: kind === 'air' ? 1e9 : kind === 'bm' ? 1 + i * 5.2 * this.gap : 1 + i * (22 / T.length) * this.gap + rnd() * 2, x: Math.sin(a) * d, z: -Math.cos(a) * d, y: kind === 'drone' ? cj && this.K.sea ? 20 + rnd() * 16 : 110 + rnd() * 90 : kind === 'bm' ? 1650 : 380 + rnd() * 320, ph: rnd() * 6, roll: 0, st: 'in', cd: 0, fd: 1050 + rnd() * 400 }; e.yaw = Math.atan2(e.x, e.z); e.pitch = 0; e.alt = e.y; if (kind === 'bm') e.to = { x: (rnd() < .5 ? -1 : 1) * (170 + rnd() * 190), z: 60 + rnd() * 190 }; if (kind === 'heli') { const p = (lz || [[-60, 0, -380], [0, 0, -420], [70, 0, -370], [140, 0, -410]])[i % (lz?.length || 4)], a = (i % 2 ? 1 : -1) * (.05 + rnd() * .32), d = 2150 + rnd() * 150; Object.assign(e, { at: 1 + (Math.floor(i / 2) * 6.5 + (i % 2) * 1.4) * this.gap, x: Math.sin(a) * d, z: -Math.cos(a) * d, y: 135 + rnd() * 45, to: { x: p[0], y: p[1], z: p[2] }, cd: 2 + rnd() * 3 }); e.yaw = Math.atan2(e.x, e.z); e.alt = e.y; } if (e.to && aim) e.to = { x: aim[0] + (rnd() - .5) * 150, y: aim[1], z: aim[2] + (rnd() - .5) * 60 }; this.foes.push(e); });
    if (this.K.only) this.fs *= 1.25; if (this.solo) this.waves();
  }
  // 分三波：前鋒、主力、最後一波。每架記住自己在第幾波、第幾個，輪到那一波才進場。聯合作戰的無人機另外排
  waves() {
    if (this.kind === 'fleet') return this.line(); const wv = this.P.wv, put = L => { const n = L.length, a = Math.max(1, Math.round(n * wv[0])), b = Math.min(n - a, Math.max(1, Math.floor((n - a) / 2))); L.forEach((e, i) => { e.wv = i < a ? 0 : i < a + b ? 1 : 2; e.wi = i - [0, a, a + b][e.wv]; e.at = 1e9; }); };
    const D = this.kind === 'air' ? this.foes.filter(e => e.k === 'drone') : []; put(this.foes.filter(e => !D.includes(e))); if (D.length) put(D); this.ready();
  }
  ready() { this.wn = Math.max(0, ...this.foes.map(e => e.wv)) + 1; this.wv = 0; this.pre = this.P.pre[this.li]; this.dur = 600; this.log = []; }
  // 艦隊分三波：護衛艦先平均分到前鋒、最後一波、主力，登陸艦補滿。只打登陸艦的武器，登陸艦平均分；劍翔壓制護衛艦，護衛艦平均分
  line() {
    const wv = this.P.wv, N = this.foes.length, cut = n => { const a = Math.min(n, Math.max(1, Math.round(n * wv[0]))), b = Math.min(n - a, Math.max(1, Math.floor((n - a) / 2))); return [a, b, n - a - b]; }, D = this.foes.filter(e => e.k[0] === 'd'), L = this.foes.filter(e => e.k[0] !== 'd'), set = (e, w) => { e.wv = w; e.at = 1e9; }, even = (A, B) => { const q = cut(A.length); let i = 0; q.forEach((n, w) => { for (let k = 0; k < n; k++) set(A[i++], w); }); B.forEach((e, i) => set(e, Math.min(i % 3, Math.max(0, ...A.map(e => e.wv))))); };
    if (this.K.lo && L.length) even(L, D); else if (this.K.sup && D.length) even(D, L); else { const q = cut(N); D.forEach((e, i) => { let w = [0, 2, 1][i % 3]; while (!q[w]) w = (w + 1) % 3; q[w]--; set(e, w); }); let w = 0; for (const e of L) { while (!q[w]) w++; q[w]--; set(e, w); } }
    // 每一波從左邊進來、彼此隔開；前一波的船已經往右開了，不會疊在一起
    for (let w = 0; w < 3; w++) { const A = this.foes.filter(e => e.wv === w), n = A.length; A.forEach((e, i) => e.x = (i - (n - 1) / 2) * 700 - 420 + (this.rnd() - .5) * (n > 1 ? 120 : 600)); let m = 0, d = 0; for (const e of this.foes) if (e.wv === w) { e.wi = this.mn(e) ? m++ : 0; if (e.k[0] === 'd') e.cd = 3 + d++ * 3 + this.rnd() * 2.5; } } this.ready();
  }
  // 算輸贏的船：登陸艦；整隊只剩護衛艦時算護衛艦；劍翔只管護衛艦的雷達
  mn(e) { return !!e.F.ship && (this.K.sup ? e.k[0] === 'd' : !this.l0 || e.k[0] !== 'd'); }
  fo(k) { return foeOf(this.K, k); }
  get wave() { return this.foes.filter(e => e.wv === this.wv); }
  // 下一波的情報：總數、左邊、正前方、右邊、其中幾架是無人機；still＝上一波還有沒打完的
  get wvi() { const W = this.wave, c = s => W.filter(e => sideOfFoe(e) === s).length; return { n: W.length, l: c('左邊'), f: c('正前方'), r: c('右邊'), d: this.kind === 'air' ? W.filter(e => e.k === 'drone').length : this.kind === 'fleet' ? W.filter(e => e.k[0] === 'd').length : 0, still: this.foes.some(e => this.live(e) && e.wv < this.wv) }; }
  // 進射程前飛多快（進射程後才是正常速度）
  far(e) { return e.F.spd * this.fs * this.P.v[this.li] * 3; }
  eta(e) { return Math.max(0, (len(e) - this.range(e)) / this.far(e)); }
  // 倒數的時候敵人已經在飛，倒數完剛好進射程，不會看得到卻打不到。長程飛彈一看到就打得到，所以倒數完才出現
  // 第一波第一個敵人提早出現幾秒，讓玩家在倒數裡就鎖定好
  near0(e) { const need = Math.max(.1, this.pre - this.hot0), D = len(e), R = this.range(e), g = (D - R) / this.far(e); if (g <= need) return; const k = (R + need * this.far(e)) / D; e.x *= k; e.z *= k; }
  get hot0() { return this.wv || this.K.only ? 0 : this.K.lock * 1.15 + .15; }
  flow(dt) {
    const P = this.P, li = this.li; if (this.pre > 0) { if (this.sch !== this.wv) { this.sch = this.wv; this.tl = 0; for (const e of this.wave) { if (e.F.ship) { const o = this.t + this.pre; e.at = Math.max(this.t, o - this.hot0); e.due = this.mn(e) ? o + P.sh[li] + e.wi * P.st[li] : 0; this.tl = o; continue; } if (!this.wv && !e.wi) this.near0(e); const x = this.pre + e.wi * (this.kind === 'air' && e.k === 'drone' ? 3.5 : this.iv * this.gk); this.tl = Math.max(this.tl, this.t + x); e.at = Math.max(this.t, this.t + x - Math.max(this.eta(e), e.wi ? 0 : this.hot0)); } } if ((this.pre -= dt) <= 0) { this.pre = 0; this.ev.push({ t: 'wave', n: this.wv }); } return; }
    if (this.wv >= this.wn - 1) return; const A = this.wave, M = A.filter(e => e.F.ship && this.mn(e) && !e.jam), W = M.length ? M : A; if (W.filter(e => e.hp > 0 && !e.gone).length <= Math.min(P.ov[li], W.length - 1) || this.t > this.tl + P.tw[li]) { this.wv++; this.pre = P.rest[li]; this.ev.push({ t: 'rest', n: this.wv }); }
  }
  note(k, e, c) { if (!this.log) return; if (e.F.ship) { this.log.push({ k, t: this.t, m: this.mn(e), x: `${sideOfFoe(e)}${k === 'kill' ? `擊沉${shipN(e, this)}` : `${shipN(e, this)}${this.K.cn ? '進港' : '靠岸'}，${missT(c, this)}`}` }); return; } const n = this.log.filter(q => q.k === k).length + 1, u = this.cj ? '枚' : e.F.u || '架'; this.log.push({ k, t: this.t, x: `${sideOfFoe(e)}${k === 'kill' ? `${e.k === 'bm' ? '攔下' : '打下'}第 ${n} ${u}` : `${this.kind === 'air' && e.k !== 'drone' ? '放走' : '漏掉'}第 ${n} ${u}，${missT(c, this)}`}` }); }
  // 為什麼漏掉這一架：照實際發生的事寫
  missed(e) { return e.F.ship && e.hp < (e.h0 || 2) ? 'h' : e.fs ? 'm' + e.fs : e.gt > .3 ? 'g' : this.foes.some(q => q !== e && (q.hunt || 0) > 0 && Math.abs(q.hunt - this.t) < 9) ? 'o' : 'n'; }
  lost(e) { const c = this.missed(e); e.gone = 1; this.leak++; if (this.P) { this.note('leak', e, c); this.ev.push({ t: 'leak', e, by: c }); } }
  // 登陸艦隊：v 是地圖上每艘船的類型與剩餘耐力，打完要對得回去
  fleet(v, sup, ammo) {
    const r = this.rnd, A = v.map((q, i) => ({ ...q, i })).filter(q => q.hp > 0 && !q.in), D = A.filter(q => q.t === 'e'), L = A.filter(q => q.t !== 'e'), put = (q, k, x, z, j) => this.foes.push({ id: this.id++, k, F: this.fo(k), hp: q.hp, h0: q.hp, vi: q.i, x, y: 0, z, yaw: Math.PI + .95, pitch: 0, roll: 0, st: 'sail', at: 0, cd: 5 + j * 4 + r() * 3 });
    D.forEach((q, i) => put(q, hullOf(v, q.i), (i - (D.length - 1) / 2) * 620 + ((L.length - D.length) % 2 ? 0 : 310) - 320 + r() * 120, -2350 - (i % 2) * 260, i)); L.forEach((q, i) => put(q, 'l071', (i - (L.length - 1) / 2) * 780 - 320 + r() * 120, -2950 - (i % 2) * 260, i));
    this.sup = sup; if (this.K.sup) for (const e of this.foes.filter(e => e.k[0] === 'd').slice(0, sup)) e.jam = 1; this.n0 = this.foes.length; this.l0 = L.length; this.need = this.n0; this.ammo = this.am0 = Math.min(ammo, this.K.sup ? D.length * 3 : Math.ceil((this.K.lo ? L : A).reduce((a, q) => a + Math.ceil(q.hp / this.K.dmg), 0) * this.P.am[this.li] * (this.K.lo ? 1.45 : 1))); this.dur = 75 * this.L.tm; this.gap *= this.P.gp[this.li]; this.sm = 0; this.m0 = this.foes.filter(e => this.mn(e) && !e.jam).length; if (!this.solo) return;
    // 船比小戰場多的時候：靠岸給的時間長一點，敵艦的火力分散一點，不會一多就打不完
    const li = this.li, q = clamp(this.n0 / [3, 4, 5][li] * (D.length > 2 ? 1.35 : 1), .8, 3), m = this.m0 - this.slack - [1, 1, 2][li]; this.gap *= q ** .8; this.L = { ...this.L, dmg: this.L.dmg / q ** .8 / (this.K.lo ? 1 + .9 * Math.max(0, m) : 1) }; this.P = { ...this.P, sh: this.P.sh.map(x => x * clamp(1 + [.6, .6, .25][li] * m, .85, 2)) }; this.waves();
  }
  get land() { return this.foes.filter(e => e.k === 'l071' && e.hp > 0 && !e.gone).length; }
  get esc() { return this.foes.filter(e => e.k[0] === 'd' && this.live(e) && !e.jam).length; }
  // 算輸贏的船還有沒有沒分出結果的
  get todo() { return this.foes.some(e => e.hp > 0 && !e.gone && !e.jam && this.mn(e)); }
  // 打得贏至少要帶幾枚：要打下的數量再加四成
  static least(w, kind, n, need = n) { const K = KIT[w]; return !K || K.only ? 0 : kind === 'fleet' ? Math.ceil(n * 2 / (K.dmg || 1) * 1.4) : Math.min(AASim.load(kind, n, need), Math.ceil(need * 1.4) + 1); }
  // 空襲最多放走幾架：初級四成、中級三成、高級兩成五，小戰場另外有上限
  static slk(n, lim, lv) { const q = Math.floor(n * ({ easy: .4, mid: .3, hard: .25 }[lv] ?? .3)); return lv === 'hard' || !lim ? q : Math.max(lim, q); }
  static load(kind, n, need) { return kind === 'air' ? Math.ceil(need * 2.8) + 1 : kind === 'bm' ? Math.ceil(n * 2.2) : kind === 'heli' ? Math.ceil(n * 1.8) + 3 : Math.ceil(n * 1.4) + 2; }
  // 還打不到的那段路飛快一點，進到打得到的範圍就回到原本速度；長程飛彈一開始就打得到，不用加速
  rush(e) { return 1 + 2 * clamp((len(e) - this.range(e)) / 90, 0, 1); }
  live(e) { return e.hp > 0 && !e.gone && this.t >= (e.at || 0); }
  get left() { return this.foes.filter(e => e.hp > 0 && !e.gone).length; }
  get targets() { return [...this.foes, ...this.inb].filter(e => this.live(e) && !lured(e)); }
  U(id) { return this.targets.find(e => e.id === id); }
  // 專屬功能：每種武器一個，作用 sk 秒、冷卻 xc 秒
  get KS() { return AASK[this.w]; }
  onK(k) { return this.sk > 0 && this.KS?.k === k; }
  tick(dt) { this.dcd = Math.max(0, this.dcd - dt); this.fog = Math.max(0, this.fog - dt); this.sk = Math.max(0, (this.sk || 0) - dt); this.xc = Math.max(0, (this.xc || 0) - dt); if (this.onK('rapid')) this.cd = Math.max(0, this.cd - dt); if (this.onK('cool')) this.heat = this.hot = 0; }
  get lq() { return this.onK('far') ? 2 : this.onK('rapid') ? 1.6 : 1; }
  // 放干擾彈：煙雲還在的時候，靠近的飛彈有六成會被騙走，從旁邊落海
  cmWhy() { return this.over || !this.K.sea || this.K.uav ? 'x' : this.dc < 1 ? 'nodc' : this.dcd > 0 ? 'dcd' : this.inb.some(m => !lured(m) && !m.F.nog && len(m) < 1500) || this.cj && this.foes.some(e => this.live(e) && len(e) < 1100) ? '' : 'early'; }
  decoy() { const w = this.cmWhy(); if (w) return w; this.dc--; this.dcd = DECOY.cd; this.fog = DECOY.t; this.ev.push({ t: 'decoy' }); return 'ok'; }
  skill() {
    const K = this.KS; if (this.over || !K) return ''; if (this.xc > 0) return 'cool'; if (K.k === 'salvo') { const e = this.U(this.tgt); if (this.ammo < 1) return 'empty'; if (!e || !this.can(e)) return 'none'; if (len(e) > this.range(e)) return 'far'; if (this.lk < 1) return 'lock'; for (let i = 0; i < 2 && this.ammo > 0; i++) { const s = { id: this.id++, to: e.id, pk: this.pk(e), x: i * 5 - 2.5, y: 6, z: 0, t: 0, v: 90 - i * 25, dx: 0, dy: 1, dz: -.12 }; this.ammo--; this.used++; this.shots.push(s); this.ev.push({ t: 'fire', s }); } this.cd = this.K.cd; e.hunt = this.t; }
    this.sk = K.t; this.xc = K.cd; this.ev.push({ t: 'skill' }); return 'ok';
  }
  // ref 是命中率用的參考距離；長程飛彈一律打得到，只有刺針、快砲要等敵人靠近
  get nr() { return !!REAL[this.w]?.near; }
  ref(e) { return this.K.range * (this.onK('far') ? 1.35 : 1) * (e.F.see || 1) * (e.k === 'bm' ? 1.45 : 1); }
  range(e) { return this.nr ? this.ref(e) : 1e9; }
  can(e) { return !(this.K.lo && e.k !== 'l071') && !(this.K.sup && (e.k[0] !== 'd' || e.jam)) && !!this.K.pk[e.F.msl ? 'msl' : this.kind]; }
  // 現在發射的命中率：越近越準，敵機掉頭離開時比較難打
  pk(e) { const p = this.pk0(e); return p && this.onK('sure') ? Math.min(.97, p * 1.25 + .1) : p; }
  pk0(e) { const p = this.K.pk[e.F.msl ? 'msl' : this.kind] || 0, r = this.nr ? len(e) / this.ref(e) : Math.min(1.1, len(e) / this.ref(e)); if (this.nr && r > 1) return 0; if (!e.F.ship && this.P) return clamp(p * (e.F.hard || 1) * mix((1.06 - .36 * r ** 1.25) * (this.L.hk || 1), 1.04, clamp((CLO.far - r) / (CLO.far - CLO.near[this.li] * (this.cn || 1)), 0, 1)) * (e.st === 'out' ? .72 : 1), .05, .97); return clamp(p * (e.F.hard || 1) * (1.06 - (this.P ? .36 : .4) * r ** 1.25) * (e.st === 'out' ? .72 : 1) * (e.F.ship ? 1 : this.L.hk || 1), .05, .97) * (e.F.ship ? (1 - this.esc * .1) * (this.L.sk || 1) : 1); }
  // 報目標：還沒有飛彈追、正在接近、最近的先打
  get best() { let b = null, m = 1e9; for (const e of this.targets) if (this.can(e) && !e.F.msl) { const s = (e.k === 'bm' ? e.y : len(e)) + (e.F.ship ? e.hp * 1500 - (e.k === 'l071' ? 9e3 : 0) + (e.due ? (e.due - this.t) * 80 : 0) : this.shots.some(s => s.to === e.id) ? 6e3 : 0) + (e.st === 'out' ? 1500 : 0); if (s < m) { m = s; b = e; } } return b; }
  // 快砲打得到的威脅，來襲飛彈排第一
  get near() { return this.targets.filter(e => len(e) < GUN && e.k !== 'bm' && !e.F.ship && !e.F.nog).sort((a, b) => !!b.F.msl - !!a.F.msl || len(a) - len(b))[0]; }
  gz(e) { return !!e && len(e) < GUN && e.k !== 'bm' && !e.F.ship && !e.F.nog; }
  // 按住快砲：先打準星上的目標；它打不到，或有飛彈來襲，就打最近的威脅。飛彈的鎖定不受影響
  gunAt() { const n = this.near, T = this.U(this.tgt); if (!this.gun) return n; if (this.K.only && this.man >= 1) return this.gz(T) && !this.off ? T : null; return this.gz(T) && !this.off && !(n?.F.msl && !T.F.msl) ? T : n; }
  // 命中率到這個數字就亮「可發射」
  go(e) { return !this.nr ? 0 : .5 * (this.L.hk || 1); }
  // 換目標：優先挑還沒有飛彈追的，再挑近的
  next(id) {
    if (id) { const q = this.U(id); if (q && this.can(q) && id !== this.tgt) { this.tgt = id; this.lk = 0; } return this.tgt; } const a = this.la || [0, .2], L = this.targets.filter(e => e.id !== this.tgt && this.can(e)).map(e => ({ e, s: Math.hypot(wrap(Math.atan2(-e.x, -e.z) - a[0]) * 1.3, Math.atan2(e.y, Math.hypot(e.x, e.z)) - a[1]) * 2600 + len(e) * .25 + (len(e) > this.range(e) ? 1500 : 0) + (this.shots.some(s => s.to === e.id) ? 4e3 : 0) + (e.F.msl ? 1200 : 0) + (e.seen || 0) * 1700 })).sort((a, b) => a.s - b.s); if (!L.length) return this.tgt; const e = L[0].e; e.seen = (e.seen || 0) + 1; if (L.every(q => q.e.seen)) for (const q of L) q.e.seen--; this.tgt = e.id; this.lk = 0; return e.id;
  }
  // 目標沒了才自動接下一個：挑離原本視線最近的敵機，不去追來襲飛彈，鏡頭才不會突然甩開
  auto() { const a = this.la, L = this.targets.filter(e => this.can(e)).map(e => ({ e, s: (a ? Math.abs(wrap(Math.atan2(-e.x, -e.z) - a[0])) + Math.abs(Math.atan2(e.y, Math.hypot(e.x, e.z)) - a[1]) : 0) + len(e) / 4000 + (e.F.msl ? 9 : 0) - (e.k === 'l071' ? 1 : 0) + (e.due ? (e.due - this.t) / 12 : 0) + (this.shots.some(s => s.to === e.id) ? .5 : 0) + (len(e) > this.range(e) ? 1 : 0) })).sort((p, q) => p.s - q.s); if (L.length) { this.tgt = L[0].e.id; this.lk = 0; } }
  // 現在按發射會怎樣：空字串＝打得出去；其他是打不出去的原因，直接寫在按鈕上
  why() { const e = this.U(this.tgt); if (this.K.only) return 'only'; if (this.ammo < 1) return 'empty'; if (!e) return 'none'; if (len(e) > this.range(e)) return 'far'; if (this.L.wait && !e.F.ship && this.shots.some(q => q.to === e.id)) return 'chase'; if (this.cd > 0) return 'reload'; if (this.lk < 1) return 'lock'; return ''; }
  fire() {
    if (this.over) return ''; const w = this.why(); if (w) return w; const e = this.U(this.tgt), pk = this.pk(e), s = { id: this.id++, to: e.id, pk, x: 0, y: 6, z: 0, t: 0, v: 90, dx: 0, dy: 1, dz: -.12 }; this.ammo--; this.used++; this.cd = this.K.cd; this.shots.push(s); e.fs = (e.fs || 0) + 1; e.hunt = this.t; this.ev.push({ t: 'fire', s }); return 'ok';
  }
  kill(e, by) { if (e.hp <= 0) return; e.hp = 0; if (e.F.msl) this.ev.push({ t: 'cut', e, by }); else { if (this.kind === 'air') this.kills[e.k]++; this.kills.n++; if (e.F.ship && this.mn(e)) this.sm++; this.note('kill', e); this.ev.push({ t: 'kill', e, by }); } }
  hurt(d, e) { this.hp = Math.max(0, this.hp - d); this.ev.push({ t: 'hit', e, d }); }
  step(dt) {
    if (this.over) { if (this.P) this.coast(dt); return; } this.t += dt; if (this.P) this.flow(dt); this.cd = Math.max(0, this.cd - dt); this.tick(dt); const r = this.rnd;
    for (const e of this.down) if (e.F.ship) this.sail(e, dt); for (const e of this.foes) if (this.live(e)) this[this.kind === 'air' ? 'jet' : this.kind === 'fleet' ? 'ship' : this.kind](e, dt);
    this.queue(); for (const m of this.inb) if (this.live(m)) this.missile(m, dt); this.inb = this.inb.filter(m => m.hp > 0 && !m.gone);
    const T = this.U(this.tgt); if (!T) { if (this.tgt) { this.tgt = 0; this.wt = .35; } if ((this.wt = (this.wt || 0) - dt) <= 0) this.auto(); } else if (len(T) < this.range(T) * 1.3 && !this.off) this.lk = Math.min(1, this.lk + dt / this.K.lock / (T.k === 'j20' ? 1.35 : 1) * this.lq); else this.lk = Math.max(0, this.lk - dt);
    if (T) this.la = [Math.atan2(-T.x, -T.z), Math.atan2(T.y, Math.hypot(T.x, T.z))];
    for (const s of this.shots) this.shot(s, dt); this.shots = this.shots.filter(s => !s.gone);
    // 近迫火砲：按住才開火，自動瞄最近的威脅；連續射擊會過熱
    this.aim = null; if (this.hot) { this.heat -= dt * .42; if (this.heat <= .25) this.hot = 0; } const GL = this.gunAt(); this.ag = this.gun ? !!GL : this.L.gun && !this.K.only && !!GL && (this.heat < .4 || this.agw && this.heat < .6); this.agw = this.ag; if (this.ag && !this.hot) { this.heat += dt * (this.K.only ? .24 : .3); if (this.heat >= 1) { this.hot = 1; this.ev.push({ t: 'hot' }); } const L = GL; if (L) { this.aim = L; L.gt = (L.gt || 0) + dt; if (this.K.only) L.hunt = this.t; const Q = this.K.only ? GK.only : GK, p = (L.F.msl ? GK.msl : L.k === 'drone' ? Q.drone * (this.cj ? 1.3 : 1) : L.F.heli ? Q.heli : .22) * (1.25 - len(L) / GUN * .6) * (this.onK('cool') ? 1.5 : 1); if (L.F.msl ? this.chew(L, p * (this.gun ? 1 : this.L.gun) * dt) : r() < 1 - Math.exp(-p * (this.K.only ? clamp(this.ez, .3, 2) : this.P?.gun?.[this.li] || 1) * (this.gun ? 1 : this.L.gun) * dt)) this.kill(L, 'gun'); } } else if (!this.hot) this.heat = Math.max(0, this.heat - dt * .3);
    // 打飛機時飛彈用完、天上也沒有自己的飛彈，就不可能再打下來：不讓玩家乾等
    if (this.solo && this.kind === 'air' && !this.ammo && !this.shots.length && this.kills.n < this.need) this.dry = (this.dry || 0) + dt; else this.dry = 0;
    if (this.hp <= 0) this.end('dead'); else if (this.P && this.leak > this.slack) this.end('leak'); else if (this.dry > 1.5) this.end('time'); else if (this.kind === 'air' ? this.kills.n >= this.need : this.kind === 'fleet' ? !this.todo : !this.left) this.end('clear'); else if (this.t >= this.dur || this.kind === 'fleet' && !this.ammo && !this.shots.length) this.end('time');
  }
  // 快砲打飛彈：照準就一直扣，大約一秒打掉一枚，不靠運氣
  chew(m, k) { m.gh = (m.gh || 0) + k; return m.gh >= (m.gd ??= .55 + this.rnd() * .4); }
  // 最多可以放過幾個；小戰場由地點決定
  get allow() { return this.lim ?? (this.kind === 'bm' ? Math.max(1, Math.round(this.n0 / 5)) : Math.round(this.n0 / 3)); }
  // 放過幾個還守得住：空襲是總數減掉要打下的
  get slack() { return this.kind === 'air' ? this.n0 - this.need : this.kind === 'fleet' ? this.K.sup ? 99 : this.l0 ? Math.floor(this.l0 / 2) : this.n0 - 1 : this.allow; }
  // 輸贏條件：[還要打下幾個才算守住, 再放過幾個就失守（沒有這條就是 null）]
  get goal() { const k = this.kind; return k === 'air' ? [Math.max(0, this.need - this.kills.n), this.slack - this.leak + 1] : k === 'fleet' ? [Math.max(0, this.m0 - this.slack - this.sm), this.slack - this.leak + 1] : [Math.max(0, this.left + this.leak - this.allow), this.allow - this.leak + 1]; }
  end(why) { this.over = { why, win: why !== 'dead' && (this.kind === 'air' ? this.kills.n >= this.need : this.K.sup ? this.used > 0 && this.sup > 0 : this.kind === 'fleet' ? this.sm >= this.m0 - this.slack : this.leak + (why === 'clear' ? 0 : this.left) <= this.allow) }; this.ev.push({ t: 'over' }); }
  // 分出勝負後，還在天上的繼續飛，不會定在半空
  coast(dt) { for (const e of this.foes) if (this.live(e)) { const q = e.F.spd * .7 * dt, c = e.k === 'bm' ? Math.cos(e.pitch) : 1; e.x -= Math.sin(e.yaw) * q * c; e.z -= Math.cos(e.yaw) * q * c; if (e.k === 'bm') e.y = Math.max(-20, e.y + Math.sin(e.pitch) * q); } }
  sail(e, dt) { const q = e.F.spd * (this.P?.v[this.li] || 1) * dt; e.x -= Math.sin(e.yaw) * q; e.z -= Math.cos(e.yaw) * q; e.roll = Math.sin(this.t * .7 + e.id) * .015; }
  // 軍艦：登陸艦往岸邊開，時間到就靠岸，算漏掉；驅逐艦輪流發射鷹擊-18
  ship(e, dt) { this.sail(e, dt); if (e.due && this.t >= e.due && !e.jam) { if (this.K.sup) e.gone = 1; else this.lost(e); this.down.push(e); return; } if (e.k[0] !== 'd' || e.jam) return; e.cd -= dt; if (e.cd <= 0) { if (!this.room('yj18', e.x, e.z)) return void (e.cd = .4); e.cd = (8 + this.rnd() * 3) * this.gap; this.launch(e); } }
  // 天上還放得下這一枚嗎：沒有滿，而且到達的時間和別枚都隔得夠久，快砲才一枚一枚打得完
  room(k, x, z) { const T = this.t + Math.hypot(x, z) / (this.fo(k).spd * this.L.sp), A = this.inb.filter(m => !lured(m)); return A.length < this.mx && A.every(m => Math.abs(m.eta - T) > this.sep - .05); }
  put(e, k, x, y, z) { const m = { id: this.id++, k, F: this.fo(k), hp: 1, x, y, z, roll: 0, st: 'msl', yaw: Math.atan2(x, z), pitch: 0, eta: this.t + Math.hypot(x, z) / (this.fo(k).spd * this.L.sp) }; this.shotsAt = (this.shotsAt || 0) + 1; this.inb.push(m); this.ev.push({ t: 'launch', e, m }); }
  // 這一架（艘）會射哪一種、從哪裡射
  from(e) { return e.F.ship ? ['yj18', e.x, 40, e.z] : e.k === 'j20' ? ['cj10', e.x * .5, 120, -2300] : [this.K.sea ? 'yj83' : 'yj91', e.x, e.y - 3, e.z]; }
  free(e) { const [k, x, , z] = this.from(e); return this.room(k, x, z); }
  // 排隊中的第二枚：時間到了、還活著、放得下才射
  queue() { for (const q of this.qd) if (this.t >= q[0]) { q[0] = 1e9; if (this.live(q[1]) && this.free(q[1])) this.put(q[1], ...this.from(q[1])); } this.qd = this.qd.filter(q => q[0] < 1e9); }
  jet(e, dt) {
    const F = e.F, V = this.P.v[this.li], sp = F.spd * V, d = Math.hypot(e.x, e.z), home = Math.atan2(e.x, e.z), dodge = this.shots.some(s => s.to === e.id && Math.hypot(s.x - e.x, s.y - e.y, s.z - e.z) < 800); if (dodge && !e.dg) this.ev.push({ t: 'flare', e }); e.dg = dodge; e.cd -= dt;
    if (e.st === 'in' && d < e.fd && e.cd <= 0 && (d < 760 || this.free(e))) { /* 天上的飛彈太密就再飛近一點，等得到空檔才射 */ if (this.free(e)) this.launch(e); e.cd = 6; e.st = 'out'; e.ps = (e.ps || 0) + 1; e.sd = e.x > 0 ? -1 : 1; } if (e.st === 'in' && d < 600) { e.st = 'out'; e.ps = (e.ps || 0) + 1; e.sd = e.x > 0 ? 1 : -1; } /* 攻擊幾趟就返航，飛遠了算放走 */ const bye = e.st === 'out' && e.ps >= this.P.ps[this.li]; if (bye) { if (d > 2400) return this.lost(e); } else if (e.st === 'out' && d > 2000) { e.st = 'in'; e.fd = 1000 + this.rnd() * 400; }
    // 掉頭時往海的方向走，不會飛到陣地後面
    const want = e.st === 'in' ? home + Math.sin(this.t * .8 + e.ph) * .4 : Math.atan2(-e.x * .2 - e.sd * 550, (bye ? 4800 : 2600) + e.z), dy = wrap(want - e.yaw), tr = clamp(dy * 1.6, -1, 1) * F.turn * V * (dodge ? 2 : e.st === 'out' ? 1.5 : 1) + (dodge ? Math.sin(this.t * 3 + e.ph) * .5 : 0); e.yaw += tr * dt; e.roll += (clamp(tr * 1.5, -1.35, 1.35) - e.roll) * Math.min(1, dt * 4); const y1 = e.alt + Math.sin(this.t * .6 + e.ph) * 90 - (e.st === 'in' ? clamp((1800 - d) / 1200, 0, 1) * 140 : 0), vy = clamp((y1 - e.y) * .5, -50, 50) + (dodge ? -30 : 0); e.y = Math.max(170, e.y + vy * dt); e.pitch = Math.atan2(vy, sp); e.x -= Math.sin(e.yaw) * sp * dt; e.z -= Math.cos(e.yaw) * sp * dt;
  }
  // 殲-16 自己發射；殲-20 前出引導後方的巡弋飛彈
  launch(e) { this.put(e, ...this.from(e)); for (let i = 1; i < Math.max(this.sv, this.n0 < 3 && this.kind === 'air' ? 2 : 1); i++) this.qd.push([this.t + i * (this.sep + .1), e]); }
  // 被干擾彈騙走的飛彈：轉向旁邊的煙雲，落海
  stray(m, dt) { const tx = m.dv * 190, tz = -60, v = m.F.spd * this.L.sp * dt; m.yaw += clamp(wrap(Math.atan2(m.x - tx, m.z - tz) - m.yaw), -2.4 * dt, 2.4 * dt); m.y = Math.max(4, m.y - 9 * dt); m.pitch = 0; m.x -= Math.sin(m.yaw) * v; m.z -= Math.cos(m.yaw) * v; m.sd = (m.sd || 0) + dt; if (Math.hypot(m.x - tx, m.z - tz) < 46 || m.sd > 4.5) this.kill(m, 'cm'); }
  missile(m, dt) { if (lured(m)) return this.stray(m, dt); if (this.fog > 0 && !m.dr && len(m) < DECOY.far && len(m) > 110) { m.dr = 1; if (this.rnd() < DECOY.p) { m.st = 'out'; m.dv = m.x > 0 || !m.x && this.rnd() < .5 ? 1 : -1; this.ev.push({ t: 'fool', e: m }); return; } } const d = len(m), F = m.F, low = this.K.sea || m.k === 'cj10'; let y = low ? (d > 500 ? 26 : 8) : clamp(d * .24, 5, 420); m.y += clamp(y - m.y, -70 * dt - F.spd * .3 * dt, F.spd * .3 * dt); m.yaw = Math.atan2(m.x, m.z) + Math.sin(this.t * 2 + m.id) * (d > 400 ? .16 : 0); m.pitch = low ? 0 : -.2; const v = F.spd * this.L.sp * dt; m.x -= Math.sin(m.yaw) * v; m.z -= Math.cos(m.yaw) * v; if (d < 42) { m.gone = 1; this.hurt((F.dmg || (this.kind === 'fleet' ? 15 : this.K.sea ? 20 : 17)) * this.L.dmg, m); } }
  // 機降直升機：貼著海面進來，直-20 沿路發射火箭；到了跑道上方減速、垂直降落，落地就算突破
  heli(e, dt) {
    const dx = e.to.x - e.x, dz = e.to.z - e.z, d = Math.hypot(dx, dz), F = e.F, near = d < 14, v = near ? 0 : F.spd * this.fs * this.P.v[this.li] * clamp(d / 260, .22, 1) * this.rush(e), q = 1 + this.P.v[this.li], dodge = this.shots.some(s => s.to === e.id && Math.hypot(s.x - e.x, s.y - e.y, s.z - e.z) < 500); if (dodge && !e.dg) this.ev.push({ t: 'flare', e }); e.dg = dodge;
    const want = Math.atan2(-dx, -dz) + (d > 420 ? Math.sin(this.t * .7 + e.ph) * (dodge ? .5 : .22) : 0), dy = wrap(want - e.yaw); if (!near) e.yaw += clamp(dy * 1.8 * q, -q, q) * dt; e.roll += (clamp(dy * 1.4, -.5, .5) - e.roll) * Math.min(1, dt * 3); e.pitch += ((near ? 0 : d < 260 ? .16 : -.12) - e.pitch) * Math.min(1, dt * 2);
    if (near) { e.x += dx * dt; e.z += dz * dt; } else { e.x -= Math.sin(e.yaw) * v * dt; e.z -= Math.cos(e.yaw) * v * dt; } const y = near ? Math.max(e.to.y, e.y - 9 * q * dt) : e.to.y + 24 + (e.alt + Math.sin(this.t * .8 + e.ph) * 8 - e.to.y - 24) * clamp((d - 30) / 330, 0, 1); e.y += clamp(y - e.y, -24 * q * dt, 16 * dt);
    e.cd -= dt; const r = len(e); if (e.k === 'z20' && e.cd <= 0 && r < 1250 && r > 420 && this.room('hs70', e.x, e.z)) { e.cd = 7.5 + this.rnd() * 3; this.put(e, 'hs70', e.x, e.y - 2, e.z); }
    if (near && e.y <= e.to.y + .4) { e.y = e.to.y; e.roll = e.pitch = 0; this.lost(e); this.down.push(e); this.ev.push({ t: 'down', e }); }
  }
  // 反艦飛彈貼著海面飛，干擾彈也騙得走
  drone(e, dt) { const d = Math.hypot(e.x, e.z), F = e.F, sk = this.cj && this.K.sea; if (sk && this.fog > 0 && !e.dr && d < DECOY.far && d > 110) { e.dr = 1; if (this.rnd() < DECOY.p) { this.ev.push({ t: 'fool', e }); return this.kill(e, 'cm'); } } e.yaw = Math.atan2(e.x, e.z) + Math.sin(this.t * .7 + e.ph) * (sk ? .08 : d > 500 ? .35 : .1); e.roll = Math.cos(this.t * .7 + e.ph) * (sk ? .1 : .3); const y = sk ? Math.max(9, e.alt * Math.min(1, d / 500)) + Math.sin(this.t + e.ph) * 2 : d < 420 ? 8 + d * .2 : e.alt + Math.sin(this.t + e.ph) * 14; e.y += clamp(y - e.y, -40 * dt, 40 * dt); e.pitch = d < 420 && !sk ? -.3 : 0; const v = F.spd * this.fs * (this.P?.v[this.li] || 1) * (d < 500 ? 1.35 : 1) * this.rush(e); e.x -= Math.sin(e.yaw) * v * dt; e.z -= Math.cos(e.yaw) * v * dt; if (d < 34) { this.lost(e); this.hurt(9 * this.L.dmg, e); } }
  bm(e, dt) { const dx = e.to.x - e.x, dy = (e.to.y || 0) - e.y, dz = e.to.z - e.z, d = Math.hypot(dx, dy, dz) || 1, v = e.F.spd * this.fs * dt; e.x += dx / d * v; e.y += dy / d * v; e.z += dz / d * v; e.yaw = Math.atan2(-dx, -dz); e.pitch = Math.asin(dy / d); if (d < 14) { this.lost(e); this.ev.push({ t: 'land', e }); } }
  shot(s, dt) {
    s.t += dt; const e = this.U(s.to); s.v = Math.min(this.K.spd, s.v + 620 * dt); if (e) { const x = e.x - s.x, y = e.y + (e.F.ship ? Math.hypot(e.x - s.x, e.z - s.z) > 400 ? 34 : 9 : 0) - s.y, z = e.z - s.z, d = Math.hypot(x, y, z) || 1, lead = d / s.v * .5, X = x - Math.sin(e.yaw) * Math.cos(e.pitch) * e.F.spd * lead, Y = y + Math.sin(e.pitch) * e.F.spd * lead, Z = z - Math.cos(e.yaw) * Math.cos(e.pitch) * e.F.spd * lead, D = Math.hypot(X, Y, Z) || 1, k = s.t < .35 ? 0 : 1 - Math.exp(-dt * (s.t < 1 ? 3.2 : 9)); s.dx += (X / D - s.dx) * k; s.dy += (Y / D - s.dy) * k; s.dz += (Z / D - s.dz) * k; const l = Math.hypot(s.dx, s.dy, s.dz) || 1; s.dx /= l; s.dy /= l; s.dz /= l;
      if (e.F.ship) { if (!s.r && d < 330) s.r = this.rnd() < s.pk ? 1 : 2; if (s.r === 2 && d < 210) { s.gone = 1; this.ev.push({ t: 'block', e, s }); return; } if (d < s.v * dt + 26) { s.gone = 1; if (this.K.sup) { if (!e.jam) { e.jam = 1; this.sup = (this.sup || 0) + 1; this.jams = (this.jams || 0) + 1; this.ev.push({ t: 'jam', e, s }); } return; } const h = Math.max(0, +(e.hp - this.K.dmg).toFixed(2)); if (h < .05) this.kill(e, 'msl'); else { e.hp = h; this.ev.push({ t: 'dam', e, s }); } return; } }
      else if (d < s.v * dt + 26) { s.gone = 1; if (this.rnd() < s.pk) this.kill(e, 'msl'); else this.ev.push({ t: 'miss', e, s }); return; } } else if ((s.lost = (s.lost || 0) + dt) > .8) { s.gone = 1; this.ev.push({ t: 'fizz', s }); return; }
    s.x += s.dx * s.v * dt; s.y += s.dy * s.v * dt; s.z += s.dz * s.v * dt; /* 岸上的陣地在山坡上，海面比陣地低：打軍艦要飛到海面才算落海 */ if (s.t > 14 || s.y < (this.kind === 'fleet' ? Math.min(0, this.foes[0]?.y || 0) : 0)) { s.gone = 1; this.ev.push({ t: 'fizz', s }); }
  }
}
