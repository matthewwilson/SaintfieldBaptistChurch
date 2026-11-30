import { pageFor } from '../../seo/pages.js';
import Page from '../page/Page';
import PageBanner from '../page/PageBanner';
import PageMeta from '../page/PageMeta';
import './ContactPage.css';

const ContactPage = (_props) => {
  return (
    <Page>
      <div className="contact-page">
        <PageMeta page={pageFor('/contact/')} />
        <PageBanner imageUrl="/img/contact.jpg" titleColour="white" title="CONTACT US" />
        <br />
        <p>
          Saintfield Baptist Church
          <br />
          51 Crossgar Road
          <br />
          Saintfield
          <br />
        </p>
        <br />
        <a href="https://maps.app.goo.gl/cCK2hDGhzcyUX23M9" target="_blank" rel="noopener noreferrer">
          Google Maps
        </a>
        <br />
        <a href="mailto:secretary@saintfieldbaptist.org.uk">
          <i className="far fa-envelope"></i> Email Us
        </a>
      </div>
    </Page>
  );
};

export default ContactPage;
