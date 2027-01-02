// 戰鬥中「現在該做什麼」：一次只寫一句，並讓該按的按鈕亮黃框。戰機、纏鬥、聯合戰場、戰車共用
import { dkm, toKm, kmText } from './reach.js';
import { WAVE, em } from './guide.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), far = (d, r) => `還差 ${kmText(toKm(d) - toKm(r))}`, side = y => y > 0 ? '左' : '右';
let was = 0, el = null, ob = null, ot = '', st = '', nt = '', nu = 0;
const box = () => el ||= document.body.appendChild(Object.assign(document.createElement('p'), { id: 'now', hidden: true }));
// 按鈕的字直接讀畫面上的，電腦版換成按鍵
const DK = { gun: '按住滑鼠左鍵', fire: '按 F', hard: '按 Q', cm: '按 X', boost: '按住 Shift', sk: '按 E', zoom: '按 V' };
const put = (root, touch) => (k, hold) => { const b = root.querySelector(`[data-a=${k === 'fire' && !root.querySelector('[data-a=fire]') ? 'msl' : k === 'cm' && !root.querySelector('[data-a=cm]') ? 'flare' : k}]`); return { b, s: touch ? `${hold ? '按住' : '按'}「${(b?.querySelector('span')?.textContent || b?.getAttribute('aria-label') || '').trim()}」` : DK[k] }; };
// 畫面上只有這一句：最急的是來襲，再來是剛發生的事（note），最後是下一步
const say = () => { const e = box(), ug = /來襲|發現/.test(st), t = !ug && nt && performance.now() < nu ? nt : st; if (t === ot) return; ot = t; e.innerHTML = t ? `${WAVE}<span>${em(t)}</span>` : ''; e.classList.toggle('ug', ug); e.hidden = !t; };
export const note = (t, s = 3) => { nt = t; nu = t ? s ? performance.now() + Math.min(s, 3.5) * 1000 : Infinity : 0; say(); if (t && s) setTimeout(say, Math.min(s, 3.5) * 1000 + 30); };
// 按鈕上已經寫了用完、裝填中、鎖定中，這一句就不重複，只留要做的事
const cut = t => !blk ? t : blk === '用完了' ? t.replace(/^(飛彈|砲彈|魚雷)用完，(等補充)?/, '') : blk === '裝填中' ? t.replace(/^裝填中.*/, '') : blk === '鎖定中' ? t.replace(/^鎖定中，/, '') : t;
export function show(t, b) { t = cut(t); st = t; say(); b = t ? b || null : null; if (b !== ob) { ob?.classList.remove('nw'); ob = b; b?.classList.add('nw'); } }
export const hide = () => { show('', null); if (fb) block(fb, ''); };
// 發射鍵打不出去的時候：按鈕變灰，原因直接寫在按鈕上。slow 是要等一陣子的，才縮小
let fb = null, blk = ''; export const reason = () => blk;
const block = (b, t, slow) => { if (!b) return; fb = b; blk = t; let e = b.querySelector('.wy'); if (!e) b.append(e = Object.assign(document.createElement('strong'), { className: 'wy' })); if (e.textContent !== t) e.textContent = t; b.classList.toggle('blk', !!t); b.classList.toggle('slow', !!t && !!slow); };
const km = dkm;
// d 目標距離、rng 射程、lock 0~1 或 -1、ammo、cd、sol 不用鎖定（主砲）
const gate = (b, { d, rng, lock = -1, ammo, cd, sol, no, re }) => no ? block(b, no, 1) : ammo < 1 ? block(b, '用完了', 1) : cd > .05 && (!sol || re) ? block(b, re ? '補彈中' : '裝填中') : sol || lock >= 1 ? block(b, '') : d === undefined ? block(b, '沒有目標', 1) : d > rng ? block(b, `太遠 ${km(d)}`, 1) : block(b, lock > 0 ? '鎖定中' : '沒對準');
// 其他武器按鈕：現在按了沒用就變暗縮小（off），有原因就寫在旁邊
export const dim = (b, off, t = '') => { if (!b) return; let e = b.querySelector('.wy'); if (!e) b.append(e = Object.assign(document.createElement('strong'), { className: 'wy' })); if (!off) t = ''; if (e.textContent !== t) e.textContent = t; b.classList.toggle('blk', !!off); b.classList.toggle('slow', !!off); };
export const none = b => { show('', null); block(b, '沒有目標', 1); };
// 按下去沒發射：按鈕抖一下
export const nope = () => { if (!fb || !blk) return; fb.classList.remove('nope'); void fb.offsetWidth; fb.classList.add('nope'); };
// 戰機：s = { inc 來襲, md 飛彈距離, cw 剛放完熱焰還剩幾秒, lk 正被敵機鎖定, cm 熱焰彈數, tg 目標 { d, yaw, pitch }, lock 0~1 或 -1 沒鎖到, ammo, cd, rng 飛彈射程, grng 機砲距離, aim 機砲有沒有對準, snap 正在自動轉向, hard 能不能自動轉 }
export function jet(s, root, touch) {
  gate(put(root, touch)('fire').b, { no: s.no, d: s.tg?.d, rng: s.rng, lock: s.lock, ammo: s.ammo, cd: s.cd });
  const k = put(root, touch), go = (t, b) => show(t, b?.b); if (s.inc) { const c = k('cm'), m = s.md ? ` ${Math.max(10, Math.round(s.md / 10) * 10)} 公尺` : ''; c.b?.style.setProperty('--q', Math.min(1, (s.md || 0) / 1800).toFixed(2)); was = 1; if (s.wait && s.cw <= 0 && s.cm > 0 && s.md > s.wait) return go(`飛彈來襲${m}，靠近再放熱焰`); return s.cw > 0 ? go('來襲，熱焰已放出，往旁邊轉') : s.cm > 0 ? go(`飛彈來襲${m}，${c.s}`, c) : s.sk && k('sk').b ? go(`飛彈來襲${m}，${k('sk').s}`, k('sk')) : go(`飛彈來襲${m}，熱焰用完，往旁邊轉`); }
  if (was) { was = 0; if (s.cw > 0) note('躲開飛彈了', 1.2); }
  const T = s.tg; if (!T) return hide(); const a = Math.abs(T.yaw), f = k('fire'), g = k('gun', 1), h = k('hard');
  if (s.aim && T.d < s.grng) return go(`打得到，${g.s}`, g);
  if (s.lock >= 1) return s.ammo < 1 ? T.d < s.grng ? go('機砲對準敵機') : go(`飛彈用完，機砲${far(T.d, s.grng)}`, k('boost')) : s.cd > 0 ? go('裝填中') : go(`打得到，${f.s}`, f);
  if (s.snap) return go('正在轉向敵機'); if (s.lock >= 0) return go('鎖定中，讓敵機留在畫面中間');
  if (a > .6 && s.lk) return go(s.hard ? `被敵機鎖定，${h.s}甩開` : `被敵機鎖定，往${side(T.yaw)}轉`, s.hard ? h : null);
  if (a > 1.2 && s.alt) { const v = k('zoom'); if (v.b) return go(`前面有別架，${v.s}`, v); }
  if (a > .6) return s.hard ? go(`敵機在${a > 2.2 ? '後面' : side(T.yaw) + '邊'}，${h.s}`, h) : go(`敵機在${side(T.yaw)}${a > 1.9 ? '後方' : '邊'}，往${side(T.yaw)}轉`);
  if (T.d > s.rng) { const b = k('boost'); return go(`太遠，${far(T.d, s.rng)}，${b.s}`, b); } return go(a > .12 ? `往${side(T.yaw)}一點，對準敵機` : T.pitch > .1 ? '往上一點，對準敵機' : T.pitch < -.1 ? '往下一點，對準敵機' : '讓敵機留在畫面中間');
}
// 地面：s = { type, sol 砲口對準的目標距離, cd, ammo, lock, near { d, yaw, pitch, n }, rng, main 有沒有主砲 }
export function land(s, root, touch) {
  const k = put(root, touch), go = (t, b) => show(t, b?.b), N = s.near, f = k('fire'), g = k('gun', 1); if (f.b && !f.b.hidden) gate(f.b, { no: s.veil, d: N?.d, rng: s.rng, lock: s.lock, ammo: s.ammo, cd: s.cd, re: s.re, sol: s.type === 'tank' }); if (s.inc && s.cm > 0) { const c = k('cm'); return go(`飛彈來襲，${c.s}`, c); }
  if (s.type === 'sam' || s.type === 'loiter') { if (s.lock >= 1) return s.type === 'loiter' ? go(`對準了，${f.s}俯衝`, f) : s.ammo < 1 ? s.gun && N && N.d < s.gun ? go(`飛彈用完，${g.s}`, g) : go('飛彈用完，等補充') : s.cd > 0 ? go('裝填中') : go(`打得到，${f.s}`, f); if (s.lock > 0) return go('鎖定中，不要移開'); }
  else if (s.sol) return !s.main ? go(`打得到，${g.s}`, g) : s.ammo < 1 ? go(`砲彈用完，${g.s}`, g) : s.re ? go(`補彈中 ${Math.ceil(s.cd)} 秒，${g.s}`, g) : go(`打得到，${f.s}`, f);
  if (s.no && N && N.d <= s.rng) return go('被土坡擋住，換個位置');
  if (!N) return hide(); const y = N.yaw, tank = s.type === 'tank' || s.type === 'ifv'; if (N.d > s.rng) return go(tank ? `太遠，${far(N.d, s.rng)}，往前開` : s.type === 'loiter' ? `太遠，${far(N.d, s.rng)}` : `太遠，${far(N.d, s.rng)}，等它飛近`);
  if (Math.abs(y) > (tank ? .025 : .05)) return s.auto ? go(`正在${s.slew ? '轉向' : '對準'}${N.n}`) : go(`${N.n}在${side(y)}邊，${tank && touch ? '手指往' + side(y) + '滑' : '往' + side(y) + '轉'}`); if (s.auto) return go(`正在對準${N.n}`); return go(N.pitch > .025 ? `往上${tank && touch ? '滑' : ''}一點` : N.pitch < -.025 ? `往下${tank && touch ? '滑' : ''}一點` : `對準${N.n}`);
}
// 軍艦：s = { inc, cm, lock, ammo, cd, gun 艦砲對準而且打得到, near { d, yaw, n } }
export function ship(s, root, touch) {
  const k = put(root, touch), go = (t, b) => show(t, b?.b), N = s.near, f = k('fire'), g = k('gun', 1); gate(f.b, { d: N?.d, rng: 3200, lock: s.lock, ammo: s.ammo, cd: s.cd }); if (s.inc && s.cm > 0) { const c = k('cm'); return go(`飛彈來襲，${c.s}`, c); }
  if (s.lock >= 1 && s.ammo > 0 && s.cd <= 0) return go(`打得到，${f.s}`, f); if (s.gun) return go(`打得到，${g.s}`, g); if (s.lock >= 1) return go(s.ammo < 1 ? '飛彈用完，靠近用艦砲' : '裝填中'); if (s.lock > 0) return go('鎖定中，不要移開');
  if (!N) return hide(); if (s.auto) return go(`${N.n}在${side(N.yaw)}邊，正在轉過去`); if (Math.abs(N.yaw) > .12) return go(`${N.n}在${side(N.yaw)}邊，${touch ? '手指往' + side(N.yaw) + '滑' : '往' + side(N.yaw) + '轉'}`); if (N.pitch < -.2) return go(touch ? '手指往下滑一點' : '往下一點'); return N.d > 3200 ? go(`${N.n}${far(N.d, 3200)}，往前開`) : go(`對準${N.n}`);
}
// 潛艦：s = { seen 被發現, dive 深潛中, cm, inc 魚雷或反潛飛彈來襲, lock, ammo, cd, near { d, yaw, n } }
export function sub(s, root, touch) {
  const k = put(root, touch), go = (t, b) => show(t, b?.b), N = s.near, f = k('fire'), c = k('cm'); gate(f.b, { d: N?.d, rng: 2400, lock: s.lock, ammo: s.ammo, cd: s.cd, no: s.dive ? '深潛中' : '' }); if (s.dive) return go('深潛中，換個位置再上來'); if ((s.inc || s.seen) && s.cm > 0 && !s.cc) return go(s.inc ? `敵彈來襲，${c.s}` : `被發現了，${c.s}`, c);
  if (s.run < 6000) return go(`魚雷追擊中，還有 ${Math.round(s.run / 10) * 10} 公尺`);
  if (s.lock >= 1) return s.ammo < 1 ? go('魚雷用完，等補充') : s.cd > 0 ? go(`裝填中 ${Math.ceil(s.cd)} 秒`) : go(`打得到，${f.s}`, f); if (s.lock > 0) return go('鎖定中，不要移開');
  if (!N) return hide(); if (s.auto) return go(`${N.n}在${side(N.yaw)}邊，正在轉過去`); if (Math.abs(N.yaw) > .12) return go(`${N.n}在${side(N.yaw)}邊，${touch ? '手指往' + side(N.yaw) + '滑' : '往' + side(N.yaw) + '轉'}`); if (N.pitch < -.2) return go(touch ? '手指往下滑一點' : '往下一點'); return N.d > 2400 ? go(`${N.n}${far(N.d, 2400)}，往前開`) : go(`對準${N.n}`);
}
export { wrap };
