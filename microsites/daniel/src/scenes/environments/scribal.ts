/* Study 4: an original, atmospheric interpretation of scribal training.
   Clay inscriptions are non-linguistic wedge-shaped impressions, not scripture
   or a purported transcription of an archaeological artefact. */

import type { Mesh } from '../core/mesh.js';
import { bevel, palaceMaterials as M, oilLamp, resetPalaceProps, ring, rosette } from './banquet.js';

const PI = Math.PI,
  TAU = 2 * PI;
const rgb = (h: string) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const T = {
  wall: rgb('aca082'),
  stone: rgb('c3ae88'),
  sand: rgb('a99476'),
  brick: rgb('b19a78'),
  mortar: rgb('938167'),
  wood: rgb('775037'),
  end: rgb('61432e'),
  reed: rgb('c3a36b'),
  clay: rgb('b68a6a'),
  blue: rgb('31546a'),
  darkBlue: rgb('203e55'),
  gold: rgb('b49a5f'),
  mat: rgb('b0a17a'),
  trim: rgb('845239'),
  shadow: rgb('5f5143'),
};
const CLAY = 29,
  REED = 30,
  MAT = 31;
let seed = 70921;
const rand = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const tone = (c: number[], k: number) => c.map((v) => Math.min(1, v * k));
const sub = (a: number[], b: number[]) => a.map((v, i) => v - b[i]),
  cross = (a: number[], b: number[]) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ],
  norm = (a: number[]) => {
    const l = Math.hypot(...a) || 1;
    return a.map((v) => v / l);
  };
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const clayPalette = ['be9575', 'c7a27d', 'ad8162', 'bc8f70', 'd0af8a', '9d7257'].map(rgb);
// Incised, convex clay tablet. Wedges are actual height-field depressions,
// complete with sloping triangular sides and sharp, compressed tails.
function tablet(
  m: Mesh,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  t: number,
  angle: number,
  c: number[],
  detail = 1,
  tilt = 0,
) {
  const nx = detail === 2 ? 164 : detail === 1 ? 77 : 10,
    nz = detail === 2 ? 176 : detail === 1 ? 92 : 13;
  const rows = detail === 2 ? 9 : detail === 1 ? 7 : 3,
    cols = detail === 2 ? 5 : detail === 1 ? 4 : 2;
  const signs = [],
    phase = rand() * TAU,
    ca = Math.cos(angle),
    sa = Math.sin(angle),
    ct = Math.cos(tilt),
    st = Math.sin(tilt);
  // Each group has a different combination of vertical, lateral and oblique
  // impressions made with the same triangular end of a reed.
  const patterns = [
    [
      [-0.3, -0.16, 0],
      [0.08, -0.17, 0],
      [0.13, 0.23, PI / 2],
    ],
    [
      [-0.25, -0.18, PI / 2],
      [0.02, 0.02, PI / 2],
      [0.27, 0.2, -0.46],
    ],
    [
      [-0.28, -0.11, 0.23],
      [0.09, -0.2, PI / 2],
      [0.19, 0.18, -0.7],
    ],
    [
      [-0.26, -0.2, 0],
      [0.23, -0.04, PI / 2],
      [0.08, 0.25, PI / 2],
    ],
    [
      [-0.24, -0.13, -0.72],
      [0.18, -0.18, 0.55],
      [0.02, 0.23, PI / 2],
    ],
    [
      [-0.28, -0.04, PI / 2],
      [0.02, -0.04, PI / 2],
      [0.29, -0.04, PI / 2],
    ],
  ];
  const cellW = 0.83 / cols,
    cellH = 0.84 / rows;
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const cx = -0.415 + (i + 0.5) * cellW,
        cz = -0.42 + (j + 0.5) * cellH;
      const pat = patterns[Math.floor(rand() * patterns.length)];
      const wedges = [];
      for (const [a, b, ra] of pat) {
        const ang = ra - 0.1 + (rand() - 0.5) * 0.14,
          ln = cellH * (0.68 + rand() * 0.18),
          wi = cellW * (0.27 + rand() * 0.05);
        wedges.push([
          cx + a * cellW + (rand() - 0.5) * 0.009,
          cz + b * cellH + (rand() - 0.5) * 0.009,
          Math.cos(ang),
          Math.sin(ang),
          ln,
          wi,
          0.011 + rand() * 0.006,
        ]);
      }
      signs.push(wedges);
    }
  const local = (X: number, Y: number, Z: number) => {
    const yy = Y * ct - Z * st,
      zz = Y * st + Z * ct;
    return [x + X * ca + zz * sa, y + yy, z - X * sa + zz * ca];
  };
  const pts = [],
    deps: number[] = [];
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const u = i / nx - 0.5,
        v = j / nz - 0.5,
        U = u * 2,
        V = v * 2;
      let depression = 0;
      if (detail > 0 && Math.abs(u) < 0.447 && Math.abs(v) < 0.449) {
        const ii = Math.floor((u + 0.415) / cellW),
          jj = Math.floor((v + 0.42) / cellH);
        for (let r = Math.max(0, jj - 1); r <= Math.min(rows - 1, jj + 1); r++)
          for (let q = Math.max(0, ii - 1); q <= Math.min(cols - 1, ii + 1); q++)
            for (const [a, b, cs, sn, len, wide, maxDepth] of signs[r * cols + q]) {
              const du = (u - a) * cs + (v - b) * sn,
                dv = -(u - a) * sn + (v - b) * cs;
              const k = du / len + 0.5;
              if (k < 0 || k > 1) continue;
              // Wide triangular mouth, tapering to a point at the end of the stroke.
              const half = wide * (0.4 * Math.max(0, 1 - k / 0.31) + 0.115 * (1 - k) ** 0.4 + 0.025);
              const edge = 1 - Math.abs(dv) / half;
              if (edge <= 0) continue;
              const cut = Math.min(1, edge * 2.1, k * 7, (1 - k) * 7);
              depression = Math.max(depression, cut * maxDepth * (0.35 + 0.65 * (1 - k) ** 1.35));
            }
      }
      // Slight ridges divide lines of impressions, not an artificial grid of ink.
      const crown = t * (0.48 - 0.16 * U * U - 0.17 * V * V);
      const edge = Math.abs(U) ** 8 * Math.abs(V) ** 8;
      const X = w * u * (1 - 0.105 * edge) + 0.004 * w * Math.sin(V * 9 + phase) * Math.abs(U) ** 5,
        Z = d * v * (1 - 0.105 * edge) + 0.004 * d * Math.sin(U * 11 + phase) * Math.abs(V) ** 5;
      const crack =
        detail === 2 && U < -0.7 && V > 0.22
          ? 0.0065 *
            Math.exp(-(((U + 0.83 + 0.025 * Math.sin(V * 19)) / 0.012) ** 2)) *
            Math.sin(clamp((V - 0.22) / 0.78, 0, 1) * PI)
          : 0;
      const Y =
        crown + 0.0021 * Math.sin(U * 12 + V * 8 + phase) + 0.0015 * Math.cos(U * 23 - V * 15) - depression - crack;
      pts.push(local(X, Y, Z));
      deps.push(depression);
    }
  const W = nx + 1,
    ns = [];
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const dX = sub(pts[j * W + Math.min(nx, i + 1)], pts[j * W + Math.max(0, i - 1)]);
      const dZ = sub(pts[Math.min(nz, j + 1) * W + i], pts[Math.max(0, j - 1) * W + i]);
      ns.push(norm(cross(dZ, dX)));
    }
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * W + i,
        b = a + 1,
        e = a + W,
        f = e + 1;
      const col = (a: number, b: number, c0: number) =>
        tone(c, 1 - clamp((deps[a] + deps[b] + deps[c0]) * 7.2, 0, 0.29));
      m.tri(pts[a], pts[e], pts[b], col(a, e, b), CLAY, -1, [ns[a], ns[e], ns[b]]);
      m.tri(pts[b], pts[e], pts[f], col(b, e, f), CLAY, -1, [ns[b], ns[e], ns[f]]);
    }
  const boundary = [];
  for (let i = 0; i <= nx; i++) boundary.push(i);
  for (let j = 1; j <= nz; j++) boundary.push(j * W + nx);
  for (let i = nx - 1; i >= 0; i--) boundary.push(nz * W + i);
  for (let j = nz - 1; j > 0; j--) boundary.push(j * W);
  const bottom = boundary.map((k) => {
    const i = k % W,
      j = Math.floor(k / W),
      u = i / nx - 0.5,
      v = j / nz - 0.5,
      ed = Math.abs(u * 2) ** 8 * Math.abs(v * 2) ** 8;
    return local(u * w * (0.95 - 0.12 * ed), -t * 0.54, v * d * (0.95 - 0.12 * ed));
  });
  const centre = local(0, -t * 0.54, 0);
  for (let i = 0; i < boundary.length; i++) {
    const j = (i + 1) % boundary.length,
      a = pts[boundary[i]],
      b = pts[boundary[j]],
      lo = bottom[i],
      hi = bottom[j];
    // Rounded bevel between the curved top and the underside.
    const mid = (p: number[], q: number[]) => p.map((v, k) => v * 0.47 + q[k] * 0.53);
    const ma = mid(a, lo),
      mb = mid(b, hi);
    m.quad(a, b, mb, ma, tone(c, 0.92), CLAY);
    m.quad(ma, mb, hi, lo, tone(c, 0.83), CLAY);
    m.tri(centre, lo, hi, tone(c, 0.79), CLAY);
  }
}
function stylus(m: Mesh, x: number, y: number, z: number, len: number, angle: number) {
  const dx = Math.cos(angle),
    dz = Math.sin(angle);
  const a = [x - len * 0.5 * dx, y, z - len * 0.5 * dz],
    b = [x + len * 0.36 * dx, y, z + len * 0.36 * dz];
  m.taperBetween(a, b, 0.017, 0.023, T.reed, REED, -1, 10);
  // Flattened, triangular knife-cut writing end, with inner reed exposed.
  const side = [-dz, 0, dx],
    P = (t: number, k: number, h: number) => [x + len * t * dx + side[0] * k, y + h, z + len * t * dz + side[2] * k];
  const q = [
    P(0.33, -0.023, -0.014),
    P(0.33, 0.023, -0.014),
    P(0.33, 0, 0.022),
    P(0.5, -0.025, -0.01),
    P(0.5, 0.025, -0.01),
    P(0.5, -0.007, 0.004),
  ];
  m.quad(q[0], q[1], q[4], q[3], tone(T.reed, 0.85), REED);
  m.quad(q[0], q[3], q[5], q[2], T.reed, REED);
  m.quad(q[2], q[5], q[4], q[1], tone(T.reed, 1.1), REED);
  m.tri(q[3], q[4], q[5], tone(T.reed, 0.59), REED);
  for (const f of [-0.28, 0.11]) {
    m.taperBetween(P(f - 0.009, 0, 0), P(f + 0.009, 0, 0), 0.02, 0.02, tone(T.reed, 0.78), REED, -1, 10);
  }
}
function cup(m: Mesh, x: number, y: number, z: number, s: number) {
  const p = [
    [0, 0],
    [0.23, 0.01],
    [0.255, 0.032],
    [0.26, 0.051],
    [0.282, 0.1],
    [0.333, 0.19],
    [0.35, 0.28],
    [0.364, 0.37],
    [0.37, 0.4],
    [0.362, 0.414],
    [0.345, 0.414],
    [0.34, 0.385],
    [0.32, 0.28],
    [0.292, 0.19],
    [0.22, 0.085],
    [0, 0.073],
  ].map(([a, b]) => [a * s, b * s]);
  m.lathe(x, y, z, p, T.clay, M.clay, -1, 48);
  ring(m, x, y + 0.36 * s, z, 0.36 * s, 0.008 * s, tone(T.clay, 0.84), M.clay, 48);
  m.lathe(
    x,
    y + 0.192 * s,
    z,
    [
      [0, 0],
      [0.3 * s, 0],
    ],
    rgb('7d8177'),
    19,
    -1,
    40,
  );
}
function mat(m: Mesh, x: number, z: number, w: number, d: number) {
  const yy = 0.028,
    nx = 13,
    nz = 20,
    pt = (i: number, j: number) => [
      x + (i / nx - 0.5) * w,
      yy + 0.004 * Math.sin(i * 1.1 + j * 0.7),
      z + (j / nz - 0.5) * d,
    ];
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const border = i === 0 || i === nx - 1 || j < 2 || j >= nz - 2,
        stripe = i === 1 || i === nx - 2;
      m.quad(
        pt(i, j),
        pt(i, j + 1),
        pt(i + 1, j + 1),
        pt(i + 1, j),
        border ? T.trim : stripe ? T.darkBlue : tone(T.mat, 0.93 + 0.12 * rand()),
        MAT,
      );
    }
  for (let i = 0; i < 80; i++) {
    const a = x - w / 2 + (w * i) / 79,
      l = 0.065 + rand() * 0.07;
    for (const s of [-1, 1])
      m.taperBetween(
        [a, yy, z + (s * d) / 2],
        [a + (rand() - 0.5) * 0.04, yy - 0.008, z + s * (d / 2 + l)],
        0.005,
        0.002,
        T.mat,
        REED,
        -1,
        4,
      );
  }
}
function bench(m: Mesh, x: number, z: number, w: number, d: number, h: number) {
  bevel(m, x, h - 0.055, z, w, 0.11, d, T.wood, M.wood, 0.027);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      bevel(
        m,
        x + a * (w / 2 - 0.13),
        h / 2 - 0.045,
        z + b * (d / 2 - 0.13),
        0.13,
        h - 0.1,
        0.13,
        T.end,
        M.wood,
        0.013,
      );
      bevel(m, x + a * (w / 2 - 0.13), 0.18, z, 0.1, 0.095, d - 0.12, T.wood, M.wood, 0.008);
    }
}
function station(m: Mesh, x: number, z: number, hero = false, idx = 0) {
  mat(m, x, z + 0.35, 2.56, 2.9);
  const h = 1.13,
    w = 2.27,
    d = 1.59;
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const X = x + a * 0.92,
        Z = z + b * 0.59;
      bevel(m, X, 0.505, Z, 0.18, 1.01, 0.19, T.wood, M.wood, 0.026);
      bevel(m, X, 0.065, Z, 0.245, 0.13, 0.25, T.end, M.wood, 0.015);
      bevel(m, X, 0.89, Z, 0.23, 0.19, 0.24, T.end, M.wood, 0.012);
    }
  for (const b of [-1, 1]) {
    bevel(m, x, 0.92, z + b * 0.64, 2.02, 0.19, 0.135, T.wood, M.wood, 0.018);
    bevel(m, x, 0.31, z + b * 0.61, 1.88, 0.095, 0.09, T.end, M.wood, 0.011);
  }
  for (const a of [-1, 1]) {
    bevel(m, x + a * 0.94, 0.9, z, 0.15, 0.17, 1.22, T.wood, M.wood, 0.016);
    bevel(m, x + a * 0.94, 0.31, z, 0.1, 0.1, 1.22, T.end, M.wood, 0.009);
  }
  for (let a = 0; a < 5; a++) {
    bevel(
      m,
      x,
      h - 0.06,
      z - d / 2 + ((a + 0.5) * d) / 5,
      w,
      0.12,
      d / 5 - 0.008,
      tone(T.wood, 0.92 + 0.15 * rand()),
      M.wood,
      0.015,
    );
  }
  // Visible dowels at the four mortise joints and in the ends of the apron.
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      m.lathe(
        x + a * 0.91,
        h + 0.003,
        z + b * 0.58,
        [
          [0, 0],
          [0.031, 0],
          [0.031, 0.004],
          [0, 0.004],
        ],
        T.end,
        M.wood,
        -1,
        12,
      );
  bench(m, x, z + 1.2, 1.3, 0.46, 0.57);
  const angle = (idx % 2 ? 0.09 : -0.1) + (rand() - 0.5) * 0.2;
  if (hero) {
    // A low sloped cedar support makes the wedge impressions visible up close.
    const X = x - 0.24,
      Z = z - 0.07,
      Y = h;
    for (const f of [-0.33, 0.33]) {
      const a = [X + f - 0.075, Y, Z - 0.45],
        b = [X + f + 0.075, Y, Z - 0.45],
        c = [X + f + 0.075, Y, Z + 0.41],
        d = [X + f - 0.075, Y, Z + 0.41],
        e = [X + f - 0.075, Y + 0.27, Z - 0.45],
        g = [X + f + 0.075, Y + 0.27, Z - 0.45];
      m.quad(a, b, g, e, T.end, M.wood);
      m.tri(a, e, d, T.wood, M.wood);
      m.tri(b, c, g, T.wood, M.wood);
      m.quad(e, g, c, d, T.wood, M.wood);
      m.quad(a, d, c, b, T.end, M.wood);
    }
    tablet(m, X, h + 0.235, Z, 1.1, 1.22, 0.155, -0.12, clayPalette[0], 2, 0.29);
  } else
    tablet(m, x - 0.22, h + 0.095, z + 0.005, 0.82, 1.02, 0.15, angle, clayPalette[(idx + 1) % clayPalette.length], 1);
  tablet(
    m,
    x + 0.67,
    h + 0.075,
    z - 0.31,
    0.46,
    0.56,
    0.13,
    -0.29 + idx * 0.14,
    clayPalette[(idx + 3) % clayPalette.length],
    hero ? 1 : 0,
  );
  stylus(m, x + 0.37, h + 0.031, z + 0.36, 0.74, -0.48 + idx * 0.28);
  stylus(m, x - 0.68, h + 0.029, z - 0.42, 0.57, 0.2 + idx * 0.12);
  cup(m, x - 0.8, h + 0.002, z + 0.4, 0.48);
  m.ellipsoid(x + 0.7, h + 0.06, z + 0.28, 0.14, 0.061, 0.115, clayPalette[2], CLAY, -1, 0.2, 18, 10);
  if (hero) {
    tablet(m, x + 0.71, h + 0.065, z - 0.65, 0.36, 0.23, 0.095, -0.09, clayPalette[4], 0);
    for (let i = 0; i < 9; i++) {
      const xx = x + 0.49 + (rand() - 0.5) * 0.1,
        zz = z - 0.08 + (rand() - 0.5) * 0.1;
      stylus(m, xx, h + 0.05 + i * 0.005, zz, 0.45 + rand() * 0.11, -1.07 + (rand() - 0.5) * 0.14);
    }
    // Broken chips and traces of clay from handling and shaping the tablet.
    for (let i = 0; i < 16; i++) {
      const xx = x - 0.5 + (rand() - 0.5) * 0.55,
        zz = z + 0.65 + (rand() - 0.5) * 0.15;
      m.ellipsoid(
        xx,
        h + 0.007,
        zz,
        0.013 + rand() * 0.023,
        0.004 + rand() * 0.006,
        0.008 + rand() * 0.016,
        clayPalette[2],
        CLAY,
        -1,
        rand(),
        8,
        5,
      );
    }
  }
}
function rotateLast(m: Mesh, start: number, x: number, z: number, angle: number) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  for (let i = start; i < m.v.length; i += 11) {
    const a = m.v[i] - x,
      b = m.v[i + 2] - z,
      nx = m.v[i + 3],
      nz = m.v[i + 5];
    m.v[i] = x + a * c + b * s;
    m.v[i + 2] = z - a * s + b * c;
    m.v[i + 3] = nx * c + nz * s;
    m.v[i + 5] = -nx * s + nz * c;
  }
}
function shelves(m: Mesh, x: number, z: number) {
  const W = 3.48;
  bevel(m, x, 0.18, z, W, 0.34, 0.91, T.stone, M.plaster, 0.035);
  m.box(x, 1.94, z - 0.38, W, 3.19, 0.16, T.shadow, M.wood);
  for (let j = 0; j <= 4; j++) bevel(m, x, 0.4 + j * 0.7, z, W, 0.115, 0.69, T.wood, M.wood, 0.021);
  for (let i = 0; i <= 4; i++) bevel(m, x - W / 2 + (i * W) / 4, 1.81, z, 0.12, 2.88, 0.7, T.wood, M.wood, 0.015);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) {
      const X = x - W / 2 + ((i + 0.5) * W) / 4,
        Y = 0.46 + j * 0.7;
      if (rand() < 0.15) continue;
      for (let k = 0; k < 3 + Math.floor(rand() * 2); k++) {
        const sx = 0.39 + rand() * 0.19,
          sz = 0.26 + rand() * 0.24;
        tablet(
          m,
          X + (rand() - 0.5) * 0.08,
          Y + 0.061 + k * 0.11,
          z + (rand() - 0.5) * 0.13,
          sx,
          sz,
          0.105,
          (rand() - 0.5) * 0.19,
          clayPalette[Math.floor(rand() * clayPalette.length)],
          0,
        );
      }
      if (j > 1 && i % 2 === 0)
        tablet(m, X + 0.06, Y + 0.32, z + 0.25, 0.34, 0.46, 0.095, -0.02, clayPalette[1], 0, -1.33);
    }
}
function column(m: Mesh, x: number, z: number, h: number) {
  bevel(m, x, 0.14, z, 0.95, 0.28, 0.95, T.stone, M.plaster, 0.045);
  bevel(m, x, 0.34, z, 0.79, 0.16, 0.79, T.brick, M.plaster, 0.03);
  bevel(m, x, h / 2, z, 0.61, h - 0.68, 0.61, T.wall, M.plaster, 0.025);
  for (const a of [-1, 1]) m.box(x + a * 0.29, h / 2, z + 0.32, 0.045, h - 0.82, 0.045, T.stone, M.plaster);
  bevel(m, x, 0.9, z, 0.68, 0.82, 0.68, T.blue, M.blue, 0.022);
  for (const y of [0.54, 1.29, h - 0.49, h - 0.19]) bevel(m, x, y, z, 0.73, 0.085, 0.73, T.gold, M.bronze, 0.013);
  bevel(m, x, h - 0.25, z, 1.0, 0.22, 1.0, T.stone, M.plaster, 0.037);
}
function portal(m: Mesh, z: number) {
  // Massive masonry piers, recessed arch and genuine open doorway.
  const X = 0.3,
    r = 1.95,
    spring = 3.33,
    th = 0.39,
    top = 6.65;
  for (const a of [-1, 1]) {
    const px = X + a * (r + 0.42);
    bevel(m, px, 1.72, z, 0.82, 3.44, 1.05, T.brick, M.plaster, 0.037);
    bevel(m, px, 0.21, z, 0.97, 0.42, 1.21, T.stone, M.plaster, 0.04);
    bevel(m, px, 1.01, z + 0.51, 0.63, 1.15, 0.12, T.blue, M.blue, 0.014);
    for (const y of [0.46, 1.59, 3.24]) bevel(m, px, y, z + 0.57, 0.85, 0.1, 0.16, T.gold, M.bronze, 0.008);
    for (let j = 0; j < 5; j++) rosette(m, px, 1.82 + j * 0.265, z + 0.56, 0.084, T.gold, M.bronze, 'wall', 8);
    bevel(m, px, 3.34, z, 0.91, 0.18, 1.16, T.stone, M.plaster, 0.019);
    // Dark wood doors remain open against the side walls.
    m.box(px + a * 0.4, 2.2, z - 0.74, 0.12, 4.18, 1.63, T.wood, M.wood);
    for (const h of [0.64, 2.17, 3.65]) m.box(px + a * 0.48, h, z - 0.72, 0.07, 0.12, 1.49, T.gold, M.bronze);
  }
  for (let i = 0; i < 25; i++) {
    const a = (PI * i) / 25 + 0.006,
      b = (PI * (i + 1)) / 25 - 0.006;
    const P = (rr: number, A: number, zz: number) => [X + rr * Math.cos(A), spring + rr * Math.sin(A), z + zz];
    const q = [
      P(r, a, 0.56),
      P(r, b, 0.56),
      P(r + th, b, 0.56),
      P(r + th, a, 0.56),
      P(r, a, -0.56),
      P(r, b, -0.56),
      P(r + th, b, -0.56),
      P(r + th, a, -0.56),
    ];
    for (const f of [
      [0, 1, 2, 3],
      [4, 7, 6, 5],
      [0, 4, 5, 1],
      [3, 2, 6, 7],
      [0, 3, 7, 4],
      [1, 5, 6, 2],
    ])
      m.quad(q[f[0]], q[f[1]], q[f[2]], q[f[3]], tone(T.stone, 0.91 + 0.12 * rand()), M.plaster);
    // A second, inset band provides an architectural shadow line.
    m.quad(
      P(r + th + 0.09, a, 0.51),
      P(r + th + 0.09, b, 0.51),
      P(r + th + 0.16, b, 0.51),
      P(r + th + 0.16, a, 0.51),
      T.blue,
      M.blue,
    );
    // Masonry fills the spandrel only above the curved opening.
    const aa = (PI * i) / 25,
      bb = (PI * (i + 1)) / 25;
    m.quad(
      P(r + th + 0.087, aa, 0.46),
      P(r + th + 0.087, bb, 0.46),
      [X + (r + th + 0.087) * Math.cos(bb), top, z + 0.46],
      [X + (r + th + 0.087) * Math.cos(aa), top, z + 0.46],
      T.wall,
      M.plaster,
    );
    m.quad(
      P(r + th + 0.14, aa, 0.54),
      P(r + th + 0.14, bb, 0.54),
      P(r + th + 0.2, bb, 0.54),
      P(r + th + 0.2, aa, 0.54),
      tone(T.gold, 0.9 + 0.1 * rand()),
      M.bronze,
    );
  }
  // Outer wall wings, stopping short of the actual opening.
  for (const a of [-1, 1]) {
    const edge = X + a * (r + 0.79),
      outer = a * 7.15,
      w = Math.abs(outer - edge);
    // Close the narrow rectangular join between the masonry wings and
    // curved spandrel. It begins beyond the inner rim of the arch.
    const join = X + a * (r + th + 0.07);
    bevel(m, X + a * (r + th + 0.28), (spring + top) / 2, z + 0.48, 0.4, top - spring, 0.2, T.stone, M.plaster, 0.022);
    m.box(
      (join + edge) / 2,
      (spring + top) / 2,
      z,
      Math.abs(edge - join) + 0.025,
      top - spring,
      0.92,
      T.wall,
      M.plaster,
    );
    m.box((edge + outer) / 2, top / 2, z, w, top, 0.93, T.wall, M.plaster);
    m.box((edge + outer) / 2, 0.94, z + 0.49, w, 1.64, 0.13, T.blue, M.blue);
    m.box((edge + outer) / 2, 1.79, z + 0.58, w, 0.11, 0.15, T.gold, M.bronze);
  }
  bevel(m, 0, 6.34, z + 0.49, 14.3, 0.24, 0.31, T.stone, M.plaster, 0.025);
  // Analogue of a glazed-brick rosette-and-border frieze; individually
  // modelled reliefs sit above the tablet archives, below the ceiling.
  for (const a of [-1, 1]) {
    const x = X + a * 4.69;
    bevel(m, x, 4.59, z + 0.49, 3.35, 0.71, 0.14, T.darkBlue, M.blue, 0.02);
    for (const h of [4.23, 4.96]) bevel(m, x, h, z + 0.6, 3.5, 0.09, 0.12, T.gold, M.bronze, 0.008);
    for (let i = 0; i < 7; i++) rosette(m, x + (i - 3) * 0.48, 4.59, z + 0.61, 0.16, T.gold, M.bronze, 'wall', 8);
    bevel(m, x, 5.16, z + 0.48, 3.55, 0.1, 0.2, T.stone, M.plaster, 0.013);
  }
}
function court(m: Mesh) {
  // The space beyond the doorway is real geometry, not a painted backdrop.
  const end = -19.7;
  m.box(0, -0.08, -13.5, 13.7, 0.16, 13, T.stone, M.floor);
  m.box(0, 3.7, end, 13.7, 7.4, 0.6, T.wall, M.plaster);
  m.box(0, 2.82, end + 0.36, 8.9, 5.15, 0.17, T.blue, M.blue);
  for (const a of [-1, 1]) {
    m.box(a * 6.8, 3.72, -13.6, 0.45, 7.44, 12.2, T.wall, M.plaster);
    for (const z of [-11.1, -16.0, -18.8]) column(m, a * 4.52, z, 6.95);
    for (const X of [a * 3.22, a * 4.1]) {
      bevel(m, X, 2.88, end + 0.5, 0.12, 4.8, 0.15, T.gold, M.bronze, 0.01);
      for (let j = 0; j < 5; j++) rosette(m, X, 1.06 + j * 0.83, end + 0.6, 0.13, T.gold, M.bronze, 'wall', 8);
    }
  }
  for (let k = 0; k < 4; k++)
    bevel(m, 0.3, 0.125 + k * 0.24, -18.08 - k * 0.23, 4.2 - k * 0.47, 0.24, 2.72 - k * 0.4, T.stone, M.plaster, 0.04);
  const y = 0.98,
    z = -18.6,
    x = 0.3;
  // Rich, weathered panels and a small woven royal runner behind the portal.
  mat(m, 0.3, -14.1, 2.65, 5.15);
  for (const a of [-1, 1]) {
    const X = x + a * 2.12;
    bevel(m, X, 2.75, end + 0.57, 0.28, 4.98, 0.24, T.gold, M.bronze, 0.027);
    for (const Z of [-15.75, -18.1]) {
      const X = x + a * 2.31;
      bevel(m, X, 0.19, Z, 0.66, 0.37, 0.66, T.stone, M.plaster, 0.035);
      oilLamp(m, X, 0.37, Z, 1.19);
    }
  }
  for (let i = 0; i < 7; i++) rosette(m, x + (i - 3) * 0.62, 5.1, end + 0.53, 0.22, T.gold, M.bronze, 'wall', 12);

  bevel(m, x, y + 0.37, z, 1.59, 0.67, 1.24, T.wood, M.wood, 0.065);
  bevel(m, x, y + 0.76, z + 0.03, 1.53, 0.17, 1.15, rgb('8f4433'), M.cloth, 0.062);
  bevel(m, x, y + 1.67, z - 0.48, 1.6, 1.94, 0.25, T.darkBlue, M.blue, 0.07);
  for (const a of [-1, 1]) {
    bevel(m, x + a * 0.82, y + 1.73, z - 0.42, 0.15, 2.04, 0.25, T.gold, M.bronze, 0.027);
    bevel(m, x + a * 0.75, y + 1.15, z + 0.01, 0.19, 0.15, 1.25, T.gold, M.bronze, 0.025);
    bevel(m, x + a * 0.75, y + 0.95, z + 0.49, 0.19, 0.43, 0.2, T.gold, M.bronze, 0.025);
  }
  bevel(m, x, y + 2.66, z - 0.41, 1.91, 0.2, 0.32, T.gold, M.bronze, 0.028);
  rosette(m, x, y + 2.11, z - 0.325, 0.34, T.gold, M.bronze, 'wall', 12);
  for (const a of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      rosette(m, x + a * 0.54, y + 1.36 + i * 0.32, z - 0.321, 0.1, T.gold, M.bronze, 'wall', 8);
    m.ellipsoid(x + a * 0.75, y + 1.15, z + 0.59, 0.135, 0.13, 0.135, T.gold, M.bronze, -1, 0, 20, 10);
    bevel(m, x + a * 0.59, y + 0.15, z + 0.43, 0.18, 0.31, 0.19, T.gold, M.bronze, 0.035);
  }
  bevel(m, x, y + 0.18, z + 0.86, 1.15, 0.18, 0.54, T.wood, M.wood, 0.039);
  bevel(m, x, y + 0.27, z + 0.86, 1.13, 0.08, 0.52, rgb('91513a'), M.cloth, 0.025);
  // Low raised panels and sun-warmed decorative glazed masonry.
  for (const zz of [-10.8, -14.0, -17.0]) {
    for (const a of [-1, 1]) {
      m.box(a * 6.53, 0.95, zz, 0.13, 1.6, 2.9, T.blue, M.blue);
      m.box(a * 6.45, 1.78, zz, 0.15, 0.095, 2.96, T.gold, M.bronze);
    }
  }
}
export function buildScribalChamber(m: Mesh) {
  seed = 70921;
  resetPalaceProps(11576);
  // Individual worn paving slabs, broad threshold and distinct reed mats.
  m.box(0, -0.11, 2, 14.5, 0.2, 20.5, T.mortar, M.floor);
  for (let j = 0; j < 26; j++)
    for (let i = 0; i < 16; i++) {
      const x = -7.1 + (i + 0.5) * 0.887,
        z = -8 + (j + 0.5) * 0.79;
      m.box(x, 0.001 - rand() * 0.012, z, 0.877, 0.035, 0.779, tone(T.sand, 0.96 + 0.08 * rand()), M.floor);
    }
  const h = 6.6;
  m.box(-7.08, h / 2, 2, 0.34, h, 20, T.wall, M.plaster);
  // Right-hand opening extends to the front of the chamber, admitting
  // angled light across the nearest workstations.
  m.box(7.08, 1.15, 2, 0.34, 2.3, 20, T.wall, M.plaster);
  m.box(7.08, 6.29, 2, 0.34, 0.62, 20, T.wall, M.plaster);
  m.box(7.08, 4.12, -3.38, 0.34, 3.64, 9.25, T.wall, M.plaster);
  m.box(7.08, 4.12, 11.25, 0.34, 3.64, 1.5, T.wall, M.plaster);
  bevel(m, 6.95, 2.36, 5.5, 0.65, 0.2, 9.95, T.stone, M.plaster, 0.03);
  bevel(m, 6.96, 5.92, 5.5, 0.55, 0.2, 9.95, T.stone, M.plaster, 0.02);
  for (const z of [1.3, 5.1, 9.2]) {
    bevel(m, 6.95, 4.16, z, 0.37, 3.53, 0.24, T.wood, M.wood, 0.025);
    bevel(m, 6.94, 2.49, z, 0.44, 0.14, 0.32, T.wood, M.wood, 0.018);
  }
  for (const a of [-1, 1]) {
    m.box(a * 6.87, 0.91, 2, 0.15, 1.6, 20, T.blue, M.blue);
    m.box(a * 6.76, 1.77, 2, 0.14, 0.1, 20, T.gold, M.bronze);
    m.box(a * 6.78, 0.12, 2, 0.32, 0.24, 20, T.stone, M.plaster);
    for (const z of [-5.7, -0.8, 4.6, 9.6]) column(m, a * 6.23, z, h - 0.13);
    // A continuous band of raised brickwork and rosettes ties together
    // the modest training room and the royal palace architecture.
    for (const z of [-3.29, 1.88, 7.1]) {
      m.box(a * 6.76, 1.48, z, 0.145, 0.3, 4.5, T.darkBlue, M.blue);
      for (let i = 0; i < 8; i++) {
        const z0 = z - 2.0 + i * 0.57;
        const P = (r: number, t: number, h: number) => [a * (6.65 - h), 1.48 + r * Math.sin(t), z0 + r * Math.cos(t)];
        for (let k = 0; k < 8; k++) {
          const t = (k * TAU) / 8;
          m.tri(P(0.035, t, 0.012), P(0.11, t - 0.29, 0.022), P(0.158, t, 0.006), T.gold, M.bronze);
          m.tri(P(0.035, t, 0.012), P(0.158, t, 0.006), P(0.11, t + 0.29, 0.022), T.gold, M.bronze);
        }
      }
    }
  }
  portal(m, -7.68);
  court(m);
  shelves(m, -4.67, -6.84);
  shelves(m, 5.05, -6.84);
  let start = m.v.length;
  station(m, 2.4, 2.0, true, 0);
  rotateLast(m, start, 2.4, 2.0, -0.16);
  start = m.v.length;
  station(m, -2.43, 2.0, false, 1);
  rotateLast(m, start, -2.43, 2.0, 0.13);
  start = m.v.length;
  station(m, 2.4, -2.32, false, 2);
  rotateLast(m, start, 2.4, -2.32, 0.09);
  start = m.v.length;
  station(m, -2.43, -2.32, false, 3);
  rotateLast(m, start, -2.43, -2.32, -0.1);
  // Additional empty workshop supplies, visible on the perimeter.
  for (const a of [-1, 1])
    for (const z of [-5.6, 0.2]) {
      const x = a * 5.9;
      m.lathe(
        x,
        0,
        z,
        [
          [0, 0],
          [0.29, 0.02],
          [0.36, 0.1],
          [0.46, 0.39],
          [0.47, 0.57],
          [0.42, 0.76],
          [0.3, 0.88],
          [0.26, 1.04],
          [0.3, 1.14],
          [0.28, 1.18],
          [0.25, 1.16],
          [0.24, 1.03],
          [0.24, 0.91],
          [0.3, 0.76],
        ],
        clayPalette[a === 1 ? 0 : 3],
        M.clay,
        -1,
        52,
      );
      for (const y of [0.36, 0.66, 0.87, 1.1])
        ring(m, x, y, z, y < 0.72 ? 0.448 : y < 1 ? 0.31 : 0.28, 0.012, tone(T.clay, 0.78), M.clay, 42);
    }
  for (const a of [-1, 1]) {
    const x = a * 5.74,
      z = -4.45;
    oilLamp(m, x, 2.45, z, 0.76);
    bevel(m, x, 2.34, z, 0.53, 0.2, 0.51, T.stone, M.plaster, 0.024);
    m.box(x, 1.99, z, 0.22, 0.65, 0.22, T.stone, M.plaster);
  }
  // Roof and cedar ceiling beams occlude the sky but not the directional
  // shadow pass from the physical window. Court has its own warm fill.
  m.banquetShadowCount = m.v.length / 11;
  m.box(0, 6.79, 2.0, 14.5, 0.42, 20, T.end, M.wood);
  for (let j = 0; j < 12; j++) {
    const z = -7.3 + j * 1.58;
    bevel(m, 0, 6.49, z, 14.1, 0.35, 0.24, T.wood, M.wood, 0.035);
  }
  for (const a of [-1, 1]) bevel(m, a * 5.09, 6.38, 2.0, 0.35, 0.38, 19.7, T.wood, M.wood, 0.034);
  m.box(0, 7.47, -13.6, 14.2, 0.35, 12.3, T.wood, M.wood);
}
