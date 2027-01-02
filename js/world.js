// 天空、海面、火山島、城市
import { photo } from './scenery.js';
import * as THREE from 'three';
import { relief } from './relief.js';

const fract = x => x - Math.floor(x), hash = (x, y) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
export function vn(x, y) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; }
export const fbm = (x, y, o = 5) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * vn(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5; } return s; };
export const ridge = (x, y) => { let s = 0, a = .5; for (let i = 0; i < 5; i++) { s += a * (1 - Math.abs(vn(x, y) * 2 - 1)); x = x * 2.1 + 5; y = y * 2.1 + 3; a *= .5; } return s; };
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

// 城市建築外牆：窗格與少數亮燈
export function cityMat(sx, sy, o = { roughness: .55, metalness: .25 }, kind = 'mix') {
  const m = new THREE.MeshStandardMaterial(o), gl = kind === 'glass' || kind === 'jade'; sx = sx.toFixed(2); sy = sy.toFixed(2); m.city = !gl;
  m.onBeforeCompile = s => {
      // bL：這面牆上的位置（橫向比例、寬幾公尺、離地幾公尺）；bH：這棟多高。一整塊的方塊由 put() 事先寫好 aB
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 bW,bN,bL;varying vec2 bR;varying float bK,bH;${gl ? '' : 'attribute vec4 aB;'}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvec4 bq=vec4(position,1.);\n#ifdef USE_INSTANCING\nbq=instanceMatrix*bq;\n#endif\nbW=(modelMatrix*bq).xyz;bN=normal;vec3 bo=modelMatrix[3].xyz;\n#ifdef USE_INSTANCING\nbo+=instanceMatrix[3].xyz;\n#endif\nbK=fract(sin(dot(floor(bo.xz),vec2(12.98,78.23)))*4375.85);bL=vec3(-1.,0.,bW.y);bR=bW.xz/17.;bH=0.;
#ifdef USE_INSTANCING
{vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));float X=step(.5,abs(normal.x));bL=vec3(mix(position.x,position.z,X)+.5,mix(sc.x,sc.z,X),position.y*sc.y);bR=position.xz+.5;bH=sc.y;}
#endif
${gl ? '' : 'if(aB.z>0.){bK=aB.x;bL=vec3(-1.,0.,position.y-aB.y);bH=aB.z;}'}`);
      const wall = gl ? `float gl=1.;vec2 pq=vec2(abs(bN.x)>abs(bN.z)?bW.z:bW.x,bW.y)/34.+bK*7.3;vec3 pc=pT_wall2(pq*vec2(1.,.93))*1.25;${kind === 'jade' ? 'pc=mix(vec3(.04,.19,.165),vec3(.36,.62,.55),clamp(dot(pc,vec3(.3,.5,.2))*1.5,0.,1.));pc*=.72+.36*step(.3,fract(bW.y/4.2));' : ''}float pk=pK_wall2;`
        : `float tl=bH>0.?step(30.,bH):step(.62,bK);vec2 cs=mix(vec2(9.,9.9),vec2(14.,26.),tl);float ce=floor(fract(bK*37.7)*8.)+tl*8.;vec2 p=vec2(bL.x<0.?(abs(bN.x)>abs(bN.z)?bW.z:bW.x)/cs.x:bL.x*max(1.,floor(bL.y/cs.x+.5)),bL.z/cs.y),e=fract(p)*.984+.008;vec3 pc=bPick(pS_c_wall,vec2(e.x,1.-(ce+1.-e.y)/16.),dFdx(p)*vec2(1.,.0625),dFdy(p)*vec2(1.,.0625),vec2(1.-(ce+.5)/16.,16.))*1.22*mix(vec3(.84,.9,.96),vec3(1.1,1.03,.95),fract(bK*9.7));float pk=pK_c_wall;`;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 bW,bN,bL;varying vec2 bR;varying float bK,bH;float bG=0.;' + photo(s, ...(gl ? ['wall2'] : ['c_wall', 'c_roof'])) + 'vec3 bPick(sampler2D t,vec2 u,vec2 a,vec2 b,vec2 m){vec2 z=vec2(1.,m.y);float l=max(dot(a*z,a*z),dot(b*z,b*z));return l>.3?textureLod(t,vec2(.5,m.x),9.).rgb:textureLod(t,u,clamp(8.6+.5*log2(max(l,1e-9)),0.,8.)).rgb;}float bh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}').replace('#include <color_fragment>', `#include <color_fragment>
        if(abs(bN.y)<.7){vec2 q=vec2(abs(bN.x)>abs(bN.z)?bW.z:bW.x,bW.y)/vec2(${sx},${sy});vec2 f=fract(q),w=fwidth(q);float a=smoothstep(.14,.2,f.x)*smoothstep(.14,.2,1.-f.x)*smoothstep(.22,.3,f.y)*smoothstep(.1,.16,1.-f.y);a=mix(a,.5,smoothstep(.25,.7,max(w.x,w.y)));float r=bh(floor(q));bG=a*step(.965,r)*(1.-smoothstep(.3,.8,w.x));diffuseColor.rgb*=mix(1.,.34+r*.3,a)*(.6+.4*smoothstep(0.,60.,bW.y));
        // 載好照片後改貼真的外牆：矮的是老公寓、高的是大樓，每棟挑不同一格
        ${wall}pc*=.74+.26*smoothstep(0.,26.,${gl ? 'bW.y' : 'bL.z'});diffuseColor.rgb=mix(diffuseColor.rgb,pc,pk);bG*=1.-pk;}else{diffuseColor.rgb*=.62;${gl ? '' : 'if(bN.y>.7){vec2 e=fract(bR)*.984+.008;float ce=floor(fract(bK*53.1)*8.);diffuseColor.rgb=mix(diffuseColor.rgb,bPick(pS_c_roof,vec2(e.x,1.-(ce+1.-e.y)/8.),dFdx(bR)*vec2(1.,.125),dFdy(bR)*vec2(1.,.125),vec2(1.-(ce+.5)/8.,8.))*.95,pK_c_roof);}'}}`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.5,.85,.4)*bG*.9;');
  };
  m.customProgramCacheKey = () => 'city' + sx + sy + kind; return m;
}
// 一棟一塊的方塊併起來之前，先記下每棟的編號、底和高，外牆才會各不相同
export function cityTag(a) { for (const g of a) { g.computeBoundingBox(); const b = g.boundingBox, n = g.attributes.position.count, v = new Float32Array(n * 4), k = Math.abs(Math.sin((b.min.x + b.max.x) * 6.49 + (b.min.z + b.max.z) * 39.1) * 4375.85) % 1, h = b.max.y - b.min.y; for (let i = 0; i < n; i++) v.set([k, b.min.y, h, 1], i * 4); g.setAttribute('aB', new THREE.BufferAttribute(v, 4)); } return a; }
// 屋頂上的樓梯間、水塔、鐵皮加蓋：輪廓才不會都是平的。B：[x, 頂, z, 寬, 深, 亂數, 轉角]
export function roofs(B) { const L = []; B.forEach(([x, y, z, w, d, k, a = 0], i) => { const c = Math.cos(a), s = Math.sin(a), P = (u, v) => [x + (u * c + v * s) * 1, z + (v * c - u * s) * 1], f = n => (k * n * 97.3) % 1; let p = P((f(1.3) - .5) * w * .45, (f(2.1) - .5) * d * .45); L.push([p[0], y, p[1], Math.min(7, w * .24 + 1), 3 + f(3.7) * 2.4, Math.min(6, d * .22 + 1), a, ['#b5b1a8', '#9c9a95', '#c2beb4'][i % 3]]); if (f(4.9) < .55) { p = P((f(5.3) - .5) * w * .5, (f(6.1) - .5) * d * .5); L.push([p[0], y, p[1], Math.min(13, w * (.3 + f(7.7) * .25)), 2.4, Math.min(10, d * (.3 + f(8.3) * .3)), a, ['#5f8577', '#7f9aa5', '#8d5347', '#8d9690'][i % 4]]); } for (let j = 0; j < 2; j++) { p = P((f(9.1 + j) - .5) * w * .8, (f(10.7 + j) - .5) * d * .8); L.push([p[0], y, p[1], 1.9, 2.6, 1.9, a, '#c9d0d2']); } }); const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), new THREE.MeshStandardMaterial({ roughness: .8 }), L.length), o = new THREE.Object3D(), C = new THREE.Color(); L.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.y = q[6]; o.scale.set(q[3], q[4], q[5]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, C.set(q[7]).multiplyScalar(.7)); }); m.frustumCulled = false; return m; }
// 台北 101：八段式，高約 508 公尺
export function buildTower101() {
  // 照空拍照片：深綠玻璃、下寬上窄的基座、八節往外斜的斗、四角內凹、每節上緣有白色如意、基座頂的圓形古錢、階梯狀塔頂。1 單位 1 公尺，高約 508 公尺
  const tm = cityMat(3.2, 4.2, { color: '#2f8d7c', roughness: .26, metalness: .3 }, 'jade'), tg = new THREE.Group(), trim = tg.trim = new THREE.MeshStandardMaterial({ color: '#b9c9c3', roughness: .45, metalness: .3 }), dark = new THREE.MeshStandardMaterial({ color: '#2b6a5e', roughness: .4, metalness: .5 }), notch = new THREE.MeshStandardMaterial({ color: '#173c3a', roughness: .25, metalness: .6 }), vent = new THREE.MeshStandardMaterial({ color: '#7d7a72', roughness: .8 }), VT = [];
  const add = (g, m) => { const e = new THREE.Mesh(g, m); e.castShadow = true; tg.add(e); }, one = (a0, b0, a1, b1, h, y, m) => { const g = new THREE.BoxGeometry(2, h, 2).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) > 0; p.setXYZ(i, p.getX(i) * (t ? a1 : a0), p.getY(i) + y + h / 2, p.getZ(i) * (t ? b1 : b0)); } g.computeVertexNormals(); add(g, m); };
  const fr = (r0, r1, h, y, m = tm, c = .8) => { one(r0, r0 * c, r1, r1 * c, h, y, m); one(r0 * c, r0, r1 * c, r1, h, y, m); return y + h; }, W = [], face = (r, y, a, b, d, o = 0) => { for (let k = 0; k < 4; k++) { const g = new THREE.BoxGeometry(a, b, d); g.translate(o, y, r); g.rotateY(k * Math.PI / 2); W.push(g); } };
  let y = fr(37, 28, 106, 0, tm, .84); for (let i = 1; i < 6; i++) { const r = 37 - 9 * i * 17 / 106; fr(r + .5, r + .4, 1.1, i * 17, dark, .84); } y = fr(28.6, 28.6, 6, y, dark);
  for (let k = 0; k < 4; k++) for (const [a, b, o, Y] of [[18, 5, 0, 40], [18, 5, 0, 80], [4, 7, -16, 42], [4, 7, 16, 42], [4, 6, -14, 84], [4, 6, 14, 84]]) { const g = new THREE.BoxGeometry(a, b, 1); g.rotateX(-.085); g.translate(o, Y, 37 - 9 * Y / 106 + .1); g.rotateY(k * Math.PI / 2); VT.push(g); }
  for (const g of VT) add(g, vent); for (let k = 0; k < 4; k++) for (const Y of [34, 70, 104]) { const r = (37 - 9 * Y / 106) * .93, g = new THREE.ConeGeometry(2.6, 6, 4); g.rotateY(Math.PI / 4); g.translate(r, Y, r); g.rotateY(k * Math.PI / 2); add(g, trim); }
  for (let k = 0; k < 4; k++) { const g = new THREE.CylinderGeometry(6.8, 6.8, 6, 28).rotateX(Math.PI / 2), q = new THREE.BoxGeometry(4.4, 4.4, .6), t = new THREE.TorusGeometry(6.4, .8, 6, 28); for (const [e, z] of [[g, 28.8], [t, 30]]) { e.translate(0, y - 3, z); e.rotateY(k * Math.PI / 2); add(e, trim); } q.translate(0, y - 3, 30.2); q.rotateY(k * Math.PI / 2); add(q, dark); }
  for (let i = 0; i < 8; i++) { const y0 = y; y = fr(24, 29.4, 33, y); fr(29.8, 29.8, 1.2, y - .6, dark); one(23, 23, 27.4, 27.4, 33, y0, notch); face(29.6, y - 2.4, 9, 1.5, 1.6); face(29.8, y - 4.6, 2.6, 4.6, 1.6); face(30, y - 1, 4, 1.4, 1.8); for (const o of [-24, 24]) face(29.2, y - 1.6, 3.4, 1.4, 1.2, o); fr(24.4, 24.4, .8, y0 + 1, dark); y += .8; }
  y = fr(21, 21, 5, y, dark); y = fr(17, 17.6, 10, y); y = fr(18.4, 18.4, 1.4, y, trim); y = fr(12, 12, 6, y, dark); y = fr(8.4, 11, 22, y); y = fr(12, 12, 1.6, y, trim); y = fr(9, 8, 6, y, trim); y = fr(5.4, 5, 9, y, trim); for (const [r, k] of [[4.4, 3], [3.6, 3], [2.8, 3]]) { y = fr(r, r, k, y, trim); y = fr(r * .7, r * .7, 1.2, y, trim); }
  const sp = new THREE.CylinderGeometry(.4, 1.8, 46, 8); sp.translate(0, y + 23, 0); add(sp, trim); for (const g of W) add(g, trim); return tg;
}

export const MAPS = {
  kinma: { name: '金門、馬祖', sub: '第一戰場', geo: 'kinma', zen: [.07, .19, .42], hor: [.6, .7, .78], sunC: [3.2, 2.9, 2.4], sun: [-.5, .5, -.6], fog: .00008, deep: [.008, .04, .055], cloud: .5, amb: 1, sunI: 3.3, exp: .82, dark: 0 },
  penghu: { name: '台灣海峽、澎湖', sub: '第二戰場', geo: 'penghu', zen: [.04, .18, .46], hor: [.5, .68, .84], sunC: [3.6, 3.1, 2.3], sun: [.5, .46, -.66], fog: .000065, deep: [.003, .05, .085], cloud: .42, amb: 1.05, sunI: 3.5, exp: .82, dark: 0 },
  kinma_n: { name: '金門、馬祖（夜）', hidden: 1, geo: 'kinma', zen: [.006, .011, .028], hor: [.05, .075, .13], sunC: [.42, .5, .68], sun: [.42, .4, -.75], fog: .000075, deep: [.002, .008, .018], cloud: .55, amb: .6, sunI: 1.25, exp: 1.3, dark: 1, lc: [.62, .76, 1], stars: 1 },
  penghu_n: { name: '台灣海峽、澎湖（夜）', hidden: 1, geo: 'penghu', zen: [.008, .014, .034], hor: [.055, .085, .15], sunC: [.46, .54, .72], sun: [.42, .4, -.75], fog: .00007, deep: [.002, .009, .02], cloud: .45, amb: 1.25, sunI: 1, exp: 1.25, dark: 1 },
  penghu_d: { name: '台灣海峽、澎湖（破曉）', hidden: 1, geo: 'penghu', zen: [.06, .11, .24], hor: [.7, .5, .42], sunC: [4, 2.2, 1.1], sun: [.6, .16, -.78], fog: .00007, deep: [.004, .028, .055], cloud: .6, amb: .9, sunI: 2.8, exp: .88, dark: .5 },
  ocean: { name: '西太平洋', hidden: 1, open: 1, zen: [.05, .1, .2], hor: [.62, .46, .36], sunC: [4.4, 2.5, 1.2], sun: [-.5, .2, -.84], fog: .000075, deep: [.004, .024, .05], cloud: .7, amb: .9, sunI: 3, exp: .85, dark: .55 },
  ocean_d: { name: '西太平洋（日）', hidden: 1, open: 1, zen: [.04, .18, .46], hor: [.5, .68, .84], sunC: [3.6, 3.1, 2.3], sun: [.5, .46, -.66], fog: .000065, deep: [.003, .035, .075], cloud: .5, amb: 1.05, sunI: 3.5, exp: .82, dark: 0 },
  ocean_n: { name: '西太平洋（夜）', hidden: 1, open: 1, zen: [.008, .014, .034], hor: [.055, .085, .15], sunC: [.46, .54, .72], sun: [.42, .4, -.75], fog: .00007, deep: [.002, .009, .02], cloud: .45, amb: 1.25, sunI: 1, exp: 1.25, dark: 1 },
  beach: { name: '台灣西岸（虛構海灘）', hidden: 1, open: 1, zen: [.09, .22, .44], hor: [.66, .7, .72], sunC: [3.8, 3, 2.1], sun: [-.6, .5, .42], fog: .000085, deep: [.012, .05, .06], cloud: .58, amb: 1.4, sunI: 3.4, exp: .82, dark: .1 },
  beach_s: { name: '台北（黃昏）', hidden: 1, open: 1, zen: [.13, .2, .34], hor: [.92, .66, .46], sunC: [4.6, 2.9, 1.5], sun: [-.8, .27, .1], fog: .00012, deep: [.012, .04, .06], cloud: .62, amb: 1.25, sunI: 3.3, exp: .84, dark: .2 },
  beach_n: { name: '馬祖（夜，藍眼淚）', hidden: 1, open: 1, blue: 1, zen: [.02, .034, .085], hor: [.2, .15, .17], sunC: [.46, .54, .72], sun: [.4, .5, .55], fog: .00009, deep: [.002, .009, .02], cloud: .5, amb: 3.4, sunI: 2.6, exp: 1.25, dark: 1, lc: [.7, .8, 1], stars: 1 },
  beach_hl: { name: '花蓮', hidden: 1, open: 1, zen: [.05, .2, .5], hor: [.56, .7, .84], sunC: [3.8, 3.2, 2.4], sun: [.5, .55, -.4], fog: .00006, deep: [.004, .05, .12], cloud: .5, amb: 1.3, sunI: 3.6, exp: .82, dark: 0, shoal: .55 },
  beach_oki: { name: '沖繩', hidden: 1, open: 1, zen: [.05, .22, .54], hor: [.62, .78, .88], sunC: [3.9, 3.4, 2.7], sun: [-.45, .62, -.35], fog: .000055, deep: [.004, .055, .115], cloud: .52, amb: 1.35, sunI: 3.7, exp: .8, dark: 0, shoal: 1 },
  city: { name: '台北', sub: '第三戰場', zen: [.13, .17, .22], hor: [.56, .52, .47], sunC: [4.2, 2.6, 1.25], sun: [-.78, .16, -.6], fog: .000115, deep: [.014, .024, .032], cloud: .82, amb: .8, sunI: 2.7, exp: .86, dark: 1 },
  sea: { name: '火山群島', hidden: 1, sub: '虛構場景', zen: [.05, .17, .42], hor: [.52, .66, .8], sunC: [3.4, 2.9, 2.2], sun: [-.55, .42, -.62], fog: .00007, deep: [.004, .032, .066], cloud: .5, amb: 1, sunI: 3.4, exp: .82, dark: 0 }
};

const SKY = `uniform vec3 zen,hor,sunC,sun;uniform float cloud,dark,time;uniform sampler2D nz;
vec3 skyBase(vec3 d){float h=max(d.y,0.);vec3 c=mix(hor,zen,1.-exp(-h*3.6));float s=max(dot(d,sun),0.);c+=sunC*(pow(s,6.)*.07+pow(s,60.)*.14);return c;}
vec4 clouds(vec3 d){if(d.y<.012)return vec4(0.);vec2 p=d.xz/(d.y+.09)*.055+time*.0006;float a=texture2D(nz,p).r*.55+texture2D(nz,p*2.7+.3).g*.3+texture2D(nz,p*7.1).b*.15;
 float b=texture2D(nz,p+sun.xz*.012).r*.55+texture2D(nz,(p+sun.xz*.012)*2.7+.3).g*.3+.075;float k=smoothstep(.72-cloud*.42,.98-cloud*.3,a);
 float l=clamp(.55+(a-b)*3.2,0.,1.);float s=max(dot(d,sun),0.);vec3 c=mix(mix(hor*.62,hor*vec3(.36,.4,.5),dark),mix(vec3(1.06),hor*1.25,dark),l)+sunC*pow(s,9.)*.2;return vec4(c,k*smoothstep(.012,.12,d.y));}`;

export class World {
  constructor(scene, id, noise, touch) {
    this.id = id; const c = this.cfg = MAPS[id]; this.g = new THREE.Group(); scene.add(this.g); this.scene = scene; this.t = 0; this.columns = []; this.islands = [];
    const V = a => new THREE.Vector3(...a);
    this.sun = V(c.sun).normalize();
    this.u = { zen: { value: V(c.zen) }, hor: { value: V(c.hor) }, sunC: { value: V(c.sunC) }, sun: { value: this.sun }, cloud: { value: c.cloud }, dark: { value: c.dark }, time: { value: 0 }, nz: { value: noise }, stars: { value: c.stars || 0 } };
    scene.fog = new THREE.FogExp2(new THREE.Color().setRGB(c.hor[0] * .92, c.hor[1] * .94, c.hor[2] * .97), c.fog);
    const dome = this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: this.u, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: 'uniform float stars;' + SKY + 'varying vec3 d;void main(){vec3 v=normalize(d);vec3 c=skyBase(v);float s=max(dot(v,sun),0.);c+=sunC*smoothstep(.99955,.9998,s)*7.;if(stars>.5&&v.y>.02){vec3 g=floor(v*190.);float q=fract(sin(dot(g,vec3(12.98,78.23,37.7)))*43758.5);c+=vec3(.8,.9,1.)*step(.9965,q)*smoothstep(.02,.3,v.y)*smoothstep(.5,.1,length(fract(v*190.)-.5))*1.5;}vec4 k=clouds(v);c=mix(c,k.rgb,k.a*.93);gl_FragColor=vec4(c,1.);}' })); dome.frustumCulled = false; dome.renderOrder = -10; this.g.add(dome);
    this.light = new THREE.DirectionalLight(new THREE.Color().setRGB(...(c.lc || [1, .93 - c.dark * .1, .82 - c.dark * .18])), c.sunI); this.light.castShadow = true; const s = this.light.shadow; s.mapSize.setScalar(touch ? 1024 : 2048); s.camera.left = s.camera.bottom = -45; s.camera.right = s.camera.top = 45; s.camera.near = 10; s.camera.far = 500; s.bias = -.0004; s.normalBias = .06; this.g.add(this.light, this.light.target);
    this.g.add(new THREE.HemisphereLight(new THREE.Color(...c.hor), new THREE.Color(.1, .13, .16), .7 * c.amb));
    this.spin = []; c.geo ? this.strait(c.geo, touch) : id !== 'city' ? this.sea() : this.city(noise, touch); this.water(); this.cloudPuffs(noise, touch);
  }
  water() {
    const isl = this.islands.slice(0, 8).map(i => new THREE.Vector4(i.x, i.z, i.r, 0)); while (isl.length < 8) isl.push(new THREE.Vector4(1e6, 1e6, 1, 0));
    const g = new THREE.RingGeometry(.5, 26000, 72, 40); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), k = (r / 26000) ** 2.2 * 26000 / Math.max(r, .01); p.setXYZ(i, x * k, 0, -y * k); }
    this.sea_ = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ...this.u, deep: { value: new THREE.Vector3(...this.cfg.deep) }, isl: { value: isl }, fogK: { value: this.cfg.fog }, coast: { value: this.id === 'city' ? 1 : 0 }, blue: { value: this.cfg.blue ? 1 : 0 }, shoal: { value: this.cfg.shoal || 0 } },
      vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: SKY + `uniform vec3 deep;uniform vec4 isl[8];uniform float fogK,coast,blue,shoal;varying vec3 w;
      void main(){vec3 v=cameraPosition-w;float L=length(v);v/=L;float t=time;
        vec2 W1=mat2(.8,.6,-.6,.8)*w.xz,W2=mat2(.34,.94,-.94,.34)*w.xz,W3=mat2(-.57,.82,-.82,-.57)*w.xz;vec4 a=texture2D(nz,W1*.0047+vec2(t*.008,t*.005)),b=texture2D(nz,W2*.0213-vec2(t*.012,-t*.015)),c=texture2D(nz,W3*.081+vec2(-t*.03,t*.024)),e=texture2D(nz,W2*.00083+t*.001),a2=texture2D(nz,W3*.0031-t*.004);a=mix(a,a2,.5);
        float f1=1./(1.+L*L*.000012),f2=1./(1.+L*.0011);
        vec2 n=(a.rg-.5)*.5*f2+(b.ba-.5)*.62*f2+(c.rg-.5)*.7*f1+(e.rg-.5)*.16;vec3 N=normalize(vec3(n.x*.44,1.,n.y*.44));
        vec3 R=reflect(-v,N);R.y=abs(R.y);float F=.02+.98*pow(1.-clamp(dot(N,v),0.,1.),5.);F*=.78;
        vec3 body=deep*(1.+e.b*.9)+deep*vec3(.4,1.6,1.7)*max(0.,(b.b+c.r)-.85)*.55;float foam=0.;
        for(int i=0;i<8;i++){float d=distance(w.xz,isl[i].xy)-isl[i].z+(a.r-.5)*isl[i].z*.22;float k=1.-smoothstep(0.,isl[i].z*.3,d);body=mix(body,vec3(.03,.26,.27),k*.6);foam+=smoothstep(.93,1.,k)*smoothstep(.4,.75,c.g+b.r*.5);}
        if(shoal>0.){float d=-w.z+(a.r-.5)*180.+(a2.g-.5)*160.;body=mix(body,vec3(.045,.42,.4)*(.8+e.b*.5),shoal*.92*(1.-smoothstep(60.,shoal>.9?900.:330.,d)));foam+=(1.-smoothstep(0.,26.,abs(d-14.)))*smoothstep(.5,.85,c.g+b.r*.4)*.7;}
        if(coast>.5){float d=w.z+2560.+(a.r-.5)*160.;foam+=(1.-smoothstep(0.,60.,abs(d)))*smoothstep(.55,.9,c.g+b.r*.4)*.6;}
        vec3 col=mix(body,skyBase(R),F);vec3 H=normalize(v+sun);float sp=pow(max(dot(N,H),0.),mix(420.,130.,clamp(L/5000.,0.,1.)));col+=sunC*sp*1.6;
        foam+=smoothstep(.82,1.,b.r*.62+c.b*.46)*.34*f2;col=mix(col,vec3(.8,.85,.88)*(1.-coast*.4),clamp(foam,0.,.85)*(1.-blue*.92));
        if(blue>.5){float g=0.,k=smoothstep(.36,.72,b.r*.55+c.g*.35+a.g*.25),d=-w.z+(a.r-.5)*70.;g=exp(-max(d-6.,0.)/34.)*(.45+.55*sin(d*.11+t*.9+a.g*9.))+.5*exp(-max(d,0.)/260.)*smoothstep(.52,.74,a.b*.5+b.g*.5);for(int i=0;i<8;i++){float q=distance(w.xz,isl[i].xy)-isl[i].z+(a.r-.5)*26.;g+=exp(-max(q,0.)/24.)*(.6+.4*sin(q*.22-t*1.1+a.b*8.));}g+=.35*smoothstep(.6,.8,b.r*.5+a.g*.5)*exp(-max(d,0.)/420.);col+=vec3(0.,.26,1.25)*min(max(g,0.),1.1)*(.22+k*.95)+vec3(.02,.3,.4)*pow(clamp(g*k,0.,1.),3.);}
        float fg=1.-exp(-L*L*fogK*fogK);col=mix(col,skyBase(normalize(vec3(-v.x,.01,-v.z))),fg);gl_FragColor=vec4(col,1.);}` })); this.sea_.frustumCulled = false; this.g.add(this.sea_);
  }
  cloudPuffs(noise, touch) {
    const n = touch ? 9 : 15, q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); const P = [], S = [];
    for (let i = 0; i < n; i++) { const a = i * 2.4 + 1, r = 1800 + (i * 733 % 5200), x = Math.cos(a) * r, z = Math.sin(a) * r - 2200, y = 1150 + (i * 137 % 520); for (let k = 0; k < 6; k++) { const s = 340 + hash(i, k) * 460; P.push(x + (hash(k, i) - .5) * 900, y + (hash(i + 3, k) - .5) * 130, z + (hash(k + 5, i) - .5) * 700, s); S.push(hash(i, k + 9)); } }
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(P), 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(S), 1));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'attribute vec4 aP;attribute float aS;varying vec2 u;varying float s,f;void main(){u=uv;s=aS;vec4 m=viewMatrix*vec4(aP.xyz,1.);f=smoothstep(60.,700.,-m.z)*(1.-smoothstep(6000.,10000.,-m.z));m.xy+=position.xy*aP.w*vec2(1.5,.75);gl_Position=projectionMatrix*m;}', fragmentShader: SKY + 'varying vec2 u;varying float s,f;void main(){vec2 p=u*2.-1.;vec4 n=texture2D(nz,u*.5+s);float e=n.r*.6+n.b*.4;float a=smoothstep(1.,.1,length(p)+(.5-e)*1.2)*smoothstep(1.,.6,max(abs(p.x),abs(p.y)))*f*.62;vec3 c=mix(mix(vec3(.5,.58,.68),hor*.5,dark),mix(vec3(1.05),hor*1.15,dark),clamp(u.y*.9+(e-.5)*.7,0.,1.));gl_FragColor=vec4(c,a);}' })); m.frustumCulled = false; m.renderOrder = 4; this.g.add(m);
  }
  terrain(x0, z0, w, d, nx, nz_, hf, colf) {
    const g = new THREE.PlaneGeometry(w, d, nx, nz_); g.rotateX(-Math.PI / 2); g.translate(x0, 0, z0); const p = g.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) p.setY(i, hf(p.getX(i), p.getZ(i))); g.computeVertexNormals(); const n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const k = colf(p.getX(i), p.getY(i), p.getZ(i), n.getY(i)); c.set(k, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const M = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0 }), city = !this.cfg.geo; M.customProgramCacheKey = () => 'land' + city;
    // 山貼樹林的空拍、市區平地貼街道的空拍；暗暗的夜晚照原本的亮度
    M.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 lW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nlW=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 lW;' + photo(s, ...(city ? ['c_forest', 'c_ground'] : ['c_forest']))).replace('#include <color_fragment>', `#include <color_fragment>
      {vec3 c=diffuseColor.rgb;float gr=smoothstep(.06,.3,(c.g-max(c.r,c.b))/max(c.g,.01));float l=dot(c,vec3(.3,.5,.2));${city ? 'float fl=(1.-smoothstep(28.,42.,lW.y))*smoothstep(-2.,1.,lW.y)*pK_c_ground;' : 'float fl=0.;'}if(gr>.01&&fl<.98&&lW.y>-1.){vec3 f=mix(texture2D(pS_c_forest,lW.xz/vec2(190.,95.)).rgb,texture2D(pS_c_forest,lW.zx/vec2(610.,305.)).rgb,.4);c=mix(c,f*(l*6.+.35),gr*pK_c_forest*.92);}${city ? 'if(fl>.01)c=mix(c,texture2D(pS_c_ground,lW.xz/vec2(230.,130.)).rgb*1.1,fl);' : ''}diffuseColor.rgb=c;}`); };
    const m = new THREE.Mesh(g, M); m.renderOrder = .5; this.g.add(m); return m;
  }
  sea() {
    const list = [{ x: 900, z: -4700, r: 1500, h: 1050, v: 1 }, { x: -2900, z: -3300, r: 760, h: 300 }, { x: 3500, z: -2700, r: 820, h: 360 }, { x: -4200, z: -6200, r: 1200, h: 520 }, { x: 4300, z: -6600, r: 1000, h: 430 }, { x: -1500, z: -7600, r: 700, h: 260 }, { x: 2600, z: 2600, r: 640, h: 230 }];
    if (this.cfg.open) { this.islands = []; this.h = () => -40; return; } this.islands = list;
    const one = (i, x, z) => {
      const dx = x - i.x, dz = z - i.z, a = Math.atan2(dz, dx), r = Math.hypot(dx, dz) / (i.r * (.8 + .42 * fbm(Math.cos(a) * 1.7 + i.x, Math.sin(a) * 1.7 + i.z, 3))); if (r > 1.25) return -40;
      const n = ridge(x * .0016, z * .0016), f = fbm(x * .006, z * .006, 4); let h;
      if (i.v) { h = i.h * Math.pow(Math.max(0, 1 - r), 1.75) * (1 + (n - .5) * .5 * sm(0, .25, r)) + 70 * (1 - r) * f; const cr = Math.hypot(dx, dz) / 150; if (cr < 1) h = Math.min(h, i.h * .74 - 90 * (1 - cr * cr)); } else h = i.h * Math.max(0, 1 - r) ** .8 * Math.max(0, n * 1.9 - .45) * (.75 + .5 * f) + 26 * (1 - r);
      return h - 3 - 40 * Math.max(0, r - 1);
    };
    this.h = (x, z) => { let m = -40; for (const i of list) if (Math.abs(x - i.x) < i.r * 1.4 && Math.abs(z - i.z) < i.r * 1.4) m = Math.max(m, one(i, x, z)); return m; };
    for (const i of list) this.terrain(i.x, i.z, i.r * 2.5, i.r * 2.5, i.v ? 170 : 90, i.v ? 170 : 90, (x, z) => one(i, x, z), (x, y, z, ny) => {
      const f = fbm(x * .012, z * .012, 3); if (y < 7) return [.52, .45, .3]; const f2 = fbm(x * .05, z * .05, 3); let g = [.03 + f * .045 + f2 * .015, .05 + f * .05 + f2 * .03, .022 + f * .02]; const rock = [.13 + f * .06, .115 + f * .05, .1], k = Math.max(sm(.78, .55, ny), i.v ? sm(260, 560, y + f * 160) : 0); if (i.v && y > 640) rock.splice(0, 3, .07, .055, .05); return g.map((v, j) => v * (1 - k) + rock[j] * k);
    });
    // 熔岩
    const v = list[0], hv = (x, z) => one(v, x, z), lava = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 1.25, .16) });
    const d = new THREE.Mesh(new THREE.CircleGeometry(118, 40), lava); d.rotation.x = -Math.PI / 2; d.position.set(v.x, v.h * .74 - 48, v.z); this.g.add(d);
    for (let k = 0; k < 6; k++) { let a = .5 + k * 1.06, x = v.x + Math.cos(a) * 140, z = v.z + Math.sin(a) * 140; const pts = []; for (let i = 0; i < 42 + k * 5; i++) { const y = hv(x, z); pts.push([x, y + 5, z]); const e = 9; let gx = hv(x + e, z) - hv(x - e, z), gz = hv(x, z + e) - hv(x, z - e), l = Math.hypot(gx, gz) || 1; const ox = (x - v.x), oz = (z - v.z), ol = Math.hypot(ox, oz); x += (-gx / l * .6 + ox / ol * .7) * 12; z += (-gz / l * .6 + oz / ol * .7) * 12; } const pos = [], idx = []; pts.forEach((p, i) => { const q = pts[Math.min(i + 1, pts.length - 1)], r = pts[Math.max(i - 1, 0)], dx = q[0] - r[0], dz = q[2] - r[2], l = Math.hypot(dx, dz) || 1, w = (9 - k * .7) * (1 - i / pts.length) + 1.2; pos.push(p[0] - dz / l * w, p[1], p[2] + dx / l * w, p[0] + dz / l * w, p[1], p[2] - dx / l * w); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, lava.clone()); m.material.side = 2; this.g.add(m); }
    this.vent = new THREE.Vector3(v.x, v.h * .74, v.z); this.column(v.x, v.h * .7, v.z, 260, 2300, 1, .5); this.column(-2800, 60, -3300, 60, 900, .8, 1); this.column(3650, 90, -2600, 70, 1000, .8, 1);
    if (this.id === 'sea') this.fw = [[-500, 1000, -4300], [1700, 1150, -4100], [600, 1400, -4400], [2400, 900, -4500], [-900, 800, -4700]].map(a => new THREE.Vector3(...a));
  }
  // 金門馬祖：花崗岩丘陵島；澎湖：平頂玄武岩島。位置依實際方位，距離壓縮
  strait(geo, touch) {
    const K = geo === 'kinma', E = K ? [[-3250, -4500, 1050, 620, 52], [-1550, -4850, 980, 800, 253], [-2400, -4680, 720, 330, 26], [-4900, -4250, 520, 420, 110], [2500, -5300, 780, 480, 248], [3750, -6200, 720, 430, 298], [4950, -4300, 460, 320, 174], [5650, -7000, 380, 380, 120]]
      : [[-450, -4750, 1350, 930, 22], [-900, -6250, 520, 420, 16], [-1900, -7000, 1050, 520, 22], [-3850, -5750, 430, 1350, 44], [3950, -3050, 600, 460, 30], [2600, -5900, 520, 380, 28], [-3700, -3300, 330, 300, 40], [4900, -6600, 420, 420, 26]];
    this.islands = E.map(([x, z, a, b]) => ({ x, z, r: Math.min(a, b) * .82 }));
    const pads = K ? [] : [[-250, -4700, 480, 16]];
    const hf = (x, z) => {
      let h = -40; for (const [cx, cz, a, b, H] of E) { const dx = (x - cx) / a, dz = (z - cz) / b, d = Math.hypot(dx, dz); if (d > 1.4) continue; const an = Math.atan2(dz, dx), q = d / (.82 + .36 * fbm(Math.cos(an) * 1.9 + cx * .01, Math.sin(an) * 1.9 + cz * .01, 4));
        const g = q > 1 ? -3 - 60 * (q - 1) : K ? 13 * sm(1, .9, q) + H * (1 - q) ** 1.25 * (.55 + .9 * ridge(x * .0022, z * .0022)) - 3 : H * (.35 * sm(1, .95, q) + .65 * sm(.94, .87, q + (fbm(x * .008, z * .008, 3) - .5) * .12)) + 3.5 * fbm(x * .004, z * .004, 3) * sm(1, .8, q) - 3; h = Math.max(h, g); }
      for (const [px, pz, R, H] of pads) h += (H - h) * sm(R * 1.25, R, Math.hypot(x - px, z - pz)); return h; };
    this.h = hf;
    const col = (x, y, z, ny) => { const f = fbm(x * .011, z * .011, 3), g = fbm(x * .05, z * .05, 3); if (y < 5) return [.55, .5, .38]; const cl = sm(.93, .78, ny);
      const a = K ? [.05 + f * .06, .085 + f * .07, .035 + f * .02] : [.17 + f * .1, .19 + f * .09, .075], b = K ? [.34 + g * .12, .27 + g * .1, .22 + g * .08] : [.055 + g * .05, .05 + g * .045, .048 + g * .04], k = Math.max(cl, K ? sm(.56, .72, g + y * .0004) * .8 : 0); return a.map((v, i) => v * (1 - k) + b[i] * k); };
    const T = K ? [[-3000, -4600, 5400, 2300, 210, 90], [3300, -5700, 3600, 2400, 140, 90], [4950, -4300, 1300, 960, 56, 42], [5650, -7000, 1100, 1100, 40, 40]] : [[-1100, -5800, 4600, 4300, 200, 190], [-3850, -5750, 1200, 3700, 60, 170], [3950, -3050, 1700, 1300, 80, 62], [2600, -5900, 1450, 1080, 56, 42], [-3700, -3300, 950, 860, 44, 40], [4900, -6600, 1200, 1200, 40, 40]];
    for (const [x, z, a, b, n, m] of T) this.terrain(x, z, a, b, touch ? n * .8 | 0 : n, touch ? m * .8 | 0 : m, hf, col);
    // 聚落：紅瓦矮房
    const P = [], o = new THREE.Object3D(); for (let i = 0; P.length < (touch ? 220 : 380) && i < 9000; i++) { const e = E[i % E.length], c = i % 3, vx = e[0] + (hash(e[0], c) - .5) * e[2], vz = e[1] + (hash(e[1], c) - .5) * e[3], x = vx + (hash(i, 1) - .5) * 260, z = vz + (hash(i, 2) - .5) * 200, y = hf(x, z); if (y < 7 || y > 70 || Math.abs(hf(x + 9, z) - y) > 3 || pads.some(p => Math.hypot(x - p[0], z - p[1]) < p[2])) continue; P.push([x, y, z, hash(i, 3)]); }
    const wall = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), new THREE.MeshStandardMaterial({ color: '#cfc4ae', roughness: .9 }), P.length), roof = new THREE.InstancedMesh(new THREE.CylinderGeometry(.1, .72, .5, 4, 1).rotateY(Math.PI / 4).translate(0, .25, 0), new THREE.MeshStandardMaterial({ color: '#8d3b26', roughness: .85 }), P.length);
    P.forEach(([x, y, z, q], i) => { const w = 13 + q * 9, h = 7 + q * 6; o.position.set(x, y - 2, z); o.rotation.y = q * 6; o.scale.set(w, h + 2, w * .7); o.updateMatrix(); wall.setMatrixAt(i, o.matrix); o.position.y = y + h; o.scale.set(w * 1.05, 8, w * .75); o.updateMatrix(); roof.setMatrixAt(i, o.matrix); }); for (const m of [wall, roof]) { m.frustumCulled = false; this.g.add(m); }
    // 地標
    const white = new THREE.MeshStandardMaterial({ color: '#eef0ec', roughness: .6 }), dk = new THREE.MeshStandardMaterial({ color: '#59605f', roughness: .8 }), put = (geo_, mat, x, y, z) => { const m = new THREE.Mesh(geo_, mat); m.position.set(x, y, z); this.g.add(m); return m; };
    const light = (x, z) => { const y = hf(x, z); put(new THREE.CylinderGeometry(5, 8, 46, 14), white, x, y + 21, z); put(new THREE.CylinderGeometry(7, 7, 2, 14), dk, x, y + 45, z); put(new THREE.CylinderGeometry(4, 4, 8, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.2, 1.2) }), x, y + 50, z); put(new THREE.ConeGeometry(5.5, 6, 12), dk, x, y + 57, z); };
    if (K) { light(4880, -4130); this.places = [['金門　太武山', -1550, 330, -4850], ['烈嶼', -4900, 190, -4250], ['馬祖　南竿', 2500, 330, -5300], ['北竿', 3750, 380, -6200], ['東引', 4950, 260, -4300]]; }
    else {
      light(-3850, -4640); this.places = [['澎湖　馬公', -450, 120, -4750], ['西嶼', -3850, 140, -5750], ['白沙', -1900, 120, -7000], ['七美', 3950, 120, -3050], ['跨海大橋', -3050, 120, -6700]];
      // 跨海大橋：白沙到西嶼
      const a = new THREE.Vector3(-3620, 16, -6480), b = new THREE.Vector3(-2560, 16, -6900), L = a.distanceTo(b), br = new THREE.Group(); br.position.copy(a).lerp(b, .5); br.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); this.g.add(br); const add = (g, m, x, y) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, 0); br.add(q); return q; };
      add(new THREE.BoxGeometry(L, 3, 15), white, 0, 0); for (let i = -9; i <= 9; i++) add(new THREE.BoxGeometry(5, 26, 13), dk, i * L / 19, -14); for (const s of [-1, 1]) { const q = add(new THREE.TorusGeometry(56, 2.2, 6, 28, Math.PI), new THREE.MeshStandardMaterial({ color: '#c8452e', roughness: .5 }), 0, -8); q.position.z = s * 7; q.scale.y = .8; }
      // 中屯風車
      for (let i = 0; i < 6; i++) { const x = -1130 + i * 95, z = -6130 - (i % 2) * 90, y = Math.max(2, hf(x, z)); put(new THREE.CylinderGeometry(1.4, 2.6, 78, 10), white, x, y + 38, z); const rt = new THREE.Group(); rt.position.set(x, y + 78, z + 5); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(2, 38, .7).translate(0, 19, 0), white); m.rotation.z = k * 2.094; rt.add(m); } this.g.add(rt); this.spin.push(rt); }
      // 七美雙心石滬
      const sh = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const t = i / 40 * 6.283, X = 16 * Math.sin(t) ** 3, Y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); i ? sh.lineTo(X, Y) : sh.moveTo(X, Y); }
      for (const [s, dx, dz] of [[3.6, 0, 0], [2.6, 62, -48]]) { const c = new THREE.CatmullRomCurve3(sh.getPoints().map(p => new THREE.Vector3(p.x, 0, -p.y)), true), m = put(new THREE.TubeGeometry(c, 60, .55, 5, true), dk, 3700 + dx, 1.2, -2420 + dz); m.scale.setScalar(s); }
    }
  }
  column(x, y, z, w, h, op = 1, fire = 1) {
    const g = new THREE.PlaneGeometry(1, 1, 1, 14); g.translate(0, .5, 0);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, uniforms: { ...this.u, b: { value: new THREE.Vector3(x, y, z) }, s: { value: new THREE.Vector4(w, h, op, fire) }, fogK: { value: this.cfg.fog } },
      vertexShader: 'uniform vec3 b;uniform vec4 s;varying vec2 u;varying float L;void main(){u=uv;vec3 p=b;float t=uv.y;p.y+=t*s.y;p.x+=t*t*s.y*.38;vec3 r=normalize(cross(vec3(0,1,0),cameraPosition-b));p+=r*position.x*s.x*(1.+t*5.);L=distance(p,cameraPosition);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader: SKY + `uniform vec4 s;uniform float fogK;uniform vec3 b;varying vec2 u;varying float L;void main(){float q=b.x*.013;float X=(u.x-.5)*(1.+u.y*5.);vec2 p=vec2(X*.17+q,u.y*s.y/s.x*.1-time*.02);
      float n=texture2D(nz,p).r*.55+texture2D(nz,p*2.6+.2).g*.3+texture2D(nz,p*6.+vec2(0.,-time*.02)).b*.15;float e=abs(u.x-.5)*2.;float a=smoothstep(1.,.25,e+(.5-n)*1.5)*smoothstep(1.,.45,u.y)*smoothstep(0.,.015,u.y)*s.z;
      float l=clamp(n*1.5-.35+(u.x-.5)*-.35,0.,1.);vec3 c=mix(vec3(.022,.022,.026),mix(vec3(.3,.31,.33),hor*.42,dark),l*(.35+u.y*.65));float f=smoothstep(.13,0.,u.y)*s.w*smoothstep(.35,.75,n);c+=vec3(5.,1.5,.25)*f;float fg=1.-exp(-L*L*fogK*fogK);c=mix(c,hor,fg*.9);gl_FragColor=vec4(c,a*.94);}` })); m.frustumCulled = false; m.renderOrder = 3; this.g.add(m); this.columns.push(new THREE.Vector3(x, y, z));
  }
  city(noise, touch) {
    const river = (x, z) => Math.abs(x + 2300 + Math.sin(z * .0011) * 520 + Math.sin(z * .0031) * 90);
    // 後面的山是真實地形（tools/relief.py 的 tpf）；山底下的平地讓開，兩邊收尾的地方平地還在
    const MZ = -2900, hill = relief('tpf', { y: 6, far: 9500, tint: [1.12, 1, .84], mist: [.45, 420] })(); hill.position.set(0, 0, MZ); hill.scale.y = 1.25; this.g.add(hill); const mh = (x, z) => (hill.userData.at?.(x, z - MZ) ?? -99) * 1.25;
    const hf = (x, z) => { const c = sm(-2520, -2640, z), rv = sm(95, 170, river(x, z)), q = z - MZ; return -22 + c * 27 * (.05 + rv * .95) - 13 * c * rv * sm(4450, 5000, Math.hypot(x, q)) * sm(1.24, 1.14, Math.abs(Math.atan2(x, -q))); }, gh = (x, z) => Math.max(hf(x, z), mh(x, z));
    this.h = (x, z) => Math.max(gh(x, z), this.bh(x, z));
    this.terrain(0, -7400, 26000, 9800, touch ? 150 : 210, touch ? 70 : 100, hf, (x, y, z, ny) => { const f = fbm(x * .006, z * .006, 3); return y < 14 ? f > .47 ? [.03, .05, .025] : [.045 + f * .04, .047 + f * .04, .05 + f * .04] : [.04 + f * .05, .065 + f * .05, .04 + f * .03]; });
    const cell = 82, grid = new Map(), key = (x, z) => Math.round(x / cell) + ',' + Math.round(z / cell); const T = this.tower = new THREE.Vector3(420, 4, -3750); this.bh = (x, z) => Math.hypot(x - T.x, z - T.z) < 46 ? 470 : grid.get(key(x, z)) ?? -99;
    const B = [], cells = new Map(), put = b => { const k = key(b[0], b[2]); (cells.get(k) || cells.set(k, []).get(k)).push(b); };
    // 碰撞：gh 是不含建築的地面；hit 傳回撞到的建築面法線與陷入深度
    this.gh = gh; this.hit = (x, y, z, r = 5) => {
      const box = (cx, cz, w, d, top) => { const dx = x - cx, dz = z - cz, px = w + r - Math.abs(dx), pz = d + r - Math.abs(dz), py = top + r * .5 - y; if (px <= 0 || pz <= 0 || py <= 0) return null; return py < 9 && py < px && py < pz ? { nx: 0, ny: 1, nz: 0, d: py } : px < pz ? { nx: Math.sign(dx) || 1, ny: 0, nz: 0, d: px } : { nx: 0, ny: 0, nz: Math.sign(dz) || 1, d: pz }; };
      if (y < 540 && Math.hypot(x - T.x, z - T.z) < 90) { const q = y - T.y, hw = q < 116 ? 38 - q * .09 : q < 396 ? 29 : q < 430 ? 14 : 4; return box(T.x, T.z, hw, hw, 512); }
      if (y > 330) return null; const i = Math.round(x / cell), j = Math.round(z / cell); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of cells.get((i + a) + ',' + (j + b)) || []) { const h = box(q[0], q[2], q[3] / 2, q[4] / 2, q[1] + 2); if (h) return h; } return null; };
    for (let i = -58; i <= 58; i++) for (let j = 33; j <= 92; j++) {
      const x = i * cell, z = -j * cell; if (hf(x, z) < 3 || Math.hypot(x, z - MZ) > 4400 || river(x, z) < 210 || Math.hypot(x - T.x, z - T.z) < 190) continue; if (i % 7 === 0 || j % 6 === 0 || (Math.abs(x - 500) < 540 && Math.abs(z + 2950) < 200)) continue;
      const den = fbm(x * .0009 + 3, z * .0009, 3), near = Math.exp(-((x - T.x) ** 2 + (z - T.z) ** 2) / 2.4e6), r = hash(i, j), h = 16 + 38 * r + Math.max(0, den - .42) * 240 * r + near * 90 * r * r + (r > .975 ? 85 : 0);
      const n = r < .4 && !touch ? 2 : 1; for (let k = 0; k < n; k++) { const w = (n > 1 ? 30 : 42) + hash(j, i + k) * 24, d = (n > 1 ? 30 : 42) + hash(j + 7, i + k) * 24; B.push([x + (n > 1 ? (k - .5) * 36 : 0), h * (1 - k * .3), z + (hash(i + k, j + 3) - .5) * 14, w, d, hash(i * 3 + k, j)]); }
      grid.set(key(x, z), h + 5);
    }
    B.forEach(put); const mat = cityMat(4.2, 3.9);
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), mat, B.length), o = new THREE.Object3D(), pal = ['#a7a59f', '#8f949a', '#b8b2a5', '#77808a', '#9c8f84', '#c1c3c2']; B.forEach((b, i) => { o.position.set(b[0], 2, b[2]); o.scale.set(b[3], b[1], b[4]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, new THREE.Color(pal[b[5] * 6 | 0]).multiplyScalar(.62 + b[5] * .3)); }); im.frustumCulled = false; this.g.add(im); this.g.add(roofs(B.map(b => [b[0], b[1] + 2, b[2], b[3], b[4], b[5]])));
    const tg = buildTower101(); tg.position.copy(T); this.g.add(tg); this.trim = tg.trim;
    for (const [x, z, w, h] of [[-1500, -3300, 62, 1150], [-750, -4300, 46, 1300], [1500, -3500, 120, 1500], [1980, -3150, 74, 950], [2700, -4500, 58, 1100], [-3100, -4700, 56, 1200], [-150, -5600, 46, 1100], [3600, -3600, 50, 950], [-3900, -3300, 60, 1050]]) { let b = Math.max(this.bh(x, z), 8); this.column(x, b - 8, z, w, h); }
    this.islands = []; this.places = [['台北 101', 420, 540, -3750], ['松山機場', 500, 90, -2950], ['淡水河', -2290, 60, -2900]];
  }
  update(dt, cam, focus) {
    this.t += dt; this.u.time.value = this.t; for (const s of this.spin) s.rotation.z += dt * 1.6; this.sea_.position.set(cam.position.x, 0, cam.position.z); this.light.target.position.copy(focus); this.light.position.copy(focus).addScaledVector(this.sun, 220);
  }
  dispose() { this.scene.remove(this.g); this.g.traverse(o => { o.geometry?.dispose(); o.material && [].concat(o.material).forEach(m => m.dispose()); }); }
}
