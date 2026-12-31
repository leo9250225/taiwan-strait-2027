import { svg } from './icons.js';
// 三種戰場共用的暫停畫面：場景留在後面，上方是狀態，下方是一排圓鈕，中間大紅鈕回到戰鬥
const $ = i => document.getElementById(i);
export const knob = (b, on, ic) => { b.setAttribute('aria-pressed', !!on); b.querySelector('small').textContent = on ? '開' : '關'; if (ic) b.querySelector('i').innerHTML = svg(ic); };
export function pausePage(host, o) {
  const B = (id, ic, t, x = '', s = '') => `<button class="pk" id="${id}" ${x}><i>${svg(ic)}</i><b>${t}</b><small>${s}</small></button>`;
  host.setAttribute('role', 'dialog'); host.setAttribute('aria-label', '暫停');
  host.innerHTML = `<header><h2>暫停</h2><p></p></header><dl></dl>${o.keys ? `<div class="pkeys" id="keys2" hidden>${o.keys}</div>` : ''}<p class="psay" ${o.duo ? 'id="duoh"' : ''} role="status"></p><nav>${o.keys ? B(host.id + 'k', 'help', '操作', 'aria-expanded="false"', '說明') : ''}${B(o.duo ? 'mute' : host.id + 's', 'snd', '聲音', 'data-snd')}<button class="pgo" id="${o.go}" data-a="go"><i>${svg('play')}</i><b>繼續</b></button>${o.duo ? B('duo', 'duo', '同框視角') : ''}${B(o.quit, 'exit', o.quitT, 'data-a="quit"')}</nav>`;
  const K = o.keys && $('keys2'), kb = K && $(host.id + 'k'), keys = v => { K.hidden = !v; kb.setAttribute('aria-expanded', v); host.classList.toggle('ks', v); }; if (K) kb.onclick = () => keys(K.hidden);
  return { quit: host.querySelector(`#${o.quit} b`), show(title, L) { if (K) keys(false); host.querySelector('header p').textContent = title; host.querySelector('dl').innerHTML = L.map(([ic, n, x]) => { const bar = ic === 'hp' || ic === 'fuel', p = Math.round(Math.min(1, Math.max(0, x)) * 100); return `<div class="${bar && p < 35 ? 'low' : ''}" style="--p:${bar ? p : 100}">${svg(ic)}<dt>${n}</dt><dd>${bar ? p + '<s>%</s>' : x}</dd></div>`; }).join(''); } };
}
