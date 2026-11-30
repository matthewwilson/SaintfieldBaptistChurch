import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { relatedSermons } from '../src/components/sermons/relatedSermons';
import type { ScriptureReading, ScriptureVerse } from './biblekit';

type Sermon = {
  id: string;
  title: string;
  speaker: string | null;
  scripture: string | null;
  date: string | null;
  series: string | null;
  thumbnail: string | null;
  transcript: boolean;
  automatic: boolean;
  video: boolean;
  audio: boolean;
};
const origin = 'https://www.saintfieldbaptist.org.uk';
const output = path.resolve('dist');
const esc = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
const slug = (s: Sermon) => s.title.replaceAll('/', '-');
const sermonPath = (s: Sermon) => `/sermon/${s.id}/${encodeURIComponent(slug(s))}/`;
const seriesPath = (name: string) => `/sermons/series/${encodeURIComponent(name)}/`;
async function main() {
  const sermons = JSON.parse(await readFile('public/sermon-data/index.json', 'utf8')) as Sermon[];
  const template = await readFile(path.join(output, 'index.html'), 'utf8');
  const series = [...new Set(sermons.map((s) => s.series).filter((name): name is string => Boolean(name)))];
  function html(title: string, description: string, url: string, content: string, image?: string | null) {
    const fullTitle = `${title} - Saintfield Baptist Church`;
    const meta = `<title data-react-helmet="true">${esc(fullTitle)}</title>\n<meta data-react-helmet="true" name="description" content="${esc(description)}" />\n<link data-react-helmet="true" rel="canonical" href="${esc(origin + url)}" />\n<meta data-react-helmet="true" property="og:title" content="${esc(fullTitle)}" />\n<meta data-react-helmet="true" property="og:url" content="${esc(origin + url)}" />\n<meta data-react-helmet="true" property="og:description" content="${esc(description)}" />\n<meta data-react-helmet="true" property="og:image" content="${esc(image || `${origin}/img/about_us.jpg`)}" />\n<meta name="twitter:title" content="${esc(fullTitle)}" />\n<meta name="twitter:description" content="${esc(description)}" />\n<meta name="twitter:image" content="${esc(image || `${origin}/img/about_us.jpg`)}" />`;
    return template
      .replace(/<title>[^<]*<\/title>/, '')
      .replace(/\s*<meta name="description"[^>]*>/, '')
      .replace(/\s*<meta property="og:(?:url|description|image)"[^>]*>/g, '')
      .replace('</head>', `${meta}\n</head>`)
      .replace('<div id="root"></div>', `<div id="root">${content}</div>`);
  }
  async function page(segments: string[], text: string) {
    if (segments.some((s) => !s || s === '.' || s === '..' || s.includes('/') || s.includes('\\') || s.includes('\0')))
      throw new Error('Unsafe page path');
    const dir = path.join(output, ...segments);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'index.html'), text);
  }
  const list = (items: Sermon[]) =>
    `<ul>${items.map((s) => `<li><a href="${esc(sermonPath(s))}">${esc(s.title)}</a>${s.speaker ? ` — ${esc(s.speaker)}` : ''}${s.scripture ? `, ${esc(s.scripture)}` : ''}</li>`).join('')}</ul>`;
  const shell = (body: string) =>
    `<header><a href="/">Saintfield Baptist Church</a> | <a href="/sermons/">Sermons</a></header><main>${body}</main>`;
  await page(
    ['sermons'],
    html(
      'Sermons',
      'Watch and listen to sermons from Saintfield Baptist Church.',
      '/sermons/',
      shell(
        `<h1>Sermons</h1><h2>Sermon series</h2><ul>${series.map((name) => `<li><a href="${esc(seriesPath(name))}">${esc(name)}</a></li>`).join('')}</ul><h2>All sermons</h2>${list(sermons)}`,
      ),
    ),
  );
  for (const name of series) {
    const items = sermons.filter((s) => s.series === name);
    await page(
      ['sermons', 'series', name],
      html(
        name,
        `Watch and listen to sermons in the ${name} series from Saintfield Baptist Church.`,
        seriesPath(name),
        shell(`<h1>${esc(name)}</h1><p>Explore messages in this series.</p>${list(items)}`),
      ),
    );
  }
  for (const s of sermons) {
    let scripture = '';
    if (s.scripture) {
      const reading = JSON.parse(
        await readFile(path.join('public/sermon-data/scripture', `${s.id}.json`), 'utf8'),
      ) as ScriptureReading;
      const verseMarkup = (verse: ScriptureVerse) =>
        `<p><sup>${verse.chapter}:${verse.number}</sup> ${verse.text
          .split(/(_[^_]+_)/g)
          .map((part) =>
            part.startsWith('_') && part.endsWith('_') ? `<em>${esc(part.slice(1, -1))}</em>` : esc(part),
          )
          .join('')}</p>`;
      const passages = reading.passages
        .map(
          (passage) =>
            `<article><h3>${esc(passage.reference)}</h3>${passage.verses.slice(0, 8).map(verseMarkup).join('')}${passage.verses.length > 8 ? `<details><summary>Read all ${passage.verses.length} verses</summary>${passage.verses.slice(8).map(verseMarkup).join('')}</details>` : ''}</article>`,
        )
        .join('');
      if (reading.passages.length) {
        scripture = `<section><h2>Scripture reading</h2><p>King James Version</p>${passages}</section>`;
      }
    }
    let transcript = '';
    if (s.transcript) {
      const text = await readFile(path.join('public/sermon-data/transcripts', `${s.id}.txt`), 'utf8');
      transcript = `<section><h2>Transcript</h2><p>${s.automatic ? 'This transcript was generated automatically and may contain errors. ' : ''}The transcript may include the wider service.</p><details><summary>Read more</summary><p style="white-space:pre-wrap">${esc(text)}</p></details></section>`;
    }
    const desc = `${s.title}${s.speaker ? ` by ${s.speaker}` : ''}${s.scripture ? `, ${s.scripture}` : ''}. Watch or listen at Saintfield Baptist Church.`;
    const media =
      s.video || s.audio
        ? `<p><a href="https://www.sermonaudio.com/sermons/${encodeURIComponent(s.id)}">Watch or listen on SermonAudio</a></p>`
        : '';
    const related = relatedSermons(s, sermons);
    const recommendations = related.length
      ? `<section><h2>${s.series ? 'Other sermons in the series' : 'Related sermons'}</h2>${list(related)}</section>`
      : '';
    const body = `<h1>${esc(s.title)}</h1><p>${[s.speaker, s.scripture, s.date]
      .filter(Boolean)
      .map((v) => esc(v as string))
      .join(
        ' · ',
      )}</p>${s.series ? `<p>Series: <a href="${esc(seriesPath(s.series))}">${esc(s.series)}</a></p>` : ''}${media}${scripture}${transcript}${recommendations}`;
    await page(['sermon', s.id, slug(s)], html(s.title, desc, sermonPath(s), shell(body), s.thumbnail));
  }
  const fixed = [
    '',
    '/about',
    '/about/history',
    '/about/what-we-believe',
    '/about/whats-on',
    '/about/faq',
    '/live',
    '/sermons/',
    '/contact',
    '/giving',
  ];
  const urls = [...fixed, ...series.map(seriesPath), ...sermons.map(sermonPath)];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${esc(origin + (u || '/'))}</loc></url>`).join('\n')}\n</urlset>\n`;
  await writeFile(path.join(output, 'sitemap.xml'), xml);
  console.log(`Generated ${sermons.length} sermon pages, ${series.length} series pages and sitemap`);
}
main().catch((error: unknown) => {
  console.error('Sermon page generation failed:', error instanceof Error ? error.message : 'unknown error');
  process.exitCode = 1;
});
