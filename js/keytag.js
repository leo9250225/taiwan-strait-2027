// 電腦版：畫面上的按鈕旁邊標鍵盤的鍵，用滑鼠點或按鍵都可以
export const KEYF = { gun: '空白鍵', fire: 'F', cm: 'X', boost: 'Shift', hard: 'Q', zoom: 'V', sk: 'E' };
export const KEYJ = { gun: '空白鍵', msl: 'F', flare: 'X', boost: 'Shift', brake: 'Z', hard: 'Q', skill: 'E', sup: 'T' };
export const KEYS = { fire: 'F', duck: '空白鍵', prone: 'V', roll: 'Q', load: 'G', drag: 'R', jav: 'E', wpn: '1～5' };
export const keyTags = (root, M) => { for (const [a, k] of Object.entries(M)) { const b = root.querySelector(`[data-a=${a}]`); if (b && !b.querySelector('kbd')) /* 放在最後一個元素前面：數字和進度條是寫在最後一個 */ (b.lastElementChild || b).insertAdjacentHTML(b.lastElementChild ? 'beforebegin' : 'beforeend', `<kbd aria-hidden="true">${k}</kbd>`); } };
