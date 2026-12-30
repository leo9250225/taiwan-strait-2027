// 飛行模式的追敵：目前目標、雙機同框鏡頭、雷達、畫面指示
import * as THREE from 'three';
import { Twin } from './mirror.js';
import { rFoe, rNums, rRing, rTag, rMe } from './tags.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z), dirOf = (y, p) => V(-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)), RED = '#ff4b33', fnt = (s, w = 700) => `${w} ${s}px "Barlow Condensed","Noto Sans TC",sans-serif`;
export const NEAR = 1500; // 進到這個距離就切成雙機同框
const bear = (P, q) => { const dx = q.x - P.pos.x, dy = q.y - P.pos.y, dz = q.z - P.pos.z, h = Math.hypot(dx, dz); return { d: Math.hypot(h, dy), h, dy, yaw: wrap(Math.atan2(-dx, -dz) - P.yaw), pitch: Math.atan2(dy, h) - P.pitch }; };
export function where(b) { const a = Math.abs(b.yaw), s = b.yaw > 0 ? '左' : '右'; return (a < .3 ? '正前方' : a < 1.2 ? s + '前方' : a < 1.95 ? '正' + s + '側' : a < 2.8 ? s + '後方' : '正後方') + (b.d < 6000 && b.dy > 80 ? '，較高' : b.d < 6000 && b.dy < -80 ? '，較低' : ''); }

export class Hunt {
  constructor() { this.twin = new Twin(); this.reset(); this.duo = true; }
  reset() { this.snap = 0; this.tg = null; this.goal = null; this.w = 0; this.off = null; this.hold = 0; this.range = 3000; this.t = 0; this.act = false; }
  // 目標：最近的敵機，沒有敵機才是軍艦；手動換過後 5 秒內不自動換
  pick(foes, P, lock, lockT, dt) {
    this.t += dt; this.hold -= dt; const live = foes.filter(e => !e.dead && !e.T.st), air = live.filter(e => !e.T.sf), sf = live.filter(e => e.k === 's'), L = air.length ? air : sf.length ? sf : foes.filter(e => !e.dead && !e.gone && e.m.visible), D = e => e.m.position.distanceTo(P.pos); if (!L.includes(this.tg)) this.set(null); const n = L.length ? L.reduce((a, b) => D(a) <= D(b) ? a : b) : null;
    if (!this.tg) this.set(n); else if (this.hold <= 0) { if (lock && lockT > .7 && L.includes(lock) && D(lock) < D(this.tg)) this.set(lock); else if (n !== this.tg && D(n) < D(this.tg) * (this.act ? .25 : .5)) { this.set(n); this.hold = 2.5; }; } this.list = L; return this.tg;
  }
  // 空中沒有敵機時改指任務目標（潛艦、海警船、返航的航艦），畫面上永遠有一個要去的地方
  aimAt(p, lab, foe) { this.goal = p && !this.tg ? { m: { position: p }, T: { sf: 1 }, r: 22, aimY: 1, lab, foe } : null; return this.goal; }
  get to() { return this.tg || this.goal; }
  // 其他敵機的編號，從 2 開始；雷達、標籤、畫面邊緣箭頭共用
  num(e) { let n = 1; if (e === this.tg) return 0; for (const q of this.list || []) if (q !== this.tg && !q.dead) { n++; if (q === e) return n; } return 0; }
  set(e) { if (e !== this.tg) { this.tg = e; } }
  next(P) { const L = [...(this.list || [])].filter(e => !e.dead).sort((a, b) => a.m.position.distanceTo(P.pos) - b.m.position.distanceTo(P.pos)); if (L.length < 2) return this.tg; this.set(L[(L.indexOf(this.tg) + 1) % L.length]); this.hold = 5; return this.tg; }
  // 點一下「追敵」：自動轉到目標出現在前方才交回操控
  chase(P, held, dt) { if (held) this.snap = 6; else if (this.snap > 0) { const b = this.to && bear(P, this.to.m.position); if (b && this.goal) b.pitch = 0; this.snap = !b || (Math.abs(b.yaw) < .3 && Math.abs(b.pitch) < .35) ? 0 : this.snap - dt; } return this.snap > 0; }
  // 機頭轉向目標
  steer(P) { const e = this.to; if (!e) return null; const p = e.m.position.clone(); if (e === this.goal) p.y = Math.max(p.y, 260); if (e.vel) p.addScaledVector(e.vel, Math.min(1, p.distanceTo(P.pos) / 1200)); const b = bear(P, p); return [-clamp(b.yaw * 2.6, -1, 1), clamp(b.pitch * 2.6, -1, 1)]; }
  // 接近敵機時鏡頭轉向敵機，但一定從玩家機後看出去；敵機在後方就開後視小窗
  camera(cam, P, chase, look, floor, dt) {
    const e = this.tg, d = e ? e.m.position.distanceTo(P.pos) : 1e9; this.act = !!(this.duo && e && !e.T.sf && !P.man && d < (this.act ? NEAR + 350 : NEAR)); const o = this.w; this.w = damp(this.w, +this.act, this.act ? 7 : 2.5, dt); if (this.w < .02 && !this.act) { this.w = 0; return 0; }
    if (e && !e.T.sf) { const T = this.twin; if (o < .03) { T.vy = P.yaw; T.vp = P.pitch * .9; T.behind = Math.abs(bear(P, e.m.position).yaw) > 1.6; } const r = T.aim(P.pos, P.yaw, P.pitch, e.m.position, cam.aspect, dt); this.off = r.p.sub(P.pos); this.f = r.f; this.fov = r.fov; }
    if (!this.off) return 0; const s = this.w * this.w * (3 - 2 * this.w), p = chase.clone().lerp(this.off.clone().add(P.pos), s); p.y = Math.max(p.y, floor(p.x, p.z)); const g = look.clone().sub(chase).normalize().lerp(this.f.clone().multiplyScalar(100).add(V(0, -8, 0)).normalize(), s); if (g.lengthSq() < .02) g.copy(this.f); cam.position.copy(p); cam.up.lerp(V(0, 1, 0), s).normalize(); cam.lookAt(p.clone().add(g.multiplyScalar(100))); return s;
  }
  // 敵機在後方而且夠近，才需要後視小窗
  get back() { return this.act && this.twin.behind; }
  // 畫面指示。回傳是否已畫出目標
  marks(c, W, H, P, proj, touch, lock, lockT) {
    const e = this.to; if (!e) return; const go = e === this.goal, CO = !go || e.foe ? RED : '#ffc94a', nm = go ? e.lab : '敵機'; const q = e.m.position.clone(); if (e.T.sf) q.y += e.aimY || 14; const b = bear(P, q), L = e === lock, hot = L && lockT > .7; let [x, y, bk] = proj(q); c.save(); c.shadowColor = '#000'; c.shadowBlur = 5; c.lineJoin = 'round'; c.textAlign = 'center'; const km = b.d < 1000 ? `${Math.round(b.d / 10) * 10} 公尺` : `${(b.d / 1000).toFixed(1)} 公里`, m = 24;
    if (bk || x < m || x > W - m || y < m || y > H - m) {
      let dx = x - W / 2, dy = y - H / 2; if (bk) { dx = -dx; dy = -dy; } if (bk && Math.abs(dx) < W * .2) dx = (b.yaw > 0 ? -1 : 1) * W * .3; const a = Math.atan2(dy, dx), r = Math.min(W, H) * .35 + Math.sin(this.t * 7) * 5, cx = W / 2, cy = H * (this.back ? .58 : .44); x = cx + Math.cos(a) * (W > 700 ? Math.min(W / 2 - 150, r * 2.1) : r); y = cy + Math.sin(a) * r;
      c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(26, 0); c.lineTo(-13, -17); c.lineTo(-5, 0); c.lineTo(-13, 17); c.closePath(); c.fillStyle = CO; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); c.restore(); c.fillStyle = '#fff'; c.font = fnt(14); c.fillText(`${nm} ${km}`, clamp(x, 40 + nm.length * 7, W - 40 - nm.length * 7), y + (Math.sin(a) > .6 ? -30 : 36));
    } else {
      const s = clamp(e.r * 1.5 / Math.max(30, q.distanceTo(this.eye || P.pos)) * H, 18, touch ? 64 : 90), l = s * .45, z = L && !hot ? s * (1.9 - lockT * 1.28) : s; c.strokeStyle = hot || !L ? CO : '#ffd23e'; c.lineWidth = hot ? 3.4 : 2.6; c.beginPath(); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.moveTo(x + i * z, y + j * (z - l)); c.lineTo(x + i * z, y + j * z); c.lineTo(x + i * (z - l), y + j * z); } c.stroke();
      // 遠處的敵機只剩幾個像素：加一圈擴散的紅環引導視線
      if (b.d > 900) { const k = this.t * .9 % 1; c.globalAlpha = (1 - k) * .8; c.lineWidth = 2; c.strokeStyle = CO; c.beginPath(); c.arc(x, y, s + 6 + k * 26, 0, 7); c.stroke(); c.globalAlpha = 1; }
      const t = hot ? `可發射　${km}` : go ? `${nm}　${km}` : km; c.font = fnt(13); if (hot) { const w = c.measureText(t).width + 14; c.shadowBlur = 0; c.fillStyle = RED; c.fillRect(x - w / 2, y + z + 5, w, 19); } c.fillStyle = '#fff'; c.fillText(t, x, y + z + 19);
    }
    c.restore();
  }
  // 雷達旁的一行字：哪一架、在哪個方向、多遠
  line(c, P, r, touch, name, total) {
    const e = this.to; if (!e || !r.width) return; if (e === this.goal) name = e.lab; const b = bear(P, e.m.position), s = `${name}　${where(b)}　${b.d > 9000 ? '9+' : (b.d / 1000).toFixed(1)} 公里`; c.save(); c.font = fnt(touch ? 12.5 : 14); const w = c.measureText(s).width + 15, X = !(r.top > innerHeight / 2) && innerHeight < 520 ? r.left - 8 : r.right, up = r.top > innerHeight / 2, side = !up && innerHeight < 520, Y = up ? r.top - 28 : side ? r.top + 28 : r.bottom + 6; c.fillStyle = 'rgba(8,20,30,.82)'; c.fillRect(X - w, Y, w, 21); c.fillStyle = RED; c.fillRect(X - w, Y, 3, 21); c.fillStyle = '#fff'; c.textAlign = 'right'; c.fillText(s, X - 6, Y + 15); if (total > 1) { c.font = fnt(11, 600); c.fillStyle = '#d5dfe5'; c.shadowColor = '#000'; c.shadowBlur = 4; c.fillText(touch ? `共 ${total} 個目標，點雷達換` : `共 ${total} 個目標，Tab 換`, X, up ? Y - 6 : Y + 36); } c.restore();
  }
  // 雷達（300×300 畫布）：機頭朝上，比例隨目標距離縮放
  radar(m, P, o) {
    const e = this.tg, w = this.to, d = w ? Math.hypot(w.m.position.x - P.pos.x, w.m.position.z - P.pos.z) : 3000; this.range = damp(this.range, clamp(d * 1.35, 700, 6000), 4, .1); const S = 143 / this.range, R = 143, xy = p => { const dx = (p.x - P.pos.x) * S, dz = (p.z - P.pos.z) * S, a = P.yaw; return [150 + dx * Math.cos(a) - dz * Math.sin(a), 150 + dx * Math.sin(a) + dz * Math.cos(a)]; }, rim = (p, k = R - 16) => { let [x, y] = xy(p); const l = Math.hypot(x - 150, y - 150), out = l > k; if (out) { x = 150 + (x - 150) / l * k; y = 150 + (y - 150) / l * k; } return [x, y, out]; };
    m.clearRect(0, 0, 300, 300); m.save(); m.beginPath(); m.arc(150, 150, 146, 0, 7); m.clip(); m.fillStyle = 'rgba(8,20,30,.45)'; m.fillRect(0, 0, 300, 300); m.fillStyle = 'rgba(120,150,120,.45)'; for (const i of o.islands) { const [x, y] = xy(i); m.beginPath(); m.arc(x, y, i.r * S * .85, 0, 7); m.fill(); } if (o.tower) { const [x, y] = xy(o.tower); m.fillStyle = 'rgba(200,205,200,.6)'; m.fillRect(x - 6, y - 6, 12, 12); }
    m.fillStyle = 'rgba(159,216,255,.17)'; m.beginPath(); m.moveTo(150, 150); m.arc(150, 150, 146, -PI / 2 - .45, -PI / 2 + .45); m.fill(); m.strokeStyle = 'rgba(200,222,236,.4)'; m.lineWidth = 2.5; for (const r of [72, 145]) { m.beginPath(); m.arc(150, 150, r, 0, 7); m.stroke(); }
    for (const q of o.marks) { const [x, y] = rim(q.p, R - 20); m.fillStyle = q.f ? '#7fe0b4' : q.foe || q.hot ? RED : '#ffd23e'; m.fillRect(x - 7, y - 7, 14, 14); if (this.goal && q.p.distanceTo(this.goal.m.position) < 1) { m.strokeStyle = m.fillStyle; m.lineWidth = 4; m.setLineDash([11, 8]); m.beginPath(); m.moveTo(150, 150); m.lineTo(x, y); m.stroke(); m.setLineDash([]); rRing(m, x, y, 20, this.t); } } if (o.ship) { const [x, y] = xy(o.ship); m.fillStyle = '#9fd8ff'; m.fillRect(x - 6, y - 12, 12, 24); }
    const N = [], up = !!e && Math.abs(bear(P, e.m.position).yaw) > 2.2; rTag(m, 150, 150, 27, up); const foe = (q, big) => { const [x, y, out] = rim(q.m.position, big ? R - 34 : R - 18), s = big ? 22 : 18; if (big) { m.strokeStyle = RED; m.lineWidth = 4; m.setLineDash([11, 8]); m.beginPath(); m.moveTo(150, 150); m.lineTo(x, y); m.stroke(); m.setLineDash([]); rRing(m, x, y, s, this.t); } if (q.T.sf) { m.fillStyle = RED; m.fillRect(x - s * .55, y - s * .55, s * 1.1, s * 1.1); } else rFoe(m, x, y, out ? Math.atan2(x - 150, 150 - y) : -(q.yaw - P.yaw), s); N.push([x, y, big ? 0 : this.num(q)]); };
    for (const q of o.foes) if (!q.dead && q !== e) { if (o.dim) { const [x, y] = rim(q.m.position, R - 18); m.fillStyle = 'rgba(190,200,206,.7)'; m.beginPath(); m.arc(x, y, 6, 0, 7); m.fill(); } else foe(q, 0); } if (e && !e.dead) foe(e, 1); for (const p of o.msl) { const [x, y] = rim(p, R - 8); m.fillStyle = '#ffd23e'; m.beginPath(); m.arc(x, y, 8, 0, 7); m.fill(); } rMe(m, 150, 150, 27); rNums(m, N, 150, 150, 146, 17, [[150, 150], [150, up ? 98 : 198]]); m.restore();
  }
}
