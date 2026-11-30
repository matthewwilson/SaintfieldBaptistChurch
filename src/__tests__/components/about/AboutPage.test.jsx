import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import AboutPage from '../../../components/about/AboutPage';

const renderAt = (path) =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <AboutPage />
    </MemoryRouter>,
  );

it.each(['/about/history', '/about/history/'])('shows the History section at %s', (path) => {
  expect(renderAt(path)).toContain('<h2>HISTORY</h2>');
});
