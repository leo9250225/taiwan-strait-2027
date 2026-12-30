// 下拉式選單：底部視窗的選項平常只留選中的那一格，點一下才往下展開，選好自動收回。全站共用
const SEL = '.wc,.okc,.stc', $ = i => document.getElementById(i), open = new Map();
const key = (root, e) => root.id + e.className.replace(/ ?\b(dd|op)\b/g, '') + (e.querySelector('button')?.dataset.a || '');
export function fold(root) {
  if (root.id === 'hg' && root.dataset.m === 'war' && !root.querySelector('.hgv')) root.insertAdjacentHTML('afterbegin', '<button class="hgv" aria-label="收起或展開視窗"></button>');
  let any = 0; for (const e of root.querySelectorAll(SEL)) {
    const B = [...e.querySelectorAll('button')], on = B.filter(b => !b.disabled); if (B.length < 2 && on.length && e.matches('.wc')) e.classList.add('one'); if (B.length < 2 || !on.length) continue;
    const s = on.find(b => b.getAttribute('aria-pressed') === 'true') || on[0], op = open.get(root) === key(root, e); any ||= op;
    e.classList.add('dd'); e.classList.toggle('op', op); for (const b of B) { b.classList.toggle('ds', b === s); if (b !== s) b.querySelector('.ddv')?.remove(); } s.setAttribute('aria-expanded', op);
    let v = s.querySelector('.ddv'); if (!v) { v = document.createElement('i'); v.className = 'ddv'; s.append(v); } const t = op ? '收回' : '更換'; if (v.textContent !== t) v.textContent = t;
  }
  if (!any) open.delete(root); root.classList.toggle('ddo', !!any);
}
export const watch = r => { new MutationObserver(() => fold(r)).observe(r, { childList: true }); fold(r); };
export function bindFold(snd) {
  watch($('cmp')); watch($('hg'));
  addEventListener('click', e => {
    const c = e.target.closest?.('.dd'), b = e.target.closest?.('button'), r = c?.closest('#cmp,#hg,#sts'); if (!r) { for (const q of [...open.keys()]) if (!e.target.closest?.('#' + q.id)) { open.delete(q); fold(q); } return; } if (!b) return;
    if (b.classList.contains('ds')) { e.stopImmediatePropagation(); e.preventDefault(); if (open.has(r)) open.delete(r); else open.set(r, key(r, c)); snd?.tone(open.has(r) ? 620 : 420, .05, .05, 'sine'); fold(r); return; }
    open.delete(r); queueMicrotask(() => fold(r));
  }, true);
  // 交戰視窗也能往下收，只留敵機數和兩顆按鈕
  const h = $('hg'), cmd = $('cmd'); let y0 = 0, k = 0; h.addEventListener('touchstart', e => { k = cmd.dataset.hg === 'war' && h.scrollTop <= 0 && !e.target.closest('.lvs'); y0 = e.touches[0].clientY; }, { passive: true });
  const min = v => cmd.classList.toggle('hgm', v); h.addEventListener('touchend', e => { const d = e.changedTouches[0].clientY - y0; if (k && Math.abs(d) > 40) min(d > 0); }, { passive: true }); h.addEventListener('click', e => { if (e.target.closest('.hgv')) { min(!cmd.classList.contains('hgm')); snd?.tone(480, .05, .05, 'sine'); } });
}
