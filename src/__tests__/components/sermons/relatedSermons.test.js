import { describe, expect, it } from 'vitest';
import { relatedSermons } from '../../../components/sermons/relatedSermons';

const source = { id: '1', series: null, speaker: 'Jane Smith', scripture: 'John 3:16; Romans 8:1' };
describe('related sermons', () => {
  it('shows other sermons in the same series, excluding the current sermon', () => {
    const original = { ...source, series: 'Summer Psalms' };
    const archive = [
      original,
      { ...source, id: '2', series: 'summer psalms' },
      { ...source, id: '3', series: 'Other' },
    ];
    expect(relatedSermons(original, archive).map((item) => item.id)).toEqual(['2']);
    expect(relatedSermons({ ...original, series: 'Solo' }, archive)).toEqual([]);
  });
  it('prioritises matching chapter then book and speaker for sermons without a series', () => {
    const archive = [
      source,
      { ...source, id: '2', scripture: 'Genesis 2' },
      { ...source, id: '3', speaker: 'Other', scripture: 'Romans 8:5' },
      { ...source, id: '4', speaker: 'Other', scripture: 'John 5' },
      { ...source, id: '5', speaker: 'Other', scripture: 'Genesis 1' },
    ];
    expect(relatedSermons(source, archive).map((item) => item.id)).toEqual(['3', '4', '2']);
  });
  it('does not return unrelated sermons when details are missing', () => {
    expect(relatedSermons({ ...source, speaker: null, scripture: null }, [source])).toEqual([]);
  });
});
