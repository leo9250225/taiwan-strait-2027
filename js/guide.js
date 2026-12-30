// 進入戰鬥前的步驟提示：一次只告訴玩家下一步按哪裡，那個地方亮黃框
export const pill = (t, n = '') => `<div class="gd" role="status">${n ? `<i>${n}</i>` : ''}<span>${t}</span></div>`;
// 打中或沒打中的大字卡：綠色是打中，灰色是沒打中，3 秒後收起
let cardT; export function card(b, ok, t, sub, dots) { b.innerHTML = `<b>${t}</b>${dots ? `<i>${Array.from({ length: dots[1] }, (_, i) => `<u class="${i < dots[0] ? 'on' : ''}"></u>`).join('')}</i>` : ''}<small>${sub}</small>`; b.className = 'tres on' + (ok ? ' ok' : ''); clearTimeout(cardT); cardT = setTimeout(() => b.className = 'tres', 3000); }
const PICK = '.ho,.okc button,.ldc button,.hc', SAY = { 先選一種方式: '選一種打法', 先選一處: '點一個地方，親自守', 先選跑道: '選跑道怎麼處理', 先選一種: '選先救哪邊', 先選一邊: '選一邊，親自打' };
// 面板裡有「執行任務」就照它能不能按決定第幾步。回傳要寫的字，並把該按的地方標亮
export function steps(p) {
  if (!p) return ''; const F = [...p.querySelectorAll('.fs')], go = p.querySelector('.k.e');
  if (F.length) { const on = F.some(b => b.ariaPressed === 'true' || b.getAttribute('aria-pressed') === 'true'), t = on ? p.querySelectorAll('.fa .btn:not(:disabled)') : F.filter(b => !b.disabled); t.forEach(b => b.classList.add('gl')); return pill(on ? '選怎麼處理' : '點可疑的船', on ? 2 : 1); }
  if (!go) return ''; const B = [...p.querySelectorAll(PICK)].filter(b => !b.disabled), t = go.querySelector('small')?.textContent || '';
  if (go.disabled) { const s = SAY[t]; if (!s) { const k = p.querySelector('.k.s:not(:disabled)'); if (!k) return ''; k.classList.add('gl'); return pill('按「交給參謀」'); } B.forEach(b => b.classList.add('gl')); const a = B.find(b => b.classList.contains('ho') && !b.classList.contains('hold')); a?.classList.add('rk'); return pill(s, 1); }
  go.classList.add('gl'); const pick = B.some(b => b.getAttribute('aria-pressed') === 'true'); if (pick && B.length > 1) p.classList.add('gp'); return pill('按「執行任務」', pick ? 2 : '');
}
