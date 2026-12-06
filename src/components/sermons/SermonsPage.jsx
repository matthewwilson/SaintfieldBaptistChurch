import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { pageFor } from '../../seo/pages.js';
import { seriesPage } from '../../seo/sermonSeries.js';
import PageMeta from '../page/PageMeta';
import { formatDate, matchesFilters, sermonsInSeries, sermonUrl, useArchive } from './archive';
import { scriptureOptions } from './scriptureFilters';
import { useTranscriptSearch } from './useTranscriptSearch';
import './SermonsPage.css';

const PAGE_SIZE = 24;
const SermonsPage = ({ seriesTitle }) => {
  const { sermons, loading, error } = useArchive();
  const [transcriptQuery, setTranscriptQuery] = useState('');
  const [speaker, setSpeaker] = useState('');
  const [book, setBook] = useState('');
  const [chapter, setChapter] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [visible, setVisible] = useState(PAGE_SIZE);
  const seriesSermons = useMemo(() => sermonsInSeries(sermons, seriesTitle), [sermons, seriesTitle]);
  const displaySeries = seriesTitle ? seriesSermons[0]?.series || seriesTitle : null;
  const speakers = useMemo(
    () => [...new Set(seriesSermons.map((s) => s.speaker).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [seriesSermons],
  );
  const books = useMemo(() => scriptureOptions(seriesSermons), [seriesSermons]);
  const chapters = books.get(book) ?? [];
  const filtered = useMemo(
    () =>
      seriesSermons.filter((sermon) => matchesFilters(sermon, { speaker, book, chapter: Number(chapter), from, to })),
    [seriesSermons, speaker, book, chapter, from, to],
  );
  const query = transcriptQuery.trim();
  const eligibleIds = useMemo(
    () => (filtered.length === sermons.length ? null : filtered.map((sermon) => sermon.id)),
    [filtered, sermons.length],
  );
  const transcriptSearch = useTranscriptSearch(loading || error ? '' : query, eligibleIds, visible);
  const sermonsById = useMemo(() => new Map(filtered.map((sermon) => [sermon.id, sermon])), [filtered]);
  const results = query
    ? transcriptSearch.matches.flatMap(({ meta, excerpt }) => {
        const sermon = sermonsById.get(meta.sermonId);
        return sermon ? [{ sermon, excerpt }] : [];
      })
    : filtered.slice(0, visible).map((sermon) => ({ sermon }));
  const count = query ? transcriptSearch.count : filtered.length;
  const update = (setter) => (event) => {
    setter(event.target.value);
    setVisible(PAGE_SIZE);
  };
  return (
    <div className="sermons-page">
      <PageMeta page={seriesTitle ? seriesPage(displaySeries) : pageFor('/sermons/')} />
      <header className="sermons-heading">
        {seriesTitle && (
          <Link className="sermon-back" to="/sermons/">
            ← All sermons
          </Link>
        )}
        <h1>{displaySeries || 'Sermons'}</h1>
        <p>
          {seriesTitle
            ? 'Explore messages in this series.'
            : 'Explore messages from our church family. Watch, listen and spend time in God’s Word.'}
        </p>
      </header>
      <section className="sermon-filters" aria-label="Filter sermons">
        <div className="filter-heading">
          <h2>Find a sermon</h2>
          <button
            type="button"
            className="clear-filters"
            onClick={() => {
              setTranscriptQuery('');
              setSpeaker('');
              setBook('');
              setChapter('');
              setFrom('');
              setTo('');
              setVisible(PAGE_SIZE);
            }}
          >
            Clear filters
          </button>
        </div>
        <div className="filter-grid">
          <label>
            Speaker
            <select value={speaker} onChange={update(setSpeaker)}>
              <option value="">All speakers</option>
              {speakers.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            Bible book
            <select
              value={book}
              onChange={update((value) => {
                setBook(value);
                setChapter('');
              })}
            >
              <option value="">All books</option>
              {[...books.keys()].map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            Chapter
            <select value={chapter} onChange={update(setChapter)} disabled={!chapters.length}>
              <option value="">All chapters</option>
              {chapters.map((number) => (
                <option key={number}>{number}</option>
              ))}
            </select>
          </label>
          <label>
            From
            <input type="date" value={from} onChange={update(setFrom)} />
          </label>
          <label>
            To
            <input type="date" value={to} onChange={update(setTo)} />
          </label>
        </div>
        <label className="transcript-filter">
          Search transcripts
          <input
            type="search"
            placeholder="Enter a word or phrase"
            aria-describedby="transcript-search-help"
            value={transcriptQuery}
            onChange={update(setTranscriptQuery)}
          />
          <span id="transcript-search-help">Use quotation marks to search for an exact phrase.</span>
        </label>
      </section>
      {loading ? (
        <p className="archive-message">Loading sermons…</p>
      ) : error ? (
        <p className="archive-message">
          The sermon archive is unavailable. Please visit{' '}
          <a href="https://www.sermonaudio.com/broadcasters/saintfieldbaptist/sermons">SermonAudio</a>.
        </p>
      ) : transcriptSearch.error ? (
        <p className="archive-message" role="alert">
          Transcript search is unavailable. Clear the search to browse sermons.
        </p>
      ) : transcriptSearch.loading ? (
        <output className="archive-message">Searching transcripts…</output>
      ) : (
        <section aria-label="Sermon results">
          <p className="result-count" aria-live="polite">
            {count} {count === 1 ? 'sermon' : 'sermons'}
          </p>
          {results.length === 0 ? (
            <p className="archive-message">
              {query ? 'No matching transcripts.' : 'No sermons found.'} Try changing your filters or visit our{' '}
              <a href="https://www.sermonaudio.com/broadcasters/saintfieldbaptist/sermons">SermonAudio archive</a>.
            </p>
          ) : (
            <div className="sermon-grid">
              {results.map(({ sermon, excerpt }) => (
                <Link className="sermon-card" key={sermon.id} to={sermonUrl(sermon)}>
                  <div className="sermon-card-image">
                    {sermon.video && sermon.thumbnail && <img src={sermon.thumbnail} alt="" loading="lazy" />}
                    {!sermon.video && sermon.audio && (
                      <i className="fa-solid fa-volume-high sermon-audio-icon" aria-hidden="true" />
                    )}
                    <span>{sermon.video ? 'WATCH' : sermon.audio ? 'LISTEN' : 'DETAILS'}</span>
                  </div>
                  <div className="sermon-card-body">
                    <p className="sermon-card-date">
                      {formatDate(sermon.date)}
                      {sermon.serviceType && <span className="sermon-service-type"> · {sermon.serviceType}</span>}
                    </p>
                    <h2>{sermon.title}</h2>
                    <p>{sermon.speaker || 'Speaker not available'}</p>
                    <p className="sermon-scripture">{sermon.scripture || 'Scripture not available'}</p>
                    {excerpt && (
                      // biome-ignore lint/security/noDangerouslySetInnerHtml: Pagefind escapes excerpt text before adding highlight marks.
                      <p className="transcript-excerpt" dangerouslySetInnerHTML={{ __html: excerpt }} />
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
          {(visible < count || transcriptSearch.loadingMore) && (
            <button
              type="button"
              className="sermon-button"
              onClick={() => setVisible((n) => n + PAGE_SIZE)}
              disabled={transcriptSearch.loadingMore}
            >
              {transcriptSearch.loadingMore ? 'Loading more sermons…' : 'Show more sermons'}
            </button>
          )}
        </section>
      )}
    </div>
  );
};
export default SermonsPage;
