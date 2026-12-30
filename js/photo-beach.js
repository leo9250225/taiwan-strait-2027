// 金門海灘的碉堡與木麻黃：照片正面投影到立體外形上，草和沙包用去背的邊
import * as THREE from 'three';
import { photoTex } from './photo.js';
const M = {}, S = .0088, U = x => (x - 80) / 1840, V = y => 1 - (y - 120) / 860;
const mat = (k, a) => M[k + a] ||= new THREE.MeshStandardMaterial({ map: photoTex(`img/m/${k}.webp`), side: 2, roughness: 1, metalness: 0, alphaTest: a, envMapIntensity: .6 });
// 碉堡：正面朝 -z，寬 13 公尺；背面沒有射口，只貼混凝土
let PB; function pillbox() {
  if (PB) return PB; const P = [], T = [], X = y => (930 - y) * S, tri = (...q) => { for (const [x, y, z, u, v] of q) { P.push(x, y, z); T.push(u, v); } }, quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  // 環：[圖上高度, 半寬（圖上像素）, 前後半徑比]
  const R = [[960, 752], [405, 750], [312, 640], [262, 560], [215, 330]], N = 28, pt = (r, i) => { const [y, w] = R[r], a = i / N * Math.PI * 2, c = Math.sin(a), d = -Math.cos(a), e = (s, k) => Math.sign(s) * Math.abs(s) ** k, x = e(c, .62) * w, back = d > .05; return [x * S, X(y), e(d, .62) * w * S * .82, U(1000 + x * .985), V(back && r < 2 ? r ? 410 : 610 : y > 935 ? 935 : y)]; };
  for (let r = 0; r < R.length - 1; r++) for (let i = 0; i < N; i++) quad(pt(r, i), pt(r, i + 1), pt(r + 1, i + 1), pt(r + 1, i));
  const o = [0, X(200), 0, U(1000), V(250)]; for (let i = 0; i < N; i++) tri(pt(4, i), pt(4, i + 1), o);
  // 頂上的草、牆腳的沙包：立牌
  const fl = (x0, x1, y0, y1, z) => quad([(x0 - 1000) * S, X(y1), z, U(x0), V(y1)], [(x1 - 1000) * S, X(y1), z, U(x1), V(y1)], [(x1 - 1000) * S, X(y0), z, U(x1), V(y0)], [(x0 - 1000) * S, X(y0), z, U(x0), V(y0)]);
  fl(340, 1660, 125, 330, -3); fl(340, 1660, 125, 330, .4); fl(340, 1660, 125, 330, 3); for (const a of [-3, 3]) quad([a, X(330), -4, U(380), V(320)], [a, X(330), 4, U(1200), V(320)], [a, X(130), 4, U(1200), V(130)], [a, X(130), -4, U(380), V(130)]); fl(500, 1490, 848, 976, -752 * S * .82 - .55);
  PB = new THREE.BufferGeometry(); PB.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); PB.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); PB.computeVertexNormals(); return PB;
}
const inst = (g, geo, m, L) => { const o = new THREE.InstancedMesh(geo, m, L.length), q = new THREE.Matrix4(), e = new THREE.Euler(), r = new THREE.Quaternion(); L.forEach(([x, y, z, s, a], i) => o.setMatrixAt(i, q.compose(new THREE.Vector3(x, y, z), r.setFromEuler(e.set(0, a, 0)), new THREE.Vector3(s, s, s)))); o.castShadow = true; o.receiveShadow = geo === PB; o.frustumCulled = false; o.userData.keep = 1; g.add(o); return o; };
// L：[x, y, z, 大小, 轉角]
export const pillboxes = (g, L) => inst(g, pillbox(), (m => { m.color.setScalar(1.3); return m; })(mat('pillbox', .4)), L);
let CT; const tree = () => { if (CT) return CT; const P = [], N = [], T = [], w = .6455 / 2; for (let i = 0; i < 3; i++) { const A = i * Math.PI / 3 + .2, c = Math.cos(A), s = Math.sin(A), v = [[-w, -.01, 0, 0], [w, -.01, 1, 0], [w, 1, 1, 1], [-w, 1, 0, 1]]; for (const j of [0, 1, 2, 0, 2, 3]) { const [x, y, a, b] = v[j]; P.push((x + .02) * c, y, (x + .02) * s); N.push(x * c, .8, x * s); T.push(a, b); } } CT = new THREE.BufferGeometry(); CT.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); CT.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); CT.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); CT.normalizeNormals(); return CT; };
let CM; const leaf = () => { if (CM) return CM; CM = mat('casuar', .36); CM.color = new THREE.Color(.78, .86, .66); CM.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }; return CM; };
// 木麻黃：大小就是樹高（公尺）
export const casuarinas = (g, L) => inst(g, tree(), leaf(), L);
