import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { pageFor } from '../../seo/pages.js';
import { seriesPage } from '../../seo/sermonSeries.js';
import PageMeta from '../page/PageMeta';
import { formatDate, matchesFilters, sermonsInSeries, sermonUrl, useArchive } from './archive';
import { scriptureOptions } from './scriptureFilters';
import './SermonsPage.css';

const PAGE_SIZE = 24;
const SermonsPage = ({ seriesTitle }) => {
  const { sermons, loading, error } = useArchive();
  const [speaker, setSpeaker] = useState('');
  const [book, setBook] = useState('');
  const [chapter, setChapter] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [video, setVideo] = useState(false);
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
      seriesSermons.filter((sermon) =>
        matchesFilters(sermon, { speaker, book, chapter: Number(chapter), from, to, video }),
      ),
    [seriesSermons, speaker, book, chapter, from, to, video],
  );
  const update = (setter) => (event) => {
    setter(event.target.type === 'checkbox' ? event.target.checked : event.target.value);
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
              setSpeaker('');
              setBook('');
              setChapter('');
              setFrom('');
              setTo('');
              setVideo(false);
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
        <label className="video-filter">
          <input type="checkbox" checked={video} onChange={update(setVideo)} /> Video recordings only
        </label>
      </section>
      {loading ? (
        <p className="archive-message">Loading sermons…</p>
      ) : error ? (
        <p className="archive-message">
          The sermon archive is unavailable. Please visit{' '}
          <a href="https://www.sermonaudio.com/broadcasters/saintfieldbaptist/sermons">SermonAudio</a>.
        </p>
      ) : (
        <section aria-label="Sermon results">
          <p className="result-count" aria-live="polite">
            {filtered.length} {filtered.length === 1 ? 'sermon' : 'sermons'}
          </p>
          {filtered.length === 0 ? (
            <p className="archive-message">
              No sermons found. Try changing your filters or visit our{' '}
              <a href="https://www.sermonaudio.com/broadcasters/saintfieldbaptist/sermons">SermonAudio archive</a>.
            </p>
          ) : (
            <div className="sermon-grid">
              {filtered.slice(0, visible).map((sermon) => (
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
                  </div>
                </Link>
              ))}
            </div>
          )}
          {visible < filtered.length && (
            <button type="button" className="sermon-button" onClick={() => setVisible((n) => n + PAGE_SIZE)}>
              Show more sermons
            </button>
          )}
        </section>
      )}
    </div>
  );
};
export default SermonsPage;
