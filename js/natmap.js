// 12 國動向的動態圖：位置是示意，不是比例地圖
const AT = { TW: [205, 138], US: [318, 110], JP: [272, 72], KR: [212, 62], KP: [172, 34], RU: [112, 24], PK: [34, 132], IN: [72, 176], PH: [230, 196], AU: [292, 218], UK: [30, 42], EU: [62, 78] }, RED = [132, 104];
let T = 0;
export function natMap(el, l) {
  clearInterval(T); const B = Object.fromEntries(l.map(n => [n.id, n])); let i = -1, hold = 0;
  const node = n => { const [x, y] = AT[n.id], [a, b] = n.side === 'red' ? RED : AT.TW, hub = n.id === 'TW', mx = (x + a) / 2, my = (y + b) / 2 - 14; return `<g data-n="${n.id}" class="${n.side} ${n.on}${hub ? ' hb' : ''}">${hub ? '' : `<path class="ln" d="M${x} ${y}Q${mx} ${my} ${a} ${b}"/>`}<circle cx="${x}" cy="${y}" r="22" fill="transparent"/><circle class="rg" cx="${x}" cy="${y}" r="10"/><circle class="nd" cx="${x}" cy="${y}" r="${hub ? 8 : 5.5}"/><text x="${x}" y="${y + (hub ? 26 : 20)}">${n.name}</text></g>`; };
  el.innerHTML = `<svg viewBox="0 0 346 244" role="img" aria-label="各國支援方向：藍線支援台灣，紅線支援紅軍">${l.filter(n => n.id !== 'TW').map(node).join('')}${node(B.TW)}<g class="red on hb"><circle class="rg" cx="${RED[0]}" cy="${RED[1]}" r="10"/><circle class="nd" cx="${RED[0]}" cy="${RED[1]}" r="8"/><text x="${RED[0]}" y="${RED[1] + 26}">紅軍</text></g></svg><div id="natc" aria-live="off"></div>`;
  const show = k => { const n = B[k]; el.querySelectorAll('.cur').forEach(e => e.classList.remove('cur')); el.querySelector(`[data-n=${k}]`).classList.add('cur'); el.lastChild.innerHTML = `<b>${n.name}</b><span>${n.text || '觀望中'}</span>`; };
  // 輪流介紹，有動作的先講；點哪一國就停在哪一國 6 秒
  const Q = [...l].sort((a, b) => (b.hot || 0) - (a.hot || 0) || (a.on === 'off') - (b.on === 'off')).map(n => n.id), next = () => { if (el.offsetParent && --hold < 0) show(Q[i = (i + 1) % Q.length]); };
  show(Q[i = 0]); T = setInterval(next, 2200);
  el.onclick = e => { const g = e.target.closest('[data-n]'); if (g) { hold = 3; show(g.dataset.n); } };
}
