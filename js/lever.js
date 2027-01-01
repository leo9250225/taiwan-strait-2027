// 難度油門拉桿：直的（戰前選單）、橫的（連線房間）。拖、點文字、方向鍵都可以
import { LV } from './aa-sim.js';
const K = Object.keys(LV);
// 全遊戲共用上次選的難度
export const getLevel = () => { try { const v = localStorage.getItem('fs_lv'); return LV[v] ? v : 'easy'; } catch { return 'easy'; } }, setLevel = v => { try { localStorage.setItem('fs_lv', v); } catch { } };
// 巷戰連輸幾場：滿兩場就問要不要降一級，回傳低一級的難度；贏了歸零
export const slump = win => { let n = 0; try { n = win ? 0 : (+localStorage.getItem('fs_ls') || 0) + 1; localStorage.setItem('fs_ls', n); } catch { } const i = K.indexOf(getLevel()); return n > 1 && i > 0 ? { n, k: K[i - 1], to: LV[K[i - 1]].n, at: LV[K[i]].n } : null; }, calm = () => { try { localStorage.setItem('fs_ls', 0); } catch { } };
const at = (e, i) => e.style.setProperty('--v', i / (K.length - 1));
export const lever = (lv, { h = 0, off = 0 } = {}) => `<div class="lvr${h ? ' h' : ''}${off ? ' off' : ''}" role="slider" aria-label="難度" aria-valuemin="0" aria-valuemax="${K.length - 1}" aria-valuenow="${K.indexOf(lv)}" aria-valuetext="${LV[lv].n}" ${off ? 'aria-disabled="true"' : 'tabindex="0"'} style="--v:${K.indexOf(lv) / (K.length - 1)}">${K.map((k, i) => `<span data-l="${k}" style="--i:${i / (K.length - 1)}">${LV[k].n}</span>`).join('')}<i><b>${LV[lv].n}</b></i></div>`;
// 戰前頁面上的難度：全遊戲同一款油門拉桿
export const lvs = () => `<div class="lvs" role="group" aria-label="難度">${lever(getLevel(), { h: 1 })}</div>`;
// 掛在外層，內容重畫也有效。on(難度) 每換一格叫一次；late 是放手才叫
export function bindLever(root, on, late = 0) {
  let D = null; const set = (e, i) => { const k = K[i]; if (!k) return; const old = +e.getAttribute('aria-valuenow'); e.setAttribute('aria-valuenow', i); e.setAttribute('aria-valuetext', LV[k].n); e.querySelector('i b').textContent = LV[k].n; if (old !== i && !(late && D)) on(k); };
  const frac = q => { const r = D.e.getBoundingClientRect(), h = D.e.classList.contains('h'), p = h ? r.width / 6 : r.height / 6; return Math.min(1, Math.max(0, h ? (q.clientX - r.left - p) / (r.width - p * 2) : (r.bottom - p - q.clientY) / (r.height - p * 2))); };
  const go = q => { const v = frac(q); D.e.style.setProperty('--v', v); set(D.e, Math.round(v * (K.length - 1))); };
  root.addEventListener('pointerdown', q => { const e = q.target.closest('.lvr'); if (!e || e.classList.contains('off') || D) return; q.preventDefault(); e.focus({ preventScroll: true }); D = { e, id: q.pointerId, i0: +e.getAttribute('aria-valuenow') }; e.setPointerCapture(q.pointerId); e.classList.add('drag'); go(q); });
  root.addEventListener('pointermove', q => { if (D?.id === q.pointerId) go(q); });
  const up = q => { if (D?.id !== q.pointerId) return; const { e, i0 } = D, i = +e.getAttribute('aria-valuenow'); D = null; e.classList.remove('drag'); at(e, i); if (late && i !== i0) on(K[i]); };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(n, up);
  root.addEventListener('keydown', q => { const e = q.target.closest?.('.lvr'), d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[q.key]; if (!e || !d || e.classList.contains('off')) return; q.preventDefault(); const i = Math.min(K.length - 1, Math.max(0, +e.getAttribute('aria-valuenow') + d)); at(e, i); set(e, i); });
}
