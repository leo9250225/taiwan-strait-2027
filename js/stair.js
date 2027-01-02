// 巷戰換樓層的過場：全隊沿著樓梯間衝上樓頂（或從樓頂衝下樓），撞開門再接到下一個地方。點一下可以跳過
import * as THREE from 'three';
const PI = Math.PI, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sm = x => x * x * (3 - 2 * x), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
// 一層兩段，每段 N 階；RI 級高、RU 級深（公尺）；X 兩段樓梯離中線多遠、W 梯寬、LD 平台深
const N = 10, RI = .17, RU = .28, X = .86, W = 1.42, LD = 1.75, UP = N * RI, LN = N * RU, TOP = UP * 2, OX = X + W / 2 + .03, BZ = -LN - LD, FZ = LD;
const cv = (w, h, f, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const grain = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { const d = Math.random(); g.fillStyle = `rgba(${d > .5 ? '255,252,240' : '40,36,30'},${Math.random() * a})`; const s = 1 + Math.random() * 2.4; g.fillRect(Math.random() * w, Math.random() * h, s, s); } };
// 油漆牆：水漬、裂縫、手摸過的髒痕
const paint = base => cv(512, 512, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const x = Math.random() * w, y = Math.random() * h, r = 30 + Math.random() * 90, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${Math.random() > .5 ? '96,84,62' : '255,255,250'},${.05 + Math.random() * .07})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 16; i++) { const x = Math.random() * w, y = Math.random() * h, l = 50 + Math.random() * 170, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, 'rgba(84,70,48,0)'); q.addColorStop(.25, 'rgba(84,70,48,.09)'); q.addColorStop(1, 'rgba(84,70,48,0)'); g.fillStyle = q; g.fillRect(x, y, 2 + Math.random() * 7, l); }
  g.strokeStyle = 'rgba(60,54,44,.26)'; for (let i = 0; i < 5; i++) { let x = Math.random() * w, y = Math.random() * h; g.lineWidth = .7 + Math.random() * .7; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo(x += (Math.random() - .5) * 26, y += Math.random() * 20); g.stroke(); } grain(g, w, h, 2600, .07);
}, 1);
// 磨石子：灰白底、碎石點
const stone = () => cv(256, 256, (g, w, h) => { g.fillStyle = '#9a958a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = ['#6d675c', '#c9c4b8', '#7f5f4c', '#4d4b46', '#b3ad9f'][Math.random() * 5 | 0]; g.globalAlpha = .35 + Math.random() * .5; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 1 + Math.random() * 2.4, .8 + Math.random() * 1.6, Math.random() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; grain(g, w, h, 700, .12); }, 1);
const sign = (w, h, bg, fg, rows) => cv(w, h, g => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.globalAlpha = .5; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); g.globalAlpha = 1; g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [t, y, s] of rows) { g.font = `900 ${s}px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif`; g.fillText(t, w / 2, y); } });
// 沿路線走 s 公尺：回傳位置和前進方向。上樓和下樓是同一條路反過來走
const A1 = FZ - .2, SL = Math.hypot(UP, LN), TR = PI * X * .92, LEN = A1 + SL + TR + SL + A1;
function at(s, up) {
  if (!up) { const q = at(LEN - s, 1); q.h += PI; q.g = -q.g; return q; }
  s = clamp(s, -3, LEN + 3); if (s < A1) return { x: -X, y: 0, z: A1 - s, h: 0, g: 0 }; s -= A1; if (s < SL) return { x: -X, y: s / SL * UP, z: -s / SL * LN, h: 0, g: UP / LN }; s -= SL;
  if (s < TR) { const u = s / TR, a = u * PI; return { x: -X * Math.cos(a), y: UP, z: -LN - Math.sin(a) * LD * .56, h: a, g: 0 }; } s -= TR; /* h：往右轉為正，上第二段時面向 +z */
  if (s < SL) return { x: X, y: UP + s / SL * UP, z: -LN + s / SL * LN, h: PI, g: UP / LN }; s -= SL; return { x: X, y: TOP, z: s, h: PI, g: 0 };
}
export class Stair {
  constructor() {
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#0b0d0f'); this.cam = new THREE.PerspectiveCamera(60, 1, .05, 40); this.cam.rotation.order = 'YXZ';
    const wall = new THREE.MeshStandardMaterial({ map: paint('#cfcabb'), roughness: .93, side: 2 }), low = new THREE.MeshStandardMaterial({ map: paint('#6f8f86'), roughness: .62, side: 2 }), st = new THREE.MeshStandardMaterial({ map: stone(), roughness: .5 }), dk = new THREE.MeshStandardMaterial({ color: '#2c2b29', roughness: .9 }), mt = new THREE.MeshStandardMaterial({ color: '#8d9396', roughness: .38, metalness: .35 }), con = new THREE.MeshStandardMaterial({ map: paint('#98938a'), roughness: .95, side: 2 }), red = new THREE.MeshStandardMaterial({ color: '#a51f19', roughness: .5 });
    const B = (w, h, d, x, y, z, m, p = s) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; };
    // 平面：四個角，貼圖照公尺鋪
    const Q = (P, m, k = .4) => { const g = new THREE.BufferGeometry(), a = new THREE.Vector3(...P[1]).sub(new THREE.Vector3(...P[0])), b = new THREE.Vector3(...P[3]).sub(new THREE.Vector3(...P[0])), n = a.clone().cross(b).normalize(), U = a.clone().normalize(), V = n.clone().cross(U), uv = p => { const q = new THREE.Vector3(...p); return [q.dot(U) * k, q.dot(V) * k]; }; g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap(i => P[i]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(6).fill(n.toArray()).flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap(i => uv(P[i])), 2)); const o = new THREE.Mesh(g, m); s.add(o); return o; };
    const Y0 = -TOP, Y1 = TOP + 2.75;
    for (const k of [-1, 1]) Q([[k * OX, Y0, BZ], [k * OX, Y0, FZ], [k * OX, Y1, FZ], [k * OX, Y1, BZ]], wall);
    // 平台那面牆：中間留窗
    const wx = .72, w0 = UP + 1.25, w1 = UP + 2.45; for (const [a, b, c, d] of [[-OX, OX, Y0, w0], [-OX, OX, w1, Y1], [-OX, -wx, w0, w1], [wx, OX, w0, w1]]) Q([[a, c, BZ], [b, c, BZ], [b, d, BZ], [a, d, BZ]], wall);
    this.win = new THREE.MeshBasicMaterial({ color: '#dbe8f2' }); B(wx * 2, w1 - w0, .02, 0, (w0 + w1) / 2, BZ - .16, this.win); for (const x of [-wx, 0, wx]) B(.05, w1 - w0, .09, x, (w0 + w1) / 2, BZ - .04, mt); for (const y of [w0, w1]) B(wx * 2 + .08, .06, .16, 0, y, BZ - .02, mt); for (let i = 1; i < 6; i++) B(.016, w1 - w0, .02, -wx + i * wx / 3, (w0 + w1) / 2, BZ + .03, mt);
    // 有門的那面牆：樓下、頂樓各一扇
    const D = 1.02, DH = 2.12, dw = (x, y, lo, hi) => { Q([[-OX, lo, FZ], [x - D / 2, lo, FZ], [x - D / 2, hi, FZ], [-OX, hi, FZ]], wall); Q([[x + D / 2, lo, FZ], [OX, lo, FZ], [OX, hi, FZ], [x + D / 2, hi, FZ]], wall); Q([[x - D / 2, y + DH, FZ], [x + D / 2, y + DH, FZ], [x + D / 2, hi, FZ], [x - D / 2, hi, FZ]], wall); for (const q of [-1, 1]) B(.07, DH, .2, x + q * D / 2, y + DH / 2, FZ, mt); B(D + .07, .07, .2, x, y + DH, FZ, mt); };
    dw(-X, 0, 0, TOP - .18); dw(X, TOP, TOP, Y1);
    const steel = new THREE.MeshStandardMaterial({ map: paint('#7d8b86'), roughness: .55, metalness: .15 }); this.sky = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    this.doors = [[-X, 0], [X, TOP]].map(([x, y]) => { const h = new THREE.Group(); h.position.set(x - D / 2, y, FZ + .02); s.add(h); B(D, DH, .05, D / 2, DH / 2, 0, steel, h); B(.62, .05, .05, D / 2, 1, -.06, mt, h); B(.3, .42, .01, D / 2, 1.55, -.032, dk, h); const g = new THREE.Mesh(new THREE.PlaneGeometry(D + 3, DH + 2), this.sky); g.position.set(x, y + DH / 2, FZ + 1.1); g.rotation.y = PI; s.add(g); g.visible = false; h.g = g; return h; });
    // 天花板、平台、樓梯
    Q([[-OX, Y1, BZ], [OX, Y1, BZ], [OX, Y1, FZ], [-OX, Y1, FZ]], con); const slab = (y, z0, z1) => { B(OX * 2, .18, z1 - z0, 0, y - .09, (z0 + z1) / 2, [con, con, st, con, con, con]); };
    for (const y of [0, TOP]) slab(y, 0, FZ); slab(UP, BZ, -LN); slab(-UP, BZ, -LN);
    const M = new THREE.Matrix4(), geo = new THREE.BoxGeometry(W, RI + .02, RU + .03), nz = new THREE.BoxGeometry(W, .012, .05), F = [[-X, 0, 0, -1], [X, UP, -LN, 1], [X, -UP, -LN, 1], [-X, -TOP, 0, -1]], stp = new THREE.InstancedMesh(geo, st, F.length * N), nos = new THREE.InstancedMesh(nz, dk, F.length * N); stp.frustumCulled = nos.frustumCulled = false;
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) { const q = i >> 2; uv.setXY(i, uv.getX(i) * (q < 2 ? .3 : 1.4), uv.getY(i) * (q === 2 || q === 3 ? .3 : .17)); }
    F.forEach(([x, y, z, d], f) => {
      for (let i = 0; i < N; i++) { const Y = y + (i + .5) * RI, Z = z + d * (i + .5) * RU; stp.setMatrixAt(f * N + i, M.makeTranslation(x, Y, Z)); nos.setMatrixAt(f * N + i, M.makeTranslation(x, Y + RI / 2 + .013, Z - d * (RU / 2 - .03))); }
      const a = [x - W / 2, y - .16, z], b = [x + W / 2, y - .16, z], c = [x + W / 2, y + UP - .16, z + d * LN], e = [x - W / 2, y + UP - .16, z + d * LN]; Q([a, b, c, e], con); for (const q of [-1, 1]) Q([[x + q * W / 2, y - .16, z], [x + q * W / 2, y + .02, z], [x + q * W / 2, y + UP + .02, z + d * LN], [x + q * W / 2, y + UP - .16, z + d * LN]], con);
      // 牆腳的油漆跟著樓梯斜上去
      const k = Math.sign(x), wl = k * (OX - .012); Q([[wl, y, z], [wl, y + UP, z + d * LN], [wl, y + UP + 1.25, z + d * LN], [wl, y + 1.25, z]], low); Q([[wl - k * .004, y + 1.25, z], [wl - k * .004, y + UP + 1.25, z + d * LN], [wl - k * .004, y + UP + 1.29, z + d * LN], [wl - k * .004, y + 1.29, z]], dk);
      // 扶手
      const ix = x - k * (W / 2 - .04), L = SL, an = Math.atan2(UP, LN) * d, rail = (h, r) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 10).rotateX(PI / 2), mt); o.position.set(ix, y + UP / 2 + h, z + d * LN / 2); o.rotation.x = -an; s.add(o); }; rail(.95, .026); rail(.16, .014); for (let i = 0; i < N; i++) B(.016, .8, .016, ix, y + (i + .5) * RI + .58, z + d * (i + .5) * RU, mt);
    }); s.add(stp, nos);
    for (const [y, z0, z1] of [[UP, BZ, -LN], [-UP, BZ, -LN], [0, 0, FZ], [TOP, 0, FZ]]) for (const k of [-1, 1]) { const x = k * (OX - .012); Q([[x, y, z0], [x, y, z1], [x, y + 1.25, z1], [x, y + 1.25, z0]], low); Q([[x - k * .004, y + 1.25, z0], [x - k * .004, y + 1.25, z1], [x - k * .004, y + 1.29, z1], [x - k * .004, y + 1.29, z0]], dk); }
    for (const y of [UP, -UP]) { Q([[-OX, y, BZ + .012], [OX, y, BZ + .012], [OX, y + 1.25, BZ + .012], [-OX, y + 1.25, BZ + .012]], low); Q([[-OX, y + 1.25, BZ + .016], [OX, y + 1.25, BZ + .016], [OX, y + 1.29, BZ + .016], [-OX, y + 1.29, BZ + .016]], dk); }
    // 標示：樓層、往頂樓、消防栓、出口燈
    const sg = (w, h, t, x, y, z, r, glow) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshStandardMaterial({ map: t, roughness: .6 })); o.position.set(x, y, z); o.rotation.y = r; s.add(o); return o; };
    this.fl = sg(.5, .5, null, -1.16, UP + 1.72, BZ + .03, 0); const ex = sign(256, 96, '#0d8a4c', '#f2fff7', [['出口　EXIT', 50, 44]]); for (const [x, y] of [[-X, DH + .2], [X, TOP + DH + .2]]) sg(.62, .23, ex, x, y, FZ - .03, PI, 1);
    B(.66, .9, .16, 1.16, UP + .98, BZ + .09, red); sg(.5, .2, sign(256, 100, '#a51f19', '#fff', [['消防栓', 54, 62]]), 1.16, UP + 1.2, BZ + .175, 0);
    // 燈
    this.tube = new THREE.MeshBasicMaterial({ color: '#fff' }); B(.1, .05, 1.15, -X, TOP - .23, .75, this.tube); B(1.15, .05, .1, 0, Y1 - .05, -1.2, this.tube);
    s.add(this.hemi = new THREE.HemisphereLight('#dfe8ee', '#5d564b', .75)); const pl = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.6); l.position.set(x, y, z); s.add(l); return l; }; this.lw = pl('#dcebf7', 9, 9, 0, UP + 1.9, BZ + .7); this.lt = pl('#fff1da', 6, 8, 0, Y1 - .4, -1.1); this.lb = pl('#fff1da', 3.4, 5, -X, TOP - .5, .7); this.ld = pl('#ffffff', 0, 9, 0, 0, 0);
    // 震下來的灰
    const n = 150, P = this.dp = new Float32Array(n * 3); for (let i = 0; i < n; i++) { P[i * 3] = (Math.random() - .5) * 3; P[i * 3 + 1] = 50; P[i * 3 + 2] = BZ + Math.random() * (FZ - BZ); } const dg = this.dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(P, 3)); const du = new THREE.Points(dg, new THREE.PointsMaterial({ color: '#d8d0c0', size: .011, transparent: true, opacity: .75, depthWrite: false })); du.frustumCulled = false; s.add(du);
  }
  // men：自己排第一個。up 1 上樓、0 下樓；fl 樓層字；hurt 中彈被扶著走
  start({ men, up, fl, night, hurt, snd, T }, done) {
    Object.assign(this, { men, up, hurt, snd, done, T: T || (hurt ? 3.7 : 3.1), t: 0, sh: 0, st: 0, bang: 0, op: 0, over: 0, gT: .25 }); for (const m of men) { this.scene.add(m); m.visible = true; }
    const o = this.fl.material; o.map?.dispose(); o.map = sign(256, 256, '#f3efe2', '#22302c', [[fl[0], 104, 118], [fl[1], 206, 44]]); o.needsUpdate = true; this.win.color.set(night ? '#1b2836' : '#dbe8f2'); this.lw.intensity = night ? 1.2 : 9; this.lw.color.set(night ? '#7f9fc4' : '#dcebf7'); this.hemi.intensity = night ? .38 : .75; this.sky.color.set(night ? '#33465c' : '#dfe7ec'); this.nt = night;
    for (const d of this.doors) { d.rotation.y = 0; d.g.visible = false; } for (let i = 1; i < this.dp.length; i += 3) this.dp[i] = 50; this.update(0);
  }
  skip() { if (this.t > .45 && !this.over) this.t = Math.max(this.t, this.T - .3); }
  update(dt) {
    if (this.over) return; const T = this.T, c = this.cam, u = Math.min(1, (this.t += dt) / T), S = this.up, sn = this.snd, ahead = 2.15, s0 = -.35, s1 = LEN - 1.5, e = u < .12 ? u * u / .24 : u - .06, s = s0 + (s1 - s0) * e / .94, asp = innerWidth / innerHeight, ph = s * (this.hurt ? 4.1 : 5.2), bob = u < .97 ? 1 : 0;
    // 鏡頭看前面一小段路的方向，轉彎時不會突然甩過去
    const p = at(s, S), q = at(s + .9, S), r = at(s + 1.5, S), z2 = at(s + 2.15, S), hd = p.h * .12 + q.h * .24 + r.h * .32 + z2.h * .32, g = (p.g + q.g + r.g) / 3; this.sh = damp(this.sh, 0, 5, dt); const k = this.sh * .05;
    c.aspect = asp; c.fov = asp < 1 ? 66 : 54; c.updateProjectionMatrix(); c.position.set(p.x + Math.cos(ph) * .025 * bob, p.y + (this.hurt ? 1.28 : 1.62) + Math.abs(Math.sin(ph)) * .055 * bob + (Math.random() - .5) * k, p.z + (Math.random() - .5) * k);
    c.rotation.set(Math.atan(g) * (S ? .62 : .8) - (S ? .08 : .06) + (this.hurt ? .05 : 0), -hd, Math.sin(ph) * (this.hurt ? .055 : .014) * bob + (this.hurt ? Math.sin(this.t * 1.7) * .05 : 0), 'YXZ'); c.updateMatrixWorld();
    // 隊友：自己在前面一點，其他人再前面。轉彎過去的人看到側面
    const lead = this.men.length - 1; this.men.forEach((m, i) => { const a = Math.min(s + ahead + i * .95, LEN + 2.2), w = at(a, S), o = (i % 2 ? 1 : -1) * (i ? .3 : .24), f = w.h - hd, n = Math.atan2(Math.sin(f), Math.cos(f)), hp = Math.abs(Math.sin(ph + i * 1.3)); m.position.set(w.x + Math.cos(w.h) * o, w.y + (w.g ? Math.max(0, hp * .09 - .02) : hp * .06), w.z + Math.sin(w.h) * o); m.visible = a < LEN + 1.9; m.pose(Math.abs(n) < .85 ? 0 : 1, Math.abs(n) < .85 ? (Math.sin(ph + i * 1.3) > 0 ? 1 : -1) : n > 0 ? -1 : 1); m.m.rotation.z = Math.sin(ph + i) * .045; });
    // 腳步、樓下的槍聲、爆炸震下來的灰
    const w = ph / PI | 0; if (w !== this.st) { this.st = w; sn?.noise(.07, 520 + Math.random() * 260, 240, .07); sn?.noise(.05, 1700, 900, .018); } if ((this.gT -= dt) < 0) { this.gT = .09 + (Math.random() < .2 ? .5 : 0); sn?.noise(.08, 620, 260, .05); this.ld.userData.f = 1; }
    if (!this.bang && u > .3) { this.bang = 1; this.sh = 1; sn?.noise(.9, 240, 60, .3); for (let i = 0; i < this.dp.length; i += 3) this.dp[i + 1] = TOP + 2.7 + Math.random() * .5 - (Math.random() < .5 ? TOP * .6 : 0); } for (let i = 1; i < this.dp.length; i += 3) this.dp[i] -= dt * (1.3 + (i % 7) * .22); this.dg.attributes.position.needsUpdate = true;
    const fk = this.sh > .3 && Math.random() < .5 ? .25 : 1; this.tube.color.setScalar(fk * (this.nt ? .9 : 1.1)); this.lt.intensity = 6 * fk; this.lb.intensity = 3.4 * fk;
    // 門：帶頭的人到了就撞開，光照進來
    const D = this.doors[S ? 1 : 0], to = s + ahead + lead * .95 > LEN - .25; if (to && !this.op) { this.op = 1; D.g.visible = true; this.sh = .7; sn?.noise(.22, 900, 120, .32); sn?.tone(92, .25, .25, 'sine'); } if (to) D.rotation.y = damp(D.rotation.y, 1.75, 11, dt);
    const z = this.ld.userData; if (to) { this.ld.position.set(S ? X : -X, (S ? TOP : 0) + 1.5, FZ - .35); this.ld.color.set(this.nt ? '#8fb0d8' : '#fdf8ee'); this.ld.intensity = damp(this.ld.intensity, this.nt ? 3 : 7, 9, dt); } else { this.ld.position.set(S ? -X : X, (S ? -1 : TOP) + 1, .3); this.ld.color.set('#ffb25e'); this.ld.intensity = z.f ? 5 : 0; z.f = 0; }
    if (u >= 1) { this.over = 1; this.men.forEach(m => m.parent?.remove(m)); this.done?.(); }
  }
}
// 牆上的樓層字：露台那一處在二樓，其他照樓高算
export const floorOf = (k, S) => k === 'tywc' ? ['2F', '往露台'] : [`${Math.max(2, Math.round(S.H / 3.4))}F`, '往頂樓'];
