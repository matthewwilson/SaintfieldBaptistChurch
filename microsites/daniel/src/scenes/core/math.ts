export const add = (a: number[], b: number[]) => a.map((v, i) => v + b[i]),
  sub = (a: number[], b: number[]) => a.map((v, i) => v - b[i]),
  mul = (a: number[], s: number) => a.map((v) => v * s);
export const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0),
  cross = (a: number[], b: number[]) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ],
  norm = (a: number[]) => mul(a, 1 / (Math.hypot(...a) || 1));
export const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const ease = (t: number) => t * t * (3 - 2 * t);
const col = (h: string) => [
  parseInt(h.slice(0, 2), 16) / 255,
  parseInt(h.slice(2, 4), 16) / 255,
  parseInt(h.slice(4, 6), 16) / 255,
];
export const defaultStone = col('c3a67c');
