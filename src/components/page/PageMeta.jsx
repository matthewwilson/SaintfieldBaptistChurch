import { Helmet } from 'react-helmet';
import { absoluteUrl, DEFAULT_IMAGE, documentTitle } from '../../seo/site.js';

const PageMeta = ({ page }) => {
  const url = absoluteUrl(page.path);
  const image = absoluteUrl(page.image ?? DEFAULT_IMAGE);

  return (
    <Helmet>
      <title>{documentTitle(page.title)}</title>
      <meta name="description" content={page.description} />
      <meta property="og:title" content={page.title} />
      <meta property="og:description" content={page.description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={image} />
      <meta name="twitter:title" content={page.title} />
      <meta name="twitter:description" content={page.description} />
      <meta name="twitter:image" content={image} />
      <link rel="canonical" href={url} />
    </Helmet>
  );
};

export default PageMeta;
