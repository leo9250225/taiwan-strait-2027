// 邀請卡片：遊戲名稱、玩法、房號。傳出去是一張可以點的卡片，點了就進房；另外可以傳一張不帶網址的圖卡（掃 QR 進房）
import { qr } from './qr.js';
import { BATTLE } from './rules.js';
// 玩法代號要跟 server/card.js 一樣
const KEY = { any: 'g', main: 'm', air: 'a', land: 'l', sea: 's', ship: 'h', tank: 't', street: 'r', all: 'j', tri: 'w' }, HOST = location.hostname === 'localhost' ? 'http://localhost:8787' : 'https://strait72.9taiwan.com', SITE = 'https://strait.9taiwan.com/';
const nameOf = k => k === 'any' ? '找你一起打' : k === 'main' ? '主線' : BATTLE[k].n, touch = matchMedia('(pointer:coarse)').matches;
export const linkOf = (room, k) => `${HOST}/j/${room}/${KEY[k] || 'g'}`;
// 圖卡：上面是玩法的圖，下面是房號和 QR 碼
async function draw(c, room, k) {
  const g = c.getContext('2d'), W = c.width = 1080, H = c.height = 1120, T = 640, F = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif'; g.fillStyle = '#07131c'; g.fillRect(0, 0, W, H);
  const im = new Image(); im.src = `img/og/${k}.jpg`; try { await Promise.all([im.decode(), document.fonts.load('700 200px "Barlow Condensed"', '0')]); const s = Math.max(W / im.width, T / im.height), w = im.width * s, h = im.height * s; g.save(); g.beginPath(); g.rect(0, 0, W, T); g.clip(); g.drawImage(im, 0, (T - h) / 2, w, h); g.restore(); } catch { }
  g.textBaseline = 'alphabetic'; g.fillStyle = '#cfe0ea'; g.font = `600 50px ${F}`; g.fillText('房號', 64, T + 100); g.fillStyle = '#ffd84d'; let z0 = 216; const fo = () => `700 ${z0}px "Barlow Condensed","Arial Narrow",${F}`; g.font = fo(); while (g.measureText(room).width > 520) { z0 -= 6; g.font = fo(); } g.fillText(room, 60, T + 290); g.fillStyle = '#fff'; g.font = `600 46px ${F}`; g.fillText('掃一下就進房', 64, T + 396);
  const M = qr(linkOf(room, k)), z = 11, q = 3, S = (29 + q * 2) * z, x = W - S - 56, y = T + 48; g.fillStyle = '#fff'; g.fillRect(x, y, S, S); g.fillStyle = '#07131c'; M.forEach((r, i) => r.forEach((v, j) => v && g.fillRect(x + (j + q) * z, y + (i + q) * z, z, z)));
}
// host：插在誰後面。回傳關閉用的函式
export function invite(host, room, k, snd) {
  document.getElementById('inv')?.remove(); const e = document.createElement('div'), url = linkOf(room, k), n = nameOf(k), share = touch && !!navigator.share; e.id = 'inv'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', '邀請朋友'); let file = null;
  e.innerHTML = `<div><header><h2>邀請朋友</h2><button data-i="x">關閉</button></header><canvas role="img" aria-label="邀請卡片：JH海峽72小時，${n}，房號 ${room}"></canvas><div class="ivb"><button class="go" data-i="card">${share ? '傳卡片給朋友' : '複製卡片'}<small>朋友點一下就進房</small></button><button data-i="pic">${share ? '傳圖卡' : '複製圖卡'}<small>沒有網址，掃 QR 碼進房</small></button><p role="status"></p></div></div>`;
  host.after(e); const say = t => { e.querySelector('p').textContent = t; }, c = e.querySelector('canvas'), off = () => e.remove(); draw(c, room, k).then(() => c.toBlob(b => { file = b; }, 'image/png'));
  const html = `<a href="${url}"><img src="${SITE}img/og/${k}.jpg" width="480" alt=""><br><b>JH海峽72小時：${n}</b><br>房號 ${room}，點一下就進房</a>`;
  e.onclick = async q => {
    const b = q.target.closest('[data-i]')?.dataset.i; if (b === 'x' || q.target === e) { snd?.tone(620, .05, .05); return off(); } if (!b) return; snd?.tone(620, .05, .05);
    try {
      if (b === 'card') { if (share) return await navigator.share({ url }); if (window.ClipboardItem && navigator.clipboard.write) await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([url], { type: 'text/plain' }) })]); else await navigator.clipboard.writeText(url); return say('已複製，貼到聊天室就會變成卡片'); }
      if (!file) return say('圖卡還在準備，再按一次'); const f = new File([file], `房號${room}.png`, { type: 'image/png' }); if (share && navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }); await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })]); say('已複製圖卡，貼到聊天室');
    } catch (x) { if (x?.name !== 'AbortError') say(`把房號 ${room} 告訴朋友`); }
  }; e.querySelector('.go').focus({ preventScroll: true }); return off;
}
