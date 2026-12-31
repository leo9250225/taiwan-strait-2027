// 水下小窗：魚雷入水後改從水底下看。看得到自己的魚雷、誘餌和潛艦，結果是打中潛艦還是打到誘餌
import * as THREE from 'three';
import * as FL from './fleet.js';
import { torpedo } from './extra.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), cl = (x, a, b) => Math.min(b, Math.max(a, x)), ez = x => x * x * (3 - 2 * x);
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const DC = V(4, -2, -34), N = 420;
class Under {
  build() {
    const s = this.s = new THREE.Scene(), add = o => (s.add(o), o); s.background = cv(4, 256, q => { const g = q.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#7fd0dc'); g.addColorStop(.3, '#2f8ea6'); g.addColorStop(.65, '#135a78'); g.addColorStop(1, '#062c46'); q.fillStyle = g; q.fillRect(0, 0, 4, 256); }); s.fog = new THREE.Fog('#1f7490', 40, 150);
    add(new THREE.HemisphereLight('#dff8ff', '#1d5a74', 3.4)); const l = add(new THREE.DirectionalLight('#ffffff', 4)); l.position.set(30, 40, 20);
    const ray = cv(64, 128, q => { const g = q.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.beginPath(); q.moveTo(22, 0); q.lineTo(42, 0); q.lineTo(64, 128); q.lineTo(0, 128); q.fill(); });
    this.ry = Array.from({ length: 6 }, (_, i) => { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(16, 60), new THREE.MeshBasicMaterial({ map: ray, transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))); m.position.set(-46, 6, 30 - i * 24); m.rotation.set(0, Math.PI / 2, .3); return m; });
    this.sub = add(FL.buildSub(false)); this.sub.scale.setScalar(.36);
    this.can = add(new THREE.Mesh(new THREE.CapsuleGeometry(.8, 3.4, 6, 16), new THREE.MeshStandardMaterial({ color: '#ffb52e', emissive: '#7a4700', roughness: .5 })));
    this.rg = [0, 1, 2].map(() => add(new THREE.Mesh(new THREE.TorusGeometry(1, .06, 6, 40), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, depthWrite: false, fog: false }))));
    this.fl = add(new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })));
    const bt = cv(64, 64, q => { const g = q.createRadialGradient(26, 24, 3, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.55, 'rgba(225,248,255,.55)'); g.addColorStop(.85, 'rgba(235,252,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); });
    this.B = [[.9, 300], [2.4, 120]].map(([size, n]) => { const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-999), 3)), m = add(new THREE.Points(g, new THREE.PointsMaterial({ map: bt, size, transparent: true, opacity: .8, depthWrite: false }))); m.frustumCulled = false; return { m, a: g.attributes.position, n, i: 0, v: new Float32Array(n * 3), l: new Float32Array(n) }; });
  }
  bub(k, p, r, u, life = 1.6) { const b = this.B[k], i = b.i = (b.i + 1) % b.n, R = () => (Math.random() - .5) * 2; b.a.setXYZ(i, p.x + R() * r * .3, p.y + R() * r * .3, p.z + R() * r * .3); b.v[i * 3] = R() * u; b.v[i * 3 + 1] = R() * u + 2; b.v[i * 3 + 2] = R() * u; b.l[i] = life * (.6 + Math.random() * .6); }
  // k 魚雷型號、to 追的是誰、u 追到哪裡（0 到 1）、r 結果、at 結果出來幾秒
  view(o, clock, asp) {
    if (!this.s) this.build(); if (this.k !== o.k) { if (this.t) this.s.remove(this.t); this.k = o.k; this.t = torpedo(o.k); this.t.chute.visible = false; this.t.scale.setScalar(1.5); this.s.add(this.t); }
    const dt = cl(clock - (this.c ?? clock), 0, .1); this.c = clock; if (this.id !== o.id) { this.id = o.id; this.bo = 0; this.w = 0; this.B.forEach(b => (b.a.array.fill(-999), b.l.fill(0))); } this.w += dt;
    const w = this.w, u = cl(o.u, 0, 1), at = o.r ? o.at : 0, S = V(-8 - w * .7, 2.500 + Math.sin(w) * .4, -52 - w * 1.2 - (o.r && o.r !== 'hit' ? at * 5 : 0)), T = this.t, sub = this.sub, D = o.to === 'dc' ? DC : S;
    sub.position.copy(S); sub.rotation.set(o.r === 'hit' ? -Math.min(.3, at * .16) : 0, .28, o.r === 'hit' ? Math.min(.5, at * .22) : -.12, 'YXZ');
    const e = ez(u), p = V(0, 0, 0).lerp(D, u); p.x += Math.sin(u * Math.PI) * 3; p.y += Math.sin(w * 3) * .15; const d = D.clone().sub(p); T.rotation.set(Math.atan2(d.y, Math.hypot(d.x, d.z)), Math.atan2(-d.x, -d.z), w * 1.5); T.position.copy(p); T.visible = !o.r || o.r === 'lost'; if (o.r === 'lost') { T.position.y -= at * 3; T.rotation.x = -.5; }
    this.can.visible = !(o.r === 'dc'); this.can.position.copy(DC); this.can.rotation.set(0, 0, .35); this.rg.forEach((m, i) => { const f = (w * .7 + i / 3) % 1; m.visible = this.can.visible; m.position.copy(DC); m.scale.setScalar(1.5 + f * 6); m.material.opacity = (1 - f) * .9; m.rotation.y = 1.1; });
    const back = V(0, 0, 4.2).applyEuler(T.rotation).add(T.position); if (dt && T.visible && !o.r) for (let i = 0; i < 5; i++) this.bub(0, back, 1, .7, 1.5); if (dt && this.can.visible && Math.random() < .8) this.bub(0, DC, 4, 1.6, 1.2); if (dt && Math.random() < .7) this.bub(0, V(0, 0, 17).applyEuler(sub.rotation).add(S), 3, .7, 1.5);
    const boom = (o.r === 'hit' || o.r === 'dc') && at < 3.2; if (boom && !this.bo) { this.bo = 1; for (let i = 0; i < 110; i++) this.bub(1, D, 5, 9, 2.4); for (let i = 0; i < 160; i++) this.bub(0, D, 4, 13, 2.2); } this.fl.visible = boom && at < .7; this.fl.position.copy(D); this.fl.scale.setScalar(1.5 + at * 9); this.fl.material.opacity = cl(1 - at / .7, 0, 1) * .85; if (dt && o.r === 'hit' && at < 3) this.bub(1, S, 6, 2, 1.8);
    for (const b of this.B) { for (let i = 0; i < b.n; i++) if (b.l[i] > 0) { if ((b.l[i] -= dt) <= 0) { b.a.setXYZ(i, 0, -999, 0); continue; } const f = Math.exp(-1.6 * dt), j = i * 3; b.v[j] *= f; b.v[j + 2] *= f; b.v[j + 1] += (3 - b.v[j + 1]) * (1 - f); b.a.setXYZ(i, b.a.getX(i) + b.v[j] * dt, b.a.getY(i) + b.v[j + 1] * dt, b.a.getZ(i) + b.v[j + 2] * dt); } b.a.needsUpdate = true; }
    // 鏡頭：先貼著魚雷側後方，快到時拉到側面把目標一起裝進來
    const q = o.r ? 1 : e, wd = Math.max(1, 1.9 / asp) * (o.r && o.r !== 'hit' ? 1.45 : 1), F = V(0, 0, 0).lerp(o.r === 'hit' ? S.clone() : o.r ? V((DC.x + S.x) / 2, 0, (DC.z + S.z) / 2) : p.clone().lerp(D, .45), 1); const cam = { from: F.clone().add(V(19 + q * 11, 4 + q * 1.5, 17 - q * 15).multiplyScalar(wd)), to: F, fov: 46 };
    const tag = [[S, !o.r ? '潛艦' : o.r === 'hit' ? '打中潛艦' : '潛艦逃走', '#ff6a55', 5.5], ...(o.r === 'hit' ? [] : this.can.visible ? [[DC, '誘餌', '#ffd98a', 3]] : [[DC, '誘餌', '#ffd98a', 5]]), ...(T.visible ? [[T.position, '我的魚雷', '#7fd4ff', 2.6]] : [])]; return { own: this.s, ...cam, tag: tag.map(([a, t, c, h]) => ({ p: a.clone().add(V(0, h, 0)), t, c })) };
  }
}
export const UND = new Under();
