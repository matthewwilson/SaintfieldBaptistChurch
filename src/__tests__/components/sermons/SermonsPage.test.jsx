import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../components/sermons/archive', () => ({
  useArchive: () => ({
    sermons: [{ id: '1', title: 'Message', series: 'Example series', speaker: null, scripture: null }],
    loading: false,
    error: false,
  }),
  sermonsInSeries: (sermons, title) => (title ? sermons.filter((sermon) => sermon.series === title) : sermons),
  matchesFilters: () => true,
  sermonUrl: () => '/sermon/1-message.html',
  formatDate: () => 'Date not available',
}));

import SermonsPage from '../../../components/sermons/SermonsPage';

describe('sermon gallery heading', () => {
  it('keeps the main gallery heading when the latest sermon belongs to a series', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <SermonsPage />
      </MemoryRouter>,
    );
    expect(html).toContain('<h1>Sermons</h1>');
  });
  it('uses the series name on a series gallery', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <SermonsPage seriesTitle="Example series" />
      </MemoryRouter>,
    );
    expect(html).toContain('<h1>Example series</h1>');
  });
});
