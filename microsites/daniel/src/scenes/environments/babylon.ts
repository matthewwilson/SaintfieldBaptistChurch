import type { Mesh } from '../core/mesh.js';

/* Original real-time Babylon interpretation. Inspired by the double Ishtar
   Gate and Processional Way, with sculpted glazed-brick profiles. */
const PI = Math.PI,
  TAU = 2 * PI;
const rgb = (h: string) => [
  parseInt(h.slice(0, 2), 16) / 255,
  parseInt(h.slice(2, 4), 16) / 255,
  parseInt(h.slice(4, 6), 16) / 255,
];
const C = {
  blue: rgb('214575'),
  navy: rgb('142f53'),
  cobalt: rgb('264d7d'),
  ochre: rgb('ce9e50'),
  ivory: rgb('ddc79b'),
  darkGold: rgb('a77839'),
  ink: rgb('4c392a'),
  clay: rgb('977651'),
  mud: rgb('ae8c65'),
  stone: rgb('c1a78a'),
  sand: rgb('9d805e'),
  wood: rgb('594331'),
  green: rgb('526440'),
};
const M = {
  blue: 21,
  glaze: 22,
  plaster: 24,
  paving: 25,
  wood: 26,
  leaf: 27,
  relief: 28,
  fire: 8,
};
let seed = 9216;
const rand = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const tone = (c: number[], t: number) => c.map((v) => Math.min(1, v * t)),
  mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const clamp = (x: number, l: number, h: number) => Math.max(l, Math.min(h, x));
const sm = (x: number, a: number, b: number) => {
  x = clamp((x - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};
const unit = (a: number[]) => {
  const l = Math.hypot(...a) || 1;
  return a.map((x) => x / l);
};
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
  b = 0.035,
) {
  b = Math.min(b, w * 0.19, h * 0.35, d * 0.19);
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
  const rings = [ring(b * 0.85, -h / 2), ring(0, -h / 2 + b), ring(0, h / 2 - b), ring(b * 0.85, h / 2)];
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
function plane(cx: number, cy: number, cz: number, dir = 0) {
  // local x, y, protrusion into the viewer
  if (dir === 0) return (x: number, y: number, h: number) => [cx + x, cy + y, cz + h];
  if (dir === 1) return (x: number, y: number, h: number) => [cx + h, cy + y, cz - x];
  return (x: number, y: number, h: number) => [cx - h, cy + y, cz + x];
}
function rosette(m: Mesh, cx: number, cy: number, cz: number, r: number, dir = 0) {
  const p = plane(cx, cy, cz, dir);
  for (let i = 0; i < 8; i++) {
    const t = (i * TAU) / 8;
    const v = (l: number, a: number, h: number) => p(l * Math.cos(t + a), l * Math.sin(t + a), h);
    const a = v(0.12 * r, 0, 0.013),
      b = v(0.56 * r, -0.26, 0.036),
      u = v(0.98 * r, 0, 0.017),
      d = v(0.56 * r, 0.26, 0.036),
      mid = v(0.55 * r, 0, 0.062 * r + 0.026);
    const c = i % 2 ? C.ivory : C.ochre;
    m.tri(a, b, mid, c, M.glaze);
    m.tri(b, u, mid, c, M.glaze);
    m.tri(u, d, mid, c, M.glaze);
    m.tri(d, a, mid, c, M.glaze);
  }
  const r0 = 0.18 * r;
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12,
      b = ((i + 1) * TAU) / 12;
    m.tri(
      p(0, 0, 0.062),
      p(r0 * Math.cos(a), r0 * Math.sin(a), 0.026),
      p(r0 * Math.cos(b), r0 * Math.sin(b), 0.026),
      C.darkGold,
      M.glaze,
    );
  }
}
function smoothPoly(p: number[][], steps = 3) {
  const out = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[(i + p.length - 1) % p.length],
      b = p[i],
      c = p[(i + 1) % p.length],
      d = p[(i + 2) % p.length];
    for (let k = 0; k < steps; k++) {
      const t = k / steps,
        t2 = t * t,
        t3 = t2 * t;
      out.push(
        [0, 1].map(
          (j) =>
            0.5 *
            (2 * b[j] +
              (-a[j] + c[j]) * t +
              (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 +
              (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t3),
        ),
      );
    }
  }
  return out;
}
function distancePoly(x: number, y: number, poly: number[][]) {
  let inside = false,
    d = 1e3;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j],
      b = poly[i];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1),
      ex = x - a[0] - t * dx,
      ey = y - a[1] - t * dy;
    d = Math.min(d, ex * ex + ey * ey);
  }
  return (inside ? 1 : -1) * Math.sqrt(d);
}
function lineDist(x: number, y: number, pts: number[][]) {
  let d = 1e5;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      b = pts[i],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    d = Math.min(d, (x - a[0] - t * dx) ** 2 + (y - a[1] - t * dy) ** 2);
  }
  return Math.sqrt(d);
}
function spot(x: number, y: number, a: number, b: number, rx: number, ry: number) {
  return Math.exp(-(((x - a) / rx) ** 2) - ((y - b) / ry) ** 2);
}
// Original profile drawings, sculpted into a continuous shallow relief rather
// than built from disconnected spheres. Individual glaze tones are baked per vertex.
const lionParts = [
  {
    p: [
      [-0.8, 0.04],
      [-1.02, 0.16],
      [-1.17, 0.37],
      [-1.13, 0.5],
      [-1.02, 0.52],
      [-0.99, 0.43],
      [-1.09, 0.42],
      [-1.03, 0.28],
      [-0.78, 0.2],
      [-0.7, 0.13],
    ],
    h: 0.086,
    c: C.ochre,
  },
  {
    p: [
      [-0.74, 0.1],
      [-0.61, -0.2],
      [-0.6, -0.31],
      [-0.91, -0.5],
      [-0.87, -0.55],
      [-0.73, -0.55],
      [-0.32, -0.32],
      [-0.3, -0.22],
      [-0.41, 0.06],
    ],
    h: 0.101,
    c: C.darkGold,
  },
  {
    p: [
      [0.28, 0.05],
      [0.33, -0.23],
      [0.49, -0.51],
      [0.66, -0.54],
      [0.72, -0.48],
      [0.59, -0.43],
      [0.52, -0.18],
      [0.57, 0.12],
    ],
    h: 0.105,
    c: C.darkGold,
  },
  {
    p: [
      [-0.75, 0.18],
      [-0.46, 0.3],
      [-0.03, 0.27],
      [0.32, 0.28],
      [0.52, 0.39],
      [0.65, 0.36],
      [0.72, 0.22],
      [0.63, -0.03],
      [0.41, -0.16],
      [0.13, -0.18],
      [-0.27, -0.13],
      [-0.54, -0.2],
      [-0.76, -0.07],
    ],
    h: 0.172,
    c: C.ochre,
  },
  {
    p: [
      [-0.63, 0.13],
      [-0.69, -0.05],
      [-0.5, -0.28],
      [-0.45, -0.41],
      [-0.3, -0.51],
      [-0.12, -0.51],
      [-0.1, -0.47],
      [-0.27, -0.4],
      [-0.34, -0.25],
      [-0.24, -0.05],
      [-0.42, 0.11],
    ],
    h: 0.145,
    c: C.ochre,
  },
  {
    p: [
      [0.32, 0.13],
      [0.38, -0.1],
      [0.23, -0.29],
      [0.13, -0.47],
      [0.2, -0.54],
      [0.36, -0.54],
      [0.39, -0.47],
      [0.31, -0.45],
      [0.44, -0.28],
      [0.6, -0.11],
      [0.54, 0.17],
    ],
    h: 0.153,
    c: C.ochre,
  },
  {
    p: [
      [0.39, 0.34],
      [0.54, 0.48],
      [0.67, 0.47],
      [0.79, 0.38],
      [0.8, 0.2],
      [0.73, 0.07],
      [0.57, -0.04],
      [0.43, 0.03],
      [0.34, 0.2],
    ],
    h: 0.185,
    c: C.darkGold,
  },
  {
    p: [
      [0.65, 0.37],
      [0.77, 0.46],
      [0.86, 0.47],
      [0.89, 0.4],
      [1.03, 0.37],
      [1.14, 0.3],
      [1.13, 0.22],
      [1.04, 0.18],
      [0.98, 0.15],
      [0.81, 0.17],
      [0.7, 0.25],
    ],
    h: 0.192,
    c: C.ochre,
  },
  {
    p: [
      [0.72, 0.42],
      [0.69, 0.52],
      [0.75, 0.56],
      [0.82, 0.49],
      [0.82, 0.43],
    ],
    h: 0.13,
    c: C.ochre,
  },
];
const bullParts = [
  {
    p: [
      [-0.81, 0.21],
      [-0.98, 0.2],
      [-1.02, -0.01],
      [-1.07, -0.26],
      [-1.15, -0.31],
      [-1.1, -0.37],
      [-1.0, -0.34],
      [-0.94, -0.09],
      [-0.9, 0.11],
      [-0.75, 0.14],
    ],
    h: 0.085,
    c: C.ivory,
  },
  {
    p: [
      [-0.66, -0.07],
      [-0.62, -0.27],
      [-0.82, -0.49],
      [-0.64, -0.52],
      [-0.37, -0.3],
      [-0.3, -0.07],
    ],
    h: 0.09,
    c: rgb('b59768'),
  },
  {
    p: [
      [0.38, 0.02],
      [0.42, -0.3],
      [0.55, -0.52],
      [0.71, -0.52],
      [0.6, -0.3],
      [0.6, 0.03],
    ],
    h: 0.09,
    c: rgb('b59768'),
  },
  {
    p: [
      [-0.83, 0.21],
      [-0.62, 0.31],
      [-0.13, 0.28],
      [0.22, 0.37],
      [0.54, 0.34],
      [0.74, 0.21],
      [0.72, 0.01],
      [0.56, -0.15],
      [0.23, -0.17],
      [-0.19, -0.21],
      [-0.61, -0.16],
      [-0.82, -0.01],
    ],
    h: 0.185,
    c: C.ivory,
  },
  {
    p: [
      [-0.66, 0.02],
      [-0.5, -0.21],
      [-0.45, -0.36],
      [-0.26, -0.51],
      [-0.09, -0.51],
      [-0.1, -0.46],
      [-0.27, -0.35],
      [-0.29, -0.17],
      [-0.21, 0.01],
    ],
    h: 0.15,
    c: C.ivory,
  },
  {
    p: [
      [0.37, 0.05],
      [0.34, -0.18],
      [0.18, -0.36],
      [0.11, -0.52],
      [0.3, -0.53],
      [0.34, -0.42],
      [0.48, -0.28],
      [0.56, 0.07],
    ],
    h: 0.15,
    c: C.ivory,
  },
  {
    p: [
      [0.53, 0.32],
      [0.77, 0.39],
      [0.89, 0.31],
      [0.94, 0.18],
      [1.13, 0.13],
      [1.17, 0.03],
      [1.12, -0.04],
      [0.94, -0.04],
      [0.73, 0.04],
      [0.58, 0.14],
    ],
    h: 0.183,
    c: C.ivory,
  },
  {
    p: [
      [0.75, 0.34],
      [0.73, 0.49],
      [0.63, 0.58],
      [0.52, 0.57],
      [0.67, 0.5],
      [0.67, 0.35],
    ],
    h: 0.12,
    c: C.ochre,
  },
  {
    p: [
      [0.83, 0.28],
      [0.95, 0.43],
      [1.12, 0.47],
      [1.15, 0.43],
      [1.02, 0.37],
      [0.94, 0.24],
    ],
    h: 0.13,
    c: C.darkGold,
  },
  {
    p: [
      [0.7, 0.15],
      [0.84, 0.08],
      [0.8, -0.1],
      [0.67, -0.17],
      [0.61, -0.07],
    ],
    h: 0.143,
    c: C.ivory,
  },
];
const dragonParts = [
  {
    p: [
      [-0.69, 0.09],
      [-0.9, 0.2],
      [-1.03, 0.38],
      [-1.18, 0.42],
      [-1.21, 0.36],
      [-1.1, 0.31],
      [-0.99, 0.15],
      [-0.75, -0.06],
    ],
    h: 0.09,
    c: C.ochre,
  },
  {
    p: [
      [-0.61, -0.07],
      [-0.61, -0.24],
      [-0.79, -0.41],
      [-0.94, -0.46],
      [-0.92, -0.51],
      [-0.72, -0.49],
      [-0.43, -0.24],
      [-0.32, -0.08],
    ],
    h: 0.095,
    c: C.ochre,
  },
  {
    p: [
      [0.23, 0.03],
      [0.31, -0.23],
      [0.49, -0.47],
      [0.67, -0.48],
      [0.55, -0.28],
      [0.53, 0.08],
    ],
    h: 0.11,
    c: C.darkGold,
  },
  {
    p: [
      [-0.77, 0.12],
      [-0.53, 0.24],
      [-0.15, 0.23],
      [0.19, 0.19],
      [0.38, 0.22],
      [0.42, 0.44],
      [0.54, 0.58],
      [0.67, 0.51],
      [0.66, 0.3],
      [0.54, 0.04],
      [0.4, -0.13],
      [0.1, -0.18],
      [-0.3, -0.16],
      [-0.6, -0.15],
    ],
    h: 0.171,
    c: C.ochre,
  },
  {
    p: [
      [-0.57, 0.02],
      [-0.45, -0.19],
      [-0.45, -0.3],
      [-0.32, -0.4],
      [-0.47, -0.47],
      [-0.29, -0.49],
      [-0.14, -0.47],
      [-0.22, -0.36],
      [-0.26, -0.18],
      [-0.21, 0.01],
    ],
    h: 0.15,
    c: C.ochre,
  },
  {
    p: [
      [0.3, 0.11],
      [0.42, -0.08],
      [0.31, -0.28],
      [0.23, -0.42],
      [0.11, -0.45],
      [0.16, -0.51],
      [0.34, -0.51],
      [0.44, -0.33],
      [0.56, -0.13],
      [0.52, 0.11],
    ],
    h: 0.16,
    c: C.ochre,
  },
  {
    p: [
      [0.49, 0.45],
      [0.51, 0.58],
      [0.68, 0.64],
      [0.82, 0.58],
      [0.9, 0.51],
      [1.09, 0.49],
      [1.16, 0.43],
      [1.07, 0.36],
      [0.93, 0.35],
      [0.79, 0.39],
      [0.62, 0.35],
    ],
    h: 0.172,
    c: C.ochre,
  },
  {
    p: [
      [0.65, 0.59],
      [0.59, 0.76],
      [0.66, 0.78],
      [0.76, 0.63],
    ],
    h: 0.115,
    c: C.ivory,
  },
  {
    p: [
      [0.5, 0.55],
      [0.37, 0.65],
      [0.31, 0.62],
      [0.4, 0.49],
    ],
    h: 0.11,
    c: C.darkGold,
  },
  {
    p: [
      [0.86, 0.39],
      [1.05, 0.35],
      [1.16, 0.28],
      [1.13, 0.25],
      [1.02, 0.31],
      [0.82, 0.33],
    ],
    h: 0.11,
    c: C.ivory,
  },
];
const motifs = new Map();
function sculpture(kind: 'lion' | 'bull' | 'dragon', low = false) {
  const key = kind + (low ? '-low' : '');
  if (motifs.has(key)) return motifs.get(key);
  const isLion = kind === 'lion',
    isBull = kind === 'bull',
    parts = (isLion ? lionParts : isBull ? bullParts : dragonParts).map((v) => ({ ...v, p: smoothPoly(v.p, 4) }));
  const marks = isLion
    ? [
        [
          [-0.23, 0.17],
          [-0.02, 0.08],
          [0.15, 0.03],
        ],
        [
          [0.3, 0.12],
          [0.2, -0.01],
          [0.1, -0.07],
        ],
        [
          [0.6, 0.37],
          [0.54, 0.29],
          [0.59, 0.16],
        ],
        [
          [0.69, 0.32],
          [0.62, 0.23],
          [0.68, 0.12],
        ],
        [
          [0.77, 0.3],
          [0.71, 0.22],
          [0.73, 0.15],
        ],
        [
          [1.01, 0.23],
          [1.11, 0.23],
        ],
      ]
    : isBull
      ? [
          [
            [-0.54, 0.14],
            [-0.41, 0.03],
            [-0.32, -0.02],
          ],
          [
            [0.32, 0.22],
            [0.23, 0.05],
            [0.24, -0.07],
          ],
          [
            [0.69, 0.23],
            [0.74, 0.12],
            [0.89, 0.08],
          ],
          [
            [1.02, 0.025],
            [1.14, 0.025],
          ],
        ]
      : [
          [
            [0.48, 0.46],
            [0.58, 0.37],
            [0.6, 0.24],
          ],
          [
            [0.37, 0.14],
            [0.48, 0.12],
            [0.43, 0.02],
          ],
          [
            [0.84, 0.44],
            [1.07, 0.43],
          ],
        ];
  const eye = isLion ? [0.88, 0.34] : isBull ? [0.85, 0.265] : [0.77, 0.55];
  function field(x: number, y: number): [number, number[], number] {
    let distance = -100,
      h = 0,
      clr = C.ochre;
    for (const part of parts) {
      const d = distancePoly(x, y, part.p);
      distance = Math.max(distance, d);
      const height = part.h * sm(d, -0.013, 0.042) * (0.57 + 0.43 * sm(d, 0.018, 0.18));
      if (height > h) {
        h = height;
        clr = part.c;
      }
    }
    if (!h) return [0, C.blue, distance];
    let incision = 0;
    for (const mark of marks) {
      const w = lineDist(x, y, mark);
      incision = Math.max(incision, Math.exp(-((w / 0.016) ** 2)));
    }
    const darkEye = spot(x, y, eye[0], eye[1], 0.023, 0.021),
      eyeRim = spot(x, y, eye[0], eye[1], 0.052, 0.035);
    const nostril = spot(
      x,
      y,
      isLion ? 1.105 : isBull ? 1.105 : 1.1,
      isLion ? 0.265 : isBull ? 0.075 : 0.46,
      0.025,
      0.018,
    );
    // Pattern of curls and scales is sculpted into the ceramic, not painted on top.
    let detail = 0;
    if (isLion && x > 0.37 && x < 0.79 && y > -0.015 && y < 0.46) {
      detail = (0.5 + 0.5 * Math.sin(x * 89 + Math.sin(y * 34) * 2)) * (0.5 + 0.5 * Math.cos(y * 53)) * 0.011;
    }
    if (!isLion && !isBull && x > -0.75 && x < 0.61 && y > -0.13 && y < 0.25) {
      detail = Math.sin(y * 93) * Math.sin(x * 58 + y * 20) * 0.006;
    }
    const musculature = (spot(x, y, -0.47, 0.04, 0.27, 0.21) + spot(x, y, 0.33, 0.1, 0.22, 0.24)) * 0.019;
    const height =
      h -
      incision * 0.021 * sm(h, 0.035, 0.1) +
      detail * sm(h, 0.07, 0.12) +
      eyeRim * 0.021 -
      darkEye * 0.009 +
      musculature * sm(h, 0.035, 0.13);
    clr = mix(clr, C.ink, clamp(0.55 * incision + 0.96 * darkEye + 0.83 * nostril, 0, 0.96) * sm(h, 0.015, 0.08));
    if (isBull && y < -0.465) clr = mix(clr, C.ink, 0.55);
    if (h < 0.024) clr = mix(C.blue, clr, sm(h, 0.001, 0.023));
    return [Math.max(0, height), clr, distance];
  }
  const nx = low ? 31 : isLion ? 60 : 47,
    ny = low ? 20 : isLion ? 36 : 30,
    x0 = -1.28,
    x1 = 1.24,
    y0 = -0.6,
    y1 = 0.83,
    grid = [];
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const x = x0 + ((x1 - x0) * i) / nx,
        y = y0 + ((y1 - y0) * j) / ny;
      const [h, c, d] = field(x, y),
        eps = 0.01;
      const hx = field(x + eps, y)[0] - field(x - eps, y)[0],
        hy = field(x, y + eps)[0] - field(x, y - eps)[0];
      grid.push({
        x,
        y,
        h,
        c,
        d,
        n: unit([-hx / (2 * eps), -hy / (2 * eps), 1]),
      });
    }
  const tris = [];
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = grid[j * (nx + 1) + i],
        b = grid[j * (nx + 1) + i + 1],
        c = grid[(j + 1) * (nx + 1) + i + 1],
        d = grid[(j + 1) * (nx + 1) + i];
      if (Math.max(a.h, b.h, c.h) > 0) tris.push([a, b, c]);
      if (Math.max(a.h, c.h, d.h) > 0) tris.push([a, c, d]);
    }
  motifs.set(key, tris);
  return tris;
}
function animal(
  m: Mesh,
  kind: 'lion' | 'bull' | 'dragon',
  x: number,
  y: number,
  z: number,
  scale = 1,
  dir = 0,
  mirror = false,
  low = false,
) {
  const p = plane(x, y, z, dir),
    flip = mirror ? -1 : 1;
  for (const tri of sculpture(kind, low)) {
    const vs = mirror ? [tri[0], tri[2], tri[1]] : tri;
    for (const q of vs) {
      const n = q.n.slice();
      n[0] *= flip;
      const nn = dir === 0 ? n : dir === 1 ? [n[2], n[1], -n[0]] : [-n[2], n[1], n[0]];
      m.v.push(
        ...p(q.x * scale * flip, q.y * scale, 0.007 + q.h * scale * 1.12),
        ...nn,
        ...q.c,
        M.relief,
        dir === 0 ? -2 : dir === 1 ? -3 : -4,
      );
    }
  }
}
function bands(m: Mesh, x: number, z: number, w: number, y: number, rosettes = true) {
  m.box(x, y, z, w, 0.22, 0.07, C.navy, M.blue);
  for (const s of [-1, 1]) m.box(x, y + s * 0.155, z + 0.045, w, 0.065, 0.065, C.ochre, M.glaze);
  if (rosettes) {
    const n = Math.floor(w / 0.41);
    for (let i = 0; i < n; i++) rosette(m, x - w / 2 + ((i + 0.5) * w) / n, y, z + 0.048, 0.112);
  }
}
function cornice(m: Mesh, x: number, z: number, w: number, d: number, y: number) {
  for (const [yy, W, D, h, c, mat] of [
    [-0.22, w + 0.16, d + 0.18, 0.14, C.navy, M.blue],
    [-0.09, w + 0.29, d + 0.29, 0.12, C.ochre, M.glaze],
    [0.045, w + 0.37, d + 0.37, 0.15, C.blue, M.blue],
    [0.18, w + 0.19, d + 0.19, 0.14, C.ivory, M.glaze],
  ] as [number, number, number, number, number[], number][])
    bevel(m, x, y + yy, z, W, h, D, c, mat, 0.03);
}
function battlement(m: Mesh, x: number, z: number, w: number, d: number, y: number) {
  const ww = w + 0.23,
    dd = d + 0.24,
    sz = Math.min(0.92, w / 4.5);
  const top = (X: number, Z: number) => {
    bevel(m, X, y + 0.3, Z, sz, 0.57, sz, C.blue, M.blue, 0.036);
    bevel(m, X, y + 0.64, Z, sz * 0.76, 0.22, sz * 0.76, C.cobalt, M.blue, 0.025);
    bevel(m, X, y + 0.78, Z, sz * 0.78, 0.075, sz * 0.78, C.ochre, M.glaze, 0.02);
  };
  const nx = Math.round((ww - 0.6) / 1.19),
    nz = Math.round((dd - 0.6) / 1.19);
  for (let k = 0; k <= nx; k++) {
    const X = x - (ww - 0.56) / 2 + ((ww - 0.56) * k) / nx;
    top(X, z - dd / 2 + 0.34);
    top(X, z + dd / 2 - 0.34);
  }
  for (let k = 1; k < nz; k++) {
    const Z = z - (dd - 0.56) / 2 + ((dd - 0.56) * k) / nz;
    top(x - ww / 2 + 0.34, Z);
    top(x + ww / 2 - 0.34, Z);
  }
}
function verticalFrame(m: Mesh, x: number, z: number, y0: number, y1: number) {
  m.box(x, (y0 + y1) / 2, z, 0.225, y1 - y0, 0.13, C.navy, M.blue);
  for (const t of [-1, 1]) m.box(x + t * 0.105, (y0 + y1) / 2, z + 0.068, 0.038, y1 - y0, 0.057, C.ochre, M.glaze);
  const n = Math.floor((y1 - y0) / 0.35);
  for (let i = 0; i < n; i++) {
    const yy = y0 + ((i + 0.5) * (y1 - y0)) / n;
    rosette(m, x, yy, z + 0.095, 0.067);
  }
}
function tower(m: Mesh, x: number, z: number, w: number, d: number, H: number, detail = true) {
  bevel(m, x, 0.31, z, w + 0.46, 0.62, d + 0.49, C.clay, M.plaster, 0.048);
  bevel(m, x, 0.66, z, w + 0.22, 0.19, d + 0.26, C.ivory, M.glaze, 0.028);
  bevel(m, x, (0.75 + H) / 2, z, w, H - 0.75, d, C.blue, M.blue, 0.055);
  const front = z + d / 2 + 0.021,
    lo = 1.0,
    hi = H - 0.8;
  // Recessed edge pilasters and a prominent glazed parapet.
  for (const s of [-1, 1]) {
    const X = x + s * (w / 2 - 0.3);
    bevel(m, X, (lo + hi) / 2, front + 0.06, 0.47, hi - lo, 0.21, C.cobalt, M.blue, 0.035);
    verticalFrame(m, X, front + 0.19, lo, hi);
  }
  bands(m, x, front + 0.002, w - 0.3, hi - 0.15, true);
  bands(m, x, front + 0.003, w - 0.3, lo + 0.12, false);
  const rows = detail ? 5 : 4,
    columns = detail ? 2 : 2,
    sc = detail ? 0.88 : 0.86;
  for (let row = 0; row < rows; row++) {
    const yy = 1.95 + ((H - 4.15) * row) / (rows - 1);
    for (let j = 0; j < columns; j++) {
      const xx = x + ((j - (columns - 1) / 2) * (w - 0.95)) / columns;
      animal(m, row % 2 === 0 ? 'bull' : 'dragon', xx, yy, front + 0.006, sc, 0, x > 0, !detail);
    }
  }
  cornice(m, x, z, w, d, H + 0.06);
  battlement(m, x, z, w, d, H + 0.16);
  // A few reliefs continue along the exposed outer return, in real depth.
  if (detail) {
    const dir = x > 0 ? 1 : 2,
      side = x + ((x > 0 ? 1 : -1) * w) / 2;
    for (let row = 0; row < 4; row++)
      for (let k = 0; k < 2; k++)
        animal(m, row % 2 ? 'dragon' : 'bull', side, 2.4 + row * 2.3, z + (k - 0.5) * 2.37, 0.88, dir, row % 2 === 0);
  }
}
function archRing(m: Mesh, x: number, y: number, z: number, r: number, thick: number, depth: number, n = 68) {
  for (let j = 0; j < n; j++) {
    const a = (j / n) * PI,
      b = ((j + 1) / n) * PI;
    const p = (rad: number, t: number, Z: number) => [x + rad * Math.cos(t), y + rad * Math.sin(t), Z];
    const q = [p(r, a, z), p(r, b, z), p(r + thick, b, z), p(r + thick, a, z)];
    m.quad(q[0], q[3], q[2], q[1], C.blue, M.blue);
    m.quad(q[0], q[1], p(r, b, z - depth), p(r, a, z - depth), tone(C.blue, 0.9), M.blue);
  }
}
function doorway(m: Mesh, z: number, d: number, r: number, spring: number, H: number, outer: boolean) {
  const front = z + d / 2 + 0.024,
    back = z - d / 2 - 0.024,
    span = r + 0.64;
  for (const sign of [-1, 1]) {
    const x = sign * (r + 0.39);
    bevel(m, x, spring / 2, z, 0.79, spring, d, C.blue, M.blue, 0.033);
    bevel(m, sign * r, spring / 2, front + 0.08, 0.17, spring, 0.19, C.ochre, M.glaze, 0.02);
    verticalFrame(m, sign * (span + 0.12), front + 0.08, 0.69, H - 0.17);
    // Massive timber leaves are held open into the gateway. Modelled planks and bronze hinges.
    if (outer) {
      const doorX = sign * (r - 0.1),
        doorZ = z - 0.25;
      for (let k = 0; k < 7; k++)
        m.box(doorX, 3.04, doorZ + (k - 3) * 0.335, 0.23, 5.45, 0.326, tone(C.wood, 0.84 + rand() * 0.25), M.wood);
      for (const h of [1.02, 2.82, 4.64]) {
        m.box(doorX - sign * 0.15, h, doorZ, 0.11, 0.14, 2.36, C.darkGold, M.glaze);
        for (let k = 0; k < 8; k++)
          m.ellipsoid(
            doorX - sign * 0.215,
            h,
            doorZ + (k - 3.5) * 0.3,
            0.029,
            0.049,
            0.045,
            C.ochre,
            M.glaze,
            -1,
            0,
            8,
            5,
          );
      }
    }
  }
  archRing(m, 0, spring, front, r, span - r, d + 0.048);
  archRing(m, 0, spring, back, r, span - r, -0.06);
  // Solid masonry in the arch shoulders and above. Actual opening extends
  // through both gates; the camera never meets a fake dark panel.
  for (let j = 0; j < 72; j++) {
    const a = (j / 72) * PI,
      b = ((j + 1) / 72) * PI;
    const xa = span * Math.cos(a),
      xb = span * Math.cos(b),
      ya = spring + span * Math.sin(a),
      yb = spring + span * Math.sin(b);
    m.quad([xa, ya, front], [xb, yb, front], [xb, H, front], [xa, H, front], C.blue, M.blue);
    m.quad([xb, yb, back], [xa, ya, back], [xa, H, back], [xb, H, back], C.blue, M.blue);
  }
  m.box(0, H + 0.16, z, span * 2 + 0.17, 0.31, d, C.blue, M.blue);
  for (const Z of [front + 0.027, back - 0.027]) {
    for (let j = 0; j < 84; j++) {
      const a = (j / 84) * PI,
        b = ((j + 1) / 84) * PI;
      for (const [r0, c] of [
        [r + 0.04, C.ivory],
        [r + 0.56, C.ochre],
      ] as [number, number[]][]) {
        const p = (R: number, t: number) => [Math.cos(t) * R, spring + Math.sin(t) * R, Z];
        m.quad(p(r0, a), p(r0 + 0.073, a), p(r0 + 0.073, b), p(r0, b), c, M.glaze);
      }
    }
  }
  for (let j = 1; j < 18; j++) {
    const a = (j * PI) / 18;
    rosette(m, (r + 0.3) * Math.cos(a), spring + (r + 0.3) * Math.sin(a), front + 0.045, 0.101);
  }
  bands(m, 0, front + 0.021, 2 * span - 0.22, H - 0.27, true);
  cornice(m, 0, z, 2 * span + 0.2, d, H + 0.34);
  battlement(m, 0, z, 2 * span + 0.22, d, H + 0.42);
}
function gate(m: Mesh, z: number, scale = 1, outer = true) {
  const w = 5.75 * scale,
    d = 6.0 * scale,
    H = 12.15 * scale,
    r = 2.34 * scale,
    spring = 5.9 * scale,
    tw = r + 0.7 * scale + w / 2,
    midH = 10.35 * scale;
  for (const sign of [-1, 1]) {
    tower(m, sign * tw, z + 0.96 * scale, w, d + 0.68 * scale, H, outer);
    const wx = sign * (tw + w / 2 + 2.4 * scale),
      wh = 7.5 * scale;
    bevel(m, wx, wh / 2, z - 0.55, 4.8 * scale, wh, d - 0.3, C.blue, M.blue, 0.06);
    cornice(m, wx, z - 0.55, 4.8 * scale, d - 0.3, wh);
    battlement(m, wx, z - 0.55, 4.8 * scale, d - 0.3, wh + 0.12);
    const front = z - 0.55 + (d - 0.3) / 2 + 0.027;
    bands(m, wx, front, 4.65 * scale, wh - 0.55, true);
    for (let i = 0; i < 3; i++)
      animal(m, i % 2 ? 'bull' : 'dragon', wx, 1.8 + i * 2.0 * scale, front, 1.07 * scale, 0, sign > 0, !outer);
  }
  doorway(m, z, d, r, spring, midH, outer);
}
function pavingSlab(m: Mesh, x: number, y: number, z: number, w: number, d: number, c: number[]) {
  const b = 0.017,
    h = 0.046,
    pts = (r: number, Y: number) => [
      [x - w / 2 + r, Y, z - d / 2 + r],
      [x - w / 2 + r, Y, z + d / 2 - r],
      [x + w / 2 - r, Y, z + d / 2 - r],
      [x + w / 2 - r, Y, z - d / 2 + r],
    ];
  const a = pts(b, y),
    base = pts(0, y - h);
  m.quad(a[0], a[1], a[2], a[3], c, M.paving);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    m.quad(a[i], base[i], base[j], a[j], tone(c, 0.83), M.paving);
  }
}
function road(m: Mesh) {
  // A limestone processional avenue with worn brick side courses and shoulders.
  m.box(0, -0.27, 1, 118, 0.47, 133, C.sand, M.plaster);
  for (let j = -31; j < 38; j++)
    for (let i = -6; i <= 6; i++) {
      const x = i * 1.38 + (j % 2) * 0.69,
        z = j * 1.12;
      if (Math.abs(x) > 8.65) continue;
      const c = Math.abs(x) < 4.35 ? tone(C.stone, 0.66 + rand() * 0.24) : tone(C.clay, 0.72 + rand() * 0.26);
      pavingSlab(m, x, -0.003 + rand() * 0.009, z, 1.36, 1.1, c);
    }
  for (const s of [-1, 1])
    for (let j = -29; j < 37; j++) {
      const z = j * 1.12;
      bevel(m, s * 4.68, 0.04, z, 0.47, 0.16, 1.102, tone(C.darkGold, 0.65 + rand() * 0.19), M.paving, 0.025);
      bevel(m, s * 8.63, 0.1, z, 0.65, 0.2, 1.1, tone(C.stone, 0.79 + rand() * 0.16), M.paving, 0.023);
    }
}
function processionalWalls(m: Mesh) {
  for (const sign of [-1, 1]) {
    const X = sign * 9.7,
      inner = X - sign * 0.63,
      dir = sign < 0 ? 1 : 2;
    // Taller, recessed earthen ramparts with a richly glazed lower facade.
    bevel(m, X, 3.1, 15, 1.28, 6.2, 27.0, C.mud, M.plaster, 0.056);
    bevel(m, X - sign * 0.1, 1.85, 15, 1.31, 3.7, 27, C.blue, M.blue, 0.048);
    for (const [y, h, clr, mat] of [
      [0.27, 0.24, C.stone, M.paving],
      [0.52, 0.08, C.ochre, M.glaze],
      [2.92, 0.095, C.ochre, M.glaze],
      [3.29, 0.095, C.ivory, M.glaze],
      [3.54, 0.14, C.navy, M.blue],
    ] as [number, number, number[], number][]) {
      m.box(inner - sign * 0.045, y, 15, 0.11, h, 27, clr, mat);
    }
    for (let j = 0; j < 60; j++) rosette(m, inner - sign * 0.11, 3.11, 1.9 + j * 0.44, 0.135, dir);
    for (let j = 0; j < 9; j++) {
      const Z = 4.4 + j * 2.82;
      animal(m, 'lion', inner - sign * 0.087, 1.77, Z, 1.1, dir, sign > 0);
      if (j % 3 === 0) {
        const pz = Z - 1.55;
        bevel(m, inner - sign * 0.14, 4.68, pz, 0.46, 2.93, 0.72, C.mud, M.plaster, 0.055);
        bevel(m, inner - sign * 0.16, 3.5, pz, 0.55, 0.27, 0.88, C.stone, M.plaster, 0.04);
        bevel(m, inner - sign * 0.14, 5.97, pz, 0.65, 0.3, 0.86, C.clay, M.plaster, 0.04);
        bevel(m, inner - sign * 0.22, 6.19, pz, 0.75, 0.13, 0.96, C.ochre, M.glaze, 0.03);
        for (const h of [4.07, 5.48]) m.box(inner - sign * 0.395, h, pz, 0.06, 0.065, 0.66, C.clay, M.plaster);
      }
    }
    // Raised shadow lines beneath the parapet and string courses meet the lions.
    bevel(m, X, 6.3, 15, 1.51, 0.21, 27.1, C.clay, M.plaster, 0.043);
    bevel(m, inner - sign * 0.018, 6.09, 15, 0.18, 0.12, 27.0, C.navy, M.blue, 0.02);
    bevel(m, inner - sign * 0.08, 5.85, 15, 0.16, 0.085, 27.0, C.stone, M.plaster, 0.02);
    bevel(m, inner - sign * 0.055, 3.66, 15, 0.18, 0.17, 27.0, C.stone, M.plaster, 0.025);
    for (let j = 0; j < 21; j++) {
      const Z = 2.25 + j * 1.28;
      bevel(m, X, 6.65, Z, 1.18, 0.58, 0.77, C.mud, M.plaster, 0.043);
      bevel(m, X, 6.97, Z, 0.94, 0.18, 0.6, C.stone, M.plaster, 0.022);
    }
  }
}
function palm(m: Mesh, x: number, z: number, h: number) {
  // Bent date-palm trunk with alternating retained leaf-base scars.
  const shift = 0.25 + rand() * 0.62,
    sgn = rand() > 0.5 ? 1 : -1;
  const p = (t: number) => [x + sgn * shift * t * t, h * t, z + 0.23 * t * t];
  for (let i = 0; i < 24; i++) {
    const a = p(i / 24),
      b = p((i + 1) / 24),
      r = 0.19 - (0.058 * i) / 24;
    m.taperBetween(a, b, r, r - 0.002, tone(C.wood, 0.94 + rand() * 0.22), M.wood, -1, 9);
    if (i > 1)
      for (let k = 0; k < 4; k++) {
        const ang = ((k + 0.5 * (i % 2)) * TAU) / 4,
          yy = a[1] + 0.018,
          xx = a[0] + Math.cos(ang) * r,
          zz = a[2] + Math.sin(ang) * r;
        m.ellipsoid(xx, yy, zz, 0.052, 0.071, 0.052, tone(C.wood, 1.04 + rand() * 0.27), M.wood, -1, 0, 5, 3);
      }
  }
  const top = p(1),
    n = 15;
  for (let j = 0; j < n; j++) {
    const a = (j * TAU) / n + rand() * 0.21,
      l = 2.3 + rand() * 1.15,
      up = 0.65 + rand() * 0.65,
      down = 0.78 + rand() * 0.62;
    const dir = [Math.cos(a), 0, Math.sin(a)],
      side = [-dir[2], 0, dir[0]];
    const pos = (t: number) => [
      top[0] + dir[0] * l * t,
      top[1] + up * Math.sin(t * PI) - down * t * t,
      top[2] + dir[2] * l * t,
    ];
    for (let k = 0; k < 23; k++) {
      const t = k / 23,
        T = (k + 1) / 23,
        b = pos(t),
        e = pos(T);
      const r = 0.028 * (1 - t) + 0.005;
      m.quad(
        [b[0] - side[0] * r, b[1], b[2] - side[2] * r],
        [e[0] - side[0] * r, e[1], e[2] - side[2] * r],
        [e[0] + side[0] * r, e[1], e[2] + side[2] * r],
        [b[0] + side[0] * r, b[1], b[2] + side[2] * r],
        tone(C.green, 1.12),
        M.leaf,
      );
      const width = (0.35 + 0.085 * rand()) * Math.sin((t + 0.03) * PI) ** 0.7;
      for (const s of [-1, 1]) {
        const tip = [
          b[0] + side[0] * s * width + dir[0] * 0.26,
          b[1] - 0.13 - 0.14 * t,
          b[2] + side[2] * s * width + dir[2] * 0.26,
        ];
        const mid = [(b[0] + tip[0]) * 0.5, (b[1] + tip[1]) * 0.5 + 0.025, (b[2] + tip[2]) * 0.5];
        const end = [e[0] + side[0] * s * 0.025, e[1], e[2] + side[2] * s * 0.025],
          c = tone(C.green, 0.82 + rand() * 0.4);
        m.tri(b, mid, tip, c, M.leaf);
        m.tri(b, tip, end, tone(c, 0.93), M.leaf);
      }
    }
  }
  for (let k = 0; k < 4; k++) {
    const a = (k * TAU) / 4;
    for (let i = 0; i < 6; i++) {
      const ang = i * 2.4;
      m.ellipsoid(
        top[0] + 0.24 * Math.cos(a) + 0.08 * Math.cos(ang),
        top[1] - 0.21 - i * 0.065,
        top[2] + 0.24 * Math.sin(a) + 0.08 * Math.sin(ang),
        0.045,
        0.077,
        0.046,
        rgb('a47b45'),
        M.leaf,
        -1,
        0,
        9,
        5,
      );
    }
  }
}
function city(m: Mesh) {
  // Layered terraces behind the gate rather than isolated generic boxes.
  for (let i = 0; i < 61; i++) {
    const x = (rand() * 2 - 1) * 39,
      z = -24 - rand() * 38;
    if (Math.abs(x) < 4.0) continue;
    const w = 2.4 + rand() * 5.1,
      d = 2.5 + rand() * 4.8,
      h = 2.1 + rand() * 5.9,
      c = tone(C.mud, 0.79 + rand() * 0.26);
    bevel(m, x, h / 2, z, w, h, d, c, M.plaster, 0.055);
    bevel(m, x, h - 0.1, z, w + 0.2, 0.21, d + 0.2, tone(C.clay, 1.08), M.plaster, 0.04);
    for (const s of [-1, 1]) m.box(x + s * (w / 2 - 0.13), h + 0.28, z, 0.25, 0.56, d, C.clay, M.plaster);
    m.box(x, h + 0.28, z + d / 2 - 0.15, w, 0.56, 0.3, C.clay, M.plaster);
    for (let k = 0; k < Math.floor(w / 0.92); k++) {
      const xx = x - w / 2 + 0.48 + k * 0.92;
      m.box(xx, h * 0.62, z + d / 2 + 0.015, 0.25, 0.53, 0.045, rgb('463b30'), M.wood);
    }
  }
  // The stepped temple silhouette beyond the walls.
  for (let k = 0; k < 6; k++) {
    const w = 18.5 - k * 2.65,
      d = w * 0.86,
      h = 1.9,
      y = k * 1.84 + 1.0;
    bevel(m, -20.5, y, -42, w, h, d, tone(C.mud, 0.89 + k * 0.013), M.plaster, 0.06);
    bevel(m, -20.5, y + 0.83, -42, w + 0.15, 0.19, d + 0.15, C.stone, M.plaster, 0.04);
  }
  bevel(m, -20.5, 12.62, -42, 3.55, 2.1, 3.2, C.blue, M.blue, 0.058);
  // Distant stepped terraces enclose the vista glimpsed through the gates.
  for (const sign of [-1, 1]) {
    const x = sign * 6.4,
      z = -44;
    bevel(m, x, 2.9, z, 6.9, 5.8, 6.4, tone(C.mud, 0.85), M.plaster, 0.05);
    bevel(m, x, 5.83, z, 7.12, 0.32, 6.63, C.stone, M.plaster, 0.04);
    for (let j = 0; j < 6; j++) m.box(x - 2.8 + j * 1.12, 3.52, z + 3.23, 0.42, 1.12, 0.09, rgb('554535'), M.wood);
    for (let j = 0; j < 6; j++)
      bevel(m, x - 2.8 + j * 1.12, 6.27, z + 3.12, 0.64, 0.52, 0.78, C.clay, M.plaster, 0.035);
  }
  for (let k = 0; k < 4; k++) {
    const w = 11.8 - k * 2.01;
    bevel(m, 1.45, 1.4 + k * 1.55, -57, w, 1.62, w * 0.75, tone(C.mud, 0.9 + k * 0.02), M.plaster, 0.04);
    bevel(m, 1.45, 2.15 + k * 1.55, -57, w + 0.13, 0.15, w * 0.75 + 0.13, C.stone, M.plaster, 0.02);
  }
  bevel(m, 1.45, 7.73, -57, 3.2, 1.65, 3.2, C.blue, M.blue, 0.05);
  for (const [x, z, h] of [
    [-13.4, 5.5, 8.5],
    [13.7, 9.0, 8.6],
    [15.3, -9, 8.0],
    [-14.0, -17, 7.7],
    [12.0, -25, 7.3],
    [-11.0, -33, 7.6],
  ])
    palm(m, x, z, h);
}
export function buildBabylonGate(m: Mesh) {
  seed = 9216;
  road(m);
  gate(m, -1.2, 1, true);
  gate(m, -14.8, 1.17, false);
  processionalWalls(m);
  city(m);
}

export { animal as glazedAnimal };
