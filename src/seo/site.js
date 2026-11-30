export const SITE_URL = 'https://www.saintfieldbaptist.org.uk';
export const SITE_NAME = 'Saintfield Baptist Church';
export const DEFAULT_IMAGE = '/img/about_us.jpg';

export const absoluteUrl = (path) => (/^https?:\/\//i.test(path) ? path : `${SITE_URL}${path}`);

// Keep generated folder names safe for static hosting.
export const safePathSegment = (name) =>
  name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 ._'-]+/g, '-')
    .trim()
    .replace(/[. ]+$/g, '') || 'sermon';

export const withTrailingSlash = (path) => (path.endsWith('/') ? path : `${path}/`);

export const documentTitle = (title) => (title === SITE_NAME ? SITE_NAME : `${title} - ${SITE_NAME}`);
