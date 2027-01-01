// 橫排圖卡：畫面重畫後留在原來滑到的位置，選中的那張一定看得到
const $ = i => document.getElementById(i), pos = new Map(), key = (r, i) => r.id + i;
export function fold(root) {
  if (root.id === 'hg' && root.dataset.m === 'war' && !root.querySelector('.hgv')) root.insertAdjacentHTML('afterbegin', '<button class="hgv" aria-label="收起或展開視窗"></button>');
  root.querySelectorAll('.wcr').forEach((e, i) => {
    const k = key(root, i), n = e.children.length, o = pos.get(k), s = e.querySelector('[aria-pressed=true]'); if (o && o.n === n) e.scrollLeft = o.x; else pos.set(k, { n, x: 0 });
    if (s) { const a = s.offsetLeft - e.offsetLeft, b = a + s.offsetWidth; if (a < e.scrollLeft) e.scrollLeft = Math.max(0, a - 14); else if (b > e.scrollLeft + e.clientWidth) e.scrollLeft = b - e.clientWidth + 14; }
    if (!e.onscroll) e.onscroll = () => pos.set(k, { n, x: e.scrollLeft });
  });
}
export const watch = r => { new MutationObserver(() => fold(r)).observe(r, { childList: true }); fold(r); };
export function bindFold(snd) {
  watch($('cmp')); watch($('hg'));
  // 交戰視窗也能往下收，只留敵機數和兩顆按鈕
  const h = $('hg'), cmd = $('cmd'); let y0 = 0, k = 0; h.addEventListener('touchstart', e => { k = cmd.dataset.hg === 'war' && h.scrollTop <= 0 && !e.target.closest('.lvs'); y0 = e.touches[0].clientY; }, { passive: true });
  const min = v => cmd.classList.toggle('hgm', v); h.addEventListener('touchend', e => { const d = e.changedTouches[0].clientY - y0; if (k && Math.abs(d) > 40) min(d > 0); }, { passive: true }); h.addEventListener('click', e => { if (e.target.closest('.hgv')) { min(!cmd.classList.contains('hgm')); snd?.tone(480, .05, .05, 'sine'); } });
}
