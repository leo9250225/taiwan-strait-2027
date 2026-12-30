// 場景用照片貼圖：外牆、紅磚、紅瓦、廠房、沙灘、鋼板、蒙皮、車漆，以及行道樹立牌。圖還沒下載好之前先用原本的顏色
import * as THREE from 'three';
import { photoTex } from './photo.js';
const AVG = { wall1: [.294, .25, .206], wall2: [.191, .264, .289], brick: [.434, .199, .123], roof: [.408, .156, .089], fab: [.599, .604, .569], grass: [.209, .139, .079], sand: [.285, .225, .199], paint: [.111, .115, .063], steel: [.269, .326, .367], skin: [.384, .429, .443], apron: [.36, .33, .3], basalt: [.13, .11, .09] };
const ON = {}, on = k => ON[k] ||= (() => { const u = { value: 0 }; photoTex(`img/m/${k}.webp`, 1).wait.then(v => u.value = v); return u; })();
const v3 = a => `vec3(${a.map(q => q.toFixed(3)).join(',')})`;
// 在著色器裡取得照片：回傳宣告；用法 pT_wall1(uv) 是照片顏色，pK_wall1 是載好了沒（0 或 1）
export const photo = (s, ...ks) => ks.map(k => { s.uniforms['pS_' + k] = { value: photoTex(`img/m/${k}.webp`, 1) }; s.uniforms['pK_' + k] = on(k); return `uniform sampler2D pS_${k};uniform float pK_${k};vec3 pT_${k}(vec2 q){return texture2D(pS_${k},q).rgb;}vec3 pD_${k}(vec2 q){return texture2D(pS_${k},q).rgb/${v3(AVG[k])};}\n`; }).join('');
// 把照片的紋理疊到原本顏色上（保留塗裝顏色）
export function detail(m, k, uv, amt = .8) { const f = m.onBeforeCompile, g = m.customProgramCacheKey.bind(m); m.onBeforeCompile = (s, r) => { f?.call(m, s, r); const d = photo(s, k); s.fragmentShader = s.fragmentShader.replace('void main() {', d + 'void main() {').replace('#include <roughnessmap_fragment>', `diffuseColor.rgb*=mix(vec3(1.),pD_${k}(${uv}),pK_${k}*${amt.toFixed(2)});\n#include <roughnessmap_fragment>`); }; m.customProgramCacheKey = () => g() + 'ph' + k; return m; }

/* ---------- 行道樹：榕樹、台灣欒樹、大王椰子、木麻黃 ---------- */
const TU = [[.002, .3457, 1.224], [.3496, .6011, .954], [.605, .7798, .625], [.7837, .9937, .83]];
export const treeMat = () => TM.m ||= (() => { const t = photoTex('img/m/tree.webp'), m = new THREE.MeshStandardMaterial({ map: t, side: 2, roughness: 1, alphaTest: .32, color: new THREE.Color(1.5, 1.5, 1.42), envMapIntensity: .7 }); m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }; m.visible = false; t.wait.then(v => m.visible = !!v); return m; })(), TM = {};
// 三片交叉立牌，高 1、樹根在原點；法線朝上，受光才均勻
export const treeGeo = k => TM['g' + k] ||= (() => { const [a, b, r] = TU[k], P = [], N = [], T = [], q = [0, 1, 2, 0, 2, 3], w = r / 2; for (let i = 0; i < 3; i++) { const A = i * Math.PI / 3 + .3, C = Math.cos(A), S = Math.sin(A), v = [[-w, -.01], [w, -.01], [w, 1], [-w, 1]], t = [[a, .002], [b, .002], [b, .988], [a, .988]]; for (const j of q) { const [x, y] = v[j]; P.push(x * C, y, x * S); N.push(x * C * .7, .85, x * S * .7); T.push(...t[j]); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.normalizeNormals(); return g; })();
// L：[x, y, z, 高, 轉角, 樹種]
export function trees(L) { const g = new THREE.Group(), m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(); for (let k = 0; k < 4; k++) { const A = L.filter(t => t[5] === k); if (!A.length) continue; const o = new THREE.InstancedMesh(treeGeo(k), treeMat(), A.length); A.forEach(([x, y, z, h, r], i) => o.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(0, r, 0)), new THREE.Vector3(h, h, h)))); o.castShadow = o.receiveShadow = true; o.receiveShadow = false; o.frustumCulled = false; g.add(o); } return g; }
