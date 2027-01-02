// 照片士兵：從照片去背，依輪廓鼓出厚度做成立體人像；依觀看方向換成正斜面、側面或背面。原點在腳底，面向 -z
import * as THREE from 'three';
import { photoTex } from './photo.js';
import { MEN } from './man-fit.js';
import { GM2 } from './man-gun.js';
const C = {}, PI = Math.PI;
// 由去背的輪廓算出厚度：離邊緣越遠越厚
function relief(img, o, u) {
  const [x0, w, h, cx] = u, G = 9, nx = Math.ceil(w / G), ny = Math.ceil(h / G), c = document.createElement('canvas'); c.width = nx; c.height = ny; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, x0, o.h - 2 - h, w, h, 0, 0, nx, ny); const a = g.getImageData(0, 0, nx, ny).data, at = (i, j) => i >= 0 && j >= 0 && i < nx && j < ny && a[(j * nx + i) * 4 + 3] > 110 ? 1 : 0;
  let D = new Float32Array(nx * ny); for (let i = 0; i < D.length; i++) D[i] = at(i % nx, i / nx | 0) * 99; const d = (i, j) => i < 0 || j < 0 || i >= nx || j >= ny ? 0 : D[j * nx + i]; for (let k = 0; k < 2; k++) for (let q = 0; q < D.length; q++) { const n = k ? D.length - 1 - q : q, i = n % nx, j = n / nx | 0, s = k ? 1 : -1; D[n] = Math.min(D[n], d(i + s, j) + 1, d(i, j + s) + 1, d(i + s, j + s) + 1.4, d(i - s, j + s) + 1.4); }
  const K = o.m / o.hh, z = (i, j) => Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, d(i, j) / 9)) ** 2)) * .17, P = [], N = [], T = [], I = [], id = new Int32Array((nx + 1) * (ny + 1)).fill(-1), zv = (i, j) => (z(i, j) + z(i - 1, j) + z(i, j - 1) + z(i - 1, j - 1)) / 4;
  const v = (i, j) => { const n = j * (nx + 1) + i; if (id[n] < 0) { id[n] = P.length / 3; P.push((i * w / nx - cx) * K, (h - j * h / ny) * K, zv(i, j)); const s = G * K * 2, X = (zv(i - 1, j) - zv(i + 1, j)) / s, Y = (zv(i, j + 1) - zv(i, j - 1)) / s, l = Math.hypot(X * .6, Y * .6 + .45, 1); N.push(X * .6 / l, (Y * .6 + .45) / l, 1 / l); T.push((x0 + i * w / nx) / o.w, (2 + h - j * h / ny) / o.h); } return id[n]; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let k = 0; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) k += at(i + x, j + y); if (!k) continue; const p = v(i, j), q = v(i + 1, j), r = v(i + 1, j + 1), s = v(i, j + 1); I.push(p, s, q, q, s, r); }
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); b.setIndex(I);
  // 胸口在哪裡：取人形高度六成五到八成那一段的中間，準心才會落在身上、不會落在槍或手上
  { const H = Math.max(...P.filter((_, i) => i % 3 === 1)), a = [], lo = H > 1.05 ? .64 : .35, hi = H > 1.05 ? .8 : .85; for (let i = 0; i < P.length; i += 3) if (P[i + 1] > H * lo && P[i + 1] < H * hi && P[i + 2] > .1) a.push(P[i]); a.sort((x, y) => x - y); b.tor = [a[a.length >> 1] || 0, H * (H > 1.05 ? .72 : .55), H, a[a.length * .06 | 0] || -.2, a[a.length * .94 | 0] || .2]; }
  return b;
}
const kit = k => C[k] ||= (() => { const o = { ...MEN[k] }; o.hh = Math.max(...o.u.map(u => u[2])); const t = photoTex(`img/m/man_${k}.webp`), m = new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, roughness: .95, color: k === 'twf' || k === 'twg' ? new THREE.Color(1.08, 1.1, 1) : k === 'usr' || k === 'usa' || k === 'usz' ? new THREE.Color(.9, .9, .84) : k === 'cno' || k === 'cnp' ? new THREE.Color(.78, .84, .95) : k === 'cna' || k === 'cnz' ? new THREE.Color(1.25, 1.27, 1.3) : k === 'twa' || k === 'twz' || k === 'jpz' || k === 'jpa' || k === 'jpr' ? new THREE.Color(.82, .84, .74) : k === 'cnr' ? new THREE.Color(.8, .86, .98) : new THREE.Color(.66, .68, .55), envMapIntensity: .45, side: 2 }); m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }; return { m, g: t.wait.then(v => v ? o.u.map(u => relief(t.image, o, u)) : null) }; })();
// 拿機槍、火箭筒、狙擊槍的同一名士兵：在原圖上把手和槍那一塊換掉（tools/gunman.py 先做好），每個姿勢自己一張圖，用到才做
const W2 = {}, pics = {}, pic = u => pics[u] ||= new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => { delete pics[u]; r(null); }; i.src = u; });
const armed = (k, w, own) => W2[k + w + (own ? 1 : 0)] ||= (async () => {
  const c = kit(k), o = { ...MEN[k] }, N = [GM2[k + '_' + w], own && GM2[k + '_0'], own && GM2[k + '_' + w + '_g']], key = k + w + (own ? 1 : 0); if (!N[0]) return {}; const [G, ...P] = await Promise.all([c.g, ...N.map((t, i) => t ? pic(`img/g/${k}_${i === 1 ? '0' : w + (i ? '_g' : '')}.webp`) : 0)]), b = c.m.map.image, R = {}; if (!G || P.includes(null)) { delete W2[key]; return {}; } o.hh = Math.max(...o.u.map(u => u[2]));
  // 一層：j 0 整張、1 拿掉步槍的身體、2 只有槍
  const lay = (i, j) => { const [sx, sy, sw, sh, dx, dy, l, r] = N[j][i], [x0, pw, ph, cx] = o.u[i], v = document.createElement('canvas'), n = v.width = pw + l + r; v.height = o.h; const g = v.getContext('2d'); if (j < 2) { g.drawImage(b, x0, 0, pw, o.h, l, 0, pw, o.h); g.clearRect(l + dx, dy, sw, sh); } g.drawImage(P[j], sx, sy, sw, sh, l + dx, dy, sw, sh);
    const t = new THREE.CanvasTexture(v), m = c.m.clone(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m.map = t; m.onBeforeCompile = c.m.onBeforeCompile; const q = relief(v, { w: n, h: o.h, m: o.m, hh: o.hh }, [0, n, ph, cx + l]); q.tor = G[i].tor; return { g: q, m, sx: j === 2 ? (N[j][i][8] - x0 - cx) * o.m / o.hh : 0 }; };
  for (const i in N[0]) { if (N[2]?.[i]) { R[i] = lay(i, 1); R[i].gun = lay(i, 2); } else R[i] = lay(i, 0); await new Promise(r => setTimeout(r, 0)); }
  return R;
})();
// 開打後趁空檔先把自己那三把槍的圖做好，換槍時不會頓
export const warmArms = async (ks, gs) => { for (const g of gs) for (const k of ks) { await armed(k, g, 1); await new Promise(r => setTimeout(r, 60)); } };
// 巷戰的一名士兵用三張圖：舉槍三視角、跑和站射、側滾和趴下。自己人是背影，對手（FOES）是正面
export const KITS = { twr: ['twr', 'twa', 'twz'], jpr: ['jpr', 'jpa', 'jpz'], usr: ['usr', 'usa', 'usz'], cno: ['cnr', 'cno', 'cnp'], cnr: ['cnr', 'cna', 'cnz'], twf: ['twr', 'twf', 'twg'] }, FOES = { cnr: 1, twf: 1 };
const A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
// k：tw 刺針射手、us 美軍陸戰隊、jp 陸上自衛隊觀測手、cn 解放軍陸戰隊；hold 固定一個視角（0 正斜面 1 側面 2 背面）
// 自己那名士兵：沿著人形描一圈細亮線
// 槍和手臂可以跟著準心轉：gp 肩膀（轉軸）、gw 手臂從哪裡開始轉、gh 只轉腰以上、ga 轉多少（往上為正）
export const GUN = { gp: { value: new THREE.Vector2() }, gw: { value: new THREE.Vector2(9, 10) }, gh: { value: new THREE.Vector2(9, 10) }, ga: { value: 0 }, gs: { value: .74 }, gd: { value: new THREE.Vector3() } };
// 照片裡的位置（像素）：肩、槍口、手臂起點與全轉、腰上緣與下緣
const GPX = { 2: [1250, 138, 909, 138, 1197, 1135, 246, 300], 3: [1690, 335, 1483, 337, 1636, 1600, 425, 500], 5: [942, 85, 764, 70, 915, 872, 150, 235] };
export function gunAt(k, n, a, set, gun) {
  const o = MEN[k], t = gun && GM2[k + '_' + gun]?.[n === 5 ? 1 : n], g = t ? [...GPX[n].slice(0, 2), t[8], t[9], ...GPX[n].slice(4)] : GPX[n], hh = Math.max(...o.u.map(u => u[2])), K = o.m / hh, u = o.u[n === 5 ? 1 : n], X = x => (x - u[0] - u[3]) * K, Y = y => (o.h - 2 - y) * K, px = X(g[0]), py = Y(g[1]);
  if (set) { GUN.gp.value.set(px, py); GUN.gw.value.set(X(g[4]), X(g[5])); GUN.gh.value.set(Y(g[7]), Y(g[6])); GUN.ga.value = a; } const mx = (X(g[2]) - px) * GUN.gs.value, my = Y(g[3]) - py; return [px, py, px + mx * Math.cos(a) + my * Math.sin(a), py - mx * Math.sin(a) + my * Math.cos(a)];
}
// 讓自己那名士兵的槍真的指到目標：w 腳底位置、F 左右翻（-1 槍在右邊）、sc 人的大小、T 目標的世界座標。手臂和槍一部分在畫面上轉、一部分往畫面裡伸，兩部分都在「肩膀到目標」這條線上，所以槍管的延長線一定通過準心。回傳槍口位置
const TV = new THREE.Vector3(), TR = new THREE.Vector3(), TZ = new THREE.Vector3(), TS = new THREE.Vector3(), TU = new THREE.Vector3();
export function gunTo(st, { k, n, F, sc = 1, w, T, cam, W, H, snap, gun }) {
  TZ.setFromMatrixPosition(cam.matrixWorld).sub(w).setY(0).normalize(); TR.set(TZ.z, 0, -TZ.x); const s = GUN.gs, scr = v => { TU.copy(v).project(cam); return [(TU.x + 1) / 2 * W, (1 - TU.y) / 2 * H]; };
  s.value = 1; const g = gunAt(k, n, 0, 0, gun), L = Math.abs(g[2] - g[0]); TS.copy(w).addScaledVector(TR, g[0] * F * sc); TS.y += g[1] * sc; const a = scr(TS), b = scr(T), c = scr(TV.copy(TS).addScaledVector(TR, -F * L * sc)), dx = (b[0] - a[0]) * -F, dy = a[1] - b[1], full = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, far = Math.hypot(Math.max(0, dx), dy);
  (st.sho ||= new THREE.Vector3()).copy(TS); const t = clamp(Math.atan2(dy, Math.max(4, dx)), -.7, 1.3), p = clamp(far * .72 / full, .4, .78); st.ga = snap ? t : st.ga + (t - st.ga) * .4; st.gp = snap || !st.gp ? p : st.gp + (p - st.gp) * .3; s.value = st.gp; const z = Math.sqrt(1 - s.value * s.value); TV.copy(T).sub(TS).normalize(); GUN.gd.value.set(TV.dot(TR) * F * z, TV.y * z, TV.dot(TZ) * z); const q = gunAt(k, n, st.ga, 1, gun), D = L * sc * z;
  TS.copy(w).addScaledVector(TR, q[2] * F * sc).addScaledVector(TV, D); TS.y += q[3] * sc; return [TS.x, TS.y, TS.z];
}
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// part：0 整張（步槍）、1 身體（手臂漸漸轉）、2 槍（整把硬的一起轉，sx 以後是肩膀後面那段、畫在身體前面）；rim 只畫亮線，墊在最後面
const rimOf = (m, part = 0, rim = 0, sx = 99) => { const c = m.clone(), gun = part === 2; c.alphaTest = 0; c.onBeforeCompile = q => { m.onBeforeCompile(q); Object.assign(q.uniforms, GUN, { sx: { value: sx } }); q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 gp,gw,gh;uniform float ga,gs,sx;uniform vec3 gd;').replace('#include <begin_vertex>', `#include <begin_vertex>
float gk=${gun ? '1.' : 'smoothstep(0.,1.,(gw.x-position.x)/max(.001,gw.x-gw.y))*smoothstep(gh.x,gh.y,position.y)'};vec3 go=vec3(0.);if(ga>-8.&&gk>0.){vec2 v=position.xy-gp;go=gd*${gun ? '(-v.x)' : 'max(0.,-v.x)'}*gk;v.x*=mix(1.,gs,gk);float t=ga*gk;transformed.xy=gp+vec2(v.x*cos(t)+v.y*sin(t),-v.x*sin(t)+v.y*cos(t));transformed+=go;}`).replace('#include <project_vertex>', `#include <project_vertex>
{vec4 gq=modelViewMatrix*vec4(transformed-go,1.);gq.z-=${gun ? `(position.x>sx?-.2:.2)${rim ? '+.12' : ''}` : rim ? '.32' : '0.'};gq=projectionMatrix*gq;gl_Position.z=gq.z/gq.w*gl_Position.w;}`); q.fragmentShader = q.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
${part && !rim ? 'if(diffuseColor.a<.5)discard;diffuseColor.a=1.;float rim=0.;' : `vec2 px=1./vec2(textureSize(map,0));float a0=diffuseColor.a,a1=0.;for(int i=0;i<12;i++){float t=float(i)*.5236;a1=max(a1,texture2D(map,vMapUv+vec2(cos(t),sin(t))*px*8.).a);}if(${part ? 'a0>=.5||a1<.5' : 'a0<.5&&a1<.5'})discard;float rim=a0<.5?1.:0.;diffuseColor.a=1.;`}`).replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif(rim>.5)gl_FragColor=vec4(.36,.8,1.,1.);'); }; c.customProgramCacheKey = () => 'manrim6' + part + rim; return c; };
// 敵兵的紅色外框：同一個人形往外撐開固定幾個像素、畫在人的後面，越遠越看得出來
const EDGE = new THREE.ShaderMaterial({ side: 2, uniforms: { r: { value: new THREE.Vector2(390, 740) } }, vertexShader: `uniform vec2 r;varying float a;
void main(){vec4 v=modelViewMatrix*vec4(position,1.),o=projectionMatrix*v;vec2 n=(projectionMatrix*modelViewMatrix*vec4(normal.x/normal.z,normal.y/normal.z-.45,0.,0.)).xy*r;float l=length(n),d=-v.z;a=smoothstep(7.,13.,d);o.xy+=(l>1e-4?n/l:vec2(0.))*1.2*o.w*2./r*a;v.z-=.3;vec4 s=projectionMatrix*v;o.z=s.z/s.w*o.w;gl_Position=o;}`, fragmentShader: 'varying float a;void main(){if(a<.15)discard;gl_FragColor=vec4(1.,.16,.1,1.);}' });
export const farK = (d, lo) => 1 + Math.min(lo ? .15 : .5, Math.max(0, (d - 10) / 55));
export const edgeSize = (w, h) => EDGE.uniforms.r.value.set(w, h);
export function photoMan(k, x = 0, z = 0, a = 0, o = {}) {
  const r = new THREE.Group(), c = kit(k); r.position.set(x, 0, z); r.rotation.y = a; const f = new THREE.Group(); r.add(f); let V = [], cur = o.hold ?? 2;
  const turn = (_, __, cam) => {
    r.getWorldPosition(A); B.setFromMatrixPosition(cam.matrixWorld).sub(A); const y = Math.atan2(B.x, B.z); r.getWorldQuaternion(Q); const w = E.setFromQuaternion(Q, 'YXZ').y; let d = y - w; d = Math.atan2(Math.sin(d), Math.cos(d)); f.rotation.y = d; // d = 0 是從背後看
    if (o.hold == null) { const n = Math.abs(d), h = .12; let t = cur; if (n < .95 - h || (cur === 2 && n < .95 + h)) t = 2; else if (n < 2.1 - h || (cur === 1 && n < 2.1 + h)) t = 1; else t = 0; cur = t; }
    // 側面照是臉朝左；從右邊看就左右翻
    f.scale.x = r.flip ?? (cur === 1 && d > 0 ? -1 : 1); V.forEach((q, i) => { q.visible = i === cur; }); f.updateMatrix(); f.updateMatrixWorld(true);
  };
  r.set = (n, flip) => { cur = n; r.flip = flip; V.forEach((q, i) => { q.visible = i === cur; }); };
  // 目前這張圖的胸口（相對腳底，已含左右翻）
  r.tor = () => { const g = V[cur]?.geometry.tor; return g && [g[0] * f.scale.x, g[1], f, g]; };
  const mat = b => { const cm = o.rim ? b.rim ||= rimOf(b) : o.dim ? b.dim ||= Object.assign(b.clone(), { onBeforeCompile: b.onBeforeCompile, customProgramCacheKey: b.customProgramCacheKey }) : b; if (o.dim) cm.color.setScalar(b.color.r * o.dim); return cm; }, mesh = (g, b, gun) => { const m = new THREE.Mesh(g, gun ? rimOf(b, 1) : mat(b)); if (gun) for (const [G, M, a, e] of [[g, b, 1, 1], [gun.g, gun.m, 2, 0], [gun.g, gun.m, 2, 1]]) { const q = new THREE.Mesh(G, rimOf(M, a, e, gun.sx)); q.onBeforeRender = turn; m.add(q); } m.castShadow = true; m.receiveShadow = false; m.visible = false; m.onBeforeRender = turn; f.add(m); if (o.foe) { const e = new THREE.Mesh(g, EDGE); e.onBeforeRender = turn; m.add(e); } return m; }, U = {}; let wp = '';
  const put = () => { const n = U[wp]?.length ? U[wp] : U['']; if (!n || n === V) return; V.forEach(q => { q.visible = false; }); V = n; V.forEach((q, i) => { q.visible = i === cur; }); };
  r.wait = c.g.then(G => { if (!G) return; U[''] = G.map(g => mesh(g, c.m)); put(); });
  // 換手上的武器：'' 步槍，其他是 man-gun.js 裡的名字；圖還沒好之前先拿步槍
  r.arm = w => { if (w && !GM2[k + '_' + w]) w = ''; if (w && !U[w]) { U[w] = []; r.wait.then(() => armed(k, w, o.rim)).then(R => { if (Object.keys(R).length && U['']) U[w] = U[''].map((m, i) => R[i] ? mesh(R[i].g, R[i].m, R[i].gun) : m); else delete U[w]; put(); }); } wp = w; put(); }; r.shown = () => U[wp]?.length ? wp : '';
  return r;
}
