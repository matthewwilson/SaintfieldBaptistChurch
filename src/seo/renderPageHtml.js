import { absoluteUrl, DEFAULT_IMAGE, documentTitle } from './site.js';

const MANAGED_HEAD_TAGS = [
  /\s*<title>[\s\S]*?<\/title>/g,
  /\s*<meta\s+name="description"[^>]*>/g,
  /\s*<meta\s+property="og:(title|description|url|image)"[^>]*>/g,
  /\s*<meta\s+name="twitter:(title|description|image)"[^>]*>/g,
  /\s*<link\s+rel="canonical"[^>]*>/g,
];

const escapeAttribute = (value) =>
  value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const headTags = (page, { includeUrl }) => {
  const title = escapeAttribute(documentTitle(page.title));
  const socialTitle = escapeAttribute(page.title);
  const description = escapeAttribute(page.description);
  const image = escapeAttribute(absoluteUrl(page.image ?? DEFAULT_IMAGE));
  const url = escapeAttribute(absoluteUrl(page.path));

  const tags = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<meta property="og:title" content="${socialTitle}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta name="twitter:title" content="${socialTitle}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    `<meta name="twitter:image" content="${image}" />`,
  ];
  if (includeUrl) {
    tags.push(`<meta property="og:url" content="${url}" />`, `<link rel="canonical" href="${url}" />`);
  }
  return tags
    .map((tag) => `    ${tag.startsWith('<title>') ? tag : tag.replace(' />', ' data-react-helmet="true" />')}`)
    .join('\n');
};

// The fallback index.html is also served for routes that have no page of their own,
// so it must not claim a canonical URL.
export const renderPageHtml = (template, page, { includeUrl = true } = {}) => {
  if (!template.includes('</head>')) {
    throw new Error(`Template has no </head>; cannot render ${page.path}`);
  }
  const strippedTemplate = MANAGED_HEAD_TAGS.reduce((html, pattern) => html.replace(pattern, ''), template);
  return strippedTemplate.replace(/\s*<\/head>/, `\n${headTags(page, { includeUrl })}\n  </head>`);
};
