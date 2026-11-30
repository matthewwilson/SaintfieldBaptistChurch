import { describe, expect, it } from 'vitest';
import { isGeneratedSermonAsset } from '../../../scripts/sermon-cleanup-policy';

describe('old deployment cleanup', () => {
  it('only selects generated files for known sermon IDs in the expected format', () => {
    const ids = new Set(['123']);
    expect(isGeneratedSermonAsset('123.txt', 'txt', ids)).toBe(true);
    expect(isGeneratedSermonAsset('123.json', 'json', ids)).toBe(true);
    for (const name of ['456.txt', '../123.txt', '123.json', 'notes.txt', '123.txt.bak']) {
      expect(isGeneratedSermonAsset(name, 'txt', ids)).toBe(false);
    }
  });
});
