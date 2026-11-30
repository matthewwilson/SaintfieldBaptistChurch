import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pageFor, pages } from '../src/seo/pages.js';
import { renderPageHtml } from '../src/seo/renderPageHtml.js';
import { seriesPages } from '../src/seo/sermonSeries.js';
import { buildSitemap } from '../src/seo/sitemap.js';

const distDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');

const outputFileFor = (pagePath) => path.join(distDir, decodeURIComponent(pagePath), 'index.html');

const writePage = async (template, page) => {
  const outputFile = outputFileFor(page.path);
  await mkdir(path.dirname(outputFile), { recursive: true });
  await writeFile(outputFile, renderPageHtml(template, page));
};

const prerender = async () => {
  const template = await readFile(path.join(distDir, 'index.html'), 'utf8');
  const routedPages = [...pages.filter((page) => page.path !== '/'), ...seriesPages().filter((page) => page.prerender)];

  await Promise.all(routedPages.map((page) => writePage(template, page)));
  const fallbackHtml = renderPageHtml(template, pageFor('/'), { includeUrl: false });
  await writeFile(path.join(distDir, 'index.html'), fallbackHtml);
  // Without this, the host would serve a directory listing for the folder that holds the series pages.
  await writeFile(path.join(distDir, 'sermons', 'series', 'index.html'), fallbackHtml);
  await writeFile(path.join(distDir, 'sitemap.xml'), buildSitemap());

  console.log(`Prerendered ${routedPages.length} pages and sitemap.xml`);
};

await prerender();
