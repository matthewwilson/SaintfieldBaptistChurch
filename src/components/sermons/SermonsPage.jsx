import { useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { formatDate, matchesFilters, sermonsInSeries, sermonUrl, useArchive } from './archive';
import './SermonsPage.css';

const PAGE_SIZE = 24;
const SermonsPage = ({ seriesTitle }) => {
  const { sermons, loading, error } = useArchive();
  const [speaker, setSpeaker] = useState('');
  const [scripture, setScripture] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [video, setVideo] = useState(false);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const seriesSermons = useMemo(() => sermonsInSeries(sermons, seriesTitle), [sermons, seriesTitle]);
  const speakers = useMemo(
    () => [...new Set(seriesSermons.map((s) => s.speaker).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [seriesSermons],
  );
  const filtered = useMemo(
    () => seriesSermons.filter((sermon) => matchesFilters(sermon, { speaker, scripture, from, to, video })),
    [seriesSermons, speaker, scripture, from, to, video],
  );
  const update = (setter) => (event) => {
    setter(event.target.type === 'checkbox' ? event.target.checked : event.target.value);
    setVisible(PAGE_SIZE);
  };
  return (
    <div className="sermons-page">
      <Helmet>
        <title>
          {seriesTitle ? `${seriesTitle} - Saintfield Baptist Church` : 'Sermons - Saintfield Baptist Church'}
        </title>
        <meta
          name="description"
          content={
            seriesTitle
              ? `Watch and listen to sermons in the ${seriesTitle} series from Saintfield Baptist Church.`
              : 'Watch and listen to sermons from Saintfield Baptist Church.'
          }
        />
        <meta property="og:title" content={`${seriesTitle || 'Sermons'} - Saintfield Baptist Church`} />
        <meta
          property="og:description"
          content={
            seriesTitle
              ? `Explore the ${seriesTitle} sermon series at Saintfield Baptist Church.`
              : 'Watch and listen to sermons from Saintfield Baptist Church.'
          }
        />
        <meta
          property="og:url"
          content={`https://www.saintfieldbaptist.org.uk${seriesTitle ? `/sermons/series/${encodeURIComponent(seriesTitle)}/` : '/sermons/'}`}
        />
        <link
          rel="canonical"
          href={`https://www.saintfieldbaptist.org.uk${seriesTitle ? `/sermons/series/${encodeURIComponent(seriesTitle)}/` : '/sermons/'}`}
        />
      </Helmet>
      <header className="sermons-heading">
        {seriesTitle && (
          <Link className="sermon-back" to="/sermons/">
            ← All sermons
          </Link>
        )}
        <h1>{seriesTitle || 'Sermons'}</h1>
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
              setScripture('');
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
            Scripture
            <input type="search" placeholder="e.g. John 3" value={scripture} onChange={update(setScripture)} />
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
                    <p className="sermon-card-date">{formatDate(sermon.date)}</p>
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
