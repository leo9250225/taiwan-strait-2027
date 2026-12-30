// 只有側面圖的船與障礙物：照側面圖的輪廓做出立體船身、船艙與吊桿，表面直接貼那張圖，繞著看也不會變成一片紙板
// 座標用原圖像素（寬 2000）：u 往船頭、v 往下。船頭朝 +x，水線在 y = 0
import * as THREE from 'three';
import { photoTex } from './photo.js';
import { BOX } from './photo-side-box.js';
// L：全長（公尺）；wl：水線；B：半寬（公尺）；top：甲板線；bow、stern：[上緣 u, 底部 u]；bot：船底；deck、roof：甲板與屋頂取色點
// box：[u0, u1, 上, 下, 半寬, 正面取景 [u0, u1, v0, v1]]；fin：桅桿、欄杆那一片的下緣
const K = {
  boat: { L: 18, wl: 818, B: 2.15, bot: 846, top: [[106, 652], [500, 692], [1000, 702], [1300, 684], [1600, 640], [1750, 596], [1888, 548]], bow: [1888, 1694], stern: [106, 250], deck: [650, 520], fin: 700, roof: [640, 472], tr: [180, 720], box: [[530, 800, 474, 692, .62, [620, 742, 480, 690]], [800, 985, 578, 700, .62, [815, 930, 585, 690]], [505, 540, 500, 692, .5]] },
  ferry: { L: 96, wl: 790, B: 8.2, bot: 809, top: [[92, 652], [1640, 652], [1800, 634], [1922, 626]], bow: [1922, 1838], stern: [112, 100], deck: [1000, 480], fin: 655, roof: [1300, 448], tr: [600, 720], box: [[290, 1650, 600, 655, .97, [1200, 1590, 600, 655]], [450, 1610, 548, 602, .95, [1180, 1550, 548, 602]], [500, 1560, 490, 550, .84, [1180, 1550, 470, 540]], [1165, 1555, 420, 492, .8, [1450, 1552, 435, 495]], [660, 800, 372, 492, .34, [680, 780, 380, 480]]] },
  cargo: { L: 150, wl: 748, B: 11.5, bot: 770, top: [[78, 652], [1700, 650], [1800, 606], [1922, 594]], bow: [1922, 1880], stern: [78, 200], deck: [600, 640], fin: 652, roof: [380, 482], tr: [500, 685], box: [[192, 470, 562, 652, .86, [330, 460, 480, 640]], [330, 464, 472, 562, .84, [330, 460, 480, 560]], [228, 290, 442, 562, .36, [232, 285, 450, 550]], ...[[450, 680], [735, 940], [990, 1200], [1255, 1460], [1510, 1700]].map(([a, b]) => [a, b, 616, 652, .62]), ...[[686, 728], [948, 984], [1208, 1250], [1466, 1502]].map(([a, b]) => [a, b, 440, 650, .16, [a, b, 440, 650]])] },
  rail: { L: 2.4, wl: 1700 }
}, GC = {}, MC = {};
function geo(k) {
  const d = K[k], [X0, Y0, X1, Y1] = BOX[k], s = d.L / (X1 - X0), uc = (X0 + X1) / 2, P = [], T = [], pt = (u, v, z, a = u, b = v) => [(u - uc) * s, (d.wl - v) * s, z, (a - X0) / (X1 - X0), 1 - (b - Y0) / (Y1 - Y0)], tri = (...q) => { for (const p of q) { P.push(p[0], p[1], p[2]); T.push(p[3], p[4]); } }, quad = (a, b, c, e) => tri(a, b, c, a, c, e), G = new THREE.BufferGeometry();
  if (k === 'rail') { // 水泥座加一根斜插的鋼軌：照輪廓拉出厚度
    for (const [L, w] of [[[[834, 1420], [930, 1290], [1400, 1172], [1660, 1180], [1730, 1320], [1745, 1720], [1690, 1755], [1000, 1775], [850, 1720]], .5], [[[142, 262], [180, 234], [525, 312], [760, 590], [960, 790], [1230, 1090], [1385, 1275], [1090, 1290], [900, 1110], [640, 830], [450, 620], [285, 430]], .17]]) { const V = L.map(q => new THREE.Vector2(...q)); for (const z of [-w, w]) for (const f of THREE.ShapeUtils.triangulateShape(V, [])) { const q = f.map(i => pt(...L[i], z)); z > 0 ? tri(...q) : tri(q[0], q[2], q[1]); } L.forEach((a, i) => { const b = L[(i + 1) % L.length], cx = w > .3 ? 1300 : 700, cy = w > .3 ? 1500 : 760, n = q => [q[0] + (cx - q[0]) * .12, q[1] + (cy - q[1]) * .12]; quad(pt(...a, -w, ...n(a)), pt(...b, -w, ...n(b)), pt(...b, w, ...a), pt(...a, w, ...a)); }); }
  } else {
    const top = u => { const A = d.top; for (let i = 1; i < A.length; i++) if (u <= A[i][0] || i === A.length - 1) { const [a, b] = A[i - 1], [p, q] = A[i]; return b + (q - b) * (u - a) / (p - a); } }, N = 18, E = [0, .3, .65, 1], W = (t, j) => d.B * Math.min(1, .8 + t * 1.6) * Math.min(1, Math.max(.012, (1 - t) / (.3 + j * .05))) ** .62 * (1 - .16 * j * j), at = (i, j, z) => { const t = i / N, e = E[j], a = d.stern[0] + (d.stern[1] - d.stern[0]) * e, b = d.bow[0] + (d.bow[1] - d.bow[0]) * e, u = a + (b - a) * t, y = top(d.stern[0] + (d.bow[0] - d.stern[0]) * t), v = y + (d.bot - y) * e; return pt(u, v, z * W(t, e)); };
    for (let i = 0; i < N; i++) { for (let j = 0; j < 3; j++) { quad(at(i, j + 1, 1), at(i + 1, j + 1, 1), at(i + 1, j, 1), at(i, j, 1)); quad(at(i, j, -1), at(i + 1, j, -1), at(i + 1, j + 1, -1), at(i, j + 1, -1)); } const c = d.deck, q = (a, z) => { const p = at(a, 0, z), o = pt(0, 0, 0, ...c); return [p[0], p[1] - d.B * .06, p[2], o[3], o[4]]; }; quad(q(i, 1), q(i + 1, 1), q(i + 1, -1), q(i, -1)); }
    for (let j = 0; j < 3; j++) { const q = (e, z) => { const p = at(0, e, z), o = pt(0, 0, 0, d.tr[0] + z * 40, d.tr[1] + e * 14); return [p[0], p[1], p[2], o[3], o[4]]; }; quad(q(j + 1, -1), q(j + 1, 1), q(j, 1), q(j, -1)); }
    for (const [a, b, v0, v1, w, f] of d.box) { const z = w * d.B, r = (u, v, Z) => pt(u, v, Z, ...d.roof), F = f || [a + 6, a + 40, v0 + 4, v1 - 4]; quad(pt(a, v1, z), pt(b, v1, z), pt(b, v0, z), pt(a, v0, z)); quad(pt(a, v0, -z), pt(b, v0, -z), pt(b, v1, -z), pt(a, v1, -z)); quad(r(a, v0, z), r(b, v0, z), r(b, v0, -z), r(a, v0, -z)); quad(pt(b, v1, z, F[0], F[3]), pt(b, v1, -z, F[1], F[3]), pt(b, v0, -z, F[1], F[2]), pt(b, v0, z, F[0], F[2])); quad(pt(a, v1, -z, F[0], F[3]), pt(a, v1, z, F[1], F[3]), pt(a, v0, z, F[1], F[2]), pt(a, v0, -z, F[0], F[2])); }
    quad(pt(X0, d.fin, 0), pt(X1, d.fin, 0), pt(X1, Y0, 0), pt(X0, Y0, 0));
  }
  G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); G.computeVertexNormals(); return G;
}
const mat = k => MC[k] ||= new THREE.MeshStandardMaterial({ map: photoTex(`img/p/${k}.webp`), alphaTest: .4, side: 2, roughness: .8, metalness: 0, envMapIntensity: .5 });
// L：[[位置矩陣, 全長], …]，同一種船一次畫完
export function sides(g, k, L) { const m = new THREE.InstancedMesh(GC[k] ||= geo(k), mat(k), L.length), q = new THREE.Matrix4(); L.forEach(([M, l], i) => { const s = (l || K[k].L) / K[k].L; m.setMatrixAt(i, q.copy(M).scale(new THREE.Vector3(s, s, s))); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.keep = 1; g.add(m); return m; }
// 給整片一次擺的地方用：軌條砦的形狀與材質，斜軌朝 -z（海）
export const railGeo = () => geo('rail').rotateY(-Math.PI / 2), railMat = () => mat('rail');
