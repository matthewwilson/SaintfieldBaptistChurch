/* Study 5 – an original, atmospheric interpretation of Daniel's dwelling
   and the city at night. Not a literal reconstruction of his home or a
   representation of the divine revelation. All visible props are 3D. */

import type { Mesh } from '../core/mesh.js';
import { bevel, ring, rosette } from './banquet.js';

const PI = Math.PI,
  TAU = PI * 2;
const rgb = (h: string) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const C = {
  adobe: rgb('aa8d6d'),
  mortar: rgb('8b755f'),
  stone: rgb('ac997e'),
  brick: rgb('ae8b68'),
  worn: rgb('a28a6d'),
  earth: rgb('8c775e'),
  reed: rgb('baa87d'),
  ochre: rgb('ac8661'),
  rust: rgb('93634b'),
  blue: rgb('315375'),
  blueDark: rgb('263c54'),
  wood: rgb('705140'),
  clay: rgb('aa795a'),
  pot: rgb('9c7457'),
  leaf: rgb('687356'),
  bark: rgb('8b7560'),
  lamp: rgb('ffbb64'),
  dark: rgb('2d2621'),
  white: rgb('d7be96'),
};
const SKY = 32,
  ADOBE = 33,
  FLOOR = 34,
  FIBRE = 35,
  CLAY = 36,
  WOOD = 37,
  GLOW = 38,
  LEAF = 39,
  WATER = 40,
  STONE = 41,
  GLAZE = 42,
  FLAME = 8;
let seed = 82917;
const rand = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const tone = (c: number[], k: number) => c.map((v) => Math.min(1, v * k));
const unit = (a: number[]) => {
  const l = Math.hypot(...a) || 1;
  return a.map((x) => x / l);
};
const sub = (a: number[], b: number[]) => a.map((v, i) => v - b[i]);
function trim(m: Mesh, x: number, y: number, z: number, w: number, h: number, d: number, c = C.stone, b = 0.03) {
  bevel(m, x, y, z, w, h, d, c, STONE, b);
}
function brickWall(
  m: Mesh,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c = C.adobe,
  detail = true,
) {
  // Mortar core, then worn bevelled courses of sun-dried masonry.
  m.box(x, y + h / 2, z, w, h, d, C.mortar, ADOBE);
  if (!detail) return;
  const n = Math.ceil(h / 0.26),
    hh = h / n,
    columns = Math.ceil(w / 0.68),
    ww = w / columns;
  for (let j = 0; j < n; j++) {
    const offset = j % 2 ? ww * 0.5 : 0;
    for (let k = -1; k < columns; k++) {
      const l = Math.max(-w / 2, -w / 2 + k * ww + offset),
        r = Math.min(w / 2, -w / 2 + (k + 1) * ww + offset);
      if (r - l < 0.06) continue;
      const col = tone(c, 0.9 + rand() * 0.17);
      // Identifiable mortar joints, irregular face and rounded corners.
      bevel(
        m,
        x + (l + r) / 2,
        y + (j + 0.5) * hh,
        z + d / 2 + 0.021,
        r - l - 0.015,
        hh - 0.012,
        0.075,
        col,
        ADOBE,
        0.009,
      );
    }
  }
}
function returnWall(m: Mesh, x: number, y: number, z: number, d: number, h: number, w: number, c = C.adobe) {
  const start = m.v.length;
  brickWall(m, 0, y, 0, d, h, w, c);
  for (let i = start; i < m.v.length; i += 11) {
    const xx = m.v[i],
      zz = m.v[i + 2],
      nx = m.v[i + 3],
      nz = m.v[i + 5];
    m.v[i] = x - zz;
    m.v[i + 2] = z + xx;
    m.v[i + 3] = -nz;
    m.v[i + 5] = nx;
  }
}
function mat(m: Mesh, x: number, z: number, w: number, d: number, angle: number, index: number) {
  const cs = Math.cos(angle),
    sn = Math.sin(angle);
  const X = (u: number, v: number, y: number) => [x + u * cs + v * sn, y, z - u * sn + v * cs];
  // Rounded edges, actual interwoven bands, subtle unevenness and fraying.
  const nx = 34,
    nz = 46,
    base = index === 2 ? rgb('a59272') : index === 1 ? rgb('b19b78') : C.reed,
    edge = index % 2 ? C.rust : rgb('66665a');
  const P = (i: number, j: number) => {
    const u = w * (i / nx - 0.5),
      v = d * (j / nz - 0.5);
    const curling =
      index === 0 ? 0.075 * Math.max(0, (i / nx - 0.82) / 0.18) ** 2 * Math.max(0, (j / nz - 0.78) / 0.22) ** 2 : 0;
    const y = 0.05 + 0.005 * Math.sin(i * 0.95 + j * 0.68) + 0.006 * Math.cos(j * 0.53 - i * 0.42) + curling;
    return X(u, v, y);
  };
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const border = i < 2 || i >= nx - 2 || j < 3 || j >= nz - 3,
        stripe = j === 4 || j === nz - 5 || i === 3 || i === nx - 4 || (index === 2 && (j === 12 || j === nz - 13));
      const col = tone(border ? edge : stripe ? C.ochre : base, 0.95 + 0.09 * rand());
      m.quad(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), col, FIBRE);
    }
  // Each woven warp ridge is separate geometry, leaving an undulating
  // surface rather than a flat carpet graphic.
  for (let i = 0; i < 94; i++) {
    const u = w * ((i + 0.5) / 94 - 0.5);
    for (let j = 0; j < 25; j++) {
      const a = (j / 25 - 0.5) * d,
        b = ((j + 1) / 25 - 0.5) * d;
      const y = 0.064 + 0.003 * Math.sin(j * 2 + i * 1.9),
        c = tone(base, 0.94 + 0.1 * rand());
      m.quad(X(u - 0.004, a, y), X(u - 0.004, b, y), X(u + 0.004, b, y + 0.002), X(u + 0.004, a, y + 0.002), c, FIBRE);
    }
    for (const s of [-1, 1]) {
      const len = 0.056 + rand() * 0.1,
        off = (rand() - 0.5) * 0.035;
      m.taperBetween(
        X(u, (s * d) / 2, 0.045),
        X(u + off, s * (d / 2 + len), 0.025 + rand() * 0.009),
        0.0045,
        0.0019,
        tone(base, 0.87 + 0.23 * rand()),
        FIBRE,
        -1,
        4,
      );
    }
  }
}
function jar(m: Mesh, x: number, y: number, z: number, s: number, col = C.pot, lod = false) {
  const p = [
    [0, 0],
    [0.22, 0.006],
    [0.27, 0.025],
    [0.28, 0.065],
    [0.34, 0.12],
    [0.43, 0.2],
    [0.48, 0.32],
    [0.52, 0.47],
    [0.53, 0.58],
    [0.52, 0.69],
    [0.48, 0.81],
    [0.41, 0.92],
    [0.33, 0.99],
    [0.245, 1.04],
    [0.202, 1.1],
    [0.195, 1.17],
    [0.235, 1.2],
    [0.258, 1.24],
    [0.25, 1.27],
    [0.229, 1.27],
    [0.209, 1.23],
    [0.194, 1.18],
    [0.178, 1.1],
    [0.21, 1.031],
    [0.28, 0.97],
    [0.34, 0.88],
    [0.36, 0.76],
    [0.36, 0.56],
    [0.18, 0.12],
    [0, 0.08],
  ].map(([r, h]) => [r * s, h * s]);
  m.lathe(x, y, z, lod ? p.filter((_, i) => i % 2 === 0 || i === p.length - 1) : p, col, CLAY, -1, lod ? 18 : 64);
  for (const [r, h] of [
    [0.278, 0.06],
    [0.488, 0.337],
    [0.527, 0.62],
    [0.244, 1.225],
  ])
    ring(m, x, y + h * s, z, r * s, 0.007 * s, tone(col, 0.88), CLAY, lod ? 14 : 56);
  // Two ear handles swept from the shoulder; individually curved segments.
  for (const a of [-1, 1]) {
    let prior = [x + a * 0.22 * s, y + 1.08 * s, z];
    for (let i = 1; i <= (lod ? 7 : 16); i++) {
      const t = i / (lod ? 7 : 16);
      const next = [x + a * (0.22 + 0.42 * Math.sin(t * PI) + 0.16 * t) * s, y + (1.08 - 0.4 * t) * s, z];
      m.taperBetween(prior, next, 0.046 * s, 0.047 * s, tone(col, 0.97), CLAY, -1, lod ? 6 : 12);
      prior = next;
    }
  }
}
function bowl(m: Mesh, x: number, y: number, z: number, s: number, col: number[]) {
  m.lathe(
    x,
    y,
    z,
    [
      [0, 0],
      [0.2, 0.015],
      [0.24, 0.03],
      [0.29, 0.09],
      [0.35, 0.16],
      [0.39, 0.22],
      [0.4, 0.25],
      [0.41, 0.27],
      [0.395, 0.283],
      [0.376, 0.279],
      [0.366, 0.249],
      [0.33, 0.175],
      [0.27, 0.1],
      [0.2, 0.06],
      [0, 0.054],
    ].map(([r, h]) => [r * s, h * s]),
    col,
    CLAY,
    -1,
    56,
  );
  ring(m, x, y + 0.264 * s, z, 0.394 * s, 0.008 * s, tone(col, 0.87), CLAY, 48);
}
function lamp(m: Mesh, x: number, y: number, z: number, s = 1, angle = 0) {
  // Hand-pinched terracotta saucer, hollow oil basin and tapering spout.
  const ca = Math.cos(angle),
    sa = Math.sin(angle);
  const P = (r: number, a: number, h: number) => {
    const elong = 1 + 0.47 * Math.max(0, Math.cos(a)) ** 7;
    const X = r * Math.cos(a) * elong,
      Z = r * Math.sin(a) * 0.86;
    return [x + s * (X * ca + Z * sa), y + s * h, z + s * (-X * sa + Z * ca)];
  };
  const prof = [
    [0.0, 0],
    [0.115, 0.004],
    [0.19, 0.027],
    [0.25, 0.066],
    [0.28, 0.112],
    [0.29, 0.154],
    [0.285, 0.175],
    [0.266, 0.183],
    [0.249, 0.166],
    [0.237, 0.126],
    [0.195, 0.084],
    [0.1, 0.062],
    [0, 0.061],
  ];
  const N = 68,
    pts = prof.map(([r, h], j) =>
      Array.from({ length: N }, (_, i) => {
        const a = (i / N) * TAU;
        const nos = 1 + 0.011 * Math.sin(a * 6 + j * 0.22) + 0.007 * Math.cos(a * 11);
        return P(r * nos, a, h + 0.003 * Math.sin(a * 9));
      }),
    );
  for (let j = 0; j < prof.length - 1; j++)
    for (let i = 0; i < N; i++) {
      const k = (i + 1) % N,
        c = tone(C.clay, j >= 7 ? 0.81 : 0.96 + 0.08 * rand());
      m.quad(pts[j][i], pts[j][k], pts[j + 1][k], pts[j + 1][i], c, CLAY);
    }
  // Dark oil surface below the lip. The wick curls up at the spout.
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TAU,
      b = ((i + 1) / 48) * TAU;
    m.tri(P(0, 0, 0.113), P(0.217, a, 0.113), P(0.217, b, 0.113), rgb('514331'), WATER);
  }
  const point = (u: number, h: number) => [x + s * u * ca, y + s * h, z - s * u * sa];
  for (let i = 0; i < 8; i++) {
    const a = i / 8,
      b = (i + 1) / 8;
    m.taperBetween(
      point(0.3 + a * 0.12, 0.118 + a * a * 0.088),
      point(0.3 + b * 0.12, 0.118 + b * b * 0.088),
      0.017 * s,
      0.013 * s,
      rgb('332519'),
      FIBRE,
      -1,
      8,
    );
  }
  const f = point(0.425, 0.208),
    n = 22;
  // A pointed, asymmetric luminous envelope with an inner white-yellow core.
  // vPart is normalised height, enabling gentle flame-tip movement.
  const profile = Array.from({ length: 18 }, (_, i) => {
    const t = i / 17;
    return [0.048 * Math.sin(PI * t) ** 0.81 * (1 - 0.25 * t) * s, 0.255 * s * t];
  });
  const fp = (t: number, a: number) => {
    const [r, h] = profile[t];
    return [f[0] + r * Math.cos(a) + h * h * 0.42, f[1] + h, f[2] + r * 0.73 * Math.sin(a)];
  };
  for (let i = 0; i < 17; i++)
    for (let j = 0; j < n; j++) {
      const a = (j / n) * TAU,
        b = ((j + 1) / n) * TAU;
      const t = i / 17,
        c = t < 0.12 ? rgb('ff9f43') : t < 0.73 ? rgb('ffe19a') : rgb('ffc46c');
      m.quad(fp(i, a), fp(i, b), fp(i + 1, b), fp(i + 1, a), c, FLAME);
    }
  m.ellipsoid(
    f[0],
    f[1] + 0.08 * s,
    f[2] + 0.005 * s,
    0.031 * s,
    0.076 * s,
    0.022 * s,
    rgb('fff1be'),
    FLAME,
    -1,
    0,
    16,
    10,
  );
}
function lowStand(m: Mesh, x: number, z: number, h = 0.43) {
  // A modest low stand of unfired bricks with a worn stone cap.
  for (let k = 0; k < 2; k++)
    for (const a of [-1, 1])
      m.box(x + a * 0.18, (k + 0.5) * h * 0.39, z, 0.34, h * 0.38, 0.55, tone(C.brick, 0.89 + 0.13 * rand()), ADOBE);
  trim(m, x, h - 0.04, z, 0.84, 0.13, 0.68, C.stone, 0.026);
}
function roofHouse(m: Mesh) {
  // Elevated private dwelling: open-air courtyard framed by the adobe home.
  m.box(0, -3.35, 2.0, 14.4, 6.65, 13.1, C.adobe, ADOBE);
  m.box(0, -0.17, 2, 14.7, 0.33, 13.3, C.stone, STONE);
  m.box(0, -0.009, 2, 14.4, 0.038, 13.1, C.earth, FLOOR);
  // Individually weathered, irregular paving stones with bevelled corners.
  // Rows have different depths and staggered joins instead of a modern tile grid.
  for (let J = 0, Z = -4.41; Z < 8.45; J++) {
    const D = Math.min(8.45 - Z, 0.67 + rand() * 0.34);
    for (let i = 0, X = -7.13; X < 7.13; i++) {
      const W = Math.min(7.13 - X, 0.53 + rand() * 0.53),
        x = X + W / 2,
        z = Z + D / 2;
      const Y = 0.016 - rand() * 0.017,
        c = tone(C.stone, 0.93 + 0.15 * rand());
      const p = [
        [-0.5 * W + 0.035, -0.5 * D],
        [0.5 * W - 0.027, -0.5 * D],
        [0.5 * W, -0.5 * D + 0.035],
        [0.5 * W, 0.5 * D - 0.04],
        [0.5 * W - 0.038, 0.5 * D],
        [-0.5 * W + 0.041, 0.5 * D],
        [-0.5 * W, 0.5 * D - 0.05],
        [-0.5 * W, -0.5 * D + 0.04],
      ].map(([a, b]) => [x + a * 0.976, Y + 0.012 + rand() * 0.006, z + b * 0.976]);
      for (let k = 1; k < 7; k++) m.tri(p[0], p[k + 1], p[k], c, FLOOR);
      for (let k = 0; k < 8; k++) {
        const q = p[(k + 1) % 8];
        m.quad(p[k], q, [q[0], -0.016, q[2]], [p[k][0], -0.016, p[k][2]], tone(c, 0.83), FLOOR);
      }
      X += W;
    }
    Z += D;
  }
  // Low roof parapet preserves the real city vista while giving near/far parallax.
  brickWall(m, 0, 0, -4.45, 14.4, 0.76, 0.37, C.adobe);
  trim(m, 0, 0.79, -4.45, 14.55, 0.15, 0.52, C.stone, 0.028);
  for (const a of [-1, 1]) {
    returnWall(m, a * 7.02, 0, 1.95, 13.1, 0.94, 0.4, C.adobe);
    trim(m, a * 7.02, 0.98, 1.95, 0.51, 0.15, 13.24, C.stone, 0.027);
  }
  // Sheltered portion of the home to the left. Split walls form a genuine
  // doorway, and a small timber lattice overlooks the courtyard.
  brickWall(m, -5.7, 0, -1.26, 3.0, 3.43, 0.45, tone(C.adobe, 0.93));
  brickWall(m, -3.08, 0, -1.26, 0.73, 3.43, 0.45, tone(C.adobe, 0.96));
  trim(m, -4.03, 2.73, -1.26, 1.31, 0.29, 0.54, C.wood, 0.023);
  m.box(-4.03, 3.19, -1.26, 1.54, 0.55, 0.45, C.adobe, ADOBE);
  returnWall(m, -7.0, 0, 2.0, 6.45, 3.43, 0.44, C.adobe);
  m.box(-5.11, 3.49, 1.12, 4.13, 0.28, 5.4, C.earth, ADOBE);
  // Door leaf, at an angle behind the lintel; dark interior has real depth.
  for (let i = 0; i < 5; i++)
    m.box(-4.65 + 0.045 * i, 1.17, -1.76 + i * 0.21, 0.09, 2.31, 0.22, tone(C.wood, 0.92 + 0.13 * rand()), WOOD);
  for (const Y of [0.55, 1.87]) m.box(-4.52, Y, -1.33, 0.105, 0.13, 0.9, C.wood, WOOD);
  m.box(-5.19, 1.21, -2.64, 3.55, 2.45, 0.28, rgb('46392f'), ADOBE);
  // Coarse reed canopy on irregular timber beams, not a palace ceiling.
  for (let i = 0; i < 10; i++) {
    const z = -0.92 + i * 0.44;
    m.taperBetween([-6.95, 3.43, z], [-2.57, 3.3, z], 0.095, 0.061, C.wood, WOOD, -1, 10);
  }
  for (let i = 0; i < 58; i++) {
    const X = -6.96 + i * 0.076;
    m.taperBetween(
      [X, 3.48, -1.08],
      [X + 0.03, 3.38, 3.46],
      0.024,
      0.019,
      tone(C.reed, 0.9 + 0.2 * rand()),
      WOOD,
      -1,
      6,
    );
  }
  for (const z of [-0.85, 3.31]) {
    m.taperBetween([-2.65, 0, z], [-2.6, 3.42, z], 0.108, 0.083, C.wood, WOOD, -1, 10);
    // Cord wrapping at the post joint.
    for (let j = 0; j < 7; j++) ring(m, -2.6, 3.28 + j * 0.015, z, 0.09, 0.006, tone(C.reed, 0.74), FIBRE, 20);
  }
  // Four simple floor places arranged to leave room in the middle.
  mat(m, 1.23, 2.11, 1.65, 2.16, -0.14, 0);
  mat(m, 1.21, -1.72, 1.47, 1.98, 0.08, 1);
  mat(m, -1.04, 0.22, 1.59, 2.13, PI * 0.48, 2);
  mat(m, 3.43, 0.23, 1.57, 2.1, PI * 0.53, 3);
  // Household items rather than ceremonial objects.
  lowStand(m, 1.23, 0.22, 0.39);
  lamp(m, 1.23, 0.43, 0.22, 1.13, 2.55);
  lowStand(m, -1.24, -2.54, 0.31);
  lamp(m, -1.24, 0.35, -2.54, 0.83, 0.38);
  trim(m, -4.75, 0.28, -0.42, 0.71, 0.56, 0.58, C.stone, 0.035);
  lamp(m, -4.75, 0.56, -0.42, 0.75, 0.22);
  trim(m, 4.87, 0.15, -2.65, 0.89, 0.3, 0.79, C.stone, 0.035);
  lamp(m, 4.87, 0.305, -2.65, 0.88, 2.85);
  jar(m, 5.61, 0.025, -1.64, 1.07, C.pot);
  jar(m, 6.05, 0.024, -0.45, 0.78, tone(C.pot, 0.86));
  bowl(m, 4.12, 0.025, 2.31, 0.87, tone(C.clay, 1.02));
  // Small folded linen and a corded basket in the shelter.
  for (let i = 0; i < 5; i++)
    bevel(
      m,
      -5.5,
      0.16 + i * 0.033,
      1.65,
      0.8 - i * 0.035,
      0.06,
      0.54 - i * 0.018,
      tone(C.reed, 0.95 + i * 0.018),
      FIBRE,
      0.02,
    );
  jar(m, -5.58, 0.025, 2.78, 1.27, tone(C.clay, 0.89));
  jar(m, -6.18, 0.025, 3.72, 0.69, tone(C.clay, 1.08));
  // Modest wooden bench; hand-shaped legs and dowels.
  bevel(m, -4.75, 0.47, 3.3, 1.55, 0.115, 0.58, C.wood, WOOD, 0.025);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) bevel(m, -4.75 + a * 0.58, 0.21, 3.3 + b * 0.18, 0.14, 0.42, 0.14, C.wood, WOOD, 0.017);
  for (const Y of [0.16, 0.32]) bevel(m, -4.75, Y, 3.3, 1.3, 0.075, 0.1, C.wood, WOOD, 0.009);
  // Low steps down from the far side of the terrace, mostly seen on orbit.
  for (let i = 0; i < 8; i++) trim(m, 6.8, (-i - 0.5) * 0.3, 6.9 + i * 0.31, 1.42, 0.3, 0.66, C.stone, 0.024);
}
const CITY_Y = -6.64;
function aperture(m: Mesh, x: number, y: number, z: number, w: number, h: number, lit: boolean, depth = 0.09) {
  // Recessed opening and irregular ledge; tiny amber core, never a neon window.
  m.box(x, y, z, w + 0.12, h + 0.14, depth, C.wood, WOOD);
  m.box(x, y, z + 0.055, w, h, 0.035, C.dark, WOOD);
  m.box(x, y - h / 2 - 0.065, z + 0.1, w + 0.22, 0.12, 0.2, C.stone, STONE);
  if (lit) {
    const col = rgb('ac6d3c');
    m.box(x, y - h * 0.18, z + 0.084, w * 0.72, h * 0.51, 0.014, col, GLOW);
    m.box(x - w * 0.13, y - h * 0.3, z + 0.096, w * 0.14, h * 0.24, 0.016, rgb('ffd194'), GLOW);
    if (w > 0.65) m.box(x + 0.09, y, z + 0.108, 0.052, h, 0.065, C.wood, WOOD);
  }
}
function house(m: Mesh, x: number, z: number, w: number, d: number, h: number, lod: number) {
  const c = tone(C.adobe, 0.73 + 0.27 * rand()),
    Y = CITY_Y;
  m.box(x, Y + h / 2, z, w, h, d, c, ADOBE);
  m.box(x, Y + h + 0.035, z, w + 0.15, 0.14, d + 0.14, tone(C.stone, 0.83 + 0.13 * rand()), STONE);
  const real = lod < 2;
  for (const a of [-1, 1]) {
    m.box(x + a * (w / 2 - 0.12), Y + h + 0.29, z, 0.25, 0.55, d + 0.12, c, ADOBE);
    m.box(x, Y + h + 0.29, z + a * (d / 2 - 0.12), w, 0.55, 0.25, c, ADOBE);
  }
  // Smaller upper storey, open roof terraces and roof beams.
  if (rand() < 0.61) {
    const ww = w * (0.37 + rand() * 0.22),
      dd = d * (0.4 + rand() * 0.21),
      H = 0.9 + rand() * 1.8,
      xx = x + (rand() - 0.5) * (w - ww) * 0.8,
      zz = z + (rand() - 0.5) * (d - dd) * 0.8;
    m.box(xx, Y + h + H / 2, zz, ww, H, dd, tone(c, 0.94 + 0.13 * rand()), ADOBE);
    m.box(xx, Y + h + H + 0.07, zz, ww + 0.14, 0.14, dd + 0.13, C.stone, STONE);
    if (real)
      aperture(
        m,
        xx,
        Y + h + H * 0.49,
        zz + dd / 2 + 0.01,
        Math.min(0.72, ww * 0.27),
        0.55 + rand() * 0.25,
        rand() < 0.43,
      );
  }
  const n = Math.max(1, Math.floor(w / 1.7));
  for (let i = 0; i < n; i++) {
    const X = x - w / 2 + ((i + 0.5) * w) / n,
      Y2 = Y + h * 0.57;
    const lit = rand() < 0.41;
    if (real) aperture(m, X, Y2, z + d / 2 + 0.012, 0.45 + rand() * 0.22, 0.59 + rand() * 0.2, lit);
    else if (lit) m.box(X, Y2, z + d / 2 + 0.025, 0.27, 0.4, 0.045, rgb('c6955d'), GLOW);
  }
  if (real) {
    aperture(m, x + w * 0.18, Y + 1.0, z + d / 2 + 0.02, 0.72, 1.8, rand() < 0.24);
    if (lod === 0) {
      for (let i = 0; i < Math.ceil(w / 0.65); i++)
        m.taperBetween(
          [x - w / 2 + 0.25 + i * 0.62, Y + h - 0.35, z + d / 2 - 0.07],
          [x - w / 2 + 0.25 + i * 0.62, Y + h - 0.35, z + d / 2 + 0.26],
          0.05,
          0.05,
          C.wood,
          WOOD,
          -1,
          6,
        );
      // Some rooftop jars, parapet spouts and reed shade.
      if (rand() < 0.52) jar(m, x + w * 0.2, Y + h + 0.11, z - d * 0.22, 0.52, tone(C.pot, 0.8), true);
      if (rand() < 0.46) {
        const xx = x - w * 0.28,
          zz = z + d * 0.2;
        m.box(xx, Y + h + 0.74, zz, 1.29, 0.16, 1.04, C.reed, FIBRE);
        for (const a of [-1, 1]) m.box(xx + a * 0.52, Y + h + 0.39, zz - 0.36, 0.1, 0.74, 0.1, C.wood, WOOD);
        for (let k = 0; k < 7; k++)
          m.taperBetween(
            [xx - 0.6 + k * 0.19, Y + h + 0.83, zz - 0.51],
            [xx - 0.6 + k * 0.19, Y + h + 0.81, zz + 0.52],
            0.032,
            0.028,
            C.wood,
            WOOD,
            -1,
            5,
          );
      }
      // Recessed evening light by the roof access. The little amber part
      // is merely the lamp aperture, surrounded by a dark clay bezel.
      if (rand() < 0.35) {
        const X = x + w * 0.31,
          Z = z + d / 2 + 0.02;
        m.box(X, Y + h + 0.23, Z, 0.27, 0.16, 0.13, C.dark, WOOD);
        m.box(X, Y + h + 0.25, Z + 0.078, 0.14, 0.1, 0.023, rgb('c68b4c'), GLOW);
      }
    }
  }
}
function battlement(m: Mesh, x: number, y: number, z: number, w: number, d: number, c: number[], step = 0.85) {
  for (let i = 0; i < Math.floor(w / step); i++) {
    const X = x - w / 2 + (i + 0.5) * step;
    for (const a of [-1, 1]) m.box(X, y + 0.34, z + a * (d / 2 - 0.18), step * 0.56, 0.65, 0.4, c, ADOBE);
  }
  for (let j = 1; j < Math.floor(d / step) - 1; j++)
    for (const a of [-1, 1])
      m.box(x + a * (w / 2 - 0.18), y + 0.34, z - d / 2 + (j + 0.5) * step, 0.4, 0.65, step * 0.56, c, ADOBE);
}
function tower(m: Mesh, x: number, z: number, w: number, d: number, h: number, blue = false) {
  const y = CITY_Y,
    col = blue ? C.blue : C.brick,
    ma = blue ? GLAZE : ADOBE;
  m.box(x, y + h / 2, z, w, h, d, col, ma);
  m.box(x, y + 0.45, z, w + 0.26, 0.9, d + 0.26, C.stone, STONE);
  m.box(x, y + h - 0.34, z, w + 0.28, 0.27, d + 0.29, blue ? C.blueDark : C.stone, ma);
  for (const a of [-1, 1]) {
    // Buttresses and vertical recessed panels make the profile recognisable.
    m.box(x + a * (w / 2 - 0.36), y + h * 0.5, z + d / 2 + 0.12, 0.52, h - 0.46, 0.43, col, ma);
    m.box(x + a * (w / 2 - 0.58), y + h * 0.47, z + d / 2 + 0.36, 0.095, h * 0.79, 0.13, C.ochre, STONE);
  }
  for (const yy of [y + h * 0.32, y + h * 0.62, y + h * 0.88])
    m.box(x, yy, z + d / 2 + 0.15, w - 0.72, 0.075, 0.16, blue ? C.ochre : C.stone, STONE);
  battlement(m, x, y + h, z, w + 0.1, d + 0.15, col, w > 6 ? 1.24 : 0.98);
  if (blue) {
    for (let i = 0; i < Math.floor(w / 0.98); i++) {
      const X = x - w / 2 + (i + 0.5) * 0.98;
      m.box(X, y + h + 0.68, z + d / 2 - 0.18, 0.37, 0.27, 0.42, C.blue, GLAZE);
      m.box(X, y + h + 0.84, z + d / 2 - 0.18, 0.23, 0.12, 0.38, C.blue, GLAZE);
    }
  }
  for (let i = 0; i < 3; i++)
    if (rand() < 0.72) aperture(m, x + (i - 1) * w * 0.22, y + h * 0.71, z + d / 2 + 0.06, 0.44, 1.16, rand() < 0.6);
}
function cityGate(m: Mesh, x: number, z: number, s: number) {
  // Fortification opening, aligned to the avenue; actual passage through
  // two towers. A curved arch conceals the masonry above the entry.
  const w = 5.4 * s,
    d = 5.2 * s,
    h = 9.3 * s,
    r = 1.9 * s,
    Y = CITY_Y;
  for (const a of [-1, 1]) {
    const X = x + a * 4 * s,
      F = z + d / 2 + 0.24 * s;
    tower(m, X, z, w, d, h, true);
    for (let row = 0; row < 3; row++) {
      const Y = CITY_Y + (2.15 + row * 2.12) * s;
      m.box(X, Y, F, 3.35 * s, 1.08 * s, 0.14 * s, C.blueDark, GLAZE);
      for (let i = -2; i <= 2; i++) rosette(m, X + i * 0.58 * s, Y, F + 0.085 * s, 0.21 * s, C.ochre, STONE, 'wall', 8);
      for (const k of [-1, 1]) m.box(X, Y + k * 0.55 * s, F + 0.08 * s, 3.48 * s, 0.075 * s, 0.11 * s, C.ochre, STONE);
    }
    m.box(X, CITY_Y + 9.33 * s, F - 0.08 * s, w + 0.16 * s, 0.19 * s, 0.22 * s, C.ochre, STONE);
    const gx = X - a * 1.53 * s;
    m.box(gx, CITY_Y + 3.12 * s, F + 0.3 * s, 0.25 * s, 0.34 * s, 0.13 * s, rgb('f3bc76'), GLOW);
    m.box(gx, CITY_Y + 2.87 * s, F + 0.27 * s, 0.45 * s, 0.17 * s, 0.25 * s, C.stone, STONE);
  }
  const spring = Y + 3.7 * s;
  for (const a of [-1, 1]) m.box(x + a * (r + 0.34 * s), Y + 1.85 * s, z, 0.66 * s, 3.7 * s, 2.1 * s, C.blue, GLAZE);
  for (let i = 0; i < 19; i++) {
    const a = (i * PI) / 19,
      b = ((i + 1) * PI) / 19,
      pt = (rr: number, t: number, zz: number) => [x + rr * Math.cos(t), spring + rr * Math.sin(t), z + zz];
    const p = [
      pt(r, a, 1.08 * s),
      pt(r, b, 1.08 * s),
      pt(r + 0.32 * s, b, 1.08 * s),
      pt(r + 0.32 * s, a, 1.08 * s),
      pt(r, a, -1.08 * s),
      pt(r, b, -1.08 * s),
      pt(r + 0.32 * s, b, -1.08 * s),
      pt(r + 0.32 * s, a, -1.08 * s),
    ];
    for (const f of [
      [0, 1, 2, 3],
      [4, 7, 6, 5],
      [0, 4, 5, 1],
      [3, 2, 6, 7],
      [0, 3, 7, 4],
      [1, 5, 6, 2],
    ])
      m.quad(p[f[0]], p[f[1]], p[f[2]], p[f[3]], tone(C.blue, 0.92 + 0.16 * rand()), GLAZE);
    m.quad(
      pt(r + 0.32 * s, a, 1.04 * s),
      pt(r + 0.32 * s, b, 1.04 * s),
      [x + (r + 0.32 * s) * Math.cos(b), Y + 6.9 * s, z + 1.04 * s],
      [x + (r + 0.32 * s) * Math.cos(a), Y + 6.9 * s, z + 1.04 * s],
      C.blue,
      GLAZE,
    );
  }
  m.box(x, Y + 6.98 * s, z, 4.8 * s, 0.32 * s, 2.35 * s, C.blueDark, GLAZE);
  for (let i = -2; i <= 2; i++) m.box(x + i * 0.83 * s, Y + 7.37 * s, z, 0.47 * s, 0.52 * s, 2.09 * s, C.blue, GLAZE);
}
function ziggurat(m: Mesh, x: number, z: number, s: number) {
  const y = CITY_Y,
    baseW = 27 * s,
    baseD = 21.1 * s;
  let H = y;
  for (let k = 0; k < 6; k++) {
    const w = baseW - k * 3.52 * s,
      d = baseD - k * 2.74 * s,
      h = (2.85 - 0.17 * k) * s,
      cc = tone(C.brick, 0.88 + 0.018 * k);
    m.box(x, H + h / 2, z, w, h, d, cc, ADOBE);
    m.box(x, H + h - 0.1 * s, z, w + 0.25 * s, 0.3 * s, d + 0.25 * s, C.stone, STONE);
    for (const a of [-1, 1])
      for (let j = 0; j < Math.floor(d / 1.6 / s); j++) {
        m.box(
          x + a * (w / 2 + 0.055 * s),
          H + h * 0.43,
          z - d / 2 + (j + 0.45) * 1.62 * s,
          0.14 * s,
          h * 0.76,
          0.35 * s,
          tone(cc, 0.86),
          ADOBE,
        );
      }
    for (let j = 0; j < Math.floor(w / 1.8 / s); j++)
      m.box(
        x - w / 2 + (j + 0.45) * 1.8 * s,
        H + h * 0.43,
        z + d / 2 + 0.08 * s,
        0.42 * s,
        h * 0.76,
        0.16 * s,
        tone(cc, 0.92),
        ADOBE,
      );
    // Each tier is reached by the continuation of a central stone stair.
    const sw = 4.8 * s - k * 0.27 * s,
      N = 12,
      front = z + d / 2;
    for (let i = 0; i < N; i++) {
      const t = i / N,
        run = (1 - t) * 2.6 * s;
      m.box(
        x,
        H + (h * (i + 0.5)) / N,
        front + 0.4 * s + run,
        sw,
        h / N + 0.01 * s,
        (2.6 / N + 0.22) * s,
        C.stone,
        STONE,
      );
    }
    for (const a of [-1, 1])
      m.taperBetween(
        [x + a * (sw / 2 + 0.07 * s), H + 0.16 * s, front + 3.02 * s],
        [x + a * (sw / 2 + 0.07 * s), H + h + 0.17 * s, front + 0.37 * s],
        0.13 * s,
        0.13 * s,
        C.stone,
        STONE,
        -1,
        6,
      );
    H += h;
  }
  const w = 5.5 * s,
    d = 4.35 * s,
    h = 3.1 * s;
  m.box(x, H + h / 2, z, w, h, d, C.blue, GLAZE);
  m.box(x, H + h, z, w + 0.3 * s, 0.35 * s, d + 0.35 * s, C.ochre, STONE);
  for (const a of [-1, 1])
    m.box(x + a * (w / 2 - 0.22 * s), H + h * 0.5, z + d / 2 + 0.22 * s, 0.3 * s, h, 0.4 * s, C.ochre, STONE);
  aperture(m, x, H + 1.23 * s, z + d / 2 + 0.04 * s, 1.55 * s, 2.3 * s, true);
}
function palace(m: Mesh, x: number, z: number, s: number) {
  // Monumental palace behind the houses, terraces and two taller towers.
  const Y = CITY_Y,
    w = 24 * s,
    d = 14 * s,
    cc = tone(C.brick, 0.92);
  m.box(x, Y + 2.9 * s, z, w, 5.8 * s, d, cc, ADOBE);
  m.box(x, Y + 5.8 * s, z, w + 0.32 * s, 0.31 * s, d + 0.3 * s, C.stone, STONE);
  battlement(m, x, Y + 5.96 * s, z, w, d, cc, 1.25 * s);
  for (const a of [-1, 1]) {
    tower(m, x + a * 9.3 * s, z + d * 0.34, 5.8 * s, 5.3 * s, 10 * s, true);
    m.box(x + a * 4.6 * s, Y + 1.8 * s, z + d / 2 + 0.1 * s, 5.1 * s, 3.6 * s, 0.24 * s, C.blue, GLAZE);
    for (let i = 0; i < 4; i++)
      aperture(m, x + a * (2.8 + i * 1.32) * s, Y + 4.58 * s, z + d / 2 + 0.1 * s, 0.63 * s, 1.03 * s, i % 2 === 0);
  }
  m.box(x, Y + 7.15 * s, z - 2.8 * s, 13 * s, 2.9 * s, 6.8 * s, cc, ADOBE);
  m.box(x, Y + 8.72 * s, z - 2.8 * s, 13.34 * s, 0.29 * s, 7.15 * s, C.stone, STONE);
  for (let i = 0; i < 7; i++) {
    const X = x + (i - 3) * 1.8 * s;
    m.box(X, Y + 7.13 * s, z + 0.65 * s, 0.29 * s, 2.94 * s, 0.4 * s, C.stone, STONE);
    if (i < 6) aperture(m, X + 0.9 * s, Y + 7.22 * s, z + 0.66 * s, 0.76 * s, 1.51 * s, i % 3 !== 1);
  }
  for (const a of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const X = x + a * (3.2 + i * 1.35) * s;
      rosette(m, X, Y + 3.53 * s, z + d / 2 + 0.27 * s, 0.26 * s, C.ochre, STONE, 'wall', 8);
    }
  battlement(m, x, Y + 8.9 * s, z - 2.8 * s, 13 * s, 7 * s, cc, 1.18 * s);
  // Entry front, lined with imposing glazed jambs and lit thresholds.
  m.box(x, Y + 1.9 * s, z + d / 2 + 0.22 * s, 3.0 * s, 3.8 * s, 0.26 * s, C.dark, WOOD);
  for (const a of [-1, 1])
    m.box(x + a * 1.75 * s, Y + 2.0 * s, z + d / 2 + 0.28 * s, 0.42 * s, 4 * s, 0.42 * s, C.blue, GLAZE);
  m.box(x, Y + 4.11 * s, z + d / 2 + 0.24 * s, 4.1 * s, 0.32 * s, 0.42 * s, C.blue, GLAZE);
}
function palm(m: Mesh, x: number, z: number, y: number, h: number) {
  // The near date palms have separate upward spears, arcing mature fronds,
  // hanging older fronds and dense, tapering, individually folded leaflets.
  let a = [x, y, z];
  const N = 22,
    near = h > 9;
  for (let i = 1; i <= N; i++) {
    const f = i / N,
      p = [x + 0.7 * Math.sin(f * 1.6), y + h * f, z + 0.29 * Math.sin(f * 2.4)],
      r = h * 0.027 * (1 - 0.27 * f);
    m.taperBetween(a, p, r * 1.035, r, C.bark, WOOD, -1, 12);
    if (near) {
      for (let k = 0; k < 10; k++) {
        const t = (k * TAU) / 10 + i * 0.21;
        const P = (rr: number, hh: number, theta: number) => [
          p[0] + rr * Math.cos(theta),
          p[1] + hh,
          p[2] + rr * Math.sin(theta),
        ];
        const mid = P(r * 1.08, -0.02, t);
        m.tri(P(r, -0.19, t - 0.28), mid, P(r, -0.19, t + 0.28), tone(C.bark, 0.81 + 0.24 * rand()), WOOD);
        m.tri(P(r, -0.19, t - 0.28), P(r * 1.014, -0.28, t), P(r, -0.19, t + 0.28), tone(C.bark, 0.78), WOOD);
      }
    } else ring(m, p[0], p[1], p[2], r, 0.009, tone(C.bark, 0.83), WOOD, 10);
    a = p;
  }
  const count = near ? 24 : 10,
    segments = near ? 24 : 10;
  for (let j = 0; j < count; j++) {
    const inner = j < 7,
      mid = j >= 7 && j < 15;
    const ang = j * 2.399963 + (rand() - 0.5) * 0.34,
      dir = [Math.cos(ang), 0, Math.sin(ang)],
      side = [-Math.sin(ang), 0, Math.cos(ang)];
    const len = h * ((inner ? 0.23 : mid ? 0.43 : 0.38) + rand() * 0.096);
    const lift = h * (inner ? 0.29 : mid ? 0.155 : 0.085) + rand() * 0.14,
      drop = h * (inner ? 0.025 : mid ? 0.08 : 0.23);
    let prev = a;
    for (let k = 1; k <= segments; k++) {
      const f = k / segments,
        cur = [a[0] + dir[0] * len * f, a[1] + lift * Math.sin(f * PI * 0.89) - drop * f * f, a[2] + dir[2] * len * f];
      const along = unit(sub(cur, prev)),
        w = len * (0.21 * Math.sin(f * PI) ** 0.64 + 0.038) * (inner ? 0.76 : 1);
      if (near)
        m.taperBetween(
          prev,
          cur,
          ((0.021 * h) / 5) * (1 - f) + 0.004,
          ((0.018 * h) / 5) * (1 - f) + 0.003,
          tone(C.leaf, 1.15),
          LEAF,
          -1,
          5,
        );
      else m.tri(prev, cur, [cur[0] + side[0] * 0.028, cur[1], cur[2] + side[2] * 0.028], C.leaf, LEAF);
      for (const s of [-1, 1]) {
        const yaw = (rand() - 0.5) * 0.035,
          root = [cur[0] + side[0] * s * 0.014, cur[1], cur[2] + side[2] * s * 0.014];
        const tip = [
          cur[0] + side[0] * s * w + dir[0] * (len * 0.105 + yaw),
          cur[1] - w * (inner ? 0.1 : 0.22),
          cur[2] + side[2] * s * w + dir[2] * (len * 0.105 + yaw),
        ];
        const midP = [
          cur[0] + side[0] * s * w * 0.51 + dir[0] * len * 0.047,
          cur[1] - 0.043 * w,
          cur[2] + side[2] * s * w * 0.51 + dir[2] * len * 0.047,
        ];
        const width = len * (near ? 0.033 : 0.047) * (1 - 0.43 * f);
        const l = midP.map((v, i) => v - along[i] * width),
          r = midP.map((v, i) => v + along[i] * width),
          ridge = [midP[0], midP[1] + 0.027 * w, midP[2]];
        const c = tone(C.leaf, (inner ? 1.12 : mid ? 0.98 : 0.76) + rand() * 0.2);
        if (near) {
          m.tri(root, l, ridge, c, LEAF);
          m.tri(l, tip, ridge, c, LEAF);
          m.tri(root, ridge, r, tone(c, 0.85), LEAF);
          m.tri(ridge, tip, r, tone(c, 0.85), LEAF);
        } else {
          m.tri(root, l, tip, c, LEAF);
          m.tri(root, tip, r, tone(c, 0.86), LEAF);
        }
      }
      prev = cur;
    }
  }
  // Rough, interlocking bases of the dead fronds at the crown.
  for (let i = 0; i < 14; i++) {
    const t = (i * TAU) / 14;
    const b = [a[0] + 0.34 * Math.cos(t), a[1] - 0.44, a[2] + 0.34 * Math.sin(t)],
      e = [a[0] + 0.15 * Math.cos(t), a[1] + 0.15, a[2] + 0.15 * Math.sin(t)];
    m.taperBetween(b, e, 0.1, 0.07, tone(C.bark, 0.75 + 0.16 * rand()), WOOD, -1, 8);
  }
}
function avenue(m: Mesh) {
  // A winding canal on the right catches moonlight, with small embankments.
  // The ground plate is under water; banks are real stone geometry.
  const y = CITY_Y + 0.045;
  const riverX = (z: number) => 25.3 + 3.15 * Math.sin(z * 0.06);
  for (let z = -106; z < -8; z += 2.6) {
    const a = riverX(z),
      b = riverX(z + 2.6),
      w = 4.6;
    m.quad([a - w, y, z], [a + w, y, z], [b + w, y, z + 2.6], [b - w, y, z + 2.6], rgb('68798a'), WATER);
    for (const s of [-1, 1]) {
      const A = a + s * w,
        B = b + s * w;
      m.quad(
        [A, y + 0.08, z],
        [B, y + 0.08, z + 2.6],
        [B + s * 0.32, y + 0.08, z + 2.6],
        [A + s * 0.32, y + 0.08, z],
        C.stone,
        STONE,
      );
      m.quad([A, y, z], [A, y + 0.08, z], [B, y + 0.08, z + 2.6], [B, y, z + 2.6], C.stone, STONE);
    }
  }
  for (const z of [-24, -59, -85]) {
    const x = riverX(z);
    m.box(x, CITY_Y + 0.25, z, 10.1, 0.5, 2.72, C.stone, STONE);
    for (const a of [-1, 1]) m.box(x, CITY_Y + 0.61, z + a * 1.29, 10.1, 0.5, 0.24, C.brick, ADOBE);
  }
  // Broad processional road, stones only indicated at the nearer end.
  m.box(3.9, CITY_Y + 0.015, -52, 5.9, 0.03, 99, C.stone, FLOOR);
  for (let i = 0; i < 13; i++)
    for (const a of [-1, 1]) {
      const x = 3.9 + a * 3.15,
        z = -13 - i * 6.3;
      m.box(x, CITY_Y + 0.24, z, 0.3, 0.48, 0.3, C.stone, STONE);
      m.box(x, CITY_Y + 0.53, z, 0.2, 0.11, 0.2, rgb('c38a50'), GLOW);
    }
  return riverX;
}
export function buildNightDwelling(m: Mesh) {
  seed = 82917;
  roofHouse(m);
  // Tall date palms immediately beyond the parapet create silhouette layers.
  palm(m, 12.2, -12.4, CITY_Y, 12.0);
  palm(m, -11.5, -9.25, CITY_Y, 11.5);
  // Moon shadows are important for the dwelling and the foreground palms,
  // not for every distant house: keeps the texture sharp and frame cost low.
  m.banquetShadowCount = m.v.length / 11;
  // Terrain and irregularly laid-out blocks extend well into the horizon.
  m.box(0, CITY_Y - 0.16, -52, 153, 0.31, 122, C.earth, FLOOR);
  const riverX = avenue(m);
  for (let j = 0; j < 15; j++)
    for (let i = 0; i < 15; i++) {
      const z = -13.6 - j * 6.65 + (rand() - 0.5) * 1.4,
        x = -51 + i * 7.2 + (rand() - 0.5) * 1.5;
      const w = 4.3 + rand() * 2.25,
        d = 4.45 + rand() * 1.39;
      if (Math.abs(x - 3.9) < 5.25 || Math.abs(x - riverX(z)) < 8.05) continue;
      if (Math.abs(x - 17.5) < 15 && Math.abs(z + 79) < 14.5) continue;
      if (Math.abs(x + 20) < 15 && Math.abs(z + 48) < 10.7) continue;
      if (Math.abs(x - 3.9) < 12 && Math.abs(z + 38) < 5.9) continue;
      if (Math.abs(x) < 9.2 && z > -15.8) continue;
      if (rand() < 0.1) continue;
      const h = 2.6 + rand() * 2.8 + (j > 3 ? rand() * 1.4 : 0);
      house(m, x, z, w, d, h, j < 3 ? 0 : j < 7 ? 1 : 2);
      if (rand() < 0.052 && j < 6) palm(m, x + w * 0.55, z - d * 0.44, CITY_Y, 4.6 + rand() * 2.2);
    }
  for (const a of [-1, 1]) {
    for (let j = 0; j < 13; j++)
      for (let k = 0; k < 3; k++) {
        const x = a * (55.7 + k * 6.7) + (rand() - 0.5) * 0.8,
          z = -15 - j * 7.2 + (rand() - 0.5) * 0.8;
        house(m, x, z, 4.5 + rand() * 1.55, 4.1 + rand() * 1.25, 2.6 + rand() * 2.0, 2);
      }
    for (let j = 0; j < 7; j++) {
      const z = -19 - j * 13.5;
      m.box(a * 75.5, CITY_Y + 2.2, z, 1.8, 4.4, 13.6, tone(C.brick, 0.77 + 0.11 * rand()), ADOBE);
      m.box(a * 75.5, CITY_Y + 4.5, z, 2.0, 0.24, 13.7, C.stone, STONE);
      m.box(a * 75.5, CITY_Y + 2.72, z - 6.2, 3.35, 5.44, 3.5, C.brick, ADOBE);
    }
  }
  cityGate(m, 3.9, -38.7, 1.05);
  // Connect the gate to substantial masonry walls with regular buttresses.
  for (const a of [-1, 1]) {
    const xx = 3.9 + a * 22.7;
    m.box(xx, CITY_Y + 2.65, -39.0, 34.7, 5.3, 2.35, C.brick, ADOBE);
    m.box(xx, CITY_Y + 5.27, -39.0, 34.9, 0.24, 2.64, C.stone, STONE);
    for (let k = 0; k < 18; k++) m.box(xx - 16.2 + k * 1.88, CITY_Y + 5.7, -37.82, 0.65, 0.78, 0.57, C.brick, ADOBE);
    for (let k = 0; k < 7; k++) m.box(xx - 14.4 + k * 4.8, CITY_Y + 2.83, -37.73, 1.0, 5.66, 1.2, C.brick, ADOBE);
  }
  palace(m, -20, -48, 1.05);
  ziggurat(m, 17.5, -79, 1.32);
  // Distant outer wall behind the central monumental buildings.
  for (let k = 0; k < 9; k++) {
    const x = -58 + k * 14.6;
    m.box(x, CITY_Y + 3.4, -111, 14.8, 6.8, 2.5, tone(C.brick, 0.76 + 0.13 * rand()), ADOBE);
    tower(m, x - 6.8, -110, 4.2, 4.7, 8.4, false);
  }
  // Sphere viewed from its interior. The shader calculates a world-space
  // moon, star field and subtly drifting layered clouds from the view ray.
  m.ellipsoid(0, 0, 0, 136, 136, 136, [1, 1, 1], SKY, -1, 0, 48, 26);
}
