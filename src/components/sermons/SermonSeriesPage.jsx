import { useParams } from 'react-router-dom';
import { seriesPage } from '../../seo/sermonSeries.js';
import PageMeta from '../page/PageMeta';
import SermonAudioSeries from './SermonAudioSeries';

const SermonSeriesPage = () => {
  const { title: rawTitle } = useParams();
  const title = decodeURIComponent(rawTitle);
  return (
    <div className="sermons-page">
      <PageMeta page={seriesPage(title)} />
      <h1>{title}</h1>
      <hr />
      <div>
        <SermonAudioSeries title={title} showHeader={false} />
      </div>
    </div>
  );
};

export default SermonSeriesPage;
