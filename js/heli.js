// 解放軍運輸直升機：直-20（五片旋翼）、直-8（六片旋翼、船型機腹）。機身照四視圖貼合，旋翼另外轉。機頭朝 -z
import * as THREE from 'three';
import { M, at, box, cyl, merge, mesh } from './aircraft.js';
import { disc } from './fleet.js';
import { photoBody, spot } from './photo-units.js';
const PI = Math.PI, H = {}, C1 = '#4a5052', C2 = '#3b4143', AL = '#7d8486';
// 旋翼：槳轂圓盤、連桿、槳葉根部套筒、微微下垂的槳葉
const blades = (n, R, w) => merge([cyl(.34, .42, .3, C2, at(0, .02, 0), 18), cyl(.5, .5, .1, AL, at(0, -.12, 0), 18), cyl(.2, .3, .16, C1, at(0, .24, 0), 14), ...Array.from({ length: n }, (_, i) => { const m = new THREE.Matrix4().makeRotationY(i * 2 * PI / n), p = q => q.applyMatrix4(m); return [p(box(1.1, .16, .24, AL, at(.85, .02, 0))), p(cyl(.05, .05, .7, C2, at(.75, -.2, .22, 0, 0, .5), 6)), p(box(R * .5, .055, w, C1, at(1.3 + R * .25, .06, 0, .05, 0, .02))), p(box(R * .5 - 1.1, .045, w * .96, C2, at(R * .5 + 1.25 + (R * .5 - 1.1) / 2, -.0, 0, .04, 0, -.045))), p(box(.35, .05, w, '#c9b45a', at(R - .1, -.13, 0, .04, 0, -.045)))]; }).flat()]);
const tail = (n, R) => merge([cyl(.13, .13, .4, C2, at(0, 0, 0), 12), ...Array.from({ length: n }, (_, i) => box(R, .05, .2, C2, new THREE.Matrix4().makeRotationY(i * 2 * PI / n).multiply(at(R / 2, .02, 0, .1))))]);
function rig(k, top, tl, R, n, nt, side) {
  const g = new THREE.Group(), q = H[k] ||= { r: blades(n, R, .52), t: tail(nt, 1.55) }, b = photoBody(k); g.add(b); g.wait = b.wait;
  const r = g.rot = new THREE.Group(); r.position.set(...spot(k, ...top)); mesh(q.r, M.plain, r); const d = disc(R, '#20262a', .13); d.rotation.x = -PI / 2; d.position.y = .12; r.add(d); g.add(r); const t = g.trot = new THREE.Group(); t.position.set(...spot(k, ...tl)); t.rotation.z = -PI / 2 * side; mesh(q.t, M.plain, t); g.add(t); return g;
}
export const z20 = () => rig('z20', [385, 193], [893, 197, 26], 8.1, 5, 4, 1);
export const z8 = () => rig('z8', [397, 196], [898, 212, -26], 9.4, 6, 5, -1);
// 台灣 S-70C、美國 MH-60R：四片主旋翼、尾翼右側四片尾旋翼
export const mh60r = () => rig('mh60r', [369, 196], [894, 208, 15], 8.18, 4, 4, 1);
export const s70c = () => rig('s70c', [366, 199], [891, 211, 15], 8.18, 4, 4, 1);
