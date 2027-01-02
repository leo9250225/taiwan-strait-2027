// 難度決定敵人總數：中級是基準，初級約三分之二，高級約多三分之一。純邏輯
export const RATE = { easy: .67, mid: 1, hard: 1.33 };
export const lvN = (n, lv = 'mid') => Math.max(1, Math.round(n * (RATE[lv] || 1)));
// 最多能放過幾個：高級不跟著敵人變多，放過三個的改成兩個
export const lvL = (n, lv = 'mid') => lv === 'hard' ? Math.min(n, Math.max(1, Math.round(n * .75))) : lvN(n, lv);
// 守軍、參謀接手時的勝算差多少（百分點）
export const LVP = { easy: 6, mid: 0, hard: -6 };
// 戰略地圖上紅軍的戰力：同樣架數下的強弱，用 tests/war.mjs 調到參謀代打約 70、50、30% 勝
export const KQ = { TW: { easy: 3, mid: 1.5, hard: .75 }, US: { easy: 3.9, mid: 1.75, hard: 1 }, CN: { easy: 1.6, mid: 1.15, hard: .82 } };
if (globalThis.process?.env?.KQ) for (const k in KQ) for (const l in KQ[k]) KQ[k][l] = +process.env.KQ;
// 飛彈齊射的命中打折：高級的敵機會干擾、會散開
export const PKL = { easy: .85, mid: .72, hard: .7 };
if (globalThis.process?.env?.PKL) for (const l in PKL) PKL[l] = +process.env.PKL;
