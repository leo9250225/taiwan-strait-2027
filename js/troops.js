// 刺針飛彈組：雕好的士兵網格（tools/soldier.py 產生）、麻布沙包、刺針發射筒
import { photoMan } from './man.js';
import * as THREE from 'three';
import * as A from './aircraft.js';
const { at, box, cyl, merge, mesh, M } = A, PI = Math.PI;
const NZ = 'float th(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float tn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(th(i),th(i+vec2(1,0)),f.x),mix(th(i+vec2(0,1)),th(i+vec2(1,1)),f.x),f.y);}';
// 數位迷彩：以方格取樣兩層雜訊，分成四色；再加布紋與沾到的塵土
const CAMO = `vec3 an=abs(tO);vec2 q=an.y>.72?tP.xz:an.x>an.z?tP.zy+7.:tP.xy;
if(tK.a>.4){vec2 c=floor(q/.0125)*.0125;float a=tn(c*vec2(9.,13.)+3.)*.62+tn(c*vec2(27.,38.))*.38,b=tn(c*vec2(11.,16.)+40.)*.6+tn(c*vec2(33.,44.)+9.)*.4;
vec3 k=vec3(.125,.142,.066);k=mix(k,vec3(.2,.195,.11),step(.55,a));k=mix(k,vec3(.06,.074,.037),step(.58,b));k=mix(k,vec3(.105,.075,.042),step(.66,1.-b)*step(a,.55));col=k*mix(.86,1.12,step(.9,tK.a));}
float fw=length(fwidth(q));float wv=sin(q.x*4200.)*sin(q.y*4200.);col*=1.+.16*wv*(1.-smoothstep(.0004,.0013,fw));col*=.82+.36*tn(q*26.);
col=mix(col,vec3(.26,.215,.14),(.42*smoothstep(.62,.0,tP.y)+.1)*tn(q*17.+5.));col*=mix(.24,1.,tA);`;
const patch = (m, vtx, body, amb) => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vtx[0]).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vtx[1]); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + vtx[2] + NZ).replace('#include <color_fragment>', `#include <color_fragment>\n{vec3 col=diffuseColor.rgb;${body}diffuseColor.rgb=col;}`); if (amb) s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=tA;reflectedLight.indirectSpecular*=tA*tA;`); }; return m; };
const MAN = patch(new THREE.MeshStandardMaterial({ roughness: .88, metalness: 0 }), ['attribute vec4 kit;attribute float occ;varying vec4 tK;varying float tA;varying vec3 tP,tO;', 'tK=kit;tA=occ;tP=position;tO=normal;', 'varying vec4 tK;varying float tA;varying vec3 tP,tO;'], 'col=pow(tK.rgb,vec3(2.2));' + CAMO, 1);
// 沙包：麻布經緯、受潮的底、灰白的頂
const BAG = patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: true }), ['attribute vec3 sac;varying vec3 tP;varying float tA;', 'tP=sac;tA=1.;', 'varying vec3 tP;varying float tA;'], `vec2 q=tP.xy;float fw=length(fwidth(q));float w=sin(q.x*900.)*.5+sin(q.y*900.)*.5;col*=1.+.22*w*(1.-smoothstep(.0012,.005,fw));col*=.62+.62*tn(q*vec2(9.,14.)+tP.z)*.7+.3*tn(q*46.);col*=1.-.2*smoothstep(.55,.8,tn(q*vec2(11.,58.)+tP.z*5.));col=mix(col,vec3(.13,.1,.06),.5*smoothstep(.55,.85,tn(q*5.+tP.z*3.)));`);
let need, W = [];
const load = () => need ||= fetch('data/soldier.bin').then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => {
  const n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let o = 4 + n; const pad = () => { o += (4 - (o - 4 - n) % 4) % 4; };
  return H.map(h => { const p = new Uint16Array(b, o, h.v * 3); o += h.v * 6; pad(); const nr = new Int8Array(b, o, h.v * 4); o += h.v * 4; const c = new Uint8Array(b, o, h.v * 4); o += h.v * 4; const ix = new Uint16Array(b, o, h.t * 3); o += h.t * 6; pad(); const g = new THREE.BufferGeometry(), P = new Float32Array(h.v * 3), D = new THREE.InterleavedBuffer(nr, 4); for (let i = 0; i < P.length; i++) P[i] = h.lo[i % 3] + p[i] / 65535 * h.s; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(D, 3, 0, true)); g.setAttribute('occ', new THREE.InterleavedBufferAttribute(D, 1, 3, true)); g.setAttribute('kit', new THREE.BufferAttribute(c, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere(); return g; });
}).catch(() => { need = null; return null; });
export const ready = load;
// 一個沙包：麻布袋裝八分滿，上下被壓扁、側邊鼓起、兩頭收口有束口的布耳，表面有皺褶。長約 0.7 公尺
function sack(seed, lo) {
  const g = new THREE.SphereGeometry(1, lo ? 14 : 26, lo ? 9 : 16).rotateZ(PI / 2), p = g.attributes.position, S = [], K = [], s1 = seed * 1.7, L = .345 + .02 * Math.sin(seed * 5), se = (x, k) => Math.sign(x) * Math.abs(x) ** k;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), a = Math.atan2(p.getZ(i), p.getY(i)), au = Math.abs(u), end = Math.max(0, au - .86) / .14, w = (1 - au ** 7) ** .42 * .97 + .1 * end, cy = se(Math.cos(a), .62), cz = se(Math.sin(a), .8);
    let x = se(u, .72) * L * (1 + .05 * Math.sin(a * 2 + s1)), y = cy * w * .108, z = cz * w * (.185 + .012 * Math.sin(u * 4 + s1)); const pinch = Math.max(0, au - .45), wr = Math.sin(a * 9 + s1 * 3 + u * 2) * pinch * .03 + Math.sin(u * 11 + s1) * Math.sin(a * 3 + s1 * 2) * .009 + Math.sin(u * 23 + a * 5 + s1) * .003;
    y += cy * wr; z += cz * wr; y -= .03 * au ** 2.2 - .008; if (end > .5) { y *= .8; z *= 1.25; x *= 1.04; } p.setXYZ(i, x, y, z);
    const k = (.36 + .64 * Math.min(1, Math.max(0, (y + .1) / .16))) * (1 - .22 * end) * (1 - .16 * Math.max(0, -Math.sin(a * 9 + s1 * 3 + u * 2)) * pinch * 2); K.push(k, k, k); S.push(x + seed * .73, y > 0 ? z : z + 3, seed);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('sac', new THREE.Float32BufferAttribute(S, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); return g;
}
const TN = ['#a8987a', '#9a8a69', '#b3a486', '#8e8163', '#a19071', '#968c72'], SK = {};
// list：每袋的位置矩陣。四種袋形輪流用，同一面牆只要四次繪圖
export function bags(list, lo) {
  const r = new THREE.Group(), c = new THREE.Color(), V = 4; for (let v = 0; v < V; v++) { const n = Math.ceil((list.length - v) / V); if (n < 1) continue; const m = new THREE.InstancedMesh(SK[v + !!lo * 9] ||= sack(v + 1, lo), BAG, n); m.userData.keep = 1; for (let i = 0; i < n; i++) { const q = i * V + v; m.setMatrixAt(i, list[q]); m.setColorAt(i, c.set(TN[(q * 7 + (q >> 2)) % 6]).multiplyScalar(.86 + .28 * Math.abs(Math.sin(q * 12.9)))); } m.castShadow = m.receiveShadow = true; m.frustumCulled = false; r.add(m); }
  return r;
}
// 沙包牆：沿著一條弧線交錯疊起來，兩端一階一階往下。hy(x, z)：地面高度。s：放大倍數
export function wall(cx, cz, R, a0, a1, rows, s = 1.3, hy = () => 0, L = []) {
  const w = .66 * s, t = .185 * s, n = Math.max(2, Math.round(Math.abs(a1 - a0) * R / w)), q = (i, k) => Math.sin(i * 12.99 + k * 78.2) * .5; for (let k = 0; k < rows; k++) for (let i = 0; i < n - k - (k % 2 ? 0 : 0); i++) for (let d = 0; d < (k < 1 ? 2 : 1); d++) { const a = a0 + (a1 - a0) * (i + .5 + k * .5) / n, r = R + (k < 1 ? (d ? .17 : -.17) * s : 0) + q(i, k + 3) * .06 * s, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; L.push(at(x, hy(x, z) + (.09 + k * t / s) * s + q(i, k + 9) * .02, z, q(i, k + 1) * .1, -a + PI / 2 + q(i + d * 5, k) * .16, q(i, k + 5) * .1, [s, s * (1 + q(i + d, k + 7) * .1), s])); } return L;
}
// 刺針：發射筒、前後端蓋環、握把總成、折疊的敵我識別天線、光學瞄具、冷卻瓶、背帶
export function stinger() {
  const O = '#4c5335', K = '#1c1e1c', D = '#3a4029', q = [cyl(.044, .044, 1.4, O, at(0, 0, -.12, PI / 2), 24), cyl(.05, .05, .045, K, at(0, 0, -.83, PI / 2), 24), cyl(.036, .036, .01, '#0c0d0c', at(0, 0, -.856, PI / 2), 20), cyl(.048, .048, .03, D, at(0, 0, -.62, PI / 2), 24), cyl(.048, .048, .03, D, at(0, 0, .12, PI / 2), 24), cyl(.052, .047, .08, K, at(0, 0, .6, PI / 2), 24), cyl(.038, .038, .01, '#0a0a0a', at(0, 0, .643, PI / 2), 20)];
  q.push(box(.062, .085, .36, K, at(0, -.08, -.32)), box(.05, .04, .16, '#262925', at(0, -.135, -.38)), box(.036, .15, .05, K, at(0, -.17, -.2, .28)), box(.016, .012, .09, K, at(0, -.15, -.27)), cyl(.024, .024, .15, '#585d45', at(0, -.17, -.46, .12), 14), box(.05, .05, .08, K, at(0, -.115, -.5)));
  q.push(box(.022, .055, .3, K, at(-.03, .065, -.3)), box(.05, .045, .035, K, at(-.045, .1, -.44)), box(.05, .045, .03, K, at(-.045, .1, -.2)), box(.004, .032, .034, '#2f4a55', at(-.045, .1, -.459))); for (let i = 0; i < 5; i++) q.push(box(.15, .006, .006, '#31362a', at(.12, .06 - i * .026, -.52, 0, 0, .1)), box(.006, .11, .006, '#31362a', at(.05 + i * .035, .005, -.52, 0, 0, .1)));
  q.push(box(.03, .004, .5, '#7a7350', at(.0, -.05, .22, -.06)), cyl(.0446, .0446, .03, '#8d8a55', at(0, 0, .3, PI / 2), 24)); return q;
}
// 腳邊的草：圍著掩體長，掩體裡踩禿成泥地
const GR = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide, vertexColors: true });
function lawn(n = 1500) {
  const P = [], K = []; for (let b = 0; b < 5; b++) { const a = b * 2.4, dx = Math.cos(a), dz = Math.sin(a), w = .011, h = .13 + (b % 3) * .05, l = .06 + b * .012, x = dx * .03, z = dz * .03, Q = [[x - dz * w, 0, z + dx * w, .3], [x + dz * w, 0, z - dx * w, .3], [x + dx * l * .4, h * .65, z + dz * l * .4, .8], [x + dx * l, h, z + dz * l, 1.15]]; for (const i of [0, 1, 2, 2, 1, 3]) { const q = Q[i]; P.push(q[0], q[1], q[2]); K.push(.2 * q[3], .235 * q[3], .085 * q[3]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((v, i) => i % 3 === 1 ? 1 : 0), 3));
  const m = new THREE.InstancedMesh(g, GR, n), M4 = new THREE.Matrix4(), c = new THREE.Color(); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0, j = 0; i < n && j < 9e3; j++) { const a = r() * PI * 2, d = 1 + 6.2 * r() ** .75, x = Math.cos(a) * d, z = Math.sin(a) * d; if ((x / 2.5) ** 2 + (z / 1.95) ** 2 < 1 && r() > .1) continue; const k = .6 + r() * .9; m.setMatrixAt(i, M4.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6), new THREE.Vector3(k, k, k))); m.setColorAt(i++, c.setHSL(.2 + r() * .06, .5, .55 + r() * .3).multiplyScalar(1.5)); } m.receiveShadow = true; return m;
}
const MUD = patch(new THREE.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: false, color: '#6d5a3f', polygonOffset: true, polygonOffsetFactor: -2 }), ['varying vec3 tP;', 'tP=position;', 'varying vec3 tP;'], 'float r=length(tP.xz/vec2(3.1,2.7));float a=tn(tP.xz*2.2),b=tn(tP.xz*13.),e=tn(tP.xz*48.);col*=.5+a*.35+b*.4+e*.35;diffuseColor.a=smoothstep(1.,.45,r+(a-.5)*.7+(b-.5)*.25)*.92;');
export function sting(tw) {
  const r = new THREE.Group(), L = [], rnd = i => Math.sin(i * 12.9898) * .5;
  for (let k = 0; k < 6; k++) for (let i = 0; i < 13 - (k > 4 ? 5 : 0); i++) { const a = PI + (i + (k % 2) * .5 + (k > 4 ? 2.5 : 0)) / 13 * PI, j = k * 13 + i; L.push(at(Math.cos(a) * 2.65 + rnd(j) * .05, .1 + k * .15 + rnd(j + 40) * .02, Math.sin(a) * 2.05 + rnd(j + 9) * .05, rnd(j + 3) * .1, -a + PI / 2 + rnd(j + 5) * .18, rnd(j + 7) * .1)); }
  for (const [x, z, y, a] of [[-2.1, 1.1, .1, .3], [-2.5, .75, .1, 1.2], [-2.28, .95, .285, .7]]) L.push(at(x, y, z, 0, a)); r.add(bags(L)); const mud = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 5.8).rotateX(-PI / 2), MUD); mud.position.y = .015; mud.receiveShadow = true; r.add(mud, lawn());
  // 彈藥箱、備用發射筒、無線電
  const O = '#4d5436', K = '#22241f', q = [box(1.62, .2, .26, O, at(-1.9, .12, 1.75, 0, .22)), box(1.64, .03, .28, '#434a2f', at(-1.9, .2, 1.75, 0, .22)), box(1.58, .18, .24, '#565d3d', at(-1.92, .32, 1.77, 0, .18)), box(.34, .26, .2, '#474d33', at(-1.75, .13, -.55, 0, .5)), box(.28, .04, .14, K, at(-1.75, .28, -.55, 0, .5)), cyl(.006, .004, 1.1, K, at(-1.86, .8, -.6, 0, 0, .05), 6)]; for (const s of [-.6, 0, .6]) q.push(box(.05, .23, .3, K, at(-1.9 + s * .97, .12, 1.75 - s * .22, 0, .22)));
  mesh(merge(q), M.plain, r).castShadow = true; const TA = .5, mt = new THREE.Matrix4().makeRotationX(TA).setPosition(.2, 1.6, 0), tube = new THREE.Mesh(merge(stinger().map(g => g.applyMatrix4(mt))), M.plain), men = [[.72, .3, 0], [-.85, .05, .08]].map(([x, z, a]) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = a; r.add(g); return g; }); tube.castShadow = true; const pm = tw ? photoMan('tw') : photoMan('us'); men[tw ? 0 : 1].add(pm); if (!tw) men[0].add(tube);
  r.wait = Promise.all([load(), pm.wait]).then(([G]) => { if (!G) return; G.forEach((g, i) => { if (i === (tw ? 0 : 1)) return; const m = new THREE.Mesh(g, MAN); m.castShadow = m.receiveShadow = true; men[i].add(m); }); }); r.men = men; r.scale.setScalar(1.6); return r;
}
// 單獨一名觀測手，站在大型陣地裡
export function trooper(x, z, a, who) { if (who) { const m = photoMan(who, x, z, a); m.scale.setScalar(1.35); return m; } const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = a; g.scale.setScalar(1.35); load().then(G => { if (G) { const m = new THREE.Mesh(G[1], MAN); m.castShadow = true; g.add(m); } }); return g; }
