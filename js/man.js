// 照片士兵：從照片去背，依輪廓鼓出厚度做成立體人像；依觀看方向換成正斜面、側面或背面。原點在腳底，面向 -z
import * as THREE from 'three';
import { photoTex } from './photo.js';
import { MEN } from './man-fit.js';
const C = {}, PI = Math.PI;
// 由去背的輪廓算出厚度：離邊緣越遠越厚
function relief(img, o, u) {
  const [x0, w, h, cx] = u, G = 9, nx = Math.ceil(w / G), ny = Math.ceil(h / G), c = document.createElement('canvas'); c.width = nx; c.height = ny; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, x0, o.h - 2 - h, w, h, 0, 0, nx, ny); const a = g.getImageData(0, 0, nx, ny).data, at = (i, j) => i >= 0 && j >= 0 && i < nx && j < ny && a[(j * nx + i) * 4 + 3] > 110 ? 1 : 0;
  let D = new Float32Array(nx * ny); for (let i = 0; i < D.length; i++) D[i] = at(i % nx, i / nx | 0) * 99; const d = (i, j) => i < 0 || j < 0 || i >= nx || j >= ny ? 0 : D[j * nx + i]; for (let k = 0; k < 2; k++) for (let q = 0; q < D.length; q++) { const n = k ? D.length - 1 - q : q, i = n % nx, j = n / nx | 0, s = k ? 1 : -1; D[n] = Math.min(D[n], d(i + s, j) + 1, d(i, j + s) + 1, d(i + s, j + s) + 1.4, d(i - s, j + s) + 1.4); }
  const K = o.m / o.hh, z = (i, j) => Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, d(i, j) / 9)) ** 2)) * .17, P = [], N = [], T = [], I = [], id = new Int32Array((nx + 1) * (ny + 1)).fill(-1), zv = (i, j) => (z(i, j) + z(i - 1, j) + z(i, j - 1) + z(i - 1, j - 1)) / 4;
  const v = (i, j) => { const n = j * (nx + 1) + i; if (id[n] < 0) { id[n] = P.length / 3; P.push((i * w / nx - cx) * K, (h - j * h / ny) * K, zv(i, j)); const s = G * K * 2, X = (zv(i - 1, j) - zv(i + 1, j)) / s, Y = (zv(i, j + 1) - zv(i, j - 1)) / s, l = Math.hypot(X * .6, Y * .6 + .45, 1); N.push(X * .6 / l, (Y * .6 + .45) / l, 1 / l); T.push((x0 + i * w / nx) / o.w, (2 + h - j * h / ny) / o.h); } return id[n]; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let k = 0; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) k += at(i + x, j + y); if (!k) continue; const p = v(i, j), q = v(i + 1, j), r = v(i + 1, j + 1), s = v(i, j + 1); I.push(p, s, q, q, s, r); }
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); b.setIndex(I); return b;
}
const kit = k => C[k] ||= (() => { const o = { ...MEN[k] }; o.hh = Math.max(...o.u.map(u => u[2])); const t = photoTex(`img/m/man_${k}.webp`), m = new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, roughness: .95, color: k === 'cna' || k === 'cnz' ? new THREE.Color(1.25, 1.27, 1.3) : k === 'twa' || k === 'twz' || k === 'jpz' || k === 'jpa' || k === 'jpr' ? new THREE.Color(.82, .84, .74) : k === 'cnr' ? new THREE.Color(.8, .86, .98) : new THREE.Color(.66, .68, .55), envMapIntensity: .45, side: 2 }); m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }; return { m, g: t.wait.then(v => v ? o.u.map(u => relief(t.image, o, u)) : null) }; })();
const A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
// k：tw 刺針射手、us 美軍陸戰隊、jp 陸上自衛隊觀測手、cn 解放軍陸戰隊；hold 固定一個視角（0 正斜面 1 側面 2 背面）
const DIM = {};
// 自己那名士兵：沿著人形描一圈細亮線
const rimOf = m => { const c = m.clone(); c.alphaTest = 0; c.onBeforeCompile = q => { m.onBeforeCompile(q); q.fragmentShader = q.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
vec2 px=1./vec2(textureSize(map,0));float a0=diffuseColor.a,a1=0.;for(int i=0;i<12;i++){float t=float(i)*.5236;a1=max(a1,texture2D(map,vMapUv+vec2(cos(t),sin(t))*px*8.).a);}if(a0<.5&&a1<.5)discard;float rim=a0<.5?1.:0.;diffuseColor.a=1.;`).replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif(rim>.5)gl_FragColor=vec4(.36,.8,1.,1.);'); }; c.customProgramCacheKey = () => 'manrim'; return c; };
export function photoMan(k, x = 0, z = 0, a = 0, o = {}) {
  const r = new THREE.Group(), c = kit(k); r.position.set(x, 0, z); r.rotation.y = a; const f = new THREE.Group(); r.add(f); let V = [], cur = o.hold ?? 2;
  const turn = (_, __, cam) => {
    r.getWorldPosition(A); B.setFromMatrixPosition(cam.matrixWorld).sub(A); const y = Math.atan2(B.x, B.z); r.getWorldQuaternion(Q); const w = E.setFromQuaternion(Q, 'YXZ').y; let d = y - w; d = Math.atan2(Math.sin(d), Math.cos(d)); f.rotation.y = d; // d = 0 是從背後看
    if (o.hold == null) { const n = Math.abs(d), h = .12; let t = cur; if (n < .95 - h || (cur === 2 && n < .95 + h)) t = 2; else if (n < 2.1 - h || (cur === 1 && n < 2.1 + h)) t = 1; else t = 0; cur = t; }
    // 側面照是臉朝左；從右邊看就左右翻
    f.scale.x = r.flip ?? (cur === 1 && d > 0 ? -1 : 1); V.forEach((q, i) => { q.visible = i === cur; }); f.updateMatrix(); f.updateMatrixWorld(true);
  };
  r.set = (n, flip) => { cur = n; r.flip = flip; V.forEach((q, i) => { q.visible = i === cur; }); };
  r.wait = c.g.then(G => { if (!G) return; const cm = o.rim ? c.rim ||= rimOf(c.m) : o.dim ? DIM[k] ||= Object.assign(c.m.clone(), { onBeforeCompile: c.m.onBeforeCompile, customProgramCacheKey: c.m.customProgramCacheKey }) : c.m; if (o.dim) cm.color.setScalar(c.m.color.r * o.dim); V = G.map((g, i) => { const m = new THREE.Mesh(g, cm); m.castShadow = true; m.receiveShadow = false; m.visible = i === cur; m.onBeforeRender = turn; f.add(m); return m; }); }); return r;
}
