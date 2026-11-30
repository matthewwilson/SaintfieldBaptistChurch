import { pageFor } from '../../seo/pages.js';
import PageMeta from '../page/PageMeta';
import HomePageIntro from './HomePageIntro';
import HomePageMeetingTimes from './HomePageMeetingTimes';
import HomePageSlider from './HomePageSlider';
import HomePageText from './HomePageText';
import LatestSermon from './LatestSermon';
import './HomePage.css';

const HomePage = (_props) => {
  return (
    <div className="home-page">
      <PageMeta page={pageFor('/')} />
      <HomePageSlider />
      <LatestSermon />
      <HomePageIntro />
      <HomePageText />
      <HomePageMeetingTimes />
    </div>
  );
};

export default HomePage;
