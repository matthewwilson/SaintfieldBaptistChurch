import { pages } from './pages.js';
import { seriesPages } from './sermonSeries.js';
import { absoluteUrl } from './site.js';

const escapeXml = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const urlEntry = ({ path, lastmod }) => {
  const lastmodTag = lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : '';
  return `  <url>\n    <loc>${escapeXml(absoluteUrl(path))}</loc>${lastmodTag}\n  </url>`;
};

export const sitemapEntries = () => [...pages, ...seriesPages()];

export const buildSitemap = (entries = sitemapEntries()) =>
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map(urlEntry),
    '</urlset>',
    '',
  ].join('\n');
