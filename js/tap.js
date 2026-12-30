// 手機點按：手指一碰按鈕就亮、放手立刻執行，不等瀏覽器判斷；小滑動照樣算按到，真的在捲動就不算
// 按住型的按鈕（機砲、搖桿、拉桿）有自己的處理，不經過這裡
export const HOLD = '#fbtns,#btns,#fstick,#stick,#aab,#aad,#aaj,#aam,#stb,.lvr';
const sig = b => b.id + '|' + JSON.stringify(b.dataset) + '|' + b.className.replace(/\btapd\b/, '').trim().split(' ')[0];
// 戰鬥按鈕：手指一碰就亮（iPhone 上 :active 不會亮），至少亮 0.12 秒
export function pressFx() {
  const P = new Map(); const up = e => { const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); setTimeout(() => { if (![...P.values()].some(q => q.b === p.b)) p.b.classList.remove('prs'); }, Math.max(0, 120 - performance.now() + p.t)); };
  document.addEventListener('pointerdown', e => { const b = e.target.closest?.('#fbtns button,#btns button,#aab button,#stb button'); if (!b) return; b.classList.add('prs'); P.set(e.pointerId, { b, t: performance.now() }); }, true);
  for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, up, true);
}
// 按住型按鈕：點得再短，也至少算按了 0.12 秒而且跨過一格畫面，不會漏掉
export function holder(set) {
  const H = {}; return { down(k) { H[k] = performance.now(); set(k, true); }, up(k) { const t = H[k]; if (!t) return; const off = () => { if (H[k] === t) { H[k] = 0; set(k, false); } }, m = 120 - performance.now() + t; m <= 0 ? off() : setTimeout(() => requestAnimationFrame(off), m); } };
}
// 開關型按鈕（加力、減速）：點一下開，再點一下關；兩顆只能開一顆。K 是按鍵表，回傳關掉全部的函式
export function toggles(K, btn, ks) {
  const show = () => { for (const k of ks) { const b = btn(k), v = !!K['t_' + k]; if (b && b.classList.contains('tgo') !== v) { b.classList.toggle('tgo', v); b.setAttribute('aria-pressed', v); } } };
  return { has: k => ks.includes(k), flip(k) { const v = !K['t_' + k]; for (const q of ks) K['t_' + q] = false; K['t_' + k] = v; show(); return v; }, off() { if (!ks.some(k => K['t_' + k])) return; for (const k of ks) K['t_' + k] = false; show(); } };
}
export function fastTap() {
  let D = null; const off = (ms = 0) => { const b = D?.b; D = null; if (b) ms ? setTimeout(() => b.classList.remove('tapd'), ms) : b.classList.remove('tapd'); };
  const scrolls = e => { for (; e && e !== document.body; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY) || e.scrollWidth > e.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(e).overflowX)) return e; return null; };
  document.addEventListener('touchstart', e => {
    if (e.touches.length > 1) return off(); const b = e.target.closest?.('button,summary'); if (!b || b.disabled || b.closest(HOLD)) return; const t = e.changedTouches[0], s = scrolls(b);
    D = { b, id: t.identifier, x: t.clientX, y: t.clientY, s, st: s ? s.scrollTop + s.scrollLeft : 0, max: b.closest('#cmt') ? 14 : s ? 16 : 30 }; b.classList.add('tapd');
  }, { passive: true, capture: true });
  document.addEventListener('touchmove', e => { if (!D) return; const t = [...e.changedTouches].find(q => q.identifier === D.id); if (t && Math.hypot(t.clientX - D.x, t.clientY - D.y) > D.max) off(); }, { passive: true, capture: true });
  document.addEventListener('touchcancel', () => off(), { passive: true, capture: true });
  document.addEventListener('touchend', e => {
    const d = D; if (!d || ![...e.changedTouches].some(t => t.identifier === d.id)) return; if (!e.cancelable || d.s && Math.abs(d.s.scrollTop + d.s.scrollLeft - d.st) > 3) return off();
    // 畫面剛好在手指按著時重畫：找回同一顆按鈕
    let b = d.b; if (!b.isConnected) { const q = document.elementFromPoint(d.x, d.y)?.closest('button,summary'); b = q && sig(q) === sig(d.b) ? q : null; }
    e.preventDefault(); off(130); if (!b || b.disabled) return; const a = document.activeElement; if (a?.matches?.('input,textarea') && !a.contains(b)) a.blur(); b.click();
  }, { passive: false, capture: true });
}
