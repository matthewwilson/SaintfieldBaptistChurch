import { useEffect, useState } from 'react';
import { formatDate } from '../sermons/archive';
import '../sermons/SermonsPage.css';

const broadcaster = 'https://www.sermonaudio.com/broadcasters/saintfieldbaptist';
const replayPage = 'https://www.sermonaudio.com/webcasts/saintfieldbaptist';

export default function WebcastReplays() {
  const [replays, setReplays] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/sermon-data/webcasts.json', { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Webcasts unavailable');
        return response.json();
      })
      .then((webcasts) => setReplays(webcasts.filter((webcast) => webcast.expiresAt > Date.now())))
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, []);

  return (
    <section className="webcast-replays" aria-labelledby="webcast-replays-heading">
      <h2 id="webcast-replays-heading">Watch Again</h2>
      {error ? (
        <p className="archive-message">
          Webcast replays could not be loaded. <a href={broadcaster}>Check SermonAudio for recent webcasts</a>.
        </p>
      ) : !replays ? (
        <p role="status">Loading webcast replays…</p>
      ) : replays.length === 0 ? (
        <p className="archive-message">
          No recent webcast replays are available. <a href={broadcaster}>Check SermonAudio for recent webcasts</a>.
        </p>
      ) : (
        <div className="sermon-grid">
          {replays.map((webcast) => (
            <a className="sermon-card" key={webcast.id} href={`${replayPage}/${webcast.id}?autoplay=1`}>
              <div className="sermon-card-image">
                {webcast.thumbnail && <img src={webcast.thumbnail} alt="" loading="lazy" />}
                <span>{webcast.audioOnly ? 'LISTEN' : 'WATCH'}</span>
              </div>
              <div className="sermon-card-body">
                <p className="sermon-card-date">{formatDate(webcast.date.slice(0, 10))}</p>
                <h3>{webcast.title}</h3>
                {webcast.speaker && <p>{webcast.speaker}</p>}
              </div>
            </a>
          ))}
        </div>
      )}
      <p className="webcast-archive-note">
        SermonAudio webcast replays are removed after two weeks. You can find older live streams on{' '}
        <a href="https://youtube.com/@saintfieldbaptistchurch6743?si=aGSbr10KugYQ_ls4">our YouTube channel</a>.
      </p>
    </section>
  );
}
