import { useEffect, useState } from 'react';
import Slider from 'react-slick';
import { seriesPath } from '../../seo/sermonSeries.js';
import HomePageSlide from './HomePageSlide';
import '../../../node_modules/slick-carousel/slick/slick.css';
import '../../../node_modules/slick-carousel/slick/slick-theme.css';
import './HomePageSlider.css';

const slides = [
  {
    type: 'ADVENT SERIES',
    title: 'His Name Shall Be Called',
    subtitle: 'Countdown to Christmas',
    imageUrl: '/img/slides/his-name-shall-be-called.webp',
    url: seriesPath('His Name Shall Be Called'),
    backgroundPosition: 'center',
    buttonText: 'LISTEN NOW',
    internalLink: true,
  },
  {
    type: 'BIBLE STUDY',
    title: 'Daniel',
    subtitle: 'Living Today',
    imageUrl: '/img/slides/daniel-living-today.webp',
    url: seriesPath('Daniel - Living Today'),
    backgroundPosition: 'center',
    buttonText: 'LISTEN AGAIN',
    internalLink: true,
  },
  {
    type: 'SUNDAY MORNING SERIES',
    title: 'Questions for the Christian',
    subtitle: 'Biblical answers for everyday life',
    url: seriesPath('Questions For the Christian'),
    imageUrl: '/img/slides/questions-christian.webp',
    internalLink: true,
    buttonText: 'LISTEN AGAIN',
  },
  {
    type: 'SUNDAY EVENING SERIES',
    title: 'The Gospel in Every Book',
    subtitle: 'Tracing God’s good news through Scripture',
    imageUrl: '/img/slides/gospel-every-book.webp',
    url: seriesPath('The Gospel In Every Book'),
    backgroundPosition: 'center',
    buttonText: 'LISTEN AGAIN',
    internalLink: true,
  },
  {
    type: 'CHILDRENS & YOUTH WORK',
    title: "What's On?",
    subtitle: 'Term-time activities for tots, tweens and teens',
    url: '/about/whats-on/',
    imageUrl: '/img/slides/events.png',
    internalLink: true,
    buttonText: 'FIND OUT MORE',
  },
];

const getPadding = () => {
  if (window.innerWidth > 700) {
    return (window.innerWidth - 700) / 2;
  }
  return 0;
};

const HomePageSlider = () => {
  const [padding, setPadding] = useState(getPadding);

  useEffect(() => {
    const updateDimensions = () => {
      setPadding(getPadding());
    };
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  const settings = {
    centerMode: true,
    centerPadding: `${padding}px`,
    slidesToShow: 1,
    autoplay: true,
    arrows: false,
    autoplaySpeed: 5000,
    dots: true,
  };

  return (
    <Slider {...settings}>
      {slides.map((slide, index) => (
        <div key={index}>
          <HomePageSlide {...slide} />
        </div>
      ))}
    </Slider>
  );
};

export default HomePageSlider;
