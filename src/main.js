import React from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App.jsx';
import { loadArchive, primeArchive } from './components/sermons/archive.js';
import { rememberInitialSermonContent } from './components/sermons/sermonContent.js';
import '@fortawesome/fontawesome-free/css/all.min.css';

rememberInitialSermonContent(document);

const root = document.getElementById('root');
if (root.hasAttribute('data-prerendered-gallery')) {
  loadArchive()
    .then((sermons) => {
      primeArchive(sermons);
      hydrateRoot(root, React.createElement(App));
    })
    .catch(() => createRoot(root).render(React.createElement(App)));
} else {
  createRoot(root).render(React.createElement(App));
}
