import { pageFor, pages } from '../../seo/pages.js';
import { renderPageHtml } from '../../seo/renderPageHtml.js';
import { sermonPage } from '../../seo/sermon.js';
import { seriesPage, seriesPages, seriesPath } from '../../seo/sermonSeries.js';
import { safePathSegment } from '../../seo/site.js';
import { buildSitemap } from '../../seo/sitemap.js';

const template = `<!doctype html>
<html>
  <head>
    <meta name="description" content="Default description" />
    <meta property="og:description" content="Default description" />
    <meta property="og:image" content="https://www.saintfieldbaptist.org.uk/img/about_us.jpg" />
    <title>Saintfield Baptist Church</title>
  </head>
  <body><div id="root"></div></body>
</html>`;

describe('renderPageHtml', () => {
  it('replaces the default head tags with the page’s own', () => {
    const html = renderPageHtml(template, pageFor('/live/'));

    expect(html).toContain('<title>Watch Live - Saintfield Baptist Church</title>');
    expect(html).toContain(
      '<link rel="canonical" href="https://www.saintfieldbaptist.org.uk/live/" data-react-helmet="true" />',
    );
    expect(html).not.toContain('Default description');
    expect(html.match(/<meta name="description"/g)).toHaveLength(1);
    expect(html.match(/<title>/g)).toHaveLength(1);
  });

  it('escapes attribute values', () => {
    const html = renderPageHtml(template, { path: '/x/', title: 'A "quoted" <title>', description: 'Tom & Jerry' });

    expect(html).toContain('content="Tom &amp; Jerry"');
    expect(html).toContain('<title>A &quot;quoted&quot; &lt;title&gt; - Saintfield Baptist Church</title>');
  });

  it('omits the canonical URL from the shared fallback page', () => {
    const html = renderPageHtml(template, pageFor('/'), { includeUrl: false });

    expect(html).not.toContain('rel="canonical"');
    expect(html).not.toContain('og:url');
  });
});

describe('sermon previews', () => {
  const thumbnail = 'https://media.sermonaudio.com/thumbnails/123.jpg?ts=1';
  const sermon = { id: '123', title: 'A sermon', thumbnail };

  it('serves the video thumbnail in both share tags', () => {
    const html = renderPageHtml(template, sermonPage({ ...sermon, video: true }));
    expect(html).toContain(`property="og:image" content="${thumbnail}"`);
    expect(html).toContain(`name="twitter:image" content="${thumbnail}"`);
    expect(html.match(/property="og:image"/g)).toHaveLength(1);
  });

  it.each([
    { ...sermon, video: false },
    { ...sermon, thumbnail: null, video: true },
  ])('uses the church image when a video thumbnail is unavailable', (entry) => {
    const html = renderPageHtml(template, sermonPage(entry));
    expect(html).toContain('property="og:image" content="https://www.saintfieldbaptist.org.uk/img/about_us.jpg"');
  });
});

describe('pages', () => {
  it('gives every page a unique description', () => {
    const descriptions = [...pages, ...seriesPages()].map((page) => page.description);

    expect(new Set(descriptions).size).toBe(descriptions.length);
  });

  it('matches paths with or without a trailing slash', () => {
    expect(pageFor('/about/history')).toBe(pageFor('/about/history/'));
  });
});

describe('sermon series', () => {
  it('removes unsafe characters and trailing spaces from generated folders', () => {
    expect(safePathSegment('He Sees, He Hears, He Understands ')).toBe('He Sees- He Hears- He Understands');
    expect(safePathSegment('A question?')).toBe('A question-');
  });
  it('links prerendered series with a trailing slash', () => {
    expect(seriesPath('Daniel - Living Today')).toBe('/sermons/series/Daniel%20-%20Living%20Today/');
  });

  it('generates hosting-safe paths for series with a question mark', () => {
    expect(seriesPage('What is a Biblical Baptist?')).toMatchObject({
      path: '/sermons/series/What%20is%20a%20Biblical%20Baptist-/',
      prerender: true,
    });
  });

  it('falls back to a generic page for series not yet listed', () => {
    expect(seriesPage('Unlisted Series')).toMatchObject({
      path: '/sermons/series/Unlisted%20Series/',
      prerender: true,
    });
  });
});

describe('buildSitemap', () => {
  it('puts each URL in its own entry with its lastmod', () => {
    const xml = buildSitemap();
    const entries = xml.match(/<url>[\s\S]*?<\/url>/g);

    expect(entries).toHaveLength(pages.length + seriesPages().length);
    expect(xml).toContain('<loc>https://www.saintfieldbaptist.org.uk/daniel/</loc>');
    for (const entry of entries) {
      expect(entry.match(/<loc>/g)).toHaveLength(1);
    }
    expect(xml).toContain(
      '<loc>https://www.saintfieldbaptist.org.uk/sermons/series/His%20Name%20Shall%20Be%20Called/</loc>\n    <lastmod>2026-11-30</lastmod>',
    );
  });
});
