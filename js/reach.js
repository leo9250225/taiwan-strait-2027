// 真實公里數的顯示。戰場為了好玩縮得比較小，畫面上一律換算成真實距離
// REAL：每款武器的射程（公里），lo~k 是不同型號，guess 是查不到、推測的；near 是真的要等敵人靠近的短程武器
export const REAL = {
  tk3: { k: 200 }, tk2: { k: 150 }, pac3: { k: 30 }, sm2: { k: 170, lo: 74 }, hs2: { k: 30 }, tc2: { k: 15 }, stg: { k: 4.8, near: 1 }, stgu: { k: 4.8, near: 1 }, ave: { k: 4.8, near: 1 }, gun: { k: 4, near: 1 },
  tuoS: { k: 400, lo: 160 }, hf3: { k: 400 }, hf2: { k: 250, lo: 160 }, kh6S: { k: 250, lo: 160 }, keeS: { k: 148 }, harp: { k: 148 }, hms: { k: 70 }, hmsu: { k: 70 }, atac: { k: 300 }, lt2: { k: 45 }, jf1: { k: 10, guess: 1 }, ch: { k: 1000, guess: 1 }, kq: { k: 100, guess: 1 }, pac3u: { k: 30 }, sm2u: { k: 170, lo: 74 }, sm6u: { k: 240 }, hq9b: { k: 200 }, hq9s: { k: 200 }, yj18s: { k: 540, lo: 220, guess: 1 }, m1: { k: 4, lo: 3, near: 1 }, m60: { k: 3, lo: 2, near: 1 }, cm: { k: 3, lo: 2, near: 1 }
};
export const reach = w => { const r = REAL[w]; return r ? `${r.guess ? '推測 ' : ''}${r.lo ? r.lo + '～' : ''}${r.k} 公里` : ''; };
// 查不到公開數字的空對空飛彈用推測值
const AIRW = { 'AIM-120': 100, 'AIM-120D': 160, 'AAM-4B': 100, 'MICA': 60, '天劍二型': 60, 'AAM-4': 100, 'Meteor': 200, '霹靂-15': 200, '海劍二': 30, '紅旗-9B': 200, '紅旗-16': 40, '天弓三型': 200, 'PAC-3 MSE': 30, '刺針': 4.8 }, GUNK = { m1a2t: 4, m1a2: 4, t99a: 4, type10: 4, m60a3: 3, cm34: 3, z05: 3 };
export const kmText = k => k < 1 ? `${Math.max(10, Math.round(k * 100) * 10)} 公尺` : `${k < 10 ? k.toFixed(1) : Math.round(k)} 公里`;
// 目前操作的裝備：g 以內是砲（gk 公里），g 到 r 拉到飛彈射程 k 公里
let Z = null;
export const zoom = z => { Z = z; };
export const zoomUnit = (key, D) => { const T = D.type; Z = T === 'tank' || T === 'ifv' ? { g: 2200, gk: GUNK[key] || 3, r: 2200, k: GUNK[key] || 3 } : T === 'jet' ? { g: 420, gk: .8, r: D.range, k: AIRW[D.w] || 100 } : T === 'sam' ? { g: Math.min(1300, D.range * .6), gk: D.range < 2000 ? 2.5 : /09 式/.test(D.gunN) ? 5 : 4, r: D.range, k: key === 'ls2' ? 15 : AIRW[D.w] || 100 } : T === 'ship' ? { g: 2200, gk: 16, r: 3200, k: 120 } : null; };
export const toKm = d => !Z ? d / 1000 : d <= Z.g ? d / Z.g * Z.gk : Z.gk + (d - Z.g) * (Z.k > Z.gk ? (Z.k - Z.gk) / (Z.r - Z.g) : Z.gk / Z.g);
// 空戰的敵機：中、遠距離畫大一點，靠近時平順回到原本大小；整段都是越近越大。只影響畫面，不影響命中
// 敵方車輛：在畫面上小到看不清時才放大（d＝距離×鏡頭視角/60，所以鏡頭拉近時會自動縮回原尺寸），最多 2.2 倍
export const carK = d => 1 + Math.min(1, Math.max(0, (d - 180) / 360)) * 1.2;
export const airK = d => 1 + Math.min(1, Math.max(0, (d - 150) / 450)) * .95;
export const dkm = d => kmText(toKm(d));
