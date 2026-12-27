// Road geometry for traffic.js: a pen that draws lanes out of straights, arcs and lane shifts, and paths sampled every half metre with curvature and a speed limit.
const { hypot, sqrt, abs, min, max, floor, PI, sin, cos, atan2, ceil } = Math, DS = .5;

export class Pen {
  constructor(x, z, dx, dz, pts) { this.p = pts || [[x, z]]; this.x = x; this.z = z; this.dx = dx; this.dz = dz; }
  put(x, z) { this.x = x; this.z = z; this.p.push([x, z]); return this; }
  fwd(d) { const { x, z, dx, dz } = this, n = max(1, ceil(d / DS)); for (let i = 1; i <= n; i++) this.put(x + dx * d * i / n, z + dz * d * i / n); return this; }
  // quarter turns and others, side 1 = right
  arc(R, side = 1, a = PI / 2) { const { x, z, dx, dz } = this, rx = -dz * side, rz = dx * side, cx = x + rx * R, cz = z + rz * R, n = max(3, ceil(R * a / DS)); for (let i = 1; i <= n; i++) { const t = a * i / n; this.put(cx - rx * R * cos(t) + dx * R * sin(t), cz - rz * R * cos(t) + dz * R * sin(t)); } this.dx = dx * cos(a) + rx * sin(a); this.dz = dz * cos(a) + rz * sin(a); return this; }
  // change lane: ahead by d, sideways by w (right positive), same heading at the end
  shift(d, w) { const { x, z, dx, dz } = this, rx = -dz, rz = dx, n = max(4, ceil(hypot(d, w) / DS)); for (let i = 1; i <= n; i++) { const t = i / n, e = t * t * t * (t * (t * 6 - 15) + 10); this.put(x + dx * d * t + rx * w * e, z + dz * d * t + rz * w * e); } return this; }
}

export class Path {
  constructor(pts, o = {}) {
    let len = 0; const S = [0]; for (let i = 1; i < pts.length; i++) S.push(len += hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const n = this.n = max(2, floor(len / DS) + 1); this.len = (n - 1) * DS; this.x = new Float32Array(n); this.z = new Float32Array(n); this.k = new Float32Array(n); this.v = new Float32Array(n);
    for (let i = 0, j = 1; i < n; i++) { const s = i * DS; while (j < pts.length - 1 && S[j] < s) j++; const t = (s - S[j - 1]) / (S[j] - S[j - 1] || 1); this.x[i] = pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * t; this.z[i] = pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * t; }
    for (let i = 4; i < n - 4; i++) { const a = atan2(this.z[i] - this.z[i - 4], this.x[i] - this.x[i - 4]), b = atan2(this.z[i + 4] - this.z[i], this.x[i + 4] - this.x[i]); this.k[i] = atan2(sin(b - a), cos(b - a)) / (4 * DS); }
    const lat = o.lat ?? 1.1, dec = o.dec ?? 1; for (let i = 0; i < n; i++) this.v[i] = min(o.limit ? o.limit(this.x[i], this.z[i]) : 11, sqrt(lat / max(1e-4, abs(this.k[i])))); for (let i = n - 2; i >= 0; i--) this.v[i] = min(this.v[i], sqrt(this.v[i + 1] ** 2 + 2 * dec * DS));
  }
  at(s, out) { const f = max(0, min(this.n - 1.001, s / DS)), i = floor(f), t = f - i; out.x = this.x[i] + (this.x[i + 1] - this.x[i]) * t; out.z = this.z[i] + (this.z[i + 1] - this.z[i]) * t; return out; }
  limit(s) { return this.v[max(0, min(this.n - 1, Math.round(s / DS)))]; }
  // distance along the path of the point nearest to x,z (looking from s0 on)
  find(x, z, s0 = 0) { let b = 1e9, s = 0; for (let i = floor(s0 / DS); i < this.n; i++) { const d = (this.x[i] - x) ** 2 + (this.z[i] - z) ** 2; if (d < b) { b = d; s = i * DS; } } return s; }
  // points walked backwards from s for d metres: the start of a reversing move, or of the pull-out after it
  back(s, d) { const o = { x: 0, z: 0 }, out = [], n = ceil(d / DS); for (let i = 0; i <= n; i++) { this.at(s - d * i / n, o); out.push([o.x, o.z]); } return out; }
}
export const penAt = (pts) => { const a = pts[pts.length - 2], b = pts[pts.length - 1], l = hypot(b[0] - a[0], b[1] - a[1]); return new Pen(b[0], b[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, pts); };

// Steer round whatever stands on the road today: test(x, z, yaw) says whether a truck fits there. Returns the moved points and how many metres stay blocked.
export function dodge(pts, from, to, test, reach = 1.5) {
  const path = new Path(pts), out = [], opts = []; for (let o = -reach; o <= reach + .01; o += .15) opts.push(+o.toFixed(2)); const i0 = Math.round(from / DS), i1 = Math.round(to / DS), step = 2, cols = []; let prev = opts.map((o) => (abs(o) < .01 ? 0 : 1e6)), blocked = 0;
  for (let i = i0; i <= i1; i += step) { const a = max(0, i - 2), b = min(path.n - 1, i + 2), dx = path.x[b] - path.x[a], dz = path.z[b] - path.z[a], l = hypot(dx, dz) || 1, rx = -dz / l, rz = dx / l, cost = [], pick = [], hit = opts.map((o) => test(path.x[i] + rx * o, path.z[i] + rz * o, atan2(-dz, dx))); for (let j = 0; j < opts.length; j++) { let m = 1e9, q = 0; for (let h = max(0, j - 2); h <= min(opts.length - 1, j + 2); h++) { const c = prev[h] + abs(h - j) * .5; if (c < m) { m = c; q = h; } } cost.push(m + (hit[j] ? 40 : 0) + abs(opts[j]) * .12); pick.push(q); } cols.push({ i, pick, hit, rx, rz }); prev = cost; }
  let j = opts.findIndex((o) => abs(o) < .01); const off = new Float32Array(path.n); for (let c = cols.length - 1; c >= 0; c--) { const q = cols[c]; if (q.hit[j]) blocked += step * DS; for (let n = 0; n < step && q.i + n < path.n; n++) off[q.i + n] = opts[j]; j = q.pick[j]; }
  for (let pass = 0; pass < 3; pass++) { let p = off[0]; for (let i = 2; i < path.n - 2; i++) { const v = (p + off[i] * 2 + off[i + 1]) / 4; p = off[i]; off[i] = v; } }
  for (let i = 0; i < path.n; i++) { const a = max(0, i - 2), b = min(path.n - 1, i + 2), dx = path.x[b] - path.x[a], dz = path.z[b] - path.z[a], l = hypot(dx, dz) || 1; out.push([path.x[i] - dz / l * off[i], path.z[i] + dx / l * off[i]]); } return { pts: out, blocked };
}
