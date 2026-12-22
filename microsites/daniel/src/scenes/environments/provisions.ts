/* A small palace provisioning room for Study 3. Not a literal reconstruction
   of the meeting; the table contrasts appointed provisions with the simple
   alternative mentioned in the study. All props are actual three-dimensional
   geometry, including the separate pulses and the open vessels. */

import type { Mesh } from '../core/mesh.js';
import {
  bevel,
  bowl,
  bread,
  palaceColours as C,
  cup,
  ewer,
  fruit,
  grapes,
  palaceMaterials as M,
  oilLamp,
  plate,
  resetPalaceProps,
  ring,
  rosette,
  tube,
} from './banquet.js';

const PI = Math.PI,
  TAU = PI * 2;
const rgb = (h: string) => [
  parseInt(h.slice(0, 2), 16) / 255,
  parseInt(h.slice(2, 4), 16) / 255,
  parseInt(h.slice(4, 6), 16) / 255,
];
const T = {
  clay: rgb('ad8564'),
  buff: rgb('b5916f'),
  darkClay: rgb('866044'),
  interior: rgb('755844'),
  wall: rgb('88735b'),
  stone: rgb('aa967d'),
  wood: rgb('695040'),
  woodLight: rgb('805c3e'),
  linen: rgb('aa9a7f'),
  fibre: rgb('ad8d55'),
  water: rgb('849392'),
  blue: rgb('294b62'),
  red: rgb('723c36'),
};
const WICKER = 15,
  PULSE = 18,
  WATER = 20;
let seed = 39081;
const rand = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const tone = (c: number[], k: number) => c.map((v) => Math.min(1, k * v));
const unit = (a: number[]) => {
  const l = Math.hypot(...a) || 1;
  return a.map((x) => x / l);
};
const sub = (a: number[], b: number[]) => a.map((v, i) => v - b[i]),
  cross = (a: number[], b: number[]) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
// Slightly asymmetric, wheel-thrown ceramic. The rings have a coherent smooth
// surface normal, while the turn marks sit in the shape rather than on a decal.
function wheel(
  m: Mesh,
  x: number,
  y: number,
  z: number,
  profile: number[][],
  color: number[],
  n = 64,
  irregularity = 0.011,
) {
  const nr = profile.length,
    points = [],
    ns = [];
  for (let k = 0; k < nr; k++) {
    const [r, h] = profile[k];
    for (let j = 0; j < n; j++) {
      const a = (j / n) * TAU;
      const variation = 1 + irregularity * (0.61 * Math.sin(3 * a + 1.7 * h) + 0.39 * Math.sin(7 * a + 3 * h));
      points.push([
        x + r * variation * Math.cos(a),
        y + h + irregularity * r * 0.31 * Math.sin(5 * a + 0.8 * h),
        z + r * variation * Math.sin(a),
      ]);
    }
  }
  for (let k = 0; k < nr; k++)
    for (let j = 0; j < n; j++) {
      const tangent = sub(points[k * n + ((j + 1) % n)], points[k * n + ((j + n - 1) % n)]);
      const vert = sub(points[Math.min(nr - 1, k + 1) * n + j], points[Math.max(0, k - 1) * n + j]);
      let nn = unit(cross(vert, tangent));
      if (Math.hypot(...nn) < 0.1) nn = [0, k === 0 ? -1 : 1, 0];
      ns.push(nn);
    }
  for (let k = 0; k < nr - 1; k++)
    for (let j = 0; j < n; j++) {
      const q = [k * n + j, k * n + ((j + 1) % n), (k + 1) * n + ((j + 1) % n), (k + 1) * n + j];
      const c = tone(color, 0.98 + 0.035 * Math.sin(k * 0.56) + 0.022 * Math.cos(k * 1.3));
      m.tri(points[q[0]], points[q[2]], points[q[1]], c, M.clay, -1, [ns[q[0]], ns[q[2]], ns[q[1]]]);
      m.tri(points[q[0]], points[q[3]], points[q[2]], c, M.clay, -1, [ns[q[0]], ns[q[3]], ns[q[2]]]);
    }
}
function plainBowl(m: Mesh, x: number, y: number, z: number, s: number, c = T.clay) {
  const p = [
    [0, 0],
    [0.24, 0],
    [0.29, 0.015],
    [0.29, 0.042],
    [0.27, 0.065],
    [0.31, 0.075],
    [0.38, 0.112],
    [0.44, 0.16],
    [0.5, 0.215],
    [0.54, 0.27],
    [0.568, 0.32],
    [0.579, 0.355],
    [0.576, 0.375],
    [0.565, 0.385],
    [0.548, 0.38],
    [0.535, 0.36],
    [0.52, 0.32],
    [0.49, 0.274],
    [0.45, 0.23],
    [0.39, 0.18],
    [0.3, 0.133],
    [0.2, 0.105],
    [0.08, 0.097],
    [0, 0.097],
  ];
  wheel(
    m,
    x,
    y,
    z,
    p.map(([r, h]) => [r * s, h * s]),
    c,
    64,
    0.014,
  );
  for (const [r, h] of [
    [0.304, 0.082],
    [0.466, 0.188],
    [0.54, 0.265],
  ])
    ring(m, x, y + h * s, z, r * s, 0.004 * s, tone(c, 0.91), M.clay, 48);
}
function pitcher(m: Mesh, x: number, y: number, z: number, s: number, c = T.buff) {
  const p = [
    [0, 0],
    [0.26, 0],
    [0.29, 0.018],
    [0.3, 0.05],
    [0.285, 0.09],
    [0.3, 0.15],
    [0.37, 0.23],
    [0.435, 0.32],
    [0.49, 0.42],
    [0.52, 0.53],
    [0.529, 0.63],
    [0.514, 0.75],
    [0.469, 0.86],
    [0.4, 0.95],
    [0.31, 1.03],
    [0.235, 1.11],
    [0.19, 1.2],
    [0.186, 1.29],
    [0.205, 1.36],
    [0.255, 1.4],
    [0.273, 1.44],
    [0.268, 1.47],
    [0.244, 1.48],
    [0.225, 1.465],
    [0.211, 1.43],
    [0.172, 1.35],
    [0.155, 1.27],
    [0.159, 1.2],
    [0.21, 1.11],
    [0.29, 1.035],
    [0.35, 0.955],
  ];
  wheel(
    m,
    x,
    y,
    z,
    p.map(([r, h]) => [r * s, h * s]),
    c,
    80,
    0.012,
  );
  for (const [r, h] of [
    [0.296, 0.053],
    [0.436, 0.323],
    [0.513, 0.736],
    [0.401, 0.951],
    [0.187, 1.243],
    [0.267, 1.453],
  ])
    ring(m, x, y + h * s, z, r * s, 0.006 * s, tone(c, 0.84), M.clay, 60);
  // Broad strap handle swept out from shoulder to neck; the joints are blended.
  const pts = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28;
    pts.push([x + s * (0.17 + 0.56 * Math.sin(PI * t) + 0.3 * t), y + s * (1.3 - 0.645 * t), z - 0.085 * s]);
  }
  tube(m, pts, (t) => s * (0.052 + 0.015 * Math.sin(PI * t)), tone(c, 0.92), M.clay, 18);
  for (const t of [0, 1])
    m.ellipsoid(
      ...(pts[t ? pts.length - 1 : 0] as [number, number, number]),
      0.108 * s,
      0.1 * s,
      0.08 * s,
      c,
      M.clay,
      -1,
      0,
      22,
      12,
    );
  // Water visible inside the opening rather than a solid colour blocking the lip.
  water(m, x, y + 1.262 * s, z, 0.147 * s);
}
function water(m: Mesh, x: number, y: number, z: number, r: number) {
  const ns = 52,
    rows = 7;
  const p = (a: number, f: number) => [
    x + r * f * Math.cos(a),
    y + 0.0014 * Math.sin(a * 4 + f * 10) * f + 0.004 * f ** 9,
    z + r * f * Math.sin(a),
  ];
  for (let k = 0; k < rows; k++)
    for (let j = 0; j < ns; j++) {
      const a = (j / ns) * TAU,
        b = ((j + 1) / ns) * TAU,
        f = k / rows,
        g = (k + 1) / rows;
      m.quad(p(a, f), p(b, f), p(b, g), p(a, g), T.water, WATER);
    }
}
function waterCup(m: Mesh, x: number, y: number, z: number, s: number) {
  const p = [
    [0, 0],
    [0.16, 0],
    [0.19, 0.015],
    [0.192, 0.044],
    [0.205, 0.115],
    [0.232, 0.21],
    [0.251, 0.31],
    [0.26, 0.348],
    [0.26, 0.367],
    [0.248, 0.377],
    [0.233, 0.369],
    [0.229, 0.348],
    [0.22, 0.31],
    [0.201, 0.21],
    [0.178, 0.126],
    [0.151, 0.078],
    [0, 0.073],
  ];
  wheel(
    m,
    x,
    y,
    z,
    p.map(([a, b]) => [a * s, b * s]),
    T.buff,
    56,
    0.012,
  );
  water(m, x, y + 0.314 * s, z, 0.219 * s);
}
function grain(m: Mesh, x: number, y: number, z: number, s: number, type: number, c: number[], angle: number) {
  // Actual, gently flattened lentils and irregular rounded seed shapes.
  const rx = s * (type === 0 ? 1.1 : 1),
    ry = s * (type === 0 ? 0.39 : 0.72),
    rz = s * (type === 0 ? 0.86 : 0.93);
  const n = type === 0 ? 10 : 12,
    k = type === 0 ? 5 : 7,
    cs = Math.cos(angle),
    sn = Math.sin(angle);
  const p = (a: number, b: number) => {
    const q = 1 + 0.045 * Math.sin(a * 3 + b * 5) + 0.025 * Math.cos(a * 7),
      X = Math.cos(a) * Math.cos(b) * rx * q,
      Z = Math.sin(a) * Math.cos(b) * rz * q,
      Y = Math.sin(b) * ry * q;
    return [
      [x + X * cs - Z * sn, y + Y, z + X * sn + Z * cs],
      unit([
        (Math.cos(a) * Math.cos(b) * cs) / rx - (Math.sin(a) * Math.cos(b) * sn) / rz,
        Math.sin(b) / ry,
        (Math.cos(a) * Math.cos(b) * sn) / rx + (Math.sin(a) * Math.cos(b) * cs) / rz,
      ]),
    ];
  };
  for (let i = 0; i < n; i++)
    for (let j = 0; j < k; j++) {
      const a = (i / n) * TAU,
        b = ((i + 1) / n) * TAU,
        u = (j / k) * PI - PI / 2,
        v = ((j + 1) / k) * PI - PI / 2;
      const q = [p(a, u), p(b, u), p(b, v), p(a, v)];
      m.tri(q[0][0], q[2][0], q[1][0], c, PULSE, -1, [q[0][1], q[2][1], q[1][1]]);
      m.tri(q[0][0], q[3][0], q[2][0], c, PULSE, -1, [q[0][1], q[3][1], q[2][1]]);
    }
}
function pulseBowl(m: Mesh, x: number, y: number, z: number, s: number, type = 0) {
  const c = type === 0 ? T.darkClay : T.clay;
  plainBowl(m, x, y, z, s, c);
  const palette = (
    type === 0
      ? ['876b41', '9b834e', 'ad9465', '6b593c', '7d7547', 'a9986e', '79603a']
      : ['a79763', '80844c', '8d8c57', 'c1aa72', '716a3b', 'aaa06e']
  ).map(rgb);
  // Continuous mound just under the densely modelled top grains, giving a
  // natural depth when the viewer moves round or zooms into the bowl.
  m.ellipsoid(x, y + 0.271 * s, z, 0.491 * s, 0.102 * s, 0.491 * s, palette[0], PULSE, -1, 0, 48, 12);
  const N = type === 0 ? 352 : 220;
  for (let i = 0; i < N; i++) {
    const f = Math.sqrt((i + 0.5) / N),
      a = i * 2.399963 + rand() * 0.19,
      rad = 0.493 * s * f;
    const X = x + rad * Math.cos(a),
      Z = z + rad * Math.sin(a),
      Y = y + s * (0.266 + 0.11 * Math.sqrt(Math.max(0, 1 - f * f)) + 0.012 * (rand() - 0.5));
    const kind = rand() > (type === 0 ? 0.44 : 0.76) ? 1 : 0,
      sz = (0.026 + rand() * 0.012) * s;
    grain(m, X, Y, Z, sz, kind, palette[Math.floor(rand() * palette.length)], rand() * TAU);
  }
}
function scoop(m: Mesh, x: number, y: number, z: number) {
  // Shallow concave wooden measure with a broad rounded handle.
  m.lathe(
    x,
    y,
    z,
    [
      [0, 0],
      [0.17, 0.012],
      [0.22, 0.055],
      [0.25, 0.12],
      [0.26, 0.16],
      [0.249, 0.17],
      [0.232, 0.157],
      [0.21, 0.105],
      [0.16, 0.069],
      [0, 0.052],
    ],
    T.woodLight,
    M.wood,
    -1,
    48,
    0.64,
  );
  bevel(m, x - 0.325, y + 0.067, z, 0.39, 0.065, 0.12, T.woodLight, M.wood, 0.025);
  m.ellipsoid(x - 0.52, y + 0.066, z, 0.09, 0.033, 0.065, T.woodLight, M.wood, -1, 0, 16, 7);
  for (let i = 0; i < 18; i++) {
    const f = Math.sqrt((i + 0.5) / 18),
      a = i * 2.4;
    grain(
      m,
      x + f * 0.13 * Math.cos(a),
      y + 0.111,
      z + f * 0.09 * Math.sin(a),
      0.021 + 0.008 * rand(),
      0,
      rgb('ab8f5d'),
      rand() * TAU,
    );
  }
}
function textile(m: Mesh, x: number, z: number, w: number, d: number, y: number, c: number[], border: number[] | null) {
  const nx = 25,
    nz = 17,
    pt = (i: number, j: number) => [
      x - w / 2 + (i / nx) * w,
      y + 0.008 * Math.sin(i * 0.7 + j * 0.7) + 0.006 * Math.sin(j * 1.1 - i * 0.45),
      z - d / 2 + (j / nz) * d,
    ];
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const cc = border && (j === 1 || j === nz - 2 || i === 1 || i === nx - 2) ? border : c;
      m.quad(pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j), cc, M.cloth);
    }
  // Individual fibres at the short edges of the cloth.
  for (const sign of [-1, 1])
    for (let j = 0; j < 40; j++) {
      const Z = z - d / 2 + (j * d) / 39,
        X = x + (sign * w) / 2;
      m.taperBetween(
        [X, y + 0.006, Z],
        [X + sign * (0.055 + rand() * 0.031), y + 0.001, Z + (rand() - 0.5) * 0.015],
        0.005,
        0.0025,
        c,
        M.cloth,
        -1,
        5,
      );
    }
}
function basket(m: Mesh, x: number, y: number, z: number, s: number, c = T.fibre) {
  const P = [
    [0, 0],
    [0.32, 0],
    [0.34, 0.035],
    [0.39, 0.12],
    [0.44, 0.27],
    [0.45, 0.4],
    [0.44, 0.46],
    [0.415, 0.457],
    [0.41, 0.39],
    [0.39, 0.25],
    [0.32, 0.105],
    [0.26, 0.052],
    [0, 0.05],
  ];
  m.lathe(
    x,
    y,
    z,
    P.map(([r, h]) => [r * s, h * s]),
    tone(c, 0.78),
    WICKER,
    -1,
    40,
  );
  // Slightly interlaced reeds, with physically raised coil edges.
  const coils = s > 0.95 ? 14 : 11,
    div = s > 0.95 ? 48 : 36,
    stakes = s > 0.95 ? 22 : 16;
  for (let row = 0; row < coils; row++) {
    const t = row / (coils - 1),
      h = 0.035 + 0.421 * t,
      r = 0.34 + 0.112 * Math.sin(t * PI * 0.88);
    const pts = [];
    for (let i = 0; i <= div; i++) {
      const a = (i / div) * TAU,
        dr = 0.007 * Math.sin(a * 16 + row * PI);
      pts.push([
        x + (r + dr) * s * Math.cos(a),
        y + (h + 0.005 * Math.sin(a * 16)) * s,
        z + (r + dr) * s * Math.sin(a),
      ]);
    }
    tube(m, pts, 0.013 * s, tone(c, 0.84 + rand() * 0.3), WICKER, 5);
  }
  for (let j = 0; j < stakes; j++) {
    const a = (j / stakes) * TAU,
      pts = [];
    for (let k = 0; k <= 10; k++) {
      const f = k / 10,
        r = 0.34 + 0.11 * Math.sin(f * PI * 0.88) + 0.009 * Math.cos(f * PI * 13 + j * PI);
      pts.push([x + r * s * Math.cos(a), y + (0.035 + 0.421 * f) * s, z + r * s * Math.sin(a)]);
    }
    tube(m, pts, 0.009 * s, tone(c, 0.76 + rand() * 0.15), WICKER, 5);
  }
  ring(m, x, y + 0.465 * s, z, 0.444 * s, 0.024 * s, c, WICKER, 52);
}
function stool(m: Mesh, x: number, z: number, s = 1) {
  const w = 0.88 * s,
    d = 0.72 * s,
    h = 0.74 * s;
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      bevel(m, x + a * 0.34 * s, h * 0.45, z + b * 0.26 * s, 0.115 * s, h * 0.89, 0.115 * s, T.wood, M.wood, 0.021 * s);
    }
  bevel(m, x, h, z, w, 0.145 * s, d, T.woodLight, M.wood, 0.03 * s);
  // Leather and reed seat with understated bindings.
  bevel(m, x, h + 0.084 * s, z, 0.8 * s, 0.075 * s, 0.64 * s, rgb('8b724e'), WICKER, 0.018 * s);
  for (let i = 0; i < 10; i++) {
    const zz = z - 0.29 * s + i * 0.064 * s;
    m.box(x, h + 0.126 * s, zz, 0.75 * s, 0.008 * s, 0.018 * s, T.fibre, WICKER);
  }
  for (const a of [-1, 1]) {
    m.box(x, h * 0.3, z + a * 0.26 * s, 0.69 * s, 0.065 * s, 0.06 * s, T.wood, M.wood);
    m.box(x + a * 0.34 * s, h * 0.3, z, 0.06 * s, 0.065 * s, 0.53 * s, T.wood, M.wood);
  }
}
function table(m: Mesh) {
  const w = 6.45,
    d = 2.68,
    y = 1.47;
  // Heavy, simple worktable. Visible end grain, planks, dowels and joinery.
  for (let i = 0; i < 6; i++)
    bevel(
      m,
      0,
      y - 0.106,
      -d / 2 + ((i + 0.5) * d) / 6,
      w,
      0.208,
      d / 6 - 0.01,
      tone(T.woodLight, 0.78 + rand() * 0.18),
      M.wood,
      0.035,
    );
  for (const s of [-1, 1]) {
    bevel(m, 0, y - 0.285, s * (d / 2 - 0.15), w - 0.22, 0.27, 0.18, T.wood, M.wood, 0.024);
    bevel(m, s * (w / 2 - 0.16), y - 0.285, 0, 0.18, 0.27, d - 0.3, T.wood, M.wood, 0.024);
    for (const t of [-1, 1]) {
      const X = s * (w / 2 - 0.33),
        Z = t * (d / 2 - 0.3);
      bevel(m, X, 0.61, Z, 0.23, 1.22, 0.23, T.wood, M.wood, 0.035);
      bevel(m, X, 0.078, Z, 0.27, 0.16, 0.27, tone(T.wood, 0.77), M.wood, 0.025);
      m.ellipsoid(X, y - 0.29, Z + t * 0.103, 0.046, 0.046, 0.016, tone(T.woodLight, 0.72), M.wood, -1, 0, 12, 6);
    }
    m.box(0, 0.43, s * (d / 2 - 0.3), w - 0.65, 0.13, 0.13, T.wood, M.wood);
    m.box(s * (w / 2 - 0.33), 0.43, 0, 0.13, 0.13, d - 0.6, T.wood, M.wood);
  }
  // The prepared royal fare occupies a darker decorative cloth; the plain
  // vessels stand directly on a small undyed cloth at the nearer end.
  textile(m, -1.73, -0.11, 2.73, 1.89, y + 0.012, T.red, C.gold);
  textile(m, 1.51, 0.34, 2.57, 1.53, y + 0.011, T.linen, null);
  const top = y + 0.032;
  ewer(m, -2.39, top, -0.53, 0.85, C.bronze, M.bronze);
  cup(m, -0.63, top, -0.62, 0.77, C.gold, M.gold);
  bowl(m, -1.42, top, -0.39, 0.77, C.silver, M.silver);
  grapes(m, -1.52, top + 0.31, -0.38, 0.66);
  fruit(m, -1.04, top + 0.29, -0.39, 0.82, 0);
  plate(m, -1.85, top, 0.63, 0.95, C.gold, M.bronze);
  bread(m, -2.0, top + 0.23, 0.55, 0.88);
  bread(m, -1.62, top + 0.23, 0.65, 1.0);
  fruit(m, -0.91, top + 0.176, 0.69, 0.76, 2);
  // Daniel's simple alternative is deliberately closest to the camera.
  pitcher(m, 2.11, top, -0.55, 0.94, T.buff);
  pulseBowl(m, 0.9, top, 0.58, 1.14, 0);
  pulseBowl(m, 0.66, top, -0.65, 0.75, 1);
  waterCup(m, 2.26, top, 0.55, 1.02);
  scoop(m, 1.6, top, 1.05);
  // Small stacked dishes and a single lamp give the worktable a lived-in feel.
  plainBowl(m, -0.22, top, -1.02, 0.49, T.darkClay);
  plainBowl(m, -0.22, top + 0.147, -1.02, 0.49, T.clay);
  oilLamp(m, -0.26, top, 0.01, 0.65);
  stool(m, -1.76, -2.24, 1);
  stool(m, 2.49, 2.44, 0.95);
  textile(m, 2.49, 2.43, 1.3, 1.13, 0.01, tone(T.fibre, 0.61), tone(T.fibre, 0.82));
}
function archOpening(m: Mesh, x: number, z: number, r: number, spring: number, depth: number, c: number[]) {
  for (let j = 0; j < 52; j++) {
    const a = (j / 52) * PI,
      b = ((j + 1) / 52) * PI;
    const p = (R: number, t: number, Z: number) => [x + R * Math.cos(t), spring + R * Math.sin(t), Z];
    m.quad(
      p(r, a, z),
      p(r + 0.27, a, z),
      p(r + 0.27, b, z),
      p(r, b, z),
      tone(c, 0.91 + 0.09 * Math.sin(Math.floor(j / 3) * 1.87)),
      M.plaster,
    );
    if (j % 3 === 0)
      m.quad(
        p(r + 0.013, a, z + 0.006),
        p(r + 0.259, a, z + 0.006),
        p(r + 0.259, a + 0.014, z + 0.006),
        p(r + 0.013, a + 0.014, z + 0.006),
        tone(T.darkClay, 0.8),
        M.plaster,
      );
    m.quad(p(r, a, z), p(r, b, z), p(r, b, z - depth), p(r, a, z - depth), tone(c, 0.87), M.plaster);
    const u = r + 0.27;
    m.quad(p(u, a, z), p(u, b, z), [x + u * Math.cos(b), 5.6, z], [x + u * Math.cos(a), 5.6, z], T.wall, M.plaster);
  }
}
function jar(m: Mesh, x: number, y: number, z: number, s: number, c = T.clay) {
  const p = [
    [0, 0],
    [0.19, 0],
    [0.26, 0.032],
    [0.3, 0.12],
    [0.42, 0.26],
    [0.48, 0.43],
    [0.47, 0.63],
    [0.4, 0.83],
    [0.29, 0.95],
    [0.2, 1.03],
    [0.18, 1.13],
    [0.21, 1.16],
    [0.23, 1.2],
    [0.222, 1.23],
    [0.198, 1.22],
    [0.172, 1.16],
    [0.15, 1.1],
    [0.18, 1.0],
  ];
  wheel(
    m,
    x,
    y,
    z,
    p.map(([r, h]) => [r * s, h * s]),
    c,
    40,
    0.01,
  );
  for (const [r, h] of [
    [0.411, 0.254],
    [0.48, 0.43],
    [0.401, 0.831],
    [0.218, 1.18],
  ])
    ring(m, x, y + h * s, z, r * s, 0.004 * s, tone(c, 0.84), M.clay, 32);
}
function shelf(m: Mesh, x: number, z: number) {
  // Wall-niche storage racks with real depth, shadowed jars and woven baskets.
  const y = 2.34,
    w = 3.06;
  for (let j = 0; j < 8; j++) {
    const X = x - w / 2 + ((j + 0.5) * w) / 8;
    bevel(m, X, y, z + 0.02, w / 8 - 0.014, 4.26, 0.14, tone(T.wood, 0.69 + rand() * 0.16), M.wood, 0.023);
  }
  for (const sign of [-1, 1]) bevel(m, x + sign * 1.54, y, z + 0.36, 0.14, 4.28, 0.8, T.wood, M.wood, 0.03);
  for (const h of [0.32, 1.48, 2.67, 3.87]) {
    bevel(m, x, h, z + 0.36, w + 0.16, 0.15, 0.84, T.woodLight, M.wood, 0.027);
    for (const s of [-1, 1]) {
      m.box(x + s * 1.3, h - 0.12, z + 0.37, 0.15, 0.1, 0.61, T.wood, M.wood);
      m.ellipsoid(x + s * 1.49, h, z + 0.797, 0.027, 0.027, 0.015, tone(T.woodLight, 0.72), M.wood, -1, 0, 8, 5);
    }
  }
  // Natural assortment of undecorated pots and baskets, not palace treasures.
  jar(m, x - 0.98, 0.41, z + 0.45, 0.81, T.clay);
  jar(m, x - 0.04, 0.41, z + 0.48, 0.81, T.buff);
  basket(m, x + 0.98, 0.4, z + 0.42, 0.85);
  basket(m, x - 0.95, 1.56, z + 0.42, 0.95, tone(T.fibre, 0.87));
  jar(m, x + 0.1, 1.56, z + 0.45, 0.89, T.darkClay);
  jar(m, x + 1.02, 1.56, z + 0.43, 0.61, T.buff);
  basket(m, x - 0.93, 2.75, z + 0.42, 0.67);
  jar(m, x - 0.14, 2.75, z + 0.45, 0.71, T.clay);
  basket(m, x + 0.82, 2.75, z + 0.42, 0.8);
  plainBowl(m, x - 0.98, 3.95, z + 0.39, 0.67, T.buff);
  plainBowl(m, x + 0.04, 3.95, z + 0.43, 0.6, T.darkClay);
  jar(m, x + 0.94, 3.95, z + 0.45, 0.46, T.clay);
}
function slab(m: Mesh, x: number, y: number, z: number, w: number, d: number, c: number[]) {
  const b = 0.016,
    h = 0.044,
    pts = (r: number, Y: number) => [
      [x - w / 2 + r, Y, z - d / 2 + r],
      [x - w / 2 + r, Y, z + d / 2 - r],
      [x + w / 2 - r, Y, z + d / 2 - r],
      [x + w / 2 - r, Y, z - d / 2 + r],
    ];
  const a = pts(b, y),
    base = pts(0, y - h);
  m.quad(a[0], a[1], a[2], a[3], c, M.floor);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    m.quad(a[i], base[i], base[j], a[j], tone(c, 0.82), M.floor);
  }
}
function room(m: Mesh) {
  // Slightly imperfect slab joints and shallow worn edges.
  m.box(0, -0.2, 1, 17, 0.36, 25, rgb('625549'), M.floor);
  for (let j = -9; j <= 11; j++)
    for (let i = -5; i <= 5; i++) {
      const x = i * 1.26 + (j % 2) * 0.63,
        z = j * 1.15;
      slab(m, x, 0.004 + rand() * 0.006, z, 1.242, 1.132, tone(T.stone, 0.73 + rand() * 0.23));
    }
  const H = 5.75,
    Z = -7.2;
  // Back wall with a working passage into a brighter adjoining corridor.
  m.box(-5.52, H / 2, Z, 2.42, H, 0.54, T.wall, M.plaster);
  m.box(-0.06, H / 2, Z, 2.98, H, 0.54, T.wall, M.plaster);
  m.box(4.11, H / 2, Z, 5.34, H, 0.54, T.wall, M.plaster);
  // arch gap centred left of the still life.
  const aX = -3.04,
    r = 1.27,
    spring = 2.87;
  for (const sg of [-1, 1]) {
    const xx = aX + sg * (r + 0.15);
    bevel(m, xx, spring / 2, Z + 0.25, 0.3, spring, 0.5, T.stone, M.plaster, 0.035);
    bevel(m, xx, 0.13, Z + 0.31, 0.4, 0.26, 0.61, T.stone, M.plaster, 0.03);
    m.box(xx, 2.75, Z + 0.52, 0.41, 0.13, 0.26, C.gold, M.bronze);
  }
  archOpening(m, aX, Z + 0.29, r, spring, 0.57, T.stone);
  m.box(aX, 5.66, Z, 3.14, 0.22, 0.54, T.wall, M.plaster);
  // Behind the opening, real steps, further masonry and a warmer pool of light.
  m.box(aX, -0.03, -10.5, 3.35, 0.13, 6.6, T.stone, M.floor);
  for (const s of [-1, 1]) m.box(aX + s * 1.55, 2.58, -10.45, 0.31, 5.16, 6.4, tone(T.wall, 0.82), M.plaster);
  m.box(aX, 2.6, -13.4, 3.4, 5.2, 0.35, C.blue, M.blue);
  m.box(aX, 3.15, -13.15, 2.62, 0.11, 0.13, C.gold, M.bronze);
  oilLamp(m, aX - 1.0, 1.12, -10.9, 0.71);
  // Back-wall glazed lower dado, plaster ledges, and framed storage alcove.
  for (const [x, w] of [
    [-5.45, 2.7],
    [-0.19, 2.82],
    [4.06, 5.27],
  ]) {
    m.box(x, 0.69, Z + 0.32, w, 1.38, 0.15, T.blue, M.blue);
    m.box(x, 1.44, Z + 0.41, w, 0.11, 0.19, C.gold, M.bronze);
    m.box(x, 0.11, Z + 0.43, w, 0.2, 0.22, T.stone, M.plaster);
  }
  shelf(m, 4.23, Z + 0.54);
  // Panel of understated glazed ornament beside the arch.
  bevel(m, -0.44, 3.02, Z + 0.36, 1.52, 1.79, 0.16, T.blue, M.blue, 0.027);
  for (const s of [-1, 1]) {
    m.box(-0.44 + s * 0.68, 3.02, Z + 0.47, 0.052, 1.6, 0.055, C.gold, M.gold);
    m.box(-0.44, 3.02 + s * 0.77, Z + 0.47, 1.33, 0.052, 0.055, C.gold, M.gold);
  }
  for (let i = 0; i < 3; i++) rosette(m, -0.44, 2.61 + i * 0.4, Z + 0.5, 0.12, C.gold, M.gold, 'wall', 8);
  // Raised plaster architrave and glazed-brick cap follow the rear wall.
  for (const [xx, ww] of [
    [-5.46, 2.52],
    [-0.08, 2.85],
    [4.05, 5.3],
  ]) {
    bevel(m, xx, 5.34, Z + 0.34, ww, 0.19, 0.18, T.stone, M.plaster, 0.026);
    m.box(xx, 5.19, Z + 0.42, ww, 0.067, 0.075, T.blue, M.blue);
  }
  // Side walls, with an actual large recessed high opening, not a painted-on
  // window. The directional light can pass through it to the tabletop.
  m.box(-6.58, H / 2, 1.9, 0.53, H, 18.2, T.wall, M.plaster);
  m.box(-6.26, 0.68, 1.9, 0.15, 1.36, 18.2, T.blue, M.blue);
  m.box(-6.18, 1.43, 1.9, 0.18, 0.11, 18.2, C.gold, M.bronze);
  // Right side: opening between z=2.80 and z=8.85, y=2.25 and y=5.70.
  m.box(6.58, H / 2, -2.23, 0.53, H, 10.0, T.wall, M.plaster);
  m.box(6.58, H / 2, 10.12, 0.53, H, 2.54, T.wall, M.plaster);
  m.box(6.58, 1.1, 5.82, 0.53, 2.2, 6.08, T.wall, M.plaster);
  m.box(6.58, 5.72, 5.82, 0.53, 0.23, 6.08, T.wall, M.plaster);
  m.box(6.3, 2.21, 5.82, 0.94, 0.23, 6.2, T.stone, M.plaster);
  for (const z of [2.79, 8.86]) bevel(m, 6.34, 4.02, z, 0.9, 3.52, 0.24, T.stone, M.plaster, 0.04);
  // Heavy wooden shutters and lintel; slats create believable light and shadow.
  bevel(m, 6.34, 5.47, 5.82, 0.67, 0.31, 6.22, T.wood, M.wood, 0.043);
  for (const z of [3.06, 4.12, 8.53]) bevel(m, 6.35, 3.89, z, 0.17, 3.17, 0.115, T.wood, M.wood, 0.025);
  m.box(6.37, 4.64, 3.54, 0.14, 0.092, 1.11, T.wood, M.wood);
  m.box(6.37, 3.04, 3.54, 0.14, 0.092, 1.11, T.wood, M.wood);
  m.box(6.24, 0.68, 1.9, 0.13, 1.36, 18.2, T.blue, M.blue);
  m.box(6.16, 1.43, 1.9, 0.16, 0.11, 18.2, C.gold, M.bronze);
  // Rugged side-wall pilasters with timber beam joints, not royal columns.
  for (const s of [-1, 1])
    for (const z of [-5.93, -1.55, 9.3]) {
      bevel(m, s * 6.1, 2.82, z, 0.46, 5.6, 0.65, T.stone, M.plaster, 0.05);
      bevel(m, s * 6.1, 0.14, z, 0.76, 0.28, 0.87, T.stone, M.plaster, 0.04);
      bevel(m, s * 6.07, 5.43, z, 0.75, 0.24, 0.91, T.stone, M.plaster, 0.04);
    }
  // Floor-level storage: extra ceramics and simple fibre baskets.
  jar(m, 5.28, 0, -4.45, 1.26, T.darkClay);
  basket(m, 4.99, 0, -3.11, 1.17);
  jar(m, -5.12, 0, -4.6, 1.05, T.buff);
  basket(m, -4.89, 0, -3.15, 1.05, T.fibre);
  oilLamp(m, 4.62, 1.54, -5.52, 0.66);
  // The ceiling is intentionally excluded from the entrance-light shadow pass.
  m.banquetShadowCount = m.v.length / 11;
  m.box(0, 5.91, 1.0, 13.55, 0.27, 18.5, tone(T.wood, 0.68), M.wood);
  for (let j = 0; j < 7; j++) bevel(m, 0, 5.62, -6.3 + j * 2.75, 13.3, 0.33, 0.34, T.wood, M.wood, 0.035);
}
export function buildRoyalProvisions(m: Mesh) {
  seed = 39081;
  resetPalaceProps(3643);
  table(m);
  room(m);
}
