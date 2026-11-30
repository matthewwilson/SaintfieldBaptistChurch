import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { resolveScripture } from '../../../scripts/biblekit';

const bible = JSON.parse(readFileSync('data/bible/kjv.json', 'utf8'));
describe('BibleKit scripture resolution', () => {
  it('returns the exact KJV verses and preserves supplied-word italics', () => {
    const reading = resolveScripture(bible, 'John 3:16-17');
    expect(reading.unavailable).toEqual([]);
    expect(reading.passages[0].verses.map((verse) => verse.number)).toEqual([16, 17]);
    expect(reading.passages[0].verses[0].text).toContain('For God so loved the world');
    expect(resolveScripture(bible, 'Genesis 1:2').passages[0].verses[0].text).toContain('_was_');
  });
  it('handles multiple passages, full chapters and cross-chapter ranges', () => {
    const reading = resolveScripture(bible, 'Psalm 23; John 3:36-4:2');
    expect(reading.unavailable).toEqual([]);
    expect(reading.passages[0].verses).toHaveLength(6);
    expect(reading.passages[1].verses.map((v) => [v.chapter, v.number])).toEqual([
      [3, 36],
      [4, 1],
      [4, 2],
    ]);
  });
  it('handles one-chapter books and rejects ambiguous or invalid references', () => {
    expect(resolveScripture(bible, 'Jude 4-6').passages[0].verses.map((v) => v.number)).toEqual([4, 5, 6]);
    expect(resolveScripture(bible, 'Philemon').passages[0].verses).toHaveLength(25);
    expect(resolveScripture(bible, 'Romans; Romans 5:20-22; Daniel 2:19-2').unavailable).toHaveLength(3);
  });
});
