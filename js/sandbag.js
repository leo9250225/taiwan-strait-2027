// 沙包：麻布袋兩片縫合，四周有外翻的縫邊、粗棉線針腳和拉扯的皺褶。每一袋都壓在下面那幾袋上，照高低凹陷變形，沒有兩袋一樣
import * as THREE from 'three';
const rnd = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const TB = Float32Array.from({ length: 65536 }, (_, i) => { const n = Math.sin((i & 255) * 127.1 + (i >> 8) * 311.7) * 43758.5453; return n - Math.floor(n); });
const noise = (x, y, p = 256) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a, b) => TB[((b % p + p) % p & 255) << 8 | (a % p + p) % p & 255]; return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// 粗麻布：半公尺一張，經緯線一上一下，粗細不一，夾著粗節與污漬
let MT; const cloth = () => MT ||= (() => {
  const N = 512, TH = 64, H = new Float32Array(N * N), A = new Float32Array(N * N), per = N / TH;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = x / per + (noise(x / 64, y / 64, 8) - .5) * .9, Y = y / per + (noise(x / 64 + 31, y / 64, 8) - .5) * .9, i = Math.floor(X), j = Math.floor(Y), fx = X - i - .5, fy = Y - j - .5, up = (i + j) & 1;
    const wa = .34 + .13 * noise(((i % TH) + TH) % TH * 3.7, y / 26), wb = .34 + .13 * noise(x / 26, ((j % TH) + TH) % TH * 5.1), a = Math.max(0, 1 - (fx / wa) ** 2), b = Math.max(0, 1 - (fy / wb) ** 2), ha = Math.sqrt(a) * (up ? 1 : .45), hb = Math.sqrt(b) * (up ? .45 : 1), top = Math.max(ha, hb);
    const tone = ha > hb ? TB[((i % TH) + TH) % TH] : TB[2560 + ((j % TH) + TH) % TH], fz = TB[(x * 7 + y * 131) & 65535];
    H[y * N + x] = top * 1.5; A[y * N + x] = (.34 + top * .5) * (.82 + tone * .3) + (fz - .5) * .1;
  }
  const cv = f => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), I = g.createImageData(N, N); for (let i = 0; i < N * N; i++) { const q = f(i); I.data[i * 4] = q[0]; I.data[i * 4 + 1] = q[1]; I.data[i * 4 + 2] = q[2]; I.data[i * 4 + 3] = 255; } g.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const map = cv(i => { const x = i % N, y = i / N | 0, d = noise(x / 128 + 5, y / 128 + 7, 4) * .6 + noise(x / 32, y / 32, 16) * .4, m = .8 + d * .4, a = A[i] * m * 1.25; return [a * 232, a * 214, a * 176]; }); map.colorSpace = THREE.SRGBColorSpace;
  const nm = cv(i => { const x = i % N, y = i / N | 0, h = (a, b) => H[(b + N) % N * N + (a + N) % N], dx = h(x - 1, y) - h(x + 1, y), dy = h(x, y - 1) - h(x, y + 1), l = Math.hypot(dx, dy, 1); return [(dx / l * .5 + .5) * 255, (-dy / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255]; });
  return new THREE.MeshStandardMaterial({ map, normalMap: nm, normalScale: new THREE.Vector2(.9, .9), roughness: 1, metalness: 0, vertexColors: true, side: 2 });
})();
// 牆腳的地面陰影
let SM; const shade = () => SM ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), I = g.createImageData(64, 64), e = t => clamp(Math.min(t, 1 - t) / .32, 0, 1); for (let i = 0; i < 4096; i++) { const a = e((i % 64) / 63), b = e((i >> 6) / 63); I.data[i * 4 + 3] = 165 * a * a * (3 - 2 * a) * b * b * (3 - 2 * b); } g.putImageData(I, 0, 0); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }); })();
const LX = .33, DZ = .195, LIP = .02, UP = .082, DN = .066;
// 由邊往內的取樣位置（公尺）：縫邊附近密，中間疏
const line = (half, mid, lo) => { const e = lo ? [0, .02, .055] : [0, .011, .02, .028, .043, .068, .1], o = e.map(d => -1 + d / half), k = o.at(-1), m = Array.from({ length: mid }, (_, i) => k - 2 * k * (i + 1) / (mid + 1)); return [...o, ...m, ...o.map(v => -v).reverse()]; };
// 遠看用的中等格子
const MD = [[-1, -.94, -.86, -.7, -.45, -.15, .15, .45, .7, .84, .92, 1], [-1, -.9, -.76, -.45, 0, .45, .76, .9, 1]];
const HI = [line(LX, 17), line(DZ, 5)], LO = [line(LX, 6, 1), line(DZ, 3, 1)];
const dome = d => { const t = clamp(d / .105, 0, 1); return Math.sqrt(1 - (1 - t) ** 2); };
// 一堆沙包：一袋一袋往上放，記住每一格目前的高度，後放的照著下面的起伏變形
class Pile {
  constructor(seed, tone, CE = .025) { Object.assign(this, { R: rnd(seed), tone, CE, H: new Map(), P: [], T: [], C: [], I: [], V: 0 }); }
  key(x, z) { return (Math.round(x / this.CE) + 1e5) * 4e5 + Math.round(z / this.CE) + 1e5; }
  // 下面有東西就回傳高度，沒有就當成地面 g
  at(x, z, g) { return Math.max(g, this.H.get(this.key(x, z)) ?? -1e9); }
  // x0、z0 位置，r 轉角，row 第幾層，d 精細度（2 近看、1 遠看有針腳、0 背面），k 放大，g 地面高度
  put(x0, z0, r, row, d, k = 1, g = 0) {
    const R = this.R, C = this.C, e3 = .03 * k, Hs = (x, z) => (this.at(x, z, g) * 2 + this.at(x + e3, z, g) + this.at(x - e3, z, g) + this.at(x, z + e3, g) + this.at(x, z - e3, g)) / 6;
    const q = R() * 200, cr = Math.cos(r), sr = Math.sin(r), s = (.95 + R() * .1) * k, fat = .9 + R() * .22, tip = (R() - .5) * .05 * k, dry = R(), W = (a, c) => { const x = a * LX * s * (1 - .055 * (1 - c * c)) * (1 + (noise(c * 1.6 + q, 3) - .5) * .07), z = c * DZ * s * (1 - .05 * (1 - a * a)) * (1 + (noise(a * 2.2 + q, 9) - .5) * .15); return [x0 + cr * x + sr * z, z0 - sr * x + cr * z]; };
    let y0 = 0, n = 0; for (let a = -.7; a < .8; a += .35) for (let c = -.6; c < .7; c += .4) { y0 += Hs(...W(a, c)); n++; } y0 = y0 / n + DN * k * .86;
    // 一點的位置：先算枕頭形，再照下面的高低壓陷
    const at3 = (a, c, up) => {
      const [u, w] = W(a, c), da = (1 - Math.abs(a)) * LX, dc = (1 - Math.abs(c)) * DZ, mouth = a > 0 ? LIP * 1.7 : LIP, ia = da - mouth, ic = dc - LIP, d = Math.min(ia, ic), f = dome(Math.max(0, ia)) * dome(Math.max(0, ic)), e = ia < ic ? c * DZ : a * LX, kk = Math.exp(-Math.max(0, d) / .036), ph = e / .043 + noise(e * 14 + q, 5) * 1.7, pk = Math.sin(ph * 6.283), fold = (1 - Math.abs(noise(a * 2.2 + q, c * 5 + 40) * 2 - 1)) ** 6;
      const lump = (noise(a * 2.6 + q, c * 1.9 + 11) - .5) * .034 + (noise(a * 7 + q, c * 4.6 + 21) - .5) * .012, sg = up ? 1 : -1; let y = sg * f * ((up ? UP * fat : DN) + lump) + sg * f * kk * pk * .011 - sg * f * fold * .012; if (d < 0) y += sg * .0028 + pk * .0055 - Math.min(.02, -d) * .55; y = y0 + tip * a + y * k;
      const h = Hs(u, w), yb = y0 + tip * a - f * DN * k, push = yb < h ? h - yb : -Math.min(.03 * k, (yb - h) * .45) * f; y = up ? y + push * (push > 0 ? .75 : .55) : f > .02 ? Math.max(y + push, h - .012 * k) : y + push * .75;
      const groove = kk * (pk < 0 ? -pk : 0) * .3 + fold * .22, side = up ? .56 + .44 * f * f : .46 - .32 * f; return [u, y, w, clamp(side * (1 - groove) * (d < 0 ? 1.12 : 1), .1, 1.1)];
    };
    const [A, B] = d === 2 ? HI : d ? MD : LO, na = A.length, nc = B.length, t = this.tone * (.84 + R() * .26) * (row === 0 ? .74 : row === 1 ? .9 : 1), hue = dry < .25 ? [.93, .95, .9] : dry < .5 ? [1.04, .99, .88] : [1, .98, .94], topY = [], I = this.I;
    const vert = (p, u, v, j) => { this.P.push(p[0], p[1], p[2]); this.T.push(u, v); const m = clamp(noise(u * 1.3 + 60, v * 1.3 + p[1] * 3) * 1.7 - .72 + (row ? 0 : .25), 0, 1); C.push(j * hue[0] * (1 - m * .34), j * hue[1] * (1 - m * .42), j * hue[2] * (1 - m * .52)); return this.V++; };
    for (const up of [1, 0]) {
      const b = this.V, L = B.map(c => A.map(a => at3(a, c, up))), D = (p, o) => Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]) / k; if (up) topY.push(...L.flat());
      const mu = L.map(r => { let j = 0; return r.map((p, i) => j += i ? D(p, r[i - 1]) : 0); }), mv = A.map((_, i) => { let l = 0; return B.map((_, j) => l += j ? D(L[j][i], L[j - 1][i]) : 0); });
      for (let j = 0; j < nc; j++) for (let i = 0; i < na; i++) vert(L[j][i], (mu[j][i] - mu[j][na >> 1]) * 2 + q, (mv[i][j] - mv[i][nc >> 1]) * 2 + q * .7, L[j][i][3] * t);
      for (let j = 0; j < nc - 1; j++) for (let i = 0; i < na - 1; i++) { const p = b + j * na + i, o = p + na; up ? I.push(p, o, p + 1, p + 1, o, o + 1) : I.push(p, p + 1, o, p + 1, o + 1, o); }
    }
    // 針腳：沿著縫邊一針一針的粗棉線，袋口那端縫兩道
    if (d) {
      const wd = (d === 2 ? .0032 : .0055) * k, gap = d === 2 ? .027 : .05, ln = gap * .63, st = (a0, c0, a1, c1) => { const p = at3(a0, c0, 1), o = at3(a1, c1, 1), dx = o[0] - p[0], dz = o[2] - p[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * wd, nz = dx / l * wd, b = this.V; for (const [g, e] of [[p, -1], [p, 0], [p, 1], [o, -1], [o, 0], [o, 1]]) vert([g[0] + nx * e, g[1] + (e ? .001 : .0045) * k, g[2] + nz * e], .1, .1, 1.32 * t); I.push(b, b + 1, b + 3, b + 1, b + 4, b + 3, b + 1, b + 2, b + 4, b + 2, b + 5, b + 4); };
      for (const c of [1, -1]) { const v = c * (1 - .013 / DZ); for (let x = -LX + .02; x < LX - .03; x += gap) st(x / LX, v, (x + ln) / LX, v); } for (const [a, m] of d === 2 ? [[-1, .013], [1, .012], [1, .026]] : [[-1, .013], [1, .013]]) { const v = a * (1 - m / LX); for (let z = -DZ + .018; z < DZ - .03; z += gap) st(v, z / DZ, v, (z + ln) / DZ); }
    }
    // 更新高度，給上面那一層壓
    const n9 = d === 2 ? 1 : 2; for (const p of topY) for (let e = -n9; e <= n9; e++) for (let j = -n9; j <= n9; j++) { const i = this.key(p[0] + e * this.CE, p[2] + j * this.CE); if (!(this.H.get(i) >= p[1])) this.H.set(i, p[1]); }
  }
  mesh() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.T, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setIndex(this.I); g.computeVertexNormals(); const m = new THREE.Mesh(g, cloth()); m.castShadow = m.receiveShadow = true; return m; }
}
// walls：[x, z, 轉角, 長（公尺）, 層數]。tone 整體明暗
export function sandbags(walls, seed = 7, tone = 1) {
  const L = new Pile(seed, tone), R = L.R;
  for (const [wx, wz, wa, len, rows] of walls) {
    const ca = Math.cos(wa), sa = Math.sin(wa), put = (u, w, r, j, d) => L.put(wx + ca * u + sa * w, wz - sa * u + ca * w, r + wa, j, d);
    for (let j = 0; j < rows; j++) { const head = j % 3 === 2, st = head ? .365 : .61, n = Math.max(1, Math.round((len - j * .1) / st)), o = head ? 0 : j % 3 ? st * .25 : -st * .25; for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * st + o + (R() - .5) * .05; if (j === rows - 1 && R() < .2) continue; if (head) put(u, (R() - .5) * .05, (R() < .5 ? 1 : -1) * Math.PI / 2 + (R() - .5) * .16, j, 2); else for (const w of [-.185, .185]) put(u + (w > 0 ? 0 : .12), w + (R() - .5) * .045, (R() - .5) * .13 + (R() < .5 ? Math.PI : 0), j, w > 0 || j === rows - 1 ? 2 : 0); } }
    for (let i = 0; i < 2; i++) put((R() < .5 ? -1 : 1) * (len / 2 + .3 + R() * .2), (R() - .3) * .7, R() * 3, 0, 2);
  }
  const o = new THREE.Group(); o.add(L.mesh()); for (const [x, z, a, l] of walls) { const e = new THREE.Mesh(new THREE.PlaneGeometry(l + 1.3, 1.9).rotateX(-Math.PI / 2), shade()); e.position.set(x, .012, z + .06); e.rotation.y = a; e.renderOrder = -1; o.add(e); } return o;
}
// 飛彈陣地與刺針組的弧形掩體：list 是每袋的位置矩陣，由下往上疊；lo 遠看用
export function pileOf(list, lo) {
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), e = new THREE.Euler(), B = list.map(m => { m.decompose(p, q, s); e.setFromQuaternion(q, 'YXZ'); return [p.x, p.y, p.z, e.y, s.x]; }), k = B[0]?.[4] || 1, L = new Pile(31, lo ? .8 : .7, (lo ? .05 : .025) * k);
  // 這一袋下面沒有別的袋子就是第一層：地面高度由位置推回來
  B.sort((a, b) => a[1] - b[1]); for (const [x, y, z, r, k] of B) { const low = !L.H.has(L.key(x, z)); L.put(x, z, r, low ? 0 : 2, lo ? 1 : 2, k, low ? y - .1 * k : y - .3 * k); }
  return L.mesh();
}
