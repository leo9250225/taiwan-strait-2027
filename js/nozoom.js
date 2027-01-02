// 在瀏覽器玩：不小心兩指一捏、連點兩下、觸控板一縮，網頁就被放大、按鈕跑到畫面外。這裡全部擋掉；萬一還是被放大（手機的無障礙設定會強制允許），就先自動縮回，縮不回就蓋一張提示，讓玩家往內捏就好
export function noZoom() {
  const V = window.visualViewport, on = () => !!V && V.scale > 1.04, stop = e => { if (!on() && e.cancelable) e.preventDefault(); }, O = { passive: false, capture: true };
  for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, stop, O);
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 || e.scale !== undefined && e.scale !== 1) stop(e); }, O);
  document.addEventListener('dblclick', e => { if (!e.target.closest?.('input,textarea')) e.preventDefault(); }, O);
  window.addEventListener('wheel', e => { if (e.ctrlKey) stop(e); }, O);
  if (!V) return;
  const M = document.querySelector('meta[name=viewport]'), base = M?.content; let box = null, k = 0, was = 0;
  const reset = () => { if (!M) return; M.content = 'width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=1,viewport-fit=cover,user-scalable=no'; setTimeout(() => { M.content = base; }, 300); };
  const look = () => {
    const z = on(); if (z && !was) { was = 1; const a = document.activeElement; if (!a?.matches?.('input,textarea')) reset(); document.dispatchEvent(new Event('zoomed')); }
    clearTimeout(k); if (!z) { was = 0; document.documentElement.classList.remove('zmd'); if (box) box.hidden = true; return; }
    k = setTimeout(() => {
      if (!on() || document.activeElement?.matches?.('input,textarea')) return; document.documentElement.classList.add('zmd');
      if (!box) { box = document.createElement('div'); box.id = 'zmb'; box.innerHTML = '<div><b>畫面被放大了</b><span>兩指往內捏，就會恢復</span></div>'; document.body.append(box); } box.hidden = false;
      const s = 1 / V.scale; box.firstChild.style.cssText = `left:${V.offsetLeft + V.width / 2}px;top:${V.offsetTop + V.height / 2}px;transform:translate(-50%,-50%) scale(${s})`;
    }, 450);
  };
  V.addEventListener('resize', look); V.addEventListener('scroll', () => { if (was) look(); }); look();
}
