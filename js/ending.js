// 主線結局：打完 72 小時，依照這一場真的發生過的事演三到四個畫面，再出成績。點一下換下一個畫面，也可以整段跳過
import { CITY } from './street-map.js';
import { TAKE } from './cnline.js';
// 這一場的大事：空域輪番交戰不記，只記城市、港口、登陸、決戰、纏鬥
export function recall(w) { const s = w.s, M = s.mem ||= [], Z = Object.values(w.C.zones).map(z => z.n + '：'); for (const l of s.log) if (l.t && !Z.some(z => l.t.startsWith(z)) && !M.some(m => m.t === l.t && s.turn - m.k < 2)) M.push({ t: l.t, w: l.win ? 1 : 0, h: Math.max(0, 72 - s.hours), k: s.turn }); if (M.length > 24) M.splice(0, M.length - 24); }
const clock = h => `第 ${Math.max(0, Math.round(h))} 小時`;
// 好到什麼程度：看戰機損失、失守過幾次、晶片廠或船團的狀況
export function grade(w) {
  const s = w.s, C = w.C, o = s.over, tot = Object.values(C.units).reduce((a, u) => a + (u.sea ? 0 : u.c + (u.join || 0)), 0), lost = s.blueLost / tot, bad = (s.mem || []).filter(m => !m.w).length, hp = C.convoy ? s.cv : C.hog ? s.chip : 100;
  if (!o.win) return ''; return lost > .6 || hp < 45 || s.oki?.hp < 45 || bad > 4 ? '慘勝' : lost < .3 && hp > 75 && bad < 2 ? '完勝' : '險勝';
}
// 每個畫面 [圖, 小字, 一句話, 直式要留下的水平位置]
export function shots(w) {
  const s = w.s, C = w.C, o = s.over, h = 72 - s.hours, M = s.mem || [], g = grade(w), st = CITY[s.city], city = k => TAKE[k]?.n || CITY[k]?.n, lostJ = s.blueLost ? `${s.blueLost} 架戰機沒有回來。` : '出去的戰機，全部都回來了。', L = [];
  if (C.atk) {
    const T = Object.keys(s.tk || {}).find(k => s.tk[k] === 1); if (o.win) L.push(['img/bg_landing.webp', clock(h), '灘頭的火光還沒熄，後續部隊一批一批上岸。', 40], [CITY[T]?.img || 'img/bg_city.webp', clock(h), `先遣部隊占住${city(T) || '車站'}。街上沒有人，每一扇窗都關著。`, 50], ['img/room_cn.webp', clock(h), `${lostJ}螢幕上，聯軍艦隊還在往這裡靠近。`, 50], ['img/bg_penghu.webp', '', '搶下來了。但是守不守得住，才剛開始。', 60]);
    else L.push(['img/dogfight.webp', clock(h), `${o.d}`, 88], ['img/bg_kinma.webp', clock(h), w.atkShips > 0 ? `剩下的 ${w.atkShips} 艘登陸艦掉頭，往福建外海退回去。` : '登陸艦隊一艘都沒有回來。', 60], ['img/room_cn.webp', clock(h), `${lostJ}指揮所裡沒有人說話。`, 50]); return L;
  }
  if (C.convoy) {
    if (o.win) L.push(['img/us_burke.webp', clock(h), s.red.f < 8 ? '福建艦掉頭離開。海面上，只剩我們的船。' : `船團穿過封鎖線，進了花蓮外海。船況剩 ${s.cv}%。`, 42], ['img/us_dog.webp', clock(h), lostJ, 45], s.oki?.hp < 45 ? ['img/nh_run.webp', clock(h), '沖繩的跑道還在冒煙，要好幾個月才修得好。', 50] : ['img/tuo_fire.webp', clock(h), '國軍的軍艦出來接應，一路護著船團進港。', 52], ['img/victory.webp', clock(h), '補給上岸了。岸上的人，一直在揮手。', 70]);
    else L.push(['img/title.webp', clock(h), o.d, 72], ['img/us_burke.webp', clock(h), s.cv > 0 && s.dist > 0 ? `船團停在離花蓮 ${s.dist} 公里的地方，不能再往前。` : '運輸船沉沒的地方，只剩下油光。', 42], ['img/room_us.webp', clock(h), `${lostJ}指揮所裡沒有人說話。`, 62]); return L;
  }
  const fell = M.filter(m => !m.w && /失守|灘頭堡/.test(m.t)).at(-1);
  if (o.win) {
    L.push(s.red.f < 8 ? ['img/dogfight.webp', clock(h), '紅軍機隊損失太重，雷達上的紅點一個一個掉頭。', 60] : ['img/scramble.webp', clock(h), '最後一批敵機掉頭了。跑道上，地勤還在數飛機。', 40]);
    if (s.street === 1 && st) L.push([st.img, clock(h), `${st.n}的槍聲停了。門一扇一扇打開，有人探頭出來看。`, 50]); else if (s.street === 2 && st) L.push([st.img, clock(h), `${st.n}丟過一次。收復的時候，街上已經認不出來。`, 50]); else L.push(['img/bg_city.webp', clock(h), '天亮了。早班的捷運，準時開出第一班車。', 50]);
    if (s.chip < 60) L.push(['img/tk3_fire.webp', clock(h), `竹科受損，晶片產能只剩 ${s.chip}%，要好幾個月才修得好。`, 80]);
    L.push(['img/victory.webp', clock(h), g === '慘勝' ? `聯軍到了。守住了，但${lostJ.replace('。', '')}。` : `聯軍到了。${lostJ}`, 70]); return L;
  }
  L.push(['img/bg_landing.webp', clock(h), fell ? `${fell.t}。之後，防線就再也沒有補回來。` : '夜裡，一波又一波的火光落在海岸上。', 40], ['img/bg_kinma.webp', clock(h), o.d.replace(/。$/, '') + '。', 60], ['img/defeat.webp', clock(h), s.hours > 0 ? `聯軍還要 ${s.hours} 小時才到。就差這麼久。` : '聯軍到的時候，已經太晚了。', 50]); return L;
}
// 墊在底下的和聲：贏是亮的，輸是暗的
function pad(snd, win, sec) {
  const c = snd?.c; if (!c || !snd.on) return () => { }; const g = c.createGain(), f = c.createBiquadFilter(), n = c.currentTime, O = []; f.type = 'lowpass'; f.frequency.value = win ? 1300 : 620; g.gain.setValueAtTime(.0001, n); g.gain.linearRampToValueAtTime(win ? .1 : .12, n + 1.2); f.connect(g).connect(snd.m);
  const P = win ? [[130.8, 196, 329.6, 523.3], [98, 196, 293.7, 493.9], [110, 220, 329.6, 523.3], [87.3, 174.6, 349.2, 523.3], [130.8, 261.6, 392, 659.3]] : [[110, 164.8, 261.6, 329.6], [87.3, 174.6, 261.6, 349.2], [73.4, 146.8, 220, 349.2], [82.4, 164.8, 246.9, 329.6]], st = Math.max(2.4, sec / P.length);
  P.forEach((q, i) => q.forEach((z, k) => { const o = c.createOscillator(), a = c.createGain(), t = n + i * st, e = i === P.length - 1 ? st + 3 : st; o.type = k ? 'triangle' : 'sawtooth'; o.frequency.value = z; o.detune.value = (k % 2 ? 4 : -4); a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(k ? .5 : .28, t + .9); a.gain.setValueAtTime(k ? .5 : .28, t + e - .6); a.gain.linearRampToValueAtTime(.0001, t + e + .5); o.connect(a).connect(f); o.start(t); o.stop(t + e + .6); O.push(o); }));
  return () => { const t = c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(.0001, t, .5); setTimeout(() => O.forEach(o => { try { o.stop(); } catch { } }), 2600); };
}
const SEC = 4.2;
export function playEnding(host, L, { win, snd }, done) {
  for (const q of L) new Image().src = q[0]; const d = document.createElement('div'); d.id = 'edg'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', '結局'); d.innerHTML = '<div class="pic"></div><p aria-live="polite"></p><i></i><button type="button">跳過</button>'; host.append(d); const pic = d.firstChild, p = d.children[1], bar = d.children[2]; let i = -1, tm, over = 0; const off = pad(snd, win, L.length * SEC);
  bar.innerHTML = L.map(() => '<u></u>').join('');
  const end = () => { if (over++) return; clearTimeout(tm); off(); done(); d.classList.add('out'); setTimeout(() => d.remove(), 800); }, next = () => { if (over) return; clearTimeout(tm); if (++i >= L.length) return end(); const [im, t, x, px] = L[i], e = document.createElement('b'); e.style.backgroundImage = `url("${im}")`; e.style.backgroundPosition = `${px ?? 50}% 50%`; e.className = i % 2 ? 'z2' : 'z1'; pic.append(e); while (pic.children.length > 2) pic.firstChild.remove(); p.innerHTML = `${t ? `<small>${t}</small>` : ''}<span>${x}</span>`; p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; [...bar.children].forEach((u, k) => { u.className = k <= i ? 'on' : ''; }); tm = setTimeout(next, SEC * 1000); };
  let t0 = performance.now(); d.onclick = q => { if (q.target.closest('button')) return end(); if (performance.now() - t0 < 600) return; t0 = performance.now(); next(); }; next(); d.querySelector('button').focus({ preventScroll: true }); return end;
}
