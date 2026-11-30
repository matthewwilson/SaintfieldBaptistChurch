export const SITE_URL = 'https://www.saintfieldbaptist.org.uk';
export const SITE_NAME = 'Saintfield Baptist Church';
export const DEFAULT_IMAGE = '/img/about_us.jpg';

export const absoluteUrl = (path) => `${SITE_URL}${path}`;

export const withTrailingSlash = (path) => (path.endsWith('/') ? path : `${path}/`);

export const documentTitle = (title) => (title === SITE_NAME ? SITE_NAME : `${title} - ${SITE_NAME}`);
