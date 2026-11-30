import { useParams } from 'react-router-dom';
import SermonsPage from './SermonsPage';

const SermonSeriesPage = () => {
  const { title } = useParams();
  return <SermonsPage key={title} seriesTitle={title} />;
};

export default SermonSeriesPage;
