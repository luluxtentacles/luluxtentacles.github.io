// src/core/shared.ts
import * as THREE from "three";
var G = {
  uTime: { value: 0 },
  uWet: { value: 0 },
  // 0..1 wet ground
  uRain: { value: 0 },
  // 0..1 rain falling
  uNight: { value: 0 },
  // 0..1, windows and lamps glow
  uWind: { value: 0.35 },
  // 0..1.5
  uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.3).normalize() }
};
var clamp = (v, a, b) => v < a ? a : v > b ? b : v;
var lerp = (a, b, t) => a + (b - a) * t;

// src/actors/fleet/mesh.ts
import * as THREE2 from "three";
var ID = { none: 0, head: 1, drl: 2, tail: 3, brake: 4, left: 5, right: 6, sign: 8, siren: 9, siren2: 10, led: 11, glass: 20, busGlass: 21, plate: 22, plate2: 23, variant: 24 };
var mat = (c, r = 0.6, m = 0, id = 0, paint = 0) => ({ c, r, m, id, paint });
var M = {
  paint: mat(16777215, 0.2, 0, 0, 1),
  paint2: mat(16777215, 0.34, 0, 0, 2),
  gap: mat(2829099, 0.9, 0, 0, 1),
  gloss: mat(789775, 0.18),
  trim: mat(2105893, 0.72),
  rubber: mat(1710876, 0.9),
  dark: mat(394759, 1),
  chrome: mat(13948890, 0.16, 1),
  alloy: mat(11843773, 0.32, 0.85),
  steel: mat(9146259, 0.5, 0.7),
  white: mat(15526628, 0.5),
  glass: mat(1053978, 0.05, 0, ID.glass),
  busGlass: mat(1053978, 0.05, 0, ID.busGlass)
};
var Part = class {
  constructor(sym = false, crease = 38) {
    this.sym = sym;
    this.crease = crease;
  }
  p = [];
  t = [];
  m = [];
  tri(a, b, c, m, ua = 0, va = 0, ub = 0, vb = 0, uc = 0, vc = 0) {
    const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2];
    const nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2;
    if (nx * nx + ny * ny + nz * nz < 1e-12) return;
    this.p.push(...a, ...b, ...c);
    this.t.push(ua, va, ub, vb, uc, vc);
    this.m.push(m);
    if (!this.sym) return;
    this.p.push(-a[0], a[1], a[2], -c[0], c[1], c[2], -b[0], b[1], b[2]);
    this.t.push(ua, va, uc, vc, ub, vb);
    this.m.push(m.id === ID.left ? { ...m, id: ID.right } : m.id === ID.siren ? { ...m, id: ID.siren2 } : m);
  }
  /** Corners anticlockwise seen from outside: bottom-left, bottom-right, top-right, top-left. */
  quad(a, b, c, d, m, r) {
    const [u0, v0, u1, v1] = r ?? [0, 0, 0, 0];
    if (dist2(a, c) <= dist2(b, d)) {
      this.tri(a, b, c, m, u0, v1, u1, v1, u1, v0);
      this.tri(a, c, d, m, u0, v1, u1, v0, u0, v0);
    } else {
      this.tri(a, b, d, m, u0, v1, u1, v1, u0, v0);
      this.tri(b, c, d, m, u1, v1, u1, v0, u0, v0);
    }
  }
  /** Box with chamfered edges. faces: override the material of +x -x +y -y +z -z (null = leave out). */
  box(x0, x1, y0, y1, z0, z1, b, m, faces = []) {
    const lo = [x0, y0, z0], hi = [x1, y1, z1];
    const at = (s, ax) => [0, 1, 2].map((i) => s[i] > 0 ? hi[i] - (i === ax ? 0 : b) : lo[i] + (i === ax ? 0 : b));
    for (let ax = 0; ax < 3; ax++) for (const s of [1, -1]) {
      const f = faces[ax * 2 + (s > 0 ? 0 : 1)];
      if (f === null) continue;
      const u = (ax + 1) % 3, v = (ax + 2) % 3, q = (a, c) => {
        const k = [0, 0, 0];
        k[ax] = s;
        k[u] = a * s;
        k[v] = c;
        return at(k, ax);
      };
      this.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), f ?? m);
    }
    if (!b) return;
    for (let ax = 0; ax < 3; ax++) {
      const u = (ax + 1) % 3, v = (ax + 2) % 3;
      for (const [su, sv] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
        const k = (e2, face2) => {
          const s = [0, 0, 0];
          s[ax] = e2;
          s[u] = su;
          s[v] = sv;
          return at(s, face2);
        };
        const a = k(-1, u), c = k(1, u), d = k(1, v), e = k(-1, v);
        if (su * sv > 0) this.quad(a, e, d, c, m);
        else this.quad(a, c, d, e, m);
      }
    }
    for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) {
      const s = [sx, sy, sz], a = at(s, 0), c = at(s, 1), d = at(s, 2);
      if (sx * sy * sz > 0) this.tri(a, c, d, m);
      else this.tri(a, d, c, m);
    }
  }
  /** Tube through points with a radius at each; closed ends. */
  tube(pts, r, sides, m) {
    const rad = (i) => typeof r === "number" ? r : r[i], rings = [];
    const up = new THREE2.Vector3(), d = new THREE2.Vector3(), s = new THREE2.Vector3();
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (i === 0) up.set(0, 1, 0).addScaledVector(d, -d.y).lengthSq() < 0.05 ? up.set(0, 0, 1) : 0;
      s.crossVectors(up, d).normalize();
      up.crossVectors(d, s);
      rings.push(Array.from({ length: sides }, (_, k) => {
        const t = k / sides * Math.PI * 2, c = Math.cos(t) * rad(i), e = Math.sin(t) * rad(i);
        return [p[0] + s.x * c + up.x * e, p[1] + s.y * c + up.y * e, p[2] + s.z * c + up.z * e];
      }));
    });
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < sides; k++) {
      const n = (k + 1) % sides;
      this.quad(rings[i][k], rings[i][n], rings[i + 1][n], rings[i + 1][k], m);
    }
    const last = rings.length - 1;
    for (let k = 0; k < sides; k++) {
      const n = (k + 1) % sides;
      this.tri(pts[0], rings[0][n], rings[0][k], m);
      this.tri(pts[last], rings[last][k], rings[last][n], m);
    }
  }
  ball(c, r, seg, rings, m, tilt = 0) {
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    const at = (i, j) => {
      const a = i / seg * Math.PI * 2, b = j / rings * Math.PI, y = -Math.cos(b) * r[1], z = Math.sin(b) * Math.cos(a) * r[2];
      return [c[0] + Math.sin(b) * Math.sin(a) * r[0], c[1] + y * ct - z * st, c[2] + y * st + z * ct];
    };
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const q = typeof m === "function" ? m((j + 0.5) / rings, (i + 0.5) / seg) : m;
      if (q) this.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), q);
    }
  }
  /** Turned shape round an X axis through (cy, cz). prof = [radius, x, material of the band to the next point]. s = side the face looks to. */
  turnX(cx, cy, cz, prof, seg, s) {
    const at = (i, k) => {
      const a = i / seg * Math.PI * 2;
      return [cx + prof[k][1] * s, cy + Math.cos(a) * prof[k][0], cz + Math.sin(a) * prof[k][0]];
    };
    for (let k = 0; k + 1 < prof.length; k++) {
      const m = prof[k][2];
      if (!m) continue;
      for (let i = 0; i < seg; i++) {
        if (s < 0) this.quad(at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), m);
        else this.quad(at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), at(i, k), m);
      }
    }
  }
};
var dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
function crv(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0]), n = p.length;
  const s = p.map((_, i) => i === 0 || i === n - 1 ? (p[Math.min(n - 1, i + 1)][1] - p[Math.max(0, i - 1)][1]) / (p[Math.min(n - 1, i + 1)][0] - p[Math.max(0, i - 1)][0] || 1) : (p[i + 1][1] - p[i - 1][1]) / (p[i + 1][0] - p[i - 1][0]));
  return (z) => {
    if (z <= p[0][0]) return p[0][1];
    if (z >= p[n - 1][0]) return p[n - 1][1];
    let i = 0;
    while (z > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0], t = (z - p[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return p[i][1] * (2 * t3 - 3 * t2 + 1) + s[i] * h * (t3 - 2 * t2 + t) + p[i + 1][1] * (3 * t2 - 2 * t3) + s[i + 1] * h * (t3 - t2);
  };
}
function shell(cols, levs, o = {}) {
  const taper = o.taper ?? (() => 1);
  const P = cols.map((c) => levs.map((l, li) => {
    const Y = (z2) => typeof l.y === "number" ? l.y : l.y(z2);
    if (c[0] === "S") {
      const z2 = lerp(c[1], c[2] ?? c[1], l.t ?? 0);
      let x2 = l.hw * taper(z2), y = Y(z2);
      for (const a of o.arches ?? []) {
        const d = Math.abs(z2 - a.z) / a.r;
        if (d > 1.0001) continue;
        const e = a.sill + (a.top - a.sill) * Math.pow(Math.max(0, 1 - d ** 2.3), 1 / 2.3), k = e + li * (o.step ?? 0.016);
        if (y < k) {
          y = k;
          if (li < 2) x2 += o.lip ?? 0;
        }
      }
      return [x2, y, z2];
    }
    const front = c[0] === "F" || c[0] === "C", s = front ? 1 : -1, end = front ? l.zf : -l.zr, bow = (front ? l.bow : l.rbow) ?? 0;
    const hw0 = l.hw || 1e-6, rx = Math.min((front ? l.rx : l.rrx) ?? 0, hw0), rz = (front ? l.rz : l.rrz) ?? 0;
    const hw = hw0 * taper(s * (end - bow - rz)), xc = hw - rx, zs = end - bow * (xc / hw) ** 2 - rz;
    let x, z;
    if (c[0] === "F" || c[0] === "R") {
      x = c[1] * xc;
      z = end - bow * (x / hw) ** 2;
    } else {
      const a = c[1] * Math.PI / 2;
      x = xc + rx * Math.sin(a);
      z = zs + rz * Math.cos(a);
    }
    z *= s;
    return [x, Y(z), z];
  }));
  return { P, cols, levs };
}
function skin(part, s, m) {
  for (let c = 0; c + 1 < s.P.length; c++) for (let l = 0; l + 1 < s.levs.length; l++) {
    const a = s.P[c][l], b = s.P[c + 1][l], d = s.P[c + 1][l + 1], e = s.P[c][l + 1], q = m(c, l, (a[2] + b[2]) / 2, Math.min(a[2], b[2], d[2], e[2]));
    if (q) part.quad(a, b, d, e, q);
  }
}
function hem(part, s, depth, m) {
  for (let c = 0; c + 1 < s.P.length; c++) {
    const a = s.P[c][0], b = s.P[c + 1][0], i = (p) => {
      const k = Math.max(0, p[0] - depth);
      return [k, p[1], s.cols[c][0] === "S" ? p[2] : p[2] * 0.93];
    };
    part.quad(b, a, i(a), i(b), m);
  }
}
var colZ = (s, z) => {
  let best = 0;
  for (let c = 0; c + 1 < s.cols.length; c++) {
    const a = s.P[c][2][2], b = s.P[c + 1][2][2];
    if (s.cols[c][0] === "S" && s.cols[c + 1][0] === "S" && a >= z && b <= z) return c + (a - z) / (a - b || 1);
    if (a >= z) best = c;
  }
  return best;
};
var lv = (s, c, l, k) => {
  const i = Math.min(s.P.length - 2, Math.max(0, Math.floor(c)));
  return lerp(s.P[i][l][k], s.P[i + 1][l][k], c - i);
};
var cell = (s, c, y) => {
  let l = 0;
  while (l < s.levs.length - 2 && lv(s, c, l + 1, 1) < y) l++;
  return l;
};
function onShell(s, c, y, off) {
  const l = cell(s, c, y), a = [lv(s, c, l, 0), lv(s, c, l, 1), lv(s, c, l, 2)], b = [lv(s, c, l + 1, 0), lv(s, c, l + 1, 1), lv(s, c, l + 1, 2)], k = Math.min(1.5, Math.max(-0.5, (y - a[1]) / (b[1] - a[1] || 1)));
  const f = Math.min(s.P.length - 1.001, Math.max(1e-3, c)), e = [lv(s, f + 5e-4, l, 0) - lv(s, f - 5e-4, l, 0), lv(s, f + 5e-4, l, 1) - lv(s, f - 5e-4, l, 1), lv(s, f + 5e-4, l, 2) - lv(s, f - 5e-4, l, 2)], v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const n = [e[1] * v[2] - e[2] * v[1], e[2] * v[0] - e[0] * v[2], e[0] * v[1] - e[1] * v[0]], q = off / (Math.hypot(n[0], n[1], n[2]) || 1);
  return [lerp(a[0], b[0], k) + n[0] * q, lerp(a[1], b[1], k) + n[1] * q, lerp(a[2], b[2], k) + n[2] * q];
}
function patch(part, s, c0, c1, y, m, o = {}) {
  const off = o.off ?? 6e-3, side = o.side ?? 0, r = o.r, was = part.sym, cs = [c0];
  for (let c = Math.floor(c0) + 1; c < c1 - 0.02; c++) if (c > c0 + 0.02) cs.push(c);
  cs.push(c1);
  if (o.n) for (let i = 1; i < o.n; i++) {
    const c = lerp(c0, c1, i / o.n);
    if (cs.every((q) => Math.abs(q - c) > 0.1)) cs.push(c);
  }
  cs.sort((p, q) => p - q);
  let l0 = 99, l1 = 0;
  const U = cs.map((c) => (c - c0) / (c1 - c0)), Y = U.map((u) => y(u));
  cs.forEach((c, i) => {
    l0 = Math.min(l0, cell(s, c, Y[i][0]) + 1);
    l1 = Math.max(l1, cell(s, c, Y[i][1]));
  });
  const run = [0];
  for (let i = 1; i < cs.length; i++) {
    const [a, b] = [onShell(s, cs[i - 1], (Y[i - 1][0] + Y[i - 1][1]) / 2, 0), onShell(s, cs[i], (Y[i][0] + Y[i][1]) / 2, 0)];
    run.push(run[i - 1] + Math.sqrt(dist2(a, b)));
  }
  part.sym = side === 0;
  const g = cs.map((c, i) => {
    const [a, b] = Y[i], v = [a];
    for (let l = l0; l <= l1; l++) v.push(Math.min(b, Math.max(v[v.length - 1], lv(s, c, l, 1))));
    v.push(b);
    return v.map((h) => {
      const p = onShell(s, c, h, off);
      if (side < 0) p[0] = -p[0];
      const k = run[i] / run[run.length - 1];
      return { p, u: r ? lerp(r[0], r[2], side < 0 ? 1 - k : k) : 0, v: r ? lerp(r[3], r[1], (h - a) / (b - a || 1)) : 0 };
    });
  });
  const T = (a, b, c) => side < 0 ? part.tri(a.p, c.p, b.p, m, a.u, a.v, c.u, c.v, b.u, b.v) : part.tri(a.p, b.p, c.p, m, a.u, a.v, b.u, b.v, c.u, c.v);
  for (let i = 0; i + 1 < g.length; i++) for (let j = 0; j + 1 < g[i].length; j++) {
    const a = g[i][j], b = g[i + 1][j], c = g[i + 1][j + 1], d = g[i][j + 1];
    if (dist2(a.p, c.p) <= dist2(b.p, d.p)) {
      T(a, b, c);
      T(a, c, d);
    } else {
      T(a, b, d);
      T(b, c, d);
    }
  }
  part.sym = was;
}
function line(part, s, pts, w, m, off = 5e-3) {
  const at = (z, y) => onShell(s, colZ(s, z), y, off), where = (z, y) => {
    const c = colZ(s, z);
    return Math.floor(c) * 100 + cell(s, c, y);
  };
  for (let i = 0; i + 1 < pts.length; i++) {
    const [z0, y0] = pts[i], [z1, y1] = pts[i + 1], L = Math.hypot(z1 - z0, y1 - y0) || 1, nz = -(y1 - y0) / L * w / 2, ny = (z1 - z0) / L * w / 2, ts = [0], N = Math.ceil(L / 0.012);
    for (let k = 1, last = where(z0, y0); k <= N; k++) {
      const q = where(lerp(z0, z1, k / N), lerp(y0, y1, k / N));
      if (q !== last) {
        ts.push((k - 0.5) / N);
        last = q;
      }
    }
    ts.push(1);
    for (let k = 0; k + 1 < ts.length; k++) {
      const [za, ya, zb, yb] = [lerp(z0, z1, ts[k]), lerp(y0, y1, ts[k]), lerp(z0, z1, ts[k + 1]), lerp(y0, y1, ts[k + 1])], a = at(za - nz, ya - ny), b = at(zb - nz, yb - ny), c = at(zb + nz, yb + ny), d = at(za + nz, ya + ny);
      if ((b[1] - a[1]) * (d[2] - a[2]) > (b[2] - a[2]) * (d[1] - a[1])) part.quad(a, b, c, d, m);
      else part.quad(b, a, d, c, m);
    }
  }
}
var Model = class {
  constructor(shade = () => 1) {
    this.shade = shade;
  }
  pos = [];
  nor = [];
  uv = [];
  col = [];
  mt = [];
  piv = [];
  idx = [];
  add(part, piv = [0, 0, 0, 0]) {
    const { p, t, m } = part, nT = m.length, cos = Math.cos(part.crease * Math.PI / 180), F = new Float32Array(nT * 3), A = new Float32Array(nT);
    for (let i = 0; i < nT; i++) {
      const o = i * 9, x1 = p[o + 3] - p[o], y1 = p[o + 4] - p[o + 1], z1 = p[o + 5] - p[o + 2], x2 = p[o + 6] - p[o], y2 = p[o + 7] - p[o + 1], z2 = p[o + 8] - p[o + 2];
      const x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2, l = Math.hypot(x, y, z) || 1;
      F[i * 3] = x / l;
      F[i * 3 + 1] = y / l;
      F[i * 3 + 2] = z / l;
      A[i] = Math.sqrt(l);
    }
    const near = /* @__PURE__ */ new Map(), key = (o) => Math.round(p[o] * 2e3 + 4e4) * 64e8 + Math.round(p[o + 1] * 2e3 + 2e3) * 8e4 + Math.round(p[o + 2] * 2e3 + 4e4);
    const keys = [];
    for (let i = 0; i < nT * 3; i++) {
      const k = key(i * 3);
      keys.push(k);
      const q = near.get(k);
      if (q) q.push(i / 3 | 0);
      else near.set(k, [i / 3 | 0]);
    }
    const seen = /* @__PURE__ */ new Map();
    for (let i = 0; i < nT * 3; i++) {
      const f = i / 3 | 0, fx = F[f * 3], fy = F[f * 3 + 1], fz = F[f * 3 + 2];
      let x = 0, y = 0, z = 0;
      for (const g of near.get(keys[i])) {
        const gx = F[g * 3], gy = F[g * 3 + 1], gz = F[g * 3 + 2];
        if (gx * fx + gy * fy + gz * fz >= cos) {
          x += gx * A[g];
          y += gy * A[g];
          z += gz * A[g];
        }
      }
      const l = Math.hypot(x, y, z) || 1;
      x /= l;
      y /= l;
      z /= l;
      const q = m[f], tu = t[i * 2], tv = t[i * 2 + 1], id = q.c * 64 + q.id + q.paint * 0.25 + q.r * 0.1 + q.m * 0.01;
      let list = seen.get(keys[i]), hit = -1;
      if (!list) seen.set(keys[i], list = []);
      for (const v of list) if (Math.abs(this.nor[v * 4] / 32767 - x) + Math.abs(this.nor[v * 4 + 1] / 32767 - y) + Math.abs(this.nor[v * 4 + 2] / 32767 - z) < 0.01 && this.tag[v] === id && Math.abs(this.uv[v * 2] / 65535 - tu) + Math.abs(this.uv[v * 2 + 1] / 65535 - tv) < 1e-4) {
        hit = v;
        break;
      }
      if (hit < 0) {
        hit = this.pos.length / 3;
        list.push(hit);
        this.tag.push(id);
        const P = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
        this.pos.push(...P);
        this.nor.push(x * 32767, y * 32767, z * 32767, 0);
        this.uv.push(tu * 65535, tv * 65535);
        this.col.push(q.c >> 16, q.c >> 8 & 255, q.c & 255, q.paint === 1 ? 255 : q.paint === 2 ? 128 : 0);
        this.mt.push(q.r * 255, q.m * 255, q.id, this.shade(P, [x, y, z]) * 255);
        this.piv.push(...piv);
      }
      this.idx.push(hit);
    }
    return this;
  }
  tag = [];
  build() {
    const g = new THREE2.BufferGeometry();
    g.setAttribute("position", new THREE2.BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute("normal", new THREE2.BufferAttribute(new Int16Array(this.nor), 4, true));
    g.setAttribute("aUv", new THREE2.BufferAttribute(new Uint16Array(this.uv), 2, true));
    g.setAttribute("aCol", new THREE2.BufferAttribute(new Uint8Array(this.col), 4, true));
    g.setAttribute("aMat", new THREE2.BufferAttribute(new Uint8Array(this.mt), 4));
    g.setAttribute("aPiv", new THREE2.BufferAttribute(new Float32Array(this.piv), 4));
    g.setIndex(new THREE2.BufferAttribute(new Uint32Array(this.idx), 1));
    return g;
  }
};

// src/actors/fleet/bits.ts
function face(p, c, w, h, dir, m, r, lean = 0) {
  const x = w / 2 * dir, y = h / 2, z = -lean * dir;
  p.quad([c[0] - x, c[1] - y, c[2]], [c[0] + x, c[1] - y, c[2]], [c[0] + x, c[1] + y, c[2] + z], [c[0] - x, c[1] + y, c[2] + z], m, r);
}
function discFace(p, c, r, dir, m, seg, uv) {
  for (let i = 0; i < seg; i++) {
    const q = (k) => {
      const a2 = k / seg * Math.PI * 2, s = Math.sin(a2), e = Math.cos(a2);
      return [[c[0] + s * r * dir, c[1] + e * r, c[2]], uv ? (uv[0] + uv[2]) / 2 + s * (uv[2] - uv[0]) / 2 : 0, uv ? (uv[1] + uv[3]) / 2 - e * (uv[3] - uv[1]) / 2 : 0];
    };
    const a = q(i), b = q(i + 1);
    p.tri(c, b[0], a[0], m, uv ? (uv[0] + uv[2]) / 2 : 0, uv ? (uv[1] + uv[3]) / 2 : 0, b[1], b[2], a[1], a[2]);
  }
}
var PLATE = mat(16777215, 0.45, 0, ID.plate);
var PLATE2 = mat(16777215, 0.45, 0, ID.plate2);
function plate(p, z, y, dir, hi, o = {}) {
  const was = p.sym, x = o.x ?? 0;
  p.sym = false;
  const [w, h] = o.two ? [0.23, 0.17] : [0.52, 0.112];
  if (hi) face(p, [x, y, z - dir * 3e-3], w + 0.022, h + 0.022, dir, M.gloss, void 0, o.lean);
  face(p, [x, y, z + dir * 3e-3], w, h, dir, o.two ? PLATE2 : PLATE, [0, 0, 1, 1], o.lean);
  p.sym = was;
}
var RIM = mat(2763823, 0.6, 0.4);
function wheel(model, x, z, R, W, s, o) {
  const p = new Part(false, 42), h = W / 2, y = R, st = o.style ?? "ten", piv = [x, R, z, o.steer ? 2 : 1], A = o.colour ?? M.alloy;
  const truck = st === "truck", seg = o.hi ? 20 : 8, ri = R * (truck ? 0.6 : st === "moto" ? 0.76 : 0.69);
  if (!o.hi) {
    p.turnX(x, y, z, [[R * 0.97, -h, M.rubber], [R, h * 0.8, M.rubber], [ri, h, truck ? M.steel : A], [1e-3, h * 0.7]], seg, s);
    if (o.dual || st === "moto") p.turnX(x, y, z, [[R * 0.97, h, M.rubber], [1e-3, h]], seg, -s);
    model.add(p, piv);
    return;
  }
  p.turnX(x, y, z, [[R * 0.95, -h, M.rubber], [R, -h * 0.7, M.rubber], [R, h * 0.7, M.rubber], [R * 0.955, h * 0.96, M.rubber], [ri * 1.03, h, A], [ri * 0.96, h * 0.9, truck ? A : RIM], [ri * 0.93, truck ? h * 0.2 : h * 0.1, truck ? A : M.dark], [R * 0.2, truck ? h * (o.dual ? -0.5 : 0.35) : h * 0.05]], seg, s);
  if (truck) {
    const xx = x + s * h * (o.dual ? -0.45 : 0.4);
    for (let i = 0; i < seg; i++) {
      const q = (k2) => {
        const a2 = k2 / seg * Math.PI * 2;
        return [xx, y + Math.cos(a2) * ri * 0.92, z + Math.sin(a2) * ri * 0.92];
      }, a = q(i), b = q(i + 1), r = o.hub, cu = (r[0] + r[2]) / 2, cv = (r[1] + r[3]) / 2, k = (r[2] - r[0]) / 2 / ri / 0.92, U = (v) => cu + (v[2] - z) * k, V = (v) => cv - (v[1] - y) * k, c = [xx, y, z];
      if (s > 0) p.tri(c, a, b, mat(16777215, 0.45, 0.5), cu, cv, U(a), V(a), U(b), V(b));
      else p.tri(c, b, a, mat(16777215, 0.45, 0.5), cu, cv, U(b), V(b), U(a), V(a));
    }
    p.turnX(x, y, z, [[R * 0.2, h * (o.dual ? -0.4 : 0.35), M.steel], [R * 0.17, h * (o.dual ? 0.3 : 0.75), M.steel], [1e-3, h * (o.dual ? 0.36 : 0.82)]], 10, s);
  } else {
    const n = st === "moto" ? 6 : st === "five" ? 5 : 10, wo = st === "five" ? 0.075 : 0.036, wi = st === "five" ? 0.06 : 0.026, x0 = x + s * h * (st === "moto" ? 0.3 : 0.62), x1 = x + s * h * (st === "moto" ? 0.4 : 0.8);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + (st === "ten" ? i % 2 ? -0.09 : 0.09 : 0), c = Math.cos(a), e = Math.sin(a), at = (r, w, xx) => [xx, y + c * r - e * w, z + e * r + c * w];
      const r0 = R * 0.12, r1 = ri * 0.965, q = (l, m, n2, k) => s < 0 ? p.quad(l, m, n2, k, A) : p.quad(k, n2, m, l, A);
      q(at(r0, -wi, x0), at(r0, wi, x0), at(r1, wo, x1), at(r1, -wo, x1));
      const d = s * h * 0.35;
      q(at(r0, wi, x0), at(r0, wi, x0 - d), at(r1, wo, x1 - d), at(r1, wo, x1));
      q(at(r0, -wi, x0 - d), at(r0, -wi, x0), at(r1, -wo, x1), at(r1, -wo, x1 - d));
    }
    p.turnX(x, y, z, [[R * 0.19, h * 0.5, A], [R * 0.17, h * 0.72, A], [1e-3, h * 0.8]], 8, s);
  }
  if (o.dual || st === "moto") p.turnX(x, y, z, [[ri, h, M.steel], [ri * 0.9, h * 0.4, M.dark], [1e-3, h * 0.4]], seg, -s);
  model.add(p, piv);
}

// src/actors/fleet/cars.ts
var TONE = { chromeTrim: mat(12896459, 0.25, 0.9) };
var F_HI = [["F", 0], ["F", 0.24], ["F", 0.48], ["F", 0.74], ["F", 1], ["C", 0.25], ["C", 0.5], ["C", 0.75], ["C", 1]];
var F_LO = [["F", 0], ["F", 1], ["C", 0.5], ["C", 1]];
var flip = (c) => [...c].reverse().map(([k, v]) => [k === "F" ? "R" : "Q", v]);
var ARC_HI = [1, 0.98, 0.89, 0.72, 0.48, 0.17, -0.17, -0.48, -0.72, -0.89, -0.98, -1];
var ARC_LO = [1, 0.82, 0, -0.82, -1];
function colQ(s, q, end) {
  const n = s.cols.length, v = (i2) => {
    const c = s.cols[end > 0 ? i2 : n - 1 - i2];
    return c[0] === "S" ? 9 : c[0] === "F" || c[0] === "R" ? c[1] : 1 + c[1];
  };
  let i = 0;
  while (i < n - 2 && v(i + 1) < q) i++;
  const f = i + clamp((q - v(i)) / (v(i + 1) - v(i)), 0, 1);
  return end > 0 ? f : n - 1 - f;
}
function pq(part, s, end, q0, q1, y, m, o = {}) {
  const a = colQ(s, q0, end), b = colQ(s, q1, end);
  if (end > 0) patch(part, s, a, b, y, m, o);
  else patch(part, s, b, a, (u) => y(1 - u), m, { ...o, r: o.r && [o.r[2], o.r[1], o.r[0], o.r[3]] });
}
var carShade = (p, n) => clamp(0.42 + p[1] * 1.15, 0, 1) * (n[1] < -0.35 ? 0.55 : 1);
function buildCar(sp, a, hi, extra) {
  const model = new Model(carShade), F = sp.L / 2, hw = sp.W / 2, sh = crv(sp.belt), s0 = sp.sill, zA = sp.axle, zB = sp.axle - sp.wb, Ra = sp.R + 0.06;
  const front = hi ? F_HI : F_LO, arc = hi ? ARC_HI : ARC_LO;
  const low = crv([[F, s0 + 0.01], [zA + Ra, s0], [zB - Ra, s0 + 0.01], [-F, s0 + 0.07]]), waist = (z) => sh(z) - lerp(0.075, 0.17, clamp((F - z) / 0.9, 0, 1)), k = sp.rake, nb = sp.notch ? 1 : 0.4;
  const row = (y, dw, f, r, t = {}) => ({ y, hw: hw - dw, zf: F - f, zr: r - F, rx: 0.36, rz: 0.4, rrx: 0.3, rrz: 0.3, bow: 0.11, rbow: 0.06, ...t });
  const all = [
    { ...row(low, 0.055, 0.15, 0.12), lo: true },
    row((z) => low(z) + 0.075, 0.014, 0.035, 0.035),
    { ...row((z) => low(z) + 0.24, 2e-3, 0, 0), lo: true },
    row((z) => Math.min(s0 + 0.41, waist(z) - 0.03), 0.017, 0.014, 0.012),
    row((z) => waist(z) - 0.012, 1e-3, 0.045 * k, 0.012, { rx: 0.38 }),
    { ...row(waist, 3e-3, 0.055 * k, 0.018, { rx: 0.38 }), lo: true },
    { ...row(sh, 0.026, 0.15 * k, 0.05, { rx: 0.4, rz: 0.42 }), lo: true },
    row((z) => sh(z) + 0.026, 0.066, 0.22 * k, 0.1 * nb + 0.03, { rx: 0.4, rz: 0.42 }),
    row((z) => sh(z) + 0.052, hw * 0.42, 0.3 * k, 0.17 * nb + 0.03, { rx: 0.2, rz: 0.2, rrx: 0.2, rrz: 0.2, bow: 0.05 }),
    { ...row((z) => sh(z) + 0.064, hw, 0.32 * k, 0.18 * nb + 0.03, { rx: 0, rz: 0, rrx: 0, rrz: 0, bow: 0, rbow: 0 }), lo: true }
  ];
  const foot = sp.side[0][0] - 0.05, mid = hi ? [0, 0.33, 0.66] : [0], at = (t) => lerp(foot, zB + Ra, t);
  const cols = [...front, ...arc.map((d) => ["S", zA + d * Ra]), ...mid.map((t) => ["S", at(t)]), ...arc.map((d) => ["S", zB + d * Ra]), ...flip(front)];
  const arch = (z) => ({ z, r: Ra, top: sp.R * 2 + 0.05, sill: s0 });
  const body = shell(cols, hi ? all : all.filter((l) => l.lo), { taper: (z) => 1 - 0.035 * clamp((Math.abs(z) - 0.5) / (F - 0.5), 0, 1) ** 2, arches: [arch(zA), arch(zB)], lip: 9e-3, step: sp.clad ? 0.026 : 0.016 });
  const nL = body.levs.length, inner = nL - (hi ? 3 : 2), clad = sp.clad ? M.trim : null, shut = sp.rbase + 0.12;
  const P = new Part(true, 34);
  skin(P, body, (_c, l, z, back) => l >= inner && z < foot && back > shut ? null : l === 0 && (hi || clad) ? M.trim : clad && l <= 2 && hi ? Math.abs(z - zA) < Ra + 0.01 || Math.abs(z - zB) < Ra + 0.01 ? clad : l === 1 ? clad : M.paint : M.paint);
  hem(P, body, 0.28, M.dark);
  model.add(P);
  const railY = sp.H - 0.075, roof = (z) => sp.H - 0.055 * ((z - sp.roofZ) / 1.1) ** 2, wb = 0.17, gy = (t, up = 0) => (z) => lerp(sh(z) + 0.012, Math.min(railY, roof(z) - 0.06), t) + up;
  const g = (y, w, t, zf2, zr, bow = wb) => ({ y, hw: w, zf: zf2, zr, t, bow, rbow: bow * 0.75 });
  const span = (t, bulge = 0) => [lerp(sp.hwB, sp.hwR, t) + bulge, lerp(sp.cowl, sp.hdr, t), lerp(sp.rbase, sp.rhdr, t)];
  const ring = (t, lo, bulge = 0) => {
    const [w, f, r] = span(t, bulge);
    return { ...g(gy(t), w, t, f + bulge, r - bulge), lo };
  };
  const gl = [
    ring(0, true),
    ring(0.07, false),
    ring(0.5, false, 0.022),
    ring(0.93, true, 4e-3),
    ring(1, false),
    { ...g((z) => roof(z) - 0.022, sp.hwR - 0.08, 1, sp.hdr - 0.1, sp.rhdr + 0.09, 0.1), lo: true },
    g((z) => roof(z) - 4e-3, sp.hwR * 0.5, 1, sp.hdr - 0.2, sp.rhdr + 0.17, 0.05),
    { ...g(roof, 0, 1, sp.hdr - 0.24, sp.rhdr + 0.2, 0), lo: true }
  ];
  const ghCols = [...(hi ? [0, 0.32, 0.64, 0.94] : [0, 0.94]).map((f) => ["F", f]), ...sp.side.map(([b, t]) => ["S", b, t]), ...(hi ? [0.93, 0.6, 0.3, 0] : [0.93, 0]).map((f) => ["R", f])];
  const gh = shell(ghCols, hi ? gl : gl.filter((l) => l.lo)), nF = hi ? 4 : 2, nS = sp.side.length, trimTop = sp.chrome ? TONE.chromeTrim : M.gloss;
  const tag = (c) => c < nF - 1 ? "w" : c === nF - 1 ? "A" : c < nF + nS ? sp.side[c - nF][2] : "r";
  const G2 = new Part(true, 34);
  skin(G2, gh, (c, l) => {
    const t = tag(c), glassRow = hi ? l === 1 || l === 2 : l === 0;
    if (l >= (hi ? 4 : 1)) return M.paint;
    if (t === "A" || t === "C") return M.paint;
    if (t === "B") return M.gloss;
    return glassRow ? M.glass : hi && l === 0 && t !== "w" && t !== "r" ? trimTop : M.gloss;
  });
  model.add(G2);
  const D = new Part(true, 30), R = a.r, tex = (id) => mat(16777215, 0.12, 0, id);
  const slope = (y0, y1, h02, h12) => (u) => [lerp(y0, y1, u), lerp(h02, h12, u)];
  const [hc, h0, h1, ...hy] = sp.head, [tc, t0, t1, ...ty] = sp.tail;
  if (hi) {
    pq(D, body, 1, h0 - 0.03, h1 + 0.03, (u) => {
      const [l, t] = slope(hy[0], hy[1], hy[2], hy[3])(u);
      return [l - 0.011, t + 0.011];
    }, M.gloss, { off: 4e-3 });
  }
  pq(D, body, 1, h0, h1, slope(hy[0], hy[1], hy[2], hy[3]), tex(ID.head), { off: 9e-3, r: R[hc] });
  pq(D, body, -1, t0, t1, slope(ty[0], ty[1], ty[2], ty[3]), tex(ID.tail), { off: 9e-3, r: R[tc] });
  pq(D, body, 1, 0, sp.grille[1], () => [sp.grille[2], sp.grille[3]], mat(16777215, 0.4, 0.2), { off: 7e-3, r: R[sp.grille[0]] });
  pq(D, body, 1, 0, sp.intake[0], (u) => [sp.intake[1], sp.intake[2] - 0.03 * u * u], mat(16777215, 0.8), { off: 7e-3, r: R.mesh });
  const zf = body.P[0][hi ? 2 : 1][2];
  plate(D, onShell(body, 0, sp.plateF, 0)[2] + 0.012, sp.plateF, 1, hi);
  if (hi) {
    const gap = (pts) => line(D, body, pts, 9e-3, M.gap, 35e-4), [d0, d1, d2] = sp.doors, top = (z) => sh(z) + 8e-3, rock = s0 + 0.095;
    pq(D, body, 1, 0, h0, (u) => {
      const y = Math.max(sp.grille[3], hy[2]) + 0.014 + u * 4e-3;
      return [y, y + 9e-3];
    }, M.gap, { off: 5e-3 });
    const curve = (z0, y0, z1, y1) => [0, 0.35, 0.7, 1].map((t) => [lerp(z0, z1, t) + Math.sin(t * Math.PI) * 0.05, lerp(y0, y1, t)]);
    gap([[d0 - 0.03, rock], [d0, s0 + 0.35], [d0, waist(d0)], [d0, top(d0)]]);
    gap([[d1, rock], [d1, s0 + 0.35], [d1, waist(d1)], [d1, top(d1)]]);
    const ez = zB + Ra * 0.94, ey = sp.R * 1.7;
    gap([...curve(Math.max(ez + 0.02, d2 + 0.1), rock, d2, Math.max(ey, waist(d2) - 0.08)), [d2, top(d2)]]);
    for (const [p, q] of [[d0 - 0.03, d1], [d1, Math.max(ez, d2 + 0.12)]]) gap([[p, rock], [(p + q) / 2, rock], [q, rock]]);
    const lid = (c0, c1) => {
      for (let c = c0; c < c1; c++) {
        const e = (i, w) => {
          const p = body.P[i][7], q = body.P[i][8], l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1;
          return [p[0] + (q[0] - p[0]) / l * w, p[1] + 4e-3, p[2] + (q[2] - p[2]) / l * w];
        };
        D.quad(e(c, 0), e(c + 1, 0), e(c + 1, 0.011), e(c, 0.011), M.gap);
      }
    };
    lid(8, Math.ceil(colZ(body, foot)));
    if (sp.notch) lid(Math.ceil(colZ(body, shut + 0.05)), body.cols.length - 1);
    pq(D, body, -1, 0, 1.7, () => [s0 + 0.325, s0 + 0.334], M.gap, { off: 5e-3 });
    pq(D, body, -1, sp.tail[1] + 0.1, sp.tail[1] + 0.113, () => [s0 + 0.33, sp.tail[3]], M.gap, { off: 5e-3 });
    pq(D, body, -1, 0, 0.86, (u) => [s0 + 0.02, s0 + 0.13 - 0.03 * u], M.trim, { off: 6e-3 });
    pq(D, body, -1, 0, 0.42, () => [sp.plateR + 0.085, sp.plateR + 0.108], sp.chrome ? TONE.chromeTrim : M.paint, { off: 0.02 });
    pq(D, body, -1, 0.98, 1.6, () => [s0 + 0.2, s0 + 0.225], mat(10490899, 0.25), { off: 6e-3 });
    pq(D, body, 1, 1, 1.62, (u) => [sp.intake[1] + 0.015 + u * 0.03, sp.intake[2] - 0.02 - u * 0.05], M.trim, { off: 6e-3 });
    pq(D, body, 1, 1.08, 1.42, (u) => [sp.intake[1] + 0.05 + u * 0.015, sp.intake[1] + 0.078 + u * 0.01], mat(15659765, 0.1, 0, ID.drl), { off: 0.012 });
    const pz = colZ(body, (d0 + d1) / 2);
    for (const z of [d1 + 0.16, d2 + 0.15]) {
      const y = waist(z) + 0.055;
      patch(D, body, colZ(body, z + 0.06), colZ(body, z - 0.06), () => [y - 0.024, y + 0.024], M.gap, { off: 3e-3 });
      const x = body.P[Math.round(pz)][5][0];
      D.box(x - 0.012, x + 0.026, y - 0.011, y + 0.013, z - 0.085, z + 0.085, 0, sp.chrome ? TONE.chromeTrim : M.paint);
    }
    const mz = sp.side[0][0] - 0.12, my = sh(mz) + 0.1, mx = sp.hwB + 0.1;
    D.crease = 60;
    const V = new Part(true, 75);
    V.box(mx - 0.13, mx + 0.03, my - 0.075, my - 0.05, mz - 0.02, mz + 0.03, 0, M.gloss);
    V.box(mx - 0.02, mx + 0.17, my - 0.065, my + 0.075, mz - 0.045, mz + 0.075, 0.032, M.paint, [, , , , , mat(14673642, 0.04, 1)]);
    V.box(mx + 0.06, mx + 0.175, my - 0.012, my + 2e-3, mz + 0.045, mz + 0.079, 0, mat(14717242, 0.2, 0, ID.left));
    model.add(V);
    pq(D, gh, -1, 0, 0.2, () => [railY - 0.085, railY - 0.066], mat(7999504, 0.2, 0, ID.brake), { off: 8e-3 });
    {
      const z = sp.rhdr + 0.28, y = roof(z), f = [0, y - 3e-3, z + 0.09], b = [0.024, y - 8e-3, z - 0.07], t = [0, y + 0.045, z - 0.075];
      D.tri(f, b, t, M.paint);
      D.tri(b, [0, b[1], b[2]], t, M.paint);
    }
    for (const [s, q0, q1] of [[1, 0.02, 0.62], [-1, 0.2, 0.86]]) pq(D, gh, 1, q0, q1, (u) => {
      const y = sh(sp.cowl) + 0.055 + (s > 0 ? u : 1 - u) * 0.035;
      return [y, y + 0.014];
    }, M.gloss, { off: 0.012, side: s });
    pq(D, gh, 1, 0.7, 0.77, () => [sh(sp.cowl) + 0.09, sh(sp.cowl) + 0.125], mat(9409687, 0.5), { off: 4e-3, side: -1 });
    if (sp.rails) D.tube([[sp.hwR - 0.03, roof(sp.hdr - 0.25) - 0.03, sp.hdr - 0.2], [sp.hwR - 0.035, roof(sp.hdr - 0.4) + 0.03, sp.hdr - 0.4], [sp.hwR - 0.035, roof(sp.rhdr + 0.4) + 0.03, sp.rhdr + 0.4], [sp.hwR - 0.03, roof(sp.rhdr + 0.2) - 0.03, sp.rhdr + 0.18]], 0.016, 6, M.steel);
    if (sp.tailTop) {
      const z = sp.rhdr + 0.03, y = roof(z);
      D.box(0, sp.hwR - 0.07, y - 0.035, y - 5e-3, z - 0.2, z + 0.02, 0.01, M.paint);
    }
    discFace(D, [0, (sp.grille[2] + sp.grille[3]) / 2 + 5e-3, zf + 0.018 - 0.05 * k * (sp.grille[3] > s0 + 0.5 ? 0.6 : 0)], 0.043, 1, M.chrome, 12);
  }
  const zp = onShell(body, body.cols.length - 1, sp.plateR, 0)[2];
  if (hi) pq(D, body, -1, 0, 0.42, () => [sp.plateR - 0.08, sp.plateR + 0.09], M.gloss, { off: 5e-3 });
  plate(D, zp - 0.013, sp.plateR, -1, hi);
  D.sym = false;
  D.box(-hw + 0.32, hw - 0.32, s0 - 0.03, 0.72, -F + 0.3, F - 0.35, 0, M.dark, [, , null]);
  extra?.({ deco: D, body, gh, roof, hi, model });
  model.add(D);
  for (const s of [1, -1]) {
    const x = s * (hw - sp.tw / 2 - 0.018);
    wheel(model, x, zA, sp.R, sp.tw, s, { steer: true, hi, style: sp.clad ? "five" : "ten" });
    wheel(model, x, zB, sp.R, sp.tw, s, { hi, style: sp.clad ? "five" : "ten" });
  }
  return model.build();
}
var SPECS = {
  sedan: {
    L: 4.6,
    W: 1.79,
    H: 1.455,
    wb: 2.68,
    axle: 1.4,
    R: 0.325,
    tw: 0.205,
    sill: 0.19,
    rake: 1,
    belt: [[2.2, 0.715], [1.75, 0.8], [1.2, 0.878], [0.7, 0.922], [0, 0.945], [-1, 0.975], [-1.8, 1], [-2.25, 0.985]],
    cowl: 1.07,
    hdr: 0.2,
    rhdr: -0.98,
    rbase: -1.78,
    hwB: 0.795,
    hwR: 0.61,
    roofZ: -0.3,
    notch: true,
    side: [[0.83, 0.1, "g"], [-0.16, -0.22, "B"], [-0.25, -0.3, "g"], [-1.1, -0.92, "C"], [-1.48, -1, "C"]],
    doors: [0.82, -0.2, -1.06],
    head: ["headA", 0.7, 1.98, 0.585, 0.655, 0.672, 0.765],
    tail: ["tailA", 0.6, 1.98, 0.72, 0.76, 0.86, 0.91],
    grille: ["bars", 0.66, 0.56, 0.665],
    intake: [0.86, 0.225, 0.385],
    plateF: 0.475,
    plateR: 0.6,
    chrome: true,
    cab: [0.96, 1.4, -0.05, 0.7]
  },
  taxi: {
    L: 4.68,
    W: 1.8,
    H: 1.475,
    wb: 2.72,
    axle: 1.42,
    R: 0.325,
    tw: 0.205,
    sill: 0.195,
    rake: 0.85,
    belt: [[2.25, 0.735], [1.8, 0.82], [1.2, 0.895], [0.7, 0.93], [0, 0.945], [-1, 0.96], [-1.85, 0.975], [-2.3, 0.96]],
    cowl: 1.1,
    hdr: 0.26,
    rhdr: -1,
    rbase: -1.72,
    hwB: 0.8,
    hwR: 0.63,
    roofZ: -0.3,
    notch: true,
    side: [[0.86, 0.16, "g"], [-0.12, -0.18, "B"], [-0.21, -0.26, "g"], [-1.06, -0.94, "C"], [-1.44, -1.02, "C"]],
    doors: [0.85, -0.16, -1.04],
    head: ["headB", 0.68, 1.95, 0.6, 0.65, 0.7, 0.775],
    tail: ["tailA", 0.66, 1.9, 0.7, 0.72, 0.85, 0.88],
    grille: ["bars", 0.62, 0.565, 0.69],
    intake: [0.86, 0.23, 0.39],
    plateF: 0.475,
    plateR: 0.585,
    cab: [0.95, 1.42, 0, 0.7]
  },
  lift: {
    L: 4.56,
    W: 1.76,
    H: 1.49,
    wb: 2.7,
    axle: 1.38,
    R: 0.32,
    tw: 0.2,
    sill: 0.185,
    rake: 1.15,
    belt: [[2.15, 0.7], [1.7, 0.8], [1.2, 0.885], [0.7, 0.93], [0, 0.955], [-1, 1], [-1.8, 1.05], [-2.25, 1.06]],
    cowl: 1.22,
    hdr: 0.22,
    rhdr: -0.9,
    rbase: -2.02,
    hwB: 0.785,
    hwR: 0.595,
    roofZ: -0.05,
    notch: false,
    side: [[0.96, 0.12, "g"], [-0.12, -0.18, "B"], [-0.21, -0.26, "g"], [-1.12, -0.86, "C"], [-1.62, -1, "C"]],
    doors: [0.86, -0.16, -1.02],
    head: ["headA", 0.74, 1.98, 0.59, 0.67, 0.66, 0.79],
    tail: ["tailA", 0.72, 1.96, 0.76, 0.8, 0.9, 0.97],
    grille: ["mesh", 0.5, 0.6, 0.65],
    intake: [0.9, 0.225, 0.4],
    plateF: 0.47,
    plateR: 0.62,
    cab: [0.97, 1.43, 0.02, 0.69]
  },
  hatch: {
    L: 3.95,
    W: 1.7,
    H: 1.515,
    wb: 2.53,
    axle: 1.2,
    R: 0.305,
    tw: 0.19,
    sill: 0.185,
    rake: 0.95,
    belt: [[1.9, 0.76], [1.5, 0.85], [1.05, 0.925], [0.6, 0.955], [0, 0.975], [-0.9, 1.015], [-1.5, 1.05], [-1.95, 1.06]],
    cowl: 1.06,
    hdr: 0.3,
    rhdr: -1.42,
    rbase: -1.84,
    hwB: 0.76,
    hwR: 0.61,
    roofZ: -0.25,
    notch: false,
    side: [[0.82, 0.18, "g"], [-0.12, -0.17, "B"], [-0.21, -0.26, "g"], [-1, -0.98, "C"], [-1.5, -1.24, "C"]],
    doors: [0.74, -0.16, -0.98],
    head: ["headB", 0.72, 1.98, 0.6, 0.67, 0.74, 0.845],
    tail: ["tailB", 0.86, 1.86, 0.74, 0.74, 1, 1.02],
    grille: ["mesh", 0.66, 0.6, 0.68],
    intake: [0.86, 0.225, 0.42],
    plateF: 0.5,
    plateR: 0.66,
    tailTop: true,
    cab: [0.98, 1.46, 0.02, 0.67]
  },
  mpv: {
    L: 4.42,
    W: 1.73,
    H: 1.72,
    wb: 2.75,
    axle: 1.36,
    R: 0.315,
    tw: 0.195,
    sill: 0.19,
    rake: 0.75,
    belt: [[2.12, 0.86], [1.8, 0.94], [1.4, 1], [0.9, 1.025], [0, 1.035], [-1, 1.045], [-1.8, 1.06], [-2.18, 1.07]],
    cowl: 1.52,
    hdr: 0.72,
    rhdr: -1.86,
    rbase: -2.08,
    hwB: 0.79,
    hwR: 0.665,
    roofZ: -0.6,
    notch: false,
    side: [[1.26, 0.6, "g"], [0.84, 0.42, "B"], [0.77, 0.36, "g"], [0.1, 0.05, "B"], [0, -0.04, "g"], [-0.98, -0.98, "B"], [-1.07, -1.07, "g"], [-1.78, -1.62, "C"]],
    doors: [0.8, 0.05, -1.02],
    head: ["headB", 0.74, 1.98, 0.68, 0.72, 0.83, 0.93],
    tail: ["tailB", 0.9, 1.9, 0.72, 0.72, 1.04, 1.06],
    grille: ["bars", 0.68, 0.64, 0.77],
    intake: [0.84, 0.24, 0.42],
    plateF: 0.53,
    plateR: 0.74,
    tailTop: true,
    cab: [1.03, 1.66, 0.42, 0.7]
  },
  suv: {
    L: 4.48,
    W: 1.84,
    H: 1.68,
    wb: 2.67,
    axle: 1.36,
    R: 0.36,
    tw: 0.225,
    sill: 0.25,
    rake: 0.6,
    belt: [[2.15, 0.92], [1.75, 0.985], [1.3, 1.035], [0.8, 1.06], [0, 1.075], [-1, 1.1], [-1.8, 1.125], [-2.2, 1.12]],
    cowl: 1.12,
    hdr: 0.3,
    rhdr: -1.66,
    rbase: -2.02,
    hwB: 0.82,
    hwR: 0.645,
    roofZ: -0.4,
    notch: false,
    side: [[0.88, 0.18, "g"], [-0.12, -0.17, "B"], [-0.22, -0.27, "g"], [-1.06, -1, "B"], [-1.14, -1.08, "g"], [-1.56, -1.36, "C"], [-1.74, -1.46, "C"]],
    doors: [0.8, -0.17, -1.02],
    head: ["headA", 0.74, 1.95, 0.775, 0.82, 0.875, 0.95],
    tail: ["tailA", 0.62, 1.95, 0.88, 0.9, 1.02, 1.06],
    grille: ["bars", 0.7, 0.66, 0.86],
    intake: [0.86, 0.32, 0.47],
    plateF: 0.58,
    plateR: 0.76,
    clad: true,
    rails: true,
    chrome: true,
    tailTop: true,
    cab: [1.09, 1.62, -0.02, 0.72]
  }
};

// src/world/canvas.ts
function makeCanvas(w, h) {
  const c = typeof document === "undefined" ? new OffscreenCanvas(w, h) : Object.assign(document.createElement("canvas"), { width: w, height: h });
  c.getContext("2d", { willReadFrequently: true });
  return c;
}

// src/actors/fleet/atlas.ts
var S = 1024;
var FONT = "Arial, Helvetica, sans-serif";
var GLYPHS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
var GW = 32;
var GH = 48;
var CELLS = {
  glyphs: [576, 96, glyphs],
  headA: [192, 96, headA],
  headB: [192, 96, headB],
  headC: [96, 96, headC],
  tailA: [192, 96, tailA],
  tailB: [96, 128, tailB],
  tailC: [64, 112, tailC],
  bars: [192, 64, bars],
  mesh: [128, 64, meshGrille],
  hub: [96, 96, hub],
  taxi_blue: [256, 80, taxi("Biru Cab", "6555 2333", "#ffffff", "#ffd84a")],
  taxi_yellow: [256, 80, taxi("Lemon Cab", "6555 8181", "#14316b", "#14316b")],
  taxi_red: [256, 80, taxi("Cheng Cab", "6555 1668", "#ffffff", "#ffe9a8")],
  signs: [144, 132, signs],
  van: [288, 352, vans],
  truck: [448, 504, trucks],
  polis: [288, 72, polis],
  crest: [72, 72, crest],
  makan: [152, 152, makan],
  tapao: [152, 152, tapao],
  blinds: [224, 144, blinds],
  side: [192, 36, busName],
  weights: [160, 88, weights],
  disc: [64, 64, disc],
  stripes: [128, 32, stripes],
  louvre: [64, 64, louvre]
};
function paintAtlas() {
  const cv = makeCanvas(S, S);
  const g = cv.getContext("2d"), Q = 8, N = S / Q, used = new Uint8Array(N * N), r = {};
  used[0] = 1;
  const names = Object.keys(CELLS).sort((a, b) => CELLS[b][1] - CELLS[a][1] || CELLS[b][0] - CELLS[a][0]);
  let glyph0 = [0, 0];
  for (const n of names) {
    const [w, h, draw] = CELLS[n], bw = Math.ceil((w + 8) / Q), bh = Math.ceil((h + 8) / Q);
    const free = (x, y) => {
      for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) if (used[(y + j) * N + x + i]) return false;
      return true;
    };
    let ok = false;
    for (let y = 0; y + bh <= N && !ok; y++) for (let x = 0; x + bw <= N; x++) if (free(x, y)) {
      for (let j = 0; j < bh; j++) used.fill(1, (y + j) * N + x, (y + j) * N + x + bw);
      const px = x * Q + 4, py = y * Q + 4;
      if (n === "glyphs") glyph0 = [px / S, py / S];
      g.save();
      g.beginPath();
      g.rect(px, py, w, h);
      g.clip();
      g.translate(px, py);
      draw(g, w, h);
      g.restore();
      r[n] = [(px + 1) / S, (py + 1) / S, (px + w - 1) / S, (py + h - 1) / S];
      ok = true;
      break;
    }
    if (!ok) console.error("fleet atlas full at", n);
  }
  return { cv, r, glyph0 };
}
var fill = (g, c, x, y, w, h, r = 0) => {
  g.fillStyle = c;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};
var text = (g, s, x, y, px, c, o = {}) => {
  g.font = `${o.style ?? "bold"} ${px}px ${FONT}`;
  g.textAlign = o.align ?? "left";
  g.textBaseline = "middle";
  g.fillStyle = c;
  g.fillText(s, x, y, o.w);
};
var lin = (g, x0, y0, x1, y1, ...c) => {
  const k = g.createLinearGradient(x0, y0, x1, y1);
  c.forEach((q, i) => k.addColorStop(i / (c.length - 1), q));
  return k;
};
function glyphs(g) {
  for (let i = 0; i < 36; i++) {
    g.save();
    g.translate(i % 18 * GW + GW / 2, Math.floor(i / 18) * GH + GH / 2 + 2);
    g.scale(0.82, 1);
    text(g, GLYPHS[i], 0, 0, 46, "#fff", { align: "center", w: 36 });
    g.restore();
  }
}
function bulb(g, x, y, r, inner = "#f6f9ff") {
  const k = g.createRadialGradient(x - r * 0.2, y - r * 0.25, r * 0.05, x, y, r);
  k.addColorStop(0, inner);
  k.addColorStop(0.35, "#aeb6c0");
  k.addColorStop(0.7, "#3d444c");
  k.addColorStop(0.85, "#9aa2aa");
  k.addColorStop(1, "#1c2024");
  g.fillStyle = k;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
}
function headA(g, w, h) {
  fill(g, lin(g, 0, 0, 0, h, "#1b2026", "#2e353c", "#15191d"), 0, 0, w, h);
  bulb(g, 58, 50, 27);
  bulb(g, 116, 50, 24);
  fill(g, "#f2f6ff", 6, 84, 150, 7, 3);
  fill(g, "#f2f6ff", 150, 24, 7, 66, 3);
  fill(g, lin(g, 160, 0, w, 0, "#e08a2a", "#c96f12"), 163, 22, 24, 60, 4);
  fill(g, "rgba(255,255,255,.12)", 0, 0, w, 12);
}
function headB(g, w, h) {
  fill(g, lin(g, 0, 0, 0, h, "#7f8890", "#c3c9ce", "#6d757c"), 0, 0, w, h);
  for (let i = 0; i < 16; i++) fill(g, "rgba(30,36,42,.18)", i * 12, 0, 2, h);
  bulb(g, 74, 50, 36, "#ffffff");
  bulb(g, 134, 52, 22, "#ffffff");
  fill(g, lin(g, 158, 0, w, 0, "#ef9a34", "#d57a18"), 162, 8, 26, 80, 5);
  fill(g, "rgba(20,24,28,.7)", 0, 0, w, 4);
  fill(g, "rgba(20,24,28,.7)", 0, h - 4, w, 4);
}
function headC(g, w, h) {
  fill(g, "#23272b", 0, 0, w, h);
  fill(g, lin(g, 0, 0, 0, h, "#aeb5bb", "#e3e7ea", "#8c949a"), 4, 4, w - 8, h - 8, 12);
  bulb(g, w / 2, h / 2, 36, "#ffffff");
}
function tailA(g, w, h) {
  fill(g, lin(g, 0, 0, 0, h, "#5c0a0c", "#8d1013", "#3f0608"), 0, 0, w, h);
  fill(g, "#ff3b30", 8, 12, w - 20, 9, 4);
  fill(g, "#ff3b30", 8, 12, 9, 50, 4);
  fill(g, "#d81f1c", 24, 28, 84, 30, 4);
  for (let i = 0; i < 8; i++) fill(g, "rgba(60,0,0,.45)", 26 + i * 10.4, 28, 2, 30);
  fill(g, "#d9862c", 116, 28, 62, 30, 4);
  fill(g, "#cfd3d6", 24, 66, 84, 18, 4);
  fill(g, "rgba(255,255,255,.14)", 0, 0, w, 7);
}
function tailB(g, w, h) {
  fill(g, lin(g, 0, 0, w, 0, "#7d0e11", "#a11417", "#5a080a"), 0, 0, w, h);
  fill(g, "#ff3b30", 10, 8, 10, h - 16, 5);
  fill(g, "#e2231f", 28, 10, w - 38, 46, 5);
  fill(g, "#dd8a2e", 28, 62, w - 38, 28, 4);
  fill(g, "#d3d7da", 28, 96, w - 38, 22, 4);
  fill(g, "rgba(255,255,255,.13)", 0, 0, 8, h);
}
function tailC(g, w, h) {
  fill(g, "#1b1d1f", 0, 0, w, h, 6);
  fill(g, "#c81c1a", 5, 5, w - 10, 42, 4);
  fill(g, "#dc862a", 5, 50, w - 10, 28, 4);
  fill(g, "#d6dadd", 5, 81, w - 10, 26, 4);
  for (let i = 0; i < 7; i++) fill(g, "rgba(0,0,0,.16)", 5, 10 + i * 14, w - 10, 2);
}
function bars(g, w, h) {
  fill(g, "#090a0b", 0, 0, w, h);
  for (let i = 0; i < 5; i++) fill(g, lin(g, 0, i * 13, 0, i * 13 + 7, "#8d9296", "#2d3033"), 0, i * 13 + 2, w, 5);
}
function meshGrille(g, w, h) {
  fill(g, "#060707", 0, 0, w, h);
  g.fillStyle = "#26292c";
  for (let j = 0; j < 11; j++) for (let i = 0; i < 22; i++) {
    g.beginPath();
    g.ellipse(i * 6 + j % 2 * 3, j * 6 + 3, 2.6, 1, 0, 0, 7);
    g.fill();
  }
}
function hub(g, w) {
  const c = w / 2;
  fill(g, "#9ea2a6", 0, 0, w, w);
  g.fillStyle = "#4c5054";
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    g.beginPath();
    g.arc(c + Math.cos(a) * 34, c + Math.sin(a) * 34, 6, 0, 7);
    g.fill();
  }
  g.fillStyle = "#c9ccce";
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + 0.39;
    g.beginPath();
    g.arc(c + Math.cos(a) * 20, c + Math.sin(a) * 20, 3, 0, 7);
    g.fill();
  }
}
function taxi(name, tel, a, b) {
  return (g, w) => {
    text(g, name, w / 2, 27, 46, a, { align: "center", w: w - 8, style: "italic bold" });
    text(g, tel, w / 2, 62, 28, b, { align: "center" });
  };
}
function signs(g, w) {
  [["BIRU", "#0f3f9c"], ["LEMON", "#f3c613"], ["CHENG", "#b5161b"]].forEach(([n, c], i) => {
    fill(g, "#fbfaf2", 0, i * 44, w, 44);
    fill(g, c, 0, i * 44, w, 13);
    text(g, n, w / 2, i * 44 + 7, 12, i === 1 ? "#14316b" : "#fff", { align: "center" });
    text(g, "TAXI", w / 2, i * 44 + 29, 29, "#15181b", { align: "center" });
  });
}
function vans(g, w) {
  const row = (i, f) => {
    g.save();
    g.translate(0, i * 88);
    g.beginPath();
    g.rect(0, 0, w, 88);
    g.clip();
    f();
    g.restore();
  };
  row(0, () => {
    text(g, "AH SENG", 4, 26, 42, "#15539e", { style: "italic bold" });
    text(g, "AIRCON SERVICING", 4, 60, 23, "#d0282b");
    text(g, "Tel 6555 0912", 4, 80, 14, "#333");
    g.strokeStyle = "#2f8fd8";
    g.lineWidth = 5;
    for (let k = 0; k < 3; k++) {
      const a = k * Math.PI / 3;
      g.beginPath();
      g.moveTo(240 - Math.cos(a) * 24, 32 - Math.sin(a) * 24);
      g.lineTo(240 + Math.cos(a) * 24, 32 + Math.sin(a) * 24);
      g.stroke();
    }
  });
  row(1, () => {
    fill(g, "#1d7a46", 0, 4, w, 48, 6);
    text(g, "Kopi Tiam Supplies", w / 2, 29, 28, "#fff6dc", { align: "center" });
    text(g, "Coffee powder \u2022 Kaya \u2022 Cups", w / 2, 68, 17, "#1d5c38", { align: "center" });
  });
  row(2, () => {
    text(g, "Lim & Daughters", 4, 26, 35, "#7a1d3a", { style: "italic bold" });
    text(g, "FLORIST  \u2022  SINCE 1974", 4, 60, 20, "#3f7d3a");
    for (let k = 0; k < 5; k++) {
      const a = k * 1.257;
      g.fillStyle = "#e4568c";
      g.beginPath();
      g.arc(262 + Math.cos(a) * 11, 66 + Math.sin(a) * 11, 8, 0, 7);
      g.fill();
    }
    g.fillStyle = "#ffd34d";
    g.beginPath();
    g.arc(262, 66, 6, 0, 7);
    g.fill();
  });
  row(3, () => {
    text(g, "CHUAN HUAT", 4, 24, 40, "#1a1a1a");
    fill(g, "#ef7d18", 0, 46, w, 26);
    text(g, "PLUMBING & ELECTRICAL", w / 2, 60, 19, "#fff", { align: "center" });
  });
}
function trucks(g, w) {
  const row = (i, f) => {
    g.save();
    g.translate(0, i * 168);
    g.beginPath();
    g.rect(0, 0, w, 168);
    g.clip();
    f();
    g.restore();
  };
  row(0, () => {
    g.fillStyle = "#e4572e";
    g.beginPath();
    g.moveTo(0, 168);
    g.lineTo(0, 118);
    g.quadraticCurveTo(240, 168, w, 60);
    g.lineTo(w, 168);
    g.fill();
    text(g, "Pandan Movers", 16, 52, 54, "#1c2f55", { w: w - 30 });
    text(g, "House \u2022 Office \u2022 Piano also can", 18, 98, 22, "#e4572e");
  });
  row(1, () => {
    fill(g, "#0f5fa8", 0, 0, w, 168);
    text(g, "COLD KING", w / 2, 58, 66, "#fff", { align: "center", style: "italic bold" });
    text(g, "FROZEN SEAFOOD PTE LTD", w / 2, 112, 26, "#bfe4ff", { align: "center" });
    for (let i = 0; i < 9; i++) fill(g, "#fff", i * 52 - 6, 144, 30, 8, 4);
  });
  row(2, () => {
    fill(g, "#f7c51e", 0, 112, w, 56);
    text(g, "Tan Brothers", 14, 46, 60, "#a01c1c", { w: w - 24 });
    text(g, "RICE \u2022 OIL \u2022 DRY GOODS", 16, 90, 24, "#222");
    text(g, "Tel 6555 7788", w / 2, 141, 32, "#a01c1c", { align: "center" });
  });
}
function polis(g, w, h) {
  text(g, "POLIS", w / 2, h / 2 + 2, 74, "#ffffff", { align: "center", w: w - 12, style: "italic bold" });
}
function crest(g, w) {
  const c = w / 2;
  g.fillStyle = "#16356f";
  g.beginPath();
  g.arc(c, c, c - 2, 0, 7);
  g.fill();
  g.strokeStyle = "#e8c860";
  g.lineWidth = 4;
  g.stroke();
  g.fillStyle = "#e8c860";
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8 - Math.PI / 2, r = i % 2 ? 9 : 21;
    g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
  }
  g.fill();
}
function makan(g, w) {
  fill(g, "#a6e01c", 0, 0, w, w);
  fill(g, "#14311a", 0, 118, w, 34);
  const c = w / 2;
  g.fillStyle = "#14311a";
  g.beginPath();
  g.arc(c, 46, 27, 0, Math.PI);
  g.fill();
  fill(g, "#14311a", c - 32, 41, 64, 7, 3);
  g.strokeStyle = "#14311a";
  g.lineWidth = 5;
  g.lineCap = "round";
  for (const x of [-12, 4]) {
    g.beginPath();
    g.moveTo(c + x, 36);
    g.lineTo(c + x + 16, 8);
    g.stroke();
  }
  text(g, "MakanNow", c, 97, 29, "#14311a", { align: "center", w: w - 10 });
  text(g, "hot hot, now now", c, 135, 16, "#d9ff7c", { align: "center" });
}
function tapao(g, w) {
  const c = w / 2;
  fill(g, "#ef4f2f", 0, 0, w, w);
  g.fillStyle = "#fff3df";
  g.beginPath();
  g.moveTo(c - 30, 26);
  g.lineTo(c + 30, 26);
  g.lineTo(c + 23, 78);
  g.lineTo(c - 23, 78);
  g.fill();
  g.strokeStyle = "#fff3df";
  g.lineWidth = 5;
  g.beginPath();
  g.arc(c, 25, 17, Math.PI, 0);
  g.stroke();
  text(g, "Tapao", c, 112, 46, "#fff3df", { align: "center", style: "italic bold" });
}
function blinds(g, w) {
  [["190", "Bt Panjang"], ["7", "Clementi"], ["63", "Rumah Tinggi"], ["980", "Sembawang"]].forEach(([n, d], i) => {
    fill(g, "#0a0a09", 0, i * 36, w, 36);
    text(g, n, 8, i * 36 + 19, 32, "#ffb02e");
    text(g, d, 84, i * 36 + 19, 22, "#ffb02e", { w: 134 });
  });
}
function busName(g, w, h) {
  text(g, "Pulau Transit", w / 2, h / 2 + 1, 28, "#ffffff", { align: "center", w: w - 6 });
}
function weights(g) {
  ["ULW  2,480 KG", "MLW  4,990 KG", "8 PAX"].forEach((s, i) => text(g, s, 4, 16 + i * 27, i === 2 ? 25 : 19, "#23262a"));
}
function disc(g, w) {
  const c = w / 2;
  g.fillStyle = "#c8191e";
  g.beginPath();
  g.arc(c, c, c - 1, 0, 7);
  g.fill();
  g.fillStyle = "#fff";
  g.beginPath();
  g.arc(c, c, c - 9, 0, 7);
  g.fill();
  text(g, "60", c, c + 2, 31, "#111", { align: "center" });
}
function stripes(g, _w, h) {
  for (let i = -1; i < 8; i++) {
    g.fillStyle = i % 2 ? "#c81f1f" : "#f3efe4";
    g.beginPath();
    g.moveTo(i * 20, h);
    g.lineTo(i * 20 + 20, h);
    g.lineTo(i * 20 + 40, 0);
    g.lineTo(i * 20 + 20, 0);
    g.fill();
  }
}
function louvre(g, w, h) {
  fill(g, "#0c0d0e", 0, 0, w, h);
  for (let i = 0; i < 8; i++) fill(g, lin(g, 0, i * 8, 0, i * 8 + 6, "#55585b", "#1d1f21"), 0, i * 8, w, 5);
}
export {
  SPECS,
  buildCar,
  paintAtlas
};
