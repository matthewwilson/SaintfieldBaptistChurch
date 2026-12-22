// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { Mesh } from '../../src/scenes/core/mesh';
import { buildBabylonGate } from '../../src/scenes/environments/babylon';
import { buildRoyalBanquet } from '../../src/scenes/environments/banquet';
import { buildDreamLandscape, buildDreamSky } from '../../src/scenes/environments/dream';
import { buildNightDwelling } from '../../src/scenes/environments/night';
import { buildRoyalProvisions } from '../../src/scenes/environments/provisions';
import { buildScribalChamber } from '../../src/scenes/environments/scribal';
import { buildRoyalAudience } from '../../src/scenes/environments/throne';

describe('Daniel procedural geometry', () => {
  it('writes positions, normals, colour, material and part for every vertex', () => {
    const mesh = new Mesh();
    mesh.tri([0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 0.5, 0], 2, 3);
    expect(mesh.v).toHaveLength(33);
    expect(mesh.v.slice(0, 11)).toEqual([0, 0, 0, 0, 0, 1, 1, 0.5, 0, 2, 3]);
  });

  it.each([
    ['Babylon', buildBabylonGate],
    ['banquet', buildRoyalBanquet],
    ['provisions', buildRoyalProvisions],
    ['scribal chamber', buildScribalChamber],
    ['night dwelling', buildNightDwelling],
    ['royal audience', buildRoyalAudience],
    ['dream landscape', buildDreamLandscape],
    ['dream sky', buildDreamSky],
  ] as const)('builds finite, complete triangles for %s', { timeout: 30_000 }, (_name, build) => {
    const mesh = new Mesh();
    build(mesh);
    expect(mesh.v.length).toBeGreaterThan(0);
    expect(mesh.v.length % 33).toBe(0);
    expect(mesh.v.every(Number.isFinite)).toBe(true);
  });
});
