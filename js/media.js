import { live } from './live.js';
// 指揮中心用到的圖片與影片。影片路徑留空就用圖片；影片讀不到也會退回圖片
export const MEDIA = { map: 'img/map_tw.webp', mapv: '', room: 'img/room_tw.webp', roomv: '', entrance: 'img/entrance.webp', scramble: 'img/scramble.webp', win: 'img/victory.webp', lose: 'img/defeat.webp', sam: 'img/tk3_fire.webp', ship: 'img/tuo_fire.webp', dog: 'img/dogfight.webp', land: 'img/bg_landing.webp' };
// 美國線換掉的畫面
export const MEDIA_US = { ...MEDIA, room: 'img/room_us.webp', entrance: '', scramble: 'img/title.webp', lose: 'img/room_us.webp', sam: 'img/us_burke.webp', ship: 'img/us_burke.webp', dog: 'img/us_dog.webp', sub: 'img/us_burke.webp', clash: 'img/title.webp' };
// 在 el 裡放一段循環影片，圖片當墊底
// 直式螢幕會裁掉左右，這裡指定要留下的水平位置
const POS = { 'img/victory.webp': '70%', 'img/tk3_fire.webp': '80%', 'img/tuo_fire.webp': '52%', 'img/scramble.webp': '40%', 'img/title.webp': '72%', 'img/room_us.webp': '62%' }, at = (el, u) => { el.style.backgroundPosition = `${POS[u] || '50%'} 50%`; };
export function backdrop(el, img, vid) { if (img) { el.style.backgroundImage = `url("${img}")`; at(el, img); live(el, img, parseInt(POS[img] || '50') / 100); } if (!vid || el.querySelector('video')) return; const q = document.createElement('video'); Object.assign(q, { muted: true, loop: true, playsInline: true, autoplay: true, src: vid }); q.onerror = () => q.remove(); el.prepend(q); q.play?.().catch(() => { }); }
// 播一次就結束的過場；沒有畫面、讀取失敗或點一下就直接往下走。then 先把下一個場景準備好，過場再淡出，中間不會黑畫面
export function cut(host, src, then, cap, step) {
  if (!src) return then(); const still = /\.(webp|jpe?g|png)$/.test(src), walk = src === MEDIA.entrance && !!src, d = document.createElement('div'); let ok = 0; d.className = 'cut' + (walk ? ' walk' : '');
  const end = () => { if (ok++) return; then(); setTimeout(() => { if (!walk) d.classList.add('out'); setTimeout(() => d.remove(), 750); }, walk ? 0 : 160); }; d.onclick = end;
  if (still) { d.style.backgroundImage = `url("${src}")`; at(d, src); setTimeout(end, walk ? 2600 : 1900); } else { const q = document.createElement('video'); Object.assign(q, { muted: true, playsInline: true, autoplay: true, src, onended: end, onerror: end }); d.append(q); q.play?.().catch(end); }
  if (cap) { const p = document.createElement('p'); p.textContent = cap; if (step) { const s = document.createElement('small'); s.textContent = step; p.prepend(s); } d.append(p); } host.append(d); if (still) live(d, src);
}
