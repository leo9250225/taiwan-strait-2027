// 底部視窗共用的零件，全站順序都一樣：敵情一行、參謀一句話、武器卡、難度桿、紅色主按鈕、兩顆小按鈕
// 敵情：名稱、數量、單位，後面接在哪裡或幾分鐘後到
export const foeLine = (n, c, u, t = '') => `<div class="sn"><b>${n}</b><strong>${c}</strong><b>${u}</b>${t ? `<i>${t}</i>` : ''}</div>`;
// 武器卡。q：{ a 動作, v 值, im 圖, n 名稱, d 一行說明, x 展開才看得到的字, on 選中, no 不能選, k 分類 }。平常只留選中的那張
export const cards = L => `<div class="wc" data-n="${L.length}">${L.map(q => `<button data-a="${q.a}" data-v="${q.v}" ${q.no ? 'disabled' : ''} aria-pressed="${!!q.on}">${q.im ? `<img src="${q.im}" alt="">` : ''}<b>${q.n}</b><span>${q.d}${q.x ? `<em>　${q.x}</em>` : ''}</span></button>`).join('')}</div>`;
// staff、run：{ a 動作, v 值, t 字, on 可不可以按, p 勝算, id }。more：第二排的其他小按鈕
export function dock(staff, run, more = '') {
  const p = staff.p; return `<div class="dkb"><button class="k e" ${run.id ? `id="${run.id}"` : ''} data-a="${run.a}" ${run.v ? `data-v="${run.v}"` : ''} ${run.on === 0 ? 'disabled' : ''}><small>${run.t}</small></button><button class="k s" data-a="${staff.a}" ${staff.on === 0 ? 'disabled' : ''}><b>${p === undefined ? staff.t : '交給參謀'}</b>${p === undefined ? '' : `<small>勝算 ${p > 98 ? '98%+' : p + '%'}</small>`}</button>${more}</div>`;
}
// 第二排的小按鈕。t 後面可以接一行小字
export const k2 = (a, t, s = '', no = 0) => `<button class="k2" data-a="${a}" ${no ? 'disabled' : ''}><b>${t}</b>${s ? `<small>${s}</small>` : ''}</button>`;
// 按下：從手指位置亮起紅光或藍光，並有按鍵聲。畫面會馬上重畫，所以光另外放一層
export function bindDock(root, snd) {
  const fx = (k, x, y) => {
    const r = k.getBoundingClientRect(), e = document.createElement('i'), red = k.classList.contains('e'); e.className = `kfl${red ? ' r' : ''}`; e.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;--x:${(x ?? r.left + r.width / 2) - r.left}px;--y:${(y ?? r.top + r.height / 2) - r.top}px`; e.style.borderRadius = '27px'; document.body.append(e); setTimeout(() => e.remove(), 620);
    if (red) { snd.noise(.05, 2600, 300, .8); snd.tone(88, .26, .5, 'sine'); setTimeout(() => snd.tone(440, .12, .07, 'sawtooth'), 70); setTimeout(() => snd.tone(880, .22, .06, 'sawtooth'), 160); } else { snd.noise(.03, 3000, 900, .25); snd.tone(1180, .07, .1, 'sine'); setTimeout(() => snd.tone(1560, .09, .1, 'sine'), 110); }
  };
  root.addEventListener('pointerdown', e => { const k = e.target.closest('.k'); if (k && !k.disabled) fx(k, e.clientX, e.clientY); }); root.addEventListener('click', e => { const k = e.target.closest('.k'); if (k && !e.detail && e.isTrusted) fx(k); });
}
