// 圖片單位：直接把去背的生成圖立在戰場上，永遠轉向鏡頭，依方向換成斜前、側面或正後那一張
import * as THREE from 'three';
import { photoTex } from './photo.js';
import { CUT } from './photo-cut.js';
// L：全長（公尺）；W：正後那張的寬，沒寫就跟側面等高；wl：水線在原圖的高度 [斜前, 側面, 正後]；air：以中心為準；sl：斜前那張的水線每一像素往上斜多少（wl 是 x=0 的高度），拉平才會浮在海面上
const D = { tk2: { L: 14 }, pac3: { L: 14 }, tk3: { L: 15 }, hq9b: { L: 14.5 }, hq16: { L: 13 }, pgz09: { L: 8.6 }, phl16: { L: 13 }, jf1: { L: 3, W: 3.4, air: 1 }, ch: { L: 3.6, W: 3.2, air: 1 }, kq: { L: 9, wl: [438, 383, 412] }, kee: { L: 171, wl: [420, 370, 449] }, kh6: { L: 34, wl: [415, 378, 416] },
  s052: { L: 157, wl: [476, 369, 453], sl: .165 }, s055: { L: 180, wl: [466, 369, 436], sl: .158 }, s071: { L: 210, wl: [470, 384, 455], sl: .15 }, s075: { L: 237, wl: [488, 383, 500], sl: .195 }, wbr: { L: 230, wl: [550, 396, 498], sl: .227 }, ccg: { L: 165, wl: [466, 384, 444], sl: .155 }, lng: { L: 290, wl: [440, 358, 413], sl: .12 }, tanker: { L: 183, wl: [432, 350, 400], sl: .14 },
  tuo: { L: 60.4, wl: [529, 397, 451], sl: .211 }, burke: { L: 155, wl: [504, 387, 456], sl: .181 }, maya: { L: 170, wl: [481, 385, 466], sl: .1426 }, patrol: { L: 44.5, wl: [485, 405, 443], sl: .1144 } };
export const PIC3 = k => !!D[k];
const GC = {}, MC = {}, NO = () => { }, P = new THREE.Vector3(), C = new THREE.Vector3(), Z = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
function geo(k) {
  const d = D[k], c = CUT[k], pos = [], uv = [], nor = [], q = i => c['qsr'[i]], H = d.L / (q(1)[6] - q(1)[4]) * (q(1)[7] - q(1)[5]);
  for (let i = 0; i < 3; i++) for (const m of [1, -1]) { const [x, y, w, h, u0, v0, u1, v1] = q(i), s = i === 1 ? d.L / (u1 - u0) : i === 2 && d.W ? d.W / (u1 - u0) : i === 0 && (d.wl || d.air) ? d.L * .93 / (u1 - u0) : H * (i ? 1 : 1.03) / (v1 - v0), X = (u1 - u0) * s / 2 * m, b = d.air ? -(v1 - v0) * s / 2 : d.wl ? -(v1 - d.wl[i]) * s : 0, t = b + (v1 - v0) * s, a = [x / c.w, (x + w) / c.w, 1 - y / c.h, 1 - (y + h) / c.h];
    for (const [r, g] of m > 0 ? [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] : [[1, 0], [0, 0], [0, 1], [1, 0], [0, 1], [1, 1]]) { const up = i || !d.sl ? 0 : -(r * (u1 - u0) + u0) * d.sl * s; pos.push(r ? X : -X, (g ? t : b) + up, 0); uv.push(a[r], g ? a[2] : a[3]); nor.push(0, 1, 0); } }
  // 俯視：平放在海面上，船頭朝 -z
  if (c.t) { const [x, y, w, h, u0, v0, u1, v1] = c.t, s = d.L / (u1 - u0), X = (v1 - v0) * s / 2, U = [x / c.w, (x + w) / c.w], V = [1 - y / c.h, 1 - (y + h) / c.h]; for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { pos.push(a ? X : -X, 3, (b ? 1 : -1) * d.L / 2); uv.push(U[b], V[a ? 0 : 1]); nor.push(0, 1, 0); } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.boundingSphere = new THREE.Sphere(new THREE.Vector3(), d.L * 1.2); return G;
}
function mat(k) { const t = photoTex(`img/p/${k}.webp`), o = { map: t, transparent: true, alphaTest: .25, roughness: .85, metalness: 0, envMapIntensity: .3 }, m = new THREE.MeshStandardMaterial({ ...o, color: '#f4f4ee' }); m.wreck = new THREE.MeshStandardMaterial({ ...o, color: '#1c1a18' }); /* 照片的亮面已經在圖裡；法線一律朝上，不關反光的話逆光時整張會泛白 */ for (const q of [m, m.wreck]) q.onBeforeCompile = h => { h.fragmentShader = h.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor = vec3(0.); material.specularF90 = 0.;'); }; return m; }
let blob; const shade = () => blob ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 8, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.62)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); })();
// 畫這張圖之前才決定朝向：左右轉向鏡頭，車頭在鏡頭左邊用原圖，在右邊就左右翻
function face(r, s, cam) {
  const M = this.matrixWorld; M.decompose(P, Q, S); C.setFromMatrixPosition(cam.matrixWorld).sub(P); Z.set(0, 0, -1).applyQuaternion(Q); const a = Math.atan2(C.x, C.z), n = Math.atan2(Z.x, Z.z), d = Math.atan2(Math.sin(a - n), Math.cos(a - n)), t = Math.abs(d);
  // 從很高的地方往下看，換成俯視那張
  if (this.top && C.y > Math.hypot(C.x, C.z) * 1.35) { this.geometry.setDrawRange(36, 6); return; }
  const big = this.top, v = t > (big ? 2.5 : 2.05) ? 2 : t > 1.05 ? 1 : 0; if (big && v === 1) S.x *= Math.max(.6, Math.sin(t)); this.geometry.setDrawRange((v * 2 + (v < 2 && d < 0 ? 1 : 0)) * 6, 6); M.compose(P, Q.setFromAxisAngle(UP, a), S);
}
export function picUnit(k) {
  const d = D[k], r = new THREE.Group(), m = new THREE.Mesh(GC[k] ||= geo(k), MC[k] ||= mat(k)), stub = () => new THREE.Group(); m.onBeforeRender = face; m.matrixWorldAutoUpdate = true; m.renderOrder = 1; m.top = !!CUT[k].t; r.add(m); r.pic = m; r.k = k; r.wait = m.material.map.wait; r.lod = NO;
  if (!d.air && !d.wl) { const b = new THREE.Mesh(new THREE.PlaneGeometry(d.L * .5, d.L * 1.1).rotateX(-Math.PI / 2), shade()); b.position.y = .12; r.add(b); }
  if (d.wl) r.L = d.L; r.turret = stub(); r.gun = stub(); r.launch = stub(); r.lift = 0; return r;
}
