import { describe, expect, it } from 'vitest';
import { shouldFetchDetails } from '../../../scripts/sermon-sync-policy';

const item = {
  sermonID: '123',
  fullTitle: 'Hope',
  preachDate: '2025-01-01',
  bibleText: 'John 3',
  hasVideo: true,
  hasAudio: true,
  speaker: { displayName: 'Jane Smith' },
  publishTimestamp: 1735689600,
};
const cached = {
  title: 'Hope',
  date: '2025-01-01',
  scripture: 'John 3',
  speaker: 'Jane Smith',
  series: 'Faith',
  video: true,
  audio: true,
  transcript: true,
};

describe('sermon refresh policy', () => {
  it('reuses unchanged older recordings during incremental runs', () => {
    expect(shouldFetchDetails(item, cached, 'Faith', false)).toBe(false);
    expect(
      shouldFetchDetails(
        { ...item, bibleText: 'Acts 6:1-7; 1 Timothy 3:1-13' },
        { ...cached, scripture: '1 Timothy 3:1-13; Acts 6:1-7' },
        'Faith',
        false,
      ),
    ).toBe(false);
  });
  it('fetches new records, changed metadata and every record during a full run', () => {
    expect(shouldFetchDetails(item, undefined, 'Faith', false)).toBe(true);
    expect(shouldFetchDetails({ ...item, bibleText: 'John 4' }, cached, 'Faith', false)).toBe(true);
    expect(shouldFetchDetails(item, cached, 'Renamed series', false)).toBe(true);
    expect(shouldFetchDetails(item, { ...cached, transcript: false }, 'Faith', false)).toBe(false);
    expect(shouldFetchDetails(item, cached, 'Faith', true)).toBe(true);
  });
});
