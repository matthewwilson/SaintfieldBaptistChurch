import { expect, it } from 'vitest';
import { landscape } from '../../src/scenes/kingdom';

it('builds indexed terrain, boulders, grasses and sky within the WebGL 1 index limit', () => {
  const { vertices, indices, surface } = landscape();
  expect(surface.length).toBe(1024 * 1024 * 2);
  expect(surface.some((value, i) => i % 2 === 1 && value === 0)).toBe(true);
  const count = vertices.length / 9;
  expect(count).toBeLessThan(65536);
  expect(vertices.every(Number.isFinite)).toBe(true);
  expect(indices.every((index) => index < count)).toBe(true);
  const materials = new Set<number>();
  for (let i = 6; i < vertices.length; i += 9) materials.add(vertices[i]);
  expect(materials).toEqual(new Set([0, 1, 2, 3]));
});

it('shades recessed terrain separately from direct sunlight and includes undercut ledges', () => {
  const { vertices } = landscape();
  let ledges = 0,
    shaded = 0,
    sunlit = 0;
  for (let i = 0; i < vertices.length; i += 9) {
    if (vertices[i + 6] !== 0) continue;
    const light = vertices[i + 7],
      sky = vertices[i + 8];
    if (light < 0 || light > 1 || sky < 0 || sky > 1) throw new Error('Invalid terrain lighting');
    if (vertices[i + 4] < 0 && vertices[i + 1] > 3) ledges++;
    if (sky < 0.7) shaded++;
    if (light > 0.9 && sky > 0.9) sunlit++;
  }
  expect(ledges).toBeGreaterThan(0);
  expect(shaded).toBeGreaterThan(0);
  expect(sunlit).toBeGreaterThan(0);
});
