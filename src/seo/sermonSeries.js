const SERIES_DESCRIPTION_SUFFIX = 'A sermon series from Saintfield Baptist Church – listen online.';

// Newest first. `title` must match the series name on SermonAudio exactly.
// `lastmod` is the date the series was added to the site, used in the sitemap.
export const sermonSeries = [
  { title: 'His Name Shall Be Called', summary: 'Countdown to Christmas.', lastmod: '2026-11-30' },
  { title: 'Daniel - Living Today', summary: 'A Bible study series in the book of Daniel.', lastmod: '2026-11-04' },
  { title: 'Questions For the Christian', summary: 'Biblical answers for everyday life.', lastmod: '2026-11-04' },
  { title: 'The Gospel In Every Book', summary: 'Tracing God’s good news through Scripture.', lastmod: '2026-11-04' },
  { title: 'Summer Psalms 2026', summary: 'Finding refuge and rest in God.', lastmod: '2026-11-04' },
  { title: 'Abraham The Friend of God', lastmod: '2026-03-01' },
  { title: 'Building from Burdens', lastmod: '2026-03-01' },
  { title: 'Letters to the Seven Churches', lastmod: '2026-03-01' },
  { title: 'Cries from the Cross', lastmod: '2026-03-01' },
  { title: 'The real reason for the season', lastmod: '2018-12-24' },
  { title: 'Where did it all go wrong?', lastmod: '2018-12-17' },
  { title: 'What is a Biblical Baptist?', lastmod: '2018-12-17' },
  { title: 'Against The Grain', lastmod: '2018-11-28' },
  { title: 'The Rare Jewel of Contentment', lastmod: '2018-09-02' },
  { title: 'Journeying with Joseph', lastmod: '2018-04-20' },
];

const findSeries = (title) => sermonSeries.find((series) => series.title === title);

// A literal "?" in a folder name is unsafe to upload and to rewrite, so those series stay client-rendered.
const hasPrerenderedPage = (title) => Boolean(findSeries(title)) && !title.includes('?');

export const seriesPath = (title) => {
  const path = `/sermons/series/${encodeURIComponent(title)}`;
  return hasPrerenderedPage(title) ? `${path}/` : path;
};

export const seriesPage = (title) => {
  const series = findSeries(title);
  const summary = series?.summary ? `${series.summary} ` : '';
  return {
    path: seriesPath(title),
    title,
    description: `${title}: ${summary}${SERIES_DESCRIPTION_SUFFIX}`,
    lastmod: series?.lastmod,
    prerender: hasPrerenderedPage(title),
  };
};

export const seriesPages = () => sermonSeries.map((series) => seriesPage(series.title));
