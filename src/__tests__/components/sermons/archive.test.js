import { describe, expect, it } from 'vitest';
import { formatDate, matchesFilters, sermonsInSeries, sermonUrl } from '../../../components/sermons/archive';

const sermon = {
  id: '123',
  title: 'Hope & faith',
  speaker: 'Jane Smith',
  scripture: 'John 3:16-18; Romans 8',
  date: '2025-05-04',
  video: true,
};
const filters = { speaker: '', scripture: '', from: '', to: '', video: false };
describe('sermon archive', () => {
  it('combines speaker, passage, inclusive dates and video filters', () => {
    expect(
      matchesFilters(sermon, {
        speaker: 'Jane Smith',
        scripture: 'john 3',
        from: '2025-05-04',
        to: '2025-05-04',
        video: true,
      }),
    ).toBe(true);
    expect(matchesFilters(sermon, { ...filters, speaker: 'Someone else' })).toBe(false);
    expect(matchesFilters(sermon, { ...filters, scripture: 'John 30' })).toBe(false);
    expect(matchesFilters({ ...sermon, scripture: 'John 30' }, { ...filters, scripture: 'John 3' })).toBe(false);
    expect(matchesFilters(sermon, { ...filters, from: '2025-05-05' })).toBe(false);
    expect(matchesFilters({ ...sermon, video: false }, { ...filters, video: true })).toBe(false);
  });
  it('keeps missing details in the unfiltered archive', () => {
    const missing = { ...sermon, scripture: null, date: null, speaker: null };
    expect(matchesFilters(missing, filters)).toBe(true);
    expect(matchesFilters(missing, { ...filters, scripture: 'John' })).toBe(false);
    expect(matchesFilters(missing, { ...filters, from: '2020-01-01' })).toBe(false);
  });
  it('limits series galleries to the requested series regardless of case', () => {
    const items = [
      { ...sermon, series: 'Daniel - Living Today' },
      { ...sermon, id: '456', series: null },
    ];
    expect(sermonsInSeries(items, 'daniel - living today')).toEqual([items[0]]);
    expect(sermonsInSeries(items, 'Unknown series')).toEqual([]);
    expect(sermonsInSeries(items)).toEqual(items);
  });
  it('generates safe existing-route links and UK dates', () => {
    expect(sermonUrl(sermon)).toBe('/sermon/123-Hope%20-%20faith.html');
    expect(formatDate(sermon.date)).toBe('4 May 2025');
  });
});
