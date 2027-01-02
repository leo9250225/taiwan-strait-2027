// 敵我標籤：顏色代表陣營（藍軍藍、紅軍紅），國碼與小國旗代表國家。飛行關卡與聯合戰場共用
import { SKILL } from './skills.js';
import { dkm } from './reach.js';
export const COUNTRY = { TW: ['台灣', 'BLUE'], US: ['美國', 'BLUE'], JP: ['日本', 'BLUE'], AU: ['澳洲', 'BLUE'], UK: ['英國', 'BLUE'], PH: ['菲律賓', 'BLUE'], KR: ['南韓', 'BLUE'], IN: ['印度', 'BLUE'], EU: ['歐盟', 'BLUE'], CN: ['中國', 'RED'], RU: ['俄羅斯', 'RED'], KP: ['北韓', 'RED'], PK: ['巴基斯坦', 'RED'] };
export const TINT = { BLUE: '#6cc0ff', RED: '#ff6a55', DEAD: '#aeb6bb' };
const CODE = Object.fromEntries(Object.entries(COUNTRY).map(([k, v]) => [v[0], k])), MODEL = { 殲: 'J-', 轟: 'H-' }, KIND = { f: 'jet', h: 'heli', b: 'heavy', s: 'ship', c: 'ship', g: 'site', m: 'missile', u: 'uav' };
const BRANCH = { TW: { air: 'ROCAF', sea: 'ROCN', land: 'ROCA' }, US: { air: 'USN', sea: 'USN', land: 'USA' }, JP: { air: 'JASDF', sea: 'JMSDF', land: 'JGSDF' }, CN: { air: 'PLAAF', sea: 'PLAN', land: 'PLA' } };
export const modelOf = n => n.replace(/^殲-/, 'J-').replace(/^轟-/, 'H-').replace(/^長劍-/, 'CJ-').replace(/^空警-/, 'KJ-').replace(/^(伯克級|摩耶級|沱江級)「(.+)」/, '$2').replace(/ (預警機|型驅逐艦)$/, (_, t) => t === '預警機' ? '' : '型');
// 飛行關卡的敵機補上統一欄位
export function ident(e) { if (e.country) return e; const c = CODE[e.nat || e.U?.nat] || 'CN', d = 'sc'.includes(e.k) ? 'sea' : e.k === 'g' ? 'land' : 'air'; e.country = c; e.faction = COUNTRY[c][1]; e.branch = BRANCH[c]?.[d] || c; e.model = modelOf(e.n); e.st = e.U?.stl ? 1 : 0; e.type = KIND[e.k] || 'jet'; if (!('maxHp' in e)) Object.defineProperty(e, 'maxHp', { get() { return this.max; }, configurable: true }); return e; }

/* 小國旗：18×12，只畫得出來就好的簡化圖樣 */
const F = {}, W = 18, H = 12;
const st = (g, x, y, r, c, n = 5) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, k = i % 2 ? r * .42 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.fill(); }, R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, O = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const X = (g, w, c, x1, y1, x2, y2) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
const jack = (g, w, h) => { R(g, '#1b2f6e', 0, 0, w, h); X(g, h / 5, '#fff', 0, 0, w, h); X(g, h / 5, '#fff', w, 0, 0, h); R(g, '#fff', w / 2 - h / 6, 0, h / 3, h); R(g, '#fff', 0, h / 3, w, h / 3); R(g, '#c8202f', w / 2 - h / 10, 0, h / 5, h); R(g, '#c8202f', 0, h * .4, w, h / 5); };
const DRAW = {
  TW(g) { R(g, '#d81e2c', 0, 0, W, H); R(g, '#17398f', 0, 0, 9, 6); st(g, 4.5, 3, 2.7, '#fff', 12); }, US(g) { for (let i = 0; i < 7; i++) R(g, i % 2 ? '#fff' : '#b8283c', 0, i * H / 7, W, H / 7 + .2); R(g, '#2b3c74', 0, 0, 8, 6.8); for (const [x, y] of [[2, 1.8], [4, 3.4], [6, 1.8], [2, 5], [6, 5]]) O(g, '#fff', x, y, .55); },
  JP(g) { R(g, '#fff', 0, 0, W, H); O(g, '#c4122f', 9, 6, 3.6); }, AU(g) { R(g, '#1b2f6e', 0, 0, W, H); g.save(); jack(g, 9, 6); g.restore(); st(g, 4.5, 9, 1.7, '#fff', 7); for (const [x, y] of [[13, 2.4], [15.6, 5], [11, 5.6], [13.4, 9.6]]) st(g, x, y, 1.1, '#fff', 7); }, UK(g) { jack(g, W, H); },
  PH(g) { R(g, '#1d3f9e', 0, 0, W, 6); R(g, '#c8202f', 0, 6, W, 6); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(9, 6); g.lineTo(0, 12); g.fill(); O(g, '#f3c31c', 3.2, 6, 1.7); }, KR(g) { R(g, '#fff', 0, 0, W, H); O(g, '#c8303c', 9, 6, 3); g.fillStyle = '#17468f'; g.beginPath(); g.arc(9, 6, 3, .4, 3.54); g.fill(); for (const [x, y] of [[3.6, 2.6], [14.4, 2.6], [3.6, 9.4], [14.4, 9.4]]) R(g, '#222', x - 1, y - .8, 2, 1.6); },
  EU(g) { R(g, '#1d3f9e', 0, 0, W, H); for (let i = 0; i < 12; i++) O(g, '#ffd23e', 9 + Math.sin(i * Math.PI / 6) * 3.7, 6 - Math.cos(i * Math.PI / 6) * 3.7, .62); }, IN(g) { R(g, '#f19a3c', 0, 0, W, 4); R(g, '#fff', 0, 4, W, 4); R(g, '#1b7f35', 0, 8, W, 4); O(g, '#1c2f86', 9, 6, 1.4); }, CN(g) { R(g, '#de2718', 0, 0, W, H); st(g, 4, 4, 2.4, '#ffde2e'); for (const [x, y] of [[8, 1.6], [9.4, 3.2], [9.4, 5.2], [8, 6.8]]) O(g, '#ffde2e', x, y, .7); }, RU(g) { R(g, '#fff', 0, 0, W, 4); R(g, '#1c4aa8', 0, 4, W, 4); R(g, '#d02a24', 0, 8, W, 4); },
  KP(g) { R(g, '#164a9c', 0, 0, W, H); R(g, '#fff', 0, 2, W, 8); R(g, '#d8232f', 0, 2.8, W, 6.4); O(g, '#fff', 6, 6, 2.6); st(g, 6, 6, 2.5, '#d8232f'); }, PK(g) { R(g, '#0e5a34', 0, 0, W, H); R(g, '#fff', 0, 0, 4.5, H); O(g, '#fff', 11, 6, 3); O(g, '#0e5a34', 12, 5.2, 2.7); st(g, 13, 4.4, 1.2, '#fff'); }
};
export function flag(c) { if (F[c]) return F[c]; const v = document.createElement('canvas'); v.width = W * 3; v.height = H * 3; const g = v.getContext('2d'); g.scale(3, 3); g.beginPath(); g.rect(0, 0, W, H); g.clip(); (DRAW[c] || (() => R(g, '#888', 0, 0, W, H)))(g); return F[c] = v; }
export const flagURL = c => flag(c).toDataURL();

const font = s => `600 ${s}px "Barlow Condensed","Noto Sans TC",sans-serif`, cells = 5;
// 畫一枚標籤。箭頭尖端在 (x, y)。o：full 完整、hot 鎖定中、size 字級、box 已占用的區塊（避免疊字）
// 目標圓環：橘色那一段越滿，越接近可以發射
// 匿蹤機一律寫「匿蹤」，玩家才知道為什麼比較難鎖；正在用干擾或匿蹤突防時寫出來
export const veil = u => u.sk > 0 && VK[SKILL[u.key]?.k] || (u.st ? '匿蹤' : '');
const VK = { jam: '干擾中', stealth: '匿蹤中', dazzle: '雷射壓制中' };
export function aimRing(c, x, y, k, r = 29) { c.save(); c.setLineDash([]); c.shadowColor = '#000'; c.shadowBlur = 3; c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.42)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); if (k > .01) { c.shadowColor = c.strokeStyle = '#ffb428'; c.shadowBlur = 8; c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, k)); c.stroke(); } c.shadowBlur = 0; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); for (const [i, j] of [[-1, 0], [1, 0], [0, 1]]) { c.moveTo(x + i * (r + 2), y + j * (r + 2)); c.lineTo(x + i * (r + 9), y + j * (r + 9)); } c.stroke(); c.restore(); }
// 目前的目標：不用底框，只寫機型和距離，受傷才多一條血條
function aimTag(c, x, y, u, dist, s, n) { const vl = veil(u), t = `${vl ? vl + '　' : ''}${n || u.model}　${dkm(dist)}`, k = Math.max(0, Math.min(1, u.hp / u.maxHp)); c.save(); c.font = font(s + 3); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.shadowColor = '#000'; c.shadowBlur = 5; const w = c.measureText(t).width / 2 + 6; x = Math.max(w, Math.min(innerWidth - w, x)); c.fillStyle = '#ffd98a'; c.fillText(t, x, y - 8); if (k < .995) { c.shadowBlur = 2; c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - 22, y - 4, 44, 3); c.fillStyle = k < .35 ? '#ff4b33' : k < .65 ? '#ffc23e' : '#ff8a76'; c.fillRect(x - 22, y - 4, 44 * k, 3); } c.restore(); return true; }
export function drawTag(c, x, y, u, dist, o = {}) {
  if (o.aim) return aimTag(c, x, y, u, dist, o.size || 11, o.name);
  // 隊友戰車：只寫「隊友」和一條耐久，不擋視線
  if (o.mate) { if (dist > 420) return false; const s = o.size || 11, w = s * 2 + 10, k = Math.max(0, Math.min(1, u.hp / u.maxHp)), X = x - w / 2, Y = y - s - 9; if (o.box?.some(q => X < q[2] && X + w > q[0] && Y < q[3] && Y + s + 8 > q[1])) return false; o.box?.push([X, Y, X + w, Y + s + 8]); c.save(); c.fillStyle = 'rgba(28,104,160,.86)'; c.fillRect(X, Y, w, s + 5); c.fillStyle = 'rgba(6,14,21,.8)'; c.fillRect(X, Y + s + 5, w, 3); c.fillStyle = k < .35 ? '#ff4b33' : k < .65 ? '#ffc23e' : '#5fe08a'; c.fillRect(X, Y + s + 5, w * k, 3); c.font = font(s); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText('隊友', x, Y + s / 2 + 3); c.restore(); return true; }
  const col = o.col || TINT[u.faction], s = o.size || 11, W0 = innerWidth, k = Math.max(0, Math.min(1, u.hp / u.maxHp)); c.save(); c.fillStyle = col; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 4, y - 6); c.lineTo(x + 4, y - 6); c.fill(); if (o.full === false) { c.restore(); return; }
  c.font = font(s); c.textBaseline = 'middle'; const t = `${o.lab ? o.lab + ' ' : ''}[${u.country}] ${u.model}${veil(u) ? ' ' + veil(u) : ''}`, p = `耐久 ${Math.ceil(k * 100)}%`, d = o.own ? '' : dkm(dist).replace(' 公里', 'km').replace(' 公尺', 'm'), a = c.measureText(t).width, b = c.measureText(p).width, e = d ? c.measureText(d).width + 5 : 0, bw = cells * 5, w = 15 + a + 5 + bw + 3 + b + 4 + e, h = s + 5, X0 = Math.max(4, Math.min(W0 - w - 4, x - w / 2)), Y0 = y - 9 - h;
  if (o.box) { if (o.box.some(q => X0 < q[2] && X0 + w > q[0] && Y0 < q[3] && Y0 + h > q[1])) { c.restore(); return; } o.box.push([X0, Y0, X0 + w, Y0 + h]); }
  c.globalAlpha = o.alpha ?? 1; c.fillStyle = 'rgba(6,14,21,.74)'; c.fillRect(X0, Y0, w, h); c.strokeStyle = o.hot ? '#ffd23e' : col; c.lineWidth = o.hot ? 1.6 : 1; c.strokeRect(X0 + .5, Y0 + .5, w - 1, h - 1); c.drawImage(flag(u.country), X0 + 3, Y0 + h / 2 - 3.4, 10, 6.8); c.textAlign = 'left'; let q = X0 + 15; c.fillStyle = col; c.fillText(t, q, Y0 + h / 2 + .5); q += a + 5;
  for (let i = 0; i < cells; i++) { c.fillStyle = k * cells > i + .02 ? k < .35 ? '#ff4b33' : k < .65 ? '#ffc23e' : col : 'rgba(255,255,255,.18)'; c.fillRect(q + i * 5, Y0 + h / 2 - 2.5, 4, 5); } q += bw + 3; c.fillStyle = '#eef4f6'; c.fillText(p, q, Y0 + h / 2 + .5); if (d) { c.fillStyle = 'rgba(238,244,246,.7)'; c.fillText(d, q + b + 5, Y0 + h / 2 + .5); } c.restore(); return true;
}
// 擊落（KILLED）或摧毀（DESTROYED）的灰色標籤；age 秒，前一秒閃爍
export function drawKill(c, x, y, u, dist, age, size = 11, box) {
  if (age < 1 && Math.floor(age * 8) % 2) return; c.save(); c.font = font(size); c.textBaseline = 'middle'; const t = `【${wordOf(u)}】`, m = `[${u.country}] ${u.model}`, d = dist === undefined ? '' : `(${dkm(dist).replace(' 公里', 'km').replace(' 公尺', 'm')})`, a = c.measureText(t).width, b = c.measureText(m).width, w = a + 13 + b + (d ? c.measureText(d).width + 5 : 0) + 6, h = size + 6, X0 = Math.max(4, Math.min(innerWidth - w - 4, x - w / 2)), Y0 = Math.max(30, y - h); box?.push([X0, Y0, X0 + w, Y0 + h]);
  c.globalAlpha = Math.max(0, Math.min(1, (3.6 - age) * 1.4)); c.fillStyle = 'rgba(70,78,84,.82)'; c.fillRect(X0, Y0, w, h); c.strokeStyle = '#9aa4aa'; c.lineWidth = 1; c.strokeRect(X0 + .5, Y0 + .5, w - 1, h - 1); c.textAlign = 'left'; c.fillStyle = '#e4e8ea'; c.fillText(t, X0 + 2, Y0 + h / 2 + .5); c.drawImage(flag(u.country), X0 + a, Y0 + h / 2 - 3.4, 10, 6.8); c.fillText(m, X0 + a + 13, Y0 + h / 2 + .5); if (d) { c.fillStyle = '#c3cacd'; c.fillText(d, X0 + a + 18 + b, Y0 + h / 2 + .5); } c.restore();
}
const AIR = ['jet', 'heavy', 'uav', 'heli', 'loiter', 'missile'];
export const wordOf = u => AIR.includes(u.type) ? 'KILLED' : 'DESTROYED';

// 我軍裝備的血條：和巷戰士兵頭上那條同一個樣子。(x, y) 是血條上緣正中；me 自己（大）、隊友（小）
export const hpCol = k => k < .35 ? '#ff4b33' : k < .65 ? '#ffc23e' : '#5fe08a';
export function hpBar(c, x, y, k, me, w = me ? 76 : 44) { const h = me ? 9 : 6, X = x - w / 2; k = Math.max(0, Math.min(1, k)); c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 4; c.fillStyle = 'rgba(0,0,0,.72)'; c.beginPath(); c.roundRect(X, y, w, h, h / 2); c.fill(); c.shadowBlur = 0; if (k > 0 && (k >= .35 || performance.now() % 700 < 480)) { c.save(); c.clip(); c.fillStyle = hpCol(k); c.fillRect(X, y, w * k, h); c.restore(); } c.strokeStyle = '#fff'; c.lineWidth = me ? 1.5 : 1; c.beginPath(); c.roundRect(X, y, w, h, h / 2); c.stroke(); c.restore(); }
// 我軍其他裝備：血條一定畫，名字不擋到別人才寫
export function drawAlly(c, x, y, u, o = {}) {
  const s = o.size || 11, w = o.far ? 30 : 44, k = u.hp / u.maxHp, X = Math.max(w / 2 + 3, Math.min(innerWidth - w / 2 - 3, x)); hpBar(c, X, y - 8, k, 0, w); if (o.far) return true; const t = `${o.lab ? o.lab + '　' : ''}${u.model}`; c.save(); c.font = font(s); const a = c.measureText(t).width / 2 + 3, Y = y - 11 - s, b = [X - a, Y, X + a, y]; if (o.box?.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) { c.restore(); return true; }
  o.box?.push(b); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(t, X, y - 12); c.fillStyle = o.lab ? '#8fe3ff' : '#cfe9fb'; c.fillText(t, X, y - 12); c.restore(); return true;
}
// 玩家自己的飛機：機身上方，藍底「你」接血條（橫式矮螢幕放機身下方，不碰準星）；油快沒了才在上面寫燃油。(x, y) 是機身中心，z 是機身在畫面上的半高
export function drawOwn(c, x, y, z, k, touch, fuel) {
  const low = innerHeight < 520 || fuel !== undefined; y = low ? Math.min(innerHeight - 20, y + Math.max(24, Math.min(40, z * .6)) + 8) : Math.max(90, y - Math.max(34, Math.min(74, z)) - 14); x = Math.max(62, Math.min(innerWidth - 44, x)); hpBar(c, x, y, k, 1); c.save(); c.font = font(12); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#4db4ff'; c.beginPath(); c.roundRect(x - 58, y - 4, 17, 17, 4); c.fill(); c.fillStyle = '#04121d'; c.fillText('你', x - 49.5, y + 5); if (fuel < .3) { const t = `燃油 ${Math.ceil(fuel * 100)}%`; c.font = font(13); c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(t, x, y - 9); c.fillStyle = '#ff8a76'; c.fillText(t, x, y - 9); } c.restore();
}

// 雷達共用畫法（空戰、聯合戰場、纏鬥）：自己＝藍色箭頭加「你」；敵機＝純紅箭頭；鎖定的加紅圈；其他敵機寫編號，和畫面邊緣的箭頭一致
export const FOE = '#ff4b33', ME = '#4db4ff';
const dart = (c, x, y, a, s, col) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, -s); c.lineTo(s * .74, s * .8); c.lineTo(0, s * .4); c.lineTo(-s * .74, s * .8); c.closePath(); c.fillStyle = col; c.fill(); c.restore(); };
const face = s => `700 ${s}px "Barlow Condensed","Noto Sans TC",sans-serif`;
export function rNum(c, x, y, n, f) { c.save(); c.font = face(f); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = f * .3; c.strokeStyle = 'rgba(4,12,18,.95)'; c.strokeText(n, x, y); c.fillStyle = '#fff'; c.fillText(n, x, y); c.restore(); }
export const rFoe = (c, x, y, a, s) => dart(c, x, y, a, s, FOE);
// 編號最後一起寫：每個編號挑一個不壓到敵機、也不壓到別的編號的位置。L：[[x, y, 編號]…]，K：其他要避開的點
export function rNums(c, L, cx, cy, R, s, K = []) { const f = s * 1.7, P = [...L, ...K]; for (const [x, y, n] of L) if (n) { const a0 = Math.atan2(cy - y, cx - x); let best = null, bs = -1; for (const k of [1.8, 2.7, 3.6]) for (let i = 0; i < 8; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .785, X = x + Math.cos(a) * s * k, Y = y + Math.sin(a) * s * k; if (Math.hypot(X - cx, Y - cy) > R - f * .5) continue; let m = f; for (const q of P) if (q[0] !== x || q[1] !== y) m = Math.min(m, Math.hypot(X - q[0], Y - q[1])); if (m > bs + s * .2) { bs = m; best = [X, Y]; } } if (best) { P.push(best); rNum(c, ...best, n, f); } } }
export function rRing(c, x, y, s, t) { c.save(); c.strokeStyle = FOE; c.lineWidth = s * .17; c.beginPath(); c.arc(x, y, s * 1.35, 0, 7); c.stroke(); const k = t * 1.1 % 1; c.globalAlpha = 1 - k; c.beginPath(); c.arc(x, y, s * (1.35 + k), 0, 7); c.stroke(); c.restore(); }
export function rTag(c, x, y, s, up) { const f = s * 1.15, w = f * 1.35, Y = up ? y - s * 1.15 - w : y + s * 1.05; c.save(); c.fillStyle = ME; c.fillRect(x - w / 2, Y, w, w); c.fillStyle = '#04121d'; c.font = face(f); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('你', x, Y + w / 2 + f * .06); c.restore(); }
export const rMe = (c, x, y, s) => dart(c, x, y, 0, s, ME);
