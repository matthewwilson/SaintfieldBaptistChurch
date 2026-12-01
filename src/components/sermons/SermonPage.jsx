import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { sermonPage } from '../../seo/sermon.js';
import { seriesPath } from '../../seo/sermonSeries.js';
import PageMeta from '../page/PageMeta';
import { formatDate, sermonUrl, useArchive } from './archive';
import { relatedSermons } from './relatedSermons';
import ScriptureReading from './ScriptureReading';
import { loadSermonContent } from './sermonContent';
import './SermonsPage.css';

const SermonPage = () => {
  const { sermonId: legacyId, sermonFile } = useParams();
  const sermonId = legacyId || sermonFile?.match(/^(\d+)-.+\.html$/)?.[1];
  const { sermons, loading, error } = useArchive();
  const sermon = sermons.find((item) => item.id === sermonId);
  const related = sermon ? relatedSermons(sermon, sermons) : [];
  const [content, setContent] = useState({ data: null, error: false });
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    setContent({ data: null, error: false });
    setExpanded(false);
    if (!sermon) return undefined;
    let active = true;
    loadSermonContent(sermon)
      .then((data) => {
        if (active) setContent({ data, error: false });
      })
      .catch(() => {
        if (active) setContent({ data: null, error: true });
      });
    return () => {
      active = false;
    };
  }, [sermon]);
  const transcript = content.data?.transcript || '';
  return (
    <div className="sermons-page sermon-detail">
      <Link className="sermon-back" to="/sermons/">
        ← All sermons
      </Link>
      {loading ? (
        <p className="archive-message">Loading sermon…</p>
      ) : error || !sermon ? (
        <p className="archive-message">
          This sermon could not be found. Visit our{' '}
          <a href={`https://www.sermonaudio.com/sermons/${encodeURIComponent(sermonId || '')}`}>SermonAudio archive</a>.
        </p>
      ) : (
        <>
          <PageMeta page={sermonPage(sermon)} />
          <header className="sermons-heading">
            <p className="sermons-eyebrow">
              {formatDate(sermon.date)}
              {sermon.serviceType && <span className="sermon-service-type"> · {sermon.serviceType}</span>}
            </p>
            <h1>{sermon.title}</h1>
            <p className="sermon-heading-details">
              {sermon.speaker || 'Speaker not available'} <span aria-hidden="true"> · </span>{' '}
              {sermon.scripture || 'Scripture not available'}
            </p>
            {sermon.series && (
              <p className="sermon-series-link">
                Series: <Link to={seriesPath(sermon.series)}>{sermon.series}</Link>
              </p>
            )}
          </header>
          {sermon.video || sermon.audio ? (
            <div className={sermon.video ? 'sermon-player video-player' : 'sermon-player audio-player'}>
              <iframe
                title={`Playback: ${sermon.title}`}
                src={`https://embed.sermonaudio.com/player/${sermon.video ? 'v' : 'a'}/${sermon.id}/`}
                allowFullScreen
                loading="lazy"
              />
            </div>
          ) : (
            <p>Playback is not available for this recording.</p>
          )}
          <p className="sermon-external">
            <a href={`https://www.sermonaudio.com/sermons/${sermon.id}`}>View on SermonAudio</a>
          </p>
          <ScriptureReading key={sermon.id} reading={content.data} />
          <section className="transcript">
            <h2>Transcript</h2>
            {sermon.transcript ? (
              <>
                <p className="transcript-note">
                  {sermon.automatic && 'This transcript was generated automatically and may contain errors. '}
                  The transcript may include the wider service.
                </p>
                {content.error ? (
                  <p>The transcript is unavailable. You can check the SermonAudio page above.</p>
                ) : transcript ? (
                  <>
                    {!expanded && transcript.length > 400 && (
                      <div className="transcript-text">{`${transcript.slice(0, 400).trimEnd()}…`}</div>
                    )}
                    <div
                      className="transcript-text"
                      id="sermon-transcript"
                      hidden={!expanded && transcript.length > 400}
                    >
                      {transcript}
                    </div>
                    {transcript.length > 400 && (
                      <button
                        className="transcript-toggle"
                        type="button"
                        aria-expanded={expanded}
                        aria-controls="sermon-transcript"
                        onClick={() => setExpanded((current) => !current)}
                      >
                        {expanded ? 'Show less' : 'Read more'}
                      </button>
                    )}
                  </>
                ) : (
                  <p>Loading transcript…</p>
                )}
              </>
            ) : (
              <p>A transcript is not available for this recording.</p>
            )}
          </section>
          {related.length > 0 && (
            <section className="related-sermons">
              <h2>{sermon.series ? 'Other sermons in the series' : 'Related sermons'}</h2>
              <div className="sermon-grid">
                {related.map((item) => (
                  <Link className="sermon-card" key={item.id} to={sermonUrl(item)}>
                    <div className="sermon-card-image">
                      {item.video && item.thumbnail && <img src={item.thumbnail} alt="" loading="lazy" />}
                      {!item.video && item.audio && (
                        <i className="fa-solid fa-volume-high sermon-audio-icon" aria-hidden="true" />
                      )}
                      <span>{item.video ? 'WATCH' : item.audio ? 'LISTEN' : 'DETAILS'}</span>
                    </div>
                    <div className="sermon-card-body">
                      <p className="sermon-card-date">
                        {formatDate(item.date)}
                        {item.serviceType && <span className="sermon-service-type"> · {item.serviceType}</span>}
                      </p>
                      <h3>{item.title}</h3>
                      <p>{item.speaker || 'Speaker not available'}</p>
                      <p className="sermon-scripture">{item.scripture || 'Scripture not available'}</p>
                    </div>
                  </Link>
                ))}
              </div>
              {sermon.series && (
                <p>
                  <Link to={seriesPath(sermon.series)}>View all sermons in this series →</Link>
                </p>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
};
export default SermonPage;
