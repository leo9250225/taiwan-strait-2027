// 沙包：扁枕頭形的麻布袋，有布紋、皺褶、封口縫線和泥土；一整面牆用實例化一次畫完
import * as THREE from 'three';
const V = 5, rnd = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }, noise = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a, b) => hash((a % p + p) % p, (b % p + p) % p); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
let K; const kit = () => K ||= (() => {
  const N = 512, H = new Float32Array(N * N), A = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, e = Math.abs(u - .5) * 2, warp = noise(u * 6, v * 6, 6) * 5;
    const wx = Math.sin((x + warp) * Math.PI / 3), wy = Math.sin((y + warp) * Math.PI / 3), wv = ((x / 3 | 0) + (y / 3 | 0)) & 1 ? Math.abs(wx) : Math.abs(wy); // 經緯線交錯
    const fold = Math.pow(1 - Math.abs(noise(u * 4 + noise(u * 5, v * 5, 5) * .8, v * 14, 14) * 2 - 1), 3) * (.35 + e * e * 1.3), dent = noise(u * 5 + 9, v * 5 + 3, 5);
    const st = e > .9 && e < .925 ? (y % 18 < 11 ? 1.6 : -1) : 0; H[y * N + x] = wv * .5 + fold * 2.4 + dent * 5 + st; A[y * N + x] = .46 + wv * .26 - fold * .2 + dent * .34 - (e > .955 ? .1 : 0) + (st > 0 ? .12 : 0) + (hash(x, y) - .5) * .1; }
  const cv = f => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), I = g.createImageData(N, N); for (let i = 0; i < N * N; i++) { const q = f(i); I.data[i * 4] = q[0]; I.data[i * 4 + 1] = q[1]; I.data[i * 4 + 2] = q[2]; I.data[i * 4 + 3] = 255; } g.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const map = cv(i => { const a = A[i], d = noise((i % N) / N * 3 + 5, (i / N | 0) / N * 3 + 7, 3); const m = Math.max(0, d - .52) * 1.3; return [a * 186 * (1 - m * .62), a * 163 * (1 - m * .66), a * 121 * (1 - m * .7)]; }); map.colorSpace = THREE.SRGBColorSpace;
  const nm = cv(i => { const x = i % N, y = i / N | 0, h = (a, b) => H[(b + N) % N * N + (a + N) % N], dx = (h(x - 1, y) - h(x + 1, y)) * .75, dy = (h(x, y + 1) - h(x, y - 1)) * -.75, l = Math.hypot(dx, dy, 1); return [(dx / l * .5 + .5) * 255, (dy / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255]; });
  const m = new THREE.MeshStandardMaterial({ map, normalMap: nm, normalScale: new THREE.Vector2(1.9, 1.9), roughness: 1, metalness: 0, vertexColors: true });
  // 枕頭形：中間鼓、四邊收成薄邊，每一款凹凸不同
  const G = Array.from({ length: V }, (_, k) => { const nx = 16, nz = 9, P = [], T = [], C = [], I = [], L = .315, D = .185, q = k * 13.7;
    for (const s of [1, -1]) { const b = P.length / 3; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const a = Math.sin((i / nx - .5) * Math.PI), c = Math.sin((j / nz - .5) * Math.PI), r = 1 - .1 * a * a * c * c, bx = 1 + (noise(c * 2 + q + 8, 3, 97) - .5) * .1, x = a * L * r * bx, z = c * D * (1 - .13 * a ** 6) * r * (1 + (noise(a * 2 + q + 5, c + 4, 97) - .5) * .16), f = Math.sqrt(Math.max(0, 1 - a ** 4)) * Math.sqrt(Math.max(0, 1 - Math.abs(c) ** 3)), n = noise(a * 2.4 + q + 20, c * 1.8 + 11, 97) - .5;
        P.push(x, s * f * (s > 0 ? .098 : .074) * (1 + n * .5) + (noise(a * 1.6 + q + 40, 2, 97) - .5) * .028, z); T.push(i / nx, s > 0 ? j / nz * .5 : 1 - j / nz * .5); const o = (s > 0 ? .42 + Math.min(1, f * 1.25) * .58 : .3 + f * .12); C.push(o, o, o); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const p = b + j * (nx + 1) + i, u = p + nx + 1; s > 0 ? I.push(p, u, p + 1, p + 1, u, u + 1) : I.push(p, p + 1, u, p + 1, u + 1, u); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; });
  return { m, G };
})();
// walls：[x, z, 轉角, 長（公尺）, 層數]。每兩層長邊朝外，再一層袋口朝外；越上面越窄、越歪
export function sandbags(walls, seed = 7) {
  const { m, G } = kit(), R = rnd(seed), B = Array.from({ length: V }, () => []), q = new THREE.Object3D(); q.rotation.order = 'YXZ';
  for (const [wx, wz, a, len, rows] of walls) { const ca = Math.cos(a), sa = Math.sin(a), put = (u, w, y, r, j) => { const s = .94 + R() * .12; q.position.set(wx + ca * u + sa * w, y + (R() - .5) * .014, wz - sa * u + ca * w); q.rotation.set((R() - .5) * .1, a + r + (R() - .5) * .16, (R() - .5) * .09); q.scale.set(s, .95 + R() * .16, s); q.updateMatrix(); const t = (.8 + R() * .26) * (j === 0 ? .72 : j === 1 ? .88 : 1), h = R(); B[Math.floor(R() * V)].push([q.matrix.clone(), new THREE.Color(t * (h < .2 ? .86 : 1), t * (h < .2 ? .9 : .985), t * (h < .2 ? .8 : .94))]); };
    for (let j = 0; j < rows; j++) { const head = j % 3 === 2, st = head ? .34 : .575, L = len - j * .075, n = Math.max(1, Math.round(L / st)), y = .07 + j * .143; for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * st + (j % 2 ? .13 : -.1) + (R() - .5) * .05; if (j === rows - 1 && R() < .22) continue; if (head) put(u, 0, y, Math.PI / 2, j); else for (const w of [-.17, .17]) put(u + (w > 0 ? .09 : 0), w + (R() - .5) * .03, y, 0, j); } }
    for (let i = 0; i < 2; i++) put((R() < .5 ? -1 : 1) * (len / 2 + .3 + R() * .25), (R() - .5) * .9, .075, R() * 3, 0); }
  const g = new THREE.Group(); B.forEach((L, k) => { if (!L.length) return; const o = new THREE.InstancedMesh(G[k], m, L.length); L.forEach(([M, c], i) => { o.setMatrixAt(i, M); o.setColorAt(i, c); }); o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); g.add(o); }); return g;
}
