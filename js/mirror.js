// 追逐鏡頭與後視小窗。原則：畫面上最大、最近的永遠是玩家自己的飛機；敵機繞到後方時，另開小窗看它
import * as THREE from 'three';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), V = (x, y, z) => new THREE.Vector3(x, y, z), dirOf = (y, p) => V(-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p));

export class Twin {
  constructor() { this.vy = this.vp = 0; this.behind = false; }
  // 回傳鏡頭位置 p、方向 f、視角 fov。cut：直接到位，不滑過去
  aim(pos, yaw, pitch, q, aspect, dt, cut) {
    const L = q.clone().sub(pos), d = L.length(), off = wrap(Math.atan2(-L.x, -L.z) - yaw), a = Math.abs(off), por = aspect < .8; if (cut) this.behind = a > 1.6; else if (this.behind ? a < 1.4 : a > 1.75) this.behind = !this.behind;
    const ty = yaw + (this.behind ? 0 : clamp(off, -1.45, 1.45)), tp = this.behind ? clamp(pitch * .85, -.7, .7) : clamp(Math.atan2(L.y, Math.hypot(L.x, L.z)), -.8, .8), er = Math.abs(wrap(ty - this.vy)), k = cut ? 1 : 1 - Math.exp(-(5.5 + clamp(er - .15, 0, .8) * 6) * dt); this.vy = wrap(this.vy + wrap(ty - this.vy) * k); this.vp += (tp - this.vp) * k;
    const f = dirOf(this.vy, this.vp), B = por ? 50 : 31; return { p: pos.clone().addScaledVector(f, -B).add(V(0, B * .24, 0)).add(V(-f.z, 0, f.x).multiplyScalar(B * .1)), f, d, fov: this.behind ? 62 : clamp(64 - (d - 250) * .02, 42, 64) };
  }
}

export class Mirror {
  constructor() {
    this.q = null; this.n = 0; this.cam = new THREE.PerspectiveCamera(30, 2, 2, 60000); this.rt = new THREE.WebGLRenderTarget(400, 208, { type: THREE.HalfFloatType });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: this.rt.texture } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(t,u).rgb,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); this.quad.frustumCulled = false; this.s2 = new THREE.Scene(); this.s2.add(this.quad); this.c2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  // 小窗位置：直式與橫式手機放左上（資訊欄下方），電腦放正上方
  rect(under, left = 14, big) { const W = innerWidth, H = innerHeight, t = W < H, s = H < 520; let w = t ? Math.min(190, W * .49) : s ? 150 : 300, h = Math.round(w * .52); if (big) { w = t ? Math.min(240, W * .61) : s ? 220 : 420; h = Math.round(s ? Math.max(84, Math.min(122, H - 140 - under)) : w * .53); } return t || s ? [left, under, w, h] : [(W - w) / 2, 92, w, h]; }
  // 左上角的小框：戰車近照和後方敵機共用，位置、大小都一樣
  small(top, left = 12) { const W = innerWidth, H = innerHeight, w = H < 520 ? Math.min(100, W * .13) : W < H ? Math.min(113, W * .36) : 150; return [left, top, Math.round(w), Math.round(w * .6)]; }
  // span 畫面要裝下多高（公尺的一半）；瞄準鏡用小的數字，敵車才夠大
  set(scene, from, to, rect, span = 15, lift = 2) { const d = from.distanceTo(to), f = to.clone().sub(from).normalize(), c = this.cam; c.position.copy(from).addScaledVector(f, Math.min(12, d * .3)); c.position.y += lift; c.up.set(0, 1, 0); c.lookAt(to); c.fov = clamp(2 * Math.atan(span / d) * 57.3, span < 15 ? .5 : 7, 50); c.aspect = rect[2] / rect[3]; c.updateProjectionMatrix(); if (!this.q) this.n = 0; this.q = { scene, rect }; }
  // 另一個場景的小窗（水下）：鏡頭照給的放
  own(scene, g, rect) { const c = this.cam; c.position.copy(g.from); c.up.set(0, 1, 0); c.lookAt(g.to); c.fov = g.fov; c.aspect = rect[2] / rect[3]; c.updateProjectionMatrix(); c.updateMatrixWorld(); if (!this.q) this.n = 0; this.q = { scene, rect, own: g.own, tag: g.tag }; }
  clear() { this.q = null; }
  draw(R, scene) {
    const q = this.q; if (!!q !== !!this.cl) document.body.classList.toggle('mir', this.cl = !!q); if (!q || q.scene !== scene) return; const [x, y, w, h] = q.rect, au = R.shadowMap.autoUpdate, ac = R.autoClear; R.shadowMap.autoUpdate = false; const big = h > 280, rw = big ? Math.round(w * 1.5) : 400, rh = big ? Math.round(h * 1.5) : 208; if (this.rt.width !== rw || this.rt.height !== rh) { this.rt.setSize(rw, rh); this.n = 0; } if (this.n++ % 2 === 0 || big) { R.setRenderTarget(this.rt); R.autoClear = true; R.render(q.own || scene, this.cam); R.setRenderTarget(null); }
    const Y = innerHeight - y - h; R.autoClear = false; R.setViewport(x, Y, w, h); R.setScissor(x, Y, w, h); R.setScissorTest(true); R.render(this.s2, this.c2); R.setScissorTest(false); R.setViewport(0, 0, innerWidth, innerHeight); R.autoClear = ac; R.shadowMap.autoUpdate = au;
  }
  frame(c, text, col = '#ff4b33', top = '') { if (!this.q) return; const [x, y, w, h] = this.q.rect; c.save(); c.clearRect(x, y, w, h); if (this.q.tag) { c.beginPath(); c.rect(x, y, w, h); c.clip(); c.font = '700 12px "Noto Sans TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = 'rgba(2,20,34,.85)'; const L = []; for (const g of this.q.tag) { const p = g.p.clone().project(this.cam); if (p.z > 1) continue; const m = c.measureText(g.t).width / 2 + 5, X = clamp(x + (p.x * .5 + .5) * w, x + m, x + w - m); let Y = clamp(y + (.5 - p.y * .5) * h, y + 15, y + h - 24); for (const [a, b, e] of L) if (Math.abs(X - a) < m + e && Math.abs(Y - b) < 14) Y = b > y + 32 ? b - 15 : b + 15; L.push([X, Y, m]); c.strokeText(g.t, X, Y); c.fillStyle = g.c; c.fillText(g.t, X, Y); } } c.strokeStyle = col; c.lineWidth = 2; c.strokeRect(x, y, w, h); c.font = '700 12px "Barlow Condensed","Noto Sans TC",sans-serif'; let tw = c.measureText(text).width + 12; if (tw > w) { c.font = c.font.replace('12px', `${Math.max(9.5, 12 * (w - 10) / (tw - 12))}px`); tw = w; } c.fillStyle = col; c.fillRect(x, y + h - 18, tw, 18); c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(text, x + 6, y + h - 8.500); if (top) { c.fillStyle = 'rgba(4,16,24,.72)'; c.fillRect(x + 1, y + 1, c.measureText(top).width + 11, 17); c.fillStyle = '#ffd98a'; c.fillText(top, x + 6, y + 10); } c.restore(); }
}
export const MIR = new Mirror();
