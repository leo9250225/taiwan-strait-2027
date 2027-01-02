// 每個巷戰地點已經守過幾關，記在這支手機裡：下一場從下一關開始，所有關卡輪著出場
const K = 'st_turn', all = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } };
export const turnOf = c => Math.min(9999, Math.max(0, all()[c] | 0));
export const keepTurn = (c, m) => { const d = all(); d[c] = m % 9999; try { localStorage.setItem(K, JSON.stringify(d)); } catch { } };
