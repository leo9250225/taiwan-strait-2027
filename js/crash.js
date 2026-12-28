// 撞上建築：正面撞毀，擦撞依撞擊速度扣血並彈開。p 會被推離牆面，傳回傷害與新的航向
export function crash(b, p, yaw, pitch, spd) {
  const c = Math.cos(pitch), v = [-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c], into = -(v[0] * b.nx + v[1] * b.ny + v[2] * b.nz), imp = Math.max(0, into * spd); p.x += b.nx * b.d; p.y += b.ny * b.d; p.z += b.nz * b.d;
  const k = Math.max(0, into) + .14, x = v[0] + b.nx * k, z = v[2] + b.nz * k; return { dmg: imp > 150 ? 999 : 12 + imp * .35, imp, yaw: Math.atan2(-x, -z), pitch: b.ny ? .14 : pitch * .6 };
}
