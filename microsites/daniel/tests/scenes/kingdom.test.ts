import { expect, it } from 'vitest';
import { landscape } from '../../src/scenes/kingdom';

it('builds indexed terrain, boulders, grasses and sky within the WebGL 1 index limit', () => {
  const { vertices, indices } = landscape();
  const count = vertices.length / 7;
  expect(count).toBeLessThan(65536);
  expect(vertices.every(Number.isFinite)).toBe(true);
  expect(indices.every((index) => index < count)).toBe(true);
  const materials = new Set<number>();
  for (let i = 6; i < vertices.length; i += 7) materials.add(vertices[i]);
  expect(materials).toEqual(new Set([0, 1, 2, 3]));
});
