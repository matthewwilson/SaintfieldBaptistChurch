import { add, cross, defaultStone, mul, norm, sub } from './math.js';

const PI = Math.PI;
const TAU = PI * 2;
export class Mesh {
  v: number[];
  banquetShadowCount?: number;
  dreamSolidCount?: number;
  constructor() {
    this.v = [];
  }
  tri(a: number[], b: number[], c: number[], color: number[], mat = 0, part = -1, ns?: number[][]) {
    const n = norm(cross(sub(b, a), sub(c, a)));
    [a, b, c].forEach((p, i) => {
      this.v.push(...p, ...(ns ? ns[i] : n), ...color, mat, part);
    });
  }
  quad(a: number[], b: number[], c: number[], d: number[], color: number[], mat = 0, part = -1) {
    this.tri(a, b, c, color, mat, part);
    this.tri(a, c, d, color, mat, part);
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color = defaultStone,
    mat = 0,
    part = -1,
    ry = 0,
  ) {
    const c = Math.cos(ry),
      s = Math.sin(ry);
    const p = (a: number, b: number, k: number) => [x + a * c + k * s, y + b, z - a * s + k * c];
    const v = [
      p(-w / 2, -h / 2, -d / 2),
      p(w / 2, -h / 2, -d / 2),
      p(w / 2, h / 2, -d / 2),
      p(-w / 2, h / 2, -d / 2),
      p(-w / 2, -h / 2, d / 2),
      p(w / 2, -h / 2, d / 2),
      p(w / 2, h / 2, d / 2),
      p(-w / 2, h / 2, d / 2),
    ];
    [
      [0, 3, 2, 1],
      [4, 5, 6, 7],
      [0, 4, 7, 3],
      [1, 2, 6, 5],
      [3, 7, 6, 2],
      [0, 1, 5, 4],
    ].forEach((f) => {
      this.quad(v[f[0]], v[f[1]], v[f[2]], v[f[3]], color, mat, part);
    });
  }
  // Lathed vessels, columns, armour and capitals.
  lathe(x: number, y: number, z: number, profile: number[][], color: number[], mat = 0, part = -1, n = 24, ratio = 1) {
    const pt = (r: number, h: number, a: number) => [x + r * Math.cos(a), y + h, z + r * ratio * Math.sin(a)];
    for (let k = 0; k < profile.length - 1; k++) {
      const [r, h] = profile[k],
        [r2, h2] = profile[k + 1],
        dh = h2 - h,
        dr = r2 - r;
      for (let j = 0; j < n; j++) {
        const a = (j / n) * TAU,
          b = ((j + 1) / n) * TAU;
        const q = [pt(r, h, a), pt(r, h, b), pt(r2, h2, b), pt(r2, h2, a)];
        const na = norm([dh * Math.cos(a), -dr, (dh * Math.sin(a)) / ratio]),
          nb = norm([dh * Math.cos(b), -dr, (dh * Math.sin(b)) / ratio]);
        this.tri(q[0], q[2], q[1], color, mat, part, [na, nb, nb]);
        this.tri(q[0], q[3], q[2], color, mat, part, [na, na, nb]);
      }
    }
  }
  ellipsoid(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    color: number[],
    mat = 0,
    part = -1,
    rot = 0,
    n = 20,
    m = 12,
  ) {
    const c = Math.cos(rot),
      s = Math.sin(rot);
    const point = (a: number, b: number) => {
      const p = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)];
      const q = [p[0] * rx, p[1] * ry, p[2] * rz],
        nn = norm([p[0] / rx, p[1] / ry, p[2] / rz]);
      return [
        [x + q[0] * c - q[1] * s, y + q[0] * s + q[1] * c, z + q[2]],
        [nn[0] * c - nn[1] * s, nn[0] * s + nn[1] * c, nn[2]],
      ];
    };
    for (let j = 0; j < n; j++)
      for (let k = 0; k < m; k++) {
        const a = (j / n) * TAU,
          b = ((j + 1) / n) * TAU,
          u = (k / m) * PI - PI / 2,
          v = ((k + 1) / m) * PI - PI / 2;
        const q = [point(a, u), point(b, u), point(b, v), point(a, v)];
        this.tri(q[0][0], q[2][0], q[1][0], color, mat, part, [q[0][1], q[2][1], q[1][1]]);
        this.tri(q[0][0], q[3][0], q[2][0], color, mat, part, [q[0][1], q[3][1], q[2][1]]);
      }
  }
  taperBetween(a: number[], b: number[], ra: number, rb: number, color: number[], mat = 0, part = -1, n = 12) {
    const d = norm(sub(b, a)),
      side = norm(cross(d, Math.abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])),
      up = cross(d, side);
    const ring = (p: number[], r: number, t: number) =>
      add(p, add(mul(side, Math.cos(t) * r), mul(up, Math.sin(t) * r)));
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU,
        s = ((i + 1) / n) * TAU;
      this.quad(ring(a, ra, t), ring(a, ra, s), ring(b, rb, s), ring(b, rb, t), color, mat, part);
      this.tri(a, ring(a, ra, s), ring(a, ra, t), color, mat, part);
      this.tri(b, ring(b, rb, t), ring(b, rb, s), color, mat, part);
    }
  }
}
