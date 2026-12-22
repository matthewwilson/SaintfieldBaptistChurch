import type { Mesh } from '../core/mesh.js';

/* Study 7: the image alone in an imagined dream landscape.
   Continuous terrain, weathered rock and a directionally shaded sky.
   The sculpture is the separate, unchanged hero mesh. */
const TAU = Math.PI * 2;
const rand = (n: number) => {
  const f = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return f - Math.floor(f);
};
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const scale = (a: number[], s: number) => a.map((v) => v * s);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const hash = (x: number, z: number) => rand(x * 163.83 + z * 73.19);
function noise(x: number, z: number) {
  const i = Math.floor(x),
    j = Math.floor(z),
    u = smooth(0, 1, x - i),
    v = smooth(0, 1, z - j);
  return (
    (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v
  );
}
const dirt = [0.31, 0.285, 0.26],
  rock = [0.235, 0.235, 0.235],
  stone = [0.39, 0.35, 0.3];
const TERRAIN = 48,
  ROCK = 49,
  SKY = 50;
function height(x: number, z: number) {
  const r = Math.hypot(x, z);
  // Flat contact directly below the feet, gently eroded into the plain.
  const shelf = 1 - smooth(1.85, 6.2, r);
  const broad = (noise(x * 0.14, z * 0.14) - 0.5) * 0.6 + (noise(x * 0.43, z * 0.43) - 0.5) * 0.36;
  const grit = (noise(x * 1.1, z * 1.1) - 0.5) * 0.16;
  const hinter = smooth(17, 43, r) * (noise(x * 0.065, z * 0.065) * 2.25 + noise(x * 0.19, z * 0.19) * 0.53 - 0.7);
  return 0.655 * shelf + (1 - shelf) * (-0.14 + broad + grit + hinter);
}
function terrain(m: Mesh) {
  // Denser triangles in the foreground, expanding continuously at distance.
  const rings = [
    0, 0.33, 0.7, 1.1, 1.6, 2.05, 2.55, 3.05, 3.65, 4.35, 5.15, 6.1, 7.2, 8.4, 9.8, 11.4, 13.2, 15.2, 17.5, 20, 23,
    26.5, 30.5, 35, 40, 46, 53, 61, 70, 80, 91, 103, 118,
  ];
  const slices = 120,
    rows = rings.map((r, i) =>
      Array.from({ length: slices }, (_, j) => {
        const a = (j / slices) * TAU;
        const rr = r === 0 ? 0 : r * (1 + (rand(i * 177 + j) - 0.5) * 0.045);
        const x = rr * Math.cos(a),
          z = rr * Math.sin(a);
        return [x, height(x, z), z];
      }),
    );
  const normal = (p: number[]) => {
    const h = 0.08,
      x = p[0],
      z = p[2],
      a = [height(x - h, z) - height(x + h, z), 2 * h, height(x, z - h) - height(x, z + h)],
      d = Math.hypot(...a);
    return a.map((v) => v / d);
  };
  for (let i = 0; i < rows.length - 1; i++)
    for (let j = 0; j < slices; j++) {
      const k = (j + 1) % slices,
        a = rows[i][j],
        b = rows[i + 1][j],
        c = rows[i + 1][k],
        d = rows[i][k],
        mid = b;
      const t = noise(mid[0] * 0.27, mid[2] * 0.27),
        colour = scale(mix(dirt, stone, t * 0.35), 0.89 + 0.17 * noise(mid[0] * 0.95, mid[2] * 0.95));
      if (i > 0) m.tri(a, d, c, colour, TERRAIN, -1, [normal(a), normal(d), normal(c)]);
      m.tri(a, c, b, colour, TERRAIN, -1, [normal(a), normal(c), normal(b)]);
    }
}
function fragment(m: Mesh, x: number, z: number, r: number, seed: number) {
  const cy = height(x, z),
    rot = rand(seed + 1) * TAU,
    ry = r * (0.19 + 0.36 * rand(seed + 9)),
    rz = r * (0.46 + 0.34 * rand(seed + 2));
  const n = 7 + Math.floor(rand(seed + 11) * 4);
  const rows = Array.from({ length: 4 }, (_, j) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU + rot,
        rr = (0.72 + 0.4 * rand(seed + i * 21)) * [0.67, 0.96, 1, 0.48][j];
      const dx = Math.cos(a) * r * rr,
        dz = Math.sin(a) * rz * rr;
      return [
        x + dx,
        cy +
          ry *
            [
              -0.25,
              0.08 + 0.11 * rand(seed + i * 4),
              0.38 + 0.22 * rand(seed + i * 6 + 2),
              0.75 + 0.18 * rand(seed + i * 8 + 3),
            ][j],
        z + dz,
      ];
    }),
  );
  const shade = scale(mix(rock, stone, rand(seed + 17) * 0.43), 0.75 + rand(seed + 31) * 0.43);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      m.quad(rows[j][i], rows[j + 1][i], rows[j + 1][k], rows[j][k], shade, ROCK);
    }
  const top = [x + 0.12 * r, cy + ry * 0.97, z - 0.14 * rz];
  for (let i = 0; i < n; i++) m.tri(top, rows[3][(i + 1) % n], rows[3][i], shade, ROCK);
}
export function buildDreamLandscape(m: Mesh) {
  terrain(m);
  // Naturally occurring gravel and low sheets of fractured bedrock, never
  // debris from the image. Leave a clear natural shelf beneath its feet.
  for (let i = 0; i < 1040; i++) {
    const a = rand(i + 39) * TAU,
      dist = 2.35 + rand(i + 623) ** 1.72 * 48;
    const x = Math.cos(a) * dist,
      z = Math.sin(a) * dist;
    if (dist < 3.05 || rand(i + 212) < 0.12) continue;
    const r = (0.035 + rand(i + 711) ** 3 * 0.34) * (1 + dist * 0.035);
    fragment(m, x, z, r, i * 57.1 + 12);
  }
  for (let i = 0; i < 100; i++) {
    const a = rand(i + 557) * TAU,
      dist = 9 + rand(i + 82) * 58;
    if (rand(i + 98) < 0.22) continue;
    fragment(m, Math.cos(a) * dist, Math.sin(a) * dist, 0.4 + rand(i + 87) * 1.15, i * 57.9 + 5932);
  }
  // Unbroken low geological horizons, with scale conveyed by layered haze.
  // There is deliberately no mountain, palace, falling stone or destruction.
  for (let layer = 0; layer < 2; layer++) {
    const n = 144,
      rows = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        r = 56 + layer * 24 + noise(Math.cos(a) * 3 + layer * 9, Math.sin(a) * 3) * 7;
      const shape =
        noise(Math.cos(a) * 5.4 + layer * 6, Math.sin(a) * 5.4) +
        0.35 * noise(Math.cos(a) * 15.5, Math.sin(a) * 15.5 + layer * 3);
      const h = 1.05 + shape * (layer ? 4.7 : 3.4);
      const p = (rad: number, y: number) => [rad * Math.cos(a), y, rad * Math.sin(a)];
      rows.push([p(r - 9, -0.3), p(r - 3, 0.5 + h * 0.42), p(r, h), p(r + 10, 0.2)]);
    }
    const colour = layer ? [0.3, 0.31, 0.33] : [0.25, 0.25, 0.26];
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n;
        m.quad(rows[i][j], rows[k][j], rows[k][j + 1], rows[i][j + 1], colour, ROCK);
      }
  }
}
export function buildDreamSky(m: Mesh) {
  // Drawn after the opaque geometry, excluded from the shadow pass.
  m.ellipsoid(0, 0, 0, 112, 91, 112, [1, 1, 1], SKY, -1, 0, 56, 28);
}
