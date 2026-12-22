import { createRoot } from 'react-dom/client';
import DanielApp from './DanielApp.js';

const root = document.getElementById('root');
if (!root) throw new Error('Daniel microsite root is missing');

createRoot(root).render(<DanielApp />);
