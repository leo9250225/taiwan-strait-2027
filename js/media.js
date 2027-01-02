import { live } from './live.js';
// 指揮中心用到的圖片與影片。影片路徑留空就用圖片；影片讀不到也會退回圖片
export const MEDIA = { map: 'img/map_tw.webp', mapv: '', room: 'img/room_tw.webp', roomv: '', entrance: 'img/entrance.webp', gate: 'video/gate_tw', gate0: 'img/gate_tw.webp', scramble: 'img/scramble.webp', win: 'img/victory.webp', lose: 'img/defeat.webp', sam: 'img/tk3_fire.webp', ship: 'img/tuo_fire.webp', dog: 'img/dogfight.webp', land: 'img/bg_landing.webp' };
// 美國線換掉的畫面
export const MEDIA_US = { ...MEDIA, room: 'img/room_us.webp', entrance: 'img/gate_us.webp', gate: 'video/gate_us', gate0: 'img/gate_us.webp', scramble: 'img/title.webp', lose: 'img/room_us.webp', sam: 'img/us_burke.webp', ship: 'img/us_burke.webp', dog: 'img/us_dog.webp', sub: 'img/us_burke.webp', clash: 'img/title.webp' };
// 紅軍線：入場影片 10 秒，最後一格就是指揮所的底圖
export const MEDIA_CN = { ...MEDIA, room: 'img/room_cn.webp', entrance: 'img/gate_cn.webp', gate: 'video/gate_cn', gate0: 'img/gate_cn.webp', scramble: 'img/dogfight.webp', win: 'img/bg_landing.webp', lose: 'img/room_cn.webp', sam: 'img/sp_cnbeach.webp', ship: 'img/u_s055.webp' };
// 在 el 裡放一段循環影片，圖片當墊底
// 直式螢幕會裁掉左右，這裡指定要留下的水平位置
const POS = { 'img/victory.webp': '70%', 'img/tk3_fire.webp': '80%', 'img/tuo_fire.webp': '52%', 'img/scramble.webp': '40%', 'img/title.webp': '72%', 'img/room_us.webp': '62%' }, at = (el, u) => { el.style.backgroundPosition = `${POS[u] || '50%'} 50%`; };
export function backdrop(el, img, vid) { if (img) { el.style.backgroundImage = `url("${img}")`; at(el, img); live(el, img, parseInt(POS[img] || '50') / 100); } if (!vid || el.querySelector('video')) return; const q = document.createElement('video'); Object.assign(q, { muted: true, loop: true, playsInline: true, autoplay: true, src: vid }); q.onerror = () => q.remove(); el.prepend(q); q.play?.().catch(() => { }); }
// 進入指揮所的影片（自帶人聲與音效）：先抓下來，按「開始」就能馬上播；抓不到就直接連網址
const got = {}, ext = () => document.createElement('video').canPlayType('video/mp4; codecs="avc1.640028, mp4a.40.2"') ? '.mp4' : '.webm';
export async function preload(k) { if (!k || got[k]) return; got[k] = k + ext(); try { const r = await fetch(got[k]); if (r.ok) got[k] = URL.createObjectURL(await r.blob()); } catch { } }
// 播得出來就用影片；瀏覽器不准出聲就靜音播，1.8 秒內播不出來就叫 fail 改用動態圖片
function gate(d, k, end, fail) {
  const q = document.createElement('video'); let ok = 0, no = 0; const bad = () => { if (ok || no++) return; q.remove(); fail(); }, url = k + ext();
  Object.assign(q, { playsInline: true, preload: 'auto', muted: !cut.on?.(), src: got[k] || url, onended: end }); q.onplaying = () => { ok = 1; q.classList.add('on'); }; q.onerror = () => { if (q.src.startsWith('blob:')) { got[k] = q.src = url; go(); } else ok ? end() : bad(); };
  const go = () => q.play().catch(e => { if (e.name !== 'NotAllowedError') return; if (q.muted) return bad(); q.muted = true; q.play().catch(bad); }); d.append(q); go(); setTimeout(bad, 1800); /* 影片卡住也不會一直等：照影片長度多給 2 秒 */ setTimeout(() => { const f = () => ok && end(), n = (q.duration || 0) * 1e3 + 2000 - 7500; n > 0 ? setTimeout(f, n) : f(); }, 7500);
  // 播到一半停住超過 1.2 秒就直接進指揮所，不讓人乾等
  let at = -1, n = 0; const w = setInterval(() => { if (!q.isConnected || q.ended) return clearInterval(w); if (!ok) return; if (q.currentTime - at > .1) { at = q.currentTime; n = 0; } else if (++n >= 3) { clearInterval(w); end(); } }, 400); return q;
}
// 播一次就結束的過場；沒有畫面、讀取失敗或點一下就直接往下走。then 先把下一個場景準備好，過場再淡出，中間不會黑畫面
export function cut(host, src, then, cap, step) {
  if (!src) return then(); const still = /\.(webp|jpe?g|png)$/.test(src), K = src && [MEDIA, MEDIA_US, MEDIA_CN].find(m => m.entrance === src), walk = !!K, vid = walk && K.gate, d = document.createElement('div'); let ok = 0; d.className = 'cut' + (walk ? ' walk' : '') + (vid ? ' v' : '');
  const end = () => { if (ok++) return; then(); setTimeout(() => { const v = d.querySelector('video'); if (vid && v) { const a = v.volume, t0 = Date.now(), i = setInterval(() => { const k = 1 - (Date.now() - t0) / 650; try { v.volume = Math.max(0, a * k); } catch { } if (k <= 0) { clearInterval(i); v.pause(); } }, 50); } if (!walk || vid) d.classList.add('out'); setTimeout(() => d.remove(), 750); }, walk ? 0 : 160); }; d.onclick = end;
  if (vid) { d.style.backgroundImage = `url("${K.gate0}")`; host.append(d); gate(d, vid, end, () => { if (ok) return; d.classList.remove('v'); d.style.backgroundImage = `url("${src}")`; live(d, src); setTimeout(end, 2600); }); return; }
  if (still) { d.style.backgroundImage = `url("${src}")`; at(d, src); setTimeout(end, walk ? 2600 : 1100); } else { const q = document.createElement('video'); Object.assign(q, { muted: true, playsInline: true, autoplay: true, src, onended: end, onerror: end }); d.append(q); q.play?.().catch(end); }
  if (cap) { const p = document.createElement('p'); p.textContent = cap; if (step) { const s = document.createElement('small'); s.textContent = step; p.prepend(s); } d.append(p); } host.append(d); if (still) live(d, src);
}
// 進戰場只顯示載入：畫面一出來就開始準備，戰場畫好第一格就收掉，不多停
export function loading(host, then, cap, step) {
  const d = document.createElement('div'), p = document.createElement('p'), fr = f => requestAnimationFrame(() => requestAnimationFrame(f)); d.className = 'cut ld'; d.setAttribute('role', 'status'); p.textContent = cap || '';
  if (step) { const s = document.createElement('small'); s.textContent = step; p.prepend(s); } const b = document.createElement('i'), t = document.createElement('span'); t.textContent = '載入中'; p.append(b, t); if (turnable()) { const u = document.createElement('em'); u.textContent = '轉橫式視野更大'; p.append(u); } d.append(p); host.append(d);
  fr(() => { try { then(); } finally { fr(() => { d.classList.add('off'); setTimeout(() => d.remove(), 220); }); } });
}
// 直式拿手機時，進戰鬥提示可以轉橫式；直式照樣能玩
export const turnable = () => matchMedia('(pointer:coarse) and (orientation:portrait) and (max-width:600px)').matches;
export function turnTip(on) { let e = document.getElementById('turn'); if (!on || !turnable()) { if (e) e.hidden = true; return; } if (!e) { e = document.createElement('p'); e.id = 'turn'; e.innerHTML = '<i></i>轉橫式視野更大'; document.body.append(e); addEventListener('resize', () => turnable() || (e.hidden = true)); } e.hidden = false; clearTimeout(e.t); e.t = setTimeout(() => e.hidden = true, 3500); }
