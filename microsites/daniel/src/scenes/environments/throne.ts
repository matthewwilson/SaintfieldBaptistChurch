import type { Mesh } from '../core/mesh.js';
/* Study 6 – an original, atmospheric Neo-Babylonian audience chamber.
   The empty throne is an architectural interpretation, not a depiction
   of Daniel, Nebuchadnezzar, or a claimed reconstruction of their palace. */

import { glazedAnimal } from './babylon.js';
import { bevel, ring, rosette, tube } from './banquet.js';

const PI = Math.PI,
  TAU = PI * 2;
const rgb = (h: string) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const C = {
  stone: rgb('b29d80'),
  step: rgb('776e61'),
  basalt: rgb('4d4e4c'),
  mortar: rgb('716351'),
  plaster: rgb('99816a'),
  blue: rgb('173f63'),
  navy: rgb('102a47'),
  lapis: rgb('244c72'),
  ochre: rgb('c39852'),
  ivory: rgb('cbb78c'),
  cedar: rgb('745139'),
  wood: rgb('4e3428'),
  gold: rgb('bc9251'),
  lightGold: rgb('d5b371'),
  bronze: rgb('9e7544'),
  wine: rgb('744054'),
  burgundy: rgb('542e43'),
  red: rgb('784249'),
  dark: rgb('292720'),
  linen: rgb('b9a07b'),
};
const M = {
  plaster: 43,
  glaze: 44,
  stone: 45,
  wood: 46,
  cloth: 47,
  gold: 2,
  bronze: 4,
  fire: 8,
};
let seed = 29411;
const rand = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const tone = (c: number[], k: number) => c.map((v) => Math.min(1, v * k));
const trim = (
  m: Mesh,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c = C.stone,
  mat = M.stone,
  b = 0.035,
) => bevel(m, x, y, z, w, h, d, c, mat, b);
function transform(m: Mesh, start: number, x: number, z: number, angle: number) {
  const cs = Math.cos(angle),
    sn = Math.sin(angle);
  for (let i = start; i < m.v.length; i += 11) {
    const a = m.v[i],
      b = m.v[i + 2],
      na = m.v[i + 3],
      nb = m.v[i + 5];
    m.v[i] = x + a * cs + b * sn;
    m.v[i + 2] = z - a * sn + b * cs;
    m.v[i + 3] = na * cs + nb * sn;
    m.v[i + 5] = -na * sn + nb * cs;
  }
}
function rotated(m: Mesh, x: number, z: number, angle: number, fn: () => void) {
  const i = m.v.length;
  fn();
  transform(m, i, x, z, angle);
}
// Rounded masonry modules catch real rim light. Individual paving has
// staggered courses and softly irregular surface heights.
function paving(m: Mesh) {
  m.box(0, -0.15, 0.0, 19, 0.29, 31, C.mortar, M.stone);
  for (let j = 0, z = -14; z < 14; j++) {
    const d = Math.min(14 - z, 0.93 + rand() * 0.44);
    let x = -8.68;
    while (x < 8.67) {
      const w = Math.min(8.68 - x, x === -8.68 && j % 2 ? 0.55 : 1.13 + rand() * 0.42);
      const c = tone(C.stone, 0.88 + rand() * 0.22);
      trim(m, x + w / 2, -0.055 + (rand() - 0.5) * 0.014, z + d / 2, w - 0.022, 0.12, d - 0.023, c, M.stone, 0.019);
      x += w;
    }
    z += d;
  }
}
// Moulded glazed frieze with cream and ochre rosettes, each modelled in relief.
function frieze(m: Mesh, x: number, y: number, z: number, w: number, petals = true) {
  trim(m, x, y, z, w, 0.4, 0.095, C.navy, M.glaze, 0.016);
  for (const a of [-1, 1]) {
    trim(m, x, y + a * 0.225, z + 0.02, w, 0.075, 0.1, C.ochre, M.glaze, 0.01);
    trim(m, x, y + a * 0.29, z + 0.011, w, 0.042, 0.08, C.ivory, M.glaze, 0.008);
  }
  if (petals)
    for (let i = 0, n = Math.floor(w / 0.47); i < n; i++) {
      const xx = x - w / 2 + ((i + 0.5) * w) / n;
      rosette(m, xx, y, z + 0.057, 0.128, i % 2 ? C.ivory : C.ochre, M.glaze, 'wall', 8);
    }
}
function jamb(m: Mesh, x: number, y0: number, y1: number, z: number) {
  trim(m, x, (y0 + y1) / 2, z, 0.45, y1 - y0, 0.33, C.lapis, M.glaze, 0.025);
  for (const s of [-1, 1]) trim(m, x + s * 0.22, (y0 + y1) / 2, z + 0.14, 0.07, y1 - y0, 0.14, C.ochre, M.glaze, 0.012);
  for (let y = y0 + 0.3; y < y1 - 0.1; y += 0.44) rosette(m, x, y, z + 0.18, 0.13, C.ivory, M.glaze);
}
function panel(m: Mesh, x: number, y: number, z: number, w: number, h: number, animal = true) {
  trim(m, x, y, z, w, h, 0.17, C.blue, M.glaze, 0.025);
  for (const a of [-1, 1]) {
    trim(m, x + a * (w / 2 - 0.16), y, z + 0.1, 0.09, h - 0.22, 0.085, C.ochre, M.glaze, 0.01);
    trim(m, x, y + a * (h / 2 - 0.16), z + 0.1, w - 0.23, 0.09, 0.085, C.ochre, M.glaze, 0.01);
  }
  if (animal) {
    glazedAnimal(m, 'lion', x, y - 0.13, z + 0.104, Math.min(0.9, w / 2.9), 0, x > 0, false);
    for (let i = 0; i < Math.floor(w / 0.58); i++)
      rosette(m, x - w / 2 + 0.31 + i * 0.58, y + h / 2 - 0.39, z + 0.11, 0.115, C.ochre, M.glaze);
  }
}
function pier(m: Mesh, x: number, z: number, h = 8.8) {
  // Neo-Babylonian square brick pilaster, recessed shoulder and moulded base.
  trim(m, x, 0.23, z, 1.9, 0.46, 1.8, C.basalt, M.stone, 0.065);
  trim(m, x, 0.53, z, 1.73, 0.16, 1.62, C.ochre, M.glaze, 0.026);
  trim(m, x, 0.79, z, 1.57, 0.37, 1.49, C.navy, M.glaze, 0.035);
  trim(m, x, 1.05, z, 1.49, 0.15, 1.42, C.ivory, M.glaze, 0.023);
  trim(m, x, (h + 1.13) / 2, z, 1.28, h - 1.13, 1.23, C.plaster, M.plaster, 0.04);
  // Real inset vertical glazed bands facing the aisle and on the front.
  for (const a of [-1, 1]) {
    rotated(m, x, z, (a * PI) / 2, () => {
      trim(m, 0, 3.72, 0.625, 0.93, 5.13, 0.085, C.blue, M.glaze, 0.017);
      for (const b of [-1, 1]) trim(m, b * 0.43, 3.72, 0.68, 0.06, 5.14, 0.075, C.ochre, M.glaze, 0.01);
      for (let i = 0; i < 9; i++) rosette(m, 0, 1.42 + i * 0.53, 0.68, 0.16, i % 2 ? C.ivory : C.ochre, M.glaze);
    });
  }
  trim(m, x, 3.73, z + 0.63, 1.0, 5.1, 0.11, C.blue, M.glaze, 0.017);
  for (const s of [-1, 1]) trim(m, x + s * 0.44, 3.73, z + 0.69, 0.065, 5.11, 0.08, C.ochre, M.glaze, 0.01);
  for (let i = 0; i < 9; i++) rosette(m, x, 1.43 + i * 0.53, z + 0.69, 0.16, i % 2 ? C.ivory : C.ochre, M.glaze);
  for (const [y, w, d, h0, c, mat] of [
    [6.42, 1.47, 1.4, 0.17, C.ochre, M.glaze],
    [6.62, 1.62, 1.55, 0.22, C.navy, M.glaze],
    [6.87, 1.78, 1.64, 0.22, C.stone, M.stone],
    [7.2, 1.61, 1.51, 0.38, C.plaster, M.plaster],
    [h - 0.2, 1.82, 1.76, 0.37, C.stone, M.stone],
    [h + 0.07, 1.99, 1.91, 0.16, C.cedar, M.wood],
  ] as [number, number, number, number, number[], number][])
    trim(m, x, y, z, w, h0, d, c, mat, 0.035);
}
function sideWall(m: Mesh, side: number) {
  const X = side * 8.76,
    lo = -13.2,
    hi = 13.15;
  // A solid plinth below the clerestory and true, open upper window bays.
  m.box(X, 2.49, 0, 0.57, 4.98, 26.36, C.plaster, M.plaster);
  m.box(X, 8.63, 0, 0.57, 1.09, 26.36, C.plaster, M.plaster);
  const gaps = [
    [-11.1, -7.5],
    [-6.35, -2.2],
    [-1.05, 3.1],
    [4.25, 8.4],
    [9.55, 11.9],
  ];
  let last = lo;
  for (const [a, b] of gaps) {
    if (a > last) m.box(X, 6.35, (a + last) / 2, 0.57, 2.76, a - last, C.plaster, M.plaster);
    trim(m, X - side * 0.09, 5.01, (a + b) / 2, 0.76, 0.18, b - a + 0.12, C.stone, M.stone, 0.035);
    trim(m, X - side * 0.09, 7.71, (a + b) / 2, 0.76, 0.18, b - a + 0.12, C.stone, M.stone, 0.035);
    // Architrave and slender cedar lattice. Sky is physically exposed between spars.
    for (const end of [a, b]) trim(m, X - side * 0.09, 6.36, end, 0.76, 2.68, 0.21, C.cedar, M.wood, 0.024);
    for (let j = 1; j < 4; j++)
      trim(m, X + side * 0.05, 6.36, a + ((b - a) * j) / 4, 0.21, 2.5, 0.082, C.wood, M.wood, 0.018);
    for (const y of [5.84, 6.85]) trim(m, X + side * 0.04, y, (a + b) / 2, 0.21, 0.075, b - a, C.cedar, M.wood, 0.014);
    last = b;
  }
  if (last < hi) m.box(X, 6.35, (last + hi) / 2, 0.57, 2.76, hi - last, C.plaster, M.plaster);
  rotated(m, X - side * 0.315, 0, (-side * PI) / 2, () => {
    trim(m, 0, 0.61, 0, 26.1, 1.18, 0.15, C.navy, M.glaze, 0.025);
    frieze(m, 0, 1.38, 0.045, 26.1, true);
    trim(m, 0, 2.55, 0, 26.1, 1.93, 0.11, C.blue, M.glaze, 0.02);
    for (let i = 0; i < 9; i++) glazedAnimal(m, 'lion', -11.55 + i * 2.89, 2.52, 0.067, 0.89, 0, side === 1, true);
    frieze(m, 0, 3.87, 0.04, 26.1, true);
    trim(m, 0, 4.56, 0.02, 26.1, 0.68, 0.18, C.navy, M.glaze, 0.019);
  });
}
function backWall(m: Mesh) {
  m.box(0, 4.55, -13.43, 17.65, 9.1, 0.68, C.plaster, M.plaster);
  trim(m, 0, 0.56, -13.03, 17.54, 1.1, 0.18, C.basalt, M.stone, 0.035);
  trim(m, 0, 4.58, -12.99, 16.8, 6.67, 0.16, C.navy, M.glaze, 0.033);
  // Central elevated throne is framed by a deep glazed-brick niche, not an image.
  trim(m, 0, 4.72, -12.75, 7.35, 6.7, 0.42, C.blue, M.glaze, 0.065);
  for (const a of [-1, 1]) {
    jamb(m, a * 3.33, 1.47, 7.73, -12.47);
    jamb(m, a * 7.84, 1.43, 7.65, -12.84);
    for (const y of [2.71, 5.51]) panel(m, a * 5.57, y, -12.82, 3.79, 2.35, true);
  }
  for (const y of [1.45, 7.77]) frieze(m, 0, y, -12.45, 7.45, true);
  // Upper central panel: authentic-looking ornamental floral bands, no writing.
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 7; i++) {
      const x = -2.55 + i * 0.85,
        y = 5.48 + row * 0.67;
      rosette(m, x, y, -12.49, 0.175, row % 2 ? C.ivory : C.ochre, M.glaze, 'wall', 10);
    }
  for (const y of [4.87, 7.39]) {
    trim(m, 0, y, -12.43, 5.92, 0.075, 0.15, C.ochre, M.glaze, 0.014);
    trim(m, 0, y + 0.115, -12.46, 5.92, 0.037, 0.085, C.ivory, M.glaze, 0.008);
  }
  frieze(m, 0, 8.59, -12.98, 17.48, true);
}
// Curved physical upholstery, shaped along every face. Pattern runs through
// the woven surface, not an image of the throne.
function cushion(
  m: Mesh,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: number[],
  vertical = false,
) {
  const N = 28,
    K = 24,
    pts = [];
  for (let j = 0; j <= K; j++)
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * 2 - 1,
        v = (j / K) * 2 - 1,
        ed = Math.abs(u) ** 6 + Math.abs(v) ** 6;
      const U = u * (1 - 0.105 * Math.abs(v) ** 8),
        V = v * (1 - 0.105 * Math.abs(u) ** 8);
      const bulge = 0.66 + 0.29 * Math.max(0, 1 - ed) + 0.015 * Math.sin(u * 16 + v * 5) * Math.sin(v * 18);
      const a = x + (U * w) / 2,
        b = y + (V * h) / 2,
        c0 = z + d * bulge * 0.5;
      pts.push(vertical ? [a, b, c0] : [a, y + h * bulge * 0.56, z + (V * d) / 2]);
    }
  for (let j = 0; j < K; j++)
    for (let i = 0; i < N; i++) {
      const a = pts[j * (N + 1) + i],
        b = pts[j * (N + 1) + i + 1],
        d0 = pts[(j + 1) * (N + 1) + i],
        e = pts[(j + 1) * (N + 1) + i + 1];
      m.quad(a, b, e, d0, c, M.cloth);
    }
  const contour = [];
  for (let i = 0; i <= N; i++) contour.push(pts[i]);
  for (let j = 1; j <= K; j++) contour.push(pts[j * (N + 1) + N]);
  for (let i = N - 1; i >= 0; i--) contour.push(pts[K * (N + 1) + i]);
  for (let j = K - 1; j >= 0; j--) contour.push(pts[j * (N + 1)]);
  for (let i = 0; i < contour.length - 1; i++) {
    const a = contour[i],
      b = contour[i + 1],
      A = a.slice(),
      B = b.slice();
    if (vertical) {
      A[2] = z - d / 2;
      B[2] = z - d / 2;
    } else {
      A[1] = y - h / 2;
      B[1] = y - h / 2;
    }
    m.quad(a, b, B, A, tone(c, 0.85), M.cloth);
  }
  tube(m, contour, 0.021, C.lightGold, M.gold, 7);
}
function beadRow(m: Mesh, x: number, y: number, z: number, w: number, r = 0.041) {
  for (let i = 0, n = Math.ceil(w / (r * 2.1)); i < n; i++)
    m.ellipsoid(x - w / 2 + ((i + 0.5) * w) / n, y, z, r, r * 0.78, r * 0.8, C.gold, M.gold, -1, 0, 8, 5);
}
function chased(m: Mesh, x: number, y: number, z: number, w: number, h: number) {
  // Delicate repoussé frame: ridges and repeating floral bosses on raised gold.
  trim(m, x, y, z, w, h, 0.079, C.gold, M.gold, 0.018);
  trim(m, x, y, z + 0.047, w - 0.115, h - 0.115, 0.058, C.wood, M.wood, 0.012);
  for (const a of [-1, 1]) {
    trim(m, x + a * (w / 2 - 0.09), y, z + 0.078, 0.04, h - 0.08, 0.045, C.lightGold, M.gold, 0.009);
    trim(m, x, y + a * (h / 2 - 0.09), z + 0.078, w - 0.08, 0.04, 0.045, C.lightGold, M.gold, 0.009);
  }
  rosette(m, x, y, z + 0.085, Math.min(w, h) * 0.25, C.lightGold, M.gold, 'wall', 10);
}
// Shaped stylised lion-head finial. This is carved furniture (not a living
// animal): stepped mane, defined brow, muzzle, ears, round jaw and a nose.
function lionFinial(m: Mesh, x: number, y: number, z: number, a = 1) {
  const P = (xx: number, yy: number, zz: number) => [x + xx * a, y + yy * a, z + zz * a];
  const E = (xx: number, yy: number, zz: number, rx: number, ry: number, rz: number, c = C.gold, n = 28) =>
    m.ellipsoid(...(P(xx, yy, zz) as [number, number, number]), rx * a, ry * a, rz * a, c, M.gold, -1, 0, n, 14);
  E(0, -0.028, -0.025, 0.247, 0.295, 0.294, C.gold);
  E(0, 0.043, 0.13, 0.184, 0.204, 0.181, C.lightGold);
  E(0, -0.082, 0.228, 0.174, 0.102, 0.153, C.gold);
  E(0, -0.158, 0.216, 0.125, 0.053, 0.111, tone(C.gold, 0.75));
  // Sculpted triangular nose and subtle incised split below it.
  const a0 = P(-0.079, 0.018, 0.357),
    b0 = P(0.079, 0.018, 0.357),
    c0 = P(0, -0.044, 0.373),
    d0 = P(0, 0.038, 0.327);
  m.tri(a0, b0, c0, tone(C.gold, 0.56), M.gold);
  m.tri(a0, d0, b0, tone(C.gold, 0.56), M.gold);
  m.tri(a0, c0, d0, tone(C.gold, 0.62), M.gold);
  m.tri(b0, d0, c0, tone(C.gold, 0.62), M.gold);
  tube(
    m,
    [P(0, -0.033, 0.369), P(0, -0.081, 0.372), P(-0.045, -0.107, 0.345)],
    0.008 * a,
    tone(C.gold, 0.45),
    M.gold,
    6,
  );
  for (const s of [-1, 1]) {
    E(s * 0.172, 0.177, 0.045, 0.065, 0.067, 0.07, C.gold, 20);
    E(s * 0.172, 0.178, 0.093, 0.036, 0.035, 0.011, tone(C.gold, 0.63), 16);
    E(s * 0.106, 0.079, 0.259, 0.06, 0.023, 0.024, tone(C.gold, 0.48), 22);
    E(s * 0.104, 0.083, 0.278, 0.031, 0.011, 0.012, tone(C.lightGold, 0.87), 20);
    E(s * 0.076, -0.036, 0.312, 0.069, 0.059, 0.05, C.lightGold, 24);
    E(s * 0.15, -0.002, 0.205, 0.051, 0.072, 0.055, C.gold, 24);
    tube(
      m,
      [P(s * 0.033, 0.126, 0.269), P(s * 0.093, 0.136, 0.273), P(s * 0.161, 0.117, 0.238)],
      0.017 * a,
      C.gold,
      M.gold,
      10,
    );
    tube(
      m,
      [P(s * 0.045, 0.074, 0.279), P(s * 0.1, 0.064, 0.282), P(s * 0.157, 0.08, 0.245)],
      0.007 * a,
      tone(C.gold, 0.67),
      M.gold,
      7,
    );
    // Carved muzzle marks and shallow curved incisions in the metal.
    for (let k = 0; k < 5; k++)
      E(
        s * (0.047 + 0.021 * (k % 3)),
        -0.05 - 0.023 * Math.floor(k / 3),
        0.354 - 0.006 * (k % 3),
        0.007,
        0.006,
        0.004,
        tone(C.gold, 0.55),
        8,
      );
    for (let i = 0; i < 17; i++) {
      const angle = -1.28 + i * 0.16,
        yy = 0.031 + Math.sin(angle) * 0.267,
        xx = s * (0.213 + 0.028 * Math.cos(angle));
      tube(
        m,
        [
          P(xx, yy, 0.116),
          P(s * (0.242 + 0.029 * Math.cos(angle)), yy - 0.027, 0.025),
          P(s * 0.233, yy - 0.068, -0.085),
          P(s * 0.192, yy - 0.116, -0.171),
        ],
        (t) => a * (0.021 + 0.013 * Math.sin(t * PI) - 0.014 * t),
        tone(C.gold, 0.79 + rand() * 0.24),
        M.gold,
        9,
      );
    }
    for (let i = 0; i < 9; i++) {
      const t = i / 8,
        yy = -0.25 + t * 0.46;
      tube(
        m,
        [P(s * 0.183, yy, 0.087), P(s * 0.233, yy - 0.029, 0.03), P(s * 0.242, yy - 0.06, -0.045)],
        0.014 * a,
        tone(C.lightGold, 0.9),
        M.gold,
        8,
      );
    }
  }
}
function throne(m: Mesh) {
  const z = -9.05,
    Y = 1.17;
  // Worn wide stone steps, realistic nosings, side returns and a raised dais.
  for (let j = 0; j < 5; j++) {
    const h = 0.234,
      front = -5.01 - j * 0.48,
      rear = -12.32,
      w = 8.0 - j * 0.39;
    trim(m, 0, (j + 0.5) * h, (front + rear) / 2, w, h, front - rear, j === 4 ? C.basalt : C.step, M.stone, 0.044);
    trim(m, 0, (j + 1) * h - 0.034, front - 0.035, w + 0.1, 0.071, 0.155, C.basalt, M.stone, 0.023);
    if (j < 4) {
      for (let i = 0; i < 8; i++)
        trim(
          m,
          -w / 2 + ((i + 0.5) * w) / 8,
          (j + 0.48) * h,
          front + 0.012,
          w / 8 - 0.013,
          h - 0.095,
          0.058,
          tone(C.navy, 0.9 + rand() * 0.14),
          M.glaze,
          0.011,
        );
    }
    for (const x of [-w / 2 + 0.24, w / 2 - 0.24])
      trim(m, x, (j + 1) * h + 0.012, front - 0.36, 0.21, 0.04, 0.57, C.ochre, M.glaze, 0.009);
  }
  // Four gilded cedar legs, joined by carved box-frame rails.
  const legs = 1.06,
    depth = 0.78;
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const X = s * legs,
        Z = z + t * depth;
      trim(m, X, Y + 0.085, Z, 0.43, 0.17, 0.44, C.gold, M.gold, 0.055);
      trim(m, X, Y + 0.24, Z, 0.33, 0.14, 0.33, C.wood, M.wood, 0.025);
      m.lathe(
        X,
        Y + 0.31,
        Z,
        [
          [0.17, 0],
          [0.176, 0.11],
          [0.124, 0.2],
          [0.105, 0.4],
          [0.113, 0.63],
          [0.164, 0.78],
          [0.164, 0.9],
        ],
        C.cedar,
        M.wood,
        -1,
        28,
      );
      for (const q of [0.32, 0.49, 0.97, 1.11])
        ring(m, X, Y + q, Z, q < 0.6 ? 0.149 : 0.164, 0.021, C.gold, M.gold, 32);
      for (let j = 0; j < 9; j++) {
        const a = (j / 9) * TAU;
        const x = X + 0.125 * Math.cos(a),
          zz = Z + 0.125 * Math.sin(a);
        m.taperBetween([x, Y + 0.51, zz], [x, Y + 0.91, zz], 0.015, 0.012, C.gold, M.gold, -1, 7);
      }
    }
  trim(m, 0, Y + 1.14, z, 2.64, 0.33, 2.23, C.cedar, M.wood, 0.06);
  trim(m, 0, Y + 1.31, z, 2.74, 0.115, 2.24, C.gold, M.gold, 0.04);
  trim(m, 0, Y + 0.94, z + 0.97, 2.34, 0.37, 0.21, C.gold, M.gold, 0.035);
  trim(m, 0, Y + 0.94, z + 1.095, 2.12, 0.22, 0.075, C.navy, M.glaze, 0.014);
  for (let i = 0; i < 7; i++) rosette(m, -0.84 + i * 0.28, Y + 0.94, z + 1.141, 0.077, C.lightGold, M.gold);
  beadRow(m, 0, Y + 1.15, z + 1.135, 2.39, 0.037);
  for (const s of [-1, 1]) trim(m, s * 1.18, Y + 0.96, z, 0.22, 0.35, 1.82, C.gold, M.gold, 0.035);
  cushion(m, 0, Y + 1.49, z + 0.02, 2.42, 0.31, 2.0, C.wine, false);
  // Tall sculpted back in a gilded wooden frame, with a velvet-like woven insert.
  trim(m, 0, Y + 2.53, z - 0.93, 2.68, 2.36, 0.24, C.cedar, M.wood, 0.09);
  trim(m, 0, Y + 2.53, z - 0.777, 2.51, 2.21, 0.11, C.gold, M.gold, 0.055);
  trim(m, 0, Y + 2.53, z - 0.704, 2.23, 1.95, 0.12, C.wood, M.wood, 0.044);
  cushion(m, 0, Y + 2.53, z - 0.6, 2.14, 1.84, 0.24, C.burgundy, true);
  // Delicate embossed rosette medallion and perimeter pins, not lettering.
  rosette(m, 0, Y + 2.68, z - 0.45, 0.34, C.gold, M.gold, 'wall', 12);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      rosette(m, a * 0.7, Y + 2.53 + b * 0.57, z - 0.478, 0.135, C.lightGold, M.gold, 'wall', 8);
    }
  for (const a of [-1, 1])
    for (let i = 0; i < 13; i++) {
      const yy = Y + 1.72 + i * 0.132,
        x = a * 0.95;
      m.quad(
        [x - 0.032, yy, z - 0.477],
        [x, yy + 0.044, z - 0.477],
        [x + 0.032, yy, z - 0.477],
        [x, yy - 0.044, z - 0.477],
        tone(C.gold, 0.86),
        M.gold,
      );
    }
  for (const a of [-1, 1]) {
    for (let i = 0; i < 10; i++)
      m.ellipsoid(a * 1.19, Y + 1.58 + i * 0.205, z - 0.66, 0.04, 0.04, 0.034, C.lightGold, M.gold, -1, 0, 10, 6);
    // Turned upright with layered mouldings and rosette panels.
    m.lathe(
      a * 1.39,
      Y + 1.12,
      z - 0.93,
      [
        [0.17, 0],
        [0.24, 0.09],
        [0.17, 0.24],
        [0.15, 1.95],
        [0.23, 2.15],
        [0.22, 2.29],
        [0.16, 2.37],
        [0.0, 2.55],
      ],
      C.gold,
      M.gold,
      -1,
      42,
    );
    for (const yy of [1.31, 1.48, 3.12, 3.3])
      ring(m, a * 1.39, Y + yy, z - 0.93, 0.195, 0.027, C.lightGold, M.gold, 32);
    for (let i = 0; i < 5; i++) chased(m, a * 1.39, Y + 1.72 + i * 0.27, z - 0.73, 0.24, 0.22);
    // Armrests carried by stylised lion forelegs, curved gilded hand-rests.
    const X = a * 1.35;
    trim(m, X, Y + 1.24, z + 0.78, 0.48, 0.1, 0.51, C.gold, M.gold, 0.04);
    m.ellipsoid(X, Y + 1.86, z + 0.77, 0.215, 0.295, 0.198, C.gold, M.gold, -1, 0, 36, 24);
    m.ellipsoid(X, Y + 1.61, z + 0.74, 0.173, 0.236, 0.157, tone(C.gold, 0.9), M.gold, -1, 0, 32, 20);
    for (const f of [-1, 1]) {
      const a = X + f * 0.093;
      m.ellipsoid(a, Y + 1.68, z + 0.88, 0.105, 0.225, 0.104, C.gold, M.gold, -1, 0, 28, 18);
      m.lathe(
        a,
        Y + 1.28,
        z + 0.93,
        [
          [0.077, 0],
          [0.084, 0.12],
          [0.062, 0.24],
          [0.076, 0.36],
          [0.092, 0.45],
          [0.084, 0.53],
        ],
        C.lightGold,
        M.gold,
        -1,
        30,
      );
      m.ellipsoid(a, Y + 1.3, z + 1.005, 0.106, 0.061, 0.157, C.gold, M.gold, -1, 0, 24, 13);
      for (let j = 0; j < 3; j++)
        m.ellipsoid(a + (j - 1) * 0.057, Y + 1.292, z + 1.105, 0.037, 0.034, 0.07, C.lightGold, M.gold, -1, 0, 16, 9);
      for (let i = 0; i < 9; i++) {
        const yy = Y + 1.74 + i * 0.039;
        tube(
          m,
          [
            [X + f * 0.156, yy, z + 0.89],
            [X + f * 0.15, yy - 0.052, z + 0.94],
            [X + f * 0.106, yy - 0.103, z + 0.938],
          ],
          0.015,
          tone(C.gold, 0.84 + rand() * 0.19),
          M.gold,
          7,
        );
      }
    }
    trim(m, X, Y + 2.02, z, 0.37, 0.25, 1.86, C.cedar, M.wood, 0.075);
    trim(m, X, Y + 2.09, z, 0.43, 0.12, 1.81, C.gold, M.gold, 0.043);
    cushion(m, X, Y + 2.19, z - 0.1, 0.27, 0.12, 1.19, C.wine, false);
    lionFinial(m, X, Y + 2.17, z + 0.81, 1.01);
  }
  // Crown of the chair: stylised central palmette, stepped cornice and floral inlays.
  trim(m, 0, Y + 3.65, z - 0.92, 2.89, 0.21, 0.4, C.gold, M.gold, 0.05);
  trim(m, 0, Y + 3.8, z - 0.92, 2.56, 0.14, 0.3, C.cedar, M.wood, 0.035);
  trim(m, 0, Y + 3.93, z - 0.91, 2.14, 0.13, 0.27, C.gold, M.gold, 0.03);
  for (let j = 0; j < 7; j++) rosette(m, -1.12 + j * 0.374, Y + 3.65, z - 0.7, 0.1, C.lightGold, M.gold);
  for (let j = -5; j <= 5; j++) {
    const a = j * 0.15,
      r = 0.44 - Math.abs(j) * 0.033;
    const x = 0.54 * Math.sin(j * 0.14),
      yy = Y + 4.03 + 0.37 * Math.cos(j * 0.22);
    m.ellipsoid(x, yy, z - 0.88, r * 0.22, r * 0.74, 0.048, C.lightGold, M.gold, -1, -a, 18, 10);
  }
  // Modest separate footstool in front of the dais, low and solid.
  const fz = z + 2.01;
  trim(m, 0, Y + 0.13, fz, 1.7, 0.25, 0.9, C.cedar, M.wood, 0.04);
  trim(m, 0, Y + 0.28, fz, 1.8, 0.12, 0.96, C.gold, M.gold, 0.035);
  cushion(m, 0, Y + 0.4, fz, 1.58, 0.16, 0.78, C.wine);
  for (let i = 0; i < 5; i++) rosette(m, -0.64 + i * 0.32, Y + 0.16, fz + 0.46, 0.083, C.lightGold, M.gold);
}
function fireTongue(m: Mesh, x: number, y: number, z: number, s: number, phase: number) {
  const n = 26,
    k = 20,
    pts = [];
  // Asymmetric open tongues swept upwards around a gently curving centreline.
  for (let i = 0; i <= k; i++) {
    const t = i / k,
      width = 0.113 * s * Math.sin(PI * (t * 0.97 + 0.015)) ** 0.72 * (1 - 0.38 * t);
    const a = 0.027 * s * Math.sin(phase + t * 6.1) * t + 0.068 * s * t * t,
      b = 0.036 * s * Math.cos(phase + t * 5.4) * t * t;
    for (let j = 0; j < n; j++) {
      const theta = (j / n) * TAU,
        r = width * (0.84 + 0.16 * Math.sin(theta * 3 + t * 9 + phase));
      pts.push([x + a + Math.cos(theta) * r, y + t * 0.66 * s, z + b + Math.sin(theta) * r * 0.65]);
    }
  }
  for (let i = 0; i < k; i++)
    for (let j = 0; j < n; j++) {
      const j2 = (j + 1) % n,
        a = pts[i * n + j],
        b = pts[i * n + j2],
        c = pts[(i + 1) * n + j2],
        d = pts[(i + 1) * n + j];
      // The part encodes height for carefully graded flame colour and movement.
      m.quad(a, b, c, d, rgb('ff9f36'), M.fire, (i + 0.5) / k);
    }
}
function brazier(m: Mesh, x: number, y: number, z: number, s = 1) {
  const p = [
    [0, 0],
    [0.37, 0],
    [0.42, 0.065],
    [0.36, 0.135],
    [0.21, 0.22],
    [0.14, 0.42],
    [0.15, 0.7],
    [0.2, 0.78],
    [0.28, 0.89],
    [0.33, 1.0],
    [0.45, 1.08],
    [0.56, 1.23],
    [0.6, 1.36],
    [0.61, 1.43],
    [0.56, 1.44],
    [0.52, 1.37],
    [0.47, 1.29],
    [0.3, 1.2],
    [0, 1.16],
  ].map(([r, h]) => [r * s, h * s]);
  m.lathe(x, y, z, p, C.bronze, M.bronze, -1, 48);
  for (const [r, h] of [
    [0.39, 0.09],
    [0.157, 0.46],
    [0.208, 0.78],
    [0.56, 1.28],
    [0.6, 1.4],
  ])
    ring(m, x, y + h * s, z, r * s, 0.022 * s, C.gold, M.gold, 48);
  for (let j = 0; j < 30; j++) {
    const theta = (j / 30) * TAU,
      pts = [
        [0.39, 0.1],
        [0.27, 0.2],
        [0.16, 0.42],
        [0.15, 0.67],
        [0.2, 0.79],
      ].map(([r, h]) => [x + Math.cos(theta) * r * s, y + h * s, z + Math.sin(theta) * r * s]);
    tube(m, pts, 0.012 * s, tone(C.gold, 0.84 + rand() * 0.14), M.bronze, 6);
  }
  for (let j = 0; j < 24; j++) {
    const angle = (TAU * j) / 24;
    const xx = x + 0.54 * Math.cos(angle) * s,
      zz = z + 0.54 * Math.sin(angle) * s;
    m.ellipsoid(xx, y + 1.32 * s, zz, 0.035 * s, 0.037 * s, 0.035 * s, C.gold, M.gold, -1, 0, 9, 5);
  }
  // Glowing individual embers and flickering, layered flames.
  m.lathe(
    x,
    y + 1.2 * s,
    z,
    [
      [0, 0],
      [0.47 * s, 0],
    ],
    C.dark,
    M.stone,
    -1,
    32,
  );
  for (let j = 0; j < 19; j++) {
    const a = rand() * TAU,
      r = Math.sqrt(rand()) * 0.43 * s;
    m.ellipsoid(
      x + r * Math.cos(a),
      y + 1.22 * s + rand() * 0.035,
      z + r * Math.sin(a),
      0.045 * s,
      0.043 * s,
      0.055 * s,
      j % 4 ? rgb('713829') : rgb('dc762a'),
      j % 4 ? M.stone : M.fire,
      -1,
      rand(),
      12,
      7,
    );
  }
  for (let j = 0; j < 11; j++) {
    const a = (j * TAU) / 11,
      r = (0.12 + rand() * 0.2) * s;
    fireTongue(m, x + Math.cos(a) * r, y + 1.28 * s, z + Math.sin(a) * r, s * (0.45 + rand() * 0.65), rand() * TAU);
  }
}
function carpet(m: Mesh) {
  const z1 = -5.0,
    z2 = 12.9,
    w = 3.55,
    C0 = rgb('583b3e'),
    C1 = rgb('a08a64'),
    C2 = rgb('3c4651');
  const yy = 0.034;
  function rect(x: number, z: number, W: number, D: number, y: number, c: number[]) {
    m.quad(
      [x - W / 2, y, z - D / 2],
      [x - W / 2, y, z + D / 2],
      [x + W / 2, y, z + D / 2],
      [x + W / 2, y, z - D / 2],
      c,
      M.cloth,
    );
  }
  function diamond(x: number, z: number, W: number, D: number, y: number, c: number[]) {
    m.quad([x - W, y, z], [x, y, z + D], [x + W, y, z], [x, y, z - D], c, M.cloth);
  }
  rect(0, (z1 + z2) / 2, w, z2 - z1, yy, C2);
  rect(0, (z1 + z2) / 2, w - 0.12, z2 - z1 - 0.1, yy + 0.002, C1);
  rect(0, (z1 + z2) / 2, w - 0.22, z2 - z1 - 0.2, yy + 0.004, C0);
  rect(0, (z1 + z2) / 2, w - 0.64, z2 - z1 - 0.36, yy + 0.006, rgb('674348'));
  for (let z = z1 + 0.33; z < z2 - 0.25; z += 0.35)
    for (const a of [-1, 1]) {
      diamond(a * (w / 2 - 0.2), z, 0.115, 0.135, yy + 0.008, C1);
      diamond(a * (w / 2 - 0.2), z, 0.058, 0.071, yy + 0.01, C2);
    }
  for (let z = z1 + 0.87; z < z2 - 0.5; z += 1.4) {
    diamond(0, z, 0.81, 0.51, yy + 0.009, tone(C0, 1.3));
    diamond(0, z, 0.68, 0.4, yy + 0.01, C1);
    diamond(0, z, 0.59, 0.33, yy + 0.011, C0);
    rosette(m, 0, yy + 0.02, z, 0.21, C1, M.cloth, 'floor', 8);
  }
  for (let i = 0; i < 135; i++) {
    const x = -w / 2 + (i * w) / 134;
    m.taperBetween(
      [x, yy, z2],
      [x + (rand() - 0.5) * 0.03, 0.019, z2 + 0.08 + rand() * 0.05],
      0.006,
      0.002,
      C.linen,
      M.cloth,
      -1,
      4,
    );
  }
}
export function buildRoyalAudience(m: Mesh) {
  seed = 29411;
  paving(m);
  carpet(m);
  backWall(m);
  sideWall(m, -1);
  sideWall(m, 1);
  // Piers define near/middle/far layers for parallax. The central processional
  // aisle is deliberately open with a clear line of sight to the throne.
  for (const x of [-6.15, 6.15]) for (const z of [-10.6, -4.95, 1.2, 7.1, 12.5]) pier(m, x, z);
  // Heavy timber beams above the audience hall. Roof is dark and textured.
  m.box(0, 9.25, -0.2, 18.3, 0.56, 27.7, C.wood, M.wood);
  for (let z = -12.8; z < 13.3; z += 1.15)
    trim(m, 0, 8.94, z, 17.5, 0.38, 0.24, tone(C.cedar, 0.77 + rand() * 0.23), M.wood, 0.03);
  for (const x of [-6.15, 6.15]) trim(m, x, 8.75, -0.25, 0.58, 0.66, 26.7, C.cedar, M.wood, 0.046);
  // Raking cornices connect the pilasters; the beams are above clerestory light.
  for (const s of [-1, 1]) trim(m, s * 8.38, 8.2, -0.2, 0.33, 0.23, 26.4, C.ochre, M.glaze, 0.026);
  // Back wall behind the visitor, an entrance rather than an open stage edge.
  for (const x of [-5.95, 5.95]) m.box(x, 4.5, 13.53, 5.75, 9, 0.58, C.plaster, M.plaster);
  m.box(0, 7.92, 13.53, 6.2, 2.19, 0.58, C.plaster, M.plaster);
  throne(m);
  for (const x of [-4.55, 4.55]) {
    brazier(m, x, 0, -4.4, 1.16);
    brazier(m, x, 0, 3.45, 0.9);
  }
  for (const x of [-2.55, 2.55]) brazier(m, x, 1.17, -10.55, 0.7);
}
