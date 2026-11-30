import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { pageFor } from '../../seo/pages.js';
import Page from '../page/Page';
import PageBanner from '../page/PageBanner';
import PageMeta from '../page/PageMeta';
import PageSection from '../page/PageSection';
import PageSidebar from '../page/PageSidebar';
import HistorySection from './HistorySection';
import HistorySectionMore from './HistorySectionMore';
import WelcomeSection from './WelcomeSection';
import WhatsOnSection from './WhatsOnSection';
import WhatWeBelieveSection from './WhatWeBelieveSection';
import WhatWeBelieveSectionMore from './WhatWeBelieveSectionMore';
import './AboutPage.css';

const AboutPage = () => {
  const location = useLocation();
  const page = pageFor(location.pathname) ?? pageFor('/about/');
  const [currentBannerImage, setCurrentBannerImage] = useState();
  const [title, setTitle] = useState();
  const [bannerMobilePosition, setBannerMobilePosition] = useState();

  const handleSectionChange = (bannerImage, newTitle, newBannerMobilePosition) => {
    setCurrentBannerImage(bannerImage);
    setTitle(newTitle);
    setBannerMobilePosition(newBannerMobilePosition);
  };

  return (
    <Page>
      <PageMeta page={page} />
      <PageBanner
        title={title}
        imageUrl={currentBannerImage}
        bannerMobilePosition={bannerMobilePosition}
        titleColour="white"
      />
      <PageSidebar onSectionChange={handleSectionChange}>
        <PageSection linkTitle="About Us" bannerImageUrl="/img/about_us.jpg" url="/about/" bannerMobilePosition="right">
          <WelcomeSection />
        </PageSection>

        <PageSection
          linkTitle="History"
          bannerTitle="HOW IT ALL BEGAN"
          bannerImageUrl="/img/history.jpg"
          url="/about/history/"
          bannerMobilePosition="right"
        >
          <HistorySection />
          <HistorySectionMore />
        </PageSection>

        <PageSection
          linkTitle="What We Believe"
          bannerImageUrl="/img/what_we_believe.png"
          url="/about/what-we-believe/"
          bannerMobilePosition="center"
        >
          <WhatWeBelieveSection />
          <WhatWeBelieveSectionMore />
        </PageSection>

        <PageSection
          linkTitle="What's On"
          bannerImageUrl="/img/about_us.jpg"
          url="/about/whats-on/"
          bannerMobilePosition="center"
        >
          <WhatsOnSection />
        </PageSection>
      </PageSidebar>
    </Page>
  );
};

export default AboutPage;
