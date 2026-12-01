import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { AppContent } from './App.jsx';
import { primeArchive } from './components/sermons/archive.js';

export function renderGallery(path, sermons) {
  primeArchive(sermons);
  return renderToString(
    <StaticRouter location={path}>
      <AppContent />
    </StaticRouter>,
  );
}
