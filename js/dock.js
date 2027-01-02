// 底部視窗共用的零件，全站順序都一樣：對陣、參謀一句話、橫排圖卡、難度桿、紅色主按鈕、小按鈕
import { foe, atk } from './side.js';
// 對陣：左邊我軍、右邊對手（紅軍，或選紅軍玩時的台軍、美軍、日軍），各是 [名稱, 數量, 單位, 一行小字]。呼叫的時候先寫敵軍、再寫我軍，畫出來一律我軍在前
const NAMED = /^(我|紅軍|台軍|美軍|日軍|聯軍|台灣)/, nmFoe = n => n.replace(/^敵(機|軍|兵|艦)?/, (_, k) => foe() + ({ 機: '戰機', 艦: '軍艦' }[k] || ''));
const half = ([n, c, u, t = ''], k) => `<div class="${k}"><span>${(k === 'us' ? /^我/ : NAMED).test(k === 'us' ? n : nmFoe(n)) ? '' : `<q>${k === 'us' ? '我軍' : foe()}</q>`}${k === 'us' ? n : nmFoe(n)}</span><p><strong>${c}</strong><em>${u}</em></p>${t ? `<small>${/　/.test(t) ? t.split('　').map(x => `<s>${x}</s>`).join('　') : t}</small>` : ''}</div>`;
export const versus = (foe, us) => `<div class="vsb">${half(us, 'us')}<i>對</i>${half(foe, 'fo')}</div>`;
// 巷戰的對陣：打倒幾人守住、倒幾人失守
export const menVs = (n, go, m, lim, t = '') => versus(['敵軍', n, '人', t || atk(`打倒 <u class="g">${go}</u> 人守住`)], ['我軍', m, '人', atk(`倒 <u>${lim}</u> 人失守`)]);
// 分段選一個。L：[屬性, 字, 選中, 不能選]
export const seg = (L, c = '') => `<div class="sgm ${c}" role="group">${L.map(([a, t, on, no]) => `<button ${a} aria-pressed="${!!on}"${no ? ' disabled' : ''}>${t}</button>`).join('')}</div>`;
// 橫排圖卡，左右滑。q：{ a 動作, v 值, im 圖, n 名稱, d 一行說明, on 選中, no 不能選, rec 建議, me 你在這裡, at 自訂屬性 }
const fit = s => /\/[ujs]_/.test(s) ? ' ct' : '';
export const cards = (L, c = '') => `<div class="wcr n${Math.min(L.length, 4)} ${c}">${L.map(q => `<button class="wcd${q.no ? ' no' : ''}" ${q.at || `data-a="${q.a}" data-v="${q.v}"`} ${q.no ? 'disabled' : ''} aria-pressed="${!!q.on}">${q.im ? `<img src="${q.im}" alt="" class="${fit(q.im)}" draggable="false">` : ''}${q.rec ? '<i class="rc">建議</i>' : ''}${q.me ? `<i class="yu">${q.me}</i>` : ''}<span><b>${q.n}</b><small>${q.d}</small></span></button>`).join('')}</div>`;
// staff、run：{ a 動作, v 值, t 字, on 可不可以按, p 勝算, id }。more：第二排的其他小按鈕
export function dock(staff, run, more = '') {
  const p = staff.p; return `<div class="dkb"><button class="k e" ${run.id ? `id="${run.id}"` : ''} data-a="${run.a}" ${run.v ? `data-v="${run.v}"` : ''} ${run.on === 0 ? 'disabled' : ''}><small>${run.t}</small></button><button class="k s" data-a="${staff.a}" ${staff.on === 0 ? 'disabled' : ''}><b>${p === undefined ? staff.t : '交給參謀'}</b>${p === undefined ? '' : `<small>勝算 ${p > 98 ? '98%+' : p + '%'}</small>`}</button>${more}</div>`;
}
// 第二排的小按鈕。t 後面可以接一行小字
export const k2 = (a, t, s = '', no = 0) => `<button class="k2" data-a="${a}" ${no ? 'disabled' : ''}><b>${t}</b>${s ? `<small>${s}</small>` : ''}</button>`;
// 按下：從手指位置亮起紅光或藍光，並有按鍵聲。畫面會馬上重畫，所以光另外放一層
export function bindDock(root, snd) {
  const fx = (k, x, y) => {
    const r = k.getBoundingClientRect(), e = document.createElement('i'), red = k.classList.contains('e'); e.className = `kfl${red ? ' r' : ''}`; e.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;--x:${(x ?? r.left + r.width / 2) - r.left}px;--y:${(y ?? r.top + r.height / 2) - r.top}px`; e.style.borderRadius = '27px'; document.body.append(e); setTimeout(() => e.remove(), 620);
    if (red) { snd.noise(.05, 2600, 300, .8); snd.tone(88, .26, .5, 'sine'); setTimeout(() => snd.tone(440, .12, .07, 'sawtooth'), 70); setTimeout(() => snd.tone(880, .22, .06, 'sawtooth'), 160); } else { snd.noise(.03, 3000, 900, .25); snd.tone(1180, .07, .1, 'sine'); setTimeout(() => snd.tone(1560, .09, .1, 'sine'), 110); }
  };
  root.addEventListener('pointerdown', e => { const k = e.target.closest('.k'); if (k && !k.disabled) fx(k, e.clientX, e.clientY); }); root.addEventListener('click', e => { const k = e.target.closest('.k'); if (k && !e.detail && e.isTrusted) fx(k); });
}
