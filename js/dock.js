// 畫面最下方的兩顆圓鈕：交給參謀（外圈是勝算）、執行任務。部署、交戰、登陸戰共用
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H4zM17 14h3v5h-3zM19 19c0 2-3 3-6 3"/></svg>';
// staff、run：{ a 動作, t 小字, on 可不可以按, p 勝算, id }
export function dock(staff, run) {
  const p = staff.p; return `<div class="dk"><button class="k s" data-a="${staff.a}" ${staff.on === 0 ? 'disabled' : ''}><span class="f" style="--p:${p ?? 100}"><i></i>${ICON}</span><b>交給參謀</b><small>${p === undefined ? staff.t : `勝算 ${p > 98 ? '98%+' : p + '%'}`}</small></button><button class="k e" ${run.id ? `id="${run.id}"` : ''} data-a="${run.a}" ${run.on === 0 ? 'disabled' : ''}><span class="f"><i></i><b>執行<br>任務</b></span><small>${run.t}</small></button></div>`;
}
// 按下：從手指位置亮起紅光或藍光，並有按鍵聲。畫面會馬上重畫，所以光另外放一層
export function bindDock(root, snd) {
  const fx = (k, x, y) => {
    const f = k.querySelector('.f'), pl = !f.offsetWidth, r = (pl ? k : f).getBoundingClientRect(), e = document.createElement('i'), red = k.classList.contains('e'); e.className = `kfl${red ? ' r' : ''}`; e.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;--x:${(x ?? r.left + r.width / 2) - r.left}px;--y:${(y ?? r.top + r.height / 2) - r.top}px`; if (pl) e.style.borderRadius = '24px'; document.body.append(e); setTimeout(() => e.remove(), 620);
    if (red) { snd.noise(.05, 2600, 300, .8); snd.tone(88, .26, .5, 'sine'); setTimeout(() => snd.tone(440, .12, .07, 'sawtooth'), 70); setTimeout(() => snd.tone(880, .22, .06, 'sawtooth'), 160); } else { snd.noise(.03, 3000, 900, .25); snd.tone(1180, .07, .1, 'sine'); setTimeout(() => snd.tone(1560, .09, .1, 'sine'), 110); }
  };
  root.addEventListener('pointerdown', e => { const k = e.target.closest('.k'); if (k && !k.disabled) fx(k, e.clientX, e.clientY); }); root.addEventListener('click', e => { const k = e.target.closest('.k'); if (k && !e.detail && e.isTrusted) fx(k); });
}
