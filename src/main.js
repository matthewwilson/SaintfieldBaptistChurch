import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { rememberInitialSermonContent } from './components/sermons/sermonContent.js';
import '@fortawesome/fontawesome-free/css/all.min.css';

rememberInitialSermonContent(document);

createRoot(document.getElementById('root')).render(React.createElement(App));
