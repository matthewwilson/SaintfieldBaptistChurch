import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useParams } from 'react-router-dom';
import { formatDate, sermonUrl, useArchive } from './archive';
import { relatedSermons } from './relatedSermons';
import ScriptureReading from './ScriptureReading';
import './SermonsPage.css';

const SermonPage = () => {
  const { sermonId } = useParams();
  const { sermons, loading, error } = useArchive();
  const sermon = sermons.find((item) => item.id === sermonId);
  const related = sermon ? relatedSermons(sermon, sermons) : [];
  const [transcript, setTranscript] = useState({ text: '', error: false });
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    setTranscript({ text: '', error: false });
    setExpanded(false);
    if (!sermon?.transcript) return undefined;
    const controller = new AbortController();
    fetch(`/sermon-data/transcripts/${sermon.id}.txt`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Transcript unavailable');
        return response.text();
      })
      .then((text) => setTranscript({ text, error: false }))
      .catch((err) => {
        if (err.name !== 'AbortError') setTranscript({ text: '', error: true });
      });
    return () => controller.abort();
  }, [sermon]);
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
          <a href={`https://www.sermonaudio.com/sermons/${encodeURIComponent(sermonId)}`}>SermonAudio archive</a>.
        </p>
      ) : (
        <>
          <Helmet>
            <title>{sermon.title} - Saintfield Baptist Church</title>
            <meta
              name="description"
              content={`${sermon.title}${sermon.speaker ? ` by ${sermon.speaker}` : ''}${sermon.scripture ? `, ${sermon.scripture}` : ''}. Watch or listen at Saintfield Baptist Church.`}
            />
            <link rel="canonical" href={`https://www.saintfieldbaptist.org.uk${sermonUrl(sermon)}`} />
            <meta property="og:title" content={`${sermon.title} - Saintfield Baptist Church`} />
            <meta
              property="og:description"
              content={`Watch or listen to ${sermon.title} from Saintfield Baptist Church.`}
            />
            <meta property="og:url" content={`https://www.saintfieldbaptist.org.uk${sermonUrl(sermon)}`} />
            <meta
              property="og:image"
              content={sermon.thumbnail || 'https://www.saintfieldbaptist.org.uk/img/about_us.jpg'}
            />
          </Helmet>
          <header className="sermons-heading">
            <p className="sermons-eyebrow">{formatDate(sermon.date)}</p>
            <h1>{sermon.title}</h1>
            <p>
              {sermon.speaker || 'Speaker not available'} <span aria-hidden="true"> · </span>{' '}
              {sermon.scripture || 'Scripture not available'}
            </p>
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
            <a href={`https://www.sermonaudio.com/sermons/${sermon.id}`}>View on SermonAudio ↗</a>
          </p>
          {sermon.series && (
            <p className="sermon-series-link">
              Series: <Link to={`/sermons/series/${encodeURIComponent(sermon.series)}/`}>{sermon.series}</Link>
            </p>
          )}
          <ScriptureReading key={sermon.id} sermonId={sermon.id} reference={sermon.scripture} />
          <section className="transcript">
            <h2>Transcript</h2>
            {sermon.transcript ? (
              <>
                <p className="transcript-note">
                  {sermon.automatic && 'This transcript was generated automatically and may contain errors. '}
                  The transcript may include the wider service.
                </p>
                {transcript.error ? (
                  <p>The transcript is unavailable. You can check the SermonAudio page above.</p>
                ) : transcript.text ? (
                  <>
                    {!expanded && transcript.text.length > 400 && (
                      <div className="transcript-text">{`${transcript.text.slice(0, 400).trimEnd()}…`}</div>
                    )}
                    <div
                      className="transcript-text"
                      id="sermon-transcript"
                      hidden={!expanded && transcript.text.length > 400}
                    >
                      {transcript.text}
                    </div>
                    {transcript.text.length > 400 && (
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
                      <p className="sermon-card-date">{formatDate(item.date)}</p>
                      <h3>{item.title}</h3>
                      <p>{item.speaker || 'Speaker not available'}</p>
                      <p className="sermon-scripture">{item.scripture || 'Scripture not available'}</p>
                    </div>
                  </Link>
                ))}
              </div>
              {sermon.series && (
                <p>
                  <Link to={`/sermons/series/${encodeURIComponent(sermon.series)}/`}>
                    View all sermons in this series →
                  </Link>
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
