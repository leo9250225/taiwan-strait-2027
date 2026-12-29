// 程式化建模：機身放樣、翼面、座艙、起落架。機頭朝 -Z，單位為公尺。
import { detail } from './scenery.js';
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from '../vendor/utils/BufferGeometryUtils.js';

const C = c => new THREE.Color(c);

/* ---------- 幾何工具 ---------- */
// rings: 等長的點陣列；colors: 每圈一色。會自動封口並校正面向
export function skin(rings, colors, crease = 0.7) {
  const pos = [], col = [], n = rings[0].length;
  const v = (r, j) => { const p = rings[r][(j + n) % n], c = colors[r]; pos.push(...p); col.push(c.r, c.g, c.b); };
  for (let r = 0; r < rings.length - 1; r++) for (let j = 0; j < n; j++) {
    v(r, j); v(r, j + 1); v(r + 1, j);
    v(r + 1, j); v(r, j + 1); v(r + 1, j + 1);
  }
  const last = rings.length - 1;
  for (let j = 1; j < n - 1; j++) { v(0, 0); v(0, j + 1); v(0, j); v(last, 0); v(last, j); v(last, j + 1); }
  let vol = 0;
  for (let i = 0; i < pos.length; i += 9) {
    const [a, b, c, d, e, f, g, h, k] = pos.slice(i, i + 9);
    vol += a * (e * k - f * h) - b * (d * k - f * g) + c * (d * h - e * g);
  }
  if (vol < 0) for (let i = 0; i < pos.length; i += 9) for (let k = 0; k < 3; k++) {
    let t = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = t;
    t = col[i + 3 + k]; col[i + 3 + k] = col[i + 6 + k]; col[i + 6 + k] = t;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return toCreasedNormals(g, crease);
}
// 站位 [s, 半寬, 上高, 下高, 中心y, 指數n, 顏色?]
export function loft(st, L, { x = 0, seg = 28, color = '#fff', sub = 4, crease } = {}) {
  const rings = [], cols = [], cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < st.length - 1; i++) for (let k = 0; k < sub + (i === st.length - 2 ? 1 : 0); k++) {
    const t = k / sub, A = st[Math.max(0, i - 1)], B = st[i], D = st[i + 1], E = st[Math.min(st.length - 1, i + 2)];
    const q = [0, 1, 2, 3, 4, 5].map(m => m === 0 ? B[0] + (D[0] - B[0]) * t : cr(A[m], B[m], D[m], E[m], t)), rk = (B[7] || 0) * (1 - t) + (D[7] || 0) * t;
    const w = Math.max(.015, q[1]), up = Math.max(.015, q[2]), dn = Math.max(.015, q[3]), e = 2 / Math.max(1, q[5]), ring = [];
    for (let j = 0; j < seg; j++) {
      const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      ring.push([x + w * Math.sign(c) * Math.abs(c) ** e, q[4] + (s > 0 ? up : dn) * Math.sign(s) * Math.abs(s) ** e, q[0] - L / 2 + rk * (s > 0 ? up : dn) * Math.sign(s) * Math.abs(s) ** e]);
    }
    rings.push(ring); cols.push(C(B[6] || color));
  }
  return skin(rings, cols, crease);
}
// 進氣道：外殼加上往內縮的暗色內壁，前緣可斜切（rake 為負表示上唇在前）
export function duct(st, L, { dp = 1.4, rake = 0, lip, ...o } = {}) {
  const f = st[0], c = o.color || '#fff', k = (z, m, col) => [f[0] + z, f[1] * m, f[2] * m, f[3] * m, f[4], f[5], col, rake * Math.max(0, 1 - z * 2)];
  return loft([k(dp, .72, '#040506'), k(dp * .45, .86, '#101315'), k(.02, .93, '#4c5356'), [...f.slice(0, 6), lip || f[6] || c, rake], ...st.slice(1).map((q, i) => { const n = q.slice(); n[6] ||= c; n[7] = i ? 0 : rake * .3; return n; })], L, { ...o, sub: Math.min(o.sub || 3, 3), crease: .6 });
}
// 翼面：截面 {x,y,le,te,th}
const FOIL = [[0, 0], [.012, .24], [.04, .45], [.1, .7], [.2, .92], [.36, 1], [.56, .86], [.78, .46], [1, .04]];
const foilAt = t => { const i = Math.max(1, FOIL.findIndex(f => f[0] >= t)), [a, p] = FOIL[i - 1], [b, q] = FOIL[i]; return p + (q - p) * (t - a) / (b - a); };
export function wing(secs, L, side = 1, color = '#fff', edge) {
  const a = secs[0], b = secs[secs.length - 1], d = new THREE.Vector2(b.x - a.x, b.y - a.y).normalize(), nx = -d.y, ny = d.x;
  const rings = secs.map(s => {
    const f = (t, k) => [side * (s.x + nx * k * s.th / 2), s.y + ny * k * s.th / 2, s.le + (s.te - s.le) * t - L / 2];
    return [...FOIL.map(([t, k]) => f(t, k)), ...FOIL.slice(1, -1).reverse().map(([t, k]) => f(t, -k))];
  });
  const body = skin(rings, secs.map((_, i) => C(edge && i === secs.length - 1 ? edge : color)), .5), pos = [], nor = [], col = [], ink = C(color).multiplyScalar(.3);
  for (const [t, w] of [[.115, .014], [.76, .02]]) for (const k of [1, -1]) for (let i = 0; i < secs.length - 1; i++) { const P = [], c0 = secs[i].te - secs[i].le; if (c0 < .5) continue; for (const q of [secs[i], secs[i + 1]]) for (const u of [t, t + w / Math.max(.6, q.te - q.le)]) { const h = k * (foilAt(u) * q.th / 2 + .006); P.push([side * (q.x + nx * h), q.y + ny * h, q.le + (q.te - q.le) * u - L / 2]); } for (const j of side * k > 0 ? [0, 1, 2, 2, 1, 3] : [0, 2, 1, 2, 3, 1]) { pos.push(...P[j]); nor.push(side * nx * k, ny * k, 0); col.push(ink.r, ink.g, ink.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); for (const n of Object.keys(body.attributes)) if (!g.attributes[n]) body.deleteAttribute(n); return pos.length ? mergeGeometries([body, g]) : body;
}
export const prim = (g, color, m) => {
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); if (m) g.applyMatrix4(m);
  const c = C(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
};
export const at = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
export const box = (w, h, d, color, m) => prim(new THREE.BoxGeometry(w, h, d), color, m);
export const cyl = (r1, r2, h, color, m, seg = 16) => prim(new THREE.CylinderGeometry(r1, r2, h, seg), color, m);
export const cone = (r, h, color, m, seg = 14) => prim(new THREE.ConeGeometry(r, h, seg), color, m);
export const ball = (r, color, m) => prim(new THREE.SphereGeometry(r, 16, 12), color, m);
export const merge = a => mergeGeometries(a);

/* ---------- 材質：物件空間的蒙皮接縫與污漬 ---------- */
export function hullMat({ rough = .5, metal = .35, panel = 1, size = 1.5 } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal });
  m.customProgramCacheKey = () => 'hull' + panel + '_' + size;
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;varying vec3 vON;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=position;vON=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vOP;varying vec3 vON;
      float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
      float panelV=0.;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 an=abs(vON); vec2 q=an.y>.55?vOP.zx:vOP.zy; q/=${size.toFixed(2)};
        q.x+=floor(q.y)*.37; vec2 c=floor(q),f=fract(q); vec2 w=fwidth(q);
        vec2 e=min(f,1.-f)/max(w,vec2(.012)); float ln=1.-smoothstep(.4,1.5,min(e.x,e.y));
        ln*=1.-smoothstep(.12,.45,max(w.x,w.y));
        float t=h21(c), n=vn(q*2.3+c)*.6+vn(vec2(q.x*.8,q.y*7.))*.4;
        diffuseColor.rgb*=mix(1.,(.93+.12*t)*(.86+.24*n)*(1.-.42*ln),${panel.toFixed(2)}); panelV=n; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(panelV-.5)*.35,.08,1.);');
  };
  return m;
}
export function jetMat({ rough = .58, metal = .08, stealth = 0, camo = '', scale = .3, cut = .5 } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal, envMapIntensity: .55 });
  m.customProgramCacheKey = () => 'jet' + stealth + camo + scale + cut;
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;varying vec3 vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=position;vON=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vOP;varying vec3 vON;float gR=0.,gH=0.;
      float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){return vn(p)*.55+vn(p*2.7+3.)*.3+vn(p*6.3+7.)*.15;}
      // x 沿機身，y 橫向。每列接縫錯開，板塊寬度不一
      float seam(vec2 q,vec2 sz,float s,out vec2 id){float r=floor(q.y/sz.y);float x=q.x/sz.x+h21(vec2(r,s))*.83;id=vec2(floor(x),r);vec2 d=vec2(min(fract(x),1.-fract(x))*sz.x,min(fract(q.y/sz.y),1.-fract(q.y/sz.y))*sz.y);float w=max(fwidth(q.x),fwidth(q.y));return (1.-smoothstep(.006,.006+w*1.1,min(d.x,d.y)))*(1.-smoothstep(.05,.2,w));}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 an=abs(vON);float top=step(.5,an.y);vec2 q=mix(vec2(vOP.z,vOP.y),vec2(vOP.z,vOP.x),top);vec2 i1,i2;
        float a=seam(q,vec2(2.15,.92),1.,i1),b=seam(q+vec2(.31,.17),vec2(.74,.46),5.,i2)*step(.62,h21(i1+9.));
        float w=max(fwidth(q.x),fwidth(q.y));vec2 rv=vec2(fract(q.x*9.)-.5,fract(q.y/.92)*.92-.045);float riv=(1.-smoothstep(.012,.012+w*1.5,length(vec2(rv.x/9.,rv.y))))*(1.-smoothstep(.012,.04,w));
        float t=h21(i1),big=fb(q*vec2(.22,.55)),fl=fb(vec2(q.x*.35,q.y*5.5)),sp=vn(q*21.);
        float ln=max(a*.62,b*.4);vec3 c=diffuseColor.rgb;${camo ? `{float cm=fb(vOP.xz*${scale}+vOP.y*${(scale * .6).toFixed(3)}+11.);vec3 k2=vec3(${new THREE.Color(camo).toArray().map(v => v.toFixed(4))});c=mix(c,k2,smoothstep(${(cut - .02).toFixed(3)},${(cut + .02).toFixed(3)},cm)*step(.045,dot(c,vec3(.33)))*step(vOP.z,8.6)*step(dot(c,vec3(.33)),.5));}` : ''}
        c*=.955+.07*t+.05*(h21(i2)-.5);c*=.88+.24*big;c*=1.-.16*smoothstep(.45,.85,fl);c*=.985+.03*sp;
        c=mix(c,c*1.22+.02,smoothstep(.25,-.65,vON.y)*.75);c*=1.-.06*smoothstep(.4,1.,vON.y);
        c=mix(c,c*.42,ln*${stealth ? '.55' : '.8'});c=mix(c,c*.6,riv*${stealth ? '0.' : '.55'});c=mix(c,c*vec3(.72,.66,.6),smoothstep(5.2,8.8,vOP.z)*.42*smoothstep(1.8,.4,abs(vOP.x)-.4)*fl);
        diffuseColor.rgb=c;gR=(big-.5)*.28+(fl-.5)*.14+ln*.2;gH=-ln*.012-riv*.004+big*.004; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+gR,.22,1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(dFdx(gH)*r1+dFdy(gH)*r2);vec3 nn=abs(dt)*normal-gr*1.2;float l=length(nn);if(l>1e-7)normal=nn/l; }`);
  }; return detail(m, 'skin', 'mix(vOP.zy,vOP.zx,step(.5,abs(vON.y)))/5.2', stealth ? .45 : .7);
}
export const M = {};
export function initMats() {
  M.j15 = jetMat();
  M.j35 = jetMat({ rough: .52, metal: .14, stealth: 1 });
  M.foe = jetMat();
  M.j20 = jetMat({ rough: .56, metal: .1, stealth: 1, camo: '#5a6063', scale: .26, cut: .52 }); M.f16 = jetMat({ camo: '#757d81', scale: .24, cut: .54 }); M.su35 = jetMat({ camo: '#587084', scale: .3, cut: .5 }); M.m2000 = jetMat({ camo: '#7a8f9d', scale: .34, cut: .52 }); M.idf = jetMat({ camo: '#7f8689', scale: .36, cut: .54 });
  M.ship = hullMat({ rough: .72, metal: .12, size: 7, panel: .5 });
  M.metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .85, side: 2 });
  M.plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .65, metalness: .1 });
  M.glass = new THREE.MeshPhysicalMaterial({ color: '#4d4a3c', roughness: .04, metalness: .25, transparent: true, opacity: .4, envMapIntensity: 2.4, clearcoat: 1, clearcoatRoughness: .03 });
  M.hot = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 1.7, .45) });
  M.flame = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: 2, uniforms: { t: { value: 0 }, p: { value: 1 } },
    vertexShader: 'varying vec2 u;varying float f;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);vec3 q=normalMatrix*normal;f=abs(dot(q/max(length(q),1e-5),-m.xyz/max(length(m.xyz),1e-5)));gl_Position=projectionMatrix*m;}',
    fragmentShader: `uniform float t,p;varying vec2 u;varying float f;void main(){float l=clamp(1.-u.y,0.,1.);
      float d=pow(max(.5+.5*cos(l*34.-t*3.),0.),5.)*(1.-l);float a=pow(1.-l,1.7)*pow(clamp(f,0.,1.),1.4)*(.82+.18*sin(t*61.+l*20.));
      vec3 c=mix(vec3(2.6,1.1,.55),vec3(.95,.45,1.5),smoothstep(.05,.7,l));gl_FragColor=vec4((c*a*1.5+vec3(3.,1.8,1.)*d*a)*p,1.);}`
  });
}

/* ---------- 標誌貼花 ---------- */
function decalTex(draw, w = 256, h = 128) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function star(g, x, y, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .39 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); }
const DT = {};
export function decal(kind, w, h) {
  DT[kind] ||= new THREE.MeshStandardMaterial({
    transparent: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, depthWrite: false, side: 2, map: decalTex((g, W, H) => {
      if (kind === 'red') { g.fillStyle = '#d8371f'; g.fillRect(8, 48, 240, 32); g.fillStyle = '#eebb3c'; g.fillRect(8, 61, 240, 6); g.fillStyle = '#d8371f'; star(g, 128, 66, 54); g.fill(); g.strokeStyle = '#eebb3c'; g.lineWidth = 5; g.stroke(); }
      if (kind === 'star') { star(g, 128, 66, 58); g.fillStyle = '#c4301f'; g.fill(); g.strokeStyle = '#e5b63a'; g.lineWidth = 6; g.stroke(); }
      if (kind === 'low') { g.strokeStyle = 'rgba(214,220,226,.8)'; g.lineWidth = 6; star(g, 128, 66, 50); g.stroke(); g.strokeRect(10, 52, 66, 26); g.strokeRect(180, 52, 66, 26); }
      if (kind === 'us') { g.fillStyle = 'rgba(70,78,86,.85)'; g.fillRect(10, 52, 236, 26); g.beginPath(); g.arc(128, 65, 46, 0, 7); g.fill(); g.fillStyle = '#a4adb3'; g.fillRect(16, 60, 62, 10); g.fillRect(178, 60, 62, 10); star(g, 128, 65, 44); g.fill(); }
      if (kind === 'jp') { g.beginPath(); g.arc(128, 64, 54, 0, 7); g.fillStyle = '#b8392c'; g.fill(); }
      if (kind === 'tw') { g.fillStyle = 'rgba(66,74,86,.9)'; g.beginPath(); g.arc(128, 64, 56, 0, 7); g.fill(); g.fillStyle = '#b4bcc2'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(128 + Math.cos(a) * 46, 64 + Math.sin(a) * 46); g.lineTo(128 + Math.cos(a + .22) * 26, 64 + Math.sin(a + .22) * 26); g.lineTo(128 + Math.cos(a - .22) * 26, 64 + Math.sin(a - .22) * 26); g.fill(); } g.beginPath(); g.arc(128, 64, 21, 0, 7); g.fill(); }
      if (/^\d|NAVY/.test(kind)) { g.fillStyle = 'rgba(52,60,70,.9)'; g.font = '700 104px "Barlow Condensed",Arial Narrow,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(kind, W / 2, H / 2 + 6); }
      if (kind === 'shark') { g.fillStyle = 'rgba(60,68,78,.75)'; g.beginPath(); g.moveTo(20, 76); g.quadraticCurveTo(110, 20, 236, 66); g.quadraticCurveTo(150, 74, 128, 104); g.quadraticCurveTo(108, 84, 20, 76); g.fill(); g.beginPath(); g.moveTo(110, 46); g.lineTo(150, 8); g.lineTo(152, 48); g.fill(); }
    })
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), DT[kind]);
}

/* ---------- 共用零件 ---------- */
export function missileGeo(len = 3.6, r = .1, c = '#dfe2e1') {
  const H = Math.PI / 2, fin = (z, w, h, k) => { const g = new THREE.BoxGeometry(.022, h, w), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setZ(i, p.getZ(i) * k + w * (1 - k) * .5); g.computeVertexNormals(); return a => prim(g.clone(), '#a9afb0', at(0, 0, z, 0, 0, a).multiply(at(0, r + h / 2 - .01, 0))); };
  const T = fin(len * .43, len * .1, r * 2.1, .5), C = fin(-len * .1, len * .1, r * 1.7, .35), g = [cyl(r, r, len * .84, c, at(0, 0, len * .08, H), 14), cyl(r, r * .62, len * .09, c, at(0, 0, -len * .385, H), 14), cone(r * .62, len * .07, '#2c3235', at(0, 0, -len * .465, -H)), cyl(r * .8, r * .7, .04, '#2a2624', at(0, 0, len * .505, H), 12)];
  for (const z of [-.26, .2]) g.push(cyl(r * 1.03, r * 1.03, len * .012, '#8b7a4a', at(0, 0, len * z, H), 14)); for (let i = 0; i < 4; i++) { const a = i * H + H / 2; g.push(T(a), C(a)); } return merge(g);
}
export function pilot(z, y) { return merge([ball(.2, '#e8e6df', at(0, y + .32, z)), box(.2, .12, .1, '#15191e', at(0, y + .31, z - .15)), box(.5, .42, .3, '#4d5a3f', at(0, y - .02, z)), box(.5, .95, .14, '#23272b', at(0, y + .1, z + .32, -.2)), box(.62, .3, .5, '#15181b', at(0, y + .02, z - .78, .25)), box(.24, .2, .02, '#5f8a7a', at(0, y + .3, z - .72, -.5)), box(.16, .34, .12, '#8a2f26', at(0, y + .52, z + .34, -.2))]); }
export function gearLeg(x, z, top, bottom, wheel, twin) {
  const g = [cyl(.09, .09, top - bottom, '#d8dcdd', at(x, (top + bottom) / 2, z), 10), cyl(.05, .05, (top - bottom) * .8, '#b9bec1', at(x, (top + bottom) / 2 + .1, z - .35, .5), 8)];
  for (const o of twin ? [-.2, .2] : [Math.sign(x) * .2]) g.push(cyl(wheel, wheel, .24, '#17191b', at(x + o, bottom + wheel, z, 0, 0, Math.PI / 2), 20), cyl(wheel * .5, wheel * .5, .26, '#c9cdce', at(x + o, bottom + wheel, z, 0, 0, Math.PI / 2), 12));
  return merge(g);
}
export function nozzle(x, y, z, r, len) {
  const g = [prim(new THREE.CylinderGeometry(r * 1.02, r * 1.03, len * .3, 30, 1, true), '#5b5a59', at(x, y, z + len * .13, -Math.PI / 2)), prim(new THREE.CylinderGeometry(r * .7, r * .8, len * .96, 26, 1, true), '#1a1613', at(x, y, z + len * .5, -Math.PI / 2)), prim(new THREE.CircleGeometry(r * .82, 24), '#0c0a09', at(x, y, z + .06))], N = 20;
  for (let i = 0; i < N; i++) { const a = i / N * 6.283, w = 6.283 * r / N * .94, k = i % 2, m = at(x, y, z + len * .24).multiply(at(0, 0, 0, 0, 0, a)).multiply(at(0, r * (k ? .985 : 1), 0, .2)); for (const [j, c] of [[0, k ? '#55504b' : '#6a625a'], [1, k ? '#4a403a' : '#5d4f46'], [2, '#332b28']]) g.push(prim(new THREE.BoxGeometry(w, .035, len * .25).translate(0, 0, len * (.125 + j * .25)), c, m.clone())); }
  return merge(g);
}
export function burner(x, y, z, r, len) {
  const g = new THREE.Group(), d = new THREE.Mesh(new THREE.CircleGeometry(r * .72, 20), M.hot); d.position.set(x, y, z - .45); g.add(d);
  const f = new THREE.Mesh(new THREE.CylinderGeometry(r * .72, r * .22, len, 18, 8, true), M.flame);
  f.rotation.x = -Math.PI / 2; f.position.set(x, y, z + len / 2 - .25); f.geometry.translate(0, 0, 0); g.add(f); g.flame = f; g.baseZ = z - .25; g.len = len; return g;
}
export function mesh(geo, mat, parent) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }

/* ---------- 殲-15T / 殲-15DT ---------- */
function buildJ15(two, land) {
  const L = 22, root = new THREE.Group(), base = land ? '#7f8689' : '#aab0b2', dk = land ? '#646d74' : '#8b9295', skinM = M.j15, parts = [], metal = [];
  const h = two ? .22 : 0;
  parts.push(loft([
    [0, .02, .02, .02, -.42, 2, dk], [.5, .2, .19, .19, -.4, 2, dk], [1.5, .47, .45, .45, -.32, 2, dk], [2.7, .72, .68, .66, -.2, 2, base], [4.2, .9, .86, .84, -.05, 2.1], [6, 1, 1 + h, .95, .08, 2.2],
    [8, 1.05, 1.16 + h, .9, .15, 2.2], [10.5, 1.1, 1.02 + h, .7, .15, 2.1], [13.5, 1, .72, .5, .1, 2], [17, .62, .46, .42, .02, 2], [20, .36, .3, .3, 0, 2], [21.6, .2, .18, .18, 0, 2, dk]], L, { color: base }));
  parts.push(cyl(.02, .035, 1.5, '#6c747b', at(0, -.42, -L / 2 - .7, Math.PI / 2), 8));
  // 升力機身與邊條
  for (const s of [1, -1]) {
    parts.push(wing([{ x: .2, y: .12, le: 5.4, te: 19.2, th: .9 }, { x: 1.2, y: .1, le: 6.6, te: 19, th: .74 }, { x: 1.75, y: .06, le: 8.2, te: 18.8, th: .55 }, { x: 2.4, y: .02, le: 10.1, te: 17.9, th: .36 }], L, s, base));
    // 進氣道 → 發動機艙
    parts.push(duct([[8.9, .56, .62, .62, -.88, 7], [10, .6, .64, .66, -.9, 7], [12.5, .68, .66, .68, -.78, 4], [15.2, .76, .72, .72, -.5, 2.4], [17.4, .77, .74, .74, -.34, 2], [18.7, .7, .68, .68, -.3, 2, dk]], L, { x: 1.36 * s, color: '#a2a9ab', rake: -.42, dp: 2 }));
    
    metal.push(nozzle(1.36 * s, -.3, 18.6 - L / 2, .68, 1.75));
    // 內翼段、鴨翼、垂尾、平尾
    parts.push(wing([{ x: 2.2, y: .03, le: 9.6, te: 16.5, th: .4 }, { x: 4.2, y: 0, le: 11.75, te: 16.6, th: .26 }], L, s, base));
    if (!land) parts.push(wing([{ x: 1.5, y: .26, le: 7.1, te: 9.2, th: .14 }, { x: 3.5, y: .34, le: 9, te: 9.95, th: .06 }], L, s, base));
    parts.push(wing([{ x: 2.3, y: .1, le: 14.6, te: 18.9, th: .3 }, { x: 2.34, y: .75, le: 15.2, te: 18.8, th: .24 }, { x: 2.42, y: 3.75, le: 17.6, te: 19.6, th: .1 }], L, s, base, dk));
    parts.push(wing([{ x: 2.15, y: -.22, le: 17, te: 20.5, th: .2 }, { x: 3.1, y: -.24, le: 17.8, te: 21, th: .16 }, { x: 5, y: -.28, le: 20.1, te: 21.7, th: .06 }], L, s, base));
    parts.push(wing([{ x: 2.12, y: -.4, le: 16.2, te: 18.6, th: .12 }, { x: 2.3, y: -1.35, le: 17.1, te: 18.5, th: .05 }], L, s, dk));
    for (let i = 0; i < 4; i++) parts.push(box(.05, .1, 5.4, '#8c949a', at((2.6 + i * .42) * s, .2 - i * .015, 13.9 - L / 2, 0, 0, 0, [.5, .3, .001 + .4])));
  }
  mesh(merge(parts), skinM, root); mesh(merge(metal), M.metal, root);
  // 外翼（可摺疊）
  const folds = [1, -1].map(s => {
    const p = new THREE.Group(); p.position.set(4.2 * s, 0, 0); root.add(p);
    const g = [wing([{ x: 0, y: 0, le: 11.75, te: 16.6, th: .26 }, { x: 3.1, y: -.05, le: 15.05, te: 16.75, th: .1 }], L, s, base)];
    if (two && !land) g.push(loft([[13.4, .02, .02, .02, -.05, 2], [14, .2, .2, .2, -.05, 2], [17, .22, .22, .22, -.05, 2], [17.8, .05, .05, .05, -.05, 2]], L, { x: 3.2 * s, color: '#8f989e' }));
    else g.push(box(.12, .12, 2.7, '#9aa2a8', at(3.13 * s, -.05, 15.4 - L / 2)));
    mesh(merge(g), skinM, p);
    if (!two || land) { const m = mesh(missileGeo(2.9, .075), M.plain, p); m.position.set(3.32 * s, -.05, 15 - L / 2); }
    const d = decal('low', 1.7, .85); d.rotation.set(-Math.PI / 2, 0, 0); d.position.set(1.5 * s, .16, 15 - L / 2); p.add(d);
    const d2 = d.clone(); d2.rotation.x = Math.PI / 2; d2.position.y = -.2; p.add(d2);
    return { g: p, s };
  });
  // 掛載
  const stores = new THREE.Group(); root.add(stores);
  for (const s of [1, -1]) {
    [[3.1, 3.9, .1], [3.95, 3.9, .1]].forEach(([x, l, r]) => { mesh(box(.1, .38, 1.5, '#9aa2a8', at(x * s, -.35, 14 - L / 2)), M.plain, stores); mesh(missileGeo(l, r), M.plain, stores).position.set(x * s, -.62, 13.8 - L / 2); });
    if (two) mesh(loft([[10.4, .02, .02, .02, -1.95, 2], [11.1, .27, .27, .27, -1.95, 2.4], [14.6, .29, .29, .29, -1.95, 2.4], [15.5, .06, .06, .06, -1.95, 2]], L, { x: 1.36 * s, color: '#8f989e' }), M.plain, stores);
    mesh(box(.12, .4, 1.8, '#9aa2a8', at((two ? 2.65 : 2.35) * s, -.4, 13.4 - L / 2)), M.plain, stores); mesh(missileGeo(5.1, .18, '#dfe2e3'), M.plain, stores).position.set((two ? 2.65 : 2.35) * s, -.82, 13 - L / 2);
  }
  // 座艙
  const cz = two ? [3.9, 9.3] : [3.9, 7.7], cl = cz[1] - cz[0], ch = two ? 1.02 : .86;
  const can = new THREE.Mesh(loft([[cz[0], .1, .05, .1, .68, 2], [cz[0] + cl * .16, .42, ch * .5, .2, .74, 2], [cz[0] + cl * .42, .56, ch * .92, .2, .8, 2], [cz[0] + cl * .7, .52, ch * .8, .2, .92, 2], [cz[1], .16, .12, .1, 1.12 + h, 2]], L, { seg: 24, sub: 5, crease: 2 }), M.glass); root.add(can);
  mesh(pilot(5.6 - L / 2, .85), M.plain, root); if (two) mesh(pilot(7.3 - L / 2, 1.0), M.plain, root);
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(.5, .03, 6, 24, Math.PI), new THREE.MeshStandardMaterial({ color: '#7c858d' })); hoop.scale.y = ch * 1.3; hoop.position.set(0, .8, cz[0] + cl * .28 - L / 2); root.add(hoop);
  // 貼花
  for (const s of [1, -1]) {
    let d = decal('low', 1.5, .75); d.position.set(2.5 * s, 2.35, 18.2 - L / 2); d.rotation.set(0, s * Math.PI / 2, 0); root.add(d);
    d = decal('shark', 1.5, .75); d.position.set(2.48 * s, 1.35, 17.6 - L / 2); d.rotation.set(0, s * Math.PI / 2, 0); root.add(d);
    d = decal(two ? '156' : '151', 1.3, .65); d.position.set(.99 * s, .12, 5.1 - L / 2); d.rotation.set(0, s * (Math.PI / 2 + .1), 0); root.add(d);
  }
  const gear = new THREE.Group(); root.add(gear);
  mesh(merge([gearLeg(0, 5.8 - L / 2, -.7, -2.75, .36, true), gearLeg(2.15, 13.2 - L / 2, -.5, -2.75, .5), gearLeg(-2.15, 13.2 - L / 2, -.5, -2.75, .5)]), M.plain, gear);
  const hook = mesh(merge([cyl(.05, .05, 2.4, '#dcdcdc', at(0, 0, 1.2, Math.PI / 2), 8), box(.24, .12, .2, '#222', at(0, 0, 2.4))]), M.plain, root); hook.position.set(0, -.35, 18.4 - L / 2);
  const burners = [1, -1].map(s => { const b = burner(1.36 * s, -.3, 20.3 - L / 2, .62, 7); root.add(b); return b; });
  return { root, folds, gear, gearH: 2.75, hook, stores, burners, tips: [new THREE.Vector3(7.4, 0, 5.4), new THREE.Vector3(-7.4, 0, 5.4)], probe: new THREE.Vector3(-.9, .6, -8), L };
}

/* ---------- 殲-35 ---------- */
function buildJ35() {
  const L = 17.5, root = new THREE.Group(), base = '#868e95', dk = '#5f676e', parts = [], metal = [];
  parts.push(loft([
    [0, .02, .02, .02, -.25, 1.5, dk], [.6, .24, .15, .17, -.24, 1.5, dk], [1.9, .56, .4, .4, -.18, 1.5, base], [3.4, .84, .68, .62, -.08, 1.6], [5, 1.02, .9, .78, 0, 1.75],
    [7, 1.3, .98, .86, .03, 2], [9.5, 1.5, .88, .86, .02, 2.2], [12, 1.45, .7, .78, 0, 2.2], [14.5, 1.05, .46, .55, -.02, 2.2], [16.2, .5, .2, .3, -.04, 2, dk]], L, { color: base, seg: 32, crease: .55 }));
  for (const s of [1, -1]) {
    parts.push(loft([[4.7, .5, .52, .62, -.12, 3.4], [5.8, .68, .6, .72, -.1, 3.2], [8.5, .84, .62, .78, -.08, 2.8], [12, .9, .6, .74, -.06, 2.4], [14.6, .78, .6, .62, -.04, 2.1], [15.9, .62, .56, .56, -.04, 2, dk]], L, { x: 1.18 * s, color: base, crease: .55 }));
    
    parts.push(wing([{ x: 1.4, y: .1, le: 5.6, te: 14.4, th: .42 }, { x: 2.05, y: .06, le: 6.9, te: 14.1, th: .26 }], L, s, base));
    parts.push(wing([{ x: 1.95, y: .06, le: 6.8, te: 12.7, th: .3 }, { x: 3.7, y: .02, le: 8.7, te: 12.35, th: .2 }], L, s, base));
    const c = .44, t = (x, y) => ({ x: 1.72 + y * c, y: .2 + y });
    parts.push(wing([{ ...t(0, 0), le: 11.4, te: 15.2, th: .26 }, { ...t(0, .4), le: 11.8, te: 15.2, th: .22 }, { ...t(0, 2.25), le: 14, te: 15.9, th: .1 }, { ...t(0, 2.45), le: 14.45, te: 15.75, th: .05 }], L, s, dk));
    parts.push(wing([{ x: 1.75, y: -.06, le: 13.2, te: 16.4, th: .2 }, { x: 2.5, y: -.07, le: 13.9, te: 17.1, th: .16 }, { x: 4.15, y: -.1, le: 15.4, te: 17, th: .06 }], L, s, base));
    metal.push(nozzle(.88 * s, -.04, 15.7 - L / 2, .58, 1.3));
    // 鋸齒接縫
    for (let i = 0; i < 5; i++) parts.push(box(.34, .012, .05, '#4d555c', at((.35 + i * .28) * s, .93 - i * .1, 7.4 - L / 2 + (i % 2) * .2, 0, (i % 2 ? .6 : -.6), -.35 * s)));
  }
  mesh(merge(parts), M.j35, root); mesh(merge(metal), M.metal, root);
  const folds = [1, -1].map(s => {
    const p = new THREE.Group(); p.position.set(3.7 * s, .02, 0); root.add(p);
    mesh(wing([{ x: 0, y: 0, le: 8.7, te: 12.35, th: .2 }, { x: 1.85, y: -.03, le: 10.7, te: 12, th: .1 }, { x: 2.1, y: -.03, le: 11.2, te: 11.9, th: .05 }], L, s, base), M.j35, p);
    const d = decal('low', 1.3, .65); d.rotation.x = -Math.PI / 2; d.position.set(.85 * s, .11, 11.1 - L / 2); p.add(d);
    return { g: p, s };
  });
  const can = new THREE.Mesh(loft([[2.75, .1, .06, .1, .32, 2], [3.5, .44, .42, .2, .4, 2], [4.5, .58, .78, .2, .46, 2], [5.6, .54, .72, .2, .56, 2], [6.9, .2, .14, .1, .84, 2]], L, { seg: 24, sub: 5, crease: 2 }), M.glass); root.add(can);
  mesh(pilot(4.5 - L / 2, .56), M.plain, root);
  for (const s of [1, -1]) {
    let d = decal('low', 1.2, .6); d.position.set((1.72 + 1.3 * .44 + .13) * s, 1.5, 14.3 - L / 2); d.rotation.set(0, s * Math.PI / 2, 0); d.rotateX(-.41); root.add(d);
    d = decal('350', 1, .5); d.position.set(.79 * s, .2, 3.5 - L / 2); d.rotation.set(0, s * (Math.PI / 2 + .17), 0); d.rotateX(-.55); root.add(d);
  }
  // 腹部彈艙
  const bay = new THREE.Group(); root.add(bay); const by = -.86, bz = 9.2 - L / 2;
  mesh(box(1.7, .05, 4.2, '#0c0e10', at(0, by - .02, bz)), M.plain, bay);
  const inside = new THREE.Group(); bay.add(inside); for (const x of [-.5, 0, .5]) mesh(missileGeo(3.4, .09), M.plain, inside).position.set(x, by - .16, bz);
  const doors = [1, -1].map(s => { const p = new THREE.Group(); p.position.set(.87 * s, by - .05, bz); bay.add(p); mesh(box(.86, .05, 4.2, base, at(-.43 * s, 0, 0)), M.j35, p); return { g: p, s }; });
  const gear = new THREE.Group(); root.add(gear);
  mesh(merge([gearLeg(0, 4.6 - L / 2, -.5, -2.35, .32, true), gearLeg(1.75, 10.9 - L / 2, -.5, -2.35, .46), gearLeg(-1.75, 10.9 - L / 2, -.5, -2.35, .46)]), M.plain, gear);
  const hook = mesh(merge([cyl(.05, .05, 2.1, '#dcdcdc', at(0, 0, 1.05, Math.PI / 2), 8), box(.22, .12, .2, '#222', at(0, 0, 2.1))]), M.plain, root); hook.position.set(0, -.5, 14 - L / 2);
  const burners = [1, -1].map(s => { const b = burner(.88 * s, -.04, 16.95 - L / 2, .52, 6); root.add(b); return b; });
  return { root, folds, gear, gearH: 2.35, hook, doors, inside, burners, tips: [new THREE.Vector3(5.8, 0, 2.8), new THREE.Vector3(-5.8, 0, 2.8)], probe: new THREE.Vector3(.8, .4, -6), L };
}

export const buildJ16 = () => buildJ15(true, true);
export const JETS = {
  j15t: { name: '殲-15T', en: 'J-15T 飛鯊', side: 'CN', role: '重型制空', hp: 120, speed: 1, turn: 1, aam: 8, asm: 4, w: ['霹靂-15', '鷹擊-83K', '空地-88', '鷹擊-91'], sk: 'salvo', skill: '齊射', skillInfo: '一次向最多 4 個目標發射飛彈', build: () => buildJ15(false) },
  j15dt: { name: '殲-15DT', en: 'J-15DT 電戰型', side: 'CN', role: '電子壓制', hp: 110, speed: .96, turn: .95, aam: 6, asm: 4, w: ['霹靂-15', '鷹擊-83K', '空地-88', '鷹擊-91'], sk: 'jam', skill: '電戰干擾', skillInfo: '7 秒內敵方飛彈全部失去導引', build: () => buildJ15(true) },
  j35: { name: '殲-35', en: 'J-35 隱身艦載機', side: 'CN', role: '匿蹤突防', hp: 95, speed: 1.08, turn: 1.12, aam: 6, asm: 2, w: ['霹靂-15', '鷹擊-15', '鷹擊-15', '鷹擊-15'], guess: 1, sk: 'stealth', skill: '匿蹤', skillInfo: '7 秒內敵機無法鎖定你', build: buildJ35 }
};

/* ---------- 其他單位 ---------- */
let bigGeo;
// 運油-20：四發、上單翼、T 尾
export function buildBig(foe) {
  const k = foe ? 'foe' : 'own'; bigGeo ||= {};
  if (!bigGeo[k]) {
    const L = 47, c = foe ? '#565c66' : '#8c959c', d = foe ? '#3a3f48' : '#6b747b', g = [];
    g.push(loft([[0, .3, .3, .3, -.6, 2], [1.5, 1.6, 1.5, 1.5, -.3, 2], [5, 2.6, 2.7, 2.5, 0, 2], [10, 2.75, 2.8, 2.7, 0, 2.1], [30, 2.75, 2.8, 2.7, 0, 2.1], [38, 1.9, 2.4, 1.3, .5, 2], [46, .5, .8, .4, 1.6, 2]], L, { color: c, seg: 24, sub: 3 }));
    g.push(wing([{ x: 0, y: 2, le: 36, te: 45.5, th: .8 }, { x: .02, y: 9.6, le: 42, te: 47.5, th: .5 }], L, 1, d));
    for (const s of [1, -1]) {
      g.push(wing([{ x: 1, y: 2.5, le: 15.5, te: 24.5, th: 1.2 }, { x: 11, y: 1.9, le: 20.3, te: 25, th: .7 }, { x: 24.5, y: 1, le: 26.5, te: 28.8, th: .25 }], L, s, c), wing([{ x: 0, y: 9.5, le: 41.8, te: 47.2, th: .4 }, { x: 8.4, y: 9.2, le: 45.4, te: 48, th: .15 }], L, s, d));
      for (const [x, z] of [[7.2, 17.6], [13.2, 20.6]]) g.push(loft([[z, .85, .85, .85, .55, 2, d], [z + 1, 1.08, 1.08, 1.08, .55, 2], [z + 3.4, .95, .95, .95, .55, 2], [z + 4.8, .5, .5, .5, .55, 2, d]], L, { x: x * s, color: c, seg: 16, sub: 2 }), box(.2, .9, 2.4, d, at(x * s, 1.6, z + 2.9 - L / 2)));
    }
    g.push(box(3.1, .7, .08, '#10151b', at(0, 1.35, 3.2 - L / 2, -.7))); bigGeo[k] = merge(g);
  }
  const r = new THREE.Group(); mesh(bigGeo[k], foe ? M.foe : M.ship, r).castShadow = false; return r;
}

/* ---------- 航艦 ---------- */
// cn：福建艦（18，三條彈射軌、兩座右舷升降機）；us：喬治·華盛頓號（73，四條彈射軌、三右一左升降機、艦島靠後）
export function buildCarrier(crewCount = 22, type = 'cn') {
  const us = type === 'us';
  const r = new THREE.Group(), H = 20;
  const out = [[-15, -158], [15, -158], [19, -80], [27, -52], [38, -20], [39, 100], [30, 134], [23, 158], [-20, 158], [-34, 120], [-40, 40], [-39, -14], [-25, -66], [-17, -110]];
  const sh = new THREE.Shape(out.map(([x, z]) => new THREE.Vector2(x, -z)));
  const dg = new THREE.ExtrudeGeometry(sh, { depth: 2.6, bevelEnabled: false }); dg.rotateX(-Math.PI / 2);
  // 甲板貼圖
  const cv = document.createElement('canvas'), S = 6.4; cv.width = 88 * S * 2 | 0; cv.height = 320 * S | 0; const g = cv.getContext('2d');
  g.scale(cv.width / 88, S); g.translate(44, 160);
  g.fillStyle = '#4b4f52'; g.fillRect(-44, -160, 88, 320);
  let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${R() < .5 ? '18,18,20' : '122,126,128'},${R() * .13})`; g.fillRect(-44 + R() * 88, -160 + R() * 320, .3 + R() * 2.2, 1 + R() * 9); }
  g.strokeStyle = 'rgba(20,22,24,.5)'; g.lineWidth = .1; for (let z = -160; z < 160; z += 8) { g.beginPath(); g.moveTo(-44, z); g.lineTo(44, z); g.stroke(); }
  const a0 = [6, 156], a1 = [-31, -40]; // 斜角甲板
  const ang = Math.atan2(a1[0] - a0[0], a0[1] - a1[1]);
  g.save(); g.translate(...a0); g.rotate(ang);
  g.fillStyle = 'rgba(28,29,31,.4)'; for (let i = 0; i < 34; i++) g.fillRect(-4 + R() * 7, -90 - R() * 20, .5, 26 + R() * 30);
  g.fillStyle = '#e9eaea'; g.fillRect(-12.6, -198, .55, 200); g.fillRect(12, -198, .55, 200); for (let z = -190; z < 0; z += 13) g.fillRect(-.3, z, .6, 7.5);
  g.strokeStyle = '#111416'; g.lineWidth = .32; for (const z of [-46, -58, -70, -82]) { g.beginPath(); g.moveTo(-13, z); g.lineTo(13, z); g.stroke(); }
  g.fillStyle = '#d9b03a'; g.fillRect(-14, -198, .4, 200); g.fillRect(13.6, -198, .4, 200); g.restore();
  const cat = (x, z0, z1) => { g.fillStyle = '#2b2d2f'; g.fillRect(x - .7, z1, 1.4, z0 - z1); g.fillStyle = '#c4c8ca'; g.fillRect(x - .12, z1, .24, z0 - z1); g.fillStyle = 'rgba(12,12,13,.45)'; g.fillRect(x - 5, z0 + 2, 10, 9); }; cat(7, -30, -152); cat(-9, -44, -150);
  g.save(); g.translate(...a0); g.rotate(ang); cat(-9.5, -104, -196); if (us) cat(-1.5, -112, -196); g.restore();
  g.strokeStyle = '#d9b03a'; g.lineWidth = .5; for (const [x, z] of us ? [[25, -30], [26, 18], [26, 108], [-38, 84]] : [[24, -10], [24, 66]]) g.strokeRect(x, z, 12, 17);
  g.setLineDash([2, 1.6]); g.strokeStyle = '#c0392b'; g.beginPath(); g.moveTo(16.5, -40); g.lineTo(21, 20); g.lineTo(21, 130); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#eceded'; g.font = '700 13px "Barlow Condensed",Arial Narrow,sans-serif'; g.textAlign = 'center'; g.fillText(us ? '73' : '18', 0, -134);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const p = dg.attributes.position, uv = dg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 44) / 88, (160 - p.getZ(i)) / 320);
  const dm = new THREE.MeshStandardMaterial({ map: tex, roughness: .86, metalness: .05 }), sm = new THREE.MeshStandardMaterial({ color: '#7f888e', roughness: .75 });
  const deck = new THREE.Mesh(dg, [dm, sm]); deck.position.y = H - 2.6; deck.receiveShadow = true; r.add(deck);
  const c = '#8f999f', d = '#6d777e', L = 304, G = [];
  G.push(loft([[0, .5, 7, 3, 10.5, 3], [24, 7, 7, 13, 10.5, 2.6], [70, 15, 7, 14, 10.5, 3.4], [150, 18.5, 7, 14, 10.5, 5], [250, 18, 7, 14, 10.5, 5], [304, 15, 7, 12, 10.5, 6]], L, { color: c, seg: 28, sub: 3 }));
  for (let i = 0; i < 12; i++) G.push(box(3, 3.4, 12, d, at(i % 2 ? 24 : -24, 14, -34 + i * 14)), box(8, .6, 12, d, at(i % 2 ? 27 : -29, 12.5, -34 + i * 14)));
  // 艦島
  const ix = 31, iz = us ? 78 : 34; if (us) G.push(box(9, 9, 30, c, at(ix, H + 4.5, iz)), box(8, 7, 20, c, at(ix, H + 12, iz - 3)), box(9, 1.4, 20.6, '#121a21', at(ix, H + 13.6, iz - 3)), box(7, 4, 13, c, at(ix, H + 17.5, iz - 4)), box(8, 1.2, 13.6, '#121a21', at(ix, H + 18.4, iz - 4)), cyl(.7, 1.6, 26, d, at(ix, H + 31, iz + 1), 8), ...[26, 31, 36].map((y, i) => box(10 - i * 2, .4, .5, d, at(ix, H + y, iz + 1))), box(7, .6, 5, '#a7b0b5', at(ix, H + 24, iz - 3, .3)), cyl(.8, 1.6, 22, d, at(ix, H + 11, iz + 27), 8), box(8, 3.4, .6, '#a7b0b5', at(ix, H + 23, iz + 27, .1)), ball(1.5, '#d9dddf', at(ix + 2, H + 20, iz + 9))); else G.push(box(11, 11, 34, c, at(ix, H + 5.5, iz)), box(10, 6, 24, c, at(ix, H + 14, iz - 2)), box(11.4, 1.5, 25, '#121a21', at(ix, H + 15.4, iz - 2)), box(8.4, 5, 15, c, at(ix, H + 19, iz - 3)), box(9.2, 1.3, 15.6, '#121a21', at(ix, H + 20.4, iz - 3)), box(7, 6, 10, c, at(ix, H + 24, iz)), cyl(.6, 2, 19, d, at(ix, H + 35, iz), 8),
    ...[29, 33, 37, 41].map((y, i) => box(9 - i * 1.6, .4, .5, d, at(ix, H + y, iz))), box(.4, 5, 5, '#a7b0b5', at(ix - 5.2, H + 24, iz, 0, .4)), box(6, 7, 9, d, at(ix, H + 14, iz + 18)), ball(2, '#d9dddf', at(ix, H + 24, iz + 11)), ball(1.6, '#d9dddf', at(ix, H + 23, iz - 9)), ball(1.4, '#d9dddf', at(ix + 3, H + 19, iz + 18)));
  for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) G.push(box(.1, .7, 1, '#1a232b', at(ix - 5.54, H + 3 + k * 3, iz - 13 + i * 3.1)));
  for (const [x, z] of [[33, -14], [34, 118], [-35, 112], [-33, -36]]) G.push(cyl(1.4, 1.6, 2.4, c, at(x, 17.5, z)), cyl(.16, .16, 3.6, d, at(x, 19, z - 1.8, Math.PI / 2), 8));
  mesh(merge(G), M.ship, r);
  const jb = mesh(box(9.5, .3, 5, '#6f777c', at(0, 0, 0)), M.plain, r); jb.position.set(7, H + 1.8, -9.5); jb.rotation.x = -.95; r.jbd = jb; if (us) r.scale.set(1, 1, 1.05);
  // 甲板人員與車輛
  const crew = [], col = ['#d8b32a', '#2f8a4b', '#2f8a4b', '#c23b2c', '#3769b0', '#e9e6dd'];
  for (let i = 0; i < crewCount; i++) { const near = i < 6, x = near ? [14.5, 15.2, 16.1, -1, -1.8, 15][i] : 17 + R() * 7, z = near ? [-24, -28, -35, -26, -33, -44][i] : -30 + R() * 140, cc = col[i % 6]; const cp = (r, l, q, m) => prim(new THREE.CapsuleGeometry(r, l, 3, 8), q, m), cv = '#' + new THREE.Color(cc).multiplyScalar(.75).getHexString(); crew.push(cp(.2, .36, cv, at(x, H + 1.17, z, 0, 0, 0, [1.1, 1, .8])), cp(.095, .62, '#232c35', at(x - .12, H + .42, z, .12)), cp(.095, .62, '#232c35', at(x + .12, H + .42, z, -.12)), ball(.15, cv, at(x, H + 1.68, z)), box(.2, .07, .1, '#101418', at(x, H + 1.69, z - .11)), cp(.065, .46, cv, at(x + .3, H + (near ? 1.55 : 1.12), z, 0, 0, near ? -.6 : .2)), cp(.065, .46, cv, at(x - .29, H + 1.12, z, .2, 0, -.18))); }
  for (const [x, z] of [[21, -8], [19, 60]]) crew.push(box(2, 1.1, 4, '#d8b32a', at(x, H + .9, z)), box(1.9, .5, 1, '#1b1f22', at(x, H + 1.6, z - .7)), ...[-1, 1].flatMap(a => [-1.2, 1.2].map(b => cyl(.4, .4, .3, '#111', at(x + a, H + .4, z + b, 0, 0, Math.PI / 2)))));
  mesh(merge(crew), M.plain, r);
  r.deckY = H; r.cat = new THREE.Vector3(7, H, -30); r.land0 = new THREE.Vector3(a0[0], H, a0[1]); r.landDir = new THREE.Vector3(a1[0] - a0[0], 0, a1[1] - a0[1]).normalize(); return r;
}

