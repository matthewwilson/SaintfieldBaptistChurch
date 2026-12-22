import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'vite';
import { relatedSermons } from '../src/components/sermons/relatedSermons';
import { pageFor, pages } from '../src/seo/pages.js';
import { renderPageHtml } from '../src/seo/renderPageHtml.js';
import { sermonPage, sermonPath } from '../src/seo/sermon.js';
import { seriesPage, seriesPath } from '../src/seo/sermonSeries.js';
import { safePathSegment } from '../src/seo/site.js';
import { buildSitemap } from '../src/seo/sitemap.js';
import type { ScriptureReading, ScriptureVerse } from './biblekit';

type Sermon = {
  id: string;
  title: string;
  speaker: string | null;
  scripture: string | null;
  date: string | null;
  series: string | null;
  serviceType: string | null;
  thumbnail: string | null;
  transcript: boolean;
  automatic: boolean;
  video: boolean;
  audio: boolean;
};
const output = path.resolve('dist');
const esc = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
async function main() {
  const sermons = JSON.parse(await readFile('public/sermon-data/index.json', 'utf8')) as Sermon[];
  const template = await readFile(path.join(output, 'index.html'), 'utf8');
  const series = [...new Set(sermons.map((s) => s.series).filter((name): name is string => Boolean(name)))];
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
  const { renderGallery } = await server.ssrLoadModule('/src/sermonGalleryPrerender.jsx');
  function html(
    metadata: { path: string; title: string; description: string; image?: string | null },
    content: string,
    gallery = false,
  ) {
    const fallback = gallery
      ? `<div id="root" data-prerendered-gallery>${renderGallery(metadata.path, sermons)}</div><noscript>${content}</noscript>`
      : `<div id="root">${content}</div>`;
    return renderPageHtml(template, metadata).replace('<div id="root"></div>', fallback);
  }
  async function page(segments: string[], text: string) {
    if (segments.some((s) => !s || s === '.' || s === '..' || s.includes('/') || s.includes('\\') || s.includes('\0')))
      throw new Error('Unsafe page path');
    const dir = path.join(output, ...segments);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'index.html'), text);
  }
  const list = (items: Sermon[]) =>
    `<ul>${items.map((s) => `<li><a href="${esc(sermonPath(s))}">${esc(s.title)}</a>${s.speaker ? ` — ${esc(s.speaker)}` : ''}${s.scripture ? `, ${esc(s.scripture)}` : ''}${s.serviceType ? ` · ${esc(s.serviceType)}` : ''}</li>`).join('')}</ul>`;
  const shell = (body: string, id?: string) =>
    `<header><a href="/">Saintfield Baptist Church</a> | <a href="/sermons/">Sermons</a></header><main${id ? ` data-sermon-id="${esc(id)}"` : ''}>${body}</main>`;
  // All routes share the same metadata renderer; the archive adds crawlable page content.
  for (const metadata of pages) {
    if (metadata.standalone || metadata.path === '/' || metadata.path === '/sermons/') continue;
    await page(metadata.path.split('/').filter(Boolean).map(decodeURIComponent), renderPageHtml(template, metadata));
  }
  const homePage = pageFor('/');
  const archivePage = pageFor('/sermons/');
  if (!homePage || !archivePage) throw new Error('Required page metadata is missing');
  const fallback = renderPageHtml(template, homePage, { includeUrl: false });
  await writeFile(path.join(output, 'index.html'), fallback);
  await page(['sermons', 'series'], fallback);
  await page(
    ['sermons'],
    html(
      archivePage,
      shell(
        `<h1>Sermons</h1><h2>Sermon series</h2><ul>${series.map((name) => `<li><a href="${esc(seriesPath(name))}">${esc(name)}</a></li>`).join('')}</ul><h2>All sermons</h2>${list(sermons)}`,
      ),
      true,
    ),
  );
  if (new Set(series.map(seriesPath)).size !== series.length) throw new Error('Series paths collide');
  for (const name of series) {
    const items = sermons.filter((s) => s.series === name);
    await page(
      ['sermons', 'series', safePathSegment(name)],
      html(seriesPage(name), shell(`<h1>${esc(name)}</h1><p>Explore messages in this series.</p>${list(items)}`), true),
    );
  }
  await server.close();
  for (const s of sermons) {
    let scripture = '';
    if (s.scripture) {
      const reading = JSON.parse(
        await readFile(path.join('public/sermon-data/scripture', `${s.id}.json`), 'utf8'),
      ) as ScriptureReading;
      const verseMarkup = (verse: ScriptureVerse) =>
        `<p data-chapter="${verse.chapter}" data-verse="${verse.number}"><sup>${verse.chapter}:${verse.number}</sup> <span data-verse-text>${verse.text
          .split(/(_[^_]+_)/g)
          .map((part) =>
            part.startsWith('_') && part.endsWith('_') ? `<em>${esc(part.slice(1, -1))}</em>` : esc(part),
          )
          .join('')}</span></p>`;
      const passages = reading.passages
        .map(
          (passage) =>
            `<article data-scripture-reference="${esc(passage.reference)}"><h3>${esc(passage.reference)}</h3>${passage.verses.slice(0, 8).map(verseMarkup).join('')}${passage.verses.length > 8 ? `<details><summary>Read all ${passage.verses.length} verses</summary>${passage.verses.slice(8).map(verseMarkup).join('')}</details>` : ''}</article>`,
        )
        .join('');
      if (reading.passages.length) {
        scripture = `<section data-sermon-scripture><h2>Scripture reading</h2><p>King James Version</p>${passages}</section>`;
      }
    }
    let transcript = '';
    if (s.transcript) {
      const text = await readFile(path.join('public/sermon-data/transcripts', `${s.id}.txt`), 'utf8');
      transcript = `<section><h2>Transcript</h2><p>${s.automatic ? 'This transcript was generated automatically and may contain errors. ' : ''}The transcript may include the wider service.</p><details><summary>Read more</summary><p data-transcript-text style="white-space:pre-wrap">${esc(text)}</p></details></section>`;
    }
    const media =
      s.video || s.audio
        ? `<p><a href="https://www.sermonaudio.com/sermons/${encodeURIComponent(s.id)}">Watch or listen on SermonAudio</a></p>`
        : '';
    const related = relatedSermons(s, sermons);
    const recommendations = related.length
      ? `<section><h2>${s.series ? 'Other sermons in the series' : 'Related sermons'}</h2>${list(related)}</section>`
      : '';
    const body = `<h1>${esc(s.title)}</h1><p>${[s.speaker, s.scripture, s.date, s.serviceType]
      .filter(Boolean)
      .map((v) => esc(v as string))
      .join(
        ' · ',
      )}</p>${s.series ? `<p>Series: <a href="${esc(seriesPath(s.series))}">${esc(s.series)}</a></p>` : ''}${media}${scripture}${transcript}${recommendations}`;
    const slug = safePathSegment(s.title);
    const metadata = sermonPage(s);
    await mkdir(path.join(output, 'sermon'), { recursive: true });
    await writeFile(path.join(output, 'sermon', `${s.id}-${slug}.html`), html(metadata, shell(body, s.id)));
    // Older shared links need a static head for crawlers. Keep the canonical URL on the full sermon page.
    await page(
      ['sermon', s.id, slug],
      html(metadata, shell(`<h1>${esc(s.title)}</h1><p><a href="${esc(metadata.path)}">View sermon</a></p>`)),
    );
  }
  // These source files are embedded in the sermon HTML; they are not deployed separately.
  await rm(path.join(output, 'sermon-data', 'scripture'), { recursive: true, force: true });
  await rm(path.join(output, 'sermon-data', 'transcripts'), { recursive: true, force: true });
  const sitemapEntries = [...pages, ...series.map(seriesPage), ...sermons.map(sermonPage)];
  await writeFile(path.join(output, 'sitemap.xml'), buildSitemap(sitemapEntries));
  console.log(`Generated ${sermons.length} sermon pages, ${series.length} series pages and sitemap`);
}
main().catch((error: unknown) => {
  console.error('Sermon page generation failed:', error instanceof Error ? error.message : 'unknown error');
  process.exitCode = 1;
});
