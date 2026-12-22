// Import a reviewed Daniel microsite build without importing its development repository.
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pageFor } from '../src/seo/pages.js';
import { renderPageHtml } from '../src/seo/renderPageHtml.js';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.resolve(process.argv[2] ?? path.join(repo, 'daniel-site-immersive/dist'));
const destination = path.join(repo, 'public/daniel');
const base = '/daniel';
const read = (name) => readFileSync(path.join(source, name), 'utf8');
const rebase = (text) => text.replaceAll('/assets/', `${base}/assets/`);
const files = new Map();

function includeModule(name) {
  if (files.has(name)) return;
  if (!/^[\w.-]+\.js$/.test(name)) throw new Error(`Unsupported Daniel module: ${name}`);
  const original = read(name);
  files.set(
    name,
    rebase(original).replace("fetch('./content.json')", "fetch(new URL('./content.json', import.meta.url))"),
  );
  for (const match of original.matchAll(/\b(?:from\s*|import\s*\(\s*)['"]\.\/([\w.-]+\.js)['"]/g)) {
    includeModule(match[1]);
  }
}

includeModule('app.js');
files.set('styles.css', rebase(read('styles.css')));
files.set('content.json', read('content.json'));

const hash = createHash('sha256');
for (const [name, content] of [...files].sort(([a], [b]) => a.localeCompare(b))) {
  hash.update(name).update('\0').update(content);
}
const revision = hash.digest('hex').slice(0, 16);
const releasePath = `${base}/release/${revision}`;
const releaseDirectory = path.join(destination, 'release', revision);
const assetDirectory = path.join(destination, 'assets');

let html = rebase(read('index.html'))
  .replace(/\/release\/[a-f0-9]+\//g, `${releasePath}/`)
  .replaceAll('/content.json', `${releasePath}/content.json`);
if (!html.includes(`src="${releasePath}/app.js"`) || !html.includes(`href="${releasePath}/styles.css"`)) {
  throw new Error('Daniel release entry points were not found');
}
html = renderPageHtml(html, pageFor('/daniel/')).replace('</head>', '<link rel="icon" href="/favicon.ico">\n</head>');

// Scene URLs are constructed dynamically in app.js; include their eight current variants.
const assets = new Set([
  ...[1, 2, 3, 4, 5].map((id) => `scene-${id}.jpg`),
  'scene-6-audience.jpg',
  'scene-7-dream.jpg',
  'scene-8-kingdom.jpg',
]);
for (const text of [html, ...files.values()]) {
  for (const [, name] of text.matchAll(/\/assets\/([\w.-]+\.(?:jpg|jpeg|png|webp|svg|gif|pdf|json|gz|mp4|woff2?))/g)) {
    if (name !== 'kjv.json') assets.add(name);
  }
}
// Validate before changing the checked-in distribution.
for (const name of assets) readFileSync(path.join(source, 'assets', name));

mkdirSync(releaseDirectory, { recursive: true });
mkdirSync(assetDirectory, { recursive: true });
for (const [name, content] of files) writeFileSync(path.join(releaseDirectory, name), content);
for (const name of assets) copyFileSync(path.join(source, 'assets', name), path.join(assetDirectory, name));
// Write the entry point last so it never refers to a partially copied release.
writeFileSync(path.join(destination, 'index.html'), html);
console.log(`Imported Daniel release ${revision} (${files.size} release files, ${assets.size} assets)`);
