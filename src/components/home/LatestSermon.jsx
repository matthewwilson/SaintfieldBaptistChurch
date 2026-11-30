import { Link } from 'react-router-dom';
import { formatDate, sermonUrl, useArchive } from '../sermons/archive';
import './LatestSermon.css';

const LatestSermon = () => {
  const { sermons } = useArchive();
  const sermon = sermons[0];
  if (!sermon) return null;
  return (
    <section className="latest-sermon">
      <div>
        <p className="latest-label">FROM OUR SERMON ARCHIVE</p>
        <h2>Latest message</h2>
        <p>Watch or listen to the latest message from Saintfield Baptist Church.</p>
      </div>
      <div className="latest-sermon-content">
        <p>{formatDate(sermon.date)}</p>
        <h3>{sermon.title}</h3>
        <p>{[sermon.speaker, sermon.scripture].filter(Boolean).join(' · ')}</p>
        <Link to={sermonUrl(sermon)}>Explore this message →</Link>
      </div>
    </section>
  );
};
export default LatestSermon;
