// 畫面提示共用元件
// 參謀無線電：耳機、跳動的聲波、一句話。全遊戲的提示都用這一個，重點放在 <b> 裡
const HEAD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H4zM17 14h3v5h-3zM19 19c0 2-3 3-6 3"/></svg>';
export const WAVE = `<span class="rh">${HEAD}</span><span class="rv" aria-hidden="true">${'<i></i>'.repeat(7)}</span>`;
export const pill = (t, n) => `<div class="gd" role="status">${WAVE}<span>${t}</span>${n === undefined ? '' : `<q class="csec">${n}</q>`}</div>`; // n：倒數幾秒
// 選中的格子剛好在耳機正下方時，畫一條線接過去
export function link(root) { for (const g of root.querySelectorAll('.gd')) { g.querySelector('u')?.remove(); const r = g.querySelector('.rh').getBoundingClientRect(); if (!r.width) continue; const x = r.left + r.width / 2, b = [...g.parentElement.parentElement.querySelectorAll('.ck[aria-pressed=true]')].map(e => e.getBoundingClientRect()).find(q => q.width && q.left < x && q.right > x && q.top > r.bottom - 4 && q.top - r.bottom < 40); if (b) g.insertAdjacentHTML('beforeend', `<u style="height:${Math.max(4, b.top - r.bottom - 1)}px"></u>`); } }
// 一句話裡要按的部分標成重點：最後一段以「按、換」開頭就標
export const em = t => t.replace(/(按住?|換).*$/, m => `<b>${m.replace(/[「」]/g, '')}</b>`);
// 打中或沒打中的大字卡：綠色是打中，灰色是沒打中，3 秒後收起
let cardT; export function card(b, ok, t, sub, dots) { b.innerHTML = `<b>${t}</b>${dots ? `<i>${Array.from({ length: dots[1] }, (_, i) => `<u class="${i < dots[0] ? 'on' : ''}"></u>`).join('')}</i>` : ''}<small>${sub}</small>`; b.className = 'tres on' + (ok ? ' ok' : ''); clearTimeout(cardT); cardT = setTimeout(() => b.className = 'tres', 3000); }
