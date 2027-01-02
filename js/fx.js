// 粒子、曳光彈、翼尖凝結尾
import * as THREE from 'three';

export function noiseTex(size = 256) {
  const d = new Uint8Array(size * size * 4), layers = [];
  for (let ch = 0; ch < 4; ch++) {
    const f = new Float32Array(size * size);
    for (let o = 0, n = 4 << (ch % 2), a = 1; o < 6; o++, n *= 2, a *= .55) {
      const g = Float32Array.from({ length: n * n }, Math.random);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        let u = x / size * n, v = y / size * n, i = u | 0, j = v | 0; u -= i; v -= j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
        const q = (a, b) => g[(b % n) * n + a % n]; f[y * size + x] += a * ((q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v);
      }
    }
    let lo = 9, hi = -9; for (const v of f) { if (v < lo) lo = v; if (v > hi) hi = v; } layers.push(f.map(v => (v - lo) / (hi - lo)));
  }
  for (let i = 0; i < size * size; i++) for (let c = 0; c < 4; c++) d[i * 4 + c] = layers[c][i] * 255;
  const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export class Particles {
  constructor(scene, noise, max = 2400) {
    this.max = max; this.n = 0; this.p = [];
    const q = new THREE.PlaneGeometry(1, 1), g = this.g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const mk = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.a = mk('aP', 4); this.b = mk('aC', 4); this.c = mk('aD', 2);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { nz: { value: noise } },
      vertexShader: 'attribute vec4 aP,aC;attribute vec2 aD;varying vec4 c;varying vec2 u,d;void main(){c=aC;d=aD;u=uv;float s=sin(aD.x),k=cos(aD.x);vec2 q=mat2(k,s,-s,k)*position.xy*aP.w;vec4 m=viewMatrix*vec4(aP.xyz,1.);m.xy+=q;gl_Position=projectionMatrix*m;}',
      fragmentShader: `uniform sampler2D nz;varying vec4 c;varying vec2 u,d;void main(){vec2 p=u*2.-1.;float r=length(p);float a;
        if(d.y>.99){a=exp(-r*r*5.)*step(r,1.)*(1.-smoothstep(.7,1.,r));}else{vec4 n=texture2D(nz,u*.42+d.x*.37);float e=n.r*.55+n.g*.45;a=smoothstep(1.,.15,r+(.5-e)*1.15)*(1.-smoothstep(.72,1.,r));}
        a*=c.a;vec3 k=c.rgb;if(d.y<.99)k*=.72+.5*clamp(u.y,0.,1.);gl_FragColor=vec4(k*a,a*(1.-min(d.y,1.)));}`
    })); this.m.frustumCulled = false; this.m.renderOrder = 5; scene.add(this.m);
  }
  add(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a = 1, glow = 0, drag = 1, grav = 0) {
    if (this.p.length >= this.max) this.p.splice(0, 60);
    this.p.push({ x, y, z, vx, vy, vz, life, t: 0, s0, s1, r, g, b, a, glow, drag, grav, rot: Math.random() * 6.28 });
  }
  update(dt) {
    let k = 0; const A = this.a.array, B = this.b.array, D = this.c.array, P = this.p;
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; p.t += dt; if (p.t >= p.life) continue;
      const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy = p.vy * f - p.grav * dt; p.vz *= f; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; P[k] = p;
      const u = p.t / p.life, fade = Math.min(1, u * 12) * (1 - u) ** (p.glow > .9 ? 1.2 : .9);
      A.set([p.x, p.y, p.z, p.s0 + (p.s1 - p.s0) * Math.sqrt(u)], k * 4); B.set([p.r, p.g, p.b, p.a * fade], k * 4); D.set([p.rot + p.t * .3, p.glow], k * 2); k++;
    }
    P.length = k; this.g.instanceCount = k; this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = true;
  }
  // sm：黑煙多濃、留多久（自己的陣地被打中時要淡，才看得到天上的飛彈）
  boom(v, s = 1, water = false, sm = 1) {
    const R = (k = 1) => (Math.random() - .5) * 2 * k, { x, y, z } = v;
    this.add(x, y, z, 0, 0, 0, .28, 30 * s, 95 * s, 9, 6, 3, 1, 1);
    for (let i = 0; i < 16; i++) this.add(x + R(4 * s), y + R(4 * s), z + R(4 * s), R(34 * s), R(30 * s) + 9, R(34 * s), .5 + Math.random() * .7, 8 * s, 30 * s, 4.5, 1.5 + Math.random(), .28, .9, .75, 2.4);
    for (let i = 0; i < 16 * sm; i++) { const c = .05 + Math.random() * .07; this.add(x + R(6 * s), y + R(5 * s), z + R(6 * s), R(22 * s), 8 + R(16 * s), R(22 * s), (2 + Math.random() * 2.6) * (.4 + .6 * sm), 12 * s, 52 * s, c, c, c * 1.05, .35 + .4 * sm, 0, 1.3, -3); }
    for (let i = 0; i < 18; i++) this.add(x, y, z, R(130 * s), R(110 * s) + 30, R(130 * s), .8 + Math.random(), 3 * s, 1, 7, 3.2, .8, 1, 1, .8, 50);
    if (water) this.splash(v, s * 1.4);
  }
  splash(v, s = 1) { for (let i = 0; i < 12; i++) this.add(v.x + (Math.random() - .5) * 8 * s, 1, v.z + (Math.random() - .5) * 8 * s, (Math.random() - .5) * 14 * s, (18 + Math.random() * 34) * s, (Math.random() - .5) * 14 * s, 1 + Math.random() * .8, 5 * s, 20 * s, .82, .88, .92, .7, 0, .7, 38); }
  firework(v) {
    const h = Math.random(), c = new THREE.Color().setHSL(h, .9, .6), n = 46, sp = 80 + Math.random() * 60;
    this.add(v.x, v.y, v.z, 0, 0, 0, .3, 40, 200, 3, 2.4, 2.4, .8, 1);
    for (let i = 0; i < n; i++) { const a = Math.acos(2 * (i + .5) / n - 1), b = i * 2.39996; for (let k = 0; k < 2; k++) this.add(v.x, v.y, v.z, Math.sin(a) * Math.cos(b) * sp * (1 - k * .12), Math.cos(a) * sp * (1 - k * .12), Math.sin(a) * Math.sin(b) * sp * (1 - k * .12), 2 + Math.random() * .5, 15, 5, c.r * 4 + .5, c.g * 4 + .5, c.b * 4 + .5, 1 - k * .4, 1, .75, 12); }
  }
}

export class Tracers {
  constructor(scene, max = 260) {
    this.max = max; this.l = []; const g = new THREE.BoxGeometry(.3, .3, 1);
    this.m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#fff' }), max); this.m.frustumCulled = false; this.m.count = 0; this.m.setColorAt(0, new THREE.Color()); scene.add(this.m); this.o = new THREE.Object3D();
    this.c = [new THREE.Color(6, 3.6, 1.1), new THREE.Color(6, 1.1, .6)];
  }
  add(pos, vel, own, life = 1.2, n = 16) { if (this.l.length < this.max) this.l.push({ p: pos.clone(), v: vel.clone(), q: new THREE.Vector3(), own, life, n }); }
  update(dt, hit) {
    let k = 0; const o = this.o, L = this.l;
    for (const b of L) {
      b.life -= dt; if (b.life <= 0) continue; b.q.copy(b.p); b.p.addScaledVector(b.v, dt); if (hit(b)) continue; L[k] = b;
      o.position.copy(b.p); o.lookAt(b.q); o.scale.set(1.5, 1.5, b.n); o.updateMatrix(); this.m.setMatrixAt(k, o.matrix); this.m.setColorAt(k, this.c[b.own ? 0 : 1]); k++;
    }
    L.length = k; this.m.count = k; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true;
  }
}

export class Ribbon {
  constructor(scene, n = 46, w = .5) {
    this.n = n; this.w = w; this.pts = []; const g = this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 6); this.al = new Float32Array(n * 2); const idx = [];
    for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('al', new THREE.BufferAttribute(this.al, 1)); g.setIndex(idx);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, vertexShader: 'attribute float al;varying float a;void main(){a=al;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(vec3(.95),a);}' }));
    this.m.frustumCulled = false; scene.add(this.m); this.acc = 0;
  }
  clear() { this.pts.length = 0; }
  update(dt, p, a, cam) {
    this.acc += dt; if (this.acc > .025 || !this.pts.length) { this.acc = 0; this.pts.unshift({ p: p.clone(), a }); if (this.pts.length > this.n) this.pts.pop(); } else this.pts[0].p.copy(p);
    const d = new THREE.Vector3(), c = new THREE.Vector3(), N = this.pts.length;
    for (let i = 0; i < this.n; i++) {
      const q = this.pts[Math.min(i, N - 1)], r = this.pts[Math.min(i + 1, N - 1)], s = this.pts[Math.max(0, Math.min(i, N - 1) - 1)];
      d.subVectors(s.p, r.p); c.subVectors(cam, q.p).cross(d).normalize().multiplyScalar(this.w * (.5 + i / this.n * 2)); if (!isFinite(c.x)) c.set(0, 0, 0);
      this.pos.set([q.p.x + c.x, q.p.y + c.y, q.p.z + c.z, q.p.x - c.x, q.p.y - c.y, q.p.z - c.z], i * 6); this.al[i * 2] = this.al[i * 2 + 1] = i >= N - 1 ? 0 : q.a * (1 - i / this.n);
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.al.needsUpdate = true;
  }
}
