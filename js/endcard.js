// 結束卡：打完一場一定說明為什麼結束，玩家按了才離開。放著不動 20 秒也會自己回去。
// 剛出來 1.1 秒按鈕不能按：手指可能還按在開火的位置
let e, tm, now, sy, st;
// 先出大字和原因，停一下再出結束卡（跟巷戰一樣）
export function endSay({ win, head, why }, cb, ms = 2100) {
  if (!sy) { sy = document.createElement('div'); sy.id = 'esay'; sy.setAttribute('role', 'status'); document.body.append(sy); }
  sy.className = win ? 'w' : 'l'; sy.innerHTML = `<div><h2>${head}！</h2><p>${why}</p></div>`; sy.hidden = false; clearTimeout(st); st = setTimeout(() => { sy.hidden = true; cb(); }, ms);
}
export function endCard({ win, head, why, rows = [], log = [], btn = '回到地圖', wait = 20, im, say = '戰鬥結束' }, cb) {
  if (!e) { e = document.createElement('div'); e.id = 'endc'; e.setAttribute('role', 'dialog'); document.body.append(e); } e.setAttribute('aria-label', say);
  let done = 0; clearTimeout(st); if (sy) sy.hidden = true; const t0 = performance.now(), go = q => { if (done || q?.type && performance.now() - t0 < 1100) return; done = 1; clearTimeout(tm); e.hidden = true; now = 0; cb(); }; now = go; e.className = (win ? 'w' : 'l') + ' lk'; setTimeout(() => e.classList.remove('lk'), 1100);
  e.innerHTML = `<div>${im ? `<img src="${im}" alt="">` : ''}<b>${head}</b><p>${why}</p>${rows.length ? `<dl>${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>` : ''}${log.length ? `<section><h3>關鍵時刻</h3><ul>${log.map(([t, x, k]) => `<li class="${k}"><time>${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}</time><span>${x}</span></li>`).join('')}</ul></section>` : ''}<button class="go">${btn}</button></div>`; e.hidden = false; e.querySelector('button').onclick = go; setTimeout(() => !done && e.querySelector('button').focus({ preventScroll: true }), 60); clearTimeout(tm); tm = setTimeout(() => go(), wait * 1000);
}
export const endHide = () => { clearTimeout(tm); clearTimeout(st); now = 0; if (e) e.hidden = true; if (sy) sy.hidden = true; };
// 房主已經開下一場：不等玩家按，直接收起來
export const endGo = () => now && now();
