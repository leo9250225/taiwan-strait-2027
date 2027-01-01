// 照片貼合模型：外形照四視圖量出來，貼圖直接用照片（側面、俯視、背面各一個方向，車頭用斜角照反算鏡頭位置）
// 尺寸都用側面照的像素：u 往車尾、v 往下、x 往車右；k 是每像素幾公尺，g 是地面在照片上的高度
import * as THREE from 'three';
import { P as CAM } from './photo-fit.js';
const PI = Math.PI, TX = {}, loader = new THREE.TextureLoader();
// 圖還沒到之前先給一塊底色，不會黑一下
const blank = c => { const v = document.createElement('canvas'); v.width = v.height = 4; const g = v.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 4, 4); return v; };
export const photoTex = (url, rep) => TX[url] ||= (() => { let done; const w = new Promise(r => { done = r; }), t = loader.load(url, () => { t.dispose(); done(1); }, undefined, () => done(0)); t.image = blank(/\/c\//.test(url) ? '#8a857b' : /tree|pillbox|casuar|\/p\//.test(url) ? 'rgba(0,0,0,0)' : /z8|z20/.test(url) ? '#3a4048' : /\/(hf|harpm|tk3m|pac3m|sm2m|amraam|pl15|hq9m)|p8a|p3c|mk54|mh60|s70|e2k|kj6|kc46|tlam/.test(url) ? '#b4b9bc' : /sub093|ssn/.test(url) ? '#33373b' : /fujian|cvn/.test(url) ? '#7c8387' : '#5b6249'); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = /\/c\//.test(url) ? 2 : 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.wait = w; return t; })();
export const photoReady = () => Promise.all(Object.values(TX).map(t => t.wait));
// 進作戰地圖後，一張一張先抓好，開戰時就有了
let pre; export async function photoAhead() { if (pre) return; pre = 1; for (const k of ['m60a3', 'pillbox', 'casuar']) photoTex(`img/m/${k}.webp`); for (const k of 'm60a3 pillbox casuar man_tw grass tree wall1 wall2 roof brick fab sand paint steel skin lt2000 harp avenger ls2 himars gun20 z20 z8 altius df16 man_cn p3c p8a mk46 mk54 sub093 mh60r s70c e2k ssn774 kj600 cj10 tlam kc46 fujian cvn73 tk3m pac3m sm2m hf2 hf3 harpm amraam pl15 hq9m p/pac3 p/tk3 p/tk2 p/kee p/kh6 p/hq9b p/hq16 p/pgz09 p/phl16 p/s075 p/wbr p/jf1 p/ch p/kq p/s052 p/s055 p/s071 p/ccg p/lng p/tanker apron basalt p/boat p/ferry p/cargo p/rail c/wall c/roof c/ground c/forest c/basalt c/plant c/kin c/mat c/port c/oki'.split(' ')) { try { const r = await fetch(k[1] === '/' ? `img/${k}.webp` : `img/m/${k}.webp`, { priority: 'low' }); await r.arrayBuffer(); } catch { return; } } }
const MS = /^(hf\d|harpm|tk3m|pac3m|sm2m|amraam|pl15|hq9m)$/, MT = {}, mat = k => MT[k] ||= new THREE.MeshStandardMaterial({ map: photoTex(`img/m/${k}.webp`), roughness: MS.test(k) ? .5 : /altius|mk|cj10|tlam/.test(k) ? .5 : /p8a|p3c|e2k|kj6|kc46/.test(k) ? .56 : .74, metalness: .08, color: MS.test(k) ? new THREE.Color(.95, .95, .94) : /mh60|s70|fujian|cvn/.test(k) ? new THREE.Color(.8, .81, .82) : /p8a|p3c|e2k|kj6|kc46/.test(k) ? new THREE.Color(.62, .63, .64) : new THREE.Color(1.22, 1.22, 1.2) });
export class Kit {
  constructor(k, o) { Object.assign(this, { k, V: [], N: [], T: [] }, o); this.cam = CAM[k] || this.cam; }
  // 各方向的貼圖座標（格內 1000×562.5）
  side(p) { return [1000 + p[0], p[1]]; }
  top(p) { const t = this.t, u = t.rot ? t.c + p[2] / t.s : t.u0 + (p[0] - this.u0) * (t.u1 - t.u0) / (this.u1 - this.u0), v = t.rot ? t.v0 + (p[0] - this.u0) / t.s : t.c - p[2] * (t.u1 - t.u0) / (this.u1 - this.u0); return [1000 + u, 562.5 + v]; }
  rear(p) { const r = this.r; return [r.c + p[2] / r.s, 562.5 + r.g - (this.g - p[1]) / r.s]; }
  front(p) { const c = this.cam, X = [this.mir ? -Math.abs(p[2]) : p[2], this.g - p[1], p[0] - 500, 1], d = c.map(r => r[0] * X[0] + r[1] * X[1] + r[2] * X[2] + r[3]); return [d[0] / d[2], d[1] / d[2]]; }
  // p：[u, v, x]
  tri(a, b, c, n, o, na, nb, nc) {
    const m = o.map || (Math.abs(n[2]) > .62 || Math.abs(n[2]) >= Math.max(Math.abs(n[0]), Math.abs(n[1])) ? 'side' : n[1] < -.5 && Math.abs(n[1]) >= Math.abs(n[0]) * .8 ? (o.top || 'top') : n[0] < 0 && n[1] < .6 ? (o.f ? 'front' : 'side') : n[0] > 0 && n[1] < .6 ? (o.b || 'side') : 'dark');
    for (const [p, q] of [[a, na], [b, nb], [c, nc]]) { this.V.push(p[2] * this.K, ((this.y0 ?? this.g) - p[1]) * this.K, (p[0] - this.c0) * this.K); const w = q || n; this.N.push(w[2], -w[1], w[0]); const t = m === 'dark' ? (o.dk || this.dk) : Array.isArray(m) ? m : m === 'at' ? o.at(p, n) : this[m](p); this.T.push(Math.min(1999, Math.max(1, t[0])) / 2000, 1 - Math.min(1124, Math.max(1, t[1])) / 1125); }
  }
  quad(a, b, c, d, o = {}, ns) { const n = nrm(a, b, c); this.tri(a, b, c, n, o, ns?.[0], ns?.[1], ns?.[2]); this.tri(a, c, d, n, o, ns?.[0], ns?.[2], ns?.[3]); return this; }
  fin(a, b, c, d, o = { map: 'side' }) { return this.quad(a, b, c, d, o).quad(d, c, b, a, o); }
  // 側面輪廓往左右拉出厚度，邊緣倒角；tp：[v 上, v 下, 上緣內縮]
  ext(P, x0, x1, o = {}) {
    if (x0 > x1) [x0, x1] = [x1, x0]; const ar = P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); if (ar < 0) P = [...P].reverse(); const n = P.length, B = Math.min(o.bev ?? 3, (x1 - x0) / 3), I = P.map((p, i) => { const a = P[(i + n - 1) % n], c = P[(i + 1) % n], e = (q, r) => { const dx = r[0] - q[0], dy = r[1] - q[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; }, m = e(a, p), k = e(p, c), s = 1 / Math.max(.5, 1 + m[0] * k[0] + m[1] * k[1]); return [p[0] + (m[0] + k[0]) * B * s, p[1] + (m[1] + k[1]) * B * s]; });
    const X = (p, x) => { if (!o.tp) return [p[0], p[1], x]; const t = Math.min(1, Math.max(0, (o.tp[1] - p[1]) / (o.tp[1] - o.tp[0]))), md = o.both ? 0 : (x0 + x1) / 2; return [p[0], p[1], o.both ? x : md + (x - md) * (1 - t * o.tp[2])]; }, R = [[I, x0], [P, x0 + B], [P, x1 - B], [I, x1]];
    const S = THREE.ShapeUtils.triangulateShape(I.map(p => new THREE.Vector2(...p)), []); for (const [a, b, c] of S) { const L = [a, b, c].map(i => X(I[i], x0)), Q = [a, b, c].map(i => X(I[i], x1)); face(this, L, -1, o); face(this, Q, 1, o); }
    for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = X(R[r][0][i], R[r][1]), b = X(R[r][0][j], R[r][1]), c = X(R[r + 1][0][j], R[r + 1][1]), d = X(R[r + 1][0][i], R[r + 1][1]), e = [P[j][1] - P[i][1], -(P[j][0] - P[i][0]), 0]; const nn = nrm(a, b, c), fl = nn[0] * e[0] + nn[1] * e[1] + nn[2] * (r === 0 ? -1 : r === 2 ? 1 : 0) * .01 < 0; if (r === 1 && (o.f || o.b) && Math.abs(c[2] - b[2]) > 40) { const M = 6; for (let q = 0; q < M; q++) { const l = (s, t, w) => s.map((h, z) => h + (t[z] - h) * w), A = l(a, d, q / M), D = l(a, d, (q + 1) / M), E = l(b, c, q / M), F = l(b, c, (q + 1) / M); fl ? this.quad(D, F, E, A, o) : this.quad(A, E, F, D, o); } } else fl ? this.quad(d, c, b, a, o) : this.quad(a, b, c, d, o); }
    return this;
  }
  two(P, a, b, o) { return this.ext(P, -b, -a, o).ext(P, a, b, o); }
  // 圓管：兩端是 [u, v, x]
  tub(a, b, r, o = {}, r2 = r) {
    const d = b.map((q, i) => q - a[i]), l = Math.hypot(...d), w = d.map(q => q / l), h = Math.abs(w[2]) < .9 ? [0, 0, 1] : [0, 1, 0], s = crs(w, h).map((q, _, A) => q / Math.hypot(...A)), t = crs(w, s), n = o.n || 18, pt = (c, R, i) => { const A = i / n * 2 * PI; return c.map((q, z) => q + (s[z] * Math.cos(A) + t[z] * Math.sin(A)) * R); }, nn = i => { const A = i / n * 2 * PI; return s.map((q, z) => q * Math.cos(A) + t[z] * Math.sin(A)); };
    for (let i = 0; i < n; i++) { const p = [pt(a, r, i), pt(b, r2, i), pt(b, r2, i + 1), pt(a, r, i + 1)], N = [nn(i), nn(i), nn(i + 1), nn(i + 1)], m = nn(i + .5); const O = o.map ? o : { ...o }, f = nrm(p[0], p[1], p[2]); if (f[0] * m[0] + f[1] * m[1] + f[2] * m[2] > 0) this.quad(p[0], p[1], p[2], p[3], O, N); else this.quad(p[3], p[2], p[1], p[0], O, [N[3], N[2], N[1], N[0]]); if (!o.open) for (const [c, R, g] of [[a, r, -1], [b, r2, 1]]) { const T = [c, pt(c, R, i), pt(c, R, i + 1)], F = w.map(q => q * g); fit(this, T, F, { ...o, map: o.cap ?? o.map }); } } return this;
  }
  // 輪胎：胎面深色、圓肩，兩側貼照片上的輪框
  wheel(u, v, r, a, b) { for (const s of [-1, 1]) { const n = 26, x0 = a * s, x1 = b * s, rb = [this.side([u + r * .82, v, 0])], dk = rb[0], R = [[x0, r * .9], [x0 + (x1 - x0) * .22, r], [x0 + (x1 - x0) * .78, r], [x1, r * .9]]; for (let i = 0; i < n; i++) { const A = i / n * 2 * PI, B = (i + 1) / n * 2 * PI, p = (q, w) => [u + Math.cos(w) * q[1], v + Math.sin(w) * q[1], q[0]], m = w => [Math.cos(w), Math.sin(w), 0], c = Math.cos((A + B) / 2), d = Math.sin((A + B) / 2); for (let j = 0; j < 3; j++) fit4(this, [p(R[j], A), p(R[j + 1], A), p(R[j + 1], B), p(R[j], B)], [c, d, j === 0 ? -s * .6 : j === 2 ? s * .6 : 0], { map: dk }, [m(A), m(A), m(B), m(B)]); fit(this, [p([x0, r * .9], A), [u, v, x0], p([x0, r * .9], B)], [0, 0, -s], { map: dk }); const hub = [u, v, x1 - s * (b - a) * .3]; fit(this, [[u + Math.cos(A) * r * .56, v + Math.sin(A) * r * .56, x1 - s * (b - a) * .22], hub, [u + Math.cos(B) * r * .56, v + Math.sin(B) * r * .56, x1 - s * (b - a) * .22]], [0, 0, s], { map: 'side' }); fit4(this, [p(R[3], A), [u + Math.cos(A) * r * .56, v + Math.sin(A) * r * .56, x1 - s * (b - a) * .22], [u + Math.cos(B) * r * .56, v + Math.sin(B) * r * .56, x1 - s * (b - a) * .22], p(R[3], B)], [0, 0, s], { map: 'side' }); } } return this; }
  // 機身：沿 u 排斷面 [u, 上, 下, 半寬, 方圓指數]
  loft(S, o = {}) { const n = o.n || 28, sub = o.sub || 4, Q = []; for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < sub; j++) { const t = j / sub, a = S[Math.max(0, i - 1)], b = S[i], c = S[i + 1], d = S[Math.min(S.length - 1, i + 2)]; Q.push(b.map((_, q) => { const m0 = (c[q] - a[q]) / (c[0] - a[0] || 1) * (c[0] - b[0]), m1 = (d[q] - b[q]) / (d[0] - b[0] || 1) * (c[0] - b[0]), T = t * t, U = T * t; return q ? (2 * U - 3 * T + 1) * b[q] + (U - 2 * T + t) * m0 + (3 * T - 2 * U) * c[q] + (U - T) * m1 : b[0] + (c[0] - b[0]) * t; })); } Q.push(S.at(-1)); const x = o.x || 0, p = (s, i) => { const A = i / n * 2 * PI, C = Math.cos(A), D = Math.sin(A), e = 2 / (s[4] || 2.6), f = q => Math.sign(q) * Math.abs(q) ** e; return [s[0], (s[1] + s[2]) / 2 + f(D) * (s[2] - s[1]) / 2, x + f(C) * s[3]]; }, NN = Q.map((s, q) => Array.from({ length: n + 1 }, (_, i) => { const a = p(Q[Math.max(0, q - 1)], i), b = p(Q[Math.min(Q.length - 1, q + 1)], i), c = p(s, i - .5), d = p(s, i + .5), N = crs(b.map((z, w) => z - a[w]), d.map((z, w) => z - c[w])), l = Math.hypot(...N) || 1, r = p(s, i), g = N[1] * (r[1] - (s[1] + s[2]) / 2) + N[2] * (r[2] - x) < 0 ? -1 : 1; return N.map(z => z / l * g); }));
    for (let q = 0; q < Q.length - 1; q++) for (let i = 0; i < n; i++) { const N = [NN[q][i], NN[q + 1][i], NN[q + 1][i + 1], NN[q][i + 1]], m = [0, 1, 2].map(z => N.reduce((s, w) => s + w[z], 0)), O = { ...o }; if (!o.map) { const l = Math.hypot(...m), w = m.map(z => z / l); O.map = o.at ? 'at' : o.nose && w[0] < -.45 && Q[q][0] < o.nose ? 'front' : w[1] > .75 ? 'side' : w[1] < -.86 && o.top !== 'side' ? 'top' : 'side'; } fit4(this, [p(Q[q], i), p(Q[q + 1], i), p(Q[q + 1], i + 1), p(Q[q], i + 1)], m, O, N); } return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.T, 2)); this.V = []; this.N = []; this.T = []; return g; }
  at(u, v, x = 0) { return new THREE.Vector3(x * this.K, ((this.y0 ?? this.g) - v) * this.K, (u - this.c0) * this.K); }
}
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// 座標系 (u, v 往下, x) 是左手系，法線方向要反過來
const nrm = (a, b, c) => { const n = crs(b.map((q, i) => q - a[i]), c.map((q, i) => q - a[i])), l = Math.hypot(...n) || 1; return n.map(q => q / l); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const fit = (k, T, F, o) => { const n = nrm(...T); dot(n, F) < 0 ? k.tri(T[2], T[1], T[0], n.map(q => -q), o) : k.tri(...T, n, o); };
export const fit4 = (k, Q, F, o, N) => { const n = nrm(Q[0], Q[1], Q[2]); let m = n; if (Math.hypot(...crs(Q[1].map((q, i) => q - Q[0][i]), Q[2].map((q, i) => q - Q[0][i]))) < 1e-6) m = nrm(Q[0], Q[2], Q[3]); dot(m, F) < 0 ? k.quad(Q[3], Q[2], Q[1], Q[0], o, N && [N[3], N[2], N[1], N[0]]) : k.quad(...Q, o, N); };
const face = (k, T, s, o) => fit(k, T, [0, 0, s], o);
const GC = {}, NOLOD = () => { };
// parts(kit) 依序回傳 { hull, turret, gun }；o.p 俯仰軸、o.y 迴轉軸（側面座標）
export function photoRig(k, o) {
  const G = GC[k] ||= (() => { const q = new Kit(k, o); o.hull(q); const h = q.geo(); o.turret?.(q); const t = q.geo(); o.gun?.(q); const g = q.geo(); return { h, t, g, y: q.at(...o.y, 0), p: q.at(...o.p, 0) }; })(), M = mat(k), r = new THREE.Group(), put = (g, p, d) => { const m = new THREE.Mesh(g, M); m.castShadow = m.receiveShadow = true; m.position.copy(d); p.add(m); return m; }, Z = new THREE.Vector3();
  put(G.h, r, Z); const t = r.turret = new THREE.Group(); t.position.copy(G.y); r.add(t); put(G.t, t, G.y.clone().negate()); const g = r.gun = new THREE.Group(); g.position.copy(G.p).sub(G.y); t.add(g); const lift = r.lift = o.lift || 0, i = new THREE.Group(); i.rotation.x = -lift; g.add(i); put(G.g, i, G.p.clone().negate()); g.rotation.x = lift; r.launch = g; r.lod = NOLOD; r.wait = M.map.wait; return r;
}
export function photoMesh(k, o, name = 'hull') { const G = GC[k + name] ||= (() => { const q = new Kit(k, o); o[name](q); return q.geo(); })(), m = new THREE.Mesh(G, mat(k)); m.castShadow = m.receiveShadow = true; m.wait = m.material.map.wait; return m; }
// 機翼：每站 [離中線, 側面高度, 前緣, 後緣, 半厚, 俯視圖 v, 俯視圖前緣, 俯視圖後緣]
export function foil(q, s, S) {
  const C = [[0, 0], [.02, .42], [.1, .8], [.35, 1], [.7, .6], [1, .05]], N = 5, mix = (a, b, t) => a.map((h, i) => h + (b[i] - h) * t), R = []; for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < N; j++) R.push(mix(S[i], S[i + 1], j / N)); R.push(S.at(-1));
  for (let i = 0; i < R.length - 1; i++) for (let c = 0; c < C.length - 1; c++) for (const w of [-1, 1]) {
    const A = R[i], B = R[i + 1], pt = (r, k) => [r[2] + (r[3] - r[2]) * C[k][0], r[1] + w * r[4] * C[k][1], r[0] * s], at = p => { const t = (Math.abs(p[2]) - A[0]) / (B[0] - A[0]), r = mix(A, B, t), f = .05 + .9 * (p[0] - r[2]) / (r[3] - r[2] || 1); const e = [r[6] + (r[7] - r[6]) * f, r[5]], z = q.tm ? q.tm(e) : e; return [1000 + z[0], 562.5 + z[1]]; };
    fit4(q, [pt(A, c), pt(A, c + 1), pt(B, c + 1), pt(B, c)], [c ? 0 : -.5, w, 0], { map: 'at', at });
  }
}
