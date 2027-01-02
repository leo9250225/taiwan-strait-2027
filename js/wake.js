// 聲音接回來：切到別的 App、鎖螢幕、接電話，回來以後都要有聲音
// iPhone 回來時，舊的聲音通道常常看起來開著卻是啞的，而且只認「手指放開」那一下。所以回來先接一次，手指第一次放開時把整條通道重開；其他裝置先接，接不起來才重開
const APPLE = /Apple/.test(navigator.vendor) && navigator.maxTouchPoints > 1;
export function keepSound(snd, apple = APPLE) {
  let away = 0, tried = 0, last = -9e3; const go = c => c.resume().catch(() => { });
  // 0.3 秒後看聲音通道的時間有沒有在走，沒走就是啞的
  const live = f => { const c = snd.c, t = c.currentTime; setTimeout(() => c === snd.c && !document.hidden && f(c.state === 'running' && c.currentTime > t), 300); };
  const leave = () => { away = 1; if (snd.c?.state === 'running') snd.c.suspend().catch(() => { }); };
  const back = () => { const c = snd.c; if (!c || document.hidden || !away) return; go(c); const w = window.speechSynthesis; if (w?.paused) w.cancel(); live(ok => { if (ok && !apple) away = tried = 0; }); };
  const hand = () => {
    const c = snd.c; if (!c || !snd.on || document.hidden) return; const n = performance.now(); if (n - last < 600) { if (c.state !== 'running') go(c); return; }
    if (!away && c.state === 'running') return; last = n; if (c.state === 'closed' || away && (apple || tried)) { snd.open(); tried = 0; } else { tried = 1; go(c); }
    live(ok => { away = ok ? 0 : 1; if (ok) tried = 0; });
  };
  document.addEventListener('visibilitychange', () => document.hidden ? leave() : back()); addEventListener('pagehide', leave); addEventListener('pageshow', back); addEventListener('focus', back);
  for (const k of ['touchend', 'click', 'keydown', 'mousedown']) addEventListener(k, hand, true);
  // 來電、Siri 把聲音借走：人還在遊戲裡，也要記得接回來
  snd.cut = c => { if (c === snd.c && !document.hidden && c.state === 'interrupted') away = 1; }; snd.wake = hand;
}
