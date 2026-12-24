import { expect, it } from 'vitest';
import { cameraIntro } from '../../src/scenes/camera-intro';

it('eases to the default view once from the first rendered frame', () => {
  const intro = cameraIntro(true);
  expect(intro.offset(9000)).toBe(1);
  expect(intro.offset(10200)).toBe(0.25);
  expect(intro.offset(11400)).toBe(0);
  expect(intro.active).toBe(false);
  expect(intro.offset(12000)).toBe(0);
});

it('skips disabled motion and never resumes after interaction', () => {
  expect(cameraIntro(false).offset(0)).toBe(0);
  const intro = cameraIntro(true);
  intro.offset(0);
  intro.stop();
  expect(intro.active).toBe(false);
  expect(intro.offset(100)).toBe(0);
});
