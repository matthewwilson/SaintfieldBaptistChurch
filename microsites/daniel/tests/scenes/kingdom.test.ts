import { expect, it } from 'vitest';
import { landscape } from '../../src/scenes/kingdom';

it('builds indexed terrain, boulders, grasses and sky within the WebGL 1 index limit', () => {
  const { vertices, indices, surface } = landscape();
  expect(surface.length).toBe(1024 * 1024 * 2);
  expect(surface.some((value, i) => i % 2 === 1 && value === 0)).toBe(true);
  const count = vertices.length / 8;
  expect(count).toBeLessThan(65536);
  expect(vertices.every(Number.isFinite)).toBe(true);
  expect(indices.every((index) => index < count)).toBe(true);
  const materials = new Set<number>();
  for (let i = 6; i < vertices.length; i += 8) materials.add(vertices[i]);
  expect(materials).toEqual(new Set([0, 1, 2, 3]));
});
