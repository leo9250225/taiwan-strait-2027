// 結束卡：打完一場一定說明為什麼結束，玩家按了才回地圖。放著不動 20 秒也會自己回去
let e, tm;
export function endCard({ win, head, why, rows = [], btn = '回到地圖', wait = 20 }, cb) {
  if (!e) { e = document.createElement('div'); e.id = 'endc'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', '戰鬥結束'); document.body.append(e); }
  let done = 0; const go = () => { if (done) return; done = 1; clearTimeout(tm); e.hidden = true; cb(); }; e.className = win ? 'w' : 'l';
  e.innerHTML = `<div><b>${head}</b><p>${why}</p>${rows.length ? `<dl>${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>` : ''}<button class="go">${btn}</button></div>`; e.hidden = false; e.querySelector('button').onclick = go; setTimeout(() => !done && e.querySelector('button').focus({ preventScroll: true }), 60); clearTimeout(tm); tm = setTimeout(go, wait * 1000);
}
export const endHide = () => { clearTimeout(tm); if (e) e.hidden = true; };
