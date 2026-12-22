import type { Mesh } from '../core/mesh.js';

/* Original, historically inspired Babylonian palace interior.
   All objects are real geometry: no projected photographs or billboards. */
const TAU = Math.PI * 2,
  PI = Math.PI;
const rgb = (h: string) => [
  parseInt(h.slice(0, 2), 16) / 255,
  parseInt(h.slice(2, 4), 16) / 255,
  parseInt(h.slice(4, 6), 16) / 255,
];
const C = {
  plaster: rgb('8a6d50'),
  stone: rgb('a9977b'),
  blue: rgb('24425b'),
  navy: rgb('17334a'),
  gold: rgb('c7a268'),
  bronze: rgb('997344'),
  silver: rgb('b7b7ad'),
  wood: rgb('583824'),
  edge: rgb('805737'),
  wine: rgb('4e2021'),
  red: rgb('7b3930'),
  linen: rgb('b7a17b'),
  clay: rgb('9d6448'),
  green: rgb('64763c'),
  black: rgb('282a28'),
  flame: rgb('ffc673'),
};
const M = {
  blue: 1,
  gold: 2,
  silver: 3,
  bronze: 4,
  clay: 6,
  wood: 7,
  fire: 8,
  floor: 10,
  cloth: 11,
  plaster: 14,
  bread: 16,
  fruit: 17,
  liquid: 19,
};
let seed = 1024;
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const tone = (c: number[], k: number) => c.map((v) => Math.min(1, v * k));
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
function bevel(
  m: Mesh,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: number[],
  mat: number,
  b = 0.045,
) {
  b = Math.min(b, w * 0.22, h * 0.38, d * 0.22);
  const ring = (r: number, Y: number) =>
    [
      [-w / 2 + r, -d / 2 + b],
      [-w / 2 + b, -d / 2 + r],
      [w / 2 - b, -d / 2 + r],
      [w / 2 - r, -d / 2 + b],
      [w / 2 - r, d / 2 - b],
      [w / 2 - b, d / 2 - r],
      [-w / 2 + b, d / 2 - r],
      [-w / 2 + r, d / 2 - b],
    ].map(([X, Z]) => [x + X, y + Y, z + Z]);
  const rings = [ring(b * 0.76, -h / 2), ring(0, -h / 2 + b), ring(0, h / 2 - b), ring(b * 0.76, h / 2)];
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 8; i++) {
      const k = (i + 1) % 8;
      m.quad(rings[j][i], rings[j + 1][i], rings[j + 1][k], rings[j][k], c, mat);
    }
  for (let i = 1; i < 7; i++) {
    m.tri(rings[0][0], rings[0][i], rings[0][i + 1], c, mat);
    m.tri(rings[3][0], rings[3][i + 1], rings[3][i], c, mat);
  }
}
function tube(m: Mesh, points: number[][], r: number | ((t: number) => number), col: number[], mat: number, n = 10) {
  const rings = points.map((p, i) => {
    const d = unit(sub(points[Math.min(i + 1, points.length - 1)], points[Math.max(0, i - 1)])),
      a = unit(cross(d, Math.abs(d[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1])),
      b = cross(d, a);
    return Array.from({ length: n }, (_, j) => {
      const t = (j / n) * TAU,
        nn = a.map((v, k) => v * Math.cos(t) + b[k] * Math.sin(t)),
        rr = typeof r === 'function' ? r(i / (points.length - 1)) : r;
      return [p.map((v, k) => v + rr * nn[k]), nn];
    });
  });
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      const q = [rings[j][i], rings[j][k], rings[j + 1][k], rings[j + 1][i]];
      m.tri(q[0][0], q[2][0], q[1][0], col, mat, -1, [q[0][1], q[2][1], q[1][1]]);
      m.tri(q[0][0], q[3][0], q[2][0], col, mat, -1, [q[0][1], q[3][1], q[2][1]]);
    }
}
function ring(m: Mesh, x: number, y: number, z: number, r: number, t: number, c: number[], mat: number, n = 36) {
  m.lathe(
    x,
    y,
    z,
    [
      [r - t, -t * 0.55],
      [r, t * -1],
      [r + t, 0],
      [r, t],
      [r - t, t * 0.55],
    ],
    c,
    mat,
    -1,
    n,
  );
}
function rosette(
  m: Mesh,
  x: number,
  y: number,
  z: number,
  r: number,
  c: number[],
  mat: number,
  plane = 'wall',
  petals = 8,
) {
  const p = (a: number, b: number, h: number) => (plane === 'wall' ? [x + a, y + b, z + h] : [x + a, y + h, z + b]);
  for (let i = 0; i < petals; i++) {
    const t = (i / petals) * TAU,
      pt = (rad: number, th: number, h: number) => p(Math.cos(th) * rad, Math.sin(th) * rad, h);
    const a = pt(r * 0.17, t, 0.006),
      b = pt(r * 0.66, t - 0.26, 0.018),
      d = pt(r * 0.66, t + 0.26, 0.018),
      e = pt(r, t, 0.004),
      mid = pt(r * 0.53, t, 0.034);
    m.tri(a, b, mid, c, mat);
    m.tri(b, e, mid, c, mat);
    m.tri(e, d, mid, c, mat);
    m.tri(d, a, mid, c, mat);
  }
  if (plane === 'wall') m.ellipsoid(x, y, z + 0.025, r * 0.24, r * 0.24, r * 0.09, c, mat, -1, 0, 10, 5);
  else m.ellipsoid(x, y + 0.025, z, r * 0.24, r * 0.09, r * 0.24, c, mat, -1, 0, 10, 5);
}
function engraving(
  m: Mesh,
  x: number,
  y: number,
  z: number,
  r: number,
  number: number,
  c: number[],
  mat: number,
  sz = 0.03,
) {
  for (let i = 0; i < number; i++) {
    const t = (i / number) * TAU;
    const a = [x + Math.cos(t) * r, y, z + Math.sin(t) * r],
      b = [x + Math.cos(t + 0.045) * (r + sz * 0.25), y + sz, z + Math.sin(t + 0.045) * (r + sz * 0.25)],
      d = [x + Math.cos(t - 0.045) * (r + sz * 0.25), y + sz, z + Math.sin(t - 0.045) * (r + sz * 0.25)],
      e = [x + Math.cos(t) * r, y + sz * 2, z + Math.sin(t) * r];
    m.tri(a, b, e, c, mat);
    m.tri(a, e, d, c, mat);
  }
}
function cup(m: Mesh, x: number, y: number, z: number, s: number, c = C.gold, mat = M.gold) {
  const profile = [
    [0, 0],
    [0.21, 0],
    [0.25, 0.025],
    [0.25, 0.048],
    [0.21, 0.063],
    [0.12, 0.075],
    [0.095, 0.12],
    [0.07, 0.24],
    [0.07, 0.34],
    [0.095, 0.38],
    [0.145, 0.42],
    [0.22, 0.48],
    [0.275, 0.56],
    [0.29, 0.65],
    [0.306, 0.74],
    [0.318, 0.755],
    [0.319, 0.773],
    [0.303, 0.783],
    [0.289, 0.768],
    [0.28, 0.735],
    [0.264, 0.66],
    [0.247, 0.58],
    [0.195, 0.5],
    [0.13, 0.45],
    [0.05, 0.435],
    [0, 0.435],
  ].map(([r, h]) => [r * s, h * s]);
  m.lathe(x, y, z, profile, c, mat, -1, 40);
  ring(m, x, y + 0.05 * s, z, 0.247 * s, 0.013 * s, tone(c, 0.79), mat);
  ring(m, x, y + 0.665 * s, z, 0.295 * s, 0.01 * s, tone(c, 1.29), mat);
  engraving(m, x, y + 0.6 * s, z, 0.281 * s, 32, tone(c, 1.24), mat, 0.025 * s);
  // Surface slightly below the rolled lip, inside the bowl.
  m.lathe(
    x,
    y,
    z,
    [
      [0.282 * s, 0.702 * s],
      [0, 0.702 * s],
    ],
    C.wine,
    M.liquid,
    -1,
    40,
  );
}
function bowl(m: Mesh, x: number, y: number, z: number, s: number, c = C.bronze, mat = M.bronze) {
  const p = [
    [0, 0],
    [0.28, 0],
    [0.32, 0.025],
    [0.32, 0.065],
    [0.26, 0.08],
    [0.32, 0.11],
    [0.43, 0.16],
    [0.53, 0.23],
    [0.61, 0.33],
    [0.65, 0.4],
    [0.68, 0.435],
    [0.68, 0.456],
    [0.66, 0.469],
    [0.631, 0.454],
    [0.62, 0.42],
    [0.56, 0.34],
    [0.45, 0.255],
    [0.3, 0.185],
    [0.13, 0.15],
    [0, 0.15],
  ];
  m.lathe(
    x,
    y,
    z,
    p.map(([r, h]) => [r * s, h * s]),
    c,
    mat,
    -1,
    48,
  );
  ring(m, x, y + 0.435 * s, z, 0.67 * s, 0.013 * s, tone(c, 1.22), mat);
  ring(m, x, y + 0.35 * s, z, 0.622 * s, 0.011 * s, tone(c, 0.83), mat);
  engraving(m, x, y + 0.28 * s, z, 0.581 * s, 48, tone(c, 1.22), mat, 0.028 * s);
}
function plate(m: Mesh, x: number, y: number, z: number, s: number, c = C.silver, mat = M.silver) {
  m.lathe(
    x,
    y,
    z,
    [
      [0, 0],
      [0.27 * s, 0],
      [0.3 * s, 0.028],
      [0.32 * s, 0.04],
      [0.52 * s, 0.05],
      [0.62 * s, 0.09],
      [0.68 * s, 0.13],
      [0.68 * s, 0.16],
      [0.65 * s, 0.17],
      [0.6 * s, 0.139],
      [0.49 * s, 0.11],
      [0.29 * s, 0.08],
      [0, 0.08],
    ],
    c,
    mat,
    -1,
    44,
  );
  ring(m, x, y + 0.143, z, 0.653 * s, 0.01, tone(c, 1.2), mat);
  ring(m, x, y + 0.119, z, 0.593 * s, 0.009, tone(c, 0.72), mat);
}
function ewer(m: Mesh, x: number, y: number, z: number, s: number, c = C.bronze, mat = M.bronze) {
  const P = [
    [0, 0],
    [0.26, 0],
    [0.35, 0.035],
    [0.35, 0.072],
    [0.28, 0.095],
    [0.3, 0.15],
    [0.4, 0.23],
    [0.49, 0.39],
    [0.51, 0.55],
    [0.49, 0.7],
    [0.43, 0.81],
    [0.34, 0.9],
    [0.25, 0.99],
    [0.19, 1.09],
    [0.17, 1.22],
    [0.19, 1.31],
    [0.26, 1.37],
    [0.28, 1.41],
    [0.28, 1.44],
    [0.245, 1.445],
    [0.215, 1.4],
    [0.155, 1.3],
    [0.145, 1.19],
    [0.17, 1.08],
    [0.19, 1.01],
  ];
  m.lathe(
    x,
    y,
    z,
    P.map(([r, h]) => [r * s, h * s]),
    c,
    mat,
    -1,
    56,
  );
  const band = (hh: number, r: number, w: number, clr: number[]) =>
    ring(m, x, y + hh * s, z, r * s, w * s, clr, mat, 48);
  // Incised exterior bands and raised metalwork.
  for (const [hh, r] of [
    [0.085, 0.32],
    [0.29, 0.447],
    [0.49, 0.507],
    [0.7, 0.49],
    [0.84, 0.409],
    [1.28, 0.186],
    [1.4, 0.267],
  ])
    band(hh, r, 0.009, tone(c, mat === M.clay ? 0.64 : 1.27));
  engraving(m, x, y + 0.49 * s, z, 0.512 * s, 56, tone(c, mat === M.clay ? 0.62 : 1.28), mat, 0.072 * s);
  // Swept, flattened handle with broad joints and a separate lip/spout.
  let pts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    pts.push([x + s * (0.19 + 0.62 * Math.sin(PI * t) + 0.19 * t), y + s * (1.28 - 0.79 * t), z - 0.04 * s]);
  }
  tube(m, pts, (t) => s * (0.046 + 0.015 * Math.sin(t * PI)), tone(c, 0.91), mat, 16);
  for (const t of [0, 1])
    m.ellipsoid(
      ...(pts[t ? pts.length - 1 : 0] as [number, number, number]),
      0.1 * s,
      0.085 * s,
      0.09 * s,
      c,
      mat,
      -1,
      0,
      18,
      10,
    );
  // Long formed pouring spout is only on the bronze ewer.
  if (mat !== M.clay) {
    pts = [];
    for (let i = 0; i <= 17; i++) {
      const t = i / 17;
      pts.push([x - s * (0.39 + 0.48 * t), y + s * (0.8 + 0.57 * t * t), z + 0.04 * s]);
    }
    tube(m, pts, (t) => s * (0.112 - 0.052 * t), c, mat, 18);
    const tip = pts[pts.length - 1];
    m.ellipsoid(tip[0], tip[1] + 0.015 * s, tip[2], 0.051 * s, 0.039 * s, 0.059 * s, C.black, M.liquid, -1, 0, 16, 8);
  }
}
function bread(m: Mesh, x: number, y: number, z: number, s: number) {
  const col = tone(rgb('b98445'), 0.89 + rand() * 0.22),
    ry = 0.15 * s,
    rx = (0.36 + rand() * 0.08) * s,
    rz = (0.25 + rand() * 0.05) * s,
    rot = rand() * TAU,
    cs = Math.cos(rot),
    sn = Math.sin(rot);
  const p = (a: number, b: number) => {
    const q = 1 + 0.046 * Math.sin(a * 5 + 2 * b) + 0.034 * Math.sin(a * 9 - b * 4);
    const xx = rx * Math.cos(a) * Math.cos(b) * q,
      zz = rz * Math.sin(a) * Math.cos(b) * q;
    return [x + xx * cs - zz * sn, y + ry * Math.max(-0.45, Math.sin(b)) * q, z + xx * sn + zz * cs];
  };
  const normal = (a: number, b: number) => {
    if (b < -1.4) return [0, -1, 0];
    if (b > 1.4) return [0, 1, 0];
    return unit(cross(sub(p(a, b + 0.008), p(a, b - 0.008)), sub(p(a + 0.008, b), p(a - 0.008, b))));
  };
  const n = 40,
    k = 20;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < k; j++) {
      const a = (i / n) * TAU,
        b = ((i + 1) / n) * TAU,
        c = (j / k) * PI - PI / 2,
        d = ((j + 1) / k) * PI - PI / 2;
      const ps = [p(a, c), p(b, c), p(b, d), p(a, d)],
        ns = [normal(a, c), normal(b, c), normal(b, d), normal(a, d)];
      m.tri(ps[0], ps[3], ps[2], col, M.bread, -1, [ns[0], ns[3], ns[2]]);
      m.tri(ps[0], ps[2], ps[1], col, M.bread, -1, [ns[0], ns[2], ns[1]]);
    }
  // Knife scores with raised golden edges; random grains on crust.
  for (let k = -1; k <= 1; k++) {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const t = -0.58 + i * 0.116,
        xx = k * 0.12 * s + t * 0.07 * s,
        zz = t * rz,
        yy = ry * Math.sqrt(Math.max(0.08, 1 - (xx * xx) / (rx * rx) - (zz * zz) / (rz * rz)));
      pts.push([x + xx * cs - zz * sn, y + yy * 0.99, z + xx * sn + zz * cs]);
    }
    tube(m, pts, 0.009 * s, rgb('754b26'), M.bread, 5);
  }
  for (let i = 0; i < 24; i++) {
    const a = rand() * TAU,
      b = 0.18 + rand() * 1.33,
      pt = p(a, b);
    m.ellipsoid(
      ...(pt as [number, number, number]),
      0.017 * s,
      0.008 * s,
      0.009 * s,
      rgb('d5ad72'),
      M.bread,
      -1,
      rand(),
      7,
      4,
    );
  }
}
function grapes(m: Mesh, x: number, y: number, z: number, s: number, light = false) {
  const cols = (
    light ? ['859449', '879d51', '9faa65', '6a7c35'] : ['55334e', '624355', '463449', '72505c', '3d314a']
  ).map(rgb);
  for (let k = 0; k < 3; k++) {
    const n = [14, 9, 4][k],
      r = [0.33, 0.24, 0.13][k] * s;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + k * 0.9,
        rad = r * (0.65 + rand() * 0.4),
        ss = (0.098 + rand() * 0.05) * s;
      m.ellipsoid(
        x + Math.cos(a) * rad,
        y + k * 0.136 * s + (rand() - 0.5) * 0.073 * s,
        z + Math.sin(a) * rad,
        ss,
        ss * (0.96 + rand() * 0.25),
        ss,
        cols[Math.floor(rand() * cols.length)],
        M.fruit,
        -1,
        rand(),
        16,
        10,
      );
    }
  }
  tube(
    m,
    [
      [x, y + 0.28 * s, z],
      [x + 0.06 * s, y + 0.42 * s, z + 0.01 * s],
      [x + 0.15 * s, y + 0.46 * s, z + 0.1 * s],
    ],
    0.014 * s,
    rgb('6c6b31'),
    M.wood,
    7,
  );
}
function fruit(m: Mesh, x: number, y: number, z: number, s: number, kind = 0) {
  const c = kind === 0 ? rgb('92433d') : kind === 1 ? rgb('60814b') : rgb('855339'),
    r = (kind === 2 ? 0.125 : 0.19) * s;
  m.ellipsoid(x, y, z, r, r * (kind === 2 ? 1.22 : 0.93), r * 0.95, c, M.fruit, -1, rand() * 0.3 - 0.15, 24, 15);
  if (kind === 0) {
    for (let i = 0; i < 6; i++) {
      const t = (i / 6) * TAU;
      m.taperBetween(
        [x + Math.cos(t) * r * 0.18, y + r * 0.86, z + Math.sin(t) * r * 0.18],
        [x + Math.cos(t) * r * 0.39, y + r * 1.22, z + Math.sin(t) * r * 0.39],
        r * 0.12,
        0.008 * s,
        rgb('9b6c42'),
        M.wood,
        -1,
        6,
      );
    }
  } else
    m.taperBetween(
      [x, y + r * 0.94, z],
      [x + 0.025 * s, y + r * 1.26, z + 0.014 * s],
      0.019 * s,
      0.008 * s,
      rgb('58462a'),
      M.wood,
      -1,
      8,
    );
}
function runner(m: Mesh) {
  const x0 = -4.29,
    x1 = 4.29,
    half = 0.68,
    base = 1.61;
  const f = (x: number, z: number) => [x, base + 0.009 * Math.sin(z * 14 + x * 4) + 0.003 * Math.sin(x * 37), z];
  for (let i = 0; i < 85; i++)
    for (let j = 0; j < 14; j++) {
      const a = x0 + ((x1 - x0) * i) / 85,
        b = x0 + ((x1 - x0) * (i + 1)) / 85,
        u = -half + (2 * half * j) / 14,
        v = -half + (2 * half * (j + 1)) / 14;
      let c = C.red;
      if (j === 0 || j === 13) c = C.navy;
      else if (j === 1 || j === 12) c = C.gold;
      else if (j === 2 || j === 11) c = rgb('4a2829');
      m.quad(f(a, u), f(a, v), f(b, v), f(b, u), c, M.cloth);
    }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 22; i++)
      for (let j = 0; j < 14; j++) {
        const t = i / 22,
          T = (i + 1) / 22,
          u = -half + (2 * half * j) / 14,
          v = -half + (2 * half * (j + 1)) / 14;
        const g = (k: number, z: number) => [
          s * (4.29 + 0.11 * Math.sin(k * 2.1) + 0.025 * Math.sin(z * 18) * k),
          base - 0.81 * k,
          z,
        ];
        m.quad(
          g(t, u),
          g(T, u),
          g(T, v),
          g(t, v),
          j === 0 || j === 13 ? C.navy : j === 1 || j === 12 || i > 19 ? C.gold : C.red,
          M.cloth,
        );
      }
    for (let j = 0; j < 30; j++) {
      const z = -half + (j * 2 * half) / 29,
        x = s * (4.29 + 0.11 * Math.sin(2.1) + 0.025 * Math.sin(z * 18));
      m.taperBetween(
        [x, 0.8, z],
        [x + s * 0.018, 0.69 - rand() * 0.035, z + 0.013 * (rand() - 0.5)],
        0.009,
        0.005,
        C.gold,
        M.cloth,
        -1,
        5,
      );
    }
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.91;
    const t = 0.25;
    m.quad([x - t, 1.632, 0], [x, 1.632, -t], [x + t, 1.632, 0], [x, 1.632, t], C.navy, M.cloth);
    rosette(m, x, 1.638, 0, 0.16, C.gold, M.cloth, 'floor', 8);
  }
}
function leg(m: Mesh, x: number, z: number, h: number) {
  m.lathe(
    x,
    0,
    z,
    [
      [0, 0],
      [0.2, 0],
      [0.23, 0.04],
      [0.23, 0.11],
      [0.19, 0.15],
      [0.16, 0.2],
      [0.17, 0.29],
      [0.13, 0.36],
      [0.105, 0.46],
      [0.108, h - 0.48],
      [0.15, h - 0.36],
      [0.21, h - 0.31],
      [0.22, h - 0.26],
      [0.18, h - 0.23],
      [0.2, h - 0.18],
      [0.2, h - 0.1],
      [0, h - 0.1],
    ],
    C.wood,
    M.wood,
    -1,
    24,
  );
  for (const y of [0.17, 0.29, h - 0.28, h - 0.18]) ring(m, x, y, z, y > 0.8 ? 0.2 : 0.17, 0.011, C.edge, M.wood, 24);
}
function chair(m: Mesh, x: number, z: number, back = false) {
  const w = 1.04,
    d = 0.82;
  for (const xx of [-1, 1])
    for (const zz of [-1, 1]) {
      const X = x + xx * 0.4,
        Z = z + zz * 0.31;
      m.lathe(
        X,
        0,
        Z,
        [
          [0, 0],
          [0.085, 0],
          [0.09, 0.06],
          [0.064, 0.11],
          [0.065, 0.27],
          [0.052, 0.57],
          [0.095, 0.65],
          [0.095, 0.74],
          [0, 0.74],
        ],
        C.wood,
        M.wood,
        -1,
        14,
      );
    }
  bevel(m, x, 0.67, z, w, 0.14, d, C.wood, M.wood, 0.045);
  bevel(m, x, 0.79, z, w * 0.93, 0.19, d * 0.96, C.red, M.cloth, 0.075);
  for (const s of [-1, 1]) {
    m.box(x, 0.32, z + s * 0.31, 0.8, 0.06, 0.06, C.edge, M.wood);
    m.box(x + s * 0.4, 0.32, z, 0.06, 0.06, 0.62, C.edge, M.wood);
  }
  if (back) {
    for (const s of [-1, 1]) {
      m.lathe(
        x + s * 0.43,
        0.73,
        z - 0.33,
        [
          [0.075, 0],
          [0.085, 0.1],
          [0.06, 0.16],
          [0.065, 0.94],
          [0.08, 1.05],
          [0.09, 1.11],
          [0, 1.15],
        ],
        C.wood,
        M.wood,
        -1,
        16,
      );
    }
    bevel(m, x, 1.54, z - 0.35, 0.94, 0.51, 0.14, C.wood, M.wood, 0.045);
    bevel(m, x, 1.54, z - 0.26, 0.8, 0.36, 0.055, C.navy, M.cloth, 0.02);
    rosette(m, x, 1.54, z - 0.225, 0.115, C.gold, M.gold);
  }
}
function flame(m: Mesh, x: number, y: number, z: number, s: number) {
  const p = [];
  for (let k = 0; k <= 15; k++) {
    const t = k / 15;
    const r = Math.sin(t * PI) ** 0.8 * 0.105 * s,
      dy = 0.35 * s * t;
    p.push([r, dy]);
  }
  m.lathe(x, y, z, p, C.flame, M.fire, -1, 18, 0.68);
  m.ellipsoid(x - 0.035 * s, y + 0.12 * s, z, 0.052 * s, 0.124 * s, 0.047 * s, rgb('e58b33'), M.fire, -1, -0.24, 12, 8);
  m.lathe(
    x + 0.02 * s,
    y + 0.015 * s,
    z + 0.025 * s,
    [
      [0, 0],
      [0.037 * s, 0.025 * s],
      [0.045 * s, 0.085 * s],
      [0.03 * s, 0.15 * s],
      [0, 0.23 * s],
    ],
    rgb('fff3c4'),
    M.fire,
    -1,
    12,
    0.7,
  );
}
function oilLamp(m: Mesh, x: number, y: number, z: number, s: number) {
  m.lathe(
    x,
    y,
    z,
    [
      [0, 0],
      [0.17 * s, 0],
      [0.18 * s, 0.035 * s],
      [0.12 * s, 0.07 * s],
      [0.07 * s, 0.14 * s],
      [0.07 * s, 0.24 * s],
      [0.16 * s, 0.29 * s],
      [0.24 * s, 0.34 * s],
      [0.27 * s, 0.4 * s],
      [0.25 * s, 0.42 * s],
      [0.21 * s, 0.37 * s],
      [0, 0.37 * s],
    ],
    C.bronze,
    M.bronze,
    -1,
    30,
    0.75,
  );
  const a = [x - 0.16 * s, y + 0.35 * s, z],
    b = [x - 0.38 * s, y + 0.41 * s, z];
  m.taperBetween(a, b, 0.1 * s, 0.06 * s, C.bronze, M.bronze, -1, 14);
  flame(m, b[0], b[1], b[2], 0.66 * s);
}
function carpet(m: Mesh) {
  // Woven banquet carpet with stepped lozenges and multiple keyline borders.
  const W = 5.55,
    D = 3.47,
    red = rgb('663b36'),
    dark = rgb('283d46'),
    ochre = rgb('a98b5d'),
    muted = rgb('80584b');
  function rect(x: number, z: number, w: number, d: number, y: number, c: number[]) {
    m.quad(
      [x - w / 2, y, z - d / 2],
      [x - w / 2, y, z + d / 2],
      [x + w / 2, y, z + d / 2],
      [x + w / 2, y, z - d / 2],
      c,
      M.cloth,
    );
  }
  function diamond(x: number, z: number, rx: number, rz: number, y: number, c: number[]) {
    m.quad([x - rx, y, z], [x, y, z + rz], [x + rx, y, z], [x, y, z - rz], c, M.cloth);
  }
  rect(0, 0, W * 2, D * 2, 0.014, dark);
  rect(0, 0, W * 2 - 0.16, D * 2 - 0.16, 0.016, ochre);
  rect(0, 0, W * 2 - 0.23, D * 2 - 0.23, 0.018, red);
  rect(0, 0, W * 2 - 0.49, D * 2 - 0.49, 0.02, ochre);
  rect(0, 0, W * 2 - 0.57, D * 2 - 0.57, 0.022, dark);
  rect(0, 0, W * 2 - 0.9, D * 2 - 0.9, 0.024, muted);
  rect(0, 0, W * 2 - 1.03, D * 2 - 1.03, 0.026, red);
  // Interlocking border motifs, small enough to keep the table as the focal point.
  for (const s of [-1, 1]) {
    for (let k = 0; k < 31; k++) {
      const x = -5.12 + k * 0.341,
        z = s * (D - 0.39);
      diamond(x, z, 0.13, 0.115, 0.029, ochre);
      diamond(x, z, 0.064, 0.052, 0.031, dark);
    }
    for (let k = 0; k < 18; k++) {
      const z = -2.93 + k * 0.345,
        x = s * (W - 0.39);
      diamond(x, z, 0.115, 0.13, 0.029, ochre);
      diamond(x, z, 0.052, 0.064, 0.031, dark);
    }
    for (let k = 0; k < 89; k++) {
      const x = -5.43 + k * 0.124,
        z = s * D;
      m.taperBetween(
        [x, 0.019, z],
        [x + (rand() - 0.5) * 0.022, 0.013, z + s * (0.09 + rand() * 0.058)],
        0.009,
        0.004,
        ochre,
        M.cloth,
        -1,
        5,
      );
    }
  }
  for (let x = -4.5; x <= 4.6; x += 1.5)
    for (let z = -2.1; z <= 2.2; z += 1.4) {
      diamond(x, z, 0.52, 0.54, 0.029, dark);
      diamond(x, z, 0.4, 0.42, 0.031, ochre);
      diamond(x, z, 0.34, 0.35, 0.033, red);
      diamond(x, z, 0.21, 0.23, 0.035, dark);
      diamond(x, z, 0.095, 0.11, 0.037, ochre);
    }
}
function table(m: Mesh) {
  const w = 8.65,
    d = 3.25;
  // Separate softened planks, inset apron and carved legs.
  for (let i = 0; i < 6; i++)
    bevel(
      m,
      0,
      1.49,
      -d / 2 + ((i + 0.5) * d) / 6,
      w,
      0.19,
      d / 6 - 0.008,
      tone(C.edge, 0.85 + rand() * 0.18),
      M.wood,
      0.029,
    );
  for (const s of [-1, 1]) {
    bevel(m, 0, 1.29, s * (d / 2 - 0.14), w - 0.25, 0.28, 0.16, C.wood, M.wood, 0.035);
    bevel(m, s * (w / 2 - 0.15), 1.29, 0, 0.16, 0.28, d - 0.27, C.wood, M.wood, 0.035);
    bevel(m, 0, 1.385, s * (d / 2 - 0.054), w - 0.1, 0.035, 0.052, C.gold, M.bronze, 0.008);
    for (let i = 0; i < 15; i++) {
      const x = -3.9 + i * 0.56;
      if (s === 1) rosette(m, x, 1.265, s * (d / 2 - 0.055), 0.084, C.edge, M.wood);
    }
    for (const t of [-1, 1]) leg(m, s * (w / 2 - 0.31), t * (d / 2 - 0.3), 1.48);
  }
  runner(m);
  const y = 1.6;
  // Hero still life: substantial, individually modelled vessels and varied produce.
  ewer(m, 0.47, y, -0.2, 1.14, C.bronze, M.bronze);
  ewer(m, -2.85, y, -0.63, 0.79, rgb('a65f3d'), M.clay);
  ewer(m, 3.2, y, -0.75, 0.86, rgb('685b47'), M.bronze);
  bowl(m, 1.85, y, 0.55, 1.02, C.silver, M.silver);
  grapes(m, 1.72, y + 0.41, 0.52, 0.91);
  grapes(m, 2.08, y + 0.35, 0.74, 0.72, true);
  bowl(m, -1.43, y, 0.35, 0.93, C.bronze, M.bronze);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    fruit(m, -1.43 + Math.cos(a) * 0.29, y + 0.34, 0.35 + Math.sin(a) * 0.29, 0.98, i % 2);
  }
  fruit(m, -1.37, y + 0.58, 0.36, 1.05, 0);
  plate(m, -3.07, y, 0.65, 1.16, C.silver, M.silver);
  bread(m, -3.22, y + 0.23, 0.52, 1.09);
  bread(m, -2.86, y + 0.22, 0.76, 0.95);
  bread(m, -3.12, y + 0.36, 0.73, 0.88);
  plate(m, 3.34, y, 0.69, 1.05, C.gold, M.bronze);
  bread(m, 3.41, y + 0.23, 0.72, 1.0);
  fruit(m, 3.05, y + 0.25, 0.54, 0.9, 2);
  fruit(m, 3.5, y + 0.23, 0.39, 1.1, 2);
  for (const [x, z, s, material] of [
    [-3.88, -0.17, 0.8, M.gold],
    [-2.03, -0.89, 0.84, M.silver],
    [-0.49, -0.96, 0.88, M.gold],
    [1.45, -0.93, 0.8, M.silver],
    [2.52, -0.63, 0.72, M.gold],
    [3.88, 0.14, 0.77, M.silver],
    [-0.31, 1.11, 0.78, M.gold],
  ]) {
    cup(m, x, y, z, s, material === M.gold ? C.gold : C.silver, material);
  }
  oilLamp(m, -0.23, y, -0.05, 0.78);
  plate(m, 0.65, y, 1.05, 0.56, C.silver, M.silver);
  fruit(m, 0.65, y + 0.18, 1.05, 0.6, 2);
  for (const [x, z] of [
    [-2.05, 2.25],
    [2.69, 2.35],
    [-3.35, -2.23],
    [-1.68, -2.23],
    [0, -2.23],
    [1.68, -2.23],
    [3.35, -2.23],
  ])
    chair(m, x, z, z < 0);
}
function column(m: Mesh, x: number, z: number) {
  const s = C.stone;
  for (const [y, w, h] of [
    [0.13, 1.75, 0.26],
    [0.34, 1.48, 0.17],
    [0.49, 1.22, 0.16],
  ])
    bevel(m, x, y, z, w, h, w, tone(s, 0.85), M.plaster, 0.045);
  m.lathe(
    x,
    0,
    z,
    [
      [0.65, 0.5],
      [0.68, 0.54],
      [0.68, 0.65],
      [0.58, 0.71],
      [0.52, 0.78],
      [0.51, 1.08],
      [0.5, 1.18],
      [0.47, 5.9],
      [0.48, 6.65],
      [0.55, 6.84],
      [0.65, 6.91],
      [0.65, 7.05],
      [0.55, 7.12],
      [0.74, 7.42],
      [0.78, 7.54],
    ],
    s,
    M.plaster,
    -1,
    44,
  );
  for (const [y, r] of [
    [0.73, 0.59],
    [0.99, 0.53],
    [1.15, 0.51],
    [5.87, 0.48],
    [6.65, 0.49],
    [6.94, 0.65],
    [7.05, 0.65],
    [7.48, 0.76],
  ])
    ring(
      m,
      x,
      y,
      z,
      r,
      0.024,
      y < 1.2 || y > 6.5 ? C.bronze : rgb('73604b'),
      y < 1.2 || y > 6.5 ? M.bronze : M.plaster,
      40,
    );
  // Reed-like relief and petals beneath the capital.
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU;
    const pt = (r: number, y: number, theta: number) => [x + r * Math.cos(theta), y, z + r * Math.sin(theta)];
    m.tri(pt(0.52, 0.78, a), pt(0.529, 0.91, a - 0.045), pt(0.52, 1.05, a), C.navy, M.blue);
    m.tri(pt(0.52, 0.78, a), pt(0.529, 0.91, a + 0.045), pt(0.52, 1.05, a), C.navy, M.blue);
  }
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU,
      cos = Math.cos(a),
      sin = Math.sin(a);
    m.taperBetween(
      [x + 0.503 * cos, 1.24, z + 0.503 * sin],
      [x + 0.479 * cos, 5.81, z + 0.479 * sin],
      0.025,
      0.024,
      tone(s, 0.91),
      M.plaster,
      -1,
      7,
    );
    const p = [];
    for (let j = 0; j <= 9; j++) {
      const t = j / 9,
        r = 0.52 + 0.19 * t;
      p.push([x + r * cos, 6.93 + t * 0.48, z + r * sin]);
    }
    tube(m, p, (t) => 0.048 + 0.03 * t, C.bronze, M.bronze, 8);
  }
  bevel(m, x, 7.64, z, 1.73, 0.19, 1.73, C.navy, M.blue, 0.035);
  bevel(m, x, 7.83, z, 1.93, 0.19, 1.93, C.stone, M.plaster, 0.04);
}
function sconce(m: Mesh, x: number, z: number) {
  // A raised oil basin, curling support, wax-coloured flame.
  const y = 3.45;
  m.lathe(
    x,
    y,
    z,
    [
      [0.06, -0.43],
      [0.09, -0.41],
      [0.1, -0.14],
      [0.19, -0.08],
      [0.34, 0.02],
      [0.36, 0.12],
      [0.28, 0.15],
      [0.26, 0.1],
      [0.12, 0.06],
      [0, 0.06],
    ],
    C.bronze,
    M.bronze,
    -1,
    30,
  );
  ring(m, x, y + 0.11, z, 0.357, 0.018, C.gold, M.gold, 32);
  flame(m, x, y + 0.15, z, 1.25);
}
function panel(m: Mesh, x: number, y: number, z: number, w: number, h: number) {
  bevel(m, x, y, z, w + 0.13, h + 0.13, 0.13, C.stone, M.plaster, 0.045);
  bevel(m, x, y, z + 0.09, w, h, 0.095, C.blue, M.blue, 0.026);
  for (const s of [-1, 1]) {
    m.box(x + s * (w / 2 - 0.1), y, z + 0.16, 0.041, h - 0.17, 0.045, C.gold, M.gold);
    m.box(x, y + s * (h / 2 - 0.1), z + 0.16, w - 0.18, 0.041, 0.045, C.gold, M.gold);
  }
  for (let j = 0; j < 3; j++) {
    const yy = y + (j - 1) * h * 0.28;
    rosette(m, x, yy, z + 0.168, 0.21, C.gold, M.gold, 'wall', 12);
  }
}
function hall(m: Mesh) {
  const stone = C.plaster,
    blue = C.blue;
  // Worn limestone slabs are individually bevelled, including real joints.
  m.box(0, -0.16, 2, 34, 0.28, 49, rgb('675b4c'), M.floor);
  for (let j = -11; j <= 17; j++)
    for (let i = -7; i <= 7; i++) {
      const x = i * 1.7 + (j % 2) * 0.85,
        z = j * 1.45;
      bevel(m, x, -0.037, z, 1.682, 0.081, 1.432, tone(C.stone, 0.74 + rand() * 0.22), M.floor, 0.016);
    }
  // Tall architectural rhythm, layered glazed brick dados and carved dado caps.
  for (const s of [-1, 1]) {
    m.box(s * 10.8, 4.4, 3, 0.66, 8.8, 40, stone, M.plaster);
    m.box(s * 10.43, 1.4, 3, 0.19, 2.8, 40, blue, M.blue);
    for (const [y, h, d, c, mat] of [
      [0.18, 0.24, 0.3, C.stone, M.plaster],
      [2.86, 0.13, 0.3, C.gold, M.bronze],
      [3.1, 0.3, 0.22, C.navy, M.blue],
      [3.3, 0.085, 0.3, C.gold, M.gold],
      [7.93, 0.36, 0.3, C.navy, M.blue],
      [7.67, 0.08, 0.4, C.gold, M.bronze],
    ] as [number, number, number, number[], number][])
      m.box(s * 10.34, y, 3, d, h, 40, c, mat);
    for (let j = 0; j < 6; j++) {
      const z = -12 + j * 5.9;
      column(m, s * 7.9, z);
      if (j < 5) {
        const pz = z + 2.9;
        bevel(m, s * 10.32, 4.92, pz, 0.18, 2.73, 3.9, C.stone, M.plaster, 0.045);
        m.box(s * 10.18, 4.92, pz, 0.12, 2.4, 3.54, C.navy, M.blue);
        for (const t of [-1, 1]) {
          m.box(s * 10.1, 4.92 + t * 1.12, pz, 0.05, 0.045, 3.29, C.gold, M.gold);
          m.box(s * 10.1, 4.92, pz + t * 1.62, 0.05, 2.24, 0.045, C.gold, M.gold);
        }
        // Alternating eight-petal rosettes and stylised sacred-tree ornament, in glazed brick.
        const cx = s * 10.07;
        for (const zz of [-1.13, 1.13])
          for (const yy of [4.28, 5.57]) {
            for (let k = 0; k < 8; k++) {
              const a = (k / 8) * TAU;
              const pt = (r: number, t: number) => [cx, yy + Math.cos(t) * r, pz + zz + Math.sin(t) * r];
              m.tri(pt(0.05, a), pt(0.16, a - 0.27), pt(0.24, a), C.gold, M.gold);
              m.tri(pt(0.05, a), pt(0.24, a), pt(0.16, a + 0.27), C.gold, M.gold);
            }
          }
        m.box(cx, 4.92, pz, 0.045, 1.63, 0.07, C.gold, M.gold);
        for (let k = 0; k < 5; k++) {
          const yy = 4.3 + k * 0.29,
            rr = 0.55 - 0.055 * k;
          for (const t of [-1, 1]) {
            const pt = [
              [cx, yy, pz],
              [cx, yy + 0.21, pz + t * rr],
              [cx, yy + 0.1, pz + t * rr * 0.6],
              [cx, yy + 0.015, pz + t * rr * 0.23],
            ];
            m.quad(pt[0], pt[1], pt[2], pt[3], C.gold, M.gold);
          }
        }
        m.ellipsoid(cx, 5.78, pz, 0.04, 0.14, 0.14, C.gold, M.gold, -1, 0, 12, 8);
      }
      if (j < 4) sconce(m, s * 7.9, z + 0.91);
    }
    bevel(m, s * 7.9, 8.15, 1.9, 2.0, 0.48, 35, C.stone, M.plaster, 0.052);
    m.box(s * 7.9, 8.46, 1.9, 1.91, 0.18, 35, C.navy, M.blue);
  }
  // Rear wall has a genuine recessed opening, not a dark shape painted on it.
  const Z = -15.1;
  for (const s of [-1, 1]) {
    m.box(s * 6.71, 4.4, Z, 8.18, 8.8, 0.65, stone, M.plaster);
    m.box(s * 6.71, 1.44, Z + 0.41, 8.1, 2.88, 0.25, blue, M.blue);
    for (let i = 0; i < 2; i++) panel(m, s * (4.0 + i * 3.45), 4.47, Z + 0.41, 2.65, 2.35);
    for (const yy of [2.89, 3.27, 7.77]) m.box(s * 6.71, yy, Z + 0.56, 8.1, 0.105, 0.17, C.gold, M.bronze);
    bevel(m, s * 2.25, 2.15, Z + 0.38, 0.56, 4.3, 0.75, C.stone, M.plaster, 0.045);
    bevel(m, s * 2.22, 2.17, Z + 0.83, 0.15, 4.3, 0.17, C.gold, M.bronze, 0.02);
  }
  m.box(0, 8.19, Z, 5.25, 1.23, 0.65, stone, M.plaster);
  const arch = (r: number, t: number, col: number[], mat: number, z: number) => {
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * PI,
        b = ((i + 1) / 44) * PI;
      const p = (rad: number, t: number, Z: number) => [Math.cos(t) * rad, 4.3 + Math.sin(t) * rad, Z];
      const q = [p(r, a, z), p(r, b, z), p(r + t, b, z), p(r + t, a, z)];
      m.quad(q[0], q[1], q[2], q[3], col, mat);
      m.quad(q[0], q[1], p(r, b, z - 0.58), p(r, a, z - 0.58), col, mat);
    }
  };
  arch(1.98, 0.64, C.navy, M.blue, Z + 0.55);
  for (let i = 0; i < 13; i++) {
    const t = ((i + 0.5) / 13) * PI;
    rosette(m, Math.cos(t) * 2.3, 4.3 + Math.sin(t) * 2.3, Z + 0.58, 0.115, C.gold, M.gold, 'wall', 8);
  }
  arch(2.62, 0.16, C.gold, M.bronze, Z + 0.59);
  arch(1.98, 0.086, C.gold, M.bronze, Z + 0.61);
  m.box(0, 3.9, Z - 4.5, 5.8, 7.8, 0.35, rgb('292a2b'), M.plaster);
  m.box(0, 0.2, Z - 2.2, 4.1, 0.4, 4.0, C.stone, M.plaster);
  for (const s of [-1, 1]) {
    m.box(s * 2.01, 2.15, Z - 2.3, 0.26, 4.3, 4.0, C.navy, M.blue);
    sconce(m, s * 2.9, Z + 1.05);
  }
  m.box(0, 8.05, Z + 0.48, 22, 0.42, 0.32, C.navy, M.blue);
  // Timbers form a deep coffered ceiling. Omitting them from the direct-shadow
  // pass preserves the warm light entering from the open end of the hall.
  m.banquetShadowCount = m.v.length / 11;
  m.box(0, 8.97, 2.5, 22, 0.24, 40, rgb('58432e'), M.wood);
  for (let j = 0; j < 9; j++) {
    const z = -14 + j * 4.4;
    bevel(m, 0, 8.52, z, 22, 0.65, 0.58, C.wood, M.wood, 0.055);
    m.box(0, 8.24, z, 22, 0.06, 0.4, C.edge, M.wood);
    for (let i = -4; i <= 4; i++) {
      const x = i * 2.55;
      bevel(m, x, 8.73, z + 2.2, 0.27, 0.35, 3.82, C.wood, M.wood, 0.032);
    }
  }
}
export function buildRoyalBanquet(m: Mesh) {
  seed = 1024;
  table(m);
  carpet(m);
  hall(m);
}

// Shared workshop primitives. Their existing banquet geometry is unchanged.
export {
  C as palaceColours,
  M as palaceMaterials,
  bevel,
  tube,
  ring,
  rosette,
  cup,
  bowl,
  plate,
  ewer,
  bread,
  grapes,
  fruit,
  oilLamp,
};
export function resetPalaceProps(seedValue: number) {
  seed = seedValue;
}
