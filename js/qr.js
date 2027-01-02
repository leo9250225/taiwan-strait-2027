// QR 碼（版本 3、容錯 M，最多 42 個英數字）：只給邀請卡片用。回傳 29×29 的 0／1
const N = 29, EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 285; } const mul = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;
export function qr(s) {
  const B = [...new TextEncoder().encode(s)]; if (B.length > 42) throw new Error('太長'); const bits = [], put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push(v >> i & 1); };
  put(4, 4); put(B.length, 8); B.forEach(b => put(b, 8)); put(0, 4); const D = []; for (let i = 0; i < bits.length; i += 8) D.push(parseInt(bits.slice(i, i + 8).join('').padEnd(8, '0'), 2)); for (let i = 0; D.length < 44; i++) D.push(i % 2 ? 17 : 236);
  let G = [1]; for (let i = 0; i < 26; i++) G = [...G, 0].map((c, j) => c ^ (j ? mul(G[j - 1], EXP[i]) : 0)); const R = [...D, ...Array(26).fill(0)]; for (let i = 0; i < 44; i++) { const f = R[i]; if (f) for (let j = 0; j < 27; j++) R[i + j] ^= mul(G[j], f); }
  const M = Array.from({ length: N }, () => Array(N).fill(-1)), set = (r, c, v) => { if (r >= 0 && c >= 0 && r < N && c < N) M[r][c] = +v; };
  for (const [r0, c0] of [[0, 0], [0, N - 7], [N - 7, 0]]) for (let r = -1; r < 8; r++) for (let c = -1; c < 8; c++) { const d = Math.max(Math.abs(r - 3), Math.abs(c - 3)); set(r0 + r, c0 + c, d !== 2 && d < 4); }
  for (let r = -2; r < 3; r++) for (let c = -2; c < 3; c++) set(22 + r, 22 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
  for (let i = 8; i < N - 8; i++) M[6][i] = M[i][6] = +!(i % 2);
  // 格式：容錯 M、遮罩 0
  const F = 0b101010000010010; for (let i = 0; i < 15; i++) { const v = F >> i & 1, a = i < 6 ? i : i < 8 ? i + 1 : N - 15 + i, b = i < 8 ? N - 1 - i : i < 9 ? 7 : 14 - i; M[a][8] = v; M[8][b] = v; } M[N - 8][8] = 1;
  const Q = [...D, ...R.slice(44)].flatMap(b => [7, 6, 5, 4, 3, 2, 1, 0].map(k => b >> k & 1)); let k = 0, up = 1; for (let c = N - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < N; i++) { const r = up ? N - 1 - i : i; for (const q of [c, c - 1]) if (M[r][q] < 0) M[r][q] = (Q[k++] || 0) ^ +!((r + q) % 2); } up = !up; } return M;
}
